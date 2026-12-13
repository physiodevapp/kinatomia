#!/usr/bin/env node
// kinatomia · la cápsula glenohumeral y sus ligamentos como bandas entre sus inserciones (paso 4 del hombro, decisión del
// usuario del 2026-12-13: «cápsula, rodete y ligamentos dentro del hueso: se atacan ahora»; docs/hombro/inventario.md,
// «Paso 4»). Sobre el .glb sin comprimir y ya con esqueleto (después de hombro-esqueleto.mjs y antes de hombro-formas.mjs;
// lo llama exportar_hombro.py). No lo carga la app.
//
//   node tools/modelo-3d/hombro-bandas.mjs <entrada.glb> <salida.glb>
//
// Con el campo suave de pesos de hombro-esqueleto.mjs (un solo campo para todo, gaussiana de 22 mm) los extremos de estas piezas
// no van del todo con su hueso: la huella de la glenoides gira algo con el húmero y la del húmero, algo con la escápula, y al
// mover el brazo la inserción se despega o entra en el hueso. Aquí cada vértice de BANDAS reparte su peso solo entre la escápula y
// el húmero (la cadena escapula_humero de los intermedios), según dónde está entre sus dos inserciones:
//   f = dE / (dE + dH), con dE la distancia a la escápula (con la glenoides y el rodete) y dH al húmero (con su cartílago), en mm;
//   a menos de PEGADO_MM de un hueso (su huella en el modelo de Z-Anatomy), del todo con él.
// Las huellas son las de Z-Anatomy (lo que de cada pieza toca cada hueso), no una fuente. El rodete no entra: va rígido con la
// escápula, y lo que roza la cabeza lo arreglan las formas (hombro-formas.mjs). Escribe en la salida los mismos accesores
// (JOINTS_0 y WEIGHTS_0, 8 bits) con los pesos nuevos y, por pieza, el área de cada huella (informe).
import { readFileSync, writeFileSync } from 'node:fs';
import { GEO } from './cartilago.mjs';
import { segmentosHombro, INTERMEDIOS_HOMBRO } from '../../lib/movimiento3d.js';

const { pt, rejilla, dist, areaTri } = GEO;
export const BANDAS = ['capsula_glenohumeral', 'glenohumeral_superior', 'glenohumeral_medio', 'glenohumeral_inferior', 'coracohumeral'];
export const PEGADO_MM = 1.5;
const ESCAPULA = ['escapula', 'cartilago_glenoides', 'rodete_glenoideo'], HUMERO = ['humero', 'cartilago_humero'];

function leer(buffer) {
  const b = Buffer.from(buffer), lj = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + lj)), lb = b.readUInt32LE(20 + lj), bin = b.subarray(20 + lj + 8, 20 + lj + 8 + lb);
  if ((J.extensionsUsed || []).includes('EXT_meshopt_compression')) throw new Error('el .glb está comprimido: pásalo antes por descomprimir.mjs');
  if (!J.skins?.length) throw new Error('el .glb no tiene esqueleto: va después de hombro-esqueleto.mjs');
  const vista = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView]; return { a, off: (v.byteOffset || 0) + (a.byteOffset || 0), paso: v.byteStride || 0 }; };
  const pos = i => { const { a, off, paso } = vista(i), s = paso || 12, r = new Float64Array(a.count * 3); for (let k = 0; k < a.count; k++) for (let c = 0; c < 3; c++) r[3 * k + c] = bin.readFloatLE(off + k * s + 4 * c); return r; };
  const ind = i => { const { a, off } = vista(i), t = { 5125: 4, 5123: 2, 5121: 1 }[a.componentType], f = { 4: 'readUInt32LE', 2: 'readUInt16LE', 1: 'readUInt8' }[t]; return Array.from({ length: a.count }, (_, k) => bin[f](off + k * t)); };
  const M = {}; for (const n of J.nodes) if (n.mesh !== undefined) { const pr = J.meshes[n.mesh].primitives[0]; M[n.name] = { P: pos(pr.attributes.POSITION), idx: ind(pr.indices), pr }; }
  return { b, J, bin, M, vista };
}

export function bandas(buffer, { log = console.log } = {}) {
  const L = leer(buffer), { J, bin, M } = L, segs = segmentosHombro(), ix = Object.fromEntries(segs.map((s, i) => [s, i]));
  const grupo = ids => { const P = [], idx = []; for (const id of ids) { const o = P.length / 3; P.push(...M[id].P); for (const i of M[id].idx) idx.push(i + o); } return rejilla(P, idx, 0.004); };
  const RE = grupo(ESCAPULA), RH = grupo(HUMERO), cadena = ['escapula', ...INTERMEDIOS_HOMBRO.escapula_humero.map(f => `escapula_humero_${f}`), 'humero'];
  const informe = {};
  for (const id of BANDAS) {
    const g = M[id]; if (!g) throw new Error(`${id}: no está en el .glb`);
    const { pr } = g, n = g.P.length / 3, jv = L.vista(pr.attributes.JOINTS_0), wv = L.vista(pr.attributes.WEIGHTS_0);
    if (J.accessors[pr.attributes.JOINTS_0].componentType !== 5121 || J.accessors[pr.attributes.WEIGHTS_0].componentType !== 5121) throw new Error(`${id}: pesos que no son de 8 bits`);
    const f = new Float64Array(n), huella = { escapula: new Uint8Array(n), humero: new Uint8Array(n) };
    for (let i = 0; i < n; i++) { const p = pt(g.P, i), dE = dist(RE, p, 0.08) * 1000, dH = dist(RH, p, 0.08) * 1000;
      if (dE <= PEGADO_MM && dE <= dH) { f[i] = 0; huella.escapula[i] = 1; } else if (dH <= PEGADO_MM) { f[i] = 1; huella.humero[i] = 1; }
      else f[i] = Math.max(0, Math.min(1, (dE - PEGADO_MM) / Math.max(1e-6, dE + dH - 2 * PEGADO_MM))); }
    for (let i = 0; i < n; i++) {
      const x = f[i] * (cadena.length - 1), k = Math.min(Math.floor(x), cadena.length - 2), fr = x - k, w1 = Math.round(fr * 255), w0 = 255 - w1;
      const js = [ix[cadena[k]], ix[cadena[k + 1]], 0, 0], ws = [w0, w1, 0, 0];
      if (!w1) { js[1] = 0; ws[1] = 0; } else if (!w0) { js[0] = js[1]; ws[0] = 255; js[1] = 0; ws[1] = 0; }
      for (let c = 0; c < 4; c++) { bin[jv.off + i * (jv.paso || 4) + c] = js[c]; bin[wv.off + i * (wv.paso || 4) + c] = ws[c]; } }
    const area = h => { let s = 0; for (let t = 0; t < g.idx.length; t += 3) if (h[g.idx[t]] && h[g.idx[t + 1]] && h[g.idx[t + 2]]) s += areaTri(g.P, g.idx[t], g.idx[t + 1], g.idx[t + 2]); return +(s * 1e6).toFixed(1); };
    informe[id] = { vertices: n, huellaEscapula: { vertices: huella.escapula.reduce((a, x) => a + x, 0), mm2: area(huella.escapula) }, huellaHumero: { vertices: huella.humero.reduce((a, x) => a + x, 0), mm2: area(huella.humero) } };
    if (!informe[id].huellaEscapula.vertices || !informe[id].huellaHumero.vertices) throw new Error(`${id}: sin huella en ${!informe[id].huellaEscapula.vertices ? 'la escápula' : 'el húmero'}`);
    log(`${id}: ${n} vértices; huella en la escápula ${informe[id].huellaEscapula.vertices} (${informe[id].huellaEscapula.mm2} mm²), en el húmero ${informe[id].huellaHumero.vertices} (${informe[id].huellaHumero.mm2} mm²)`);
  }
  return { glb: L.b, informe };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [entrada, salida] = process.argv.slice(2);
  if (!entrada || !salida) { console.error('Uso: node tools/modelo-3d/hombro-bandas.mjs <entrada.glb> <salida.glb>'); process.exit(1); }
  const { glb } = bandas(readFileSync(entrada)); writeFileSync(salida, glb);
}
