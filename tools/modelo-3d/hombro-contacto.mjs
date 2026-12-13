#!/usr/bin/env node
// kinatomia · el contacto escapulotorácico del hombro (paso 3; docs/hombro/inventario.md, «Paso 3», arreglo 1). No lo
// carga la app.
//
//   node tools/modelo-3d/hombro-contacto.mjs [--comprobar]
//
// Ninguna fuente leída da el giro de la clavícula por ángulo en una tabla (Ludewig 2009 y Lawrence 2014 lo tienen solo en
// figuras), y con la clavícula quieta la escápula, que gira lo que mide Kai 2016 alrededor de la acromioclavicular, se
// mete en las costillas (13 cm² a 60°, 20 a 120°: medido con medir-hombro.mjs). Aquí se calcula, para cada elevación de
// la tabla, el menor giro de la clavícula alrededor de la esternoclavicular (retracción y elevación, en grados desde el
// reposo, con el mismo peso) con el que ningún punto de la escápula queda a menos de HOLGURA_MM de un hueso del tórax
// (costillas, cartílagos costales, esternón y vértebras). Es una cifra del modelo, no de una fuente (como `separa` de los
// tests de la rodilla), y va rotulada así en data/movimientos3d.js (`hombro.contacto`). Con --comprobar, sale con 1 si la
// tabla de los datos no es la que sale aquí (±0,3°).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MODELOS_3D } from '../../data/modelo3d.js';
import { MOVIMIENTOS_3D } from '../../data/movimientos3d.js';
import { transformacionesHombro } from '../../lib/movimiento3d.js';
import { cargarModelo, rejillaDentro, enRejilla } from './medir-hombro.mjs';
import { HUESOS_SEGMENTO, edt } from './hombro-esqueleto.mjs';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const H = MODELOS_3D.hombro;
export const HOLGURA_MM = 2, PASO_GRADOS = 0.25, EC_MM = 20;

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
  const esc = M.escapula, puntos = []; for (let i = 0; i < esc.P.length / 3; i += 2) puntos.push([esc.P[3 * i], esc.P[3 * i + 1], esc.P[3 * i + 2]]);
  // la clavícula, sin su extremo medial (a menos de EC_MM de la esternoclavicular: articula con el esternón por el disco)
  const cla = M.clavicula, ec = pts.articulacion_ec, puntosC = [];
  for (let i = 0; i < cla.P.length / 3; i++) { const p = [cla.P[3 * i], cla.P[3 * i + 1], cla.P[3 * i + 2]]; if (Math.hypot(p[0] - ec[0], p[1] - ec[1], p[2] - ec[2]) > EC_MM / 1000) puntosC.push(p); }
  return { pts, firmada, puntos, puntosC };
}

const aplicarT = (A, p) => [0, 1, 2].map(i => A.R[i][0] * p[0] + A.R[i][1] * p[1] + A.R[i][2] * p[2] + A.t[i]);
export function holgura({ pts, firmada, puntos, puntosC }, mov, e, clavicula, hueso = 'escapula') {
  const X = transformacionesHombro(mov, e, pts, { clavicula }); let m = Infinity;
  for (const p of hueso === 'escapula' ? puntos : puntosC) { const f = firmada(aplicarT(X[hueso], p)); if (f < m) m = f; }
  return m;
}

// El menor giro de la clavícula (retracción y elevación, con el mismo peso; rejilla de 1° y luego de PASO_GRADOS alrededor)
// con el que la escápula queda a HOLGURA_MM o más del tórax y la clavícula (sin su extremo medial) no se acerca a él más que
// en reposo ni a menos de HOLGURA_MM (la 1.ª costilla está a unos 3 mm en el modelo). Por encima de donde no hay solución
// con hasta MAX_GRADOS se queda la del ángulo anterior y la escápula entra en el tórax: es un límite
// (docs/hombro/inventario.md), no se fuerza con giros de la clavícula sin fuente.
export const MAX_GRADOS = 40;
export function resolver(ctx, mov, e, limiteC) {
  const ok = (r, el) => holgura(ctx, mov, e, { retraccion: r, elevacion: el }) >= HOLGURA_MM && holgura(ctx, mov, e, { retraccion: r, elevacion: el }, 'clavicula') >= limiteC;
  if (ok(0, 0)) return [0, 0];
  let mejor = null;
  for (let r = 0; r <= MAX_GRADOS; r += 1) for (let el = 0; el <= MAX_GRADOS; el += 1) { const n = r * r + el * el; if ((!mejor || n < mejor.n) && n <= MAX_GRADOS ** 2 && ok(r, el)) mejor = { r, el, n }; }
  if (!mejor) return null;
  let fino = mejor;
  for (let r = Math.max(0, mejor.r - 1); r <= mejor.r + 1; r += PASO_GRADOS) for (let el = Math.max(0, mejor.el - 1); el <= mejor.el + 1; el += PASO_GRADOS) { const n = r * r + el * el; if (n < fino.n && ok(r, el)) fino = { r, el, n }; }
  return [fino.r, fino.el];
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const ctx = await preparar(), mov = MOVIMIENTOS_3D.hombro.find(m => m.id === 'elevacion_plano_escapular'), libre = { ...mov, hombro: { ...mov.hombro, contacto: null } };
  const c0 = holgura(ctx, libre, mov.referencia, { retraccion: 0, elevacion: 0 }, 'clavicula'), limiteC = Math.min(c0, HOLGURA_MM);
  console.log(`Holgura en reposo: escápula ${holgura(ctx, libre, mov.referencia, { retraccion: 0, elevacion: 0 }).toFixed(2)} mm (pedida ${HOLGURA_MM}); clavícula ${c0.toFixed(2)} mm (pedida ${limiteC.toFixed(2)})`);
  const angulos = [mov.rango[0], ...mov.hombro.ritmo.angulos.filter(a => a > mov.rango[0] && a <= mov.rango[1])], tabla = [];
  for (const e of angulos) { const sin = holgura(ctx, libre, e, { retraccion: 0, elevacion: 0 }), sol = resolver(ctx, libre, e, limiteC);
    // Sin solución: se queda el giro del ángulo anterior y la escápula entra en el tórax (límite medido y documentado)
    if (!sol) { const prev = tabla.at(-1); tabla.push([e, prev[1], prev[2]]); console.log(`${e}°: sin giro ${sin.toFixed(1)} mm → no hay giro de hasta ${MAX_GRADOS}° que la saque: se queda en ${prev[1]}° (holgura ${holgura(ctx, libre, e, { retraccion: prev[1], elevacion: prev[2] }).toFixed(1)} mm)`); continue; }
    const [r, el] = sol; tabla.push([e, r, el]);
    console.log(`${e}°: sin giro ${sin.toFixed(1)} mm → retracción ${r}°, elevación ${el}° (holgura ${holgura(ctx, libre, e, { retraccion: r, elevacion: el }).toFixed(2)} mm; clavícula ${holgura(ctx, libre, e, { retraccion: r, elevacion: el }, 'clavicula').toFixed(2)})`); }
  console.log('tabla: ' + JSON.stringify(tabla));
  if (process.argv.includes('--comprobar')) { const t = mov.hombro.contacto?.tabla || [];
    const igual = t.length === tabla.length && t.every((f, i) => f.every((x, k) => Math.abs(x - tabla[i][k]) <= 0.3 + 1e-9));
    console.log(igual ? 'La tabla de data/movimientos3d.js es la calculada.' : 'La tabla de data/movimientos3d.js NO es la calculada.'); process.exit(igual ? 0 : 1); }
}
