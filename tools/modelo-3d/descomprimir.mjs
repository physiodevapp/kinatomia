// ============================================================
// PhysiQ-Assessment · TOOLS/MODELO-3D/DESCOMPRIMIR.MJS
// Deshace la compresión meshopt de un .glb de Entrena 3D (paso 7c, comprimir.mjs) para rehacer encima solo las
// formas de los tendones (envolventes.mjs, paso 7b2) sin volver a exportar con Blender (docs/entrena-3d.md,
// «Tendones fuera del hueso»). No lo carga la app.
//
//   node tools/modelo-3d/descomprimir.mjs <entrada.glb> <salida.glb>
//
// Cada bloque comprimido (EXT_meshopt_compression) se descomprime con el decodificador de three.js, el mismo que
// usa el visor, y se escribe tal cual en un único búfer. Las posiciones van en coma flotante (-vpf), así que salen
// exactas; las normales siguen en 8 bits (KHR_mesh_quantization), como estaban.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const REPO = fileURLToPath(new URL('../../', import.meta.url));

export async function descomprimir(buffer) {
  const { MeshoptDecoder } = await import(REPO + 'lib/vendor/three/addons/libs/meshopt_decoder.module.js');
  await MeshoptDecoder.ready;
  const b = Buffer.from(buffer), lj = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + lj));
  const bin = b.subarray(20 + lj + 8, 20 + lj + 8 + b.readUInt32LE(20 + lj));
  if (j.buffers.length > 2 || j.buffers.some((x, i) => i > 0 && !x.extensions?.EXT_meshopt_compression?.fallback)) throw new Error('búferes inesperados');
  const partes = []; let largo = 0;
  j.bufferViews = j.bufferViews.map(v => {
    const c = v.extensions?.EXT_meshopt_compression;
    let datos;
    if (c) {
      datos = new Uint8Array(c.count * c.byteStride);
      MeshoptDecoder.decodeGltfBuffer(datos, c.count, c.byteStride, bin.subarray(c.byteOffset || 0, (c.byteOffset || 0) + c.byteLength), c.mode, c.filter);
    } else datos = bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
    while (largo % 4) { partes.push(Buffer.alloc(1)); largo++; }
    partes.push(Buffer.from(datos.buffer, datos.byteOffset, datos.byteLength));
    const nv = { buffer: 0, byteOffset: largo, byteLength: datos.byteLength };
    const paso = c ? (c.mode === 'ATTRIBUTES' ? c.byteStride : undefined) : v.byteStride;
    if (paso && (v.target === 34962 || c?.mode === 'ATTRIBUTES')) nv.byteStride = paso;
    if (v.target) nv.target = v.target;
    largo += datos.byteLength;
    return nv;
  });
  while (largo % 4) { partes.push(Buffer.alloc(1)); largo++; }
  j.buffers = [{ byteLength: largo }];
  for (const k of ['extensionsUsed', 'extensionsRequired']) if (j[k]) { j[k] = j[k].filter(e => e !== 'EXT_meshopt_compression'); if (!j[k].length) delete j[k]; }
  let js = Buffer.from(JSON.stringify(j)); if (js.length % 4) js = Buffer.concat([js, Buffer.alloc(4 - js.length % 4, 0x20)]);
  const cab = Buffer.alloc(12), cj = Buffer.alloc(8), cb = Buffer.alloc(8);
  cab.writeUInt32LE(0x46546C67, 0); cab.writeUInt32LE(2, 4); cab.writeUInt32LE(12 + 8 + js.length + 8 + largo, 8);
  cj.writeUInt32LE(js.length, 0); cj.writeUInt32LE(0x4E4F534A, 4); cb.writeUInt32LE(largo, 0); cb.writeUInt32LE(0x004E4942, 4);
  return Buffer.concat([cab, cj, js, cb, ...partes]);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [, , entrada, salida] = process.argv;
  if (!entrada || !salida) { console.error('Uso: node tools/modelo-3d/descomprimir.mjs <entrada.glb> <salida.glb>'); process.exit(1); }
  writeFileSync(salida, await descomprimir(readFileSync(entrada)));
}
