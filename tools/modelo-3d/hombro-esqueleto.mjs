// ============================================================
// kinatomia · TOOLS/MODELO-3D/HOMBRO-ESQUELETO.MJS
// Paso 3 del hombro (docs/hombro/inventario.md, «Paso 3»): el esqueleto y la piel virtual del hombro, sobre el .glb sin
// comprimir (después de hombro-dibujadas.mjs y antes de comprimir.mjs; lo llama exportar_hombro.py). No lo carga la app.
//
//   node tools/modelo-3d/hombro-esqueleto.mjs <entrada.glb> <salida.glb> [--json modelos/hombro-esqueleto.json]
//   node tools/modelo-3d/hombro-esqueleto.mjs --sellar modelos/hombro.glb modelos/hombro-esqueleto.json
//
// 1. Puntos del esqueleto (PUNTOS_HOMBRO de lib/movimiento3d.js), medidos en las mallas del modelo (un sujeto, el de
//    Z-Anatomy; no son cifras de una fuente): centro de la cabeza humeral (esfera ajustada a su cartílago), eje del
//    húmero (centro de su corte), centros de las articulaciones esternoclavicular y acromioclavicular (centro de sus
//    discos) y los puntos de la ISB (Wu 2005) para los marcos del tórax, la escápula y la clavícula: ángulo acromial
//    (AA), trígono espinal (TS), ángulo inferior (AI), incisura yugular (IJ), lo más bajo del cuerpo del esternón (en
//    lugar de la apófisis xifoides, PX), C7 y T8 (lo más posterior de sus espinosas). Van a modelos/hombro-esqueleto.json
//    (no a hombro-puntos.json, que son las zonas del contrato de ids), con el SHA-256 del .glb publicado (--sellar).
// 2. Esqueleto: un hueso por segmento (seg_torax, la raíz, quieta; seg_clavicula, seg_escapula, seg_humero) y los
//    intermedios de INTERMEDIOS_HOMBRO (seg_<a>_<b>_<pct>), todos en el origen y sin giro (la matriz de enlace es la
//    identidad): el visor les pone la transformación del motor (girosHombro) tal cual.
// 3. Pesos: el método de la rodilla (exportar.py, paso 6c), pasado a Node y a cuatro segmentos. Las piezas de RIGIDAS van
//    enteras con su hueso; las demás, por vértice: peso ∝ (1 − (d − dmin)/BANDA)² / (d + 1)^POTENCIA (d, distancia en mm a
//    la superficie de cada segmento), suavizado en el espacio (media gaussiana de SUAVE_MM sobre una rejilla de VOXEL_MM
//    con los pesos de todas las piezas, las rígidas como anclas) salvo lo pegado a un hueso (ANCLA_MM). Un solo campo
//    para todas (lección 6 de la rodilla): un músculo y la fascia o la piel que lo tapan se mueven igual. La piel y el
//    subcutáneo toman el campo pero no entran en él (como en la rodilla). Después, cada vértice reparte entre sus dos
//    segmentos de más peso (los demás se descartan) y ese par se pasa a su cadena de intermedios.
// ============================================================
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { GEO } from './cartilago.mjs';
import { SEGMENTOS_HOMBRO, INTERMEDIOS_HOMBRO, segmentosHombro, PUNTOS_HOMBRO } from '../../lib/movimiento3d.js';
import { CORTES } from './hombro-dibujadas.mjs';

const { sub, dot, pt, rejilla, dist } = GEO;
const TORAX = ['manubrio', 'esternon_cuerpo', ...Array.from({ length: 8 }, (_, i) => `costilla_${i + 1}`), ...Array.from({ length: 7 }, (_, i) => `cartilago_costal_${i + 1}`),
  ...['c3', 'c4', 'c5', 'c6', 'c7', 't1', 't2', 't3', 't4', 't5', 't6', 't7', 't8'].map(v => `vertebra_${v}`)];
export const HUESOS_SEGMENTO = { torax: TORAX, clavicula: ['clavicula'], escapula: ['escapula'], humero: ['humero'] };
const DISCOS = ['c3_c4', 'c4_c5', 'c5_c6', 'c6_c7', 'c7_t1', 't1_t2', 't2_t3', 't3_t4', 't4_t5', 't5_t6', 't6_t7', 't7_t8'].map(d => `disco_${d}`);
export const RIGIDAS = {
  torax: [...TORAX, ...DISCOS],
  clavicula: ['clavicula'],
  escapula: ['escapula', 'cartilago_glenoides', 'rodete_glenoideo', 'coracoacromial', 'escapular_transverso_sup'],
  humero: ['humero', 'cartilago_humero', 'lig_humeral_transverso', 'vaina_intertubercular'],
};
export const NO_SUMAN = ['piel', 'grasa_subcutanea'];
export const POTENCIA = 3, BANDA = 40, SUAVE_MM = 22, VOXEL_MM = 3, ANCLA_MM = [2, 10], CERCA_MM = 15, PESO_MIN = 0.004;

// ---------- lectura del .glb (sin comprimir) ----------
function leerGLB(buffer) {
  const b = Buffer.from(buffer), lj = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + lj)), bin0 = 20 + lj + 8, binLen = b.readUInt32LE(20 + lj);
  if ((J.extensionsUsed || []).includes('EXT_meshopt_compression')) throw new Error('el .glb está comprimido: pásalo antes por descomprimir.mjs');
  const bin = b.subarray(bin0, bin0 + binLen);
  const acc = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], k = { VEC3: 3, SCALAR: 1 }[a.type], tam = { 5126: 4, 5125: 4, 5123: 2, 5121: 1 }[a.componentType], paso = v.byteStride || tam * k;
    const dv = new DataView(bin.buffer, bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0)), fn = { 5126: 'getFloat32', 5125: 'getUint32', 5123: 'getUint16', 5121: 'getUint8' }[a.componentType];
    return Float64Array.from({ length: a.count * k }, (_, q) => dv[fn](Math.floor(q / k) * paso + (q % k) * tam, true)); };
  const mallas = {};
  for (const n of J.nodes) if (n.mesh !== undefined) { if (n.translation || n.rotation || n.scale || n.matrix) throw new Error(`${n.name}: nodo con transformación`);
    const pr = J.meshes[n.mesh].primitives[0]; mallas[n.name] = { P: Array.from(acc(pr.attributes.POSITION)), idx: Array.from(acc(pr.indices)), malla: n.mesh }; }
  return { b, J, bin, mallas };
}

// ---------- 1. puntos ----------
const centroide = P => { const c = [0, 0, 0], n = P.length / 3; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c[k] += P[3 * i + k] / n; return c; };
const r5 = v => v.map(x => +x.toFixed(5));
// Esfera de mínimos cuadrados (algebraica): |p|² = 2 c·p + k
function esfera(P) {
  const A = Array.from({ length: 4 }, () => [0, 0, 0, 0]), y = [0, 0, 0, 0];
  for (let i = 0; i < P.length / 3; i++) { const p = pt(P, i), f = [2 * p[0], 2 * p[1], 2 * p[2], 1], r = dot(p, p);
    for (let a = 0; a < 4; a++) { y[a] += f[a] * r; for (let c = 0; c < 4; c++) A[a][c] += f[a] * f[c]; } }
  for (let c = 0; c < 4; c++) { let m = c; for (let r = c + 1; r < 4; r++) if (Math.abs(A[r][c]) > Math.abs(A[m][c])) m = r; [A[c], A[m]] = [A[m], A[c]]; [y[c], y[m]] = [y[m], y[c]];
    for (let r = 0; r < 4; r++) if (r !== c) { const k = A[r][c] / A[c][c]; for (let q = 0; q < 4; q++) A[r][q] -= k * A[c][q]; y[r] -= k * y[c]; } }
  const c = [0, 1, 2].map(i => y[i] / A[i][i]); return { centro: c, radio: Math.sqrt(y[3] / A[3][3] + dot(c, c)) };
}
export function puntosEsqueleto(M, zonas) {
  const vs = id => Array.from({ length: M[id].P.length / 3 }, (_, i) => pt(M[id].P, i));
  const max = (id, f, filtro = () => true) => vs(id).filter(filtro).reduce((a, p) => (!a || f(p) > f(a) ? p : a), null);
  const cab = esfera(M.cartilago_humero.P);
  // eje del húmero: centro de lo que queda en los 15 mm de encima de su corte
  const hum = vs('humero').filter(p => p[1] < CORTES.brazo + 0.015), distal = centroide(hum.flat());
  const ac = centroide(M.disco_ac.P), ec = centroide(M.disco_ec.P);
  // AA: lo más lateral y posterior del acromion (escápula a menos de 40 mm de su rótulo y por encima de la glenoides)
  const AA = max('escapula', p => (-p[0] - p[2]) / Math.SQRT2, p => Math.hypot(...sub(p, zonas.acromion)) < 0.04 && p[1] > zonas.fosa_glenoidea[1]);
  const AI = max('escapula', p => -p[1]);
  // TS: en el borde medial (lo más medial de cada franja de 3 mm de altura, y a menos de 10 mm de lo más medial de toda la
  // escápula), el punto a la altura de la recta de la espina vista de frente (del rótulo del acromion por el de la espina)
  const franjas = new Map(); for (const p of vs('escapula')) { const k = Math.floor(p[1] / 0.003); franjas.set(k, Math.max(franjas.get(k) ?? -Infinity, p[0])); }
  const xmax = Math.max(...franjas.values()), a = zonas.acromion, d = sub(zonas.espina_escapular, a), yRecta = x => a[1] + (x - a[0]) * d[1] / d[0];
  const TS = max('escapula', p => -Math.abs(p[1] - yRecta(p[0])), p => p[0] >= franjas.get(Math.floor(p[1] / 0.003)) - 0.003 && p[0] > xmax - 0.01);
  const linea = CORTES.lineaMedia;
  const IJ = max('manubrio', p => p[1], p => Math.abs(p[0] - linea) < 0.008);
  const PX = max('esternon_cuerpo', p => -p[1], p => Math.abs(p[0] - linea) < 0.008);
  const C7 = max('vertebra_c7', p => -p[2]), T8 = max('vertebra_t8', p => -p[2]);
  const p = { centro_cabeza_humeral: cab.centro, eje_humero_distal: distal, articulacion_ec: ec, articulacion_ac: ac, angulo_acromial: AA, trigono_espinal: TS,
    angulo_inferior: AI, incisura_yugular: IJ, xifoides: PX, c7: C7, t8: T8 };
  for (const k of PUNTOS_HOMBRO) if (!p[k]) throw new Error(`no sale el punto ${k}`);
  return { puntos: Object.fromEntries(PUNTOS_HOMBRO.map(k => [k, r5(p[k])])), radioCabezaMm: +(cab.radio * 1000).toFixed(1) };
}

// ---------- 3. pesos ----------
// Distancia euclídea exacta en una rejilla (Felzenszwalb y Huttenlocher), en vóxeles al cuadrado
function edt1(f, n) { const d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1); let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
  for (let q = 1; q < n; q++) { if (f[q] === Infinity) continue; if (f[v[k]] === Infinity) { v[k] = q; continue; }
    let s; while (true) { s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); if (s <= z[k] && k > 0) k--; else break; } if (s <= z[k]) { v[k] = q; continue; } k++; v[k] = q; z[k] = s; z[k + 1] = Infinity; }
  if (f[v[0]] === Infinity) { d.fill(Infinity); return d; }
  k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + f[v[k]]; } return d; }
export function edt(semilla, dims) {
  const [nx, ny, nz] = dims, D = Float64Array.from(semilla, s => s ? 0 : Infinity), id = (i, j, k) => i + nx * (j + ny * k);
  const pasada = (n, idxDe) => { const f = new Float64Array(n); for (const base of idxDe.bases) { for (let q = 0; q < n; q++) f[q] = D[idxDe.at(base, q)]; const d = edt1(f, n); for (let q = 0; q < n; q++) D[idxDe.at(base, q)] = d[q]; } };
  const bases = (a, b) => { const r = []; for (let y = 0; y < b; y++) for (let x = 0; x < a; x++) r.push([x, y]); return r; };
  pasada(nx, { bases: bases(ny, nz), at: ([j, k], q) => id(q, j, k) });
  pasada(ny, { bases: bases(nx, nz), at: ([i, k], q) => id(i, q, k) });
  pasada(nz, { bases: bases(nx, ny), at: ([i, j], q) => id(i, j, q) });
  return D.map(Math.sqrt);
}
function desenfocar(F, dims, sigma) {   // gaussiana separable, en vóxeles
  const r = Math.ceil(2 * sigma), w = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-0.5 * ((i - r) / sigma) ** 2)), [nx, ny, nz] = dims, paso = [1, nx, nx * ny];
  let A = F;
  for (let eje = 0; eje < 3; eje++) { const B = new Float64Array(A.length), n = dims[eje], s = paso[eje];
    for (let x = 0; x < A.length; x++) { const c = Math.floor(x / s) % n; let acc = 0; for (let o = -r; o <= r; o++) { const q = c + o; if (q < 0 || q >= n) continue; acc += w[o + r] * A[x + o * s]; } B[x] = acc; } A = B; }
  return A;
}
export function pesos(M) {
  const S = SEGMENTOS_HOMBRO, rigida = Object.fromEntries(Object.entries(RIGIDAS).flatMap(([s, ids]) => ids.map(id => [id, s])));
  for (const id of Object.keys(rigida)) if (!M[id]) throw new Error(`${id}: no está en el .glb`);
  // rejilla común
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const g of Object.values(M)) for (let i = 0; i < g.P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], g.P[i]); hi[i % 3] = Math.max(hi[i % 3], g.P[i]); }
  const h = VOXEL_MM / 1000, o = lo.map(x => x - 0.02), dims = [0, 1, 2].map(i => Math.ceil((hi[i] + 0.02 - o[i]) / h) + 1), N = dims[0] * dims[1] * dims[2];
  const vox = p => [0, 1, 2].map(i => Math.min(dims[i] - 1, Math.max(0, Math.round((p[i] - o[i]) / h)))), id = ([i, j, k]) => i + dims[0] * (j + dims[1] * k);
  const muestra = (F, p) => { const u = [0, 1, 2].map(q => Math.min(dims[q] - 1.001, Math.max(0, (p[q] - o[q]) / h))), b0 = u.map(Math.floor), w = u.map((x, q) => x - b0[q]); let s = 0;
    for (let c = 0; c < 8; c++) { const d = [c & 1, (c >> 1) & 1, (c >> 2) & 1]; s += F[id([b0[0] + d[0], b0[1] + d[1], b0[2] + d[2]])] * d.reduce((m, e, q) => m * (e ? w[q] : 1 - w[q]), 1); } return s; };
  // distancia de cada vóxel a cada segmento (semillas: puntos de sus triángulos cada ≤ 1 mm) y rejillas exactas para lo cercano
  const campo = {}, exacta = {};
  for (const s of S) { const sem = new Uint8Array(N), P = [], idx = [];
    for (const hid of HUESOS_SEGMENTO[s]) { const g = M[hid], o0 = P.length / 3; P.push(...g.P); for (const i of g.idx) idx.push(i + o0); }
    for (let t = 0; t < idx.length; t += 3) { const a = pt(P, idx[t]), b = pt(P, idx[t + 1]), c = pt(P, idx[t + 2]), n = Math.max(1, Math.ceil(Math.max(Math.hypot(...sub(a, b)), Math.hypot(...sub(a, c)), Math.hypot(...sub(b, c))) / 0.001));
      for (let u = 0; u <= n; u++) for (let v = 0; u + v <= n; v++) { const p = [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * u / n + (c[k] - a[k]) * v / n); sem[id(vox(p))] = 1; } }
    campo[s] = edt(sem, dims).map(x => x * VOXEL_MM); exacta[s] = rejilla(P, idx, 0.006); }
  const distancias = p => { const d = {}; for (const s of S) { const a = muestra(campo[s], p); d[s] = a < CERCA_MM ? dist(exacta[s], p, (CERCA_MM + 2 * VOXEL_MM) / 1000) * 1000 : a; } return d; };
  const crudo = d => { const dmin = Math.min(...Object.values(d)), w = {}; let t = 0; for (const s of S) { w[s] = Math.max(0, 1 - (d[s] - dmin) / BANDA) ** 2 / (d[s] + 1) ** POTENCIA; t += w[s]; } for (const s of S) w[s] /= t; return w; };
  // acumulado en la rejilla (todas las piezas menos NO_SUMAN; las rígidas al 100 % con su segmento)
  const acum = Object.fromEntries(S.map(s => [s, new Float64Array(N)])), cuenta = new Float64Array(N), datos = {};
  for (const [pid, g] of Object.entries(M)) { const n = g.P.length / 3, s0 = rigida[pid], D = [], W = [];
    for (let i = 0; i < n; i++) { const p = pt(g.P, i); let w; if (s0) w = Object.fromEntries(S.map(s => [s, +(s === s0)])); else { const d = distancias(p); D.push(d); w = crudo(d); W.push(w); }
      if (!NO_SUMAN.includes(pid)) { const x = id(vox(p)); cuenta[x]++; for (const s of S) acum[s][x] += w[s]; } }
    datos[pid] = { D, W }; }
  const sigma = SUAVE_MM / VOXEL_MM, C = desenfocar(cuenta, dims, sigma), suave = Object.fromEntries(S.map(s => [s, desenfocar(acum[s], dims, sigma)]));
  const pares = Object.keys(INTERMEDIOS_HOMBRO), resultado = {}, pegado = [];
  const segs = segmentosHombro(), ix = Object.fromEntries(segs.map((s, i) => [s, i]));
  for (const [pid, g] of Object.entries(M)) { const n = g.P.length / 3, J = new Uint8Array(4 * n), Wt = new Float32Array(4 * n);
    if (rigida[pid]) { for (let i = 0; i < n; i++) { J[4 * i] = ix[rigida[pid]]; Wt[4 * i] = 1; } resultado[pid] = { J, W: Wt }; continue; }
    for (let i = 0; i < n; i++) { const p = pt(g.P, i), d = datos[pid].D[i], c = muestra(C, p), w0 = datos[pid].W[i];
      const s0 = S.reduce((a, s) => d[s] < d[a] ? s : a, S[0]), t = c > 1e-6 ? Math.min(1, Math.max(0, (d[s0] - ANCLA_MM[0]) / (ANCLA_MM[1] - ANCLA_MM[0]))) : 0;
      const w = {}; for (const s of S) w[s] = (1 - t) * w0[s] + (t ? t * muestra(suave[s], p) / c : 0);
      if (d[s0] < 2) pegado.push(w[s0]);
      // los dos segmentos de más peso, y su par en la cadena de intermedios
      const [a, b] = [...S].sort((x, y) => w[y] - w[x]), total = w[a] + w[b];
      const par = pares.find(q => q === `${a}_${b}` || q === `${b}_${a}`), [pa, pb] = par.split('_'), f = w[pb] / total, cadena = [pa, ...INTERMEDIOS_HOMBRO[par].map(x => `${par}_${x}`), pb];
      const x = f * (cadena.length - 1), k = Math.min(Math.floor(x), cadena.length - 2), fr = x - k;
      const lista = [[cadena[k], 1 - fr], [cadena[k + 1], fr]].filter(([, v]) => v >= PESO_MIN), sw = lista.reduce((s, [, v]) => s + v, 0);
      lista.forEach(([sg, v], q) => { J[4 * i + q] = ix[sg]; Wt[4 * i + q] = v / sw; }); }
    resultado[pid] = { J, W: Wt }; }
  pegado.sort((x, y) => x - y);
  return { resultado, informe: { rejilla: dims, pegado: { vertices: pegado.length, mediana: +(pegado[pegado.length >> 1] ?? 1).toFixed(3), bajo08: pegado.filter(x => x < 0.8).length } } };
}

// ---------- 2. escritura ----------
export async function esqueleto(glbBuffer, zonas) {
  const { b, J, bin, mallas } = leerGLB(glbBuffer);
  if (J.skins?.length || J.nodes.some(n => n.name?.startsWith('seg_'))) throw new Error('el .glb ya tiene esqueleto');
  const { puntos, radioCabezaMm } = puntosEsqueleto(mallas, zonas);
  const { resultado, informe } = pesos(mallas);
  const partes = [bin]; let largo = bin.length;
  const anadir = (datos, acc, target) => { while (largo % 4) { partes.push(Buffer.alloc(1)); largo++; } const buf = Buffer.from(datos.buffer, datos.byteOffset, datos.byteLength); partes.push(buf);
    J.bufferViews.push({ buffer: 0, byteOffset: largo, byteLength: buf.length, ...(target ? { target } : {}) }); largo += buf.length; J.accessors.push({ ...acc, bufferView: J.bufferViews.length - 1 }); return J.accessors.length - 1; };
  const segs = segmentosHombro(), raiz = J.nodes.length;
  J.nodes.push({ name: 'seg_torax', children: segs.slice(1).map((_, i) => raiz + 1 + i) });
  for (const s of segs.slice(1)) J.nodes.push({ name: 'seg_' + s });
  const ibm = new Float32Array(16 * segs.length); for (let i = 0; i < segs.length; i++) for (const k of [0, 5, 10, 15]) ibm[16 * i + k] = 1;
  J.skins = [{ name: 'esqueleto', skeleton: raiz, joints: segs.map((_, i) => raiz + i), inverseBindMatrices: anadir(ibm, { componentType: 5126, count: segs.length, type: 'MAT4' }) }];
  J.scenes[J.scene || 0].nodes.push(raiz);
  // Las rígidas no llevan piel: las del tórax se quedan como están (el tórax no se mueve) y las demás cuelgan de su hueso
  // (en glTF, hijas de su articulación; el hueso está en el origen, así que no cambian de sitio)
  const rigida = Object.fromEntries(Object.entries(RIGIDAS).flatMap(([s, ids]) => ids.map(id => [id, s]))), escena = J.scenes[J.scene || 0];
  J.nodes.forEach((n, i) => { const s = rigida[n.name]; if (n.mesh === undefined || !s || s === 'torax') return;
    const hueso = J.nodes[raiz + segs.indexOf(s)]; (hueso.children ??= []).push(i); escena.nodes = escena.nodes.filter(x => x !== i); });
  for (const n of J.nodes) if (n.mesh !== undefined && resultado[n.name] && !rigida[n.name]) { const r = resultado[n.name], pr = J.meshes[n.mesh].primitives[0];
    pr.attributes.JOINTS_0 = anadir(r.J, { componentType: 5121, count: r.J.length / 4, type: 'VEC4' }, 34962);
    // pesos en 8 bits normalizados (como pesos_8bits de la rodilla, exportar_comun.py), con suma exacta 255
    const W8 = new Uint8Array(r.W.length); for (let i = 0; i < r.W.length; i += 4) { let s = 0; for (let k = 1; k < 4; k++) { W8[i + k] = Math.round(r.W[i + k] * 255); s += W8[i + k]; } W8[i] = 255 - s; }
    pr.attributes.WEIGHTS_0 = anadir(W8, { componentType: 5121, normalized: true, count: r.W.length / 4, type: 'VEC4' }, 34962);
    n.skin = 0; }
  while (largo % 4) { partes.push(Buffer.alloc(1)); largo++; }
  J.buffers = [{ byteLength: largo }];
  let js = Buffer.from(JSON.stringify(J)); if (js.length % 4) js = Buffer.concat([js, Buffer.alloc(4 - js.length % 4, 0x20)]);
  const cab = Buffer.alloc(12), cj = Buffer.alloc(8), cb = Buffer.alloc(8);
  cab.writeUInt32LE(0x46546C67, 0); cab.writeUInt32LE(2, 4); cab.writeUInt32LE(12 + 8 + js.length + 8 + largo, 8);
  cj.writeUInt32LE(js.length, 0); cj.writeUInt32LE(0x4E4F534A, 4); cb.writeUInt32LE(largo, 0); cb.writeUInt32LE(0x004E4942, 4);
  void b;
  return { glb: Buffer.concat([cab, cj, js, cb, ...partes]), puntos, informe: { ...informe, radioCabezaMm } };
}

export const shaGLB = ruta => createHash('sha256').update(readFileSync(ruta)).digest('hex');
if (import.meta.url === `file://${process.argv[1]}`) {
  const REPO = fileURLToPath(new URL('../../', import.meta.url)), args = process.argv.slice(2);
  if (args[0] === '--sellar') { const [, glb, json] = args, j = JSON.parse(readFileSync(json, 'utf8')); j.glb = shaGLB(glb); writeFileSync(json, JSON.stringify(j, null, 1) + '\n'); console.log(`${json}: glb ${j.glb.slice(0, 8)}…`); process.exit(0); }
  const ij = args.indexOf('--json'), rutaJson = ij >= 0 ? args.splice(ij, 2)[1] : null, [entrada, salida] = args;
  if (!entrada || !salida) { console.error('Uso: node tools/modelo-3d/hombro-esqueleto.mjs <entrada.glb> <salida.glb> [--json modelos/hombro-esqueleto.json]'); process.exit(1); }
  const zonas = JSON.parse(readFileSync(REPO + 'modelos/hombro-puntos.json', 'utf8'));
  const { glb, puntos, informe } = await esqueleto(readFileSync(entrada), zonas);
  writeFileSync(salida, glb);
  console.log(JSON.stringify(informe));
  if (rutaJson) { writeFileSync(rutaJson, JSON.stringify({ nota: 'Puntos del esqueleto del hombro, medidos en el modelo (tools/modelo-3d/hombro-esqueleto.mjs); glb: SHA-256 del .glb publicado.', glb: null, radioCabezaMm: informe.radioCabezaMm, puntos }, null, 1) + '\n'); console.log(`${rutaJson} escrito (sin sellar)`); }
}
