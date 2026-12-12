#!/usr/bin/env node
// Mide qué se superpone mal en modelos/rodilla.glb al flexionar la rodilla en Entrena 3D. No corrige nada, no la
// carga la app y no se despliega. Método y resultados: docs/entrena-3d-medicion-flexion.md.
//
//   node tools/modelo-3d/medir-flexion.mjs --salida <carpeta fuera del repo> [--angulos 0,30,46,60,92,120,140]
//        [--reusar]      no abre el navegador: vuelve a medir sobre la geometría guardada en <carpeta>/geo
//        [--sin-fotos]   no saca las capturas
//        [--tope modelos/rodilla-pliegue.json]   escribe el tope del pliegue (ver generarTope); tras cambiar el .glb
//        [--rapido]      solo la comprobación, los triángulos vueltos y «Pegado al hueso»
//        [--paso 1.5]    separación de los rayos de «lo visible desde fuera», en mm
//        [--aislados a,b]  aísla estas piezas en vez de los músculos con solo juego «aislado»
//        [--criterio]    sale con 2 si la medición completa no cumple el criterio de cierre (criterio-rodilla.mjs)
//        [--sin-tope]    mide con el pliegue entero, sin modelos/rodilla-pliegue.json (el visor de antes del paso 1)
//
// Camino (a) del encargo: mide dentro del visor real. Abre Entrena en Chromium (swiftshader), entra en el movimiento
// «Flexión de rodilla» y lee la geometría ya posada por el propio visor: huesos del esqueleto, piel lineal, formas
// intermedias (`flexion_*`, y `aislado_*` con el músculo aislado desde su ficha) y las formas de los cuatro
// ligamentos (`forma:lca`…), que el visor calcula en JS. El pliegue del hueco poplíteo vive en el sombreador, así
// que `getVertexPosition` no lo trae: se aplica aquí con la misma fórmula, leyendo del visor sus uniformes
// (`uPliegue`, `uPliegueAtras`, `uPliegueAncho`, `uPliegueActivo`), sus atributos (`aTibia`, `aRotula`, `aTramo`) y el
// `uTramo` de cada material. Si cambia el sombreador de `conPliegue()` en entrena-3d.js, hay que cambiar `window.__posar` (en `enPagina.instalar`).
// Para llegar a la escena sin tocar entrena-3d.js se cuelga de `Object3D.prototype.onBeforeRender` (three llama al
// de la escena en cada render). La comprobación de que coincide con lo pintado (silueta proyectada contra el lienzo
// del visor) va siempre antes de medir.
//
// Necesita Playwright (como tests/smoke.mjs; no es dependencia del proyecto).
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MODELOS_3D } from '../../data/modelo3d.js';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : (process.argv[i + 1] ?? true); };
const tiene = n => process.argv.includes('--' + n);
const SALIDA = arg('salida', null);
if (!SALIDA) { console.error('Falta --salida <carpeta> (fuera del repo: geometría, capturas e informe)'); process.exit(1); }
if (!path.relative(RAIZ, path.resolve(SALIDA)).startsWith('..')) { console.error('--salida tiene que estar fuera del repo'); process.exit(1); }
const TOPE = arg('tope', null);   // --tope <archivo>: en vez de medir, escribe el tope del pliegue por vértice
const ANGULOS = String(arg('angulos', TOPE ? '0,35,40,50,60,70,80,90,100,110,120,130,140' : '0,30,46,60,92,120,140')).split(',').map(Number);
const PASO = +arg('paso', 1.5);
const M = MODELOS_3D.rodilla, PIEZA = Object.fromEntries(M.piezas.map(p => [p.id, p]));
const PUNTOS = JSON.parse(fs.readFileSync(path.join(RAIZ, 'modelos/rodilla-puntos.json'), 'utf8'));
// Músculos con solo el juego «aislado» (resto 10 del encargo)
// (--aislados a,b: otras piezas, para mirar una en concreto)
const AISLADOS = arg('aislados', null) ? String(arg('aislados', '')).split(',') : Object.entries(M.envolventes).filter(([, e]) => e.soloAislado).map(([id]) => id);
// Vistas de los rayos: dirección desde el modelo hacia la cámara (x medial, y arriba, z anterior). En el repo solo
// están nombradas cuatro de las «siete vistas» de la medida de la piel (2026-12-03); estas son las siete de aquí.
const r2 = Math.SQRT1_2;
const VISTAS = { anterior: [0, 0, 1], posterior: [0, 0, -1], medial: [1, 0, 0], lateral: [-1, 0, 0], posteromedial: [r2, 0, -r2], posterolateral: [-r2, 0, -r2], anterolateral: [-r2, 0, r2] };
// Cinco vistas de más, aparte de las siete: el usuario gira el modelo libremente y el pliegue se mira desde abajo.
const VISTAS_EXTRA = { anteromedial: [r2, 0, r2], posteroinferior: [0, -r2, -r2], posterosuperior: [0, r2, -r2], inferomedial: [r2, -r2, 0], inferolateral: [-r2, -r2, 0] };
const TODAS_VISTAS = { ...VISTAS, ...VISTAS_EXTRA };
const FASCIAS = new Set(['fascia_lata', 'fascia_crural', 'fascia_poplitea', 'cintilla_iliotibial', 'retinaculo_medial', 'retinaculo_lateral']);
const HUESOS = ['femur', 'tibia', 'perone', 'rotula'];
const LIGAMENTOS_FORMA = ['lca', 'lcp', 'lcm_superficial', 'lle'];
const GRUPO_CERRADO = { cuadriceps: ['recto_femoral', 'vasto_lateral', 'vasto_medial', 'vasto_intermedio', 'tendon_cuadricipital'] };

// ───────────────────────── Geometría (mm) ─────────────────────────
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norma = a => Math.hypot(a[0], a[1], a[2]), unit = a => { const n = norma(a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
const pct = (xs, p) => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const r1 = x => Math.round(x * 10) / 10;
const avance = t => { if (process.stdout.isTTY) process.stdout.write('\r' + t.padEnd(60)); };

// Árbol de cajas sobre los triángulos de una pieza posada. Rayo (primer corte o número de cortes) y punto más cercano.
function arbol(P, idx) {
  const nt = idx.length / 3, cen = new Float32Array(nt * 3), caja = new Float32Array(nt * 6), orden = new Uint32Array(nt);
  for (let t = 0; t < nt; t++) {
    orden[t] = t;
    for (let k = 0; k < 3; k++) {
      const a = P[3 * idx[3 * t] + k], b = P[3 * idx[3 * t + 1] + k], c = P[3 * idx[3 * t + 2] + k];
      caja[6 * t + k] = Math.min(a, b, c); caja[6 * t + 3 + k] = Math.max(a, b, c); cen[3 * t + k] = (a + b + c) / 3;
    }
  }
  const nodos = [];   // [min3, max3, izq, der, desde, cuantos]
  const hacer = (desde, hasta) => {
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (let i = desde; i < hasta; i++) { const t = orden[i]; for (let k = 0; k < 3; k++) { if (caja[6 * t + k] < mn[k]) mn[k] = caja[6 * t + k]; if (caja[6 * t + 3 + k] > mx[k]) mx[k] = caja[6 * t + 3 + k]; } }
    const yo = nodos.length; nodos.push([mn[0], mn[1], mn[2], mx[0], mx[1], mx[2], -1, -1, desde, hasta - desde]);
    if (hasta - desde <= 4) return yo;
    const k = mx[0] - mn[0] > mx[1] - mn[1] ? (mx[0] - mn[0] > mx[2] - mn[2] ? 0 : 2) : (mx[1] - mn[1] > mx[2] - mn[2] ? 1 : 2);
    const trozo = Array.from(orden.subarray(desde, hasta)).sort((a, b) => cen[3 * a + k] - cen[3 * b + k]);
    orden.set(trozo, desde);
    const medio = (desde + hasta) >> 1;
    nodos[yo][6] = hacer(desde, medio); nodos[yo][7] = hacer(medio, hasta); nodos[yo][9] = 0;
    return yo;
  };
  if (nt) hacer(0, nt);
  return { P, idx, nodos, orden, nt };
}
const cortaCaja = (n, o, inv, tmax) => {
  let t0 = 0, t1 = tmax;
  for (let k = 0; k < 3; k++) {
    let a = (n[k] - o[k]) * inv[k], b = (n[3 + k] - o[k]) * inv[k]; if (a > b) { const x = a; a = b; b = x; }
    if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) return false;
  }
  return true;
};
// Möller–Trumbore, por las dos caras. Devuelve t (> 0) o −1; `frente` = el rayo entra por la cara de fuera.
let _frente = false;
function cortaTri(A, t, o, d) {
  const { P, idx } = A, a = 3 * idx[3 * t], b = 3 * idx[3 * t + 1], c = 3 * idx[3 * t + 2];
  const e1x = P[b] - P[a], e1y = P[b + 1] - P[a + 1], e1z = P[b + 2] - P[a + 2], e2x = P[c] - P[a], e2y = P[c + 1] - P[a + 1], e2z = P[c + 2] - P[a + 2];
  const px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x, det = e1x * px + e1y * py + e1z * pz;
  if (det > -1e-12 && det < 1e-12) return -1;
  const f = 1 / det, sx = o[0] - P[a], sy = o[1] - P[a + 1], sz = o[2] - P[a + 2], u = f * (sx * px + sy * py + sz * pz); if (u < 0 || u > 1) return -1;
  const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = f * (d[0] * qx + d[1] * qy + d[2] * qz); if (v < 0 || u + v > 1) return -1;
  const tt = f * (e2x * qx + e2y * qy + e2z * qz); if (tt <= 1e-7) return -1;
  _frente = det > 0; return tt;
}
function primerCorte(A, o, d, tmax = Infinity) {
  if (!A.nt) return null; const inv = [1 / d[0], 1 / d[1], 1 / d[2]], pila = [0]; let mejor = null;
  while (pila.length) {
    const n = A.nodos[pila.pop()]; if (!cortaCaja(n, o, inv, mejor ? mejor.t : tmax)) continue;
    if (n[6] < 0) { for (let i = n[8]; i < n[8] + n[9]; i++) { const t = A.orden[i], tt = cortaTri(A, t, o, d); if (tt > 0 && tt < (mejor ? mejor.t : tmax)) mejor = { t: tt, tri: t, frente: _frente }; } }
    else pila.push(n[6], n[7]);
  }
  return mejor;
}
function cuentaCortes(A, o, d) {
  if (!A.nt) return 0; const inv = [1 / d[0], 1 / d[1], 1 / d[2]], pila = [0]; let k = 0;
  while (pila.length) {
    const n = A.nodos[pila.pop()]; if (!cortaCaja(n, o, inv, Infinity)) continue;
    if (n[6] < 0) { for (let i = n[8]; i < n[8] + n[9]; i++) if (cortaTri(A, A.orden[i], o, d) > 0) k++; } else pila.push(n[6], n[7]);
  }
  return k;
}
// Dentro de una pieza cerrada: paridad de cortes. Un rayo en una dirección sin simetrías y, si dice «dentro», dos
// más para confirmarlo (mayoría), porque un rayo rasante a una arista puede contar de más.
const DIRS = [unit([0.5377, 0.2811, 0.7949]), unit([-0.6713, 0.6209, 0.4048]), unit([0.2141, -0.8329, -0.5104])];
const dentro = (A, p) => { if (!(cuentaCortes(A, p, DIRS[0]) & 1)) return false; return ((cuentaCortes(A, p, DIRS[1]) & 1) + (cuentaCortes(A, p, DIRS[2]) & 1)) >= 1; };
// Distancia al punto más cercano de un triángulo (Ericson)
function distTri(A, t, p) {
  const { P, idx } = A, a = [P[3 * idx[3 * t]], P[3 * idx[3 * t] + 1], P[3 * idx[3 * t] + 2]], b = [P[3 * idx[3 * t + 1]], P[3 * idx[3 * t + 1] + 1], P[3 * idx[3 * t + 1] + 2]], c = [P[3 * idx[3 * t + 2]], P[3 * idx[3 * t + 2] + 1], P[3 * idx[3 * t + 2] + 2]];
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap);
  let q;
  if (d1 <= 0 && d2 <= 0) q = a;
  else {
    const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp);
    if (d3 >= 0 && d4 <= d3) q = b;
    else {
      const vc = d1 * d4 - d3 * d2;
      if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); q = [a[0] + v * ab[0], a[1] + v * ab[1], a[2] + v * ab[2]]; }
      else {
        const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp);
        if (d6 >= 0 && d5 <= d6) q = c;
        else {
          const vb = d5 * d2 - d1 * d6;
          if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); q = [a[0] + w * ac[0], a[1] + w * ac[1], a[2] + w * ac[2]]; }
          else {
            const va = d3 * d6 - d5 * d4;
            if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); q = [b[0] + w * (c[0] - b[0]), b[1] + w * (c[1] - b[1]), b[2] + w * (c[2] - b[2])]; }
            else { const den = 1 / (va + vb + vc), v = vb * den, w = vc * den; q = [a[0] + ab[0] * v + ac[0] * w, a[1] + ab[1] * v + ac[1] * w, a[2] + ab[2] * v + ac[2] * w]; }
          }
        }
      }
    }
  }
  return norma(sub(p, q));
}
function distancia(A, p, tope = Infinity) {
  if (!A.nt) return Infinity; let mejor = tope; const pila = [0];
  while (pila.length) {
    const n = A.nodos[pila.pop()]; let d2 = 0;
    for (let k = 0; k < 3; k++) { const x = p[k] < n[k] ? n[k] - p[k] : p[k] > n[3 + k] ? p[k] - n[3 + k] : 0; d2 += x * x; }
    if (d2 >= mejor * mejor) continue;
    if (n[6] < 0) { for (let i = n[8]; i < n[8] + n[9]; i++) { const d = distTri(A, A.orden[i], p); if (d < mejor) mejor = d; } } else pila.push(n[6], n[7]);
  }
  return mejor;
}
// Aristas de borde (de un solo triángulo), soldando por posición: 0 = volumen cerrado. Devuelve los lazos del borde.
function bordes(P, idx) {
  // Suelda con 0,05 mm de tolerancia (la compresión mueve cada copia de un vértice unas milésimas de mm): rejilla
  // de 0,05 mm mirando las 27 celdas vecinas, para que dos copias a los dos lados de un borde de celda se junten.
  const TOL = 0.05, celda = (i, k) => Math.floor(P[3 * i + k] / TOL), rejilla = new Map(), rep = [], de = new Int32Array(P.length / 3);
  for (let i = 0; i < P.length / 3; i++) {
    const cx = celda(i, 0), cy = celda(i, 1), cz = celda(i, 2); let hallado = -1;
    for (let dx = -1; dx <= 1 && hallado < 0; dx++) for (let dy = -1; dy <= 1 && hallado < 0; dy++) for (let dz = -1; dz <= 1 && hallado < 0; dz++) {
      for (const j of rejilla.get(`${cx + dx},${cy + dy},${cz + dz}`) || []) { const r = rep[j]; if (Math.abs(P[3 * r] - P[3 * i]) <= TOL && Math.abs(P[3 * r + 1] - P[3 * i + 1]) <= TOL && Math.abs(P[3 * r + 2] - P[3 * i + 2]) <= TOL) { hallado = j; break; } }
    }
    if (hallado < 0) { hallado = rep.length; rep.push(i); const k = `${cx},${cy},${cz}`; (rejilla.get(k) || rejilla.set(k, []).get(k)).push(hallado); }
    de[i] = hallado;
  }
  const ar = new Map();
  for (let t = 0; t < idx.length; t += 3) for (let k = 0; k < 3; k++) {
    const a = de[idx[t + k]], b = de[idx[t + (k + 1) % 3]]; if (a === b) continue;
    const c = a < b ? a + '_' + b : b + '_' + a; ar.set(c, (ar.get(c) || 0) + 1);
  }
  const sueltas = [...ar].filter(([, n]) => n === 1).map(([c]) => c.split('_').map(Number));
  const vec = new Map(); for (const [a, b] of sueltas) { (vec.get(a) || vec.set(a, []).get(a)).push(b); (vec.get(b) || vec.set(b, []).get(b)).push(a); }
  const visto = new Set(), lazos = [];
  for (const [a] of sueltas) { if (visto.has(a)) continue; const lazo = []; let x = a; while (x != null && !visto.has(x)) { visto.add(x); lazo.push(rep[x]); x = (vec.get(x) || []).find(y => !visto.has(y)); } lazos.push(lazo); }
  return { n: sueltas.length, lazos };
}
// Cuaternión de la parte de giro de una matriz 4×4 (en columnas, como three) y giro de un vector
function cuatDe(m) {
  const sx = Math.hypot(m[0], m[1], m[2]), sy = Math.hypot(m[4], m[5], m[6]), sz = Math.hypot(m[8], m[9], m[10]);
  const m00 = m[0] / sx, m10 = m[1] / sx, m20 = m[2] / sx, m01 = m[4] / sy, m11 = m[5] / sy, m21 = m[6] / sy, m02 = m[8] / sz, m12 = m[9] / sz, m22 = m[10] / sz, tr = m00 + m11 + m22;
  let x, y, z, w;
  if (tr > 0) { const s = 0.5 / Math.sqrt(tr + 1); w = 0.25 / s; x = (m21 - m12) * s; y = (m02 - m20) * s; z = (m10 - m01) * s; }
  else if (m00 > m11 && m00 > m22) { const s = 2 * Math.sqrt(1 + m00 - m11 - m22); w = (m21 - m12) / s; x = 0.25 * s; y = (m01 + m10) / s; z = (m02 + m20) / s; }
  else if (m11 > m22) { const s = 2 * Math.sqrt(1 + m11 - m00 - m22); w = (m02 - m20) / s; x = (m01 + m10) / s; y = 0.25 * s; z = (m12 + m21) / s; }
  else { const s = 2 * Math.sqrt(1 + m22 - m00 - m11); w = (m10 - m01) / s; x = (m02 + m20) / s; y = (m12 + m21) / s; z = 0.25 * s; }
  return [x, y, z, w];
}
const ejeAngulo = q => { const w = Math.max(-1, Math.min(1, q[3])), a = 2 * Math.acos(w), s = Math.sqrt(1 - w * w); return s < 1e-9 ? { eje: [1, 0, 0], ang: 0 } : { eje: [q[0] / s, q[1] / s, q[2] / s], ang: a }; };
const girar = (v, eje, ang) => { const c = Math.cos(ang), s = Math.sin(ang), k = dot(eje, v) * (1 - c), x = cruz(eje, v); return [v[0] * c + x[0] * s + eje[0] * k, v[1] * c + x[1] * s + eje[1] * k, v[2] * c + x[2] * s + eje[2] * k]; };
const mult = (a, b) => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[4 * c + r] += a[4 * k + r] * b[4 * c + k]; return o; };
function inversa(m) {   // afín (giro + traslación, quizá con escala uniforme)
  const s2 = m[0] * m[0] + m[1] * m[1] + m[2] * m[2], o = new Array(16).fill(0);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[4 * c + r] = m[4 * r + c] / s2;
  for (let r = 0; r < 3; r++) o[12 + r] = -(o[r] * m[12] + o[4 + r] * m[13] + o[8 + r] * m[14]);
  o[15] = 1; return o;
}

// ───────────────────────── En la página (visor real) ─────────────────────────
const enPagina = {
  instalar: async () => {
    // La misma instancia de three.js que el visor, pedida a su módulo (entrena-3d.js la exporta): así no depende de
    // dónde esté lib/vendor/three respecto a la página (docs/entrena-3d.md, «Visor preparado para kinatomia»).
    const T = (await import(new URL('entrena-3d.js', location.href).href)).THREE; window.__T = T;
    T.Object3D.prototype.onBeforeRender = function (renderer, scene, camera) { if (this.isScene) window.__m = { renderer, scene, camera }; };
    // Los uniformes del pliegue, tal como los tiene el visor ahora
    window.__pliegue = () => {
      const { renderer, scene } = window.__m; let U = null;
      scene.traverse(o => { if (U || !o.isMesh) return; const u = renderer.properties.get(o.material).uniforms; if (u?.uPliegue) U = u; });
      if (!U) throw new Error('no encuentro los uniformes del pliegue: ¿cambió conPliegue() en entrena-3d.js?');
      return { act: U.uPliegueActivo.value, pl: U.uPliegue.value, at: U.uPliegueAtras.value, an: U.uPliegueAncho.value };
    };
    // Un vértice como lo pinta el visor: piel lineal y formas (getVertexPosition) y, encima, el pliegue, con la misma
    // cuenta que el sombreador de conPliegue() (entrena-3d.js). Deja en `sin` la posición sin el pliegue.
    const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    window.__posar = (o, i, v, P, sin) => {
      o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld); if (sin) sin.copy(v);
      const g = o.geometry, aT = g.attributes.aTibia?.array; if (!(P.act > 0) || !aT) return v;
      const aR = g.attributes.aRotula.array, aTr = g.attributes.aTramo?.array, uTr = o.material.userData?.uTramo?.value || 0, { pl, at, an } = P;
      const f = aT[i] + ((aTr ? aTr[i] : 0) - aT[i]) * uTr, lado = 1 - 2 * f;
      const k = P.act * Math.abs(lado) * (1 - aR[i]) * ss(-0.03, 0, v.x * at.x + v.y * at.y + v.z * at.z - at.w);
      if (k > 0) { const s = Math.sign(lado), d = (v.x * pl.x + v.y * pl.y + v.z * pl.z - pl.w) * s, x = d / an, e = x >= 1 ? d : an * Math.exp(x - 1); v.x += pl.x * s * (e - d) * k; v.y += pl.y * s * (e - d) * k; v.z += pl.z * s * (e - d) * k; }
      return v;
    };
  },
  // La geometría que el visor tiene posada ahora mismo: todas las piezas (se vean o no), en mm.
  capturar: ({ fijos, solo }) => {
    const T = window.__T, { renderer, scene, camera } = window.__m;
    scene.updateMatrixWorld(true);
    const b64 = arr => { const u = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
    const copias = new Set(); scene.traverse(o => { if (o.userData?.dentro) copias.add(o.userData.dentro); });
    const PL = window.__pliegue(), { act, pl, at, an } = PL;
    const mallas = [], v = new T.Vector3(), vs = new T.Vector3();
    scene.traverse(o => {
      if (!o.isMesh || copias.has(o) || !o.name || o.name.startsWith('tubo:')) return;
      const nombre = o.name.startsWith('forma:') ? o.name.slice(6) : o.name;
      if (solo && !solo.includes(nombre)) return;
      if (!o.name.startsWith('forma:') && !o.geometry.attributes.position) return;
      let visible = o.material.visible !== false; for (let x = o; x; x = x.parent) if (!x.visible) visible = false;
      const g = o.geometry, p = g.attributes.position, n = p.count, con = new Float32Array(n * 3), sin = new Float32Array(n * 3);
      if (o.isSkinnedMesh) o.skeleton.update();
      const aTr = g.attributes.aTramo?.array, uTr = o.material.userData?.uTramo?.value || 0;
      for (let i = 0; i < n; i++) {
        window.__posar(o, i, v, PL, vs);
        sin[3 * i] = vs.x * 1000; sin[3 * i + 1] = vs.y * 1000; sin[3 * i + 2] = vs.z * 1000;
        con[3 * i] = v.x * 1000; con[3 * i + 1] = v.y * 1000; con[3 * i + 2] = v.z * 1000;
      }
      const m = { nombre, forma: o.name.startsWith('forma:'), visible, n, con: b64(con), sin: b64(sin), uTramo: uTr, influencias: o.morphTargetInfluences ? [...o.morphTargetInfluences] : null };
      if (fijos) {   // lo que no cambia con la pose: triángulos, pesos y materiales
        const ix = g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: n }, (_, i) => i);
        m.idx = b64(ix); m.opacidad = o.material.opacity; m.transparente = !!o.material.transparent; m.rigida = !o.isSkinnedMesh;
        m.formas = Object.entries(o.morphTargetDictionary || {}).sort((a, b) => a[1] - b[1]).map(e => e[0]);
        const wT = new Float32Array(n), wR = new Float32Array(n);
        if (o.isSkinnedMesh) {
          const si = g.attributes.skinIndex, sw = g.attributes.skinWeight, fT = o.skeleton.bones.map(b => b.name === 'seg_tibia' ? 1 : /^seg_medio_\d+$/.test(b.name) ? +b.name.slice(10) / 100 : 0), fR = o.skeleton.bones.map(b => b.name === 'seg_rotula' ? 1 : 0);
          for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k), j = si.getComponent(i, k); wT[i] += w * fT[j]; wR[i] += w * fR[j]; }
        } else { let x = o.parent, s = null; for (; x; x = x.parent) if (/^seg_/.test(x.name)) { s = x.name; break; } m.cuelga = s; if (s === 'seg_tibia') wT.fill(1); if (s === 'seg_rotula') wR.fill(1); }
        m.wT = b64(wT); m.wR = b64(wR); if (aTr) m.aTramo = b64(aTr);
      }
      mallas.push(m);
    });
    const hueso = n => scene.getObjectByName(n)?.matrixWorld.toArray() || null;
    const c = renderer.domElement;
    return { mallas, pliegue: { act, pl: pl.toArray(), at: at.toArray(), an }, huesos: { tibia: hueso('seg_tibia'), rotula: hueso('seg_rotula') },
      camara: { proy: camera.projectionMatrix.toArray(), vista: camera.matrixWorldInverse.toArray(), w: c.width, h: c.height } };
  },
  // El lienzo del visor tal como lo pinta (sin los botones de encima), opcionalmente desde otra dirección.
  foto: ({ dir, objetivo, distancia, mascara }) => {
    const T = window.__T, { renderer, scene, camera } = window.__m;
    if (dir) { camera.position.set(objetivo[0] + dir[0] * distancia, objetivo[1] + dir[1] * distancia, objetivo[2] + dir[2] * distancia); camera.up.set(0, 1, 0); camera.lookAt(new T.Vector3(...objetivo)); camera.updateMatrixWorld(true); }
    renderer.render(scene, camera);
    const c = renderer.domElement, png = c.toDataURL('image/png'), out = { png, camara: { proy: camera.projectionMatrix.toArray(), vista: camera.matrixWorldInverse.toArray(), w: c.width, h: c.height } };
    if (mascara) {
      const k = document.createElement('canvas'); k.width = c.width; k.height = c.height; const x = k.getContext('2d'); x.drawImage(c, 0, 0);
      const d = x.getImageData(0, 0, c.width, c.height).data, bits = new Uint8Array(c.width * c.height); for (let i = 0; i < bits.length; i++) bits[i] = d[4 * i + 3] > 8 ? 1 : 0;
      let s = ''; for (let i = 0; i < bits.length; i += 0x8000) s += String.fromCharCode.apply(null, bits.subarray(i, i + 0x8000)); out.mascara = btoa(s);
    }
    return out;
  },
  // Con la piel puesta, píxel a píxel y con el propio visor: qué se ve que no es la cara de fuera de la piel. Cuatro
  // pasadas: A, la escena; B, sin la piel (donde A = B, la piel no tapaba ese píxel); C, sin la cara de dentro de la
  // piel (donde A ≠ C, se ve la piel del revés); E, sin unas tapas provisionales en los dos extremos abiertos de la
  // piel (donde A ≠ E se mira por un extremo del recorte: no cuenta).
  fotoPiel: ({ dir, objetivo, distancia }) => {
    const T = window.__T, { renderer, scene, camera } = window.__m, piel = scene.getObjectByName('piel'), dentro = piel.userData.dentro;
    camera.position.set(objetivo[0] + dir[0] * distancia, objetivo[1] + dir[1] * distancia, objetivo[2] + dir[2] * distancia); camera.up.set(0, 1, 0); camera.lookAt(new T.Vector3(...objetivo)); camera.updateMatrixWorld(true);
    if (!window.__lazos) {   // los dos lazos del borde de la piel (aristas de un solo triángulo)
      const ix = piel.geometry.index.array, ar = new Map(); for (let t = 0; t < ix.length; t += 3) for (let k = 0; k < 3; k++) { const a = ix[t + k], b = ix[t + (k + 1) % 3], c = a < b ? a + '_' + b : b + '_' + a; ar.set(c, (ar.get(c) || 0) + 1); }
      const vec = new Map(); for (const [c, n] of ar) if (n === 1) { const [a, b] = c.split('_').map(Number); (vec.get(a) || vec.set(a, []).get(a)).push(b); (vec.get(b) || vec.set(b, []).get(b)).push(a); }
      const visto = new Set(); window.__lazos = [];
      for (const a of vec.keys()) { if (visto.has(a)) continue; const lazo = []; let x = a; while (x != null && !visto.has(x)) { visto.add(x); lazo.push(x); x = vec.get(x).find(y => !visto.has(y)); } window.__lazos.push(lazo); }
    }
    scene.updateMatrixWorld(true); piel.skeleton.update();
    const PL = window.__pliegue(), v = new T.Vector3(), pos = [], idx = [];
    // Cada tapa es una tapadera: una banda de 4 mm hacia fuera desde el borde de la piel y un abanico encima. Las
    // secciones de corte de los músculos y los huesos están en el mismo plano que el borde de la piel; con un abanico
    // plano se pintaban a través de él.
    const centroPiel = new T.Box3().setFromObject(piel).getCenter(new T.Vector3());
    for (const lazo of window.__lazos) {
      const o = pos.length / 3, c = new T.Vector3(), pts = lazo.map(i => window.__posar(piel, i, v, PL).clone()), n = pts.length; for (const q of pts) c.addScaledVector(q, 1 / n);
      const nrm = new T.Vector3(); for (let j = 0; j < n; j++) nrm.add(new T.Vector3().crossVectors(pts[j].clone().sub(c), pts[(j + 1) % n].clone().sub(c))); nrm.normalize(); if (nrm.dot(c.clone().sub(centroPiel)) < 0) nrm.negate();
      const fuera = nrm.multiplyScalar(0.004), c2 = c.clone().add(fuera);
      pos.push(c2.x, c2.y, c2.z); for (const q of pts) pos.push(q.x, q.y, q.z); for (const q of pts) pos.push(q.x + fuera.x, q.y + fuera.y, q.z + fuera.z);
      for (let j = 0; j < n; j++) { const k = (j + 1) % n; idx.push(o + 1 + j, o + 1 + k, o + 1 + n + j, o + 1 + k, o + 1 + n + k, o + 1 + n + j, o, o + 1 + n + j, o + 1 + n + k); }
    }
    const gt = new T.BufferGeometry(); gt.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); gt.setIndex(idx);
    const tapas = new T.Mesh(gt, new T.MeshBasicMaterial({ color: 0x00ff00, side: T.DoubleSide })); scene.add(tapas);
    const c = renderer.domElement, w = c.width, h = c.height, k = document.createElement('canvas'); k.width = w; k.height = h; const x = k.getContext('2d', { willReadFrequently: true });
    const leer = () => { renderer.render(scene, camera); x.clearRect(0, 0, w, h); x.drawImage(c, 0, 0); return x.getImageData(0, 0, w, h).data; };
    const A = leer(); piel.visible = false; const B = leer(); piel.visible = true;
    dentro.visible = false; const C = leer(); dentro.visible = true;
    tapas.visible = false; const E = leer(); scene.remove(tapas); gt.dispose(); tapas.material.dispose();
    const dist = (P, Q, i) => Math.abs(P[i] - Q[i]) + Math.abs(P[i + 1] - Q[i + 1]) + Math.abs(P[i + 2] - Q[i + 2]) + Math.abs(P[i + 3] - Q[i + 3]);
    const marca = x.createImageData(w, h); marca.data.set(E);
    let sinPiel = 0, reves = 0, total = 0; const caja = [w, h, 0, 0];
    for (let p = 0; p < w * h; p++) {
      const i = 4 * p; if (E[i + 3] < 250) continue;        // fondo o borde suavizado
      if (dist(A, E, i) > 6) continue;                       // se mira por un extremo abierto
      total++;
      const destapado = dist(A, B, i) <= 2, delReves = !destapado && dist(A, C, i) > 6;
      if (destapado || delReves) { if (destapado) sinPiel++; else reves++; marca.data[i] = destapado ? 255 : 0; marca.data[i + 1] = destapado ? 0 : 255; marca.data[i + 2] = 255; const px = p % w, py = (p / w) | 0; if (px < caja[0]) caja[0] = px; if (py < caja[1]) caja[1] = py; if (px > caja[2]) caja[2] = px; if (py > caja[3]) caja[3] = py; }
    }
    renderer.render(scene, camera);
    let png = null; if (sinPiel + reves > 0) { x.putImageData(marca, 0, 0); png = k.toDataURL('image/png'); }
    return { sinPiel, reves, total, caja: sinPiel + reves ? caja : null, mmPorPx: 2 * distancia * Math.tan(camera.fov * Math.PI / 360) / h * 1000, png };
  },
};
const deB64 = (s, Tipo) => { const b = Buffer.from(s, 'base64'); return new Tipo(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };

// ───────────────────────── Captura ─────────────────────────
async function capturarTodo() {
  const require = createRequire(import.meta.url);
  let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = await import('playwright')); }
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
  const srv = http.createServer((q, r) => { const p = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!p.startsWith(RAIZ)) { r.writeHead(403); return r.end(); } fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d); } }); });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
  const nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await nav.newPage({ viewport: { width: 1000, height: 1500 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => console.error('error en la página:', e.message));
  if (TOPE || tiene('sin-tope')) await page.route('**/*-pliegue.json', r => r.fulfill({ status: 404, body: '' }));   // el tope se calcula con el pliegue entero
  await page.goto(`http://127.0.0.1:${srv.address().port}/index.html`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.visor-3d[data-listo="1"]', { timeout: 120000 });
  await page.evaluate(enPagina.instalar);
  const estado = () => page.evaluate(() => document.querySelector('.visor-3d').estado());
  const preparar = o => page.evaluate(o => document.querySelector('.visor-3d').preparar(o), o);
  const poner = async a => { await page.$eval('#v3MovRango', (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }, a); await page.waitForTimeout(250); };
  await page.click('.v3-herr [data-v3="movimiento"]');
  await page.waitForSelector('#v3MovRango');
  const e0 = await estado(); if (e0.movimiento?.id !== 'flexion') throw new Error('no ha entrado en la flexión');
  const dirGeo = path.join(SALIDA, 'geo'), dirFotos = path.join(SALIDA, 'capturas'); fs.mkdirSync(dirGeo, { recursive: true }); fs.mkdirSync(dirFotos, { recursive: true });
  const guardarPng = (nombre, dataUrl) => fs.writeFileSync(path.join(dirFotos, nombre), Buffer.from(dataUrl.split(',')[1], 'base64'));
  const fotos = !tiene('sin-fotos') && !TOPE, comprobacion = [], pixeles = {};
  let enc = null;
  for (const a of ANGULOS) {
    await poner(a);
    await preparar({ capa: 3, vista: 'medial' });
    if (!enc) { const e = await estado(); enc = { objetivo: e.objetivo, distancia: e.distancia * 1.25 }; }
    const cap = await page.evaluate(enPagina.capturar, { fijos: a === ANGULOS[0] });
    cap.angulo = a; cap.formasVisor = await page.evaluate(() => document.querySelector('.visor-3d').formas());
    fs.writeFileSync(path.join(dirGeo, `todo-${a}.json`), JSON.stringify(cap));
    if (TOPE) { console.log(`capturado ${a}°`); continue; }
    // Comprobación: la silueta de lo que pinta el visor (sin piel, capa 3, y con piel, capa 1), para compararla
    // con la de la geometría leída
    for (const [capa, etiqueta] of [[3, 'sin-piel'], [2, 'con-grasa'], [1, 'con-piel']]) {
      await preparar({ capa, vista: 'medial' });
      const visibles = await page.evaluate(() => { const { scene } = window.__m, copias = new Set(), out = []; scene.traverse(o => { if (o.userData?.dentro) copias.add(o.userData.dentro); }); scene.traverse(o => { if (!o.isMesh || copias.has(o) || !o.name || o.name.startsWith('tubo:')) return; let v = o.material.visible !== false; for (let x = o; x; x = x.parent) if (!x.visible) v = false; if (v) out.push(o.name.startsWith('forma:') ? o.name.slice(6) : o.name); }); return out; });
      for (const vista of Object.keys(TODAS_VISTAS)) {
        const f = await page.evaluate(enPagina.foto, { dir: TODAS_VISTAS[vista], ...enc, mascara: capa !== 2 && ['medial', 'posterolateral', 'posterior'].includes(vista) });
        if (fotos) guardarPng(`${a}-${vista}-${etiqueta}.png`, f.png);
        if (f.mascara) comprobacion.push({ angulo: a, vista, capa: etiqueta, visibles, camara: f.camara, mascara: f.mascara });
        if (capa === 1) { const px = await page.evaluate(enPagina.fotoPiel, { dir: TODAS_VISTAS[vista], ...enc }); if (px.png && fotos) guardarPng(`${a}-${vista}-con-piel-marcado.png`, px.png); delete px.png; pixeles[`${a}|${vista}`] = px; }
      }
    }
    console.log(`capturado ${a}°`);
  }
  if (TOPE) { await nav.close(); srv.close(); return; }
  // Desde la capa 7 (cápsula, ligamentos y hueso): para la cápsula en los cóndilos y el colateral medial
  if (fotos) for (const a of ANGULOS.filter(x => x >= 30)) {
    await poner(a); await preparar({ capa: 7, vista: 'medial' });
    for (const vista of ['posterior', 'medial', 'posteromedial', 'posterolateral', 'anterior']) guardarPng(`${a}-${vista}-capa7.png`, (await page.evaluate(enPagina.foto, { dir: TODAS_VISTAS[vista], ...enc })).png);
  }
  // Continuidad: las formas de los cuatro ligamentos del movimiento, grado a grado
  if (!tiene('sin-continuidad')) {
    await preparar({ capa: 3, vista: 'medial' }); const serie = {};
    for (let a = 0; a <= 140; a++) { await page.$eval('#v3MovRango', (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }, a); await page.waitForTimeout(40); const c = await page.evaluate(enPagina.capturar, { fijos: false, solo: LIGAMENTOS_FORMA }); serie[a] = Object.fromEntries(c.mallas.filter(m => m.forma).map(m => [m.nombre, m.con])); }
    fs.writeFileSync(path.join(dirGeo, 'continuidad.json'), JSON.stringify(serie)); console.log('capturada la continuidad de los ligamentos');
  }
  fs.writeFileSync(path.join(dirGeo, 'comprobacion.json'), JSON.stringify(comprobacion));
  fs.writeFileSync(path.join(dirGeo, 'pixeles-piel.json'), JSON.stringify(pixeles));
  // Cada músculo con solo el juego «aislado», aislado desde su ficha (así el visor le pone sus formas aislado_*)
  for (const id of AISLADOS) {
    await poner(0); await preparar({ capa: 3, vista: 'medial' });
    await page.click('.v3-herr [data-v3-menu="lista"]');
    await page.evaluate(id => document.querySelector(`[data-v3-pieza="${id}"]`).click(), id); await page.waitForTimeout(200);
    await page.evaluate(() => document.querySelector('[data-v3="aislar"]').click()); await page.waitForTimeout(200);
    const e = await estado(); if (e.aislada !== id) throw new Error('no se ha aislado ' + id);
    for (const a of ANGULOS) {
      await poner(a);
      const cap = await page.evaluate(enPagina.capturar, { fijos: false, solo: [id] }); cap.angulo = a;
      fs.writeFileSync(path.join(dirGeo, `aislado-${id}-${a}.json`), JSON.stringify(cap));
      if (fotos && a >= 60) for (const vista of ['medial', 'lateral', 'posterior']) guardarPng(`${a}-${vista}-aislado-${id}.png`, (await page.evaluate(enPagina.foto, { dir: VISTAS[vista], ...enc })).png);
    }
    await page.evaluate(() => document.querySelector('[data-v3="todo"]')?.click()); await page.waitForTimeout(200);
    if ((await estado()).aislada) throw new Error('no ha vuelto de aislar ' + id);
    console.log(`capturado aislado ${id}`);
  }
  await nav.close(); srv.close();
}

// ───────────────────────── Medición ─────────────────────────
function leerGeo() {
  const dirGeo = path.join(SALIDA, 'geo'), leer = f => JSON.parse(fs.readFileSync(path.join(dirGeo, f), 'utf8'));
  const base = leer(`todo-${ANGULOS[0]}.json`), piezas = {};
  for (const m of base.mallas) {
    if (m.forma || !piezas[m.nombre]) piezas[m.nombre] = { id: m.nombre, idx: deB64(m.idx, Uint32Array), wT: deB64(m.wT, Float32Array), wR: deB64(m.wR, Float32Array), aTramo: m.aTramo ? deB64(m.aTramo, Float32Array) : null, rigida: m.rigida, forma: m.forma, formas: m.formas, opacidad: m.opacidad, con: {}, sin: {}, uTramo: {}, aislado: {} };
  }
  const poses = {};
  for (const a of ANGULOS) {
    const c = leer(`todo-${a}.json`); poses[a] = { pliegue: c.pliegue, huesos: c.huesos, formasVisor: c.formasVisor };
    // De los cuatro ligamentos del movimiento vale su forma (lo que se pinta), no su malla oculta
    const conForma = new Set(c.mallas.filter(m => m.forma).map(m => m.nombre));
    for (const m of c.mallas) { if (conForma.has(m.nombre) && !m.forma) continue; const p = piezas[m.nombre]; if (!p) continue; p.con[a] = deB64(m.con, Float32Array); p.sin[a] = deB64(m.sin, Float32Array); p.uTramo[a] = m.uTramo; }
  }
  for (const id of AISLADOS) for (const a of ANGULOS) { const f = path.join(dirGeo, `aislado-${id}-${a}.json`); if (!fs.existsSync(f)) continue; const m = JSON.parse(fs.readFileSync(f, 'utf8')).mallas[0]; piezas[id].aislado[a] = { con: deB64(m.con, Float32Array), sin: deB64(m.sin, Float32Array), influencias: m.influencias, uTramo: m.uTramo }; }
  return { piezas, poses, comprobacion: fs.existsSync(path.join(dirGeo, 'comprobacion.json')) ? leer('comprobacion.json') : [], pixeles: fs.existsSync(path.join(dirGeo, 'pixeles-piel.json')) ? leer('pixeles-piel.json') : {}, continuidad: fs.existsSync(path.join(dirGeo, 'continuidad.json')) ? leer('continuidad.json') : null };
}

// Silueta de la geometría leída con la cámara del visor, contra la silueta del lienzo
function comprobar(G) {
  const filas = [];
  for (const c of G.comprobacion) {
    const { w, h } = c.camara, pv = mult(c.camara.proy, c.camara.vista), lienzo = Uint8Array.from(Buffer.from(c.mascara, 'base64'));
    const pintar = conPliegue => {
      const mio = new Uint8Array(w * h);
      for (const id of c.visibles) {
        const p = G.piezas[id]; if (!p) continue; const P = (conPliegue ? p.con : p.sin)[c.angulo], n = P.length / 3, X = new Float32Array(n), Y = new Float32Array(n), ok = new Uint8Array(n);
        for (let i = 0; i < n; i++) { const x = P[3 * i] / 1000, y = P[3 * i + 1] / 1000, z = P[3 * i + 2] / 1000, cw = pv[3] * x + pv[7] * y + pv[11] * z + pv[15]; if (cw <= 0) continue; ok[i] = 1; X[i] = ((pv[0] * x + pv[4] * y + pv[8] * z + pv[12]) / cw + 1) / 2 * w; Y[i] = (1 - (pv[1] * x + pv[5] * y + pv[9] * z + pv[13]) / cw) / 2 * h; }
        for (let t = 0; t < p.idx.length; t += 3) {
          const a = p.idx[t], b = p.idx[t + 1], d = p.idx[t + 2]; if (!ok[a] || !ok[b] || !ok[d]) continue;
          const x0 = Math.max(0, Math.floor(Math.min(X[a], X[b], X[d]))), x1 = Math.min(w - 1, Math.ceil(Math.max(X[a], X[b], X[d]))), y0 = Math.max(0, Math.floor(Math.min(Y[a], Y[b], Y[d]))), y1 = Math.min(h - 1, Math.ceil(Math.max(Y[a], Y[b], Y[d])));
          const ar = (X[b] - X[a]) * (Y[d] - Y[a]) - (X[d] - X[a]) * (Y[b] - Y[a]); if (!ar) continue;
          for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
            const px = x + 0.5, py = y + 0.5, e0 = ((X[b] - X[a]) * (py - Y[a]) - (px - X[a]) * (Y[b] - Y[a])) / ar, e1 = ((X[d] - X[b]) * (py - Y[b]) - (px - X[b]) * (Y[d] - Y[b])) / ar, e2 = 1 - e0 - e1;
            if (e0 >= 0 && e1 >= 0 && e2 >= 0) mio[y * w + x] = 1;
          }
        }
      }
      let inter = 0, union = 0, soloLienzo = 0, soloMio = 0; for (let i = 0; i < mio.length; i++) { if (mio[i] && lienzo[i]) inter++; if (mio[i] || lienzo[i]) union++; if (lienzo[i] && !mio[i]) soloLienzo++; if (mio[i] && !lienzo[i]) soloMio++; }
      return { iou: inter / union, soloLienzo, soloMio, area: union };
    };
    const con = pintar(true), sin = pintar(false);
    filas.push({ angulo: c.angulo, vista: c.vista, capa: c.capa, iou: +con.iou.toFixed(4), difPx: con.soloLienzo + con.soloMio, areaPx: con.area, iouSinPliegue: +sin.iou.toFixed(4), difPxSinPliegue: sin.soloLienzo + sin.soloMio });
  }
  return filas;
}

function medir(G) {
  const { piezas, poses } = G, A0 = ANGULOS[0], ids = Object.keys(piezas).filter(id => PIEZA[id]);
  const ea = PUNTOS.epicondilo_femoral_lateral.map(x => x * 1000), eb = PUNTOS.epicondilo_femoral_medial.map(x => x * 1000), pivote = ea.map((x, k) => (x + eb[k]) / 2);
  const res = { angulos: ANGULOS, paso: PASO, piezas: ids.length, pixelesPiel: G.pixeles };
  // Volúmenes cerrados (en reposo) y lazos del borde de la piel (sus dos extremos abiertos)
  const cerrada = {}, nBordes = {}; for (const id of ids) { nBordes[id] = bordes(piezas[id].con[A0], piezas[id].idx).n; cerrada[id] = nBordes[id] === 0; }
  for (const [g, miembros] of Object.entries(GRUPO_CERRADO)) {   // las cabezas del cuádriceps y su tendón cierran juntos
    const n = miembros.reduce((s, id) => s + piezas[id].con[A0].length / 3, 0), P = new Float32Array(n * 3), ix = []; let o = 0;
    for (const id of miembros) { P.set(piezas[id].con[A0], o * 3); for (const i of piezas[id].idx) ix.push(i + o); o += piezas[id].con[A0].length / 3; }
    res['grupo_' + g + '_bordes'] = bordes(P, Uint32Array.from(ix)).n;
  }
  res.abiertas = ids.filter(id => !cerrada[id]).map(id => `${id} (${nBordes[id]} aristas de borde)`);
  const areaVertices = (p, P) => { const av = new Float32Array(P.length / 3); for (let t = 0; t < p.idx.length; t += 3) { const v = x => [P[3 * p.idx[t + x]], P[3 * p.idx[t + x] + 1], P[3 * p.idx[t + x] + 2]], s = norma(cruz(sub(v(1), v(0)), sub(v(2), v(0)))) / 6; av[p.idx[t]] += s; av[p.idx[t + 1]] += s; av[p.idx[t + 2]] += s; } return av; };
  const zona = (id, tri) => {   // dónde está, por su sitio en reposo: altura respecto al eje y cara
    const p = piezas[id], P = p.con[A0], c = [0, 1, 2].map(k => (P[3 * p.idx[3 * tri] + k] + P[3 * p.idx[3 * tri + 1] + k] + P[3 * p.idx[3 * tri + 2] + k]) / 3);
    return zonaPunto(c);
  };
  const zonaPunto = c => {
    const h = c[1] - pivote[1], az = Math.atan2(c[0] - pivote[0], c[2] - pivote[2]) * 180 / Math.PI;   // 0 delante, 90 medial
    const cara = Math.abs(az) < 22.5 ? 'anterior' : Math.abs(az) > 157.5 ? 'posterior' : az > 0 ? (az < 67.5 ? 'anteromedial' : az < 112.5 ? 'medial' : 'posteromedial') : (az > -67.5 ? 'anterolateral' : az > -112.5 ? 'lateral' : 'posterolateral');
    return `${h > 30 ? 'muslo' : h < -30 ? 'pierna' : 'rodilla'} ${cara}`;
  };
  const zonaVert = (id, i) => { const P = piezas[id].con[A0]; return zonaPunto([P[3 * i], P[3 * i + 1], P[3 * i + 2]]); };
  const masFrecuente = xs => { const c = {}; for (const x of xs) c[x] = (c[x] || 0) + 1; return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, n]) => `${k} (${n})`).join(', '); };

  // 1) Triángulos dados la vuelta: la normal posada contra la de reposo girada lo que gira ese sitio. Lo que gira
  //    el sitio es lo que usa el visor para el pliegue: la fracción de tibia de sus tres vértices (pesos) o, mientras
  //    la pieza lleva puesta una forma que dobla su tramo libre, la de ese tramo (mezcla `u` = su uTramo), más lo
  //    que gira la rótula por su peso. El test del semimembranoso (tests/unit/entrena-3d.mjs) y las cifras de
  //    docs/entrena-3d.md usan siempre la fracción del tramo (u = 1) en las piezas con envolvente: va aparte, `test`.
  const vueltos = (p, P0, P, a, u) => {
    const qT = cuatDe(mult(poses[a].huesos.tibia, inversa(poses[A0].huesos.tibia))), qR = cuatDe(mult(poses[a].huesos.rotula, inversa(poses[A0].huesos.rotula))), gT = ejeAngulo(qT), gR = ejeAngulo(qR);
    let n = 0, area = 0, total = 0; const tris = [];
    for (let t = 0; t < p.idx.length; t += 3) {
      const i = p.idx[t], j = p.idx[t + 1], k = p.idx[t + 2], v = (Q, x) => [Q[3 * x], Q[3 * x + 1], Q[3 * x + 2]];
      const n0 = cruz(sub(v(P0, j), v(P0, i)), sub(v(P0, k), v(P0, i))), l0 = norma(n0); if (l0 < 1e-9) continue; total += l0 / 2;
      const n1 = cruz(sub(v(P, j), v(P, i)), sub(v(P, k), v(P, i)));
      const fw = (p.wT[i] + p.wT[j] + p.wT[k]) / 3, ft = p.aTramo ? (p.aTramo[i] + p.aTramo[j] + p.aTramo[k]) / 3 : fw, f = fw + (ft - fw) * u, fr = (p.wR[i] + p.wR[j] + p.wR[k]) / 3;
      let e = girar(n0, gT.eje, gT.ang * f); if (fr > 0) e = girar(e, gR.eje, gR.ang * fr);
      if (dot(n1, e) < 0) { n++; area += l0 / 2; tris.push(t / 3); }
    }
    return { n, pctArea: total ? +(100 * area / total).toFixed(1) : 0, tris };
  };
  res.vueltos = {};
  for (const id of ids) {
    const p = piezas[id]; if (p.rigida || p.forma) continue; const fila = {};
    for (const a of ANGULOS) {
      if (a === A0) continue; const u = p.uTramo[a] || 0, s = vueltos(p, p.sin[A0], p.sin[a], a, u), c = vueltos(p, p.sin[A0], p.con[a], a, u);
      fila[a] = { sinPliegue: s.n, conPliegue: c.n, pctArea: c.pctArea, zona: c.n ? masFrecuente(c.tris.map(t => zona(id, t))) : '' };
      if (M.envolventes[id] && !M.envolventes[id].completo) fila[a].test = vueltos(p, p.sin[A0], p.sin[a], a, 1).n;
    }
    if (Object.values(fila).some(x => x.sinPliegue || x.conPliegue)) res.vueltos[id] = fila;
  }
  res.vueltosAislado = {};
  for (const id of AISLADOS) {
    const p = piezas[id], fila = {};
    for (const a of ANGULOS) { if (a === A0 || !p.aislado[a]) continue; const x = p.aislado[a]; fila[a] = { aislado: vueltos(p, p.sin[A0], x.sin, a, x.uTramo || 0).n, aisladoConPliegue: vueltos(p, p.sin[A0], x.con, a, x.uTramo || 0).n, todoALaVista: vueltos(p, p.sin[A0], p.sin[a], a, p.uTramo[a] || 0).n, uTramo: +(x.uTramo || 0).toFixed(2) }; }
    res.vueltosAislado[id] = fila;
  }
  res.formas = Object.fromEntries(ids.filter(id => piezas[id].formas?.length).map(id => [id, piezas[id].formas]));
  console.log('triángulos vueltos: hecho');

  // 2) «Pegado al hueso» (control): los vértices con piel a menos de 2 mm de un hueso en reposo, cuánto pesan en él
  {
    const arb = Object.fromEntries(HUESOS.map(h => [h, arbol(piezas[h].con[A0], piezas[h].idx)])), pesos = [];
    for (const id of ids) {
      const p = piezas[id]; if (p.rigida || p.forma) continue; const P = p.con[A0];
      for (let i = 0; i < P.length / 3; i++) {
        const q = [P[3 * i], P[3 * i + 1], P[3 * i + 2]]; let mejor = 2, cual = null;
        for (const h of HUESOS) { const d = distancia(arb[h], q, mejor); if (d < mejor) { mejor = d; cual = h; } }
        if (cual) pesos.push(cual === 'femur' ? 1 - p.wT[i] - p.wR[i] : cual === 'rotula' ? p.wR[i] : p.wT[i]);
      }
    }
    res.pegado = { vertices: pesos.length, mediana: +pct(pesos, 0.5).toFixed(2), p10: +pct(pesos, 0.1).toFixed(2), pctBajo08: +(100 * pesos.filter(x => x < 0.8).length / pesos.length).toFixed(1) };
  }

  // 2b) Lo que el pliegue aplasta contra su plano: capas que acaban a micras unas de otras y la tarjeta gráfica no
  //     separa (se pintan a rayas una a través de otra). Por pieza, el área de sus vértices que el pliegue ha movido
  //     más de 1 mm y ha dejado a menos de 0,2 mm del plano; y la holgura entre la piel y la grasa subcutánea.
  res.aplastado = {}; res.holguraPielGrasa = {};
  for (const a of ANGULOS) {
    const pl = poses[a].pliegue; if (!(pl.act > 0)) continue; const fila = {};
    for (const id of ids) {
      const p = piezas[id]; if (p.rigida || p.forma) continue; const C = p.con[a], S = p.sin[a], av = areaVertices(p, p.con[A0]); let area = 0;
      for (let i = 0; i < C.length / 3; i++) { const d = (C[3 * i] * pl.pl[0] + C[3 * i + 1] * pl.pl[1] + C[3 * i + 2] * pl.pl[2]) - pl.pl[3] * 1000, mov = Math.hypot(C[3 * i] - S[3 * i], C[3 * i + 1] - S[3 * i + 1], C[3 * i + 2] - S[3 * i + 2]); if (Math.abs(d) < 0.2 && mov > 1) area += av[i]; }
      if (area > 50) fila[id] = +(area / 100).toFixed(1);
    }
    res.aplastado[a] = fila;
    const G = arbol(piezas.grasa_subcutanea.con[a], piezas.grasa_subcutanea.idx), P = piezas.piel.con[a], av = areaVertices(piezas.piel, piezas.piel.con[A0]), hs = []; let a005 = 0, a03 = 0;
    for (let i = 0; i < P.length / 3; i++) { const h = distancia(G, [P[3 * i], P[3 * i + 1], P[3 * i + 2]], 5); hs.push(h); if (h < 0.05) a005 += av[i]; if (h < 0.3) a03 += av[i]; }
    res.holguraPielGrasa[a] = { p5: +pct(hs, 0.05).toFixed(3), mediana: +pct(hs, 0.5).toFixed(2), cm2Menos005: +(a005 / 100).toFixed(1), cm2Menos03: +(a03 / 100).toFixed(1) };
  }
  // 2c) Continuidad de las formas de los ligamentos: cuánto se mueve como máximo un vértice de un grado al siguiente
  if (G.continuidad) {
    res.continuidad = {};
    for (const lig of LIGAMENTOS_FORMA) {
      const pasos = [];
      for (let a = 1; a <= 140; a++) { if (!G.continuidad[a]?.[lig] || !G.continuidad[a - 1]?.[lig]) continue; const P = deB64(G.continuidad[a][lig], Float32Array), Q = deB64(G.continuidad[a - 1][lig], Float32Array), ds = []; if (P.length !== Q.length) continue; for (let i = 0; i < P.length; i += 3) ds.push(Math.hypot(P[i] - Q[i], P[i + 1] - Q[i + 1], P[i + 2] - Q[i + 2])); pasos.push({ a, max: Math.max(...ds), p50: pct(ds, 0.5) }); }
      if (!pasos.length) continue; const mx = pasos.map(x => x.max), med = pct(mx, 0.5);
      res.continuidad[lig] = { medianaDelMaximo: +med.toFixed(2), p90: +pct(mx, 0.9).toFixed(2), peor: [...pasos].sort((x, y) => y.max - x.max).slice(0, 8).map(x => `${x.a - 1}→${x.a}°: ${x.max.toFixed(1)} mm (mediana de sus vértices ${x.p50.toFixed(1)})`), saltos: pasos.filter(x => x.max > 3 * med).map(x => x.a).join(', '), porGrado: pasos.map(x => +x.max.toFixed(2)) };
    }
  }
  // 2d) Cruces por aristas: cuántas aristas de A cortan la superficie de B (sirve con B abierta: piel, cápsula)
  {
    const aristas = p => (p.aristas ??= (() => { const set = new Set(), out = []; for (let t = 0; t < p.idx.length; t += 3) for (let k = 0; k < 3; k++) { const a = p.idx[t + k], b = p.idx[t + (k + 1) % 3], c = a < b ? a * 1e6 + b : b * 1e6 + a; if (!set.has(c)) { set.add(c); out.push(a, b); } } return out; })());
    const cruces = (idA, idB, a) => { const pa = piezas[idA], P = pa.con[a], B = arbol(piezas[idB].con[a], piezas[idB].idx), ar = aristas(pa); let n = 0; for (let e = 0; e < ar.length; e += 2) { const o = [P[3 * ar[e]], P[3 * ar[e] + 1], P[3 * ar[e] + 2]], d = [P[3 * ar[e + 1]] - o[0], P[3 * ar[e + 1] + 1] - o[1], P[3 * ar[e + 1] + 2] - o[2]], l = norma(d); if (l < 1e-6) continue; if (primerCorte(B, o, [d[0] / l, d[1] / l, d[2] / l], l)) n++; } return n; };
    res.cruces = {};
    for (const [idA, Bs] of [['arteria_poplitea', ['piel', 'tibia', 'femur', 'grasa_subcutanea']], ['vena_poplitea', ['piel', 'tibia', 'femur', 'grasa_subcutanea']], ['nervio_tibial', ['piel', 'tibia']], ['nervio_peroneo_comun', ['piel', 'tibia']], ['vena_safena_menor', ['piel', 'tibia']], ['lcm_superficial', ['capsula', 'menisco_medial', 'femur', 'tibia', 'lcm_profundo']], ['lcm_profundo', ['capsula', 'menisco_medial', 'femur', 'tibia']]])
      for (const idB of Bs) { if (!piezas[idA] || !piezas[idB]) continue; res.cruces[`${idA} × ${idB}`] = Object.fromEntries(ANGULOS.map(a => [a, cruces(idA, idB, a)])); }
  }
  // 2e) La cápsula dentro del fémur y de la tibia, por cara (por su sitio en reposo), con y sin pliegue, nuevo respecto al reposo
  {
    res.capsula = {}; const p = piezas.capsula, P0 = p.con[A0], cara = i => { const az = Math.atan2(P0[3 * i] - pivote[0], P0[3 * i + 2] - pivote[2]) * 180 / Math.PI; return Math.abs(az) <= 45 ? 'anterior' : Math.abs(az) >= 135 ? 'posterior' : az > 0 ? 'medial' : 'lateral'; };
    for (const h of ['femur', 'tibia']) {
      const d0 = (() => { const B = arbol(piezas[h].con[A0], piezas[h].idx), out = new Uint8Array(P0.length / 3); for (let i = 0; i < out.length; i++) out[i] = dentro(B, [P0[3 * i], P0[3 * i + 1], P0[3 * i + 2]]) ? 1 : 0; return out; })();
      res.capsula[h] = { reposo: d0.reduce((s, x) => s + x, 0), vertices: d0.length };
      for (const a of ANGULOS) { if (a === A0) continue; const B = arbol(piezas[h].con[a], piezas[h].idx), fila = {};
        for (const cual of ['con', 'sin']) { const P = p[cual][a]; for (let i = 0; i < P.length / 3; i++) { if (d0[i]) continue; const q = [P[3 * i], P[3 * i + 1], P[3 * i + 2]]; if (!dentro(B, q)) continue; const c = (fila[cara(i)] ??= { con: 0, sin: 0, prof: [] }); c[cual]++; if (cual === 'con') c.prof.push(distancia(B, q)); } }
        res.capsula[h][a] = Object.fromEntries(Object.entries(fila).map(([k, c]) => [k, { con: c.con, sin: c.sin, profP95: r1(pct(c.prof, 0.95)), profMax: c.prof.length ? r1(Math.max(...c.prof)) : 0 }])); }
    }
  }
  if (tiene('rapido')) return res;   // solo los triángulos vueltos y «Pegado al hueso» (para comparar con otro .glb)
  // 3) Interpenetración por pares: vértices de A dentro de B (cerrada), lo nuevo respecto al reposo
  const arboles = {};
  const arbolDe = (id, a, cual = 'con') => (arboles[`${id}|${a}|${cual}`] ??= arbol(piezas[id][cual][a], piezas[id].idx));
  const areaVert = id => (piezas[id].areaV ??= (() => { const p = piezas[id], P = p.con[A0], av = new Float32Array(P.length / 3); for (let t = 0; t < p.idx.length; t += 3) { const v = x => [P[3 * p.idx[t + x]], P[3 * p.idx[t + x] + 1], P[3 * p.idx[t + x] + 2]], s = norma(cruz(sub(v(1), v(0)), sub(v(2), v(0)))) / 6; av[p.idx[t]] += s; av[p.idx[t + 1]] += s; av[p.idx[t + 2]] += s; } return av; })());
  // B: cada pieza cerrada y, juntas, las que cierran en grupo (las cabezas del cuádriceps con su tendón)
  const Bs = [...ids.filter(id => cerrada[id]).map(id => ({ nombre: id, miembros: [id] })), ...Object.entries(GRUPO_CERRADO).filter(([g]) => res['grupo_' + g + '_bordes'] === 0).map(([g, ms]) => ({ nombre: g, miembros: ms }))];
  const geoB = {}, deB = (B, a, cual) => (geoB[`${B.nombre}|${a}|${cual}`] ??= (() => {
    const n = B.miembros.reduce((s, id) => s + piezas[id][cual][a].length / 3, 0), P = new Float32Array(n * 3), ix = []; let o = 0;
    for (const id of B.miembros) { P.set(piezas[id][cual][a], o * 3); for (const i of piezas[id].idx) ix.push(i + o); o += piezas[id][cual][a].length / 3; }
    const c = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { if (P[i + k] < c[k]) c[k] = P[i + k]; if (P[i + k] > c[3 + k]) c[3 + k] = P[i + k]; }
    return { A: arbol(P, Uint32Array.from(ix)), caja: c };
  })());
  const dentroDe = (idA, B, a, cual) => {   // Uint8 por vértice de A
    const PA = piezas[idA][cual][a], n = PA.length / 3, out = new Uint8Array(n), g = deB(B, a, cual), cb = g.caja;
    for (let i = 0; i < n; i++) { const q = [PA[3 * i], PA[3 * i + 1], PA[3 * i + 2]]; if (q[0] < cb[0] || q[0] > cb[3] || q[1] < cb[1] || q[1] > cb[4] || q[2] < cb[2] || q[2] > cb[5]) continue; if (dentro(g.A, q)) out[i] = 1; }
    return out;
  };
  res.pares = [];
  const reposo = {};
  for (const B of Bs) {
    for (const idA of ids) {
      if (B.miembros.includes(idA)) continue;
      let fila = null;
      for (const a of ANGULOS) {
        const d = dentroDe(idA, B, a, 'con');
        if (a === A0) { reposo[idA + '>' + B.nombre] = d; continue; }
        const d0 = reposo[idA + '>' + B.nombre], mismo = d0.length === d.length, nuevos = [];
        let total = 0; for (let i = 0; i < d.length; i++) if (d[i]) { total++; if (!mismo || !d0[i]) nuevos.push(i); }
        const enReposo = d0.reduce((s, x) => s + x, 0);
        // Sin el pliegue (lo que cuentan los tests unitarios): para saber si lo mete el pliegue o los pesos
        let sinPl = null; if (poses[a].pliegue.act > 0) { sinPl = 0; const ds = dentroDe(idA, B, a, 'sin'); for (let i = 0; i < ds.length; i++) if (ds[i] && (!mismo || !d0[i])) sinPl++; if (!mismo) sinPl = Math.max(0, sinPl - enReposo); }
        if (!mismo) nuevos.length = Math.max(0, Math.min(nuevos.length, total - enReposo));   // formas de ligamento: solo la cuenta
        if (!nuevos.length && !sinPl) continue;
        const g = deB(B, a, 'con'), PA = piezas[idA].con[a], prof = nuevos.map(i => distancia(g.A, [PA[3 * i], PA[3 * i + 1], PA[3 * i + 2]])), av = mismo ? areaVert(idA) : null;
        (fila ??= { a: idA, b: B.nombre, enReposo, porAngulo: {} }).porAngulo[a] = { nuevos: nuevos.length, sinPliegue: sinPl ?? nuevos.length, total, profMax: prof.length ? r1(Math.max(...prof)) : 0, profP95: r1(pct(prof, 0.95)), areaCm2: av ? +(nuevos.reduce((s, i) => s + av[i], 0) / 100).toFixed(2) : null, zona: mismo && nuevos.length ? masFrecuente(nuevos.map(i => zonaVert(idA, i))) : '' };
      }
      if (fila) res.pares.push(fila);
    }
    avance(`pares: ${B.nombre}`);
  }
  avance(''); console.log('interpenetración por pares: hecho');

  // 3b) Hueso con hueso y fémur con meniscos, por caras: los huesos tienen pocos vértices (fémur 905, tibia 571) y
  // contar vértices se queda corto. Se muestrea la superficie de A cada ~1 mm y se mira qué área queda dentro de B.
  const muestras = id => (piezas[id].muestras ??= (() => { const p = piezas[id], B = [], W = []; const P0 = p.con[A0];
    for (let t = 0; t < p.idx.length; t += 3) { const v = k => [P0[3 * p.idx[t + k]], P0[3 * p.idx[t + k] + 1], P0[3 * p.idx[t + k] + 2]], a = v(0), b = v(1), c = v(2);
      const n = Math.max(1, Math.ceil(Math.max(norma(sub(b, a)), norma(sub(c, b)), norma(sub(c, a))))), w = norma(cruz(sub(b, a), sub(c, a))) / 2 / (n * n);
      for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) { B.push(t, (i + 1 / 3) / n, (j + 1 / 3) / n); W.push(w); if (i + j < n - 1) { B.push(t, (i + 2 / 3) / n, (j + 2 / 3) / n); W.push(w); } } }
    return { B, W }; })());
  const puntoDe = (id, a, k) => { const p = piezas[id], P = p.con[a], { B } = muestras(id), t = B[3 * k], u = B[3 * k + 1], v = B[3 * k + 2], x = j => p.idx[t + j] * 3; return [0, 1, 2].map(c => P[x(0) + c] * (1 - u - v) + P[x(1) + c] * u + P[x(2) + c] * v); };
  res.huesos = {};
  for (const [A, B] of [['femur', 'tibia'], ['tibia', 'femur'], ['femur', 'perone'], ['rotula', 'femur'], ['femur', 'menisco_lateral'], ['femur', 'menisco_medial'],
    // cartílago contra cartílago (tools/modelo-3d/cartilago.mjs) y contra los meniscos
    ['cartilago_femur', 'cartilago_tibia'], ['cartilago_tibia', 'cartilago_femur'], ['cartilago_rotula', 'cartilago_femur'], ['cartilago_femur', 'cartilago_rotula'], ['cartilago_femur', 'menisco_lateral'], ['cartilago_femur', 'menisco_medial'], ['cartilago_tibia', 'menisco_lateral'], ['cartilago_tibia', 'menisco_medial']]) {
    if (!piezas[A] || !piezas[B] || !cerrada[B]) continue; const fila = {}, { W } = muestras(A);
    for (const a of ANGULOS) { const arb = arbolDe(B, a); let area = 0, prof = 0; for (let k = 0; k < W.length; k++) { const q = puntoDe(A, a, k); if (dentro(arb, q)) { area += W[k]; const d = distancia(arb, q); if (d > prof) prof = d; } } fila[a] = { cm2: +(area / 100).toFixed(2), profMax: r1(prof) }; }
    res.huesos[`${A} en ${B}`] = fila;
  }
  // Holgura mínima entre el fémur y la tibia (no hay piezas de cartílago: es el hueco que se ve entre los dos)
  { const fila = {}; for (const a of ANGULOS) { const F = arbolDe('femur', a), T = arbolDe('tibia', a), r = { medial: 99, lateral: 99 };
      for (const [id, arb] of [['femur', T], ['tibia', F]]) { const P = piezas[id].con[a]; for (let i = 0; i < P.length; i += 3) { const d = distancia(arb, [P[i], P[i + 1], P[i + 2]], 15), k = P[i] > 10 ? 'medial' : 'lateral'; if (d < r[k]) r[k] = d; } }
      fila[a] = { medial: r1(r.medial), lateral: r1(r.lateral) }; }
    res.holguraFemurTibia = fila; }
  console.log('hueso con hueso: hecho');

  // 4) Lo visible desde fuera: rayos paralelos desde las siete vistas (y cinco de más, aparte)
  const lazosPiel = bordes(piezas.piel.con[A0], piezas.piel.idx).lazos.filter(l => l.length > 10);
  res.lazosPiel = lazosPiel.map(l => l.length);
  const tapas = a => {   // un abanico sobre cada extremo abierto de la piel, y el plano de cada extremo
    const P = piezas.piel.con[a], V = [], ix = [], planos = [];
    for (const lazo of lazosPiel) {
      const c = [0, 0, 0]; for (const i of lazo) for (let k = 0; k < 3; k++) c[k] += P[3 * i + k] / lazo.length;
      const o = V.length / 3; V.push(...c); for (const i of lazo) V.push(P[3 * i], P[3 * i + 1], P[3 * i + 2]);
      for (let j = 0; j < lazo.length; j++) ix.push(o, o + 1 + j, o + 1 + (j + 1) % lazo.length);
      let nrm = [0, 0, 0]; for (let j = 0; j < lazo.length; j++) { const q = i => [P[3 * i] - c[0], P[3 * i + 1] - c[1], P[3 * i + 2] - c[2]], x = cruz(q(lazo[j]), q(lazo[(j + 1) % lazo.length])); nrm = [nrm[0] + x[0], nrm[1] + x[1], nrm[2] + x[2]]; }
      nrm = unit(nrm); if (dot(nrm, sub(c, pivote)) < 0) nrm = nrm.map(x => -x);
      planos.push({ c, n: nrm });
    }
    return { arbol: arbol(Float32Array.from(V), Uint32Array.from(ix)), planos };
  };
  // Varias piezas en un solo árbol (cada triángulo recuerda su pieza y su número en ella)
  const fundir = (lista, a, cual = 'con') => {
    const nv = lista.reduce((s, id) => s + piezas[id][cual][a].length / 3, 0), nt = lista.reduce((s, id) => s + piezas[id].idx.length / 3, 0);
    const P = new Float32Array(nv * 3), ix = new Uint32Array(nt * 3), pieza = new Uint16Array(nt), local = new Uint32Array(nt); let ov = 0, ot = 0;
    lista.forEach((id, k) => { const p = piezas[id]; P.set(p[cual][a], ov * 3); for (let t = 0; t < p.idx.length / 3; t++) { ix[3 * (ot + t)] = p.idx[3 * t] + ov; ix[3 * (ot + t) + 1] = p.idx[3 * t + 1] + ov; ix[3 * (ot + t) + 2] = p.idx[3 * t + 2] + ov; pieza[ot + t] = k; local[ot + t] = t; } ov += p[cual][a].length / 3; ot += p.idx.length / 3; });
    const A = arbol(P, ix); return { A, de: h => ({ id: lista[pieza[h.tri]], tri: local[h.tri], t: h.t, frente: h.frente }) };
  };
  const EXTREMO_MM = 12;
  const rejilla = (P, vista, paso, cada) => {   // rayos paralelos que cubren la sombra de P
    const d = TODAS_VISTAS[vista].map(x => -x), u = unit(cruz([0, 1, 0], d)), w = cruz(d, u); let lim = [Infinity, -Infinity, Infinity, -Infinity], lejos = Infinity;
    for (let i = 0; i < P.length; i += 3) { const x = P[i] * u[0] + P[i + 1] * u[1] + P[i + 2] * u[2], y = P[i] * w[0] + P[i + 1] * w[1] + P[i + 2] * w[2], z = P[i] * d[0] + P[i + 1] * d[1] + P[i + 2] * d[2]; if (x < lim[0]) lim[0] = x; if (x > lim[1]) lim[1] = x; if (y < lim[2]) lim[2] = y; if (y > lim[3]) lim[3] = y; if (z < lejos) lejos = z; }
    for (let x = lim[0]; x <= lim[1]; x += paso) for (let y = lim[2]; y <= lim[3]; y += paso) cada([u[0] * x + w[0] * y + d[0] * (lejos - 50), u[1] * x + w[1] * y + d[1] * (lejos - 50), u[2] * x + w[2] * y + d[2] * (lejos - 50)], d);
  };
  const punto = (o, d, t) => [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t];
  const sinPiel = ids.filter(id => PIEZA[id].capa >= 3), bajoPiel = ids.filter(id => id !== 'piel'), fascias = ids.filter(id => FASCIAS.has(id));
  const FINO = PASO / 3;
  res.pasoFino = FINO; res.vistas = Object.keys(VISTAS); res.vistasExtra = Object.keys(VISTAS_EXTRA);
  res.visible = { conPiel: {}, conGrasa: {}, sinPiel: {}, sinPielSinPliegue: {} };
  const sumar = (o, k, z, nuevo = true) => { const x = (o[k] ??= { n: 0, nuevos: 0, zonas: {} }); x.n++; if (nuevo) { x.nuevos++; x.zonas[z] = (x.zonas[z] || 0) + 1; } };
  // Lo que ya se ve así en reposo (por triángulo, con dos anillos de vecinos) no cuenta como nuevo
  const marcas = { asomaFascia: new Map(), caraDentro: new Map(), hondo: new Map() };
  const marcar = (cat, id, tri) => (marcas[cat].get(id) || marcas[cat].set(id, new Set()).get(id)).add(tri);
  const dilatar = () => { for (const m of Object.values(marcas)) for (const [id, set] of m) { const p = piezas[id], deV = new Map(); for (let t = 0; t < p.idx.length / 3; t++) for (let k = 0; k < 3; k++) { const v = p.idx[3 * t + k]; (deV.get(v) || deV.set(v, []).get(v)).push(t); } for (let vuelta = 0; vuelta < 2; vuelta++) for (const t of [...set]) for (let k = 0; k < 3; k++) for (const x of deV.get(p.idx[3 * t + k])) set.add(x); } };
  const esNuevo = (cat, id, tri) => !marcas[cat].get(id)?.has(tri);
  const pasada = (a, soloMarcar) => {
    const T = tapas(a), F2 = fundir(sinPiel, a), FF = fundir(fascias, a);
    let G2 = null, GF = null;
    const cascaras = soloMarcar ? [] : [['conPiel', 'piel', fundir(bajoPiel, a)], ['conGrasa', 'grasa_subcutanea', fundir(sinPiel, a)]];
    for (const vista of Object.keys(TODAS_VISTAS)) {
      // (i) con la piel (capa 1) y, aparte, con la grasa subcutánea sin la piel (capa 2): lo primero que toca el rayo
      //     tiene que ser la cara de fuera de esa cáscara. Rejilla fina.
      for (const [clave, cascara, F1] of cascaras) {
        const c1 = { rayos: 0, juntoAlBorde: 0, pielDelReves: { n: 0, zonas: {} }, asoma: {} }, casc = arbolDe(cascara, a);
        rejilla(piezas[cascara].con[a], vista, FINO, (o, d) => {
          const hp = primerCorte(casc, o, d); if (!hp) return;
          if (primerCorte(T.arbol, o, d, hp.t)) return;   // se ve por un extremo abierto
          const hd = primerCorte(F1.A, o, d, hp.t), pt = punto(o, d, hd ? hd.t : hp.t);
          if (T.planos.some(pl => dot(sub(pt, pl.c), pl.n) > -EXTREMO_MM)) { if (hd || !hp.frente) c1.juntoAlBorde++; return; }   // junto al borde del recorte: aparte
          c1.rayos++;
          if (hd) { const x = F1.de(hd); if (hp.t - x.t < 40) sumar(c1.asoma, x.id, zona(x.id, x.tri)); }
          else if (!hp.frente) { c1.pielDelReves.n++; const z = zona(cascara, hp.tri); c1.pielDelReves.zonas[z] = (c1.pielDelReves.zonas[z] || 0) + 1; }
        });
        res.visible[clave][`${a}|${vista}`] = c1;
      }
      // (ii) sin piel ni grasa subcutánea, desde la capa de la fascia: (1) una pieza de las capas 4–9 delante de una
      //      fascia que la tapa (a menos de 15 mm detrás); (2) la cara de dentro de una pieza opaca cerrada; (3) lo
      //      de debajo (capas 5–9) que es lo primero que se ve. Nuevo = en un triángulo que en reposo no se veía así.
      const c2 = { rayos: 0, asomaFascia: {}, caraDentro: {}, hondo: {} };
      rejilla(F2.A.P, vista, PASO, (o, d) => {
        const h = primerCorte(F2.A, o, d); if (!h) return;
        if (primerCorte(T.arbol, o, d, h.t)) return;
        const pt = punto(o, d, h.t); if (T.planos.some(pl => dot(sub(pt, pl.c), pl.n) > -EXTREMO_MM)) return;
        c2.rayos++; const x = F2.de(h), pz = PIEZA[x.id], cats = [];
        if (pz.capa >= 4 && !FASCIAS.has(x.id) && primerCorte(FF.A, punto(o, d, h.t + 1e-3), d, 15)) cats.push('asomaFascia');
        if (!x.frente && cerrada[x.id] && (piezas[x.id].opacidad ?? 1) >= 1) cats.push('caraDentro');
        if (pz.capa >= 5) cats.push('hondo');
        for (const cat of cats) { if (soloMarcar) marcar(cat, x.id, x.tri); else sumar(c2[cat], x.id, zona(x.id, x.tri), esNuevo(cat, x.id, x.tri)); }
      });
      if (!soloMarcar) res.visible.sinPiel[`${a}|${vista}`] = c2;
      // Lo mismo sin aplicar el pliegue (solo «delante de la fascia»), para saber si lo saca el pliegue o la piel lineal
      if (!soloMarcar && poses[a].pliegue.act > 0) {
        const c3 = { asomaFascia: {} }; G2 ??= fundir(sinPiel, a, 'sin'); GF ??= fundir(fascias, a, 'sin');
        rejilla(G2.A.P, vista, PASO, (o, d) => {
          const h = primerCorte(G2.A, o, d); if (!h) return; if (primerCorte(T.arbol, o, d, h.t)) return;
          const pt = punto(o, d, h.t); if (T.planos.some(pl => dot(sub(pt, pl.c), pl.n) > -EXTREMO_MM)) return;
          const x = G2.de(h); if (PIEZA[x.id].capa >= 4 && !FASCIAS.has(x.id) && primerCorte(GF.A, punto(o, d, h.t + 1e-3), d, 15)) sumar(c3.asomaFascia, x.id, zona(x.id, x.tri), esNuevo('asomaFascia', x.id, x.tri));
        });
        res.visible.sinPielSinPliegue[`${a}|${vista}`] = c3;
      }
      avance(`rayos: ${a}° ${vista}`);
    }
  };
  pasada(A0, true); dilatar();
  for (const a of ANGULOS) pasada(a, false);
  avance(''); console.log('lo visible desde fuera: hecho');

  // (iii) cada músculo con solo juego «aislado», aislado: su cara de dentro a la vista y vértices dentro del hueso
  //       (con el pliegue, que es lo que se pinta, y sin él, que es lo que mide el test unitario)
  res.aislado = {};
  for (const id of AISLADOS) {
    const p = piezas[id], fila = {};
    for (const a of ANGULOS) {
      if (!p.aislado[a]) continue;
      const P = p.aislado[a].con, A = arbol(P, p.idx), porVista = {};
      for (const vista of Object.keys(VISTAS)) { let n = 0; rejilla(P, vista, PASO, (o, d) => { const h = primerCorte(A, o, d); if (h && !h.frente) n++; }); porVista[vista] = n; }
      const hueso = {}; for (const h of ['femur', 'tibia', 'perone']) { const B = deB({ nombre: h, miembros: [h] }, a, 'con').A, cuenta = Q => { let n = 0; for (let i = 0; i < Q.length; i += 3) if (dentro(B, [Q[i], Q[i + 1], Q[i + 2]])) n++; return n; }; hueso[h] = { conPliegue: cuenta(P), sinPliegue: cuenta(p.aislado[a].sin) }; }
      fila[a] = { caraDentro: porVista, hueso };
    }
    res.aislado[id] = fila;
  }
  return res;
}

// ───────────────────────── Tope del pliegue ─────────────────────────
// Por vértice, la mayor fracción del pliegue (0–1, en octavos) con la que no queda dentro del fémur, la tibia, el
// peroné ni un menisco, ni a menos de MARGEN mm de ellos, a ninguno de los ángulos; con un octavo de holgura y
// suavizado con sus vecinos para que no haga escalones. El visor (entrena-3d.js) multiplica el pliegue por él.
// Los vértices van en el orden del .glb publicado, así que hay que volver a generarlo si el .glb cambia: el archivo
// guarda su SHA-256 y un test unitario lo comprueba.
async function generarTope(G) {
  const { piezas, poses } = G, A0 = ANGULOS[0], MARGEN = 0.5, CONTRA = ['femur', 'tibia', 'perone', 'menisco_medial', 'menisco_lateral'];
  const salida = {}, resumen = [], propios = {};
  const arboles = Object.fromEntries(ANGULOS.filter(a => poses[a].pliegue.act > 0).map(a => [a, CONTRA.map(h => { const P = piezas[h].con[a], c = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]; for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { if (P[i + k] < c[k]) c[k] = P[i + k] - MARGEN; if (P[i + k] > c[3 + k]) c[3 + k] = P[i + k] + MARGEN; } return { A: arbol(P, piezas[h].idx), c }; })]));
  const libre = (a, q) => { for (const { A, c } of arboles[a]) { if (q[0] < c[0] || q[0] > c[3] || q[1] < c[1] || q[1] > c[4] || q[2] < c[2] || q[2] > c[5]) continue; if (dentro(A, q) || distancia(A, q, MARGEN) < MARGEN) return false; } return true; };
  for (const [id, p] of Object.entries(piezas)) {
    if (!PIEZA[id] || p.rigida || p.forma || CONTRA.includes(id)) continue;
    const n = p.con[A0].length / 3, k = new Float32Array(n).fill(1);
    for (const a of Object.keys(arboles).map(Number)) {
      const C = p.con[a], S = p.sin[a];
      for (let i = 0; i < n; i++) {
        const s = [S[3 * i], S[3 * i + 1], S[3 * i + 2]], d = [C[3 * i] - s[0], C[3 * i + 1] - s[1], C[3 * i + 2] - s[2]]; if (Math.hypot(...d) < 0.05) continue;
        if (!k[i]) continue;   // posición con el pliegue entero = s + d (la captura se hace sin tope)
        let mejor = 1; while (mejor > 0 && !libre(a, [s[0] + d[0] * mejor, s[1] + d[1] * mejor, s[2] + d[2] * mejor])) mejor -= 0.125;
        if (mejor < 1) mejor = Math.max(0, mejor - 0.125);
        if (mejor < k[i]) k[i] = mejor;
      }
    }
    // suavizado: cada vértice, como mucho la media de sus vecinos (dos vueltas), soldando por posición
    const P0 = p.con[A0], clave = i => `${Math.round(P0[3 * i] * 20)},${Math.round(P0[3 * i + 1] * 20)},${Math.round(P0[3 * i + 2] * 20)}`, grupo = new Map(), de = new Int32Array(n);
    for (let i = 0; i < n; i++) { const c = clave(i); if (!grupo.has(c)) grupo.set(c, grupo.size); de[i] = grupo.get(c); }
    const vec = Array.from({ length: grupo.size }, () => new Set()); for (let t = 0; t < p.idx.length; t += 3) for (let x = 0; x < 3; x++) { const u = de[p.idx[t + x]], v = de[p.idx[t + (x + 1) % 3]]; if (u !== v) { vec[u].add(v); vec[v].add(u); } }
    let kg = new Float32Array(grupo.size).fill(1); for (let i = 0; i < n; i++) if (k[i] < kg[de[i]]) kg[de[i]] = k[i];
    for (let vuelta = 0; vuelta < 2; vuelta++) { const nuevo = Float32Array.from(kg); for (let g = 0; g < kg.length; g++) { if (!vec[g].size) continue; let m = 0; for (const v of vec[g]) m += kg[v]; nuevo[g] = Math.min(kg[g], m / vec[g].size + 0.25); } kg = nuevo; }
    propios[id] = Float32Array.from({ length: n }, (_, i) => kg[de[i]]);
  }
  // Las capas de encima heredan el tope de lo que tienen debajo, para plegarse igual y no cruzarse (sin esto los
  // gemelos, frenados junto a la tibia, salían por la fascia crural, y la grasa por la piel): cada vértice toma
  // el menor tope de los vértices frenados a menos de RADIO mm (en reposo), subiendo en línea recta hasta 1 a RADIO.
  const RADIO = +arg('radio', 20), celdas = new Map(), cel = (x, y, z) => `${Math.floor(x / RADIO)},${Math.floor(y / RADIO)},${Math.floor(z / RADIO)}`;
  for (const [id, k] of Object.entries(propios)) { const P = piezas[id].con[A0]; for (let i = 0; i < k.length; i++) if (k[i] < 1) { const c = cel(P[3 * i], P[3 * i + 1], P[3 * i + 2]); (celdas.get(c) || celdas.set(c, []).get(c)).push(P[3 * i], P[3 * i + 1], P[3 * i + 2], k[i]); } }
  for (const [id, k] of Object.entries(propios)) {
    const P = piezas[id].con[A0], n = k.length, bytes = new Uint8Array(n); let tocados = 0;
    for (let i = 0; i < n; i++) {
      let m = k[i]; const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2], cx = Math.floor(x / RADIO), cy = Math.floor(y / RADIO), cz = Math.floor(z / RADIO);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const l = celdas.get(`${cx + a},${cy + b},${cz + c}`); if (!l) continue; for (let j = 0; j < l.length; j += 4) { if (l[j + 3] >= m) continue; const d = Math.hypot(l[j] - x, l[j + 1] - y, l[j + 2] - z); if (d < RADIO) { const v = l[j + 3] + (1 - l[j + 3]) * d / RADIO; if (v < m) m = v; } } }
      bytes[i] = Math.round(255 * m); if (bytes[i] < 255) tocados++;
    }
    if (tocados) { salida[id] = Buffer.from(bytes).toString('base64'); resumen.push(`${id} ${tocados}/${n}`); }
  }
  const { createHash } = await import('node:crypto');
  const glb = createHash('sha256').update(fs.readFileSync(path.join(RAIZ, M.archivo))).digest('hex');
  fs.writeFileSync(path.resolve(TOPE), JSON.stringify({ nota: 'Tope del pliegue del hueco poplíteo por vértice (0–255), en el orden de los vértices de rodilla.glb. Lo escribe tools/modelo-3d/medir-flexion.mjs --tope; volver a generarlo si cambia el .glb.', glb, margenMm: MARGEN, angulos: ANGULOS, piezas: salida }) + '\n');
  console.log('tope del pliegue:', resumen.join(', '));
}

// ───────────────────────── Informe ─────────────────────────
function informe(res, comp) {
  const L = [], an = res.angulos.filter(a => a !== res.angulos[0]), mm2 = (n, paso = res.paso) => Math.round(n * paso * paso);
  L.push('# Medición de la flexión (generado por tools/modelo-3d/medir-flexion.mjs)', '', `Ángulos: ${res.angulos.join(', ')}°. Rayos cada ${res.paso} mm (con piel, cada ${res.pasoFino} mm); las áreas «a la vista» son rayos × paso², en mm² de la proyección. Vistas: ${res.vistas.join(', ')}; de más: ${res.vistasExtra.join(', ')}.`, '');
  L.push('## Comprobación: silueta de la geometría leída contra el lienzo del visor', '', '| Ángulo | Vista | Capa | IoU | px distintos / px de silueta | IoU sin aplicar el pliegue | px distintos sin pliegue |', '|---|---|---|---|---|---|---|');
  for (const c of comp) L.push(`| ${c.angulo}° | ${c.vista} | ${c.capa} | ${c.iou} | ${c.difPx} / ${c.areaPx} | ${c.iouSinPliegue} | ${c.difPxSinPliegue} |`);
  L.push('', `## «Pegado al hueso» (control)`, '', `${res.pegado.vertices} vértices con piel a menos de 2 mm de un hueso: mediana ${res.pegado.mediana}, p10 ${res.pegado.p10}, ${res.pegado.pctBajo08} % por debajo de 0,8.`, '');
  L.push(`Piezas abiertas (no entran como «B» en la interpenetración): ${res.abiertas.join(', ')}. Bordes del grupo del cuádriceps: ${res.grupo_cuadriceps_bordes}. Lazos del borde de la piel: ${res.lazosPiel.join(', ')}.`, '');
  L.push('Formas de cada pieza: ' + Object.entries(res.formas).map(([id, f]) => `${id}: ${f.join(' ')}`).join('; '), '');
  L.push('## Triángulos dados la vuelta (sin pliegue → con pliegue; % del área con pliegue; [criterio del test, sin pliegue])', '', `| Pieza | ${an.map(a => a + '°').join(' | ')} | Zona (a ${an.at(-1)}°) |`, `|---|${an.map(() => '---').join('|')}|---|`);
  const orden = Object.entries(res.vueltos).sort((a, b) => Math.max(...Object.values(b[1]).map(x => x.conPliegue)) - Math.max(...Object.values(a[1]).map(x => x.conPliegue)));
  for (const [id, f] of orden) L.push(`| ${id} | ${an.map(a => f[a] ? `${f[a].sinPliegue} → ${f[a].conPliegue} (${f[a].pctArea} %)${f[a].test != null ? ` [${f[a].test}]` : ''}` : '').join(' | ')} | ${f[an.at(-1)]?.zona || ''} |`);
  L.push('', '## Aplastado contra el plano del pliegue (cm² de cada pieza a menos de 0,2 mm del plano, movidos más de 1 mm)', '');
  for (const [a, f] of Object.entries(res.aplastado)) L.push(`- ${a}°: ${Object.entries(f).sort((x, y) => y[1] - x[1]).slice(0, 12).map(([id, x]) => `${id} ${x}`).join(', ') || '—'}`);
  L.push('', '## Holgura entre la piel y la grasa subcutánea (mm; en reposo la piel va 1 mm por fuera)', '');
  for (const [a, h] of Object.entries(res.holguraPielGrasa)) L.push(`- ${a}°: mediana ${h.mediana}, p5 ${h.p5}; ${h.cm2Menos005} cm² de piel a menos de 0,05 mm de la grasa y ${h.cm2Menos03} cm² a menos de 0,3 mm`);
  if (res.continuidad) { L.push('', '## Continuidad de las formas de los ligamentos (mm que se mueve como máximo un vértice por grado, 0–140°)', ''); for (const [lig, c] of Object.entries(res.continuidad)) L.push(`- ${lig}: mediana ${c.medianaDelMaximo}, p90 ${c.p90}. Peores pasos: ${c.peor.join('; ')}. Saltos (> 3 × la mediana) al llegar a: ${c.saltos || 'ninguno'}`); }
  L.push('', '## Cruces por aristas (aristas de A que cortan la superficie de B)', '', `| A × B | ${res.angulos.map(a => a + '°').join(' | ')} |`, `|---|${res.angulos.map(() => '---').join('|')}|`); for (const [k, f] of Object.entries(res.cruces)) L.push(`| ${k} | ${res.angulos.map(a => f[a]).join(' | ')} |`);
  L.push('', '## Cápsula dentro del hueso por cara (vértices nuevos con pliegue [sin pliegue], p95 / máx en mm)', ''); for (const h of ['femur', 'tibia']) { L.push(`- ${h} (en reposo ${res.capsula[h].reposo} de ${res.capsula[h].vertices}):`); for (const a of an) L.push(`  - ${a}°: ${Object.entries(res.capsula[h][a]).map(([k, c]) => `${k} ${c.con} [${c.sin}] ${c.profP95} / ${c.profMax}`).join('; ') || '—'}`); }
  L.push('', '## Músculos con solo juego «aislado»: triángulos vueltos (aislado sin pliegue / con pliegue · con todo a la vista, sin pliegue)', '', `| Músculo | ${an.map(a => a + '°').join(' | ')} |`, `|---|${an.map(() => '---').join('|')}|`);
  for (const [id, f] of Object.entries(res.vueltosAislado)) L.push(`| ${id} | ${an.map(a => f[a] ? `${f[a].aislado} / ${f[a].aisladoConPliegue} · ${f[a].todoALaVista}` : '').join(' | ')} |`);
  L.push('', '### Aislados: cara de dentro a la vista (mm² en la peor de las siete vistas, que va entre paréntesis; la columna de 0° es el reposo) y vértices dentro del hueso (con pliegue / sin pliegue)', '', `| Músculo | ${res.angulos.map(a => a + '°').join(' | ')} |`, `|---|${res.angulos.map(() => '---').join('|')}|`);
  for (const [id, f] of Object.entries(res.aislado)) L.push(`| ${id} | ${res.angulos.map(a => { if (!f[a]) return ''; const [v, n] = Object.entries(f[a].caraDentro).sort((x, y) => y[1] - x[1])[0]; const h = Object.entries(f[a].hueso).filter(([, x]) => x.conPliegue || x.sinPliegue).map(([k, x]) => `${k} ${x.conPliegue}/${x.sinPliegue}`).join(', '); return `${mm2(n)} (${v})${h ? '; ' + h : ''}`; }).join(' | ')} |`);
  if (res.huesos) {
    L.push('', '## Hueso con hueso y fémur con meniscos, por caras (cm² de la superficie de A dentro de B · profundidad máxima en mm)', '', `| A dentro de B | ${res.angulos.map(a => a + '°').join(' | ')} |`, `|---|${res.angulos.map(() => '---').join('|')}|`);
    for (const [k, f] of Object.entries(res.huesos)) L.push(`| ${k} | ${res.angulos.map(a => f[a].cm2 ? `${f[a].cm2} · ${f[a].profMax}` : '0').join(' | ')} |`);
    L.push(`| holgura mínima fémur–tibia, mm (medial / lateral) | ${res.angulos.map(a => `${res.holguraFemurTibia[a].medial} / ${res.holguraFemurTibia[a].lateral}`).join(' | ')} |`);
  }
  L.push('', '## Interpenetración por pares (vértices de A dentro de B, nuevos respecto al reposo)', '', `| A dentro de B | En reposo | ${an.map(a => a + '°: nuevos [sin pliegue] · prof. máx / p95 mm · cm²').join(' | ')} | Zona |`, `|---|---|${an.map(() => '---').join('|')}|---|`);
  const peor = p => Math.max(...Object.values(p.porAngulo).map(x => x.nuevos * x.profP95));
  for (const p of [...res.pares].sort((a, b) => peor(b) - peor(a))) {
    if (Math.max(...Object.values(p.porAngulo).map(x => x.nuevos)) < 3) continue;
    const ult = Object.values(p.porAngulo).filter(x => x.zona).at(-1) || { zona: '' };
    L.push(`| ${p.a} en ${p.b} | ${p.enReposo} | ${an.map(a => p.porAngulo[a] ? `${p.porAngulo[a].nuevos} [${p.porAngulo[a].sinPliegue}] · ${p.porAngulo[a].profMax} / ${p.porAngulo[a].profP95} · ${p.porAngulo[a].areaCm2 ?? '—'}` : '').join(' | ')} | ${ult.zona} |`);
  }
  const tabla = (titulo, datos, campo, vistas) => {
    L.push('', titulo, '', `| Ángulo | ${vistas.join(' | ')} |`, `|---|${vistas.map(() => '---').join('|')}|`);
    for (const a of res.angulos) L.push(`| ${a}° | ${vistas.map(v => campo(datos[`${a}|${v}`])).join(' | ')} |`);
  };
  const lista = (o, paso, campo = 'nuevos') => Object.entries(o).filter(([, x]) => x[campo]).sort((a, b) => b[1][campo] - a[1][campo]).slice(0, 4).map(([id, x]) => `${id} ${mm2(x[campo], paso)}`).join(', ') || '0';
  const zonas = o => Object.entries(o).filter(([, x]) => x.nuevos).sort((a, b) => b[1].nuevos - a[1].nuevos).slice(0, 3).map(([id, x]) => `${id}: ${Object.entries(x.zonas).sort((p, q) => q[1] - p[1]).slice(0, 2).map(([z, n]) => `${z} ${n}`).join(', ')}`).join('; ');
  for (const [nombre, vistas] of [['', res.vistas], [' (vistas de más)', res.vistasExtra]]) {
    if (Object.keys(res.pixelesPiel).length) tabla(`## Con la piel puesta${nombre}, píxel a píxel en el lienzo del visor: mm² destapados (se ve otra cosa) · mm² de piel del revés`, res.pixelesPiel, c => c ? `${Math.round(c.sinPiel * c.mmPorPx ** 2)} · ${Math.round(c.reves * c.mmPorPx ** 2)}` : '', vistas);
    tabla(`## Con la piel puesta${nombre}: mm² a la vista que no son la cara de fuera de la piel`, res.visible.conPiel, c => `revés ${mm2(c.pielDelReves.n, res.pasoFino)}; asoma: ${lista(c.asoma, res.pasoFino)}; junto al borde del recorte (no cuenta): ${mm2(c.juntoAlBorde, res.pasoFino)}`, vistas);
    tabla(`## Sin piel, con la grasa subcutánea (capa 2)${nombre}: mm² a la vista que no son la cara de fuera de la grasa`, res.visible.conGrasa, c => `revés ${mm2(c.pielDelReves.n, res.pasoFino)}; asoma: ${lista(c.asoma, res.pasoFino)}`, vistas);
    tabla(`## Sin piel ni grasa subcutánea${nombre}: piezas de las capas 4–9 delante de la fascia que las tapa (mm² nuevos respecto al reposo)`, res.visible.sinPiel, c => lista(c.asomaFascia), vistas);
    tabla(`## Lo mismo${nombre}, con la geometría sin el pliegue (para atribuirlo; desde 46°)`, res.visible.sinPielSinPliegue, c => c ? lista(c.asomaFascia) : '—', vistas);
    tabla(`## Sin piel ni grasa subcutánea${nombre}: cara de dentro de una pieza opaca cerrada a la vista (mm² nuevos)`, res.visible.sinPiel, c => lista(c.caraDentro), vistas);
    tabla(`## Sin piel ni grasa subcutánea${nombre}: lo de debajo (capas 5–9) que pasa a ser lo primero que se ve (mm² nuevos)`, res.visible.sinPiel, c => lista(c.hondo), vistas);
  }
  const A0 = res.angulos[0];
  L.push('', `### Lo que ya se ve así en reposo (mm², a ${A0}°)`, '');
  for (const v of [...res.vistas, ...res.vistasExtra]) { const c = res.visible.sinPiel[`${A0}|${v}`]; L.push(`- ${v}: delante de la fascia → ${lista(c.asomaFascia, res.paso, 'n')}; cara de dentro → ${lista(c.caraDentro, res.paso, 'n')}`); }
  L.push('', '### Zonas (con piel)', ''); for (const [k, c] of Object.entries(res.visible.conPiel)) if (c.pielDelReves.n || Object.keys(c.asoma).length) L.push(`- ${k.replace('|', '° ')}: revés → ${Object.entries(c.pielDelReves.zonas).map(([z, n]) => `${z} ${n}`).join(', ') || '—'}; asoma → ${zonas(c.asoma) || '—'}`);
  L.push('', '### Zonas (capa 2, con la grasa)', ''); for (const [k, c] of Object.entries(res.visible.conGrasa)) if (c.pielDelReves.n || Object.keys(c.asoma).length) L.push(`- ${k.replace('|', '° ')}: revés → ${Object.entries(c.pielDelReves.zonas).map(([z, n]) => `${z} ${n}`).join(', ') || '—'}; asoma → ${zonas(c.asoma) || '—'}`);
  L.push('', '### Zonas (sin piel; rayos nuevos)', ''); for (const [k, c] of Object.entries(res.visible.sinPiel)) { const f = zonas(c.asomaFascia), d = zonas(c.caraDentro), h = zonas(c.hondo); if (f || d || h) L.push(`- ${k.replace('|', '° ')}: fascia → ${f || '—'}; dentro → ${d || '—'}; hondo → ${h || '—'}`); }
  return L.join('\n') + '\n';
}

// ───────────────────────── Principal ─────────────────────────
fs.mkdirSync(SALIDA, { recursive: true });
if (!tiene('reusar')) await capturarTodo();
const G = leerGeo();
if (TOPE) { await generarTope(G); process.exit(0); }
const comp = comprobar(G);
fs.writeFileSync(path.join(SALIDA, 'comprobacion.json'), JSON.stringify(comp, null, 1));
const peorIoU = Math.min(...comp.map(c => c.iou));
console.log(`comprobación de la pose: IoU mínimo ${peorIoU} en ${comp.length} siluetas`);
if (comp.length && peorIoU < 0.985) { console.error('La geometría leída no coincide con lo que pinta el visor (IoU < 0,985): no se mide. Mira comprobacion.json'); process.exit(2); }
const res = medir(G);
fs.writeFileSync(path.join(SALIDA, 'medicion.json'), JSON.stringify(res));
// Criterio de cierre de la rodilla (criterio-rodilla.mjs): va al final del informe; con --criterio, sale con 2 si no se cumple
const { evaluar, tablaCriterio } = await import('./criterio-rodilla.mjs'), completa = !tiene('rapido') && ANGULOS.join() === '0,30,46,60,92,120,140';
if (!tiene('rapido')) fs.writeFileSync(path.join(SALIDA, 'informe.md'), informe(res, comp) + (completa ? '\n' + tablaCriterio(res) : ''));
console.log('Hecho:', path.join(SALIDA, 'informe.md'));
if (completa) { const c = evaluar(res); console.log(c.ok ? 'Criterio de cierre: se cumple' : 'Criterio de cierre: NO se cumple → ' + c.filas.filter(f => !f.ok).map(f => `${f.regla} a ${f.angulo}°: ${f.valor} > ${f.tope}`).join('; ')); if (!c.ok && tiene('criterio')) process.exit(2); }
