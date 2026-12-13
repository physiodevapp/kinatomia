#!/usr/bin/env node
// kinatomia · capturas del visor real del hombro para la revisión del usuario (paso 3b). No lo carga la app.
//
//   node tools/modelo-3d/capturas-hombro.mjs --salida <carpeta> [--raiz <copia del repo>] [--escala 2] [--lado 700]
//        [--lista r-ant-3,m120-lat-8,…]
//
// Cada clave es «r» (reposo), «m<ángulo>» (la elevación en el plano de la escápula a ese ángulo), «f<ángulo>» (la flexión) o
// «a<ángulo>» (la abducción en el plano coronal; paso 3c), la vista (ant, lat, post,
// sup: las de data/modelo3d.js) y la capa desde la que se ve (1 a 9). Abre index.html?region=hombro de --raiz (por defecto,
// este repositorio; para el «antes», una copia de otra versión) en Chromium con Playwright, pone la pose con el motor del
// visor (caja.movimiento) y la capa y la vista (caja.preparar), y guarda el lienzo en JPEG a --escala (2: el doble de píxeles).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const VISTA = { ant: 'anterior', lat: 'lateral', post: 'posterior', sup: 'superior' };
const MOV = { m: 'elevacion_plano_escapular', f: 'elevacion_flexion', a: 'elevacion_abduccion' };
export const LISTA = ['r-ant-3', 'm60-ant-3', 'm90-ant-3', 'm120-ant-3', 'm120-lat-3', 'm90-post-9', 'm120-post-9', 'm120-ant-9', 'm120-sup-9', 'm90-lat-8', 'm120-lat-8', 'm120-ant-1', 'm120-lat-1'];

const SALIDA = arg('salida'), raiz = path.resolve(arg('raiz', RAIZ)), escala = +arg('escala', 2), lado = +arg('lado', 700), lista = String(arg('lista', LISTA.join(','))).split(',');
if (!SALIDA) { console.error('Falta --salida <carpeta>'); process.exit(1); }
fs.mkdirSync(SALIDA, { recursive: true });
const { servir, cargarChromium } = await import(path.join(RAIZ, 'tests/servidor.mjs')), chromium = await cargarChromium(), srv = await servir(raiz), b = await chromium.launch();
try {
  const page = await b.newPage({ viewport: { width: lado, height: lado }, deviceScaleFactor: escala });
  const errores = []; page.on('pageerror', e => errores.push(String(e)));
  await page.goto(srv.url + 'index.html?region=hombro', { waitUntil: 'networkidle' });
  await page.waitForFunction(() => document.querySelector('.visor-3d')?.estado, null, { timeout: 120000 });
  for (const clave of lista) {
    const [pose, v, capa] = clave.split('-'), angulo = pose === 'r' ? null : +pose.slice(1), mov = MOV[pose[0]];
    await page.evaluate(async ([m, a]) => { const c = document.querySelector('.visor-3d'); if (a != null) await c.movimiento(m, a); }, [mov, angulo]);
    await page.evaluate(([capa, vista]) => document.querySelector('.visor-3d').preparar({ capa, vista }), [+capa, VISTA[v]]);
    await page.waitForTimeout(400);
    await page.locator('.visor-3d canvas').first().screenshot({ path: path.join(SALIDA, clave + '.jpg'), type: 'jpeg', quality: 85 });
    console.log(clave);
  }
  if (errores.length) console.log('errores en la página:', errores.join(' | '));
} finally { await b.close(); srv.cerrar?.(); }
