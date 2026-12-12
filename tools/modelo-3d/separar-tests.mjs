#!/usr/bin/env node
// Hallazgo H18 (cierre de la rodilla, 2026-12-07): en tres tests el hueso que se mueve entraba en el de enfrente
// (cajón posterior desde 4 mm, rotación a 90° en sus extremos, deslizamiento lateral de la rótula desde 7,5 mm).
// Un hueso no entra en otro: al desplazarse, resbala sobre él. Esta herramienta calcula, por valor del test, cuánto
// tiene que apartarse el hueso que se mueve —en su propio sistema: la tibia hacia distal, la rótula hacia
// anterior— para quedar a HOLGURA_MM del de enfrente, y lo imprime como la tabla `separa` de data/movimientos3d.js.
// La cifra del deslizador (los mm o grados del test, con su fuente) no cambia; la separación es del modelo, no de
// una fuente. No la carga la app ni se despliega. Sin navegador: los huesos son rígidos y la pose sale de poseHuesos().
//
//   node tools/modelo-3d/separar-tests.mjs               calcula e imprime las tablas (para pegarlas en los datos)
//   node tools/modelo-3d/separar-tests.mjs --comprobar   con los datos actuales: holgura mínima de cada test, valor a valor
//
// Si cambian rodilla.glb, el eje o los acoplamientos de la flexión, o el rango de un test: volver a lanzarla, y
// después meniscos.mjs y colateral.mjs (miden contra los huesos ya posados).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { GEO, mundoDeEscena } from './cartilago.mjs';

const { sub, dot, cruz, mas, pt, cercaTri, rejilla, soldar } = GEO;
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const HOLGURA_MM = 0.2;       // hueso con hueso (cada cartílago sale como mucho 0,15 mm, y menos donde se acercan)
export const PASOS = 32, TOPE_MM = 6, MAX_MM = 8;
export const DIRECCION = { tibia: 'distal', rotula: 'anterior' };

function firmada(R, p, tope) { const { P, idx, m, celda, k, f } = R; let mejor = tope * tope, sig = 1; const r = Math.ceil(tope / celda), c = p.map(f), vistos = new Set();
  for (let x = c[0] - r; x <= c[0] + r; x++) for (let y = c[1] - r; y <= c[1] + r; y++) for (let z = c[2] - r; z <= c[2] + r; z++) { const l = m.get(k(x, y, z)); if (!l) continue;
    for (const t of l) { if (vistos.has(t)) continue; vistos.add(t); const A = pt(P, idx[t]), B = pt(P, idx[t + 1]), C = pt(P, idx[t + 2]), e = sub(p, cercaTri(p, A, B, C)), d2 = dot(e, e); if (d2 < mejor) { mejor = d2; sig = dot(e, cruz(sub(B, A), sub(C, A))) < 0 ? -1 : 1; } } }
  return sig * Math.sqrt(mejor); }

export async function preparar() {
  const imp = (...r) => import(pathToFileURL(path.join(RAIZ, ...r)).href);
  await imp('tests/dom-shim.mjs');
  const THREE = await imp('lib/vendor/three/three.module.js'), { GLTFLoader } = await imp('lib/vendor/three/addons/loaders/GLTFLoader.js');
  const { MeshoptDecoder } = await imp('lib/vendor/three/addons/libs/meshopt_decoder.module.js');
  const { MOVIMIENTOS_3D } = await imp('data/movimientos3d.js'), { poseHuesos, rotarPunto } = await imp('lib/movimiento3d.js');
  const puntos = JSON.parse(fs.readFileSync(path.join(RAIZ, 'modelos/rodilla-puntos.json'), 'utf8')), todos = MOVIMIENTOS_3D.rodilla;
  const glb = fs.readFileSync(path.join(RAIZ, 'modelos/rodilla.glb'));
  const gltf = await new Promise((ok, ko) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), '', ok, ko)); gltf.scene.updateMatrixWorld(true);
  const mundo = mundoDeEscena(THREE, gltf.scene);
  // Cada hueso: su rejilla y muestras de su superficie (vértices, centros de cara y medios de arista, con los de su cartílago)
  const H = {}; for (const [h, c] of [['femur', 'cartilago_femur'], ['tibia', 'cartilago_tibia'], ['rotula', 'cartilago_rotula']]) {
    const g = mundo(h), s = soldar(Array.from(g.P), Array.from(g.idx)), S = [];
    for (let i = 0; i < s.P.length / 3; i++) S.push(pt(s.P, i));
    for (let t = 0; t < s.idx.length; t += 3) { const a = pt(s.P, s.idx[t]), b = pt(s.P, s.idx[t + 1]), d = pt(s.P, s.idx[t + 2]); S.push(a.map((x, j) => (x + b[j] + d[j]) / 3), a.map((x, j) => (x + b[j]) / 2), b.map((x, j) => (x + d[j]) / 2), d.map((x, j) => (x + a[j]) / 2)); }
    const cg = mundo(c); for (let i = 0; i < cg.P.length / 3; i++) S.push(pt(cg.P, i));
    H[h] = { R: rejilla(s.P, s.idx, 0.004), S };
  }
  const hacer = (p, g = []) => g.reduce((q, x) => x.desplazar ? mas(q, x.desplazar) : rotarPunto(q, x.pivote, x.eje, x.grados), p);
  const deshacer = (p, g = []) => g.slice().reverse().reduce((q, x) => x.desplazar ? sub(q, x.desplazar) : rotarPunto(q, x.pivote, x.eje, -x.grados), p);
  // Holgura (mm, negativa = dentro) entre el hueso que mueve el test y el fémur, en un valor, con una separación dada
  const holgura = (mov, valor, sepMm = null) => { const hueso = mov.mueve.includes('tibia') ? 'tibia' : 'rotula';
    const m = sepMm === null ? mov : { ...mov, separa: { direccion: DIRECCION[hueso], tabla: [[valor, sepMm]] } };
    const g = poseHuesos(m, valor, puntos, todos)[hueso], tope = TOPE_MM / 1000; let min = tope;
    for (const p of H[hueso].S) min = Math.min(min, firmada(H.femur.R, hacer(p, g), tope));
    for (const p of H.femur.S) min = Math.min(min, firmada(H[hueso].R, deshacer(p, g), tope));
    return { hueso, mm: min * 1000 }; };
  return { todos, holgura };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { todos, holgura } = await preparar(), comprobar = process.argv.includes('--comprobar');
  for (const mov of todos.filter(m => m.tipo)) { const [a, b] = mov.rango, n = comprobar ? PASOS * 2 : PASOS;
    if (comprobar) { let peor = Infinity, en = a; for (let k = 0; k <= n; k++) { const v = a + (b - a) * k / n, h = holgura(mov, v).mm; if (h < peor) { peor = h; en = v; } }
      console.log(`${mov.id}: holgura mínima ${peor.toFixed(2)} mm (en ${en.toFixed(1)})${mov.separa ? `; se aparta hasta ${Math.max(...mov.separa.tabla.map(x => x[1]))} mm` : ''}`); continue; }
    const sin = { ...mov, separa: undefined }, ref = Math.min(HOLGURA_MM, holgura(sin, mov.referencia).mm), tabla = []; let peor = Infinity;
    for (let k = 0; k <= n; k++) { const v = +(a + (b - a) * k / n).toFixed(3); let s = 0, h = holgura(sin, v, 0); peor = Math.min(peor, h.mm);
      for (let it = 0; it < 40 && h.mm < ref - 0.005 && s < MAX_MM; it++) { s += Math.max(0.02, ref - h.mm); h = holgura(sin, v, s); }
      tabla.push([v, +(Math.ceil(s * 20) / 20).toFixed(2)]); }
    if (tabla.every(x => !x[1])) { console.log(`${mov.id}: nada (holgura mínima ${peor.toFixed(2)} mm)`); continue; }
    // un punto de cada dos, con lo más que piden él y sus dos vecinos (la recta entre dos puntos nunca queda por
    // debajo de lo calculado en medio), redondeado hacia arriba a 0,1 mm
    const corta = tabla.filter((x, i) => i % 2 === 0).map(([v], j) => [+v.toFixed(2), Math.ceil(Math.max(...[2 * j - 1, 2 * j, 2 * j + 1].map(i => tabla[i]?.[1] ?? 0)) * 10 - 1e-9) / 10]);
    console.log(`${mov.id}: sin separar entraba ${(-peor).toFixed(2)} mm; holgura pedida ${ref.toFixed(2)} mm\n      separa: { direccion: '${DIRECCION[holgura(sin, a).hueso]}', tabla: ${JSON.stringify(corta).replace(/,/g, ', ')} },`); }
}
