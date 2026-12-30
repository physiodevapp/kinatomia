#!/usr/bin/env node
// Pruebas unitarias de kinatomia, en Node puro (sin dependencias): node tests/unit.js
import { cuenta } from './unit/comun.mjs';

const t0 = Date.now();
for (const tema of ['modelo3d.mjs', 'hombro.mjs', 'hombro-movimiento.mjs', 'referencias.mjs', 'estado3d.mjs', 'salidas.mjs']) {
  console.log(`\n${tema}`);
  await import(`./unit/${tema}`);
}
console.log(`\n${cuenta.passed} bien, ${cuenta.failed} mal (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
process.exit(cuenta.failed ? 1 : 0);
