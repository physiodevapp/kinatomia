// ============================================================
// PhysiQ-Assessment · TOOLS/MODELO-3D/VASOS-HUECOS.MJS
// Paso 7b3 de exportar.py: arterias y venas huecas en sus cortes (usuario, 2026-12-06). No lo carga la app.
// docs/entrena-3d.md, «Vasos huecos en los cortes».
//
//   node tools/modelo-3d/vasos-huecos.mjs <entrada.glb> <salida.glb>
//
// El exportador (paso 5b) cierra cada pieza con una tapa plana donde quedó abierta, también los vasos: en el
// corte del recorte y en el extremo de cada rama se veían macizos, como un cable. Aquí cada tapa de una arteria o
// una vena se cambia por un anillo (la pared del vaso, del color de su tejido) y un disco dentro, del revés, que el
// visor pinta oscuro (la luz del vaso, `colorDentro()` en entrena-3d.js). La pieza sigue cerrada: no se ve el
// interior del tubo (abierto, se veía su cara de dentro detrás del músculo y lió la vista; usuario, 2026-12-06).
// Nervios y demás piezas no cambian.
//
// Una tapa es un grupo de triángulos vecinos en un plano (cada uno a menos de ~11° de su vecino y a menos de ~14°
// de la normal media), sin vértices dentro (todos en
// su borde, como las deja holes_fill de Blender), cerrado (cada arista de su borde tiene vecino fuera) y en ángulo
// de al menos ~53° con todos sus vecinos (las caras del tubo, de 12 lados, van a 30° entre sí). Un anillo ya hecho
// lleva al lado su disco del revés, así que no se vuelve a tomar por tapa: el paso se puede repetir sin cambiar nada.
//
// Cada vértice nuevo (el anillo de dentro) copia del vértice de la tapa del que sale la piel, la normal y el resto
// de atributos; su posición y, si la malla tiene formas intermedias (paso 7b2), cada desplazamiento de forma, se
// llevan hacia el centro de la tapa con la proporción de su tejido (LUZ). Va sobre el .glb sin comprimir.
import { readFileSync, writeFileSync } from 'node:fs';

// Radio de la luz / radio exterior del vaso. Proporción ilustrativa, sin fuente medida (se queda así, decisión del
// usuario, 2026-12-06): la arteria con la pared más gruesa que la vena, como en cualquier atlas.
export const LUZ = { arteria: 0.7, vena: 0.85 };
const PLANO = 0.98, PLANO_GRUPO = 0.97, ANGULO = 0.6;

const COMPONENTES = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const TIPOS = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5122: Int16Array, 5121: Uint8Array, 5120: Int8Array };

function leerGLB(buffer) {
  const b = Buffer.from(buffer), lj = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + lj));
  if (j.extensionsUsed && j.extensionsUsed.includes('EXT_meshopt_compression')) throw new Error('el .glb ya está comprimido: este paso va antes de comprimir.mjs');
  const lb = b.readUInt32LE(20 + lj), bin = b.subarray(20 + lj + 8, 20 + lj + 8 + lb);
  // Copia de un accesor como array tipado de su tipo de componente, sin huecos entre elementos.
  const acc = i => {
    const a = j.accessors[i], v = j.bufferViews[a.bufferView], n = COMPONENTES[a.type], T = TIPOS[a.componentType];
    const tam = T.BYTES_PER_ELEMENT, paso = v.byteStride || n * tam, ini = (v.byteOffset || 0) + (a.byteOffset || 0);
    const out = new T(a.count * n), dv = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
    const fn = { 5126: 'getFloat32', 5125: 'getUint32', 5123: 'getUint16', 5122: 'getInt16', 5121: 'getUint8', 5120: 'getInt8' }[a.componentType];
    for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) out[k * n + c] = dv[fn](ini + k * paso + c * tam, true);
    return out;
  };
  return { b, j, lb, bin, acc };
}

// Tapas de una malla: [{ tris: [índices de triángulo], lazo: [índices de vértice, en el sentido de la tapa] }]
export function tapasDe(P, I) {
  const nv = P.length / 3, nt = I.length / 3;
  const clave = new Map(), rep = new Int32Array(nv);
  for (let v = 0; v < nv; v++) { const k = `${Math.round(P[v * 3] * 1e6)},${Math.round(P[v * 3 + 1] * 1e6)},${Math.round(P[v * 3 + 2] * 1e6)}`; if (!clave.has(k)) clave.set(k, v); rep[v] = clave.get(k); }
  const N = [];
  for (let t = 0; t < nt; t++) {
    const [a, b, c] = [0, 1, 2].map(k => rep[I[t * 3 + k]]);
    const u = [0, 1, 2].map(k => P[b * 3 + k] - P[a * 3 + k]), w = [0, 1, 2].map(k => P[c * 3 + k] - P[a * 3 + k]);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1;
    N.push(n.map(x => x / l));
  }
  const arista = (a, b) => a < b ? `${a}_${b}` : `${b}_${a}`;
  const aris = new Map();
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) { const e = arista(rep[I[t * 3 + k]], rep[I[t * 3 + (k + 1) % 3]]); if (!aris.has(e)) aris.set(e, []); aris.get(e).push(t); }
  const dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  const visto = new Uint8Array(nt), tapas = [];
  for (let t = 0; t < nt; t++) {
    if (visto[t]) continue;
    const g = [t]; visto[t] = 1;
    for (let q = 0; q < g.length; q++) for (let k = 0; k < 3; k++) {
      const s = g[q], e = arista(rep[I[s * 3 + k]], rep[I[s * 3 + (k + 1) % 3]]);
      for (const o of aris.get(e)) if (!visto[o] && dot(N[o], N[s]) > PLANO) { visto[o] = 1; g.push(o); }
    }
    if (g.length < 2) continue;
    // Crece de vecino en vecino (no contra el primero: el resultado no depende del orden de los triángulos), y el
    // grupo entero tiene que ser casi plano.
    const m = [0, 1, 2].map(k => g.reduce((x, o) => x + N[o][k], 0)), lm = Math.hypot(...m);
    if (g.some(o => dot(N[o], m) / lm < PLANO_GRUPO)) continue;
    const dentro = new Set(g), siguiente = new Map(), enBorde = new Set(), todos = new Set(), reves = new Set();
    let tapa = true, derecho = 0;
    for (const s of g) for (let k = 0; k < 3; k++) {
      const a = I[s * 3 + k], b = I[s * 3 + (k + 1) % 3]; todos.add(rep[a]);
      const fuera = aris.get(arista(rep[a], rep[b])).filter(o => !dentro.has(o));
      if (aris.get(arista(rep[a], rep[b])).length === 1) { tapa = false; break; }   // borde abierto
      if (!fuera.length) continue;
      if (fuera.some(o => dot(N[o], N[s]) >= ANGULO)) { tapa = false; break; }
      for (const o of fuera) if (dot(N[o], N[s]) < -0.9) reves.add(o); else derecho++;
      siguiente.set(a, b); enBorde.add(rep[a]); enBorde.add(rep[b]);
    }
    // Lo ya hecho no es una tapa: el disco de la luz tiene del revés (normal opuesta) a todos sus vecinos, y el anillo
    // tiene del revés el disco, con los tres vértices en su borde. (Unos pocos vecinos del revés con un vértice fuera
    // son la punta doblada de un tubo, como en la geniculada inferior lateral.)
    const disco = !derecho || [...reves].some(o => [0, 1, 2].every(k => todos.has(rep[I[o * 3 + k]])));
    if (!tapa || disco || [...todos].some(v => !enBorde.has(v))) continue;
    // Lazo del borde, en el sentido de los triángulos de la tapa (con los índices de la tapa, no los del tubo)
    const porRep = new Map([...siguiente].map(([a, b]) => [rep[a], [a, b]]));
    const inicio = siguiente.keys().next().value, lazo = [inicio];
    for (let v = porRep.get(rep[inicio])[1]; rep[v] !== rep[inicio] && lazo.length <= siguiente.size; v = porRep.get(rep[v])[1]) lazo.push(porRep.get(rep[v])[0]);
    if (lazo.length !== siguiente.size) continue;   // borde que no es un solo lazo
    tapas.push({ tris: g, lazo });
  }
  return tapas;
}

// Cambia cada tapa por un anillo. Devuelve los atributos, índices y formas nuevos (o null si no hay tapas).
export function ahuecar({ atributos, indices, formas }, proporcion) {
  const P = atributos.POSITION.datos, tapas = tapasDe(P, indices);
  if (!tapas.length) return null;
  const nv = P.length / 3, quitar = new Set(tapas.flatMap(t => t.tris));
  const nuevos = [];   // [{ de: vértice de la tapa, centro: [x,y,z], dcentro: [por forma] }]
  const tris = [];
  for (let t = 0; t < indices.length / 3; t++) if (!quitar.has(t)) tris.push(indices[t * 3], indices[t * 3 + 1], indices[t * 3 + 2]);
  for (const { lazo } of tapas) {
    const media = (arr, k) => lazo.reduce((s, v) => s + arr[v * 3 + k], 0) / lazo.length;
    const centro = [0, 1, 2].map(k => media(P, k)), dcentro = formas.map(f => [0, 1, 2].map(k => media(f.POSITION.datos, k)));
    const dentro = lazo.map(v => { nuevos.push({ de: v, centro, dcentro }); return nv + nuevos.length - 1; });
    // Mismo sentido que la tapa: el triángulo (a, b, c) de la tapa pasa a (a, b, b') y (a, b', a')
    for (let k = 0; k < lazo.length; k++) {
      const a = lazo[k], b = lazo[(k + 1) % lazo.length], a2 = dentro[k], b2 = dentro[(k + 1) % lazo.length];
      tris.push(a, b, b2, a, b2, a2);
    }
    // La luz: un disco que cierra el anillo, del revés (sus caras miran hacia dentro del vaso). Desde fuera se ve su
    // cara de atrás, que el visor pinta con el color de dentro (oscuro, `colorDentro()`); la pieza sigue cerrada.
    for (let k = 1; k < dentro.length - 1; k++) tris.push(dentro[0], dentro[k + 1], dentro[k]);
  }
  const crecer = (desc, valor) => {
    const n = desc.n, T = desc.datos.constructor, out = new T(desc.datos.length + nuevos.length * n);
    out.set(desc.datos);
    nuevos.forEach((x, i) => { for (let c = 0; c < n; c++) out[(nv + i) * n + c] = valor(x, c); });
    return { ...desc, datos: out };
  };
  const lleva = (x, c, centro) => centro[c] + proporcion * (P[x.de * 3 + c] - centro[c]);
  const atr = Object.fromEntries(Object.entries(atributos).map(([k, d]) => [k, k === 'POSITION'
    ? crecer(d, (x, c) => lleva(x, c, x.centro))
    : crecer(d, (x, c) => d.datos[x.de * d.n + c])]));
  const fs = formas.map((f, i) => Object.fromEntries(Object.entries(f).map(([k, d]) => [k, k === 'POSITION'
    ? crecer(d, (x, c) => x.dcentro[i][c] + proporcion * (d.datos[x.de * 3 + c] - x.dcentro[i][c]))
    : crecer(d, (x, c) => d.datos[x.de * d.n + c])])));
  const max = nv + nuevos.length;
  return { atributos: atr, indices: max > 65535 ? Uint32Array.from(tris) : Uint16Array.from(tris), formas: fs, tapas: tapas.length };
}

// Tipo (arteria, vena…) de cada pieza, de data/modelo3d.js, de todos los modelos (rodilla, hombro…). Un id que
// esté en dos modelos tiene que ser del mismo tipo en los dos (si no, falla).
async function tiposPieza() {
  const { MODELOS_3D } = await import(new URL('../../data/modelo3d.js', import.meta.url));
  const tipos = {};
  for (const [region, M] of Object.entries(MODELOS_3D)) for (const p of M.piezas) {
    if (p.id in tipos && tipos[p.id] !== p.tipo) throw new Error(`${p.id}: tipo ${tipos[p.id]} en un modelo y ${p.tipo} en ${region}`);
    tipos[p.id] = p.tipo;
  }
  return tipos;
}

export async function procesar(buffer) {
  const { j, lb, bin, acc } = leerGLB(buffer), tipo = await tiposPieza();
  const partes = [bin.subarray(0, lb)]; let largo = lb;
  const anadir = (datos, plantilla, extra = {}) => {
    while (largo % 4) { partes.push(Buffer.alloc(1)); largo++; }
    const buf = Buffer.from(datos.buffer, datos.byteOffset, datos.byteLength); partes.push(buf);
    j.bufferViews.push({ buffer: 0, byteOffset: largo, byteLength: buf.length, ...extra }); largo += buf.length;
    const a = { bufferView: j.bufferViews.length - 1, componentType: plantilla.componentType, count: datos.length / COMPONENTES[plantilla.type], type: plantilla.type };
    if (plantilla.normalized) a.normalized = true;
    if (plantilla.min) {   // POSITION y desplazamientos de forma: min y max obligatorios
      const n = COMPONENTES[a.type], mn = Array(n).fill(Infinity), mx = Array(n).fill(-Infinity);
      for (let i = 0; i < datos.length; i++) { mn[i % n] = Math.min(mn[i % n], datos[i]); mx[i % n] = Math.max(mx[i % n], datos[i]); }
      a.min = mn; a.max = mx;
    }
    j.accessors.push(a); return j.accessors.length - 1;
  };
  const informe = {};
  for (const nodo of j.nodes) {
    if (nodo.mesh == null || !(nodo.name in LUZ_DE(tipo))) continue;
    const malla = j.meshes[nodo.mesh];
    if (malla.primitives.length !== 1) throw new Error(`${nodo.name}: más de una primitiva`);
    const pr = malla.primitives[0];
    const desc = i => ({ datos: acc(i), n: COMPONENTES[j.accessors[i].type], acc: j.accessors[i] });
    const entrada = {
      atributos: Object.fromEntries(Object.entries(pr.attributes).map(([k, i]) => [k, desc(i)])),
      indices: acc(pr.indices),
      formas: (pr.targets || []).map(t => Object.fromEntries(Object.entries(t).map(([k, i]) => [k, desc(i)]))),
    };
    const r = ahuecar(entrada, LUZ[tipo[nodo.name]]);
    if (!r) continue;
    for (const [k, d] of Object.entries(r.atributos)) pr.attributes[k] = anadir(d.datos, d.acc, { target: 34962 });
    pr.indices = anadir(r.indices, { componentType: r.indices instanceof Uint32Array ? 5125 : 5123, type: 'SCALAR' }, { target: 34963 });
    if (pr.targets) pr.targets = r.formas.map(f => Object.fromEntries(Object.entries(f).map(([k, d]) => [k, anadir(d.datos, d.acc)])));
    informe[nodo.name] = r.tapas;
  }
  while (largo % 4) { partes.push(Buffer.alloc(1)); largo++; }
  j.buffers[0].byteLength = largo;
  let js = Buffer.from(JSON.stringify(j)); if (js.length % 4) js = Buffer.concat([js, Buffer.alloc(4 - js.length % 4, 0x20)]);
  const cab = Buffer.alloc(12), cj = Buffer.alloc(8), cb = Buffer.alloc(8);
  cab.writeUInt32LE(0x46546C67, 0); cab.writeUInt32LE(2, 4); cab.writeUInt32LE(12 + 8 + js.length + 8 + largo, 8);
  cj.writeUInt32LE(js.length, 0); cj.writeUInt32LE(0x4E4F534A, 4); cb.writeUInt32LE(largo, 0); cb.writeUInt32LE(0x004E4942, 4);
  return { glb: Buffer.concat([cab, cj, js, cb, ...partes]), informe };
}
const LUZ_DE = tipo => Object.fromEntries(Object.entries(tipo).filter(([, t]) => t in LUZ));

if (import.meta.url === `file://${process.argv[1]}`) {
  const [, , entrada, salida] = process.argv;
  if (!entrada || !salida) { console.error('Uso: node tools/modelo-3d/vasos-huecos.mjs <entrada.glb> <salida.glb>'); process.exit(1); }
  const { glb, informe } = await procesar(readFileSync(entrada));
  writeFileSync(salida, glb);
  const total = Object.values(informe).reduce((s, n) => s + n, 0);
  console.log(`Vasos huecos: ${total} tapas cambiadas por anillos en ${Object.keys(informe).length} vasos`);
  for (const [id, n] of Object.entries(informe)) console.log(`  ${id}: ${n}`);
}
