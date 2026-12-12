#!/usr/bin/env node
// Comparación del visor de kinatomia (página mínima, index.html) con el de Entrena («Explorar en 3D» de
// entrena.html#rodilla) en una copia local de physiq-assessment. Herramienta del traslado (paso a), no de la CI.
//
//   node tests/comparar-entrena.mjs /ruta/a/physiq-assessment [--salida dir]
//
// En móvil (390 × 780, táctil) y ancho (1280 × 800, con el panel), la misma secuencia de estados en las dos páginas:
// la entrada, cada capa (1–9), la flexión a 0/30/90/140° y cada test sano (al final de su recorrido) y, si tiene
// lesión, lesionado. En cada uno compara caja.estado() y caja.estadoTest() y dos capturas: el visor entero (.visor-3d,
// con sus botones y su pie) y solo el modelo (el lienzo, con lo de encima oculto). La interfaz de alrededor puede
// diferir; el área del modelo, no.
import { servir, cargarChromium } from './servidor.mjs';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const ENTRENA = args.find(a => !a.startsWith('--'));
if (!ENTRENA || !fs.existsSync(path.join(ENTRENA, 'entrena.html'))) { console.error('Uso: node tests/comparar-entrena.mjs /ruta/a/physiq-assessment [--salida dir]'); process.exit(2); }
const SALIDA = args.includes('--salida') ? args[args.indexOf('--salida') + 1] : null;
const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const { MOVIMIENTOS_3D } = await import('../data/movimientos3d.js');

const chromium = await cargarChromium();
const [sK, sE] = [await servir(RAIZ), await servir(ENTRENA)];
const browser = await chromium.launch();

// Los estados, en orden: cada uno es una función que se ejecuta en la página y deja el visor en ese estado.
const TODOS = ['hueso', 'articular', 'musculo', 'neurovascular', 'piel'];
const ESTADOS = [['entrada', null]];
for (let n = 1; n <= 9; n++) ESTADOS.push([`capa ${n}`, { capa: n }]);
for (const a of [0, 30, 90, 140]) ESTADOS.push([`flexión ${a}°`, { mov: 'flexion', valor: a }]);
for (const m of MOVIMIENTOS_3D.rodilla.filter(m => m.tipo)) {
  ESTADOS.push([`${m.id} sano`, { mov: m.id, valor: m.rango[1] }]);
  if (m.lesion) ESTADOS.push([`${m.id} con lesión`, { mov: m.id, lesion: true }]);
}

async function abrir(cual, viewport, movil) {
  const context = await browser.newContext({ viewport, hasTouch: movil, isMobile: movil, deviceScaleFactor: 1, serviceWorkers: 'block' });
  const page = await context.newPage();
  const errores = [];
  page.on('pageerror', e => errores.push(e.message));
  if (cual === 'kinatomia') await page.goto(sK.url + 'index.html', { waitUntil: 'networkidle' });
  else {
    await page.goto(sE.url + 'entrena.html#rodilla', { waitUntil: 'networkidle' });
    await page.click('[data-modo="anat3d"]');
  }
  await page.waitForSelector('.visor-3d[data-listo="1"]', { timeout: 120000 });
  return { context, page, errores };
}

async function poner(page, o) {
  await page.evaluate(async ({ o, TODOS }) => {
    const c = document.querySelector('.visor-3d');
    if (!o) return;
    if (o.capa) { c.preparar({ capa: o.capa, sistemas: TODOS }); return; }
    await c.movimiento(o.mov, o.lesion ? null : o.valor);
    if (o.lesion) return;
    else if (document.querySelector('[data-v3-lesion="0"][aria-pressed="false"]')) { document.querySelector('[data-v3-lesion="0"]').click(); await c.movimiento(o.mov, o.valor); }
  }, { o, TODOS });
  // La lesión, con un clic de verdad: el visor enfoca el botón y, tras un clic desde el script, Chromium le pondría el
  // anillo de :focus-visible solo en la página que no hubiera recibido antes ningún clic (Entrena sí: el de entrar).
  if (o?.lesion) await page.click('[data-v3-lesion="1"]');
  await page.waitForTimeout(250);
  await page.evaluate(() => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok))));
}

async function captar(page) {
  const estado = await page.evaluate(() => { const c = document.querySelector('.visor-3d'); return { estado: c.estado(), test: c.estadoTest() }; });
  const visor = await page.locator('.visor-3d').screenshot();
  await page.addStyleTag({ content: '.visor-3d > :not(canvas) { visibility: hidden !important; }' }).then(h => h.evaluate(e => e.setAttribute('data-ocultar', '')));
  const modelo = await page.locator('.visor-3d canvas').screenshot();
  await page.evaluate(() => document.querySelector('style[data-ocultar]').remove());
  return { estado, visor, modelo };
}

// Píxeles distintos entre dos PNG (se decodifican en el navegador)
async function diferencia(page, a, b) {
  if (a.equals(b)) return { iguales: true, px: 0 };
  return page.evaluate(async ([a, b]) => {
    const img = async s => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); return i; };
    const [ia, ib] = [await img(a), await img(b)];
    if (ia.width !== ib.width || ia.height !== ib.height) return { iguales: false, px: -1, tam: [ia.width, ia.height, ib.width, ib.height] };
    const d = (i) => { const c = new OffscreenCanvas(i.width, i.height), x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data; };
    const [da, db] = [d(ia), d(ib)]; let px = 0, max = 0;
    for (let k = 0; k < da.length; k += 4) { const m = Math.max(...[0, 1, 2, 3].map(j => Math.abs(da[k + j] - db[k + j]))); if (m) { px++; max = Math.max(max, m); } }
    return { iguales: px === 0, px, max, total: da.length / 4 };
  }, [a.toString('base64'), b.toString('base64')]);
}

const informe = [];
const t0 = Date.now();
for (const [nombre, viewport, movil] of [['móvil 390', { width: 390, height: 780 }, true], ['ancho 1280', { width: 1280, height: 800 }, false]]) {
  console.log(`\n${nombre}`);
  const K = await abrir('kinatomia', viewport, movil), E = await abrir('entrena', viewport, movil);
  for (const [et, o] of ESTADOS) {
    await poner(K.page, o); await poner(E.page, o);
    const [k, e] = [await captar(K.page), await captar(E.page)];
    const est = JSON.stringify(k.estado) === JSON.stringify(e.estado);
    const dv = await diferencia(K.page, k.visor, e.visor), dm = await diferencia(K.page, k.modelo, e.modelo);
    const fila = { viewport: nombre, estado: et, estadoIgual: est, visor: dv, modelo: dm };
    if (!est) fila.detalle = Object.keys(k.estado.estado).filter(x => JSON.stringify(k.estado.estado[x]) !== JSON.stringify(e.estado.estado[x])).map(x => ({ [x]: [k.estado.estado[x], e.estado.estado[x]] }));
    if (!est && JSON.stringify(k.estado.test) !== JSON.stringify(e.estado.test)) (fila.detalle ||= []).push({ estadoTest: [k.estado.test, e.estado.test] });
    informe.push(fila);
    console.log(`  ${est && dm.iguales ? '✓' : '✗'} ${et}: estado ${est ? 'igual' : 'DISTINTO'} · modelo ${dm.iguales ? 'igual' : dm.px + ' px'} · visor entero ${dv.iguales ? 'igual' : dv.px + ' px'}`);
    if (SALIDA && (!dv.iguales || !dm.iguales)) {
      fs.mkdirSync(SALIDA, { recursive: true });
      const base = `${nombre}-${et}`.replace(/[^a-z0-9]+/gi, '_');
      for (const [s, c] of [['kinatomia', k], ['entrena', e]]) { fs.writeFileSync(path.join(SALIDA, `${base}-${s}-visor.png`), c.visor); fs.writeFileSync(path.join(SALIDA, `${base}-${s}-modelo.png`), c.modelo); }
    }
  }
  for (const [s, x] of [['kinatomia', K], ['entrena', E]]) if (x.errores.length) { console.log(`  errores en ${s}:`, x.errores); informe.push({ viewport: nombre, errores: s, lista: x.errores }); }
  await K.context.close(); await E.context.close();
}
await browser.close(); await sK.cerrar(); await sE.cerrar();
const malos = informe.filter(f => f.estado && (!f.estadoIgual || !f.modelo.iguales));
console.log(`\n${informe.filter(f => f.estado).length} estados; estado y modelo distintos en ${malos.length}; visor entero distinto en ${informe.filter(f => f.estado && !f.visor.iguales).length} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
if (SALIDA) fs.mkdirSync(SALIDA, { recursive: true }), fs.writeFileSync(path.join(SALIDA, 'informe.json'), JSON.stringify(informe, null, 1));
process.exit(malos.length ? 1 : 0);
