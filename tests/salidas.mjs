#!/usr/bin/env node
// Las dos salidas de la rodilla (salidas.js; Kinema 3B, paso 1), en index.html con Chromium:
//   node tests/salidas.mjs [--rapida] [--solo=412|1440] [--biokinema=<carpeta> --radiostasis=<carpeta dist>] [--web] [--capturas=<carpeta>]
// Con la rodilla a 60, 90 y 120° y cada vientre elegido, en móvil y ordenador: ir a los dos destinos, volver y recargar
// deja el mismo estado(), la misma dirección y el visor en su sitio. Y los fallos: sin red, sin respuesta, otro paso,
// pestaña bloqueada, un enlace que no vale y el movimiento que no carga; el modo oscuro, el hombro y el historial.
// Los destinos, en sus direcciones de verdad: de mentira por defecto (la CI), copias locales con las carpetas o, con
// --web, los publicados. --rapida: cada vientre con un solo ángulo por tamaño. --capturas: solo lo que se captura.
import { servir, cargarChromium } from './servidor.mjs';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import { DESTINOS, TEXTOS, VIENTRES } from '../salidas.js';

const arg = n => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const SOLO = arg('solo'), CAPTURAS = arg('capturas'), RAPIDA = process.argv.includes('--rapida'), WEB = process.argv.includes('--web');
const COPIAS = { musculo: arg('biokinema'), organismo: arg('radiostasis') }, REAL = WEB || !!(COPIAS.musculo && COPIAS.organismo);
const srv = await servir(fileURLToPath(new URL('..', import.meta.url)));
const browser = await (await cargarChromium()).launch();
const fallos = [];
const comprobar = (ok, que, detalle) => { console.log(`  ${ok ? '✓' : '✗'} ${que}`); if (!ok) fallos.push(que + (detalle === undefined ? '' : ': ' + JSON.stringify(detalle))); };
const MOVIL = { width: 412, height: 915 }, ORDENADOR = { width: 1440, height: 900 };

// Los destinos de mentira: lo justo del contrato de BioKinema (docs/visor.md) y una página que no puede ver a quien la abre.
const IMITACION = {
  musculo: `<!doctype html><button class="sig">Siguiente</button><p id="n"></p><script>
    let paso = +location.hash.split('/')[1]; const di = m => parent.postMessage(m, '*');
    const ir = n => { paso = n; document.getElementById('n').textContent = 'Paso ' + n; di({ tipo: 'biokinema:paso', proceso: location.hash.slice(1).split('/')[0], paso, pasos: 6 }); };
    document.querySelector('.sig').onclick = () => ir(paso + 1); addEventListener('message', e => { if (e.data.tipo === 'biokinema:ir') ir(e.data.paso); });
    di({ tipo: 'biokinema:altura', altura: 700 }); ir(paso);</script>`,
  organismo: '<!doctype html><title>radiostasis</title><p>Fuerza moderada</p>' };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
async function destinos(context) {
  if (WEB) return;
  for (const k of ['musculo', 'organismo']) await context.route(new URL(DESTINOS[k]).origin + '/**', r => {
    if (!COPIAS[k]) return r.fulfill({ contentType: 'text/html', body: IMITACION[k] });
    const f = path.join(COPIAS[k], decodeURIComponent(new URL(r.request().url()).pathname).replace(/\/$/, '/index.html'));
    return fs.existsSync(f) ? r.fulfill({ path: f, contentType: MIME[path.extname(f)] }) : r.fulfill({ status: 404, body: '' });
  });
}
async function abrir(viewport, opciones = {}) {
  const movil = viewport === MOVIL, context = await browser.newContext({ viewport, hasTouch: movil, isMobile: movil, serviceWorkers: WEB ? 'allow' : 'block', deviceScaleFactor: CAPTURAS ? 2 : 1, ...opciones });
  if (!CAPTURAS && !WEB) await context.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await destinos(context); context.setDefaultTimeout(20000);
  const page = await context.newPage(), errores = [];
  context.on('page', p => p.on('pageerror', e => errores.push('otra pestaña: ' + e.message)));
  page.on('pageerror', e => errores.push(e.message));
  const listo = () => page.waitForSelector('.visor-3d[data-listo="1"]', { timeout: 60000 }).then(() => page.waitForSelector('#salidas'));
  return { page, context, errores, listo, tocar: s => movil ? page.tap(s) : page.click(s), ir: async h => { await page.goto('about:blank'); await page.goto(srv.url + 'index.html' + h); await listo(); } };
}
const enlace = (id, angulo, { ocultas = `fascia_lata,${VIENTRES.find(v => v !== id)}`, aislada = '', camara = '-0.587775,-0.044685,-0.039455' } = {}) =>
  `#region=rodilla&lado=derecha&capa=4&tejidos=hueso,articular,musculo,neurovascular&ocultas=${ocultas}${aislada && '&aislada=' + aislada}&elegida=${id}&mov=flexion&valor=${angulo}&camara=${camara}&objetivo=0.00977,-0.044685,-0.039455&v=1`;
// Todo lo que dice el visor de sí mismo, la dirección y dónde está el visor en la página.
const FOTO = `(() => { const c = document.querySelector('.visor-3d'), { menu, toque, ...e } = c.estado(), r = c.getBoundingClientRect(); return JSON.stringify([e, location.hash, [r.x, r.y + scrollY, r.width, r.height]]); })()`;
const paso = (page, n) => page.waitForFunction(n => document.querySelector('#salSobre').textContent.includes(`Paso ${n} de 6`), n);
const cerrada = page => page.waitForFunction(() => !document.querySelector('#salPanel').open && !document.querySelector('#salMarco iframe') && !history.state?.salida);
const captura = async (page, nombre, v) => { if (!CAPTURAS) return; await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(300); await page.screenshot({ path: path.join(CAPTURAS, `${nombre}-${v.width}.png`) }); };
const mover = page => page.evaluate(() => { const l = document.querySelector('.visor-3d canvas'), r = l.getBoundingClientRect(), x = r.x + 24, y = r.y + r.height * 0.06;   // la esquina: sin pieza debajo (un hueso cogido mueve la rodilla)
  l.setPointerCapture = l.releasePointerCapture = () => {};
  const t = (tipo, x, y, buttons) => l.dispatchEvent(new PointerEvent(tipo, { bubbles: true, pointerId: 1, pointerType: 'mouse', isPrimary: true, clientX: x, clientY: y, button: 0, buttons }));
  t('pointerdown', x, y, 1); t('pointermove', x + 40, y + 15, 1); t('pointerup', x + 40, y + 15, 0); });

async function organismo(p) {
  const [otra] = await Promise.all([p.page.waitForEvent('popup'), p.tocar('#salAccion button')]);
  await otra.waitForURL(DESTINOS.organismo, { waitUntil: 'load' });
  if (REAL) await otra.waitForFunction(() => document.body.textContent.includes('Fuerza moderada') && document.body.innerText.includes('PAM ↑'));
  return [otra, await otra.evaluate(() => window.opener === null)];
}

async function caso(viewport, angulo, id) {
  const que = `${viewport.width} × ${viewport.height}, ${angulo}°, ${id.replace('_', ' ')}`, p = await abrir(viewport), { page } = p, mal = [], muestra = angulo === 90;
  const exige = (ok, texto) => { if (!ok) mal.push(texto); };
  try {
    await p.ir(enlace(id, angulo, angulo === 120 ? { aislada: id } : {})); await page.waitForSelector('#salRutas:visible');
    await mover(page);   // la cámara, donde la deja quien la mueve
    const antes = await page.evaluate(FOTO), igual = async cuando => { const x = await page.evaluate(FOTO); exige(x === antes, `cambia ${cuando}: ${x}`); };
    const frase = await page.innerText('#salPostura'); exige(frase.startsWith(`Rodilla a ${angulo}°, como en una sentadilla.`), 'la frase: ' + frase);
    if (muestra && id === 'vasto_lateral') await captura(page, 'rodilla', viewport);
    await p.tocar('#salMusculo');
    const aviso = await page.innerText('#salDetalle');
    exige(/Esta animación es del corazón/.test(aviso) && /recto femoral cruza la rodilla y la cadera/i.test(aviso) === (id === 'recto_femoral') && /este vasto se acorta/.test(aviso) === (id !== 'recto_femoral'), 'el aviso: ' + aviso);
    if (muestra && /lateral|recto/.test(id)) await captura(page, `aviso-${id}`, viewport);
    await p.tocar('#salAccion button'); await paso(page, 3);
    exige(await page.getAttribute('#salMarco iframe', 'src') === DESTINOS.musculo, 'la dirección de BioKinema');
    if (muestra && id === 'vasto_lateral') await captura(page, 'musculo', viewport);
    const sig = page.frameLocator('#salMarco iframe').locator('.sig');
    await sig.click(); await paso(page, 4);
    exige(/recto femoral no se acorta/.test(await page.innerText('#salDetalle')) === (id === 'recto_femoral'), 'el texto del paso 4');
    await sig.click(); await paso(page, 5); await p.tocar('#salAccion button'); await paso(page, 3);
    if (angulo === 60) await page.goBack(); else await p.tocar('#salVolver');
    await cerrada(page); await igual('al volver del músculo');
    exige(await page.evaluate(() => document.activeElement.id) === 'salMusculo', 'el foco, al volver del músculo');
    await p.tocar('#salOrganismo');
    exige(/El ángulo de la rodilla no cambia estos valores/.test(await page.innerText('#salDetalle')), 'el aviso del organismo');
    if (muestra && id === 'vasto_lateral') await captura(page, 'aviso-organismo', viewport);
    const [otra, suelta] = await organismo(p); exige(suelta, 'la pestaña ve a la que la abre');
    if (muestra && id === 'vasto_lateral') await captura(otra, 'organismo', viewport);
    await otra.close(); await page.bringToFront(); await cerrada(page); await igual('al volver del organismo');
    exige(/¿No se abrió\?/.test(await page.innerText('#salOrganismo')), 'ofrece reintentar');
    await page.reload(); await p.listo(); await page.waitForSelector('#salRutas:visible'); await igual('al recargar');
  } catch (e) { mal.push(e.message.split('\n')[0]); }
  if (p.errores.length) mal.push('errores: ' + p.errores.join(' | '));
  comprobar(!mal.length, que, mal); await p.context.close();
}

// Cada fallo, con la rodilla igual antes y después.
async function conFallos(viewport) {
  const nombre = viewport === MOVIL ? 'móvil' : 'ordenador', p = await abrir(viewport), { page, context } = p, titulo = () => page.innerText('#salTitulo');
  try {
    await p.ir(enlace('vasto_medial', 90)); await page.waitForSelector('#salRutas:visible');
    const antes = await page.evaluate(FOTO), igual = async () => await page.evaluate(FOTO) === antes;
    const espera = t => page.waitForFunction(t => document.querySelector('#salTitulo').textContent === t, t);
    const NO_BIO = TEXTOS.fallo('musculo').titulo, NO_RADIO = TEXTOS.fallo('organismo').titulo, NO_PESTANA = TEXTOS.fallo('pestana').titulo;
    // Sin red, los dos; vuelve la red y se reintenta
    await context.setOffline(true);
    await p.tocar('#salOrganismo'); await p.tocar('#salAccion button'); await espera(NO_RADIO); const paginas = context.pages().length;
    await context.setOffline(false); const [otra] = await organismo(p); await otra.close(); await page.bringToFront(); await cerrada(page);
    comprobar(paginas === 1 && await igual(), `${nombre}: Radiostasis sin red, aviso y reintento`);
    await context.setOffline(true); await p.tocar('#salMusculo'); await p.tocar('#salAccion button'); await espera(NO_BIO);
    const alerta = await page.innerText('#salDetalle [role="alert"]');
    await context.setOffline(false); await p.tocar('#salAccion button'); await paso(page, 3); await p.tocar('#salVolver'); await cerrada(page);
    comprobar(/Comprueba la conexión/.test(alerta) && /misma posición/.test(alerta) && await igual(), `${nombre}: BioKinema sin red, aviso y reintento`, alerta);
    // La pestaña bloqueada
    await page.evaluate(() => { window.abrirDeVerdad = window.open; window.open = () => null; });
    await p.tocar('#salOrganismo'); await p.tocar('#salAccion button'); await espera(NO_PESTANA);
    await page.evaluate(() => { window.open = window.abrirDeVerdad; }); const [ya] = await organismo(p); await ya.close(); await page.bringToFront(); await cerrada(page);
    comprobar(await igual(), `${nombre}: pestaña bloqueada, aviso y reintento`);
    // Hay red, pero BioKinema no responde, no se puede cargar, va a otro paso, o quien habla no es BioKinema
    const bio = new URL(DESTINOS.musculo).origin + '/**', di = (proceso, n) => `<script>parent.postMessage({ tipo: 'biokinema:paso', proceso: '${proceso}', paso: ${n}, pasos: 6 }, '*')</script>`;
    for (const [que, r, t] of [['no responde en 10 s', r => r.fulfill({ contentType: 'text/html', body: '<p>nada</p>' }), 9500], ['no se puede cargar', r => r.abort(), 9500],
      ['abre otro proceso', r => r.fulfill({ contentType: 'text/html', body: di('otro', 3) }), 9500], ['abre otro paso', r => r.fulfill({ contentType: 'text/html', body: di('contraccion-sarcomero', 1) }), 0]]) {
      await context.route(bio, r); await p.tocar('#salMusculo'); const t0 = Date.now(); await p.tocar('#salAccion button');
      await page.waitForSelector('#salMarco iframe').catch(() => {});
      await page.evaluate(m => window.postMessage(m, '*'), { tipo: 'biokinema:paso', proceso: 'contraccion-sarcomero', paso: 3, pasos: 6 });   // de esta misma página: no vale
      await espera(NO_BIO); const tardo = Date.now() - t0; await context.unroute(bio, r);
      await p.tocar('#salVolver'); await cerrada(page);
      comprobar(tardo >= t && await igual(), `${nombre}: BioKinema ${que}`, tardo);
    }
  } catch (e) { comprobar(false, `${nombre}: la pasada de los fallos terminó`, [e.message.split('\n')[0], await titulo().catch(() => '')]); }
  comprobar(!p.errores.length, `${nombre}: sin errores en los fallos`, p.errores); await context.close();
}

async function varios(viewport) {
  const nombre = viewport === MOVIL ? 'móvil' : 'ordenador', p = await abrir(viewport), { page, context } = p, hay = () => page.isVisible('#salRutas');
  const angulo = v => page.$eval('#v3MovRango', (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }, v)
    .then(() => page.waitForFunction(v => new URLSearchParams(location.hash.slice(1)).get('valor') === String(v), v));
  try {
    // Al abrir: como siempre, con la pista y sin botones; el visor, con el tamaño de la hoja del visor
    await p.ir('');
    const alto = Math.min(760, viewport.height - 150);
    comprobar(!await hay() && await page.isVisible('#salPista') && !await page.isVisible('#salAlerta') && page.url() === srv.url + 'index.html', `${nombre}: al abrir, sin botones ni avisos`);
    comprobar(JSON.parse(await page.evaluate(FOTO))[2].slice(1).join() === `56,${viewport === MOVIL ? 412 : 1060},${alto}`, `${nombre}: el visor, en su sitio y con su tamaño`, JSON.parse(await page.evaluate(FOTO))[2]);
    await p.ir(enlace('vasto_lateral', 90)); await page.waitForSelector('#salRutas:visible');
    const cajas = await page.$$eval('.sal-ruta', bs => bs.map(b => { const r = b.getBoundingClientRect(); return [r.top, r.bottom, r.height, r.width]; }));
    comprobar(cajas.every(([a, b, h, w]) => a >= 56 + alto && b <= viewport.height && h >= 44 && w >= 44) && await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${nombre}: los botones, debajo del visor y a la vista`, cajas);
    // Cuándo salen: a 0° no, con otra pieza no, fuera de la flexión no
    await angulo(0); const cero = await hay(); await angulo(35); const treinta = await page.innerText('#salPostura');
    await page.evaluate(() => document.querySelector('.visor-3d').movimiento('cajon_posterior')); await page.waitForFunction(() => location.hash.includes('mov=cajon_posterior')); const test = await hay();
    await page.evaluate(h => { location.hash = h; }, enlace('vasto_lateral', 90).replace('elegida=vasto_lateral', 'elegida=semitendinoso')); await page.waitForFunction(() => document.querySelector('.visor-3d').estado().elegida === 'semitendinoso' && window.visor.estadoActual());
    comprobar(!cero && /Rodilla a 35°/.test(treinta) && !test && !await hay(), `${nombre}: a 0°, en un test o con otra pieza, no salen`, [cero, treinta, test, await hay()]);
    // Escape, y dos idas seguidas: una entrada en el historial como mucho, y Adelante no la vuelve a abrir
    await p.ir(enlace('vasto_lateral', 90)); await page.waitForSelector('#salRutas:visible'); const n = await page.evaluate(() => history.length), antes = await page.evaluate(FOTO);
    for (const b of ['#salMusculo', '#salOrganismo']) { await p.tocar(b); await page.keyboard.press('Escape'); await cerrada(page); }
    const m = await page.evaluate(() => history.length); await page.goForward(); await page.waitForTimeout(200);
    comprobar(m <= n + 1 && !await page.evaluate(() => document.querySelector('#salPanel').open || !!history.state?.salida) && await page.evaluate(FOTO) === antes, `${nombre}: Escape, y el historial no crece`, [n, m]);
    // Recargar con la ventana abierta: la rodilla, sin ventana. Otro enlace con la ventana abierta: se cierra y queda el enlace
    await p.tocar('#salMusculo'); await page.reload(); await p.listo(); await page.waitForSelector('#salRutas:visible');
    comprobar(!await page.evaluate(() => document.querySelector('#salPanel').open) && await page.evaluate(FOTO) === antes, `${nombre}: recargar con la ventana abierta`);
    await p.tocar('#salMusculo'); await page.evaluate(h => { location.hash = h; }, enlace('vasto_medial', 60)); await page.waitForFunction(() => /a 60°/.test(document.querySelector('#salPostura').textContent));
    comprobar(!await page.evaluate(() => document.querySelector('#salPanel').open), `${nombre}: otro enlace con la ventana abierta`);
    // Enlaces que no valen: se dice, y ni se aplica nada ni cambia lo que se ve
    const estado = () => page.evaluate(() => { const { menu, toque, ...e } = document.querySelector('.visor-3d').estado(); return JSON.stringify(e); }), previo = await estado();
    await page.evaluate(() => { location.hash = '#region=rodilla&v=99'; }); await page.waitForSelector('#salAlerta:visible');
    comprobar(await page.innerText('#salAlerta span') === TEXTOS.enlaceEnUso && await estado() === previo && await hay(), `${nombre}: un enlace que no vale, con la página abierta`);
    await p.tocar('#salAlerta button'); const cerrado = !await page.isVisible('#salAlerta');
    await p.ir(enlace('vasto_lateral', 90).slice(0, -20)); await page.waitForSelector('#salAlerta:visible');
    comprobar(cerrado && await page.innerText('#salAlerta span') === TEXTOS.enlaceAlAbrir && !await hay(), `${nombre}: un enlace cortado, al abrir`);
    // El movimiento no se puede cargar: sin botones, y se dice, al abrir y con la página abierta
    await context.route('**/rodilla-inserciones.json', r => r.abort()); await p.ir(enlace('vasto_lateral', 90)); await page.waitForSelector('#salAlerta:visible');
    const alAbrir = await page.innerText('#salAlerta span'); await p.ir(''); await page.evaluate(h => { location.hash = h; }, enlace('vasto_lateral', 90)); await page.waitForSelector('#salAlerta:visible');
    comprobar([alAbrir, await page.innerText('#salAlerta span')].every(t => t === TEXTOS.sinMovimiento) && !await hay(), `${nombre}: si el movimiento no carga, se dice y no salen`);
    await context.unroute('**/rodilla-inserciones.json');
    // Sin salidas.js, el visor va igual
    await context.route('**/salidas.js', r => r.abort()); await page.goto('about:blank'); await page.goto(srv.url + 'index.html' + enlace('vasto_lateral', 90)); await page.waitForSelector('.visor-3d[data-listo="1"]'); await page.waitForTimeout(300);
    comprobar(!await page.$('#salidas') && JSON.parse(await page.evaluate(FOTO))[0].movimiento.angulo === 90, `${nombre}: sin salidas.js, el visor va igual`); await context.unroute('**/salidas.js');
    // El hombro no las tiene
    await page.goto(srv.url + 'index.html?region=hombro'); await page.waitForSelector('.visor-3d[data-listo="1"]'); await page.waitForTimeout(300);
    comprobar(!await page.$('#salidas, #salPanel, #salAlerta'), `${nombre}: el hombro no las tiene`);
  } catch (e) { comprobar(false, `${nombre}: la pasada terminó`, e.message.split('\n')[0]); }
  comprobar(!p.errores.length, `${nombre}: sin errores en la página`, p.errores); await context.close();
}

// Modo oscuro: el contraste de cada texto con su fondo, 4,5 como poco (WCAG AA), y en claro también.
async function contraste(viewport, colorScheme) {
  const p = await abrir(viewport, { colorScheme }), { page } = p, malos = [], nombre = `${viewport.width}, tema ${colorScheme === 'dark' ? 'oscuro' : 'claro'}`;
  const mide = () => page.evaluate(() => {
    const px = c => { const g = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data]; };
    const luz = c => { const [r, g, b] = c.map(v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const fondo = e => { for (; e; e = e.parentElement) { const c = px(getComputedStyle(e).backgroundColor); if (c[3] === 255) return c; } return [255, 255, 255]; };
    return [...document.querySelectorAll('#salidas *, #salAlerta *, #salPanel *')].filter(e => e.offsetParent && [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())).map(e => {
      const a = luz(px(getComputedStyle(e).color)), b = luz(fondo(e)); return [e.textContent.trim().slice(0, 40), +((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(2)]; });
  });
  const suma = async () => { const t = await mide(); if (!t.length) malos.push('nada que medir'); malos.push(...t.filter(x => x[1] < 4.5)); };
  try {
    await p.ir(''); await suma(); await p.ir(enlace('recto_femoral', 90)); await page.waitForSelector('#salRutas:visible'); await suma();
    if (colorScheme === 'dark') await captura(page, 'oscuro-rodilla', viewport);
    await p.tocar('#salMusculo'); await suma(); if (colorScheme === 'dark') await captura(page, 'oscuro-aviso', viewport);
    await p.tocar('#salAccion button'); await paso(page, 3); await suma(); if (colorScheme === 'dark') await captura(page, 'oscuro-musculo', viewport);
    await p.tocar('#salVolver'); await cerrada(page); await page.evaluate(() => { location.hash = '#v=9'; }); await page.waitForSelector('#salAlerta:visible'); await suma(); await captura(page, 'oscuro-enlace', viewport);
    await p.tocar('#salAlerta button'); await p.context.setOffline(true); await p.tocar('#salMusculo'); await p.tocar('#salAccion button'); await suma(); await captura(page, 'oscuro-fallo', viewport);
  } catch (e) { malos.push(e.message.split('\n')[0]); }
  comprobar(!malos.length, `${nombre}: los textos se leen (contraste de 4,5 o más)`, malos); await p.context.close();
}

const t0 = Date.now(), tareas = [];
for (const viewport of [MOVIL, ORDENADOR].filter(v => !SOLO || v.width === +SOLO)) {
  if (CAPTURAS) { tareas.push(() => caso(viewport, 90, 'vasto_lateral'), () => caso(viewport, 90, 'recto_femoral'), () => contraste(viewport, 'dark')); continue; }
  tareas.push(() => conFallos(viewport), () => varios(viewport), () => contraste(viewport, 'dark'), () => contraste(viewport, 'light'));
  VIENTRES.forEach((v, i) => [60, 90, 120].forEach((a, j) => { if (!RAPIDA || (i + (viewport === MOVIL ? 0 : 1)) % 3 === j) tareas.push(() => caso(viewport, a, v)); }));
}
await Promise.all([1, 2, 3, 4].map(async () => { while (tareas.length) await tareas.shift()(); }));
await browser.close(); await srv.cerrar();
console.log(`\n${fallos.length ? '✗ ' + fallos.length + ' fallos' : '✓ las dos salidas de la rodilla, bien'} (destinos ${WEB ? 'publicados' : REAL ? 'en copia local' : 'de mentira'}, ${((Date.now() - t0) / 1000).toFixed(1)} s)`);
if (fallos.length) { console.error(fallos.join('\n').slice(0, 6000)); process.exit(1); }
