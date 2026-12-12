// ============================================================
// PhysiQ-Assessment · TOOLS/MODELO-3D/TRASPLANTAR-PESOS.MJS
// Copia los pesos de piel de unas piezas de un .glb a otro con la misma geometría (docs/entrena-3d.md, «Los
// isquiotibiales giran con su fascia»). No lo carga la app.
//
//   node tools/modelo-3d/trasplantar-pesos.mjs <destino.glb> <origen.glb> <salida.glb> pieza_a,pieza_b
//
// Para cambiar solo los pesos de unas piezas sin volver a publicar el modelo entero: un exportado nuevo
// (exportar.py) no sale byte a byte igual que el publicado (la grasa poplítea y la plica cambian en unas decenas
// de vértices), así que el cambio de ajustes.mjs se aplica al exportado nuevo y de ahí se traen solo los pesos de
// las piezas que cambian. <destino> es modelos/rodilla.glb pasado por descomprimir.mjs; <origen>, el
// «rodilla-ajustada.glb» del exportador (o la salida de ajustes.mjs). Cada vértice toma los pesos del vértice del
// origen en su misma posición (a menos de TOLERANCIA; gltfpack reordena y redondea a micras) y falla si alguno no
// tiene par. Los huesos de la piel se casan por nombre. Después: envolventes.mjs --solo de esas piezas (sus formas
// dependen de los pesos), comprimir.mjs, y regenerar rodilla-pliegue.json y rodilla-cruzados.json.
import { readFileSync, writeFileSync } from 'node:fs';

export const TOLERANCIA = 2e-5;   // metros

const abrir = buffer => { const b = Buffer.from(buffer), lj = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + lj));
  if ((j.extensionsUsed || []).includes('EXT_meshopt_compression')) throw new Error('el .glb está comprimido: pásalo antes por descomprimir.mjs');
  return { b, j, bin: 20 + lj + 8 }; };
const vista = ({ b, j, bin }, k, n, bytes) => { const a = j.accessors[k], v = j.bufferViews[a.bufferView], paso = v.byteStride || n * bytes;
  return { cuenta: a.count, en: (i, c) => bin + (v.byteOffset || 0) + (a.byteOffset || 0) + i * paso + c * bytes, tipo: a.componentType }; };
const pieza = (g, id) => { const nodo = g.j.nodes.find(x => x.name === id && x.mesh !== undefined); if (!nodo || nodo.skin === undefined) throw new Error(`${id}: no está o no lleva piel`);
  const pr = g.j.meshes[nodo.mesh].primitives; if (pr.length !== 1) throw new Error(`${id}: más de una primitiva`);
  const at = pr[0].attributes, pos = vista(g, at.POSITION, 3, 4), hue = vista(g, at.JOINTS_0, 4, 1), pes = vista(g, at.WEIGHTS_0, 4, 1);
  if (pos.tipo !== 5126 || hue.tipo !== 5121 || pes.tipo !== 5121) throw new Error(`${id}: se esperaban posiciones en coma flotante y huesos y pesos en 8 bits`);
  return { pos, hue, pes, huesos: g.j.skins[nodo.skin].joints.map(k => g.j.nodes[k].name) }; };

export function trasplantar(destino, origen, piezas) {
  const D = abrir(destino), O = abrir(origen), informe = {};
  for (const id of piezas) {
    const d = pieza(D, id), o = pieza(O, id), celda = x => Math.floor(x / 1e-3), rej = new Map();
    const P = (g, x, i) => [0, 1, 2].map(c => g.b.readFloatLE(x.pos.en(i, c)));
    for (let i = 0; i < o.pos.cuenta; i++) { const k = P(O, o, i).map(celda).join(); if (!rej.has(k)) rej.set(k, []); rej.get(k).push(i); }
    let cambiados = 0, lejos = 0;
    for (let i = 0; i < d.pos.cuenta; i++) { const p = P(D, d, i), c = p.map(celda); let mejor = -1, d0 = Infinity;
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (const k of rej.get([c[0] + dx, c[1] + dy, c[2] + dz].join()) || []) { const q = P(O, o, k), dd = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (dd < d0) { d0 = dd; mejor = k; } }
      if (mejor < 0 || d0 > TOLERANCIA) { lejos++; continue; }
      // Pesos del origen por nombre de hueso, escritos en los huesos del destino
      const w = new Map(); for (let k = 0; k < 4; k++) { const x = O.b.readUInt8(o.pes.en(mejor, k)); if (x) { const nombre = o.huesos[O.b.readUInt8(o.hue.en(mejor, k))]; w.set(nombre, (w.get(nombre) || 0) + x); } }
      const lista = [...w].sort((a, b) => b[1] - a[1]); let distinto = false;
      const antes = new Map(); for (let k = 0; k < 4; k++) { const x = D.b.readUInt8(d.pes.en(i, k)); if (x) { const nombre = d.huesos[D.b.readUInt8(d.hue.en(i, k))]; antes.set(nombre, (antes.get(nombre) || 0) + x); } }
      for (const nombre of new Set([...w.keys(), ...antes.keys()])) if ((w.get(nombre) || 0) !== (antes.get(nombre) || 0)) distinto = true;
      if (!distinto) continue;
      for (let k = 0; k < 4; k++) { const [nombre, x] = lista[k] || [lista[0][0], 0], h = d.huesos.indexOf(nombre); if (h < 0) throw new Error(`${id}: el destino no tiene el hueso ${nombre}`);
        D.b.writeUInt8(x ? h : 0, d.hue.en(i, k)); D.b.writeUInt8(x, d.pes.en(i, k)); }
      cambiados++; }
    if (lejos) throw new Error(`${id}: ${lejos} vértices sin par en el origen (¿otra geometría?)`);
    informe[id] = { vertices: d.pos.cuenta, cambiados };
  }
  return { glb: D.b, informe };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [, , destino, origen, salida, lista] = process.argv;
  if (!destino || !origen || !salida || !lista) { console.error('Uso: node tools/modelo-3d/trasplantar-pesos.mjs <destino.glb> <origen.glb> <salida.glb> pieza_a,pieza_b'); process.exit(1); }
  const { glb, informe } = trasplantar(readFileSync(destino), readFileSync(origen), lista.split(','));
  writeFileSync(salida, glb);
  for (const [id, r] of Object.entries(informe)) console.log(id, JSON.stringify(r));
}
