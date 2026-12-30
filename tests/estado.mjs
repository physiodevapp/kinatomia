#!/usr/bin/env node
// El estado en la dirección (Kinema 3B, paso 1), en index.html con Chromium: node tests/estado.mjs [--rapida] [--solo=412|1440]
// Con la rodilla a 60, 90 y 120°, en móvil y ordenador, cada vientre del cuádriceps elegido con piezas ocultas y luego
// aislado: tras recargar y tras salir a otra página y volver atrás, el mismo estado() y la misma imagen. Y que una
// dirección mal escrita, un movimiento que no carga, un enlace en la misma pestaña, un test con lesión y el hombro van bien.
// --rapida (la CI): cada vientre con un solo ángulo por tamaño.
import { servir, cargarChromium } from './servidor.mjs';
import { fileURLToPath } from 'node:url';

const SOLO = process.argv.find(a => a.startsWith('--solo='))?.slice(7);   // solo un tamaño: 412 o 1440
const RAPIDA = process.argv.includes('--rapida');
const srv = await servir(fileURLToPath(new URL('..', import.meta.url)));
const browser = await (await cargarChromium()).launch();
const fallos = [];
const comprobar = (ok, que, detalle) => { console.log(`  ${ok ? '✓' : '✗'} ${que}`); if (!ok) fallos.push(que + (detalle ? ': ' + JSON.stringify(detalle) : '')); };
const MOVIL = { width: 412, height: 915 }, ORDENADOR = { width: 1440, height: 900 };

async function abrir(viewport) {
  const movil = viewport === MOVIL, context = await browser.newContext({ viewport, hasTouch: movil, isMobile: movil });
  await context.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const page = await context.newPage(), errores = [];
  page.on('pageerror', e => errores.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) errores.push(m.text()); });
  const listo = () => page.waitForSelector('.visor-3d[data-listo="1"]', { timeout: 60000 });
  return { page, context, errores, listo, ir: async h => { await page.goto(srv.url + 'index.html' + h); await listo(); } };
}
// Todo lo que dice el visor de sí mismo (también el color y el largo de cada ligamento), sin lo que no se guarda: el menú
// abierto y el último toque. `v` va suelta para poder leerlo y salir en el mismo instante.
const LEER = `(() => { const { menu, toque, ...e } = document.querySelector('.visor-3d').estado(); return JSON.stringify(e); })()`;
// El dibujo del modelo, sin la interfaz de encima (que se desvanece y anima).
async function imagen(page) {
  const hoja = await page.addStyleTag({ content: '.v3-herr, .v3-pop, .v3-pie, .v3-panel { visibility: hidden !important; }' });
  await page.evaluate(() => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok))));
  const png = await page.locator('.visor-3d canvas').screenshot(); await hoja.evaluate(x => x.remove());
  return png.toString('base64');
}
// Fracción de píxeles que cambian de forma visible (más de 8 de 255 en algún color)
const distinta = (page, a, b) => a === b ? 0 : page.evaluate(async ([a, b]) => {
  const px = async t => { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + t)).blob()), c = new OffscreenCanvas(i.width, i.height).getContext('2d'); c.drawImage(i, 0, 0); return c.getImageData(0, 0, i.width, i.height).data; };
  const [x, y] = [await px(a), await px(b)]; if (x.length !== y.length) return 1;
  let n = 0; for (let i = 0; i < x.length; i += 4) if ([0, 1, 2].some(k => Math.abs(x[i + k] - y[i + k]) > 8)) n++;
  return n / (x.length / 4);
}, [a, b]);

const elegirDeLista = async (page, nombre, id) => {
  if (await page.isVisible('.v3-herr [data-v3-menu="lista"]')) await page.click('.v3-herr [data-v3-menu="lista"]');
  await page.fill('[data-v3-buscar] >> visible=true', nombre);
  await page.click(`[data-v3-pieza="${id}"] >> visible=true`);
};
const girar = async (page, dx, dy) => {
  const r = await page.locator('.visor-3d canvas').boundingBox(), x = r.x + 24, y = r.y + r.height * 0.3;   // el borde: fondo, no pieza
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx, y + dy, { steps: 4 }); await page.mouse.up();
};

// Girar y recargar en la misma tarea de la página: sin dejar pasar ni un temporizador entre soltar y salir.
const GIRAR_Y_RECARGAR = `(() => {
  const l = document.querySelector('.visor-3d canvas'), r = l.getBoundingClientRect(), x = r.x + 24, y = r.y + r.height * 0.3;
  l.setPointerCapture = l.releasePointerCapture = () => {};   // el puntero es de mentira y no se puede capturar
  const toca = (tipo, x, y, buttons) => l.dispatchEvent(new PointerEvent(tipo, { bubbles: true, pointerId: 1, pointerType: 'mouse', isPrimary: true, clientX: x, clientY: y, button: 0, buttons }));
  toca('pointerdown', x, y, 1); toca('pointermove', x + 40, y + 15, 1); toca('pointerup', x + 40, y + 15, 0);
  const e = ${LEER}; window.vieja = 1; location.reload(); return e; })()`;

const irYVolver = async page => { await page.goto(srv.url + 'modelos/LICENCIA.txt'); await page.goBack({ waitUntil: 'commit' }); };
const diferencia = (a, b) => { const y = JSON.parse(b); return Object.entries(JSON.parse(a)).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(y[k])).map(([k, v]) => `${k} ${JSON.stringify(v)} → ${JSON.stringify(y[k])}`.slice(0, 200)).join('; '); };

const VIENTRES = [['recto_femoral', 'Recto femoral'], ['vasto_lateral', 'Vasto lateral'], ['vasto_medial', 'Vasto medial'], ['vasto_intermedio', 'Vasto intermedio']];
async function caso(viewport, angulo, [id, nombre]) {
  const que = `${viewport.width} × ${viewport.height}, ${angulo}°, ${nombre.toLowerCase()}`, { page, context, errores, listo, ir } = await abrir(viewport);
  const mal = [];
  const vuelta = async (paso, salir) => {
    await girar(page, 40, 15); await page.waitForTimeout(50);
    const antes = await page.evaluate(LEER), a = await imagen(page), h = page.url();
    await (salir ? irYVolver(page) : page.reload()); await listo();
    const luego = await page.evaluate(LEER);
    if (luego !== antes) mal.push(`${paso}: ${diferencia(antes, luego)}`);
    if (page.url() !== h) mal.push(`${paso}: la dirección cambia`);
    const d = await distinta(page, a, await imagen(page)); if (d > 0.0005) mal.push(`${paso}: cambia el ${(d * 100).toFixed(2)} % de la imagen`);
  };
  try {
    await ir('');
    await page.click('.v3-herr [data-v3="movimiento"]'); await page.waitForSelector('#v3MovRango');
    await page.$eval('#v3MovRango', (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }, angulo);
    // Dos piezas ocultas: la fascia y otro vientre
    const otro = VIENTRES.find(v => v[0] !== id);
    for (const [i, n] of [['fascia_lata', 'Fascia lata'], otro]) { await elegirDeLista(page, n, i); await page.click('[data-v3="ocultar"] >> visible=true'); }
    await elegirDeLista(page, nombre, id);
    await vuelta('con piezas ocultas, recargar', false);
    await page.click('[data-v3="aislar"] >> visible=true');
    await vuelta('aislado, salir y volver', true);
    const e = JSON.parse(await page.evaluate(LEER));
    if (!(e.aislada === id && e.elegida === id && e.movimiento?.angulo === angulo && e.ocultas.join() === `fascia_lata,${otro[0]}`)) mal.push('no es lo que se preparó: ' + JSON.stringify([e.aislada, e.elegida, e.movimiento?.angulo, e.ocultas]));
  } catch (e) { mal.push(e.message.split('\n')[0]); }
  if (errores.length) mal.push('errores: ' + errores.join(' | '));
  comprobar(!mal.length, que, mal); await context.close();
}

async function varios(viewport) {
  const nombre = viewport === MOVIL ? 'móvil' : 'ordenador', { page, context, errores, listo, ir } = await abrir(viewport);
  const lee = async () => JSON.parse(await page.evaluate(LEER)), igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  try {
    await ir(''); await page.waitForTimeout(600);
    const entrada = await lee(), largo = await page.evaluate(() => history.length);
    comprobar(page.url() === srv.url + 'index.html', `${nombre}: al abrir, la dirección se queda limpia`, page.url());
    // Un test con lesión, una vista fija, un tejido apagado, «Solo esta» y el hueso a mano
    await page.evaluate(() => document.querySelector('.visor-3d').movimiento('cajon_posterior')); await page.click('[data-v3-lesion="1"]'); await page.click('[data-v3="hueso"]');
    await page.evaluate(() => document.querySelector('.visor-3d').preparar({ capa: 6, soloCapa: true, vista: 'posterior', sistemas: ['hueso', 'articular', 'musculo', 'piel'] }));
    await page.waitForTimeout(600);
    const test = await lee(), enlace = new URL(page.url()).hash;
    comprobar(await page.evaluate(() => history.length) === largo, `${nombre}: no añade entradas al historial`);
    await page.reload(); await listo();
    comprobar(igual(await lee(), test) && test.movimiento.piezasRotas !== undefined && test.vista === 'posterior', `${nombre}: test con lesión, vista fija, tejidos y «Solo esta», tras recargar`, [test, await lee()]);
    // Salir en el mismo instante en que se suelta el dedo o se toca un botón: no se pierde lo último
    for (const [que, sale, gesto] of [['girar y recargar', 'location.reload()', () => girar(page, 40, 15)], ['tocar «Hueso» y seguir un enlace', `location.href = '${srv.url}modelos/LICENCIA.txt'`, () => page.click('[data-v3="hueso"]')]]) {
      const antes = await page.evaluate(LEER); await gesto();
      const fin = await page.evaluate(`(() => { const e = ${LEER}; window.vieja = 1; ${sale}; return e; })()`);
      if (sale.includes('href')) { await page.waitForURL('**/LICENCIA.txt'); await page.goBack({ waitUntil: 'commit' }); } else await page.waitForFunction(() => !window.vieja);
      await listo(); const luego = await page.evaluate(LEER);
      comprobar(fin !== antes && luego === fin, `${nombre}: ${que} en el mismo instante`, diferencia(fin, luego) || 'el gesto no cambia nada');
    }
    { const antes = await page.evaluate(LEER), fin = await page.evaluate(GIRAR_Y_RECARGAR); await page.waitForFunction(() => !window.vieja); await listo();
      const luego = await page.evaluate(LEER); comprobar(fin !== antes && luego === fin, `${nombre}: girar y recargar sin esperar nada`, diferencia(fin, luego) || 'el gesto no cambia nada'); }
    // Salir del movimiento y recargar
    await page.click('.v3-herr [data-v3="movimiento"]'); await page.waitForTimeout(500);
    const fuera = await lee(); await page.reload(); await listo();
    comprobar(!fuera.movimiento && igual(await lee(), fuera), `${nombre}: sin movimiento, tras recargar`);
    // Otro enlace pegado en la misma pestaña (no recarga la página)
    await page.evaluate(h => { window.misma = 1; location.hash = h; }, enlace); await page.waitForTimeout(700);
    comprobar(await page.evaluate(() => window.misma === 1) && igual(await lee(), test) && new URL(page.url()).hash === enlace, `${nombre}: un enlace en la misma pestaña`, [test, await lee()]);
    await page.evaluate(() => { location.hash = '#v=9&region=rodilla'; }); await page.waitForTimeout(500);
    comprobar(igual(await lee(), test), `${nombre}: uno malo en la misma pestaña no cambia nada`);
    // Atrás hasta la dirección limpia: la rodilla de entrada, como al recargarla; adelante, otra vez el enlace
    const suelto = '#' + new URLSearchParams(enlace.slice(1)).toString().replace(/%2C/g, ',').replace(/&(mov|valor|lesion|hueso)=[^&]*/g, '');
    await page.goto('about:blank'); await ir(''); await page.evaluate(h => { location.hash = h; }, enlace); await page.waitForTimeout(700);
    const puesto = igual(await lee(), test); await page.goBack(); await page.waitForTimeout(700);
    comprobar(puesto && igual({ ...await lee(), ayuda: 0 }, { ...entrada, ayuda: 0 }) && page.url() === srv.url + 'index.html', `${nombre}: atrás hasta la dirección limpia, como al abrir`, [puesto, page.url(), diferencia(JSON.stringify(entrada), await page.evaluate(LEER))]);
    await page.goForward(); await page.waitForTimeout(700);
    comprobar(igual(await lee(), test), `${nombre}: y adelante, el enlace`);
    // Mientras el movimiento se carga llega otra dirección: queda la última, con la página abierta y también al abrirla
    for (const abierta of [true, false]) {
      let soltar, pedido; const sigue = new Promise(ok => { soltar = ok; }), llega = new Promise(ok => { pedido = ok; });
      const lenta = async r => { pedido(); await sigue; await r.continue(); };
      await page.goto('about:blank'); await page.route('**/rodilla-inserciones.json', lenta);
      if (abierta) { await ir(suelto); await page.evaluate(h => { location.hash = h; }, enlace); } else await page.goto(srv.url + 'index.html' + enlace);
      await llega;
      if (abierta) await page.goBack(); else await page.evaluate(h => { location.hash = h; }, suelto);
      await page.waitForTimeout(200); soltar(); await listo(); await page.waitForTimeout(700); await page.unroute('**/rodilla-inserciones.json', lenta);
      const e = await lee();
      comprobar(!e.movimiento && igual(e.camara, test.camara) && new URL(page.url()).hash === suelto, `${nombre}: otra dirección mientras carga ${abierta ? 'el movimiento' : 'la página'}, queda la última`, [e.movimiento?.id, new URL(page.url()).hash]);
    }
    // Direcciones que no valen: abre como siempre y no se toca la dirección hasta que se cambie algo
    for (const [que, h] of [['de otra versión', enlace.replace('v=1', 'v=2')], ['mal escrita', enlace.replace('capa=6', 'capa=60')], ['cortada', enlace.slice(0, -30)], ['de otra región', enlace.replace('rodilla', 'hombro')], ['sin sentido', '#%E0%A4%A&=&&v']]) {
      await page.goto('about:blank'); await ir(h); await page.waitForTimeout(500);
      const e = await lee();
      comprobar(igual(e, entrada) && page.url() === srv.url + 'index.html' + h, `${nombre}: dirección ${que}, abre como siempre`, [page.url()]);
    }
    // Cámara absurda pero bien escrita: el visor la acota
    await page.goto('about:blank'); await ir(enlace.replace(/camara=[^&]+/, 'camara=9,9,9').replace(/objetivo=[^&]+/, 'objetivo=-9,-9,-9'));
    const lejos = await lee(); comprobar(lejos.distancia < 3 && lejos.objetivo.every(x => Math.abs(x) < 1), `${nombre}: una cámara absurda se acota`, [lejos.distancia, lejos.objetivo]);
    // El movimiento no se puede cargar: lo demás sí
    await context.route('**/rodilla-inserciones.json', r => r.abort()); await page.goto('about:blank'); await ir(enlace);
    const sin = await lee(); comprobar(!sin.movimiento && sin.capa === 6 && sin.soloCapa && igual(sin.camara, test.camara) && new URL(page.url()).hash === enlace, `${nombre}: si el movimiento no carga, queda lo demás y la dirección`, [sin.capa, sin.camara]);
    // El hombro, con su región
    await page.goto('about:blank'); await ir('?region=hombro');
    await page.evaluate(() => document.querySelector('.visor-3d').movimiento('rotacion_0', -35)); await elegirDeLista(page, 'Subescapular', 'subescapular'); await page.waitForTimeout(600);
    const hombro = await lee(); await page.reload(); await listo();
    comprobar(hombro.movimiento.angulo === -35 && hombro.elegida === 'subescapular' && igual(await lee(), hombro), `${nombre}: el hombro, tras recargar`, [hombro.elegida]);
  } catch (e) { comprobar(false, `${nombre}: la pasada terminó`, e.message); }
  comprobar(!errores.length, `${nombre}: sin errores en la consola ni en la página`, errores);
  await context.close();
}

const t0 = Date.now(), tareas = [];
for (const viewport of [MOVIL, ORDENADOR].filter(v => !SOLO || v.width === +SOLO)) {
  tareas.push(() => varios(viewport));
  VIENTRES.forEach((v, i) => [60, 90, 120].forEach((a, j) => { if (!RAPIDA || (i + (viewport === MOVIL ? 0 : 1)) % 3 === j) tareas.push(() => caso(viewport, a, v)); }));
}
await Promise.all([1, 2, 3, 4].map(async () => { while (tareas.length) await tareas.shift()(); }));
await browser.close(); await srv.cerrar();
console.log(`\n${fallos.length ? '✗ ' + fallos.length + ' fallos' : '✓ estado en la dirección, bien'} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
if (fallos.length) { console.error(fallos.join('\n').slice(0, 6000)); process.exit(1); }
