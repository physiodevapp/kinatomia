#!/usr/bin/env node
// kinatomia · el deslizamiento escapulotorácico del hombro (paso 3b; docs/hombro/inventario.md, «Paso 3b»). No lo carga
// la app.
//
//   node tools/modelo-3d/hombro-contacto.mjs [--comprobar] [--movimiento <id>]   (sin --movimiento, los tres del hombro)
//
// La escápula gira lo que da la fuente (Kai 2016 en el plano de la escápula) respecto al tórax, alrededor de la
// acromioclavicular. Sobre los huesos de este sujeto (Z-Anatomy), con ese ritmo, el borde medial entra en las costillas, y
// desde 90° ningún giro de la clavícula hacia atrás y arriba (hasta 40°) la saca (paso 3, arreglo 1: solo se giraba la
// clavícula). La restricción escapulotorácica (punto 4 de «Lo que le falta al motor», sección 5.3 del inventario) es aquí
// una cinemática inversa con contacto, como la que hace OpenSim con su elipsoide pero contra las costillas del modelo:
// para cada elevación de la tabla se busca la postura más cercana a la de la fuente con la que
//   · ningún punto de la escápula queda a menos de HOLGURA_MM de un hueso del tórax (costillas, cartílagos costales,
//     esternón y vértebras),
//   · la clavícula (sin su extremo medial, que articula con el esternón) no se acerca al tórax a menos de lo que está en
//     reposo ni de HOLGURA_MM,
//   · la clavícula y la escápula no se meten una en la otra en la acromioclavicular (sus triángulos, con la rejilla de 1 mm
//     de medir-hombro.mjs),
//   · la clavícula y los huesos del tórax no se meten uno en otro más que en reposo (paso 3c: el extremo medial, en la
//     esternoclavicular, que la holgura de arriba no mira; la misma rejilla),
// con estas variables, todas desde la postura que da la fuente:
//   · giro de la clavícula alrededor de la esternoclavicular: retracción y elevación (solo hacia atrás y arriba, ≥ 0),
//   · desvío de la escápula respecto a la fuente: rotación interna, rotación superior y basculación posterior,
//   · separación de la acromioclavicular (mm, a lo largo de la clavícula): la menor con la que no se meten una en otra.
// Coste: suma de los cuadrados del desvío de la escápula (grados) + PESO_CLAVICULA × los de la clavícula (grados) + los de
// la separación (mm). Es decir, la fuente manda y se desvía lo mínimo; lo que no tiene fuente (la clavícula) se mueve antes.
// Todo esto es una cifra del modelo, no de una fuente (como `separa` de los tests de la rodilla), y va rotulado así en
// data/movimientos3d.js (`hombro.deslizamiento`). Con --comprobar, sale con 1 si la tabla de los datos no es la que sale
// aquí (±0,3° y ±0,1 mm).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MODELOS_3D } from '../../data/modelo3d.js';
import { MOVIMIENTOS_3D } from '../../data/movimientos3d.js';
import { transformacionesHombro, COLUMNAS_DESLIZAMIENTO } from '../../lib/movimiento3d.js';
import { cargarModelo, rejillaDentro, enRejilla } from './medir-hombro.mjs';
import { HUESOS_SEGMENTO, edt } from './hombro-esqueleto.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const H = MODELOS_3D.hombro;
export const HOLGURA_MM = 2, EC_MM = 20, EC_DENTRO_MM = 40, EC_TOLERANCIA_MM2 = 1, AC_MM = 35, PESO_CLAVICULA = 0.1, PESO_SEPARACION = 10, PESO_SUAVE = 0.2, MAX_GRADOS = 40, MAX_SEPARACION_MM = 4;

export async function preparar() {
  const M = await cargarModelo(), pts = { ...JSON.parse(fs.readFileSync(path.join(RAIZ, H.puntos), 'utf8')), ...JSON.parse(fs.readFileSync(path.join(RAIZ, H.esqueleto), 'utf8')).puntos };
  const torax = HUESOS_SEGMENTO.torax, dentro = torax.map(id => rejillaDentro(M[id].P, M[id].idx));
  // distancia por fuera: rejilla de 1 mm sobre la mitad derecha del tórax, semillas en la superficie de sus huesos
  const h = 0.001, lo = [-0.03, -0.2, -0.16], hi = [0.2, 0.1, 0.16], d = [0, 1, 2].map(i => Math.round((hi[i] - lo[i]) / h) + 1), sem = new Uint8Array(d[0] * d[1] * d[2]);
  const id = p => { const q = [0, 1, 2].map(i => Math.round((p[i] - lo[i]) / h)); return q.every((x, i) => x >= 0 && x < d[i]) ? q[0] + d[0] * (q[1] + d[1] * q[2]) : -1; };
  for (const b of torax) { const { P, idx } = M[b]; for (let t = 0; t < idx.length; t += 3) { const a = [0, 1, 2].map(k => P[3 * idx[t] + k]), bb = [0, 1, 2].map(k => P[3 * idx[t + 1] + k]), c = [0, 1, 2].map(k => P[3 * idx[t + 2] + k]);
    const n = Math.max(1, Math.ceil(Math.max(...[0, 1, 2].map(k => Math.max(Math.abs(a[k] - bb[k]), Math.abs(a[k] - c[k]), Math.abs(bb[k] - c[k])))) / 0.0007));
    for (let u = 0; u <= n; u++) for (let v = 0; u + v <= n; v++) { const x = id([0, 1, 2].map(k => a[k] + (bb[k] - a[k]) * u / n + (c[k] - a[k]) * v / n)); if (x >= 0) sem[x] = 1; } } }
  const D = edt(sem, d);
  const firmada = p => { for (const g of dentro) { const x = enRejilla(g, p); if (x > 0) return -x; } const x = id(p); return x < 0 ? 50 : D[x] * 1000 * h; };
  // todos los vértices (no uno de cada dos: gltfpack los reordena al comprimir y la muestra cambiaría)
  const esc = M.escapula, puntos = []; for (let i = 0; i < esc.P.length / 3; i++) puntos.push([esc.P[3 * i], esc.P[3 * i + 1], esc.P[3 * i + 2]]);
  // la clavícula, sin su extremo medial (a menos de EC_MM de la esternoclavicular: articula con el esternón por el disco)
  const cla = M.clavicula, ec = pts.articulacion_ec, ac = pts.articulacion_ac, puntosC = [];
  for (let i = 0; i < cla.P.length / 3; i++) { const p = [cla.P[3 * i], cla.P[3 * i + 1], cla.P[3 * i + 2]]; if (Math.hypot(p[0] - ec[0], p[1] - ec[1], p[2] - ec[2]) > EC_MM / 1000) puntosC.push(p); }
  // la acromioclavicular: centroides de los triángulos de cada hueso a menos de AC_MM de ella, y la rejilla de 1 mm del otro
  // (lo mismo que mide medir-hombro.mjs: «hueso en hueso», por centroides)
  const centroides = g => { const r = []; for (let t = 0; t < g.idx.length; t += 3) { const c = [0, 1, 2].map(k => (g.P[3 * g.idx[t] + k] + g.P[3 * g.idx[t + 1] + k] + g.P[3 * g.idx[t + 2] + k]) / 3); if (Math.hypot(c[0] - ac[0], c[1] - ac[1], c[2] - ac[2]) < AC_MM / 1000) r.push(c); } return r; };
  const ac2 = { clavicula: { c: centroides(cla), g: rejillaDentro(cla.P, cla.idx) }, escapula: { c: centroides(esc), g: rejillaDentro(esc.P, esc.idx) } };
  // la esternoclavicular (paso 3c): centroides de toda la clavícula y de los huesos del tórax a menos de EC_DENTRO_MM de ella; la
  // holgura de arriba deja fuera el extremo medial (articula), pero que no se metan uno en otro más que en reposo
  const todos = (g, cerca) => { const r = []; for (let t = 0; t < g.idx.length; t += 3) { const v = [0, 1, 2].map(j => [0, 1, 2].map(k => g.P[3 * g.idx[t + j] + k])), c = [0, 1, 2].map(k => (v[0][k] + v[1][k] + v[2][k]) / 3);
    const a = Math.hypot(...[0, 1, 2].map(k => { const u = [v[1][0] - v[0][0], v[1][1] - v[0][1], v[1][2] - v[0][2]], w = [v[2][0] - v[0][0], v[2][1] - v[0][1], v[2][2] - v[0][2]]; return u[(k + 1) % 3] * w[(k + 2) % 3] - u[(k + 2) % 3] * w[(k + 1) % 3]; })) / 2;
    if (!cerca || Math.hypot(c[0] - ec[0], c[1] - ec[1], c[2] - ec[2]) < EC_DENTRO_MM / 1000) r.push([c, a]); } return r; };
  const ec2 = { clavicula: todos(cla), torax: torax.flatMap(b => todos(M[b], true)), gTorax: dentro, gClav: ac2.clavicula.g };
  const ctx = { pts, firmada, puntos, puntosC, ac2, ec2 }; ctx.ec0 = ecDentro(ctx, { clavicula: { R: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], t: [0, 0, 0] } });
  return ctx;
}

const aplicarT = (A, p) => [0, 1, 2].map(i => A.R[i][0] * p[0] + A.R[i][1] * p[1] + A.R[i][2] * p[2] + A.t[i]);
const inversaT = A => { const Ri = [0, 1, 2].map(i => [0, 1, 2].map(j => A.R[j][i])); return { R: Ri, t: [0, 1, 2].map(i => -(Ri[i][0] * A.t[0] + Ri[i][1] * A.t[1] + Ri[i][2] * A.t[2])) }; };
// x: { retraccion, elevacion, rotacionInterna, rotacionSuperior, basculacionPosterior, separacionAC } (grados y mm)
const opciones = x => ({ deslizamiento: { clavicula: { retraccion: x.retraccion || 0, elevacion: x.elevacion || 0, rotacionPosterior: x.rotacionPosterior || 0 }, escapula: { rotacionInterna: x.rotacionInterna || 0, rotacionSuperior: x.rotacionSuperior || 0, basculacionPosterior: x.basculacionPosterior || 0 }, separacionAC: x.separacionAC || 0 } });
export const poseX = (ctx, mov, e, x) => transformacionesHombro(mov, e, ctx.pts, opciones(x));
// Holgura (mm) de la escápula o de la clavícula frente al tórax en una pose (negativa: dentro)
export function holgura(ctx, mov, e, x, hueso = 'escapula', X = poseX(ctx, mov, e, x)) {
  let m = Infinity; for (const p of hueso === 'escapula' ? ctx.puntos : ctx.puntosC) { const f = ctx.firmada(aplicarT(X[hueso], p)); if (f < m) m = f; } return m;
}
// Suma de lo que le falta a cada punto para quedar a `g` mm (mm; 0 si todos cumplen): da a la búsqueda una pendiente que el
// mínimo, en una rejilla de 1 mm, no da
function falta(ctx, X, hueso, g) { let s = 0; for (const p of hueso === 'escapula' ? ctx.puntos : ctx.puntosC) { const f = ctx.firmada(aplicarT(X[hueso], p)); if (f < g) s += g - f; } return s; }
// Centroides de la clavícula dentro de la escápula y al revés, en la acromioclavicular
export function acDentro(ctx, X) {
  let n = 0;
  for (const [a, b] of [['clavicula', 'escapula'], ['escapula', 'clavicula']]) { const Ti = inversaT(X[b]); for (const c of ctx.ac2[a].c) if (enRejilla(ctx.ac2[b].g, aplicarT(Ti, aplicarT(X[a], c))) > 0) n++; }
  return n;
}
// Superficie (mm²) de la clavícula dentro de los huesos del tórax y de los del tórax (junto a la esternoclavicular) dentro de la
// clavícula: la regla «hueso en hueso» de medir-hombro.mjs (centroides de triángulos, con su área), para la esternoclavicular
export function ecDentro(ctx, X) {
  let s = 0; const Ti = inversaT(X.clavicula);
  for (const [c, a] of ctx.ec2.clavicula) { const q = aplicarT(X.clavicula, c); if (ctx.ec2.gTorax.some(g => enRejilla(g, q) > 0)) s += a; }
  for (const [c, a] of ctx.ec2.torax) if (enRejilla(ctx.ec2.gClav, aplicarT(Ti, c)) > 0) s += a;
  return s * 1e6;
}
// La menor separación de la acromioclavicular (pasos de 0,1 mm) con la que no se meten una en otra
export function separacionMinima(ctx, mov, e, x, paso = 0.1) {
  let n = 0; for (let s = 0; s <= MAX_SEPARACION_MM + 1e-9; s += paso) { n = acDentro(ctx, poseX(ctx, mov, e, { ...x, separacionAC: s })); if (!n) return { sep: +s.toFixed(1), dentro: 0 }; }
  return { sep: MAX_SEPARACION_MM, dentro: n };
}
const VARS = ['retraccion', 'elevacion', 'rotacionPosterior', 'rotacionInterna', 'rotacionSuperior', 'basculacionPosterior'];
// Coste penalizado de una postura (Infinity si sale de los límites)
function evaluar(ctx, mov, e, x, limiteC, prev = null) {
  if (['retraccion', 'elevacion', 'rotacionPosterior'].some(k => x[k] < 0 || x[k] > MAX_GRADOS)) return { coste: Infinity };
  const { sep, dentro } = ctx.sinAC ? { sep: 0, dentro: 0 } : separacionMinima(ctx, mov, e, x, ctx.pasoAC || 0.1);
  const X = poseX(ctx, mov, e, { ...x, separacionAC: sep }), hs = holgura(ctx, mov, e, null, 'escapula', X), hc = holgura(ctx, mov, e, null, 'clavicula', X);
  const ecN = Math.max(0, ecDentro(ctx, X) - ctx.ec0 - EC_TOLERANCIA_MM2);
  const viol = Math.max(0, HOLGURA_MM - hs) + Math.max(0, limiteC - hc) + ecN, suma = falta(ctx, X, 'escapula', HOLGURA_MM) + falta(ctx, X, 'clavicula', limiteC);
  const coste = x.rotacionInterna ** 2 + x.rotacionSuperior ** 2 + x.basculacionPosterior ** 2 + PESO_CLAVICULA * (x.retraccion ** 2 + x.elevacion ** 2 + x.rotacionPosterior ** 2) + PESO_SEPARACION * sep ** 2 + (prev ? PESO_SUAVE * VARS.reduce((a, k) => a + (x[k] - (prev[k] || 0)) ** 2, 0) : 0);
  return { coste: coste + 1e4 * (viol + dentro) + 100 * suma, viol, sep, dentro, hs, hc, ecN };
}
// Búsqueda por patrones (Hooke-Jeeves), pasos de 4° a 0,25°, desde `inicio`
// Arranques de más, solo en los extremos con menos sujetos: a 80° de rotación, desde la postura de 70° la búsqueda se quedaba en
// un mínimo local a 9,5° de la fuente, y hay otro a menos de 4°. En los demás ángulos no se usan (su tabla no cambia).
const ARRANQUES_EXTREMO = [[4, 7.25, 12.5, 0.5, -0.25, -1.5], [5, 8, 20, 0.5, 0, -1], [8, 8, 25, 0.5, 0, -3], [3, 10, 20, 2, 0, -3]].map(v => Object.fromEntries(v.map((x, i) => [VARS[i], x])));
const costePropio = x => x.rotacionInterna ** 2 + x.rotacionSuperior ** 2 + x.basculacionPosterior ** 2 + PESO_CLAVICULA * (x.retraccion ** 2 + x.elevacion ** 2 + x.rotacionPosterior ** 2) + PESO_SEPARACION * x.separacionAC ** 2;
function resolverExtremo(ctx, mov, e, limiteC, prev) {
  const sol = [prev, ...ARRANQUES_EXTREMO].map(a => resolver(ctx, mov, e, limiteC, a)).filter(s => s.viol < 1e-9 && !s.dentro);
  return sol.length ? sol.reduce((a, b) => costePropio(b.x) < costePropio(a.x) ? b : a) : resolver(ctx, mov, e, limiteC, prev);
}
export function resolver(ctx, mov, e, limiteC, inicio = {}) {
  // varios arranques (la del ángulo anterior, la de la fuente y unos giros de la clavícula): la búsqueda es local
  const arranques = [inicio, {}, { retraccion: 10, elevacion: 10, rotacionPosterior: 10 }, { retraccion: 15, elevacion: 15, rotacionPosterior: 30 }, { rotacionPosterior: 20 }, { rotacionInterna: 5, rotacionSuperior: 5, rotacionPosterior: 20 }];
  let x = null, r = { coste: Infinity };
  for (const a of arranques) { const y = Object.fromEntries(VARS.map(k => [k, a[k] || 0])), q = evaluar(ctx, mov, e, y, limiteC, inicio); if (q.coste < r.coste) { x = y; r = q; } }
  for (const paso of [8, 4, 2, 1, 0.5, 0.25]) {
    for (let mejora = true; mejora;) { mejora = false;
      for (const k of VARS) for (const s of [1, -1]) { const y = { ...x, [k]: +(x[k] + s * paso).toFixed(4) }, q = evaluar(ctx, mov, e, y, limiteC, inicio); if (q.coste < r.coste - 1e-9) { x = y; r = q; mejora = true; } } }
  }
  return { x: { ...x, separacionAC: r.sep }, ...r };
}

export const fila = (e, x) => [e, ...COLUMNAS_DESLIZAMIENTO.map(k => +(x[k] || 0).toFixed(2))];
export async function calcular(movId = 'elevacion_plano_escapular', log = console.log) {
  const ctx = await preparar(), mov = MOVIMIENTOS_3D.hombro.find(m => m.id === movId), libre = { ...mov, hombro: { ...mov.hombro, deslizamiento: null } };
  const c0 = holgura(ctx, libre, mov.referencia, {}, 'clavicula'), limiteC = Math.min(c0, HOLGURA_MM);
  log(`Holgura en reposo: escápula ${holgura(ctx, libre, mov.referencia, {}).toFixed(2)} mm (pedida ${HOLGURA_MM}); clavícula ${c0.toFixed(2)} mm (pedida ${limiteC.toFixed(2)})`);
  const angulos = [mov.rango[0], ...mov.hombro.ritmo.angulos.filter(a => a > mov.rango[0] && a <= mov.rango[1])], tabla = [];
  // con extremos de menos sujetos (`hombro.sujetos`), se empieza en el primer ángulo que cubren todos y se sigue hacia los dos
  // lados: así ampliar el rango no mueve lo ya calculado (cada ángulo parte del anterior)
  const S = mov.hombro.sujetos, i0 = S ? angulos.indexOf(S.angulos[S.n.indexOf(S.total)]) : 0;
  let prev = {}, primero = null;
  for (const i of [...angulos.keys()].slice(i0).concat([...Array(i0).keys()].reverse())) {
    const e = angulos[i]; if (i === i0 - 1) prev = primero;
    const sol = e === mov.referencia && mov.hombro.rotacion?.brazo !== 'separado' ? { x: Object.fromEntries([...VARS, 'separacionAC'].map(k => [k, 0])), viol: 0, dentro: 0, hs: holgura(ctx, libre, e, {}), hc: c0 } : (S && S.n[S.angulos.indexOf(e)] < S.total ? resolverExtremo : resolver)(ctx, libre, e, limiteC, prev);
    prev = sol.x; if (i === i0) primero = sol.x; tabla[i] = fila(e, sol.x);
    log(`${e}°: sin nada ${holgura(ctx, libre, e, {}).toFixed(1)} mm → ${COLUMNAS_DESLIZAMIENTO.map(k => `${k} ${(+sol.x[k] || 0).toFixed(2)}`).join(', ')} · escápula a ${sol.hs?.toFixed(2)} mm, clavícula a ${sol.hc?.toFixed(2)} mm${sol.viol > 1e-9 ? ` · NO CUMPLE (falta ${sol.viol.toFixed(2)} mm)` : ''}${sol.dentro ? ` · acromioclavicular: ${sol.dentro} triángulos uno en otro` : ''}${sol.ecN ? ` · esternoclavicular: ${sol.ecN.toFixed(1)} mm² uno en otro` : ''}`);
  }
  return { tabla, ctx, libre, limiteC };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  // sin --movimiento, todos los del hombro (paso 3c: la flexión y la abducción coronal tienen su propio deslizamiento)
  const i = process.argv.indexOf('--movimiento'), ids = i > 0 ? [process.argv[i + 1]] : MOVIMIENTOS_3D.hombro.map(m => m.id);
  let mal = 0;
  for (const movId of ids) {
    console.log(`── ${movId}`);
    const { tabla } = await calcular(movId);
    console.log('tabla: ' + JSON.stringify(tabla));
    if (process.argv.includes('--comprobar')) { const t = MOVIMIENTOS_3D.hombro.find(m => m.id === movId).hombro.deslizamiento?.tabla || [];
      const igual = t.length === tabla.length && t.every((f, i) => f.every((x, k) => Math.abs(x - tabla[i][k]) <= (k === f.length - 1 ? 0.1 : 0.3) + 1e-9));
      console.log(igual ? `${movId}: la tabla de data/movimientos3d.js es la calculada.` : `${movId}: la tabla de data/movimientos3d.js NO es la calculada.`); if (!igual) mal++; }
  }
  process.exit(mal ? 1 : 0);
}
