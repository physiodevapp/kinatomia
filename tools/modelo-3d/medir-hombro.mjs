#!/usr/bin/env node
// Mide qué se superpone mal en modelos/hombro.glb al mover el hombro (kinatomia, paso 3; decisión 11 de
// docs/hombro/inventario.md: la herramienta de medir con tres grados de libertad, antes de cualquier arreglo). No
// corrige nada, no la carga la app y no se despliega.
//
//   node tools/modelo-3d/medir-hombro.mjs --salida <carpeta fuera del repo>
//        [--poses elevacion_plano_escapular@14,30,60,90,120]   movimiento@valores; cada valor puede llevar
//                       /plano/rotación (tres grados de libertad: plano de elevación, elevación y rotación axial, solo
//                       para medir: p. ej. elevacion_plano_escapular@90/0/40 = abducción coronal a 90° con 40° de
//                       rotación externa, con el ritmo de la escápula de ese movimiento)
//        [--paso 1.5]   tamaño del píxel de las vistas, en mm
//        [--visor]      comprueba en el visor real (Chromium, Playwright) que su pose es la de aquí
//        [--criterio]   sale con 2 si no se cumple el criterio (tools/modelo-3d/criterio-hombro.mjs)
//        [--sin-contacto]  sin el deslizamiento escapulotorácico de `hombro.deslizamiento` (el «antes» del paso 3b)
//        [--sin-formas]    sin las formas por ángulo del .glb (hombro-formas.mjs)
//        [--glb <ruta>]    mide otro .glb (comprimido o no; con las formas dentro o con su hombro-formas.glb al lado) en lugar del
//                          publicado (paso 3e: para comparar una prueba antes de publicarla; con --visor, el visor sigue con el publicado)
//
// La pose sale del mismo motor que usa el visor (girosHombro de lib/movimiento3d.js, lección 9 de la rodilla) y la
// piel lineal se aplica aquí con los pesos del .glb publicado, igual que la tarjeta gráfica; --visor lo comprueba
// leyendo vértices ya posados del visor (SkinnedMesh.getVertexPosition) y midiendo la mayor diferencia. Mide, en cada
// pose y contra el reposo (lo que ya trae el modelo no cuenta):
//   1. Interpenetración: hueso o cartílago dentro de otro (cm² de superficie del uno dentro del otro, por pares de
//      segmentos); la cabeza separada de la glenoides (hueco mínimo entre los dos cartílagos); cada pieza blanda dentro
//      de un hueso (vértices nuevos y profundidad en mm), con las cápsulas, ligamentos, rodete y discos aparte.
//   2. Triángulos dados la vuelta respecto a su giro (por pieza; la piel aparte).
//   3. Lo que asoma desde fuera, en 12 vistas con rayos paralelos (un píxel de --paso mm): una pieza por delante de su
//      fascia (capa 3) a menos de 15 mm de ella, una pieza honda (capas 5–9) como lo primero que se ve, la cara de dentro
//      de una pieza cerrada como lo primero que se ve (vista de entrada, capas 3–9) y otra pieza por delante de la piel
//      a menos de 30 mm (con piel).
//   4. «Pegado al hueso»: vértices con piel a menos de 2 mm de un hueso con menos de 0,8 de peso en su segmento.
// Escribe <salida>/medicion.json e informe.md (con la tabla del criterio).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MODELOS_3D } from '../../data/modelo3d.js';
import { MOVIMIENTOS_3D } from '../../data/movimientos3d.js';
import { girosHombro, aplicarGiros, segmentosHombro, INTERMEDIOS_HOMBRO, transformacionesHombro, elevacionDe, reposoHombro } from '../../lib/movimiento3d.js';
import { pesosFormasHombro } from '../../lib/modelo3d.js';
import { descomprimir } from './descomprimir.mjs';
import { juntarFormas } from './separar-formas.mjs';
import { GEO } from './cartilago.mjs';
import { HUESOS_SEGMENTO } from './hombro-esqueleto.mjs';
import { CORTES } from './hombro-dibujadas.mjs';
import { tablaCriterio, evaluar } from './criterio-hombro.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : (process.argv[i + 1] ?? true); };
const tiene = n => process.argv.includes('--' + n);
const H = MODELOS_3D.hombro, PIEZA = Object.fromEntries(H.piezas.map(p => [p.id, p]));
export const FASCIAS = ['fascia_deltoidea', 'fascia_pectoral', 'fascia_braquial', 'fascia_cervical_superficial'];
const LAMINAS = new Set(['fascia', 'capsula', 'bursa', 'piel']);   // translúcidas o abiertas: sin «cara de dentro»
const r2 = Math.SQRT1_2;
export const VISTAS = { anterior: [0, 0, 1], posterior: [0, 0, -1], lateral: [-1, 0, 0], superior: [0, 1, 0], anterolateral: [-r2, 0, r2], posterolateral: [-r2, 0, -r2],
  superolateral: [-r2, r2, 0], anterosuperior: [0, r2, r2], posterosuperior: [0, r2, -r2], inferolateral: [-r2, -r2, 0], anteroinferior: [0, -r2, r2], posteroinferior: [0, -r2, -r2] };
const { sub, dot, pt, cruz } = GEO;

// ───────── el modelo publicado: mallas, pesos y de qué hueso cuelga cada rígida ─────────
// Desde el paso 3d las formas van aparte (H.formas; separar-formas.mjs): si está su archivo (al lado del .glb), se juntan.
export async function cargarModelo(ruta = path.join(RAIZ, H.archivo), rutaFormas = path.join(path.dirname(ruta), path.basename(H.formas))) {
  const b = fs.existsSync(rutaFormas) ? await juntarFormas(fs.readFileSync(ruta), fs.readFileSync(rutaFormas)) : await descomprimir(fs.readFileSync(ruta)), lj = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + lj)), bin = b.subarray(28 + lj);
  const acc = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], k = { VEC3: 3, VEC4: 4, SCALAR: 1 }[a.type], tam = { 5126: 4, 5125: 4, 5123: 2, 5121: 1 }[a.componentType], paso = v.byteStride || tam * k;
    const dv = new DataView(bin.buffer, bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0)), fn = { 5126: 'getFloat32', 5125: 'getUint32', 5123: 'getUint16', 5121: 'getUint8' }[a.componentType], n = a.normalized ? { 5121: 255, 5123: 65535 }[a.componentType] : 1;
    return Float64Array.from({ length: a.count * k }, (_, q) => dv[fn](Math.floor(q / k) * paso + (q % k) * tam, true) / n); };
  const padre = {}; J.nodes.forEach((n, i) => (n.children || []).forEach(c => { padre[c] = i; }));
  const segs = J.skins[0].joints.map(j => J.nodes[j].name.replace(/^seg_/, '')), M = {};
  J.nodes.forEach((n, i) => { if (n.mesh === undefined) return; if (n.translation || n.rotation || n.scale || n.matrix) throw new Error(`${n.name}: nodo con transformación`);
    const pr = J.meshes[n.mesh].primitives[0], g = { P: acc(pr.attributes.POSITION), idx: Uint32Array.from(acc(pr.indices)) };
    if (pr.attributes.JOINTS_0 !== undefined) { const jj = acc(pr.attributes.JOINTS_0); g.J = Uint8Array.from(jj, x => x); g.W = acc(pr.attributes.WEIGHTS_0); g.segs = segs; }
    // formas por ángulo (hombro-formas.mjs): se suman en reposo, antes de la piel, como en el visor
    else g.rigida = padre[i] !== undefined ? J.nodes[padre[i]].name.replace(/^seg_/, '') : 'torax';
    if (pr.targets?.length) { g.formas = pr.targets.map(t => acc(t.POSITION)); g.nombresFormas = J.meshes[n.mesh].extras?.targetNames || []; }
    M[n.name] = g; });
  return M;
}
const puntosHombro = () => ({ ...JSON.parse(fs.readFileSync(path.join(RAIZ, H.puntos), 'utf8')), ...JSON.parse(fs.readFileSync(path.join(RAIZ, H.esqueleto), 'utf8')).puntos });

// Matriz { R, t } de unos giros (para transformar rápido y para invertir)
function matriz(giros) { const o = aplicarGiros([0, 0, 0], giros), c = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(e => sub(aplicarGiros(e, giros), o)); return { R: [0, 1, 2].map(i => c.map(v => v[i])), t: o }; }
const aplicar = (A, p) => [0, 1, 2].map(i => A.R[i][0] * p[0] + A.R[i][1] * p[1] + A.R[i][2] * p[2] + A.t[i]);
const inversa = A => { const Ri = [0, 1, 2].map(i => [0, 1, 2].map(j => A.R[j][i])); return { R: Ri, t: [0, 1, 2].map(i => -(Ri[i][0] * A.t[0] + Ri[i][1] * A.t[1] + Ri[i][2] * A.t[2])) }; };
// `forma`: { mov, angulo, referencia } para mezclar las formas por ángulo de ese movimiento (sin ella, sin formas)
export function posar(M, giros, forma = null) {
  const T = Object.fromEntries(segmentosHombro().map(s => [s, matriz(giros[s] || [])])), out = {};
  for (const [id, g] of Object.entries(M)) { const n = g.P.length / 3, Q = new Float64Array(3 * n);
    let base = g.P; if (forma && g.formas) { const w = pesosFormasHombro(g.nombresFormas, forma.mov, forma.angulo, forma.referencia); if (w.some(Boolean)) { base = Float64Array.from(g.P); w.forEach((x, k) => { if (x) for (let q = 0; q < base.length; q++) base[q] += x * g.formas[k][q]; }); } }
    for (let i = 0; i < n; i++) { const p = pt(base, i); let q;
      if (g.rigida) q = aplicar(T[g.rigida], p);
      else { q = [0, 0, 0]; for (let k = 0; k < 4; k++) { const w = g.W[4 * i + k]; if (!w) continue; const r = aplicar(T[g.segs[g.J[4 * i + k]]], p); q[0] += w * r[0]; q[1] += w * r[1]; q[2] += w * r[2]; } }
      Q[3 * i] = q[0]; Q[3 * i + 1] = q[1]; Q[3 * i + 2] = q[2]; }
    out[id] = Q; }
  return { P: out, T };
}

// ───────── dentro de un hueso: rejilla de 1 mm por hueso, en reposo (paridad por columnas) y su profundidad ─────────
export function rejillaDentro(P, idx, h = 0.001) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]); }
  const o = lo.map(x => x - 2 * h), d = [0, 1, 2].map(i => Math.ceil((hi[i] - o[i]) / h) + 3), dentro = new Uint8Array(d[0] * d[1] * d[2]), col = new Map();
  for (let t = 0; t < idx.length; t += 3) { const a = pt(P, idx[t]), b = pt(P, idx[t + 1]), c = pt(P, idx[t + 2]);
    const i0 = Math.floor((Math.min(a[0], b[0], c[0]) - o[0]) / h - 0.5), i1 = Math.ceil((Math.max(a[0], b[0], c[0]) - o[0]) / h - 0.5), j0 = Math.floor((Math.min(a[1], b[1], c[1]) - o[1]) / h - 0.5), j1 = Math.ceil((Math.max(a[1], b[1], c[1]) - o[1]) / h - 0.5);
    for (let i = Math.max(0, i0); i <= Math.min(d[0] - 1, i1); i++) for (let j = Math.max(0, j0); j <= Math.min(d[1] - 1, j1); j++) { const x = o[0] + (i + 0.5) * h, y = o[1] + (j + 0.5) * h;
      const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(den) < 1e-18) continue;
      const l1 = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / den, l2 = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / den, l3 = 1 - l1 - l2;
      if (l1 < 0 || l2 < 0 || l3 < 0) continue; const k = i + d[0] * j; (col.get(k) || col.set(k, []).get(k)).push(l1 * a[2] + l2 * b[2] + l3 * c[2]); } }
  for (const [k, zs] of col) { zs.sort((x, y) => x - y); for (let q = 0; q + 1 < zs.length; q += 2) { const k0 = Math.max(0, Math.ceil((zs[q] - o[2]) / h - 0.5)), k1 = Math.min(d[2] - 1, Math.floor((zs[q + 1] - o[2]) / h - 0.5)); for (let z = k0; z <= k1; z++) dentro[k + d[0] * d[1] * z] = 1; } }
  // profundidad: pasos de 1 mm hasta salir (6 vecinos, BFS desde fuera), recortada a 30 mm
  const prof = new Uint8Array(dentro.length), cola = []; let ini = 0;
  for (let x = 0; x < dentro.length; x++) if (dentro[x]) prof[x] = 255; else cola.push(x);
  const pasos = [1, -1, d[0], -d[0], d[0] * d[1], -d[0] * d[1]];
  while (ini < cola.length) { const x = cola[ini++], v = dentro[x] ? prof[x] : 0; if (v >= 30) continue; for (const s of pasos) { const y = x + s; if (y < 0 || y >= dentro.length || prof[y] !== 255) continue; prof[y] = v + 1; cola.push(y); } }
  return { o, d, h, prof };
}
export const enRejilla = (G, p) => { const i = Math.floor((p[0] - G.o[0]) / G.h), j = Math.floor((p[1] - G.o[1]) / G.h), k = Math.floor((p[2] - G.o[2]) / G.h);
  if (i < 0 || j < 0 || k < 0 || i >= G.d[0] || j >= G.d[1] || k >= G.d[2]) return 0; const v = G.prof[i + G.d[0] * (j + G.d[1] * k)]; return v === 255 ? 30 : v; };

// Triángulos de las tapas de los cortes del recorte (en reposo, con los tres vértices a menos de 0,6 mm de un plano de corte):
// lo que se ve por un corte no cuenta (el brazo apunta a la cámara en muchas vistas y se ve su sección).
export function tapas(g) { const e = 6e-4, m = new Uint8Array(g.idx.length / 3), en = (p, k, c) => Math.abs(p[k] - c) < e;
  for (let t = 0; t < g.idx.length; t += 3) { const v = [0, 1, 2].map(q => pt(g.P, g.idx[t + q]));
    if ([['y', CORTES.torax], ['y', CORTES.brazo], ['y', CORTES.cuello], ['x', CORTES.medial]].some(([k, c]) => v.every(p => en(p, k === 'y' ? 1 : 0, c)))) m[t / 3] = 1; }
  return m; }
// ───────── vistas: rasterizado ortográfico ─────────
function vistas(M, P, paso, infoPieza) {
  const out = {}, h = paso / 1000;
  for (const [nombre, w] of Object.entries(VISTAS)) {
    const arriba = Math.abs(w[1]) > 0.9 ? [0, 0, -Math.sign(w[1])] : [0, 1, 0], u0 = cruz(arriba, w), lu = Math.hypot(...u0), u = u0.map(x => x / lu), v = cruz(w, u);
    const L = 0.36, n = Math.ceil(2 * L / h), N = n * n;
    const buf = () => ({ d: new Float32Array(N).fill(-Infinity), id: new Int16Array(N).fill(-1), atras: new Uint8Array(N), tapa: new Uint8Array(N) });
    const E = buf(), F = buf(), Mu = buf(), S = buf(), O = buf(), ids = Object.keys(M);
    ids.forEach((id, ii) => { const info = infoPieza[id], Q = P[id], idx = M[id].idx, tapa = (M[id].tapas ??= tapas(M[id]));
      const cats = []; if (info.capa >= 3) cats.push(E); if (FASCIAS.includes(id)) cats.push(F); if (info.tipo === 'musculo' || info.tipo === 'tendon') cats.push(Mu); if (id === 'piel') cats.push(S); else cats.push(O);
      for (let t = 0; t < idx.length; t += 3) { const a = pt(Q, idx[t]), b = pt(Q, idx[t + 1]), c = pt(Q, idx[t + 2]);
        const A = [dot(a, u), dot(a, v), dot(a, w)], B = [dot(b, u), dot(b, v), dot(b, w)], C = [dot(c, u), dot(c, v), dot(c, w)];
        const den = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]); if (Math.abs(den) < 1e-14) continue;
        const atras = den < 0 ? 1 : 0;   // la cara mira hacia fuera de la cámara
        const i0 = Math.max(0, Math.floor((Math.min(A[0], B[0], C[0]) + L) / h)), i1 = Math.min(n - 1, Math.floor((Math.max(A[0], B[0], C[0]) + L) / h)), j0 = Math.max(0, Math.floor((Math.min(A[1], B[1], C[1]) + L) / h)), j1 = Math.min(n - 1, Math.floor((Math.max(A[1], B[1], C[1]) + L) / h));
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const x = -L + (i + 0.5) * h, y = -L + (j + 0.5) * h;
          const l1 = ((B[1] - C[1]) * (x - C[0]) + (C[0] - B[0]) * (y - C[1])) / den, l2 = ((C[1] - A[1]) * (x - C[0]) + (A[0] - C[0]) * (y - C[1])) / den, l3 = 1 - l1 - l2;
          if (l1 < 0 || l2 < 0 || l3 < 0) continue; const z = l1 * A[2] + l2 * B[2] + l3 * C[2], k = i + n * j;
          for (const X of cats) if (z > X.d[k]) { X.d[k] = z; X.id[k] = ii; X.atras[k] = atras; X.tapa[k] = tapa[t / 3]; } } } });
    const cuenta = () => ({}), r = { asomaFascia: cuenta(), hondo: cuenta(), caraDentro: cuenta(), piel: cuenta() }, mas = (o, id) => { o[id] = (o[id] || 0) + 1; };
    for (let k = 0; k < N; k++) {
      if (Mu.id[k] >= 0 && F.id[k] >= 0 && !Mu.tapa[k] && Mu.d[k] > F.d[k] && Mu.d[k] - F.d[k] < 0.015) mas(r.asomaFascia, ids[Mu.id[k]]);
      if (E.id[k] >= 0 && !E.tapa[k]) { const id = ids[E.id[k]], info = infoPieza[id]; if (info.capa >= 5) mas(r.hondo, id); if (E.atras[k] && !LAMINAS.has(info.tipo)) mas(r.caraDentro, id); }
      if (O.id[k] >= 0 && S.id[k] >= 0 && !O.tapa[k] && O.d[k] > S.d[k] && O.d[k] - S.d[k] < 0.03) mas(r.piel, ids[O.id[k]]);
    }
    out[nombre] = r;
  }
  return out;
}

// ───────── triángulos vueltos: la normal posada frente a la de reposo girada con los pesos de sus vértices ─────────
function vueltos(M, P, T) {
  const r = {};
  for (const [id, g] of Object.entries(M)) { if (g.rigida) continue; let n = 0; const Q = P[id];
    const Rv = i => { const R = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (let k = 0; k < 4; k++) { const w = g.W[4 * i + k]; if (!w) continue; const A = T[g.segs[g.J[4 * i + k]]].R; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) R[a][b] += w * A[a][b]; } return R; };
    for (let t = 0; t < g.idx.length; t += 3) { const [a, b, c] = [g.idx[t], g.idx[t + 1], g.idx[t + 2]];
      const n0 = cruz(sub(pt(g.P, b), pt(g.P, a)), sub(pt(g.P, c), pt(g.P, a))), n1 = cruz(sub(pt(Q, b), pt(Q, a)), sub(pt(Q, c), pt(Q, a)));
      const R = Rv(a), m = [0, 1, 2].map(i => R[i][0] * n0[0] + R[i][1] * n0[1] + R[i][2] * n0[2]);
      if (dot(m, n1) < 0 && Math.hypot(...n0) > 1e-12) n++; }
    if (n) r[id] = n; }
  return r;
}

// ───────── superficie de A dentro de B (cm²), por centroides de triángulos ─────────
const GRUPOS_HUESO = { humero: ['humero', 'cartilago_humero'], escapula: ['escapula', 'cartilago_glenoides'], clavicula: ['clavicula'], torax: HUESOS_SEGMENTO.torax };
const PARES = [['humero', 'escapula'], ['humero', 'clavicula'], ['humero', 'torax'], ['escapula', 'torax'], ['clavicula', 'escapula'], ['clavicula', 'torax']];

export async function medir({ poses, paso = 1.5, sinContacto = false, sinFormas = false, glb = undefined }) {
  const M = await cargarModelo(glb), pts = puntosHombro(), info = Object.fromEntries(H.piezas.map(p => [p.id, p]));
  const huesoDe = {}; for (const [s, ids] of Object.entries(GRUPOS_HUESO)) for (const id of ids) huesoDe[id] = s;
  // rejilla de 1 mm; 0,5 mm en los cartílagos articulares (capas de 1,5 mm a 2 mm del de enfrente)
  const rejillas = {}; for (const id of Object.keys(huesoDe)) rejillas[id] = rejillaDentro(M[id].P, M[id].idx, /^cartilago_(humero|glenoides)$/.test(id) ? 0.0005 : 0.001);
  // segmento de cada hueso (para llevar un punto a su reposo)
  const seg = id => huesoDe[id];
  const dentroDeGrupo = (T, grupo, q, salvo = null) => { let m = 0, cual = null; for (const id of GRUPOS_HUESO[grupo]) { if (id === salvo) continue; const p = aplicar(inversa(T[seg(id)]), q), x = enRejilla(rejillas[id], p); if (x > m) { m = x; cual = id; } } return { mm: m, cual }; };
  const Rcab = GEO.rejilla(Array.from(M.cartilago_glenoides.P), Array.from(M.cartilago_glenoides.idx), 0.004);
  const unaPose = (mov, valor, opciones) => {
    const giros = girosHombro(mov, valor, pts, opciones), { P, T } = posar(M, giros, sinFormas ? null : { mov: mov.id, angulo: valor, referencia: mov.referencia }), r = { mov: mov.id, angulo: valor, opciones, huesos: {}, blandos: {}, cabeza: {}, vistas: null, vueltos: null };
    // 1a. hueso en hueso
    for (const [a, b] of PARES) { let cm2 = 0; for (const [x, y] of [[a, b], [b, a]]) for (const id of GRUPOS_HUESO[x]) { const g = M[id], Q = P[id];
      for (let t = 0; t < g.idx.length; t += 3) { const p0 = pt(Q, g.idx[t]), p1 = pt(Q, g.idx[t + 1]), p2 = pt(Q, g.idx[t + 2]), c = [0, 1, 2].map(k => (p0[k] + p1[k] + p2[k]) / 3);
        if (dentroDeGrupo(T, y, c).mm > 0) cm2 += Math.hypot(...cruz(sub(p1, p0), sub(p2, p0))) / 2 * 1e4; } }
      r.huesos[`${a}–${b}`] = { cm2: +cm2.toFixed(3) }; }
    // 1b. la cabeza en la glenoides: hueco mínimo entre los dos cartílagos (la glenoides llevada a la pose de la escápula)
    { const Ti = inversa(T.escapula), Q = P.cartilago_humero; let m = Infinity; for (let i = 0; i < Q.length / 3; i += 2) m = Math.min(m, GEO.dist(Rcab, aplicar(Ti, pt(Q, i)), 0.02)); r.cabeza.huecoMm = +(m * 1000).toFixed(2); }
    // 1c. blandos en hueso
    for (const [id, g] of Object.entries(M)) { if (huesoDe[id] || /^disco_[ct]\d/.test(id) || /^cartilago_costal/.test(id)) continue; const Q = P[id]; let n = 0, mm = 0, cual = null; const dentro = new Uint8Array(Q.length / 3);
      const prof = new Uint8Array(Q.length / 3);
      for (let i = 0; i < Q.length / 3; i++) { let best = { mm: 0 }; for (const s of Object.keys(GRUPOS_HUESO)) { const x = dentroDeGrupo(T, s, pt(Q, i)); if (x.mm > best.mm) best = x; } if (best.mm > 0) { dentro[i] = 1; prof[i] = best.mm; n++; if (best.mm > mm) { mm = best.mm; cual = best.cual; } } }
      r.blandos[id] = { dentro: n, mm, hueso: cual, ligamento: ['capsula', 'ligamento', 'menisco'].includes(info[id].tipo), _mask: dentro, _prof: prof }; }
    if (mov.hombro.rotacion) { const u0 = sub(pts.eje_humero_distal, pts.centro_cabeza_humeral), X = transformacionesHombro(mov, valor, pts, opciones); r.elevacion = +elevacionDe(X.humero.R.map(f => dot(f, u0)), reposoHombro(pts).T).toFixed(2); }
    r.vueltos = vueltos(M, P, T); r.vueltos.piel ??= 0;
    r.vistas = vistas(M, P, paso, info);
    return r;
  };
  const movs = Object.fromEntries(MOVIMIENTOS_3D.hombro.map(m => [m.id, sinContacto ? { ...m, hombro: { ...m.hombro, deslizamiento: null } } : m]));
  const reposo = unaPose(MOVIMIENTOS_3D.hombro[0], MOVIMIENTOS_3D.hombro[0].referencia, {});
  const res = [];
  for (const { mov, valor, opciones } of poses) { const r = unaPose(movs[mov], valor, opciones);
    for (const [par, x] of Object.entries(r.huesos)) x.nuevoCm2 = +Math.max(0, x.cm2 - reposo.huesos[par].cm2).toFixed(3);
    for (const [id, x] of Object.entries(r.blandos)) { let nuevos = 0; for (let i = 0; i < x._mask.length; i++) if (x._mask[i] && !reposo.blandos[id]._mask[i]) nuevos++; x.nuevos = nuevos; if (!nuevos) x.mm = 0;
      // paso 4, solo informa (la regla sigue igual): la profundidad de los vértices nuevos (`mm` es la de todos los que están dentro,
      // también los que ya lo estaban en reposo)
      let mmN = 0; for (let i = 0; i < x._mask.length; i++) if (x._mask[i] && !reposo.blandos[id]._mask[i]) mmN = Math.max(mmN, x._prof[i]); x.mmNuevos = mmN; delete x._mask; delete x._prof; if (!x.dentro && !nuevos) delete r.blandos[id]; }
    const p2 = paso * paso;
    for (const [vista, v] of Object.entries(r.vistas)) for (const [campo, o] of Object.entries(v)) for (const id of Object.keys(o)) { const nuevo = (o[id] - (reposo.vistas[vista][campo][id] || 0)) * p2; if (nuevo > 0) o[id] = +nuevo.toFixed(1); else delete o[id]; }
    for (const id of Object.keys(r.vueltos)) r.vueltos[id] = Math.max(0, r.vueltos[id] - (reposo.vueltos[id] || 0));
    res.push(r); }
  for (const x of Object.values(reposo.blandos)) { delete x._mask; delete x._prof; }
  // 4. pegado al hueso (de los pesos; no depende de la pose)
  const pegado = pegadoAlHueso(M);
  return { fecha: new Date().toISOString().slice(0, 10), paso, capas: Object.fromEntries(H.piezas.map(p => [p.id, p.capa])), vistas: Object.keys(VISTAS), reposo: { huesos: reposo.huesos, cabeza: reposo.cabeza, blandosDentro: Object.fromEntries(Object.entries(reposo.blandos).filter(([, x]) => x.dentro).map(([k, x]) => [k, x.dentro])) }, poses: res, pegado };
}

function pegadoAlHueso(M) {
  const R = {}; for (const [s, ids] of Object.entries(GRUPOS_HUESO)) { const P = [], idx = []; for (const id of ids) { const o = P.length / 3; P.push(...M[id].P); for (const i of M[id].idx) idx.push(i + o); } R[s] = GEO.rejilla(P, idx, 0.004); }
  const deSeg = s => { if (GRUPOS_HUESO[s]) return { [s]: 1 }; const m = /^(\w+?)_(\w+)_(\d+)$/.exec(s), par = Object.keys(INTERMEDIOS_HOMBRO).find(p => s.startsWith(p + '_')), [a, b] = par.split('_'), f = +s.slice(par.length + 1) / 100; void m; return { [a]: 1 - f, [b]: f }; };
  let n = 0, bajo = 0;
  for (const g of Object.values(M)) { if (g.rigida) continue;
    for (let i = 0; i < g.P.length / 3; i++) { const p = pt(g.P, i); let s0 = null, d0 = 0.002; for (const [s, r] of Object.entries(R)) { const d = GEO.dist(r, p, 0.002); if (d < d0) { d0 = d; s0 = s; } } if (!s0) continue;
      let w = 0; for (let k = 0; k < 4; k++) { const x = g.W[4 * i + k]; if (x) w += x * (deSeg(g.segs[g.J[4 * i + k]])[s0] || 0); } n++; if (w < 0.8) bajo++; } }
  return { vertices: n, bajo08: bajo, pct: +(100 * bajo / Math.max(1, n)).toFixed(2) };
}

// ───────── --visor: la pose del visor real es la de aquí ─────────
async function comprobarVisor(movId, valor, M) {
  const { servir, cargarChromium } = await import('../../tests/servidor.mjs'), chromium = await cargarChromium(), srv = await servir(RAIZ), b = await chromium.launch();
  try { const page = await b.newPage({ viewport: { width: 900, height: 900 } });
    await page.goto(srv.url + 'index.html?region=hombro', { waitUntil: 'networkidle' });
    await page.waitForFunction(() => document.querySelector('.visor-3d')?.estado, null, { timeout: 120000 });
    await page.evaluate(async () => { const T = (await import(new URL('entrena-3d.js', location.href).href)).THREE; window.__T = T; T.Object3D.prototype.onBeforeRender = function () { if (this.isScene) window.__escena = this; }; });
    await page.evaluate(([m, v]) => document.querySelector('.visor-3d').movimiento(m, v), [movId, valor]);
    await page.waitForTimeout(500);
    const ids = ['piel', 'deltoides_acromial', 'supraespinoso', 'capsula_glenohumeral', 'humero', 'escapula', 'clavicula', 'pectoral_mayor_esternocostal', 'rodete_glenoideo', 'glenohumeral_inferior'];
    const visor = await page.evaluate(ids => { const T = window.__T, out = {}, v = new T.Vector3(); window.__escena.updateMatrixWorld(true);
      window.__escena.traverse(o => { if (!o.isMesh || !ids.includes(o.name) || out[o.name]) return; const n = o.geometry.attributes.position.count, r = [];
        if (o.isSkinnedMesh) o.skeleton.update();
        for (let i = 0; i < n; i += 37) { if (o.isSkinnedMesh || o.morphTargetInfluences?.length) o.getVertexPosition(i, v); else v.fromBufferAttribute(o.geometry.attributes.position, i); v.applyMatrix4(o.matrixWorld); r.push([i, v.x, v.y, v.z]); } out[o.name] = r; }); return out; }, ids);
    const mov = MOVIMIENTOS_3D.hombro.find(m => m.id === movId), { P } = posar(M, girosHombro(mov, valor, puntosHombro()), { mov: movId, angulo: valor, referencia: mov.referencia });
    let max = 0, n = 0, donde = '';
    for (const [id, filas] of Object.entries(visor)) for (const [i, x, y, z] of filas) { const q = pt(P[id], i), d = Math.hypot(q[0] - x, q[1] - y, q[2] - z) * 1000; n++; if (d > max) { max = d; donde = id; } }
    return { angulo: valor, vertices: n, maxMm: +max.toFixed(4), donde, piezas: Object.keys(visor).length };
  } finally { await b.close(); srv.cerrar?.(); }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const SALIDA = arg('salida', null);
  if (!SALIDA) { console.error('Falta --salida <carpeta> (fuera del repo)'); process.exit(1); }
  if (!path.relative(RAIZ, path.resolve(SALIDA)).startsWith('..')) { console.error('--salida tiene que estar fuera del repo'); process.exit(1); }
  fs.mkdirSync(SALIDA, { recursive: true });
  const poses = String(arg('poses', 'elevacion_plano_escapular@14,30,60,90,120')).split(';').flatMap(g => { const [mov, vals] = g.split('@');
    return vals.split(',').map(x => { const [valor, plano, rotacion] = x.split('/').map(Number); return { mov, valor, opciones: { ...(Number.isFinite(plano) ? { plano } : {}), ...(Number.isFinite(rotacion) ? { rotacion } : {}) } }; }); });
  const t0 = Date.now(), m = await medir({ poses, paso: +arg('paso', 1.5), sinContacto: tiene('sin-contacto'), sinFormas: tiene('sin-formas'), glb: tiene('glb') ? path.resolve(arg('glb')) : undefined }); m.sinContacto = tiene('sin-contacto'); m.sinFormas = tiene('sin-formas');
  if (tiene('visor')) { const M = await cargarModelo(); m.visor = await comprobarVisor(poses.at(-1).mov, poses.at(-1).valor, M); console.log('visor', JSON.stringify(m.visor)); }
  fs.writeFileSync(path.join(SALIDA, 'medicion.json'), JSON.stringify(m, null, 1));
  const tabla = tablaCriterio(m);
  const L = [`# Medición del movimiento del hombro (${m.fecha})`, '', `Poses: ${poses.map(p => `${p.mov}@${p.valor}${p.opciones.plano != null ? '/' + p.opciones.plano : ''}${p.opciones.rotacion != null ? '/' + p.opciones.rotacion : ''}`).join(', ')} · píxel ${m.paso} mm · ${m.vistas.length} vistas · ${((Date.now() - t0) / 1000).toFixed(0)} s`, '',
    `Reposo: hueco cabeza–glenoides ${m.reposo.cabeza.huecoMm} mm; hueso en hueso ${JSON.stringify(m.reposo.huesos)}; «pegado al hueso» ${m.pegado.pct} % (${m.pegado.bajo08} de ${m.pegado.vertices}).`, '', tabla, '', '## Por pose', ''];
  for (const p of m.poses) { L.push(`### ${p.mov} a ${p.angulo}°${Object.keys(p.opciones).length ? ' ' + JSON.stringify(p.opciones) : ''}`, '');
    L.push(`- Hueso en hueso (nuevo, cm²): ${Object.entries(p.huesos).map(([k, x]) => `${k} ${x.nuevoCm2}`).join(' · ')}`);
    L.push(`- Hueco cabeza–glenoides: ${p.cabeza.huecoMm} mm`);
    const bl = Object.entries(p.blandos).filter(([, x]) => x.nuevos).sort((a, b) => b[1].nuevos - a[1].nuevos).slice(0, 12);
    L.push(`- Blandos en hueso (vértices nuevos · mm): ${bl.map(([k, x]) => `${k} ${x.nuevos} · ${x.mm} (${x.hueso})`).join('; ') || 'ninguno'}`);
    L.push(`- Triángulos vueltos: ${Object.entries(p.vueltos).filter(([, n]) => n).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, n]) => `${k} ${n}`).join(' · ') || 'ninguno'}`);
    for (const campo of ['asomaFascia', 'hondo', 'caraDentro', 'piel']) { const peor = Object.entries(p.vistas).flatMap(([v, o]) => Object.entries(o[campo]).map(([id, mm2]) => [`${id} (${v})`, mm2])).sort((a, b) => b[1] - a[1]).slice(0, 6);
      L.push(`- ${campo} (mm², nuevo): ${peor.map(([k, x]) => `${k} ${x}`).join(' · ') || '0'}`); }
    L.push(''); }
  if (m.visor) L.push(`Visor real: ${m.visor.vertices} vértices de ${m.visor.piezas} piezas a ${m.visor.angulo}°, mayor diferencia ${m.visor.maxMm} mm (${m.visor.donde}).`);
  fs.writeFileSync(path.join(SALIDA, 'informe.md'), L.join('\n') + '\n');
  console.log(tabla);
  if (tiene('criterio') && !evaluar(m).ok) process.exit(2);
}
