// Común a tests/unit/*.mjs: el DOM mínimo, el mini-runner y la lectura de archivos del repositorio.
// Lo importa cada tema; el orden y el resumen los lleva tests/unit.js.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import '../dom-shim.mjs';
export { assert };

export const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const leer = (...ruta) => readFileSync(join(RAIZ, ...ruta), 'utf8');

// Síncrono a propósito: el cuerpo de una prueba nunca es `async` (pasaría sin comprobar nada).
export const cuenta = { passed: 0, failed: 0 };
export function test(name, fn) {
  try   { fn(); console.log(`  ✓ ${name}`); cuenta.passed++; }
  catch (e) { console.error(`  ✗ ${name}\n    ${e.message}`); cuenta.failed++; }
}
