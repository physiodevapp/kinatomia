#!/usr/bin/env node
// kinatomia · prueba DESCARTADA del paso 3e (decisión 2 del usuario, 2026-12-13; docs/hombro/inventario.md, «Paso 3e»): que la fascia
// braquial (y, si se pide, la piel y el subcutáneo de la axila) siga a los músculos de debajo con los pesos de la piel
// virtual, en lugar del campo suavizado de hombro-esqueleto.mjs. Sobre el .glb sin comprimir y sin formas (descomprimir.mjs
// del publicado), antes de hombro-formas.mjs. No lo carga la app.
//
//   node tools/modelo-3d/hombro-fascia-pesos.mjs <entrada.glb> <salida.glb> [--piezas fascia_braquial[,piel,grasa_subcutanea]]
//
// Por qué: los pesos salen de un solo campo suavizado en el espacio (gaussiana de 22 mm; lección 6 de la rodilla) salvo lo
// pegado al hueso (2–10 mm), que va con sus pesos crudos. La porción larga del tríceps y el dorsal ancho pasan junto al húmero
// y la escápula y se mueven con pesos más «duros» que la fascia que los tapa, que va con el campo suavizado: al elevar, la
// fascia se queda atrás y el músculo asoma (paso 3d, «Decisión 2»).
// Qué hace: a cada vértice de las piezas pedidas le busca el vértice más cercano de un músculo o tendón con piel (DEBAJO) y,
// si está a menos de ALCANCE_MM, le pone sus pesos: del todo hasta CERCA_MM y mezclados con los suyos de CERCA_MM a ALCANCE_MM
// (para que no haya un escalón). Mezclar dos juegos de 4 pesos da hasta 8: se quedan los 4 mayores, normalizados, en 8 bits
// con suma exacta 255 (como hombro-esqueleto.mjs). En la piel y el subcutáneo, solo si ese músculo es de la axila (AXILA) y con
// su propio alcance (la grasa los separa del músculo). Las cifras son del dibujo, no clínicas.
// Resultado (medido con medir-hombro.mjs --glb, inventario «Paso 3e»): solo con la fascia, la flexión mejora (lo que asoma por la
// fascia a 120°, 2 209 → 1 966 mm²) pero en el plano escapular y la abducción la fascia se despega de la porción larga del tríceps,
// que pasa de 25–100 a 300–1 050 mm² (sumadas las vistas) (todo lo que asoma, 2 047 → 3 013 a 120° en el plano escapular); con la piel y el
// subcutáneo de la axila, lo de por delante de la piel se duplica o triplica. Descartada (decisión 2: una sola prueba): NO está
// en la cadena del exportador; se queda para poder repetirla.
import { readFileSync, writeFileSync } from 'node:fs';
import { MODELOS_3D } from '../../data/modelo3d.js';
import { RIGIDAS } from './hombro-esqueleto.mjs';

export const CERCA_MM = 5, ALCANCE_MM = 15, CERCA_PIEL_MM = 10, ALCANCE_PIEL_MM = 30;
export const AXILA = ['dorsal_ancho', 'redondo_mayor', 'triceps_largo', 'coracobraquial', 'biceps_corto'];   // el pliegue posterior y el fondo de la axila; no el pectoral (la piel del pecho)
const H = MODELOS_3D.hombro, TIPO = Object.fromEntries(H.piezas.map(p => [p.id, p.tipo])), RIGIDA = new Set(Object.values(RIGIDAS).flat());

function leer(buffer) {
  const b = Buffer.from(buffer), lj = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + lj)), bin0 = 20 + lj + 8, bin = b.subarray(bin0, bin0 + b.readUInt32LE(20 + lj));
  if ((J.extensionsUsed || []).includes('EXT_meshopt_compression')) throw new Error('el .glb está comprimido: pásalo antes por descomprimir.mjs');
  const vista = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], k = { VEC3: 3, VEC4: 4, SCALAR: 1 }[a.type], tam = { 5126: 4, 5125: 4, 5123: 2, 5121: 1 }[a.componentType];
    return { a, k, tam, paso: v.byteStride || tam * k, dv: new DataView(bin.buffer, bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0)), fn: { 5126: 'Float32', 5125: 'Uint32', 5123: 'Uint16', 5121: 'Uint8' }[a.componentType] }; };
  const leerAcc = i => { const x = vista(i), n = x.a.normalized ? { 5121: 255, 5123: 65535 }[x.a.componentType] : 1; return Float64Array.from({ length: x.a.count * x.k }, (_, q) => x.dv['get' + x.fn](Math.floor(q / x.k) * x.paso + (q % x.k) * x.tam, true) / n); };
  const escribirAcc = (i, datos) => { const x = vista(i), n = x.a.normalized ? { 5121: 255, 5123: 65535 }[x.a.componentType] : 1;
    for (let q = 0; q < datos.length; q++) x.dv['set' + x.fn](Math.floor(q / x.k) * x.paso + (q % x.k) * x.tam, Math.round(datos[q] * n), true); };
  const M = {};
  for (const nd of J.nodes) { if (nd.mesh === undefined) continue; const pr = J.meshes[nd.mesh].primitives[0]; if (pr.targets?.length) throw new Error(`${nd.name}: el .glb ya tiene formas (hazlo antes de hombro-formas.mjs)`);
    const g = { P: leerAcc(pr.attributes.POSITION) }; if (pr.attributes.JOINTS_0 !== undefined) { g.aJ = pr.attributes.JOINTS_0; g.aW = pr.attributes.WEIGHTS_0; g.J = leerAcc(g.aJ); g.W = leerAcc(g.aW); } M[nd.name] = g; }
  return { b, M, escribirAcc };
}

// rejilla de vértices para el más cercano
function rejillaVertices(fuentes, celda) {
  const m = new Map(), k = (x, y, z) => x + ',' + y + ',' + z;
  for (const [id, g] of fuentes) for (let i = 0; i < g.P.length / 3; i++) { const c = k(...[0, 1, 2].map(q => Math.floor(g.P[3 * i + q] / celda))); (m.get(c) || m.set(c, []).get(c)).push([id, i]); }
  return { m, k, celda };
}
function masCercano(R, M, p, tope) {
  const c = p.map(x => Math.floor(x / R.celda)), r = Math.ceil(tope / R.celda); let mejor = tope * tope, sol = null;
  for (let x = c[0] - r; x <= c[0] + r; x++) for (let y = c[1] - r; y <= c[1] + r; y++) for (let z = c[2] - r; z <= c[2] + r; z++) { const l = R.m.get(R.k(x, y, z)); if (!l) continue;
    for (const [id, i] of l) { const P = M[id].P, d2 = (P[3 * i] - p[0]) ** 2 + (P[3 * i + 1] - p[1]) ** 2 + (P[3 * i + 2] - p[2]) ** 2; if (d2 < mejor) { mejor = d2; sol = [id, i]; } } }
  return sol && { id: sol[0], i: sol[1], mm: Math.sqrt(mejor) * 1000 };
}
const juego = (g, i) => { const r = new Map(); for (let k = 0; k < 4; k++) { const w = g.W[4 * i + k]; if (w > 0) r.set(g.J[4 * i + k], (r.get(g.J[4 * i + k]) || 0) + w); } return r; };

export function seguir(buffer, piezas = ['fascia_braquial'], log = console.log) {
  const L = leer(buffer), M = L.M;
  const debajo = Object.keys(M).filter(id => ['musculo', 'tendon'].includes(TIPO[id]) && M[id].J && !RIGIDA.has(id));
  const R = rejillaVertices(debajo.map(id => [id, M[id]]), 0.005), informe = {};
  for (const id of piezas) { const g = M[id]; if (!g?.J) throw new Error(`${id}: no está o no lleva piel`);
    const piel = TIPO[id] === 'piel' || TIPO[id] === 'grasa', cerca = piel ? CERCA_PIEL_MM : CERCA_MM, alcance = piel ? ALCANCE_PIEL_MM : ALCANCE_MM;
    const n = g.P.length / 3, J = Float64Array.from(g.J), W = Float64Array.from(g.W), cuenta = {}; let tocados = 0;
    for (let i = 0; i < n; i++) { const p = [g.P[3 * i], g.P[3 * i + 1], g.P[3 * i + 2]], c = masCercano(R, M, p, alcance / 1000); if (!c || (piel && !AXILA.includes(c.id))) continue;
      const t = Math.min(1, Math.max(0, (alcance - c.mm) / (alcance - cerca))); if (t <= 0) continue;
      const a = juego(g, i), b = juego(M[c.id], c.i), m = new Map(); for (const [j, w] of a) m.set(j, (m.get(j) || 0) + (1 - t) * w); for (const [j, w] of b) m.set(j, (m.get(j) || 0) + t * w);
      const top = [...m].sort((x, y) => y[1] - x[1]).slice(0, 4), s = top.reduce((x, [, w]) => x + w, 0);
      // 8 bits con suma exacta 255 (el primero se lleva el resto)
      const w8 = top.map(([, w]) => Math.round(w / s * 255)); w8[0] = 255 - w8.slice(1).reduce((x, y) => x + y, 0);
      for (let k = 0; k < 4; k++) { J[4 * i + k] = top[k]?.[0] ?? 0; W[4 * i + k] = (w8[k] ?? 0) / 255; }
      tocados++; cuenta[c.id] = (cuenta[c.id] || 0) + 1; }
    L.escribirAcc(g.aJ, J); L.escribirAcc(g.aW, W);
    informe[id] = { vertices: n, tocados, siguen: cuenta }; log(`${id}: ${tocados} de ${n} vértices siguen a ${Object.entries(cuenta).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k} ${v}`).join(', ')}`); }
  return { glb: L.b, informe };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2), ip = args.indexOf('--piezas'), piezas = ip >= 0 ? args.splice(ip, 2)[1].split(',') : ['fascia_braquial'], [entrada, salida] = args;
  if (!entrada || !salida) { console.error('Uso: node tools/modelo-3d/hombro-fascia-pesos.mjs <entrada.glb> <salida.glb> [--piezas fascia_braquial,piel,grasa_subcutanea]'); process.exit(1); }
  const { glb } = seguir(readFileSync(entrada), piezas); writeFileSync(salida, glb);
}
