#!/usr/bin/env node
// Calcula modelos/rodilla-meniscos.json: cuánto baja cada vértice de cada menisco, en la flexión de rodilla y en
// cada test, para amoldarse al cóndilo en vez de quedar atravesado por él (H15; paso 4 del cierre de la rodilla,
// 2026-12-07; docs/entrena-3d.md, «Meniscos que se amoldan al cóndilo»). No la carga la app; el visor
// (entrena-3d.js, amoldarMeniscos) solo lee el archivo. No abre el navegador: los meniscos van rígidos con la tibia
// y la pose sale de lib/movimiento3d.js, el motor del visor.
//
//   node tools/modelo-3d/meniscos.mjs               escribe modelos/rodilla-meniscos.json y lo comprueba
//   node tools/modelo-3d/meniscos.mjs --comprobar   solo comprueba el archivo que hay
//   node tools/modelo-3d/meniscos.mjs --deslizar    solo mide qué pasaría deslizándolos (lo que pedía el plan)
//
// Por qué no se deslizan hacia atrás, que era el plan (opción c de H15): medido con --deslizar, con la bisagra del
// modelo (sin rodadura del fémur) llevar el menisco hacia atrás mete más el cóndilo a todos los ángulos, y sacarlo
// hacia fuera lo arreglaría solo con 5–6 mm, más de lo publicado. Lo que sí se puede calcular por ángulo es la
// forma: cada vértice baja hacia la meseta (en vertical, en el sistema de la tibia) lo justo para quedar MARGEN_MM
// por fuera del hueso del fémur (su cartílago va 0,15 mm por fuera), sin pasar nunca por debajo de la cara inferior
// del propio menisco (SUELO_MM). El contorno, los cuernos y la cara inferior no se mueven.
// Volver a lanzarlo si cambian rodilla.glb (el archivo va por vértice), el eje o los acoplamientos de la flexión, o
// los tests.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { GEO, mundoDeEscena } from './cartilago.mjs';
const { sub, dot, cruz, mas, pt, cercaTri, rejilla } = GEO;
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ARCHIVO = path.join(RAIZ, 'modelos/rodilla-meniscos.json');
export const MENISCOS = ['menisco_medial', 'menisco_lateral'];
export const MARGEN_MM = 0.25;     // del hueso del fémur: 0,15 de su cartílago y 0,1 de holgura
export const MARGEN_CARA_MM = 0.15; // lo mismo, en medio de una cara o de una arista
export const SUELO_MM = 0.1;       // la cara de arriba nunca baja a menos de esto de la de abajo
export const UNIDAD_MM = 0.05;     // el archivo guarda bytes en esta unidad
export const PASO_FLEXION = 2, PASOS_TEST = 8, RADIO_SUELO_MM = 4;

// Distancia con signo al fémur (negativa dentro), por la cara más cercana; `tope` (m) si está más lejos
function firmada(R, p, tope) { const { P, idx, m, celda, k, f } = R; let mejor = tope * tope, sig = 1; const r = Math.ceil(tope / celda), c = p.map(f), vistos = new Set();
  for (let x = c[0] - r; x <= c[0] + r; x++) for (let y = c[1] - r; y <= c[1] + r; y++) for (let z = c[2] - r; z <= c[2] + r; z++) { const l = m.get(k(x, y, z)); if (!l) continue;
    for (const t of l) { if (vistos.has(t)) continue; vistos.add(t); const A = pt(P, idx[t]), B = pt(P, idx[t + 1]), C = pt(P, idx[t + 2]), e = sub(p, cercaTri(p, A, B, C)), d2 = dot(e, e); if (d2 < mejor) { mejor = d2; sig = dot(e, cruz(sub(B, A), sub(C, A))) < 0 ? -1 : 1; } } }
  return sig * Math.sqrt(mejor); }

export async function preparar() {
  await import(pathToFileURL(path.join(RAIZ, 'tests/dom-shim.mjs')).href);
  const THREE = await import(pathToFileURL(path.join(RAIZ, 'lib/vendor/three/three.module.js')).href);
  const { GLTFLoader } = await import(pathToFileURL(path.join(RAIZ, 'lib/vendor/three/addons/loaders/GLTFLoader.js')).href);
  const { MeshoptDecoder } = await import(pathToFileURL(path.join(RAIZ, 'lib/vendor/three/addons/libs/meshopt_decoder.module.js')).href);
  const { MOVIMIENTOS_3D } = await import(pathToFileURL(path.join(RAIZ, 'data/movimientos3d.js')).href);
  const { poseHuesos, rotarPunto } = await import(pathToFileURL(path.join(RAIZ, 'lib/movimiento3d.js')).href);
  const puntos = JSON.parse(fs.readFileSync(path.join(RAIZ, 'modelos/rodilla-puntos.json'), 'utf8')), todos = MOVIMIENTOS_3D.rodilla;
  const glb = fs.readFileSync(path.join(RAIZ, 'modelos/rodilla.glb'));
  const gltf = await new Promise((ok, ko) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), '', ok, ko)); gltf.scene.updateMatrixWorld(true);
  const mundo = mundoDeEscena(THREE, gltf.scene), femur = mundo('femur'), F = rejilla(femur.P, femur.idx, 0.004);
  const hacer = (p, g = []) => g.reduce((q, x) => x.desplazar ? mas(q, x.desplazar) : rotarPunto(q, x.pivote, x.eje, x.grados), p);
  // Solo los movimientos que mueven la tibia (el deslizamiento de la rótula usa la flexión de su ángulo de base)
  const movs = todos.filter(m => m.mueve.includes('tibia')).map(m => { const [a, b] = m.rango, n = m.id === 'flexion' ? Math.round((b - a) / PASO_FLEXION) : PASOS_TEST; return { id: m.id, mov: m, desde: a, paso: (b - a) / n, n: n + 1 }; });
  const M = Object.fromEntries(MENISCOS.map(id => { const g = mundo(id), n = g.P.length / 3, suelo = new Float64Array(n);
    // hasta dónde puede bajar cada vértice: SUELO_MM por encima de lo más bajo del propio menisco a menos de RADIO_SUELO_MM en planta
    for (let i = 0; i < n; i++) { let yb = Infinity; for (let j = 0; j < n; j++) if (Math.hypot(g.P[3 * i] - g.P[3 * j], g.P[3 * i + 2] - g.P[3 * j + 2]) <= RADIO_SUELO_MM / 1000) yb = Math.min(yb, g.P[3 * j + 1]); suelo[i] = Math.max(0, (g.P[3 * i + 1] - yb) * 1000 - SUELO_MM); }
    // muestras de cada cara: su centro y los medios de sus aristas, con sus pesos
    const caras = []; for (let t = 0; t < g.idx.length; t += 3) { const v = [g.idx[t], g.idx[t + 1], g.idx[t + 2]]; caras.push({ v, w: [1 / 3, 1 / 3, 1 / 3] }, { v, w: [.5, .5, 0] }, { v, w: [0, .5, .5] }, { v, w: [.5, 0, .5] }); }
    return [id, { P: g.P, idx: g.idx, n, suelo, caras }]; }));
  const sha = createHash('sha256').update(glb).digest('hex');
  return { M, F, hacer, movs, todos, poseHuesos, puntos, sha };
}

// Lo que baja cada vértice (mm) en una pose (los giros de la tibia), y lo que queda dentro
export function amoldar(m, F, hacer, giros) {
  const d = new Float64Array(m.n), en = (i, baja) => firmada(F, hacer([m.P[3 * i], m.P[3 * i + 1] - baja / 1000, m.P[3 * i + 2]], giros), 0.006) * 1000;
  for (let i = 0; i < m.n; i++) { if (en(i, 0) >= MARGEN_MM || !m.suelo[i]) continue; let x = 0; while (x < m.suelo[i] && en(i, x) < MARGEN_MM) x += UNIDAD_MM; d[i] = Math.min(x, m.suelo[i]); }
  const muestra = c => { const p = [0, 0, 0]; for (let k = 0; k < 3; k++) { const i = c.v[k]; p[0] += c.w[k] * m.P[3 * i]; p[1] += c.w[k] * (m.P[3 * i + 1] - d[i] / 1000); p[2] += c.w[k] * m.P[3 * i + 2]; } return firmada(F, hacer(p, giros), 0.006) * 1000; };
  for (let vuelta = 0; vuelta < 60; vuelta++) { let cambios = 0; for (const c of m.caras) { if (muestra(c) >= MARGEN_CARA_MM) continue; for (let k = 0; k < 3; k++) { const i = c.v[k]; if (c.w[k] && d[i] < m.suelo[i]) { d[i] = Math.min(m.suelo[i], d[i] + 2 * UNIDAD_MM); cambios++; } } } if (!cambios) break; }
  return d;
}
// Cuántas muestras (vértices y caras) quedan dentro del fémur con su cartílago, y cuánto (mm), bajando `d`
export function dentroDe(m, F, hacer, giros, d = null) { let n = 0, prof = 0; const ver = (p) => { const s = firmada(F, hacer(p, giros), 0.012) * 1000 - 0.15; if (s < 0) { n++; prof = Math.max(prof, -s); } };
  for (let i = 0; i < m.n; i++) ver([m.P[3 * i], m.P[3 * i + 1] - (d ? d[i] : 0) / 1000, m.P[3 * i + 2]]);
  for (const c of m.caras) { const p = [0, 0, 0]; for (let k = 0; k < 3; k++) { const i = c.v[k]; p[0] += c.w[k] * m.P[3 * i]; p[1] += c.w[k] * (m.P[3 * i + 1] - (d ? d[i] : 0) / 1000); p[2] += c.w[k] * m.P[3 * i + 2]; } ver(p); }
  return { n, prof }; }

export function leerArchivo(json) { const r = {}; for (const [id, mv] of Object.entries(json.movimientos)) { r[id] = { desde: mv.desde, paso: mv.paso, filas: {} };
    for (const [pieza, b64] of Object.entries(mv.datos)) { const a = new Uint8Array(Buffer.from(b64, 'base64')), n = json.piezas[pieza]; r[id].filas[pieza] = Array.from({ length: a.length / n }, (_, k) => Float64Array.from(a.subarray(k * n, (k + 1) * n), x => x * json.unidad)); } } return r; }

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const tiene = n => process.argv.includes('--' + n), E = await preparar(), { M, F, hacer, movs, todos, poseHuesos, puntos } = E;
  const giros = (mv, k) => poseHuesos(mv.mov, mv.desde + k * mv.paso, puntos, todos).tibia;
  if (tiene('deslizar')) {   // lo que pedía el plan: el menisco entero, hacia atrás o hacia fuera, sin deformarse
    const flex = movs.find(m => m.id === 'flexion');
    for (const id of MENISCOS) { const m = M[id], fuera = id === 'menisco_medial' ? 1 : -1; console.log(id + ' — mm de cóndilo (con su cartílago) dentro del menisco, lo peor');
      for (const a of [0, 30, 60, 90, 120, 140]) { const g = poseHuesos(flex.mov, a, puntos, todos).tibia, con = t => dentroDe({ ...m, P: m.P.map((x, i) => x + t[i % 3] / 1000) }, F, hacer, g).prof.toFixed(1);
        console.log(`  ${a}°: quieto ${con([0, 0, 0])} · atrás 3 / 6 / 9 mm: ${con([0, 0, -3])} / ${con([0, 0, -6])} / ${con([0, 0, -9])} · fuera 2 / 4 / 6 mm: ${con([fuera * 2, 0, 0])} / ${con([fuera * 4, 0, 0])} / ${con([fuera * 6, 0, 0])}`); } }
    process.exit(0);
  }
  if (!tiene('comprobar')) {
    const salida = {};
    for (const mv of movs) { const datos = {}; let mayor = 0;
      for (const id of MENISCOS) { const filas = []; for (let k = 0; k < mv.n; k++) filas.push(amoldar(M[id], F, hacer, giros(mv, k)));
        mayor = Math.max(mayor, ...filas.map(f => Math.max(...f)));
        datos[id] = Buffer.from(Uint8Array.from(filas.flatMap(f => Array.from(f, x => Math.min(255, Math.ceil(x / UNIDAD_MM - 1e-9)))))).toString('base64'); }
      salida[mv.id] = { desde: mv.desde, paso: +mv.paso.toFixed(6), datos };
      console.log(`${mv.id}: ${mv.n} valores; un vértice baja como mucho ${mayor.toFixed(1)} mm`); }
    fs.writeFileSync(ARCHIVO, JSON.stringify({ nota: 'Meniscos en el movimiento: cuánto baja cada vértice hacia la meseta (en `unidad` mm, un byte por vértice, en el orden de los vértices del .glb) para amoldarse al cóndilo, por movimiento, desde `desde` cada `paso` (grados o mm). Lo escribe tools/modelo-3d/meniscos.mjs; volver a generarlo si cambia el .glb.', glb: E.sha, unidad: UNIDAD_MM, piezas: Object.fromEntries(MENISCOS.map(id => [id, M[id].n])), movimientos: salida }) + '\n');
    console.log(`escrito ${path.relative(RAIZ, ARCHIVO)} (${(fs.statSync(ARCHIVO).size / 1024).toFixed(0)} KB)`);
  }
  // Comprobación con lo guardado, interpolando como el visor, a valores más finos que los guardados
  const json = JSON.parse(fs.readFileSync(ARCHIVO, 'utf8')), G = leerArchivo(json);
  if (json.glb !== E.sha) console.log('AVISO: el archivo es de otro rodilla.glb');
  const en = (g, pieza, valor) => { const f = g.filas[pieza], x = Math.min(f.length - 1, Math.max(0, (valor - g.desde) / g.paso)), i = Math.min(f.length - 2, Math.floor(x)), k = x - i; return f[i].map((v, j) => v + (f[i + 1][j] - v) * k); };
  let malo = false;
  for (const mv of movs) { const fino = mv.id === 'flexion' ? 1 : mv.paso / 2, hasta = mv.desde + (mv.n - 1) * mv.paso;
    for (const id of MENISCOS) { const peor = { antes: 0, despues: 0, nA: 0, nD: 0, en: 0 }; let previo = null, salto = 0; const filas = [];
      for (let v = mv.desde; v <= hasta + 1e-9; v += fino) { const g = poseHuesos(mv.mov, v, puntos, todos).tibia, d = en(G[mv.id], id, v), a = dentroDe(M[id], F, hacer, g), b = dentroDe(M[id], F, hacer, g, d);
        if (a.prof > peor.antes) { peor.antes = a.prof; peor.nA = a.n; } if (b.prof > peor.despues) { peor.despues = b.prof; peor.nD = b.n; peor.en = v; }
        if (previo) salto = Math.max(salto, ...d.map((x, i) => Math.abs(x - previo[i]))); previo = d;
        if (mv.id === 'flexion' && Math.round(v) % 20 === 0) filas.push(`${Math.round(v)}° ${a.prof.toFixed(1)}→${b.prof.toFixed(1)}`); }
      console.log(`${mv.id} · ${id}: cóndilo dentro, lo peor ${peor.antes.toFixed(1)} mm (${peor.nA} muestras) → ${peor.despues.toFixed(2)} mm (${peor.nD}, en ${(+peor.en).toFixed(1)}) · mayor cambio de un vértice entre dos valores (${fino}): ${salto.toFixed(2)} mm${filas.length ? ' · ' + filas.join(', ') : ''}`);
      if (peor.despues > 0.3) malo = true; } }
  if (malo) console.log('AVISO: en algún valor queda el cóndilo más de 0,3 mm dentro de un menisco (donde el hueco fémur–tibia no deja sitio)');
}
