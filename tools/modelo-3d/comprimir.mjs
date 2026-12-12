// ============================================================
// PhysiQ-Assessment · TOOLS/MODELO-3D/COMPRIMIR.MJS
// Comprime un .glb de Entrena 3D con EXT_meshopt_compression (paso 7c de exportar.py;
// docs/entrena-3d.md, «Modelo comprimido»). No lo carga la app.
//
//   node tools/modelo-3d/comprimir.mjs <entrada.glb> <salida.glb>
//
// Usa gltfpack (meshoptimizer, MIT) con npx, versión fija, sin dependencias en el repo:
//   -cc       compresión meshopt (la más fuerte); normales en 8 bits (KHR_mesh_quantization)
//   -vpf      posiciones en coma flotante: sin cuantizar, sin nodos nuevos con escala, los
//             nombres de mallas y nodos se quedan como están (medido: error ≤ 0,011 mm)
//   -kn -km -ke  conserva nodos con nombre (las 87 piezas y los huesos), materiales y extras
// Sin simplificar ni fundir mallas. Pesos de la piel: iguales. Lo descomprime en el visor el
// decodificador de three.js (lib/vendor/three/addons/libs/meshopt_decoder.module.js).
// Se niega a comprimir un archivo ya comprimido (se perdería precisión dos veces).
import { readFileSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

export const GLTFPACK = 'gltfpack@1.3.0';
export const OPCIONES = ['-cc', '-vpf', '-kn', '-km', '-ke'];

export function extensionesGLB(ruta) {
  const b = readFileSync(ruta);
  if (b.readUInt32LE(0) !== 0x46546C67) throw new Error(`${ruta}: no es un .glb`);
  const j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
  return j.extensionsUsed || [];
}

const [, , entrada, salida] = process.argv;
if (import.meta.url === `file://${process.argv[1]}`) {
  if (!entrada || !salida) { console.error('Uso: node tools/modelo-3d/comprimir.mjs <entrada.glb> <salida.glb>'); process.exit(1); }
  if (extensionesGLB(entrada).includes('EXT_meshopt_compression')) { console.error(`${entrada} ya está comprimido`); process.exit(1); }
  execFileSync('npx', ['--yes', GLTFPACK, '-i', entrada, '-o', salida, ...OPCIONES], { stdio: 'inherit' });
  const antes = statSync(entrada).size, despues = statSync(salida).size;
  console.log(`Comprimido: ${(antes / 1e6).toFixed(2)} MB → ${(despues / 1e6).toFixed(2)} MB`);
}
