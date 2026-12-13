#!/usr/bin/env node
// kinatomia · separa las formas por ángulo del hombro en su propio archivo (paso 3d, decisión 1 del usuario: cargarlas
// aparte, solo al entrar en un movimiento, para bajar el peso inicial; docs/hombro/inventario.md, «Paso 3d»). Sobre el
// .glb ya comprimido (comprimir.mjs), al final de la cadena; no lo carga la app.
//
//   node tools/modelo-3d/separar-formas.mjs <entrada.glb comprimido, con formas> <salida.glb> <salida-formas.glb>
//
// Por qué sobre el comprimido: gltfpack reordena los vértices de cada malla, así que las formas solo casan con las mallas
// si salen de la misma compresión. Aquí no se vuelve a pasar nada por gltfpack: los bloques comprimidos que no llevan formas
// se copian tal cual, y el bloque de las posiciones (gltfpack mete en él las posiciones y las formas de todas las mallas) se
// decodifica SIN deshacer su filtro (las palabras de 32 bits del filtro exponencial, tal cual) y se vuelve a codificar en dos
// (lo de las mallas y lo de las formas) con el mismo modo y el mismo filtro: sin pérdida. Al final se decodifica todo otra vez
// y se compara con lo de la entrada, byte a byte; si algo no coincide, falla.
//
// El archivo de las formas es un glTF sin mallas ni escena: sus accesores y, en `extras.formas`, por malla (nombre del nodo),
// los nombres de sus formas y el accesor de cada una; `extras.glb` es el SHA-256 del .glb con el que casan. El visor lo pide
// al entrar en un movimiento del hombro (entrena-3d.js, cargarFormasHombro) y las herramientas lo juntan con el .glb
// (juntarFormas, abajo). El codificador es el de meshoptimizer (MIT, el mismo autor y versión que el decodificador de
// lib/vendor/three); no es dependencia: se instala en una carpeta de caché con npm la primera vez (o MESHOPT_DIR).
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = fileURLToPath(new URL('../../', import.meta.url));
export const MESHOPT = 'meshoptimizer@1.1.1';
const sha = b => createHash('sha256').update(b).digest('hex');

async function codificador() {
  const dir = process.env.MESHOPT_DIR || path.join(os.homedir(), '.cache', 'kinatomia', MESHOPT.replace('@', '-'));
  const f = path.join(dir, 'node_modules', 'meshoptimizer', 'meshopt_encoder.js');
  if (!existsSync(f)) { mkdirSync(dir, { recursive: true }); execFileSync('npm', ['install', '--no-save', '--prefix', dir, MESHOPT], { stdio: 'inherit' }); }
  const { MeshoptEncoder } = await import(f); await MeshoptEncoder.ready; return MeshoptEncoder;
}
async function decodificador() { const { MeshoptDecoder } = await import(REPO + 'lib/vendor/three/addons/libs/meshopt_decoder.module.js'); await MeshoptDecoder.ready; return MeshoptDecoder; }

export function leerGLB(buffer) {
  const b = Buffer.from(buffer); if (b.readUInt32LE(0) !== 0x46546C67) throw new Error('no es un .glb');
  const lj = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + lj)), bin = b.length > 20 + lj ? b.subarray(28 + lj, 28 + lj + b.readUInt32LE(20 + lj)) : Buffer.alloc(0);
  return { J, bin };
}
export function escribirGLB(J, bin) {
  let js = Buffer.from(JSON.stringify(J)); if (js.length % 4) js = Buffer.concat([js, Buffer.alloc(4 - js.length % 4, 0x20)]);
  let b = Buffer.from(bin); if (b.length % 4) b = Buffer.concat([b, Buffer.alloc(4 - b.length % 4)]);
  const cab = Buffer.alloc(12), cj = Buffer.alloc(8), cb = Buffer.alloc(8);
  cab.writeUInt32LE(0x46546C67, 0); cab.writeUInt32LE(2, 4); cab.writeUInt32LE(12 + 8 + js.length + 8 + b.length, 8);
  cj.writeUInt32LE(js.length, 0); cj.writeUInt32LE(0x4E4F534A, 4); cb.writeUInt32LE(b.length, 0); cb.writeUInt32LE(0x004E4942, 4);
  return Buffer.concat([cab, cj, js, cb, b]);
}
const ext = v => v.extensions?.EXT_meshopt_compression;
// Bytes ya decodificados de una vista (sin filtro con `crudo`: lo que se codificó)
function decodificar(D, v, bin, crudo = false) {
  const c = ext(v); if (!c) return Buffer.from(bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength));
  const out = new Uint8Array(c.count * c.byteStride);
  D.decodeGltfBuffer(out, c.count, c.byteStride, bin.subarray(c.byteOffset || 0, (c.byteOffset || 0) + c.byteLength), c.mode, crudo ? 'NONE' : c.filter);
  return Buffer.from(out.buffer);
}

export async function separar(entrada) {
  const D = await decodificador(), E = await codificador(), { J, bin } = leerGLB(entrada);
  if (!(J.extensionsUsed || []).includes('EXT_meshopt_compression')) throw new Error('el .glb no está comprimido: pásalo antes por comprimir.mjs');
  if (J.buffers.length !== 2 || !J.buffers[1].extensions?.EXT_meshopt_compression?.fallback) throw new Error('búferes inesperados');
  // qué accesores son formas, y de qué malla (nodo con nombre)
  const deForma = new Map(), formas = {};
  J.nodes.forEach(n => { if (n.mesh === undefined) return; const m = J.meshes[n.mesh], pr = m.primitives;
    if (pr.length !== 1) { if (pr.some(p => p.targets?.length)) throw new Error(`${n.name}: formas en una malla de varias primitivas`); return; }
    const t = pr[0].targets || []; if (!t.length) return;
    if (t.some(x => Object.keys(x).join() !== 'POSITION')) throw new Error(`${n.name}: formas con algo más que POSITION`);
    const nombres = m.extras?.targetNames || []; if (nombres.length !== t.length) throw new Error(`${n.name}: nombres de las formas`);
    formas[n.name] = { nombres, accesores: t.map(x => x.POSITION) }; t.forEach(x => deForma.set(x.POSITION, n.name)); });
  if (!deForma.size) throw new Error('el .glb no tiene formas');
  for (const m of J.meshes) for (const p of m.primitives) for (const [k, a] of Object.entries(p.attributes)) if (deForma.has(a)) throw new Error(`accesor de forma usado como ${k}`);
  // vistas: cada una se reparte entre lo que se queda (main) y lo que va a las formas (fo)
  const porVista = J.bufferViews.map(() => ({ main: [], fo: [] }));
  J.accessors.forEach((a, i) => { if (a.bufferView === undefined) throw new Error('accesor sin vista'); porVista[a.bufferView][deForma.has(i) ? 'fo' : 'main'].push(i); });
  const salida = () => ({ vistas: [], bin: [], largo: 0, caida: 0, acc: new Map() });
  const M = salida(), F = salida();
  const anadirBin = (S, datos) => { while (S.largo % 4) { S.bin.push(Buffer.alloc(1)); S.largo++; } const o = S.largo; S.bin.push(datos); S.largo += datos.length; return o; };
  const nuevaVista = (S, v, datos, c) => {   // datos: comprimidos (con c) o tal cual
    const nv = { ...v }; delete nv.extensions;
    if (c) { const largoCaido = c.count * c.byteStride; nv.buffer = 1; while (S.caida % 4) S.caida++; nv.byteOffset = S.caida; nv.byteLength = largoCaido; S.caida += largoCaido;
      nv.extensions = { EXT_meshopt_compression: { ...c, buffer: 0, byteOffset: anadirBin(S, datos), byteLength: datos.length } }; }
    else { nv.buffer = 0; nv.byteOffset = anadirBin(S, datos); nv.byteLength = datos.length; }
    S.vistas.push(nv); return S.vistas.length - 1; };
  J.bufferViews.forEach((v, iv) => { const c = ext(v), { main, fo } = porVista[iv];
    if (!fo.length) { if (main.length || J.images?.some(x => x.bufferView === iv)) { const o = c ? Buffer.from(bin.subarray(c.byteOffset || 0, (c.byteOffset || 0) + c.byteLength)) : decodificar(D, v, bin);
      const k = nuevaVista(M, v, o, c); for (const a of main) M.acc.set(a, { vista: k, byteOffset: J.accessors[a].byteOffset || 0 }); } return; }
    if (!c || c.mode !== 'ATTRIBUTES') throw new Error('las formas no van en una vista comprimida de atributos');
    const crudo = decodificar(D, v, bin, true), paso = c.byteStride;
    for (const [S, lista] of [[M, main], [F, fo]]) { if (!lista.length) continue;
      const trozos = [], ofs = new Map(); let n = 0;
      for (const a of [...lista].sort((x, y) => (J.accessors[x].byteOffset || 0) - (J.accessors[y].byteOffset || 0))) { const A = J.accessors[a], o = A.byteOffset || 0;
        if (o % paso) throw new Error('accesor desalineado'); ofs.set(a, n * paso); trozos.push(crudo.subarray(o, o + A.count * paso)); n += A.count; }
      const datos = Buffer.concat(trozos), cod = Buffer.from(E.encodeGltfBuffer(new Uint8Array(datos.buffer, datos.byteOffset, datos.length), n, paso, c.mode));
      const k = nuevaVista(S, v, cod, { ...c, count: n }); for (const [a, o] of ofs) S.acc.set(a, { vista: k, byteOffset: o }); } });
  const accesores = (S, lista) => lista.map(a => { const x = { ...J.accessors[a], bufferView: S.acc.get(a).vista, byteOffset: S.acc.get(a).byteOffset }; if (!x.byteOffset) delete x.byteOffset; return x; });
  // el .glb sin formas
  const quedan = J.accessors.map((_, i) => i).filter(i => !deForma.has(i)), nuevoIdx = new Map(quedan.map((a, k) => [a, k]));
  const JM = JSON.parse(JSON.stringify(J)); JM.accessors = accesores(M, quedan); JM.bufferViews = M.vistas;
  for (const m of JM.meshes) { for (const p of m.primitives) { delete p.targets; for (const k of Object.keys(p.attributes)) p.attributes[k] = nuevoIdx.get(p.attributes[k]); if (p.indices !== undefined) p.indices = nuevoIdx.get(p.indices); }
    delete m.weights; if (m.extras) { delete m.extras.targetNames; if (!Object.keys(m.extras).length) delete m.extras; } }
  for (const s of JM.skins || []) if (s.inverseBindMatrices !== undefined) s.inverseBindMatrices = nuevoIdx.get(s.inverseBindMatrices);
  if (JM.animations?.length) throw new Error('animaciones: no previstas');
  JM.buffers = [{ byteLength: 0 }, { byteLength: M.caida, extensions: { EXT_meshopt_compression: { fallback: true } } }];
  const binM = Buffer.concat(M.bin); JM.buffers[0].byteLength = binM.length + (4 - binM.length % 4) % 4;
  const glb = escribirGLB(JM, binM);
  // las formas
  const lista = [...deForma.keys()].sort((a, b) => a - b), idxF = new Map(lista.map((a, k) => [a, k]));
  const binF = Buffer.concat(F.bin);
  const JF = { asset: { version: '2.0', generator: 'kinatomia separar-formas.mjs' }, extensionsUsed: ['EXT_meshopt_compression'], extensionsRequired: ['EXT_meshopt_compression'],
    buffers: [{ byteLength: binF.length + (4 - binF.length % 4) % 4 }, { byteLength: F.caida, extensions: { EXT_meshopt_compression: { fallback: true } } }], bufferViews: F.vistas,
    accessors: accesores(F, lista),
    extras: { kinatomia: 'Formas por ángulo del hombro (tools/modelo-3d/hombro-formas.mjs y separar-formas.mjs)', glb: sha(glb), formas: Object.fromEntries(Object.entries(formas).map(([id, f]) => [id, { nombres: f.nombres, accesores: f.accesores.map(a => idxF.get(a)) }])) } };
  const glbF = escribirGLB(JF, binF);
  // comprobación: todo decodificado igual que en la entrada
  const cache0 = new Map(), dec0 = i => cache0.get(i) || cache0.set(i, decodificar(D, J.bufferViews[i], bin)).get(i);
  const igual = async (G, idxDe) => { const g = leerGLB(G), cache1 = new Map(), dec1 = i => cache1.get(i) || cache1.set(i, decodificar(D, g.J.bufferViews[i], g.bin)).get(i);
    for (const [a, k] of idxDe) { const A0 = J.accessors[a], A1 = g.J.accessors[k], v0 = dec0(A0.bufferView), v1 = dec1(A1.bufferView);
      const paso0 = ext(J.bufferViews[A0.bufferView])?.byteStride || J.bufferViews[A0.bufferView].byteStride, paso1 = ext(g.J.bufferViews[A1.bufferView])?.byteStride || g.J.bufferViews[A1.bufferView].byteStride;
      const n0 = A0.count * (paso0 || 0) || null;
      const t0 = n0 ? v0.subarray(A0.byteOffset || 0, (A0.byteOffset || 0) + n0) : v0.subarray(A0.byteOffset || 0), t1 = n0 ? v1.subarray(A1.byteOffset || 0, (A1.byteOffset || 0) + A1.count * paso1) : v1.subarray(A1.byteOffset || 0, (A1.byteOffset || 0) + t0.length);
      if (A0.count !== A1.count || A0.componentType !== A1.componentType || A0.type !== A1.type || !t0.equals(t1)) throw new Error(`el accesor ${a} no sale igual`); } };
  await igual(glb, nuevoIdx); await igual(glbF, idxF);
  return { glb, formas: glbF, piezas: Object.keys(formas).length, n: lista.length };
}

// Para las herramientas de Node: el .glb y su archivo de formas (los dos comprimidos) → un .glb SIN comprimir con las formas
// en sus mallas, como antes del paso 3d (lo que leen medir-hombro.mjs y las pruebas).
export async function juntarFormas(bufGlb, bufFormas) {
  const { descomprimir } = await import('./descomprimir.mjs');
  const g = leerGLB(await descomprimir(bufGlb)), f = leerGLB(await descomprimir(bufFormas));
  if (f.J.extras?.glb !== sha(Buffer.from(bufGlb))) throw new Error('las formas no son de este .glb (SHA distinto): vuelve a separar');
  const J = g.J, base = g.bin.length + (4 - g.bin.length % 4) % 4, nv = J.bufferViews.length, na = J.accessors.length;
  for (const v of f.J.bufferViews) J.bufferViews.push({ ...v, buffer: 0, byteOffset: (v.byteOffset || 0) + base });
  for (const a of f.J.accessors) J.accessors.push({ ...a, bufferView: a.bufferView + nv });
  for (const [id, x] of Object.entries(f.J.extras.formas)) { const n = J.nodes.find(k => k.name === id); if (!n || n.mesh === undefined) throw new Error(`${id}: no está en el .glb`);
    const m = J.meshes[n.mesh]; m.primitives[0].targets = x.accesores.map(a => ({ POSITION: a + na })); m.weights = x.nombres.map(() => 0); m.extras = { ...(m.extras || {}), targetNames: x.nombres }; }
  J.buffers = [{ byteLength: base + f.bin.length }];
  return escribirGLB(J, Buffer.concat([g.bin, Buffer.alloc(base - g.bin.length), f.bin]));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [entrada, salida, salidaFormas] = process.argv.slice(2);
  if (!entrada || !salida || !salidaFormas) { console.error('Uso: node tools/modelo-3d/separar-formas.mjs <entrada.glb comprimido> <salida.glb> <salida-formas.glb>'); process.exit(1); }
  const b = readFileSync(entrada), r = await separar(b);
  writeFileSync(salida, r.glb); writeFileSync(salidaFormas, r.formas);
  console.log(`${(b.length / 1e6).toFixed(2)} MB → ${salida} ${(r.glb.length / 1e6).toFixed(2)} MB + ${salidaFormas} ${(r.formas.length / 1e6).toFixed(2)} MB (${r.piezas} piezas, ${r.n} formas; comprobado byte a byte)`);
}
