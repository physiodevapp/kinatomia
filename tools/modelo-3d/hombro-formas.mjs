#!/usr/bin/env node
// kinatomia · las formas por ángulo del hombro (paso 3b; docs/hombro/inventario.md, «Paso 3b»). Sobre el .glb sin
// comprimir, después de hombro-esqueleto.mjs y antes de comprimir.mjs. No lo carga la app.
//
//   node tools/modelo-3d/hombro-formas.mjs <entrada.glb> <salida.glb> [--json modelos/hombro-esqueleto.json]
//
// La piel lineal (cuatro segmentos e intermedios) no sabe que la cápsula, las bursas y el deltoides pasan junto al acromion
// y la glenoides, ni que la fascia envuelve a los músculos: al elevar, la cápsula entra en el borde de la glenoides, las
// bursas y el deltoides en el acromion, y el pectoral mayor y el dorsal ancho asoman por su fascia (medido con
// medir-hombro.mjs). Es la lección 7 de la rodilla: formas por ángulo calculadas fuera del visor (como envolventes.mjs).
// Para cada movimiento del hombro y cada ANGULO, con la pose del motor del visor (girosHombro) y la piel lineal del .glb:
//   1. Fuera del hueso: cada vértice de una pieza con piel que entra en un hueso (y en reposo no estaba dentro) sale a su
//      superficie más MARGEN_HUESO_MM, por el camino más corto.
//   2. Bajo la fascia: las fascias de la capa 3 salen por encima de los músculos y tendones que asoman (MARGEN_FASCIA_MM, la
//      cifra del paso 2c): un rayo por la normal de fuera de cada vértice de la fascia; si da con un músculo a menos de
//      ALCANCE_FASCIA_MM (y en reposo no daba), el vértice sale hasta pasarlo más el margen. Lo de fuera se mueve hacia
//      fuera: nada se mete en lo de dentro.
//   3. Cada desplazamiento se reparte a los vecinos (VUELTAS_SUAVE vueltas de media con los vecinos, sin bajar de lo que hace
//      falta) para que no queden picos, y se lleva al reposo: d_reposo = (Σ wₖ Rₖ)⁻¹ d (la forma se suma antes de la piel).
// No se hace con la piel ni el subcutáneo (probado y medido, docs/hombro/inventario.md, «Paso 3b»): en la axila sus
// triángulos se dan la vuelta y la normal apunta hacia dentro. La axila queda como límite.
// Las formas se llaman «<movimiento>_<ángulo>» (extras.targetNames, que gltfpack conserva); el visor mezcla las dos más
// cercanas a la elevación (lib/modelo3d.js, pesosFormasHombro). Las cifras de los márgenes son del dibujo, no clínicas. Con
// --json, escribe en modelos/hombro-esqueleto.json (sellado con el SHA del .glb) `formas`: la huella del movimiento con que se
// calcularon, los ángulos y las piezas (gltfpack no conserva otros extras que targetNames): si cambia el movimiento, una
// prueba unitaria falla hasta que se rehagan.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { MODELOS_3D } from '../../data/modelo3d.js';
import { MOVIMIENTOS_3D } from '../../data/movimientos3d.js';
import { girosHombro } from '../../lib/movimiento3d.js';
import { nombreFormaHombro } from '../../lib/modelo3d.js';
import { GEO } from './cartilago.mjs';
import { posar, rejillaDentro, enRejilla, FASCIAS } from './medir-hombro.mjs';
import { HUESOS_SEGMENTO, RIGIDAS } from './hombro-esqueleto.mjs';

const { sub, dot, pt, cruz, rejilla, cercaTri, normales } = GEO;
// Ángulos de las formas de un movimiento: cada 10° desde 20 hasta el final de su rango (paso 3c: la flexión y la abducción
// coronal llegan a 130°)
export const angulosFormas = mov => { const r = [];
  // las rotaciones (paso 4): cada 10° de su rango, sin la referencia salvo con el brazo separado (ya parte de una postura con forma)
  if (mov.hombro?.rotacion) { for (let a = Math.ceil(mov.rango[0] / 10) * 10; a <= mov.rango[1] + 1e-9; a += 10) if (a !== mov.referencia || mov.hombro.rotacion.brazo === 'separado') r.push(a); return r; }
  for (let a = 20; a <= mov.rango[1] + 1e-9; a += 10) if (a > mov.rango[0]) r.push(a); return r; };
export const ANGULOS = angulosFormas({ rango: [14, 120] });   // los de la elevación en el plano de la escápula
// Paso 4: las piezas rígidas blandas que también llevan formas (el visor las pone igual en una malla sin piel)
export const FORMAS_RIGIDAS = ['rodete_glenoideo', 'coracoacromial', 'escapular_transverso_sup', 'lig_humeral_transverso', 'vaina_intertubercular'];
export const PASADAS_HUESO = 3, ATRAPADO_MM = 8;
export const MARGEN_HUESO_MM = 0.5, MARGEN_FASCIA_MM = 1.5, ALCANCE_FASCIA_MM = 15, VUELTAS_SUAVE = 6, MINIMO_MM = 0.05;
const H = MODELOS_3D.hombro, INFO = Object.fromEntries(H.piezas.map(p => [p.id, p]));
const HUESOS = { humero: ['humero', 'cartilago_humero'], escapula: ['escapula', 'cartilago_glenoides'], clavicula: ['clavicula'], torax: HUESOS_SEGMENTO.torax };
const RIGIDA = new Set(Object.values(RIGIDAS).flat());
// Huella del movimiento: lo que cambia la pose (si cambia, las formas no valen)
export const huella = movs => createHash('sha256').update(JSON.stringify(movs.map(m => [m.id, m.rango, m.referencia, m.hombro]))).digest('hex').slice(0, 16);

// ───────── lectura y escritura del .glb sin comprimir ─────────
function leer(buffer) {
  const b = Buffer.from(buffer), lj = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + lj)), lb = b.readUInt32LE(20 + lj), bin = b.subarray(20 + lj + 8, 20 + lj + 8 + lb);
  if ((J.extensionsUsed || []).includes('EXT_meshopt_compression')) throw new Error('el .glb está comprimido: pásalo antes por descomprimir.mjs');
  const acc = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], k = { VEC3: 3, VEC4: 4, SCALAR: 1 }[a.type], tam = { 5126: 4, 5125: 4, 5123: 2, 5121: 1 }[a.componentType], paso = v.byteStride || tam * k;
    const dv = new DataView(bin.buffer, bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0)), fn = { 5126: 'getFloat32', 5125: 'getUint32', 5123: 'getUint16', 5121: 'getUint8' }[a.componentType], n = a.normalized ? { 5121: 255, 5123: 65535 }[a.componentType] : 1;
    return Float64Array.from({ length: a.count * k }, (_, q) => dv[fn](Math.floor(q / k) * paso + (q % k) * tam, true) / n); };
  const padre = {}; J.nodes.forEach((n, i) => (n.children || []).forEach(c => { padre[c] = i; }));
  const segs = J.skins[0].joints.map(j => J.nodes[j].name.replace(/^seg_/, '')), M = {};
  J.nodes.forEach((n, i) => { if (n.mesh === undefined) return; const pr = J.meshes[n.mesh].primitives[0], g = { P: acc(pr.attributes.POSITION), idx: Uint32Array.from(acc(pr.indices)) };
    if (pr.attributes.JOINTS_0 !== undefined) { g.J = Uint8Array.from(acc(pr.attributes.JOINTS_0)); g.W = acc(pr.attributes.WEIGHTS_0); g.segs = segs; }
    else g.rigida = padre[i] !== undefined ? J.nodes[padre[i]].name.replace(/^seg_/, '') : 'torax';
    M[n.name] = g; });
  return { b, J, bin, M };
}
function escribir({ J, bin }, formas) {
  const partes = [bin]; let largo = bin.length;
  const anadir = datos => { while (largo % 4) { partes.push(Buffer.alloc(1)); largo++; } const buf = Buffer.from(datos.buffer, datos.byteOffset, datos.byteLength); partes.push(buf);
    J.bufferViews.push({ buffer: 0, byteOffset: largo, byteLength: buf.length }); largo += buf.length;
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < datos.length; i++) { mn[i % 3] = Math.min(mn[i % 3], datos[i]); mx[i % 3] = Math.max(mx[i % 3], datos[i]); }
    J.accessors.push({ bufferView: J.bufferViews.length - 1, componentType: 5126, count: datos.length / 3, type: 'VEC3', min: mn, max: mx }); return J.accessors.length - 1; };
  for (const [id, lista] of Object.entries(formas)) { const nodo = J.nodes.find(x => x.name === id), malla = J.meshes[nodo.mesh], pr = malla.primitives[0];
    if (pr.targets?.length) throw new Error(`${id}: ya tiene formas`);
    pr.targets = lista.map(([, d]) => ({ POSITION: anadir(d) })); malla.weights = lista.map(() => 0); malla.extras = { ...(malla.extras || {}), targetNames: lista.map(([n]) => n) }; }
  while (largo % 4) { partes.push(Buffer.alloc(1)); largo++; }
  J.buffers = [{ byteLength: largo }];
  let js = Buffer.from(JSON.stringify(J)); if (js.length % 4) js = Buffer.concat([js, Buffer.alloc(4 - js.length % 4, 0x20)]);
  const cab = Buffer.alloc(12), cj = Buffer.alloc(8), cb = Buffer.alloc(8);
  cab.writeUInt32LE(0x46546C67, 0); cab.writeUInt32LE(2, 4); cab.writeUInt32LE(12 + 8 + js.length + 8 + largo, 8);
  cj.writeUInt32LE(js.length, 0); cj.writeUInt32LE(0x4E4F534A, 4); cb.writeUInt32LE(largo, 0); cb.writeUInt32LE(0x004E4942, 4);
  return Buffer.concat([cab, cj, js, cb, ...partes]);
}

// ───────── geometría ─────────
const aplicar = (A, p) => [0, 1, 2].map(i => A.R[i][0] * p[0] + A.R[i][1] * p[1] + A.R[i][2] * p[2] + A.t[i]);
const inversa = A => { const Ri = [0, 1, 2].map(i => [0, 1, 2].map(j => A.R[j][i])); return { R: Ri, t: [0, 1, 2].map(i => -(Ri[i][0] * A.t[0] + Ri[i][1] * A.t[1] + Ri[i][2] * A.t[2])) }; };
const girar = (R, v) => [0, 1, 2].map(i => R[i][0] * v[0] + R[i][1] * v[1] + R[i][2] * v[2]);
// Punto más cercano de una malla (rejilla de GEO) a p, hasta `tope`
function cercano(R, p, tope) {
  const { P, idx, m, celda, f, k } = R; let mejor = tope * tope, q = null; const r = Math.ceil(tope / celda), c = p.map(f), vistos = new Set();
  for (let x = c[0] - r; x <= c[0] + r; x++) for (let y = c[1] - r; y <= c[1] + r; y++) for (let z = c[2] - r; z <= c[2] + r; z++) { const l = m.get(k(x, y, z)); if (!l) continue;
    for (const t of l) { if (vistos.has(t)) continue; vistos.add(t); const s = cercaTri(p, pt(P, idx[t]), pt(P, idx[t + 1]), pt(P, idx[t + 2])), e = sub(s, p), d2 = dot(e, e); if (d2 < mejor) { mejor = d2; q = s; } } }
  return q;
}
// Rejilla uniforme de triángulos (varias piezas) para rayos
function rejillaRayos(piezas, celda = 0.004) {
  const m = new Map(), f = v => Math.floor(v / celda), k = (x, y, z) => x + ',' + y + ',' + z, tris = [];
  for (const [P, idx] of piezas) for (let t = 0; t < idx.length; t += 3) { const a = pt(P, idx[t]), b = pt(P, idx[t + 1]), c = pt(P, idx[t + 2]), n = tris.length; tris.push([a, b, c]);
    const lo = [0, 1, 2].map(i => f(Math.min(a[i], b[i], c[i]))), hi = [0, 1, 2].map(i => f(Math.max(a[i], b[i], c[i])));
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const q = k(x, y, z); (m.get(q) || m.set(q, []).get(q)).push(n); } }
  return { m, f, k, tris, celda };
}
// Mayor t ∈ (0, alcance] en que el rayo o + t·d corta un triángulo (Möller–Trumbore), o 0
function rayoMasLejos(R, o, d, alcance) {
  const vistos = new Set(); let lejos = 0;
  for (let s = 0; s <= alcance + R.celda; s += R.celda / 2) { const p = [0, 1, 2].map(i => o[i] + d[i] * s), l = R.m.get(R.k(...p.map(R.f))); if (!l) continue;
    for (const t of l) { if (vistos.has(t)) continue; vistos.add(t); const [a, b, c] = R.tris[t], e1 = sub(b, a), e2 = sub(c, a), h = cruz(d, e2), det = dot(e1, h); if (Math.abs(det) < 1e-14) continue;
      const iv = 1 / det, sv = sub(o, a), u = iv * dot(sv, h); if (u < 0 || u > 1) continue; const q = cruz(sv, e1), v = iv * dot(d, q); if (v < 0 || u + v > 1) continue; const tt = iv * dot(e2, q);
      if (tt > 1e-5 && tt <= alcance && tt > lejos) lejos = tt; } }
  return lejos;
}
function vecinos(idx, n) { const V = Array.from({ length: n }, () => new Set()); for (let t = 0; t < idx.length; t += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { V[idx[t + a]].add(idx[t + b]); V[idx[t + b]].add(idx[t + a]); } return V.map(s => [...s]); }
// Reparte un desplazamiento a los vecinos sin bajar de lo pedido (por componente a lo largo de lo pedido)
function suavizar(D, pedido, V) {
  let A = D.slice();
  for (let v = 0; v < VUELTAS_SUAVE; v++) { const B = new Float64Array(A.length);
    for (let i = 0; i < V.length; i++) { const nv = V[i]; let s = [A[3 * i], A[3 * i + 1], A[3 * i + 2]]; if (nv.length) { const m = [0, 0, 0]; for (const j of nv) for (let k = 0; k < 3; k++) m[k] += A[3 * j + k]; s = s.map((x, k) => 0.5 * x + 0.5 * m[k] / nv.length); }
      if (pedido[i]) { const p = pedido[i], lp = Math.hypot(...p), u = p.map(x => x / lp), ex = dot(s, u); if (ex < lp) s = s.map((x, k) => x + u[k] * (lp - ex)); }
      B[3 * i] = s[0]; B[3 * i + 1] = s[1]; B[3 * i + 2] = s[2]; } A = B; }
  return A;
}

export function calcular(buffer, { log = console.log } = {}) {
  const L = leer(buffer), M = L.M, pts = { ...JSON.parse(readFileSync(new URL('../../' + H.puntos, import.meta.url), 'utf8')), ...JSON.parse(readFileSync(new URL('../../' + H.esqueleto, import.meta.url), 'utf8')).puntos };
  // paso 4: también las rígidas blandas de la escápula y del húmero (el rodete, que roza la cabeza; los ligamentos que van con su hueso)
  const piel = Object.keys(M).filter(id => (!M[id].rigida && !RIGIDA.has(id)) || FORMAS_RIGIDAS.includes(id));
  const dentroH = {}, cercaH = {}; for (const ids of Object.values(HUESOS)) for (const id of ids) { dentroH[id] = rejillaDentro(M[id].P, M[id].idx); cercaH[id] = rejilla(Array.from(M[id].P), Array.from(M[id].idx), 0.004); }
  const segDe = {}; for (const [s, ids] of Object.entries(HUESOS)) for (const id of ids) segDe[id] = s;
  const V = Object.fromEntries(piel.map(id => [id, vecinos(M[id].idx, M[id].P.length / 3)]));
  const tipo = id => INFO[id]?.tipo;
  // las fascias: [pieza, lo de dentro, margen, alcance]
  const ENV = FASCIAS.map(f => [f, Object.keys(M).filter(id => ['musculo', 'tendon'].includes(tipo(id))), MARGEN_FASCIA_MM, ALCANCE_FASCIA_MM]);
  // sentido de fuera de cada envolvente (mayoría en reposo: el rayo de fuera no da con lo de dentro) y lo que ya da en reposo
  const posadas = P => Object.fromEntries(Object.entries(P).map(([id, Q]) => [id, Q]));
  const reposo = posar(M, {}).P, signo = {}, yaDaba = {};
  for (const [e, dentro, , alcance] of ENV) { if (!M[e]) continue; const R = rejillaRayos(dentro.map(id => [reposo[id], M[id].idx])), N = normales(Array.from(reposo[e]), Array.from(M[e].idx)), n = M[e].P.length / 3;
    const da = s => { const r = new Uint8Array(n); for (let i = 0; i < n; i++) { const d = [N[3 * i] * s, N[3 * i + 1] * s, N[3 * i + 2] * s]; if (rayoMasLejos(R, pt(reposo[e], i), d, alcance / 1000) > 0) r[i] = 1; } return r; };
    const mas = da(1), menos = da(-1), cm = mas.reduce((a, x) => a + x, 0), cn = menos.reduce((a, x) => a + x, 0); signo[e] = cm <= cn ? 1 : -1; yaDaba[e] = signo[e] > 0 ? mas : menos;
    log(`${e}: fuera = normal ${signo[e] > 0 ? '+' : '−'} (en reposo el rayo da con algo de dentro en ${Math.min(cm, cn)} de ${n} vértices: no se tocan)`); }
  const enHuesoReposo = Object.fromEntries(piel.map(id => { const n = M[id].P.length / 3, r = new Uint8Array(n); for (let i = 0; i < n; i++) for (const h of Object.keys(dentroH)) if (enRejilla(dentroH[h], pt(reposo[id], i)) > 0) { r[i] = 1; break; } return [id, r]; }));
  const formas = {}, informe = [];
  for (const mov of MOVIMIENTOS_3D.hombro) for (const ang of angulosFormas(mov)) {
    const { P, T } = posar(M, girosHombro(mov, ang, pts)), Q = posadas(P), D = {}, pedido = {}, cuenta = { hueso: 0, env: {} };
    for (const id of piel) { D[id] = new Float64Array(Q[id].length); pedido[id] = []; }
    // ¿está el punto (del mundo) dentro de algún hueso que no sea `salvo`? → { h, punto (en su reposo), salida (su superficie más cercana, en el mundo) }
    const dentroOtro = (T, pw, salvo) => { for (const h2 of Object.keys(dentroH)) { if (h2 === salvo) continue; const q2 = aplicar(inversa(T[segDe[h2]]), pw); if (enRejilla(dentroH[h2], q2) <= 0) continue;
      const s2 = cercano(cercaH[h2], q2, 0.03); if (!s2) return null; return { h: h2, punto: pw, salida: aplicar(T[segDe[h2]], s2) }; } return null; };
    // 1. fuera del hueso (paso 4: en PASADAS_HUESO pasadas; lo que una saca de un hueso y mete en otro, la siguiente lo vuelve a sacar)
    for (let pasada = 0; pasada < PASADAS_HUESO; pasada++) { const E = {}, ped = {}; let algo = 0;
    for (const id of piel) { const g = M[id], n = g.P.length / 3; ped[id] = [];
      for (let i = 0; i < n; i++) { if (enHuesoReposo[id][i]) continue; const p = pt(Q[id], i);
        for (const h of Object.keys(dentroH)) { const Ti = inversa(T[segDe[h]]), q = aplicar(Ti, p); if (enRejilla(dentroH[h], q) <= 0) continue;
          const s = cercano(cercaH[h], q, 0.03); if (!s) continue; const dir = sub(s, q), l = Math.hypot(...dir), u = dir.map(x => x / (l || 1)), objetivo = s.map((x, k) => x + u[k] * MARGEN_HUESO_MM / 1000);
          let d = girar(T[segDe[h]].R, sub(objetivo, q));
          // atrapado entre dos huesos (la cápsula entre la cabeza y la glenoides): si al salir de uno cae en otro, sale por la suma
          // de las dos salidas, a pasos de 0,5 mm (hasta ATRAPADO_MM), hasta quedar fuera de los dos
          const otro = dentroOtro(T, p.map((x, k) => x + d[k]), h);
          if (otro) { const v = sub(otro.salida, otro.punto), lv = Math.hypot(...v), u2 = v.map(x => x / (lv || 1)), uh = girar(T[segDe[h]].R, u), w0 = uh.map((x, k) => x + u2[k]), lw = Math.hypot(...w0);
            if (lw > 1e-9) { const w = w0.map(x => x / lw); for (let t = 0.0005; t <= ATRAPADO_MM / 1000 + 1e-9; t += 0.0005) { const c = p.map((x, k) => x + w[k] * t); if (!dentroOtro(T, c, null)) { d = w.map(x => x * (t + MARGEN_HUESO_MM / 1000)); break; } } } }
          ped[id][i] = d; algo++; if (!pasada) cuenta.hueso++; break; } } }
    for (const id of piel) if (ped[id].some(Boolean)) { E[id] = suavizar(new Float64Array(Q[id].length), ped[id], V[id]); for (let i = 0; i < Q[id].length; i++) { Q[id][i] += E[id][i]; D[id][i] += E[id][i]; } }
    if (!algo) break; }
    // 2. bajo la fascia
    for (const [e, dentro, margen, alcance] of ENV) { if (!M[e]) continue; const R = rejillaRayos(dentro.map(id => [Q[id], M[id].idx])), N = normales(Array.from(Q[e]), Array.from(M[e].idx)), n = M[e].P.length / 3, ped = []; let c = 0;
      for (let i = 0; i < n; i++) { if (yaDaba[e][i]) continue; const d = [0, 1, 2].map(k => N[3 * i + k] * signo[e]), t = rayoMasLejos(R, pt(Q[e], i), d, alcance / 1000); if (t > 0) { ped[i] = d.map(x => x * (t + margen / 1000)); c++; } }
      if (c) { const E = suavizar(new Float64Array(Q[e].length), ped, V[e]); for (let i = 0; i < E.length; i++) { D[e][i] += E[i]; Q[e][i] += E[i]; } }
      cuenta.env[e] = c; }
    // 3. al reposo: d = (Σ w R) δ
    for (const id of piel) { const g = M[id], n = g.P.length / 3, d = new Float32Array(3 * n); let algo = false;
      for (let i = 0; i < n; i++) { const x = [D[id][3 * i], D[id][3 * i + 1], D[id][3 * i + 2]]; if (Math.hypot(...x) * 1000 < MINIMO_MM) continue;
        const A = g.rigida ? T[g.rigida].R.map(f => f.slice()) : [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; if (!g.rigida) for (let k = 0; k < 4; k++) { const w = g.W[4 * i + k]; if (!w) continue; const R = T[g.segs[g.J[4 * i + k]]].R; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) A[a][b] += w * R[a][b]; }
        const r = resolver3(A, x); d[3 * i] = r[0]; d[3 * i + 1] = r[1]; d[3 * i + 2] = r[2]; algo = true; }
      (formas[id] ??= {})[nombreFormaHombro(mov.id, ang)] = algo ? d : null; }
    informe.push(`${mov.id} ${ang}°: ${cuenta.hueso} vértices fuera del hueso; envolventes ${Object.entries(cuenta.env).filter(([, c]) => c).map(([e, c]) => `${e} ${c}`).join(', ')}`); log(informe.at(-1));
  }
  // solo las piezas con alguna forma no vacía; las vacías, a cero
  const salida = {};
  for (const [id, fs] of Object.entries(formas)) { if (!Object.values(fs).some(Boolean)) continue; const n = M[id].P.length;
    salida[id] = Object.entries(fs).map(([nombre, d]) => [nombre, d || new Float32Array(n)]); }
  return { L, salida, informe };
}
function resolver3(A, b) {
  const det = A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]);
  if (Math.abs(det) < 1e-6) return b;
  const inv = [[A[1][1] * A[2][2] - A[1][2] * A[2][1], A[0][2] * A[2][1] - A[0][1] * A[2][2], A[0][1] * A[1][2] - A[0][2] * A[1][1]], [A[1][2] * A[2][0] - A[1][0] * A[2][2], A[0][0] * A[2][2] - A[0][2] * A[2][0], A[0][2] * A[1][0] - A[0][0] * A[1][2]], [A[1][0] * A[2][1] - A[1][1] * A[2][0], A[0][1] * A[2][0] - A[0][0] * A[2][1], A[0][0] * A[1][1] - A[0][1] * A[1][0]]];
  return [0, 1, 2].map(i => (inv[i][0] * b[0] + inv[i][1] * b[1] + inv[i][2] * b[2]) / det);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2), ij = args.indexOf('--json'), rutaJson = ij >= 0 ? args.splice(ij, 2)[1] : null, [entrada, salida] = args;
  if (!entrada || !salida) { console.error('Uso: node tools/modelo-3d/hombro-formas.mjs <entrada.glb> <salida.glb> [--json modelos/hombro-esqueleto.json]'); process.exit(1); }
  const t0 = Date.now(), { L, salida: formas } = calcular(readFileSync(entrada));
  writeFileSync(salida, escribir(L, formas));
  if (rutaJson) { const j = JSON.parse(readFileSync(rutaJson, 'utf8')); j.formas = { huella: huella(MOVIMIENTOS_3D.hombro), angulos: Object.fromEntries(MOVIMIENTOS_3D.hombro.map(m => [m.id, angulosFormas(m)])), piezas: Object.keys(formas) }; writeFileSync(rutaJson, JSON.stringify(j, null, 1) + '\n'); console.log(`${rutaJson}: formas ${j.formas.huella}`); }
  console.log(`${Object.keys(formas).length} piezas con formas: ${Object.keys(formas).join(', ')} · ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
