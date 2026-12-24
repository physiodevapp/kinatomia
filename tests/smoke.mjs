#!/usr/bin/env node
// Smoke del visor sobre la página mínima (index.html), en Chromium sin pantalla (WebGL por software).
// Playwright no es dependencia del proyecto (solo en la CI): node tests/smoke.mjs
// Comprueba lo que una prueba unitaria no puede: que los módulos cargan en un navegador, sin errores ni 404, y que
// entrada, capas, tejidos, una pieza elegida, la flexión, un test y su lesión funcionan con la interfaz real; y que el
// hombro (?region=hombro) abre para explorar.
import { servir, cargarChromium } from './servidor.mjs';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const { MODELOS_3D } = await import('../data/modelo3d.js');
const R = MODELOS_3D.rodilla;

const chromium = await cargarChromium();
const srv = await servir(RAIZ);
const browser = await chromium.launch();
const fallos = [];
const comprobar = (ok, que, detalle) => { console.log(`  ${ok ? '✓' : '✗'} ${que}`); if (!ok) fallos.push(que + (detalle ? ': ' + JSON.stringify(detalle) : '')); };

async function pasada({ nombre, viewport, movil }) {
  console.log(`\n${nombre} (${viewport.width} × ${viewport.height})`);
  const context = await browser.newContext({ viewport, hasTouch: movil, isMobile: movil });
  const page = await context.newPage();
  const errores = [], ausentes = [];
  page.on('pageerror', e => errores.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/ERR_CERT|fonts\.g/.test(m.text())) errores.push(m.text()); });
  page.on('response', r => { if (r.url().startsWith(srv.url) && r.status() >= 400) ausentes.push(`${r.status()} ${r.url()}`); });
  const estado = () => page.evaluate(() => document.querySelector('.visor-3d').estado());
  const estadoTest = () => page.evaluate(() => document.querySelector('.visor-3d').estadoTest());
  try {
    await page.goto(srv.url + 'index.html', { waitUntil: 'networkidle' });
    await page.waitForSelector('.visor-3d[data-listo="1"]', { timeout: 120000 });
    const e0 = await estado();
    comprobar(e0.visibles === R.piezas.length - 2 && e0.capa === 3, 'entrada: todo menos la piel y la grasa, en la capa 3', { visibles: e0.visibles, capa: e0.capa });
    comprobar(e0.herramientas.includes('movimiento'), 'el botón Movimiento está', e0.herramientas);
    comprobar(!!(await page.$('.v3-marco' + (viewport.width >= 1024 ? '.v3-ancho' : ':not(.v3-ancho)'))), viewport.width >= 1024 ? 'panel lateral en pantalla ancha' : 'sin panel en el móvil');
    // Capas: hasta la 9 (huesos y cartílagos) y vuelta a la entrada
    await page.evaluate(() => document.querySelector('.visor-3d').preparar({ capa: 9 }));
    const e9 = await estado();
    comprobar(e9.capa === 9 && e9.visibles === 7, 'capa 9: 4 huesos y 3 cartílagos', { capa: e9.capa, visibles: e9.visibles });
    await page.evaluate(() => document.querySelector('.visor-3d').preparar({}));
    // Tejidos: solo huesos
    await page.evaluate(() => document.querySelector('.visor-3d').preparar({ sistemas: ['hueso', 'piel'] }));
    const eh = await estado();
    comprobar(eh.sistemas.join() === 'hueso,piel' && eh.visibles === 7, 'Tejidos: solo huesos', { sistemas: eh.sistemas, visibles: eh.visibles });
    await page.evaluate(s => document.querySelector('.visor-3d').preparar({ sistemas: s }), e0.sistemas);
    // Estructuras: elegir una pieza abre su ficha, sin enlaces externos (enlacesPieza vacío)
    if (viewport.width < 1024) await page.click('.v3-herr [data-v3-menu="lista"]');
    await page.fill('[data-v3-buscar] >> visible=true', 'cruzado anterior');
    await page.click('[data-v3-pieza="lca"] >> visible=true');
    await page.waitForTimeout(200);
    const ficha = await page.evaluate(() => { const f = document.querySelector('.v3-ficha'); return f ? { texto: f.textContent, enlaces: f.querySelectorAll('.anat a').length } : null; });
    comprobar(!!ficha && /cruzado anterior/i.test(ficha.texto) && ficha.enlaces === 0, 'ficha del LCA sin enlaces externos', ficha);
    await page.evaluate(() => document.querySelector('[data-v3="soltar"]')?.click());
    // Flexión a 90°: LCA más corto (azul) y LCP más largo (rojo), según Kono 2020
    await page.click('.v3-herr [data-v3="movimiento"]');
    await page.waitForSelector('#v3MovRango');
    await page.$eval('#v3MovRango', el => { el.value = 90; el.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.waitForTimeout(150);
    const f90 = await estado(), col = Object.fromEntries(f90.movimiento.tubos.map(t => [t.id, t.color]));
    comprobar(f90.movimiento.id === 'flexion' && col.lca === '#3b82f6' && col.lcp === '#ef4444', 'flexión a 90°: LCA azul y LCP rojo', col);
    // Un test con lesión: el cajón posterior, LCP roto, el deslizador acaba en 9,8 mm
    await page.evaluate(() => document.querySelector('.visor-3d').movimiento('cajon_posterior'));
    await page.waitForTimeout(150);
    await page.click('[data-v3-lesion="1"]');
    await page.waitForTimeout(150);
    const t = await estadoTest();
    comprobar(t && t.id === 'cajon_posterior' && t.lesion && t.rango[1] === 9.8, 'cajón posterior con el LCP roto (rango hasta 9,8 mm)', t);
    await page.click('[data-v3-lesion="0"]');
    await page.waitForTimeout(150);
    const s = await estadoTest();
    comprobar(s && !s.lesion, 'vuelta a la rodilla sana', s);
    // Licencia: el enlace del crédito resuelve a modelos/LICENCIA.txt
    const lic = await page.evaluate(() => document.querySelector('.v3-credito a')?.href);
    comprobar(lic === srv.url + 'modelos/LICENCIA.txt', 'el crédito enlaza la licencia de los modelos', lic);
  } catch (e) {
    comprobar(false, 'la pasada terminó', e.message);
  }
  comprobar(!errores.length, 'sin errores en la consola ni en la página', errores);
  comprobar(!ausentes.length, 'sin archivos que falten', ausentes);
  await context.close();
}

// El hombro (paso 2 y 2b, 2026-12-12; paso 3, 2026-12-13). Carga sin errores ni 404, entra en la capa 3 con todo lo de
// debajo a la vista (la piel y el tejido subcutáneo, apagados, como en la rodilla); Capas llega a la piel (capa 1: todo) y a
// los huesos y cartílagos (capa 9); el botón Movimiento entra en la elevación en el plano de la escápula, el deslizador
// llega a 130° (paso 3e; antes, 120°) y al salir el esqueleto vuelve al reposo.
async function pasadaHombro({ nombre, viewport, movil }) {
  const H = MODELOS_3D.hombro;
  console.log(`\nHombro, ${nombre} (${viewport.width} × ${viewport.height})`);
  const context = await browser.newContext({ viewport, hasTouch: movil, isMobile: movil });
  const page = await context.newPage();
  const errores = [], ausentes = [];
  page.on('pageerror', e => errores.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/ERR_CERT|fonts\.g/.test(m.text())) errores.push(m.text()); });
  page.on('response', r => { if (r.url().startsWith(srv.url) && r.status() >= 400) ausentes.push(`${r.status()} ${r.url()}`); });
  const estado = () => page.evaluate(() => document.querySelector('.visor-3d').estado());
  try {
    await page.goto(srv.url + 'index.html?region=hombro', { waitUntil: 'networkidle' });
    await page.waitForSelector('.visor-3d[data-listo="1"]', { timeout: 120000 });
    const e0 = await estado();
    const n3 = H.piezas.filter(p => p.capa >= 3).length;
    comprobar(e0.visibles === n3 && e0.capa === 3, `entrada: ${n3} piezas (sin piel ni subcutáneo), en la capa 3`, { visibles: e0.visibles, capa: e0.capa });
    comprobar(e0.herramientas.includes('movimiento'), 'con botón Movimiento', e0.herramientas);
    comprobar(/hombro derecho/.test(await page.textContent('h1')), 'el título dice hombro derecho');
    await page.evaluate(() => document.querySelector('.visor-3d').preparar({ capa: 1 }));
    const e1 = await estado();
    comprobar(e1.capa === 1 && e1.visibles === H.piezas.length, `capa 1: las ${H.piezas.length} piezas, con la piel`, { capa: e1.capa, visibles: e1.visibles });
    await page.evaluate(() => document.querySelector('.visor-3d').preparar({ capa: 9 }));
    const e9 = await estado(), n9 = H.piezas.filter(p => p.capa === 9).length;
    comprobar(e9.capa === 9 && e9.visibles === n9, `capa 9: ${n9} huesos y cartílagos costales y articulares`, { capa: e9.capa, visibles: e9.visibles });
    // Movimiento: entra, llega al final de su rango y sale
    await page.click('.v3-herr [data-v3="movimiento"]');
    await page.waitForTimeout(300);
    const m0 = await estado();
    comprobar(m0.movimiento?.id === 'elevacion_plano_escapular' && Math.round(m0.movimiento.angulo) === 14, 'Movimiento entra en la elevación en el plano de la escápula, a 14°', m0.movimiento);
    await page.evaluate(() => document.querySelector('.visor-3d').movimiento('elevacion_plano_escapular', 130));
    const m1 = await estado();
    comprobar(m1.movimiento?.angulo === 130, 'el deslizador llega a 130°', m1.movimiento?.angulo);
    // la flexión y la abducción coronal (paso 3c): entran y llegan a 130°
    for (const id of ['elevacion_flexion', 'elevacion_abduccion']) {
      await page.evaluate(id => document.querySelector('.visor-3d').movimiento(id, 130), id);
      const mf = await estado();
      comprobar(mf.movimiento?.id === id && mf.movimiento.angulo === 130, `${id} entra y llega a 130°`, mf.movimiento && [mf.movimiento.id, mf.movimiento.angulo]);
    }
    // las rotaciones (paso 4): entran, van de un extremo al otro y el valor dice externa o interna
    for (const [id, a, b] of [['rotacion_0', -60, 40], ['rotacion_90', 0, 80]]) {
      await page.evaluate(([id, a]) => document.querySelector('.visor-3d').movimiento(id, a), [id, a]);
      const ma = await estado();
      await page.evaluate(([id, b]) => document.querySelector('.visor-3d').movimiento(id, b), [id, b]);
      const mb = await estado(), texto = await page.textContent('#v3MovGrados');
      comprobar(ma.movimiento?.id === id && ma.movimiento.angulo === a && mb.movimiento.angulo === b && /ext\./.test(texto), `${id} entra, va de ${a} a ${b}° y dice «ext.»`, [ma.movimiento?.angulo, mb.movimiento?.angulo, texto]);
    }
    // cuántos sujetos hay detrás del valor: en el extremo, los que llegan; dentro, todos
    const suj = [80, 50].map(v => page.evaluate(v => { document.querySelector('.visor-3d').movimiento('rotacion_90', v); const r = document.querySelector('#v3MovRango'); r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); return document.querySelector('#v3MovSujetos').textContent; }, v)), [ext, dentro] = [await suj[0], await suj[1]];
    comprobar(/16 de 20 sujetos/.test(ext) && /los 20 sujetos/.test(dentro), 'el pie dice cuántos sujetos llegan a ese ángulo', [ext, dentro]);
    // el límite del modelo a la vista, y la leyenda sin escala de color (el hombro no la tiene)
    const pie = await page.textContent('.v3-mov-pie');
    await page.click('.v3-mov-sel');
    const ley = await page.evaluate(() => { const d = document.querySelector('.v3-mov-mas'); return { texto: d.textContent, escala: !!d.querySelector('.v3-mov-escala') }; });
    comprobar(/No indica pinzamiento/.test(pie) && /Límite del modelo:/.test(ley.texto) && /van sin color/.test(ley.texto) && !ley.escala, 'rotacion_90 dice el límite del troquíter en el pie y en la leyenda, sin escala de color', [pie, ley.escala]);
    await page.keyboard.press('Escape');
    const conFormas = await page.evaluate(() => document.querySelector('.visor-3d').formasHombro());
    comprobar(conFormas.includes('rodete_glenoideo') && conFormas.includes('capsula_glenohumeral'), 'el rodete (rígido) y la cápsula, con sus formas', conFormas.length);
    await page.click('.v3-herr [data-v3="movimiento"]');
    const m2 = await estado();
    comprobar(!m2.movimiento, 'un segundo toque sale del movimiento', m2.movimiento);
  } catch (e) {
    comprobar(false, 'la pasada terminó', e.message);
  }
  comprobar(!errores.length, 'sin errores en la consola ni en la página', errores);
  comprobar(!ausentes.length, 'sin archivos que falten', ausentes);
  await context.close();
}

const t0 = Date.now();
await pasada({ nombre: 'Móvil', viewport: { width: 390, height: 780 }, movil: true });
await pasada({ nombre: 'Ancho', viewport: { width: 1280, height: 800 }, movil: false });
await pasadaHombro({ nombre: 'móvil', viewport: { width: 390, height: 780 }, movil: true });
await pasadaHombro({ nombre: 'ancho', viewport: { width: 1280, height: 800 }, movil: false });
await browser.close(); await srv.cerrar();
console.log(`\n${fallos.length ? '✗ ' + fallos.length + ' fallos' : '✓ smoke bien'} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
if (fallos.length) { console.error(fallos.join('\n')); process.exit(1); }
