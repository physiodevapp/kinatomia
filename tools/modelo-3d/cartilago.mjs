// ============================================================
// PhysiQ-Assessment · TOOLS/MODELO-3D/CARTILAGO.MJS
// Paso 7a2 de exportar.py: dibuja el cartílago articular de la rodilla (fémur: cóndilos y tróclea; mesetas
// tibiales; cara posterior de la rótula) sobre el .glb sin comprimir, después de ajustes.mjs. Z-Anatomy no lo
// trae (solo etiquetas de las superficies articulares): lo dibuja PhysiQ, como la plica, la piel y la grasa
// (decisión del usuario, 2026-12-06; docs/entrena-3d.md, «Cartílago articular»). No lo carga la app.
//
//   node tools/modelo-3d/cartilago.mjs <entrada.glb> <salida.glb>
//
// Por qué va hacia dentro del hueso y no encima: en Z-Anatomy los meniscos tocan el «hueso» (0,01–0,08 mm) y el
// compartimento medial está a 0,3–0,7 mm en reposo, así que la superficie de sus huesos en la rodilla ya es la
// superficie articular. Cada pieza es una cáscara cerrada: su cara de fuera va EPS mm por fuera del hueso (menos
// donde el hueso de enfrente se acerca en algún movimiento: nunca más del 40 % del hueco) y su cara de dentro, el
// grosor publicado por dentro. El hueso no cambia.
//
// Qué superficie es articular no se dibuja a ojo; sale del propio modelo:
//   · tibia: lo que mira hacia arriba dentro del contorno de cada menisco (el cartílago llega hasta su periferia);
//   · rótula: su cara posterior, menos lo que toca la grasa de Hoffa (el vértice, que no es articular);
//   · fémur: lo que queda frente a esas dos superficies o a un menisco en algún ángulo de la flexión (0–140°, con
//     el motor de movimiento del visor), menos las inserciones de los cruzados.
// Grosor: Chen 2022 (Front Endocrinol 13:911893, tabla 4: mediana de 24 rodillas sanas, RM 3 T, 21 subregiones).
// El artículo no da los límites de las subregiones: aquí se reparten por tercios (nuestro), interpolando entre
// ellos, y el grosor baja a cero en BORDE_MM desde el borde (nuestro, para cerrar la pieza).
// ============================================================
import { readFileSync, writeFileSync } from 'node:fs';

const REPO = new URL('../../', import.meta.url).pathname;

// mm; mediana de los controles sanos (Chen 2022, tabla 4)
export const GROSOR = {
  femur: { medial: { posterior: 1.37, central: 1.35, anterior: 1.59 }, troclea: { medial: 1.55, central: 2.01, lateral: 1.68 }, lateral: { posterior: 1.48, central: 1.55, anterior: 1.46 } },
  rotula: { lateral: { inferior: 1.68, central: 2.50, superior: 1.66 }, medial: { inferior: 1.71, central: 3.06, superior: 1.94 } },
  tibia: { lateral: { posterior: 1.78, central: 2.45, anterior: 1.71 }, medial: { posterior: 1.39, central: 1.75, anterior: 1.41 } },
};
export const PIEZAS = { femur: 'cartilago_femur', tibia: 'cartilago_tibia', rotula: 'cartilago_rotula' };
export const EPS_MM = 0.15;        // cara de fuera, por fuera del hueso
export const EPS_MIN_MM = 0.02, HUECO_FRACCION = 0.4;
export const DENTRO_MIN_MM = 0.2;  // cara de dentro, como poco (en el borde)
export const BORDE_MM = 2.5;       // el grosor sube de 0 al publicado en este ancho
export const ARISTA_MM = 4;        // aristas más largas se parten
export const FRENTE_MM = { condilos: 7, troclea: 7 };   // «frente a»: a menos de esto de la otra superficie
export const CRUZADOS_MM = 1.5, HOFFA_MM = 1.0, ISLA_MM2 = 40;
export const FI_MAX = 140;         // el cartílago de los cóndilos no pasa, hacia atrás y arriba, del ángulo del final de la flexión del modelo
// Cuarto inferior de la cara posterior de la rótula, no articular. Apoyo aproximado (usuario, 2026-12-11): Grelsamer
// 1994 (Am J Sports Med 22(1):61-66, tabla 1, radiografías laterales): en el tipo I, el 85 % (tabla 2), la rótula mide
// 4,5 ± 0,5 cm y su superficie articular 3,3 ± 0,4 cm, así que el polo no articular sería ≈27 % de la altura; esa
// cuenta es nuestra (una diferencia de medias) y sale de radiografías, no de anatomía. No se regenera el modelo.
export const APICE = 0.25;
export const AGUJERO_VERTICES = 40; // un agujero con menos vértices se rellena
export const ANGULOS = Array.from({ length: 29 }, (_, i) => i * 5);

// ---------- geometría ----------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mas = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const pt = (P, i) => [P[3 * i], P[3 * i + 1], P[3 * i + 2]];
const suave = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

function cercaTri(p, a, b, c) {
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a); const d1 = dot(ab, ap), d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) return a;
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return b;
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return mas(a, ab, d1 / (d1 - d3));
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return c;
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return mas(a, ac, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4; if (va <= 0 && (d4 - d3) >= 0 && (d5 - d6) >= 0) return mas(b, sub(c, b), (d4 - d3) / ((d4 - d3) + (d5 - d6)));
  const den = 1 / (va + vb + vc); return mas(mas(a, ab, vb * den), ac, vc * den);
}
function rejilla(P, idx, celda = 0.006) {
  const m = new Map(), f = v => Math.floor(v / celda), k = (x, y, z) => x + ',' + y + ',' + z;
  for (let t = 0; t < idx.length; t += 3) { const a = pt(P, idx[t]), b = pt(P, idx[t + 1]), c = pt(P, idx[t + 2]);
    const lo = [0, 1, 2].map(i => f(Math.min(a[i], b[i], c[i]))), hi = [0, 1, 2].map(i => f(Math.max(a[i], b[i], c[i])));
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const q = k(x, y, z); (m.get(q) || m.set(q, []).get(q)).push(t); } }
  return { P, idx, m, celda, f, k };
}
// Distancia a una malla (m), hasta `tope`; con `n`, solo cuenta lo que queda del lado de la normal (de frente)
function dist(R, p, tope, n = null) {
  const { P, idx, m, celda, f, k } = R; let mejor = tope * tope; const r = Math.ceil(tope / celda), c = p.map(f), vistos = new Set();
  for (let x = c[0] - r; x <= c[0] + r; x++) for (let y = c[1] - r; y <= c[1] + r; y++) for (let z = c[2] - r; z <= c[2] + r; z++) { const l = m.get(k(x, y, z)); if (!l) continue;
    for (const t of l) { if (vistos.has(t)) continue; vistos.add(t); const e = sub(cercaTri(p, pt(P, idx[t]), pt(P, idx[t + 1]), pt(P, idx[t + 2])), p), d2 = dot(e, e);
      if (d2 < mejor && (!n || dot(e, n) > 0.2 * Math.sqrt(d2))) mejor = d2; } }
  return Math.sqrt(mejor);
}
function soldar(P, idx) { const m = new Map(), de = [], Q = []; for (let i = 0; i < P.length / 3; i++) { const q = Math.round(P[3 * i] * 1e6) + ',' + Math.round(P[3 * i + 1] * 1e6) + ',' + Math.round(P[3 * i + 2] * 1e6); if (!m.has(q)) { m.set(q, Q.length / 3); Q.push(P[3 * i], P[3 * i + 1], P[3 * i + 2]); } de.push(m.get(q)); }
  return { P: Q, idx: idx.map(i => de[i]) }; }
function normales(P, idx) { const N = new Array(P.length).fill(0);
  for (let t = 0; t < idx.length; t += 3) { const a = pt(P, idx[t]), nn = cruz(sub(pt(P, idx[t + 1]), a), sub(pt(P, idx[t + 2]), a)); for (const i of [idx[t], idx[t + 1], idx[t + 2]]) { N[3 * i] += nn[0]; N[3 * i + 1] += nn[1]; N[3 * i + 2] += nn[2]; } }
  for (let i = 0; i < P.length / 3; i++) { const u = unit(pt(N, i)); N[3 * i] = u[0]; N[3 * i + 1] = u[1]; N[3 * i + 2] = u[2]; } return N; }
// Parte las aristas largas hasta que ninguna pasa de `largo` (conforme: una arista partida lo está en sus dos caras)
function refinar(P, N, idx, largo) {
  P = [...P]; N = [...N]; idx = [...idx];
  for (let vuelta = 0; vuelta < 8; vuelta++) {
    const medio = new Map(), clave = (a, b) => a < b ? a + '_' + b : b + '_' + a;
    const corta = (a, b) => { const q = clave(a, b); if (medio.has(q)) return medio.get(q); const pa = pt(P, a), pb = pt(P, b); if (Math.hypot(...sub(pa, pb)) <= largo) { medio.set(q, -1); return -1; }
      const i = P.length / 3; P.push(...mas(pa, sub(pb, pa), 0.5)); N.push(...unit(mas(pt(N, a), pt(N, b)))); medio.set(q, i); return i; };
    const sal = []; let partidas = 0;
    for (let t = 0; t < idx.length; t += 3) { const [a, b, c] = [idx[t], idx[t + 1], idx[t + 2]], ab = corta(a, b), bc = corta(b, c), ca = corta(c, a), n = (ab >= 0) + (bc >= 0) + (ca >= 0); partidas += n;
      if (n === 0) sal.push(a, b, c);
      else if (n === 3) sal.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
      else if (n === 1) { if (ab >= 0) sal.push(a, ab, c, ab, b, c); else if (bc >= 0) sal.push(a, b, bc, a, bc, c); else sal.push(a, b, ca, ca, b, c); }
      else { if (ab < 0) sal.push(a, b, bc, a, bc, ca, ca, bc, c); else if (bc < 0) sal.push(a, ab, ca, ab, b, ca, ca, b, c); else sal.push(a, ab, c, ab, bc, c, ab, b, bc); } }
    idx = sal; if (!partidas) break;
  }
  return { P, N, idx };
}
// Se queda con la parte de la malla donde f ≥ 0, cortando los triángulos que cruzan el borde
function recortar(P, N, idx, f, extra = []) {
  P = [...P]; N = [...N]; f = [...f]; extra = extra.map(x => [...x]); const corte = new Map(), sal = [];
  const cruce = (a, b) => { const q = a < b ? a + '_' + b : b + '_' + a; if (corte.has(q)) return corte.get(q); const s = f[a] / (f[a] - f[b]), i = P.length / 3;
    P.push(...mas(pt(P, a), sub(pt(P, b), pt(P, a)), s)); N.push(...unit(mas(mas([0, 0, 0], pt(N, a), 1 - s), pt(N, b), s))); f.push(0); for (const x of extra) x.push(x[a] + (x[b] - x[a]) * s); corte.set(q, i); return i; };
  for (let t = 0; t < idx.length; t += 3) { const v = [idx[t], idx[t + 1], idx[t + 2]], d = v.map(i => f[i] >= 0), n = d[0] + d[1] + d[2];
    if (n === 3) sal.push(...v);
    else if (n === 1) { const k = d.indexOf(true), a = v[k], b = v[(k + 1) % 3], c = v[(k + 2) % 3]; sal.push(a, cruce(a, b), cruce(a, c)); }
    else if (n === 2) { const k = d.indexOf(false), a = v[k], b = v[(k + 1) % 3], c = v[(k + 2) % 3], ab = cruce(a, b), ca = cruce(c, a); sal.push(ab, b, c, ab, c, ca); } }
  // compacta
  const nuevo = new Map(), P2 = [], N2 = [], f2 = [], e2 = extra.map(() => []);
  const idx2 = sal.map(i => { if (!nuevo.has(i)) { nuevo.set(i, P2.length / 3); P2.push(...pt(P, i)); N2.push(...pt(N, i)); f2.push(f[i]); extra.forEach((x, k) => e2[k].push(x[i])); } return nuevo.get(i); });
  return { P: P2, N: N2, idx: idx2, f: f2, extra: e2 };
}
const areaTri = (P, a, b, c) => Math.hypot(...cruz(sub(pt(P, b), pt(P, a)), sub(pt(P, c), pt(P, a)))) / 2;
// Quita las islas pequeñas (componentes de menos de `minimo` m²)
function sinIslas(S, minimo) {
  const n = S.P.length / 3, padre = Array.from({ length: n }, (_, i) => i), raiz = i => { while (padre[i] !== i) { padre[i] = padre[padre[i]]; i = padre[i]; } return i; };
  for (let t = 0; t < S.idx.length; t += 3) { padre[raiz(S.idx[t])] = raiz(S.idx[t + 1]); padre[raiz(S.idx[t + 1])] = raiz(S.idx[t + 2]); }
  const area = new Map(); for (let t = 0; t < S.idx.length; t += 3) { const r = raiz(S.idx[t]); area.set(r, (area.get(r) || 0) + areaTri(S.P, S.idx[t], S.idx[t + 1], S.idx[t + 2])); }
  const f = Array.from({ length: n }, (_, i) => (area.get(raiz(i)) || 0) >= minimo ? 1 : -1);
  const quitadas = [...area.values()].filter(a => a < minimo).length;
  const R = recortar(S.P, S.N, S.idx, f, [S.f, ...S.extra]);
  return { P: R.P, N: R.N, idx: R.idx, f: R.extra[0], extra: R.extra.slice(1), islas: quitadas, componentes: [...area.values()].filter(a => a >= minimo).map(a => Math.round(a * 1e6)) };
}
function aristasBorde(idx) { const cuenta = new Map(); for (let t = 0; t < idx.length; t += 3) for (let e = 0; e < 3; e++) { const a = idx[t + e], b = idx[t + (e + 1) % 3], q = a < b ? a + '_' + b : b + '_' + a; cuenta.set(q, (cuenta.get(q) || 0) + 1); }
  const sal = []; for (let t = 0; t < idx.length; t += 3) for (let e = 0; e < 3; e++) { const a = idx[t + e], b = idx[t + (e + 1) % 3]; if (cuenta.get(a < b ? a + '_' + b : b + '_' + a) === 1) sal.push([a, b]); } return sal; }
// Distancia de cada vértice al borde de la superficie, por las aristas (m)
function distanciaAlBorde(P, idx) { const n = P.length / 3, vec = Array.from({ length: n }, () => []), d = new Array(n).fill(Infinity);
  for (let t = 0; t < idx.length; t += 3) for (let e = 0; e < 3; e++) { const a = idx[t + e], b = idx[t + (e + 1) % 3], l = Math.hypot(...sub(pt(P, a), pt(P, b))); vec[a].push([b, l]); vec[b].push([a, l]); }
  const cola = []; for (const [a, b] of aristasBorde(idx)) for (const i of [a, b]) if (d[i]) { d[i] = 0; cola.push(i); }
  // Bellman-Ford por oleadas (mallas pequeñas)
  let frente = cola; while (frente.length) { const sig = new Set(); for (const i of frente) for (const [j, l] of vec[i]) if (d[i] + l < d[j] - 1e-9) { d[j] = d[i] + l; sig.add(j); } frente = [...sig]; }
  return d; }
function alisar(idx, f, veces) { const n = f.length, vec = Array.from({ length: n }, () => new Set()); for (let t = 0; t < idx.length; t += 3) for (let e = 0; e < 3; e++) { vec[idx[t + e]].add(idx[t + (e + 1) % 3]); vec[idx[t + (e + 1) % 3]].add(idx[t + e]); }
  for (let v = 0; v < veces; v++) { const g = f.slice(); for (let i = 0; i < n; i++) { if (!vec[i].size) continue; let s = 0; for (const j of vec[i]) s += f[j]; g[i] = 0.5 * f[i] + 0.5 * s / vec[i].size; } f = g; } return f; }
// Envolvente convexa en XZ (cadena monótona) y distancia con signo a ella (positiva dentro), en m
function envolvente(P) { const pts = []; for (let i = 0; i < P.length / 3; i++) pts.push([P[3 * i], P[3 * i + 2]]); pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const giro = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), h = [];
  for (const p of pts) { while (h.length >= 2 && giro(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p); } const t = h.length + 1;
  for (const p of pts.reverse()) { while (h.length >= t && giro(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p); } h.pop(); return h; }
function dentroEnvolvente(h, x, z) { let d = Infinity; for (let i = 0; i < h.length; i++) { const a = h[i], b = h[(i + 1) % h.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); d = Math.min(d, ((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])) / l); } return d; }
// Interpola tres valores (en 1/6, 1/2 y 5/6 del recorrido)
const tercios = (u, a, b, c) => u <= 1 / 6 ? a : u >= 5 / 6 ? c : u < 0.5 ? a + (b - a) * (u - 1 / 6) * 3 : b + (c - b) * (u - 0.5) * 3;

// Geometría compartida con tools/modelo-3d/meniscos.mjs y hombro-dibujadas.mjs
export const GEO = { sub, dot, cruz, unit, mas, pt, cercaTri, rejilla, soldar, dist, normales, refinar, recortar, sinIslas, aristasBorde, distanciaAlBorde, alisar, areaTri, suave, tercios };

// Lector de mallas en el sistema del modelo a partir de una escena de three.js ya cargada
export const mundoDeEscena = (THREE, escena) => id => { let o = null; escena.traverse(x => { if (x.isMesh && x.name === id) o = x; }); if (!o) throw new Error(`${id}: no está en el .glb`);
  const p = o.geometry.attributes.position, P = [], v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); P.push(v.x, v.y, v.z); } return { P, idx: Array.from(o.geometry.index.array) }; };

export async function dibujar(glbBuffer) {
  await import(REPO + 'tests/dom-shim.mjs');
  const THREE = await import(REPO + 'lib/vendor/three/three.module.js');
  const { GLTFLoader } = await import(REPO + 'lib/vendor/three/addons/loaders/GLTFLoader.js');
  const { MOVIMIENTOS_3D } = await import(REPO + 'data/movimientos3d.js');
  const { poseHuesos, rotarPunto } = await import(REPO + 'lib/movimiento3d.js');
  const puntos = JSON.parse(readFileSync(REPO + 'modelos/rodilla-puntos.json', 'utf8'));
  const b = Buffer.from(glbBuffer), lj = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + lj)), bin0 = 20 + lj + 8, binLen = b.readUInt32LE(20 + lj);
  if ((J.extensionsUsed || []).includes('EXT_meshopt_compression')) throw new Error('el .glb está comprimido: pásalo antes por descomprimir.mjs');
  const gltf = await new Promise((ok, ko) => new GLTFLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', ok, ko));
  gltf.scene.updateMatrixWorld(true);
  const mallas = {}; gltf.scene.traverse(o => { if (o.isMesh) mallas[o.name] = o; });
  const mundo = id => { const o = mallas[id]; if (!o) throw new Error(`${id}: no está en el .glb`); const p = o.geometry.attributes.position, P = [], v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); P.push(v.x, v.y, v.z); } return soldar(P, Array.from(o.geometry.index.array)); };
  const H = Object.fromEntries(['femur', 'tibia', 'rotula', 'menisco_medial', 'menisco_lateral', 'lca', 'lcp', 'grasa_hoffa'].map(id => [id, mundo(id)]));
  const R = Object.fromEntries(Object.entries(H).map(([id, g]) => [id, rejilla(g.P, g.idx)]));
  const unir = (...gs) => { const P = [], idx = []; for (const g of gs) { const o = P.length / 3; P.push(...g.P); idx.push(...g.idx.map(i => i + o)); } return { P, idx }; };
  const Rcruz = (() => { const g = unir(H.lca, H.lcp); return rejilla(g.P, g.idx); })();

  // Poses: los giros del hueso que se mueve, y su inversa para llevar un punto del fémur al sistema de ese hueso
  const movs = MOVIMIENTOS_3D.rodilla, flexion = movs.find(m => m.id === 'flexion');
  const deshacer = (p, giros = []) => giros.slice().reverse().reduce((q, g) => g.desplazar ? sub(q, g.desplazar) : rotarPunto(q, g.pivote, g.eje, -g.grados), p);
  const hacer = (p, giros = []) => giros.reduce((q, g) => g.desplazar ? mas(q, g.desplazar) : rotarPunto(q, g.pivote, g.eje, g.grados), p);
  const posesFlexion = ANGULOS.map(a => poseHuesos(flexion, a, puntos, movs));
  const posesTodas = [...posesFlexion];
  for (const m of movs) if (m.tipo) for (const v of [m.rango[0], (m.rango[0] + m.rango[1]) / 2, m.rango[1]]) posesTodas.push(poseHuesos(m, v, puntos, movs));

  // ---- superficie candidata de cada hueso, refinada ----
  const base = id => { const g = H[id]; return refinar(g.P, normales(g.P, g.idx), g.idx, ARISTA_MM / 1000); };
  const caja = P => { const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < P.length; i++) { mn[i % 3] = Math.min(mn[i % 3], P[i]); mx[i % 3] = Math.max(mx[i % 3], P[i]); } return { mn, mx }; };
  // Rellena los agujeros pequeños: grupos de vértices de fuera (f < 0), unidos por aristas, con menos de AGUJERO_VERTICES
  const sinAgujeros = (idx, f) => { const n = f.length, vec = Array.from({ length: n }, () => []), visto = new Uint8Array(n); f = f.slice();
    for (let t = 0; t < idx.length; t += 3) for (let e = 0; e < 3; e++) { vec[idx[t + e]].push(idx[t + (e + 1) % 3]); vec[idx[t + (e + 1) % 3]].push(idx[t + e]); }
    for (let i = 0; i < n; i++) { if (visto[i] || f[i] >= 0 || !vec[i].length) continue; const grupo = [i]; visto[i] = 1; for (let k = 0; k < grupo.length; k++) for (const j of vec[grupo[k]]) if (!visto[j] && f[j] < 0) { visto[j] = 1; grupo.push(j); }
      if (grupo.length < AGUJERO_VERTICES) for (const j of grupo) f[j] = 0.3; }
    return f; };
  const cortarPor = (S, f, extra = []) => { const g = sinAgujeros(S.idx, alisar(S.idx, f, 3)); return sinIslas(recortar(S.P, S.N, S.idx, g, extra), ISLA_MM2 * 1e-6); };
  const informe = {};

  // TIBIA
  const cascos = { medial: envolvente(H.menisco_medial.P), lateral: envolvente(H.menisco_lateral.P) };
  const St0 = base('tibia'), yTop = caja(H.tibia.P).mx[1];
  const ft = []; for (let i = 0; i < St0.P.length / 3; i++) { const p = pt(St0.P, i), n = pt(St0.N, i);
    const arriba = (n[1] - 0.5) * 10, casco = Math.max(dentroEnvolvente(cascos.medial, p[0], p[2]), dentroEnvolvente(cascos.lateral, p[0], p[2])) * 1000;
    const alto = (p[1] - (yTop - 0.02)) * 1000, cruzados = dist(Rcruz, p, 0.01) * 1000 - CRUZADOS_MM;
    ft.push(Math.min(arriba, casco, alto, cruzados)); }
  const St = cortarPor(St0, ft);

  // RÓTULA
  const Sr0 = base('rotula'), cajaR = caja(H.rotula.P), yApice = cajaR.mn[1] + APICE * (cajaR.mx[1] - cajaR.mn[1]);
  const fr = []; for (let i = 0; i < Sr0.P.length / 3; i++) { const p = pt(Sr0.P, i), n = pt(Sr0.N, i); fr.push(Math.min((-n[2] - 0.25) * 10, (p[1] - yApice) * 1000, dist(R.grasa_hoffa, p, 0.01) * 1000 - HOFFA_MM)); }
  const Sr = cortarPor(Sr0, fr);

  // FÉMUR: frente a la tibia articular o a un menisco (cóndilos) o a la rótula articular (tróclea) en algún ángulo
  const Rt = (() => { const g = unir({ P: St.P, idx: St.idx }, H.menisco_medial, H.menisco_lateral); return rejilla(g.P, g.idx); })(), Rr = rejilla(Sr.P, Sr.idx);
  const Sf0 = (() => { const g = H.femur, yMin = caja(g.P).mn[1], idx = []; for (let t = 0; t < g.idx.length; t += 3) if ([0, 1, 2].some(e => g.P[3 * g.idx[t + e] + 1] < yMin + 0.06)) idx.push(g.idx[t], g.idx[t + 1], g.idx[t + 2]);
    return refinar(g.P, normales(g.P, g.idx), idx, ARISTA_MM / 1000); })();
  const eje = (() => { const a = puntos.epicondilo_femoral_lateral, bb = puntos.epicondilo_femoral_medial; return { p: mas(a, sub(bb, a), 0.5), e: unit(sub(bb, a)) }; })();
  // ángulo alrededor del eje de flexión: 0 = hacia abajo, positivo hacia atrás
  const abajo = unit(mas([0, -1, 0], eje.e, eje.e[1])), atras0 = cruz(eje.e, abajo), atras = dot(atras0, [0, 0, -1]) >= 0 ? atras0 : atras0.map(x => -x);
  const fiDe = p => { const v = sub(p, eje.p), a = Math.atan2(dot(v, atras), dot(v, abajo)); return a < -2 ? a + 2 * Math.PI : a; };   // por encima del eje, siempre «detrás»
  const usados = new Set(Sf0.idx), ff = new Array(Sf0.P.length / 3).fill(-20), cond = ff.slice(), troc = ff.slice();
  for (const i of usados) { const p = pt(Sf0.P, i), n = pt(Sf0.N, i); let c = Infinity, tr = Infinity;
    for (const pose of posesFlexion) {
      const q = deshacer(p, pose.tibia), nq = sub(deshacer(mas(p, n), pose.tibia), q); c = Math.min(c, dist(Rt, q, 0.012, nq));
      const q2 = deshacer(p, pose.rotula), nq2 = sub(deshacer(mas(p, n), pose.rotula), q2); tr = Math.min(tr, dist(Rr, q2, 0.012, nq2)); }
    cond[i] = Math.min(FRENTE_MM.condilos - c * 1000, (FI_MAX * Math.PI / 180 - fiDe(p)) * 24); troc[i] = FRENTE_MM.troclea - tr * 1000;
    ff[i] = Math.min(Math.max(cond[i], troc[i]), dist(Rcruz, p, 0.01) * 1000 - CRUZADOS_MM); }
  const Sf = cortarPor(Sf0, ff, [cond, troc]);

  // ---- grosor por subregión (mm) ----
  const grosorTibia = S => { const xs = { medial: [Infinity, -Infinity], lateral: [Infinity, -Infinity] }, lado = p => dentroEnvolvente(cascos.medial, p[0], p[2]) > dentroEnvolvente(cascos.lateral, p[0], p[2]) ? 'medial' : 'lateral';
    for (let i = 0; i < S.P.length / 3; i++) { const p = pt(S.P, i), l = xs[lado(p)]; l[0] = Math.min(l[0], p[2]); l[1] = Math.max(l[1], p[2]); }
    return Array.from({ length: S.P.length / 3 }, (_, i) => { const p = pt(S.P, i), l = lado(p), g = GROSOR.tibia[l], u = (p[2] - xs[l][0]) / (xs[l][1] - xs[l][0]); return tercios(u, g.posterior, g.central, g.anterior); }); };
  const grosorRotula = S => { const c = caja(S.P), xm = (c.mn[0] + c.mx[0]) / 2;
    return Array.from({ length: S.P.length / 3 }, (_, i) => { const p = pt(S.P, i), u = (p[1] - c.mn[1]) / (c.mx[1] - c.mn[1]), de = l => tercios(u, GROSOR.rotula[l].inferior, GROSOR.rotula[l].central, GROSOR.rotula[l].superior), w = suave((p[0] - xm) / 0.006 + 0.5);
      return de('lateral') * (1 - w) + de('medial') * w; }); };   // medial = +X
  const grosorFemur = S => { const [cnd, trc] = S.extra, n = S.P.length / 3, x0 = puntos.fosa_intercondilea[0];
    const fi = i => fiDe(pt(S.P, i));
    const esTroclea = i => suave((trc[i] - cnd[i]) / 4 + 0.5);
    const rango = { medial: [Infinity, -Infinity], lateral: [Infinity, -Infinity] }, xt = [Infinity, -Infinity];
    for (let i = 0; i < n; i++) { const p = pt(S.P, i); if (esTroclea(i) < 0.5) { const r = rango[p[0] > x0 ? 'medial' : 'lateral'], a = fi(i); r[0] = Math.min(r[0], a); r[1] = Math.max(r[1], a); } else { xt[0] = Math.min(xt[0], p[0]); xt[1] = Math.max(xt[1], p[0]); } }
    return Array.from({ length: n }, (_, i) => { const p = pt(S.P, i), l = p[0] > x0 ? 'medial' : 'lateral', g = GROSOR.femur[l], r = rango[l], u = (fi(i) - r[0]) / (r[1] - r[0]);
      const c = tercios(u, g.anterior, g.central, g.posterior), T = GROSOR.femur.troclea, t = tercios((p[0] - xt[0]) / (xt[1] - xt[0]), T.lateral, T.central, T.medial), w = esTroclea(i);
      return c * (1 - w) + t * w; }); };

  // ---- cáscara cerrada ----
  const enfrente = { femur: ['tibia', 'rotula'], tibia: ['femur'], rotula: ['femur'] };
  const hueco = (hueso, p) => { let g = Infinity;   // lo más cerca que llega a estar el hueso de enfrente, en cualquier movimiento (m)
    for (const pose of posesTodas) for (const otro of enfrente[hueso]) { const q = hueso === 'femur' ? deshacer(p, pose[otro]) : hacer(p, pose[hueso]); g = Math.min(g, dist(R[otro], q, 0.004)); if (g < 1e-5) return 0; }
    // y de los meniscos en reposo, que en Z-Anatomy descansan sobre el hueso (0,01–0,08 mm): sin esto la cara de fuera se metía en su cara inferior
    for (const m of ['menisco_medial', 'menisco_lateral']) if (hueso !== 'rotula') g = Math.min(g, dist(R[m], p, 0.004));
    return g; };
  const cascara = (hueso, S, grosor) => { const n = S.P.length / 3, borde = distanciaAlBorde(S.P, S.idx), P = [], N = [], idx = [], eps = [], dentro = [];
    for (let i = 0; i < n; i++) { const p = pt(S.P, i), nn = pt(S.N, i), e = Math.min(EPS_MM, Math.max(EPS_MIN_MM, HUECO_FRACCION * hueco(hueso, p) * 1000)); eps.push(e); P.push(...mas(p, nn, e / 1000)); N.push(...nn); }
    for (let i = 0; i < n; i++) { const p = pt(S.P, i), nn = pt(S.N, i), t = Math.max(DENTRO_MIN_MM, grosor[i] * suave(borde[i] * 1000 / BORDE_MM) - eps[i]); dentro.push(t); P.push(...mas(p, nn, -t / 1000)); N.push(-nn[0], -nn[1], -nn[2]); }
    for (let t = 0; t < S.idx.length; t += 3) { const [a, bb, c] = [S.idx[t], S.idx[t + 1], S.idx[t + 2]]; idx.push(a, bb, c, n + a, n + c, n + bb); }
    for (const [a, bb] of aristasBorde(S.idx)) idx.push(bb, a, n + a, bb, n + a, n + bb);
    let area = 0; for (let t = 0; t < S.idx.length; t += 3) area += areaTri(S.P, S.idx[t], S.idx[t + 1], S.idx[t + 2]);
    const gr = grosor.map((g, i) => eps[i] + dentro[i]).sort((x, y) => x - y);
    informe[PIEZAS[hueso]] = { vertices: 2 * n, triangulos: idx.length / 3, area_cm2: +(area * 1e4).toFixed(1), partes: S.componentes, islasQuitadas: S.islas, bordes: aristasBorde(S.idx).length,
      grosor_mm: { min: +gr[0].toFixed(2), mediana: +gr[gr.length >> 1].toFixed(2), max: +gr.at(-1).toFixed(2) }, eps_mm: { min: +Math.min(...eps).toFixed(3), reducidos: eps.filter(e => e < EPS_MM - 1e-9).length } };
    return { P, N, idx }; };
  const piezas = { tibia: cascara('tibia', St, grosorTibia(St)), rotula: cascara('rotula', Sr, grosorRotula(Sr)), femur: cascara('femur', Sf, grosorFemur(Sf)) };

  // ---- escritura: cada pieza cuelga del mismo nodo que su hueso, con su misma transformación ----
  const partes = [b.subarray(bin0, bin0 + binLen)]; let largo = binLen;
  const anadir = (datos, acc, target) => { while (largo % 4) { partes.push(Buffer.alloc(1)); largo++; } const buf = Buffer.from(datos.buffer, datos.byteOffset, datos.byteLength); partes.push(buf);
    J.bufferViews.push({ buffer: 0, byteOffset: largo, byteLength: buf.length, target }); largo += buf.length; J.accessors.push({ ...acc, bufferView: J.bufferViews.length - 1 }); return J.accessors.length - 1; };
  for (const [hueso, G] of Object.entries(piezas)) {
    const id = PIEZAS[hueso], iH = J.nodes.findIndex(x => x.name === hueso && x.mesh !== undefined), nH = J.nodes[iH];
    const inv = mallas[hueso].matrixWorld.clone().invert(), nm = new THREE.Matrix3().getNormalMatrix(inv), v = new THREE.Vector3(), n = G.P.length / 3;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < n; i++) { v.set(...pt(G.P, i)).applyMatrix4(inv); pos.set([v.x, v.y, v.z], 3 * i); v.set(...pt(G.N, i)).applyMatrix3(nm).normalize(); nor.set([v.x, v.y, v.z], 3 * i); }
    for (let i = 0; i < pos.length; i++) { mn[i % 3] = Math.min(mn[i % 3], pos[i]); mx[i % 3] = Math.max(mx[i % 3], pos[i]); }
    const pr = { attributes: { POSITION: anadir(pos, { componentType: 5126, count: n, type: 'VEC3', min: mn, max: mx }, 34962), NORMAL: anadir(nor, { componentType: 5126, count: n, type: 'VEC3' }, 34962) },
      indices: anadir(n > 65535 ? Uint32Array.from(G.idx) : Uint16Array.from(G.idx), { componentType: n > 65535 ? 5125 : 5123, count: G.idx.length, type: 'SCALAR' }, 34963) };
    J.meshes.push({ name: id, primitives: [pr] });
    const ya = J.nodes.find(x => x.name === id && x.mesh !== undefined);
    if (ya) { ya.mesh = J.meshes.length - 1; continue; }   // se vuelve a dibujar sobre un modelo que ya lo tenía
    const nodo = { name: id, mesh: J.meshes.length - 1 }; for (const k of ['translation', 'rotation', 'scale', 'matrix']) if (nH[k]) nodo[k] = nH[k];
    J.nodes.push(nodo); const padre = J.nodes.find(x => (x.children || []).includes(iH));
    if (padre) padre.children.push(J.nodes.length - 1); else J.scenes[J.scene || 0].nodes.push(J.nodes.length - 1);
  }
  while (largo % 4) { partes.push(Buffer.alloc(1)); largo++; }
  J.buffers = [{ byteLength: largo }];
  let js = Buffer.from(JSON.stringify(J)); if (js.length % 4) js = Buffer.concat([js, Buffer.alloc(4 - js.length % 4, 0x20)]);
  const cab = Buffer.alloc(12), cj = Buffer.alloc(8), cb = Buffer.alloc(8);
  cab.writeUInt32LE(0x46546C67, 0); cab.writeUInt32LE(2, 4); cab.writeUInt32LE(12 + 8 + js.length + 8 + largo, 8);
  cj.writeUInt32LE(js.length, 0); cj.writeUInt32LE(0x4E4F534A, 4); cb.writeUInt32LE(largo, 0); cb.writeUInt32LE(0x004E4942, 4);
  return { glb: Buffer.concat([cab, cj, js, cb, ...partes]), informe };
}

// Comprobación: en la flexión (cada 5°) y en cada test (cinco valores de su recorrido), cuántos vértices de cada
// cartílago quedan dentro del de enfrente (o de su hueso) y cuánto, en mm. Sirve con el .glb comprimido o sin comprimir
// si se le pasa ya cargado (`mundoDe(id)` → { P, idx } en el sistema del modelo, en reposo).
export async function contacto(mundoDe, { tolerancia = 0.02 } = {}) {
  const { MOVIMIENTOS_3D } = await import(REPO + 'data/movimientos3d.js');
  const { poseHuesos, rotarPunto } = await import(REPO + 'lib/movimiento3d.js');
  const puntos = JSON.parse(readFileSync(REPO + 'modelos/rodilla-puntos.json', 'utf8')), movs = MOVIMIENTOS_3D.rodilla;
  const deshacer = (p, giros = []) => giros.slice().reverse().reduce((q, g) => g.desplazar ? sub(q, g.desplazar) : rotarPunto(q, g.pivote, g.eje, -g.grados), p);
  const hacer = (p, giros = []) => giros.reduce((q, g) => g.desplazar ? mas(q, g.desplazar) : rotarPunto(q, g.pivote, g.eje, g.grados), p);
  const poses = []; for (const m of movs) { const n = m.tipo ? 8 : 28; for (let k = 0; k <= n; k++) { const v = m.rango[0] + (m.rango[1] - m.rango[0]) * k / n; poses.push({ mov: m.id, valor: +v.toFixed(1), giros: poseHuesos(m, v, puntos, movs) }); } }
  const G = {}, de = id => (G[id] ??= (() => { const g = mundoDe(id), s = soldar(Array.from(g.P), Array.from(g.idx)); return { ...s, R: rejilla(s.P, s.idx, 0.004) }; })());
  // distancia con signo a una malla cerrada (negativa dentro), por la cara más cercana; null si está a más de `tope`
  const firmada = (g, p, tope) => { const { P, idx, m, celda, f, k } = g.R; let mejor = tope * tope, sig = null; const r = Math.ceil(tope / celda), c = p.map(f), vistos = new Set();
    for (let x = c[0] - r; x <= c[0] + r; x++) for (let y = c[1] - r; y <= c[1] + r; y++) for (let z = c[2] - r; z <= c[2] + r; z++) { const l = m.get(k(x, y, z)); if (!l) continue;
      for (const t of l) { if (vistos.has(t)) continue; vistos.add(t); const a = pt(P, idx[t]), b = pt(P, idx[t + 1]), cc = pt(P, idx[t + 2]), e = sub(p, cercaTri(p, a, b, cc)), d2 = dot(e, e); if (d2 < mejor) { mejor = d2; sig = dot(e, cruz(sub(b, a), sub(cc, a))) < 0 ? -1 : 1; } } }
    return sig === null ? null : sig * Math.sqrt(mejor); };
  // El signo por la cara más cercana falla junto a un borde: lo que salga «dentro» se confirma con rayos (paridad
  // de cortes en tres direcciones, por mayoría)
  const DIRS = [unit([0.371, 0.588, 0.719]), unit([-0.642, 0.297, -0.707]), unit([0.153, -0.911, 0.383])];
  const cortes = (g, o, d) => { const { P, idx } = g; let n = 0; for (let t = 0; t < idx.length; t += 3) { const a = pt(P, idx[t]), e1 = sub(pt(P, idx[t + 1]), a), e2 = sub(pt(P, idx[t + 2]), a), h = cruz(d, e2), det = dot(e1, h); if (Math.abs(det) < 1e-18) continue;
      const s0 = sub(o, a), u = dot(s0, h) / det; if (u < 0 || u > 1) continue; const q = cruz(s0, e1), v = dot(d, q) / det; if (v < 0 || u + v > 1) continue; if (dot(e2, q) / det > 0) n++; } return n; };
  const dentro = (g, p) => DIRS.reduce((s, d) => s + (cortes(g, p, d) & 1), 0) >= 2;
  const PARES = [['cartilago_femur', 'femur', 'cartilago_tibia', 'tibia'], ['cartilago_tibia', 'tibia', 'cartilago_femur', 'femur'], ['cartilago_rotula', 'rotula', 'cartilago_femur', 'femur'], ['cartilago_femur', 'femur', 'cartilago_rotula', 'rotula'],
    ['cartilago_femur', 'femur', 'tibia', 'tibia'], ['cartilago_tibia', 'tibia', 'femur', 'femur'], ['cartilago_rotula', 'rotula', 'femur', 'femur'], ['cartilago_femur', 'femur', 'rotula', 'rotula']];
  const res = {};
  for (const [A, hA, B, hB] of PARES) { const a = de(A), bb = de(B), fila = {};   // por movimiento: lo peor y el primer valor en que pasa
    for (const pose of poses) { let n = 0, prof = 0;
      for (let i = 0; i < a.P.length / 3; i++) { const q = deshacer(hacer(pt(a.P, i), pose.giros[hA]), pose.giros[hB]), d = firmada(bb, q, 0.004); if (d !== null && d < -tolerancia / 1000 && dentro(bb, q)) { n++; prof = Math.max(prof, -d * 1000); } }
      if (n) { const x = (fila[pose.mov] ??= { vertices: 0, profMax_mm: 0, en: pose.valor, valores: [] }); x.valores.push(pose.valor); if (prof > x.profMax_mm) Object.assign(x, { vertices: n, profMax_mm: +prof.toFixed(2), en: pose.valor }); } }
    res[`${A} en ${B}`] = fila; }
  return { poses: poses.length, pares: res };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [, , entrada, salida] = process.argv;
  if (!entrada || !salida) { console.error('Uso: node tools/modelo-3d/cartilago.mjs <entrada.glb> <salida.glb>'); process.exit(1); }
  const { glb, informe } = await dibujar(readFileSync(entrada));
  writeFileSync(salida, glb);
  for (const [id, r] of Object.entries(informe)) console.log(id, JSON.stringify(r));
  // contacto, sobre lo recién escrito
  await import(REPO + 'tests/dom-shim.mjs');
  const THREE = await import(REPO + 'lib/vendor/three/three.module.js'), { GLTFLoader } = await import(REPO + 'lib/vendor/three/addons/loaders/GLTFLoader.js');
  const gltf = await new Promise((ok, ko) => new GLTFLoader().parse(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), '', ok, ko)); gltf.scene.updateMatrixWorld(true);
  const c = await contacto(mundoDeEscena(THREE, gltf.scene));
  console.log(`contacto en ${c.poses} poses:`); for (const [k, r] of Object.entries(c.pares)) console.log(' ', k, Object.keys(r).length ? JSON.stringify(r) : 'nada');
}
