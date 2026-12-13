#!/usr/bin/env node
// kinatomia · cuánto tarda el visor en un móvil modesto emulado (decisión 10 del hombro y decisión 6 del paso 3c: medir el
// peso del .glb al cerrar las elevaciones). No lo carga la app; no va en la CI (los tiempos dependen de la máquina).
//
//   node tools/modelo-3d/medir-carga.mjs [--raiz <copia del repo>] [--region hombro|rodilla] [--veces 3] [--sin-emular]
//
// Perfil «móvil de gama media» de Lighthouse: CPU 4 veces más lenta (Emulation.setCPUThrottlingRate) y red de 1,6 Mbit/s de
// bajada, 0,75 de subida y 150 ms de latencia (Network.emulateNetworkConditions), pantalla de 390 × 844 a 3×. Mide, sin
// caché: la descarga del .glb, el tiempo hasta que el visor está listo (`.visor-3d`.estado) y, en el hombro, lo que tarda en
// entrar en cada movimiento (el primero incluye la descarga de las formas, paso 3d) y en posarlo en 10 ángulos (ms por pose). Es una emulación en esta máquina, no un móvil de verdad.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const raiz = path.resolve(arg('raiz', RAIZ)), region = arg('region', 'hombro'), veces = +arg('veces', 3), emular = !process.argv.includes('--sin-emular');
const { servir, cargarChromium } = await import(path.join(RAIZ, 'tests/servidor.mjs')), chromium = await cargarChromium(), srv = await servir(raiz), b = await chromium.launch();
const med = xs => [...xs].sort((a, c) => a - c)[Math.floor(xs.length / 2)];
try {
  const filas = [];
  for (let v = 0; v < veces; v++) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }), page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    if (emular) { await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 0.75e6 / 8 }); }
    // el .glb del modelo y, desde el paso 3d, el de las formas del hombro (se pide al entrar en el primer movimiento: su
    // descarga entra en el «entrar» de ese movimiento)
    let glb = null, formas = null; page.on('requestfinished', async r => { if (/\.glb$/.test(r.url())) { const t = r.timing(), x = { ms: t.responseEnd, kb: ((await r.sizes()).responseBodySize / 1024) }; if (/-formas\.glb$/.test(r.url())) formas = x; else glb = x; } });
    const t0 = Date.now();
    await page.goto(srv.url + `index.html${region === 'hombro' ? '?region=hombro' : ''}`, { waitUntil: 'load', timeout: 300000 });
    await page.waitForFunction(() => document.querySelector('.visor-3d')?.estado, null, { timeout: 300000, polling: 100 });
    const listo = Date.now() - t0, fila = { listo, glb };
    if (region === 'hombro') {
      const movs = await page.evaluate(async () => (await import(new URL('data/movimientos3d.js', location.href).href)).MOVIMIENTOS_3D.hombro.map(m => [m.id, m.rango]));
      fila.movs = {};
      for (const [id, [a, z]] of movs) fila.movs[id] = await page.evaluate(async ([id, a, z]) => { const c = document.querySelector('.visor-3d'), r = () => new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f)));
        let t = performance.now(); await c.movimiento(id, a); await r(); const entrar = performance.now() - t, ms = [];
        for (let i = 1; i <= 10; i++) { t = performance.now(); await c.movimiento(id, a + (z - a) * i / 10); await r(); ms.push(performance.now() - t); }
        return { entrar: Math.round(entrar), pose: Math.round(ms.reduce((s, x) => s + x, 0) / ms.length) }; }, [id, a, z]);
    }
    fila.formas = formas; filas.push(fila); await ctx.close();
  }
  console.log(JSON.stringify({ raiz, region, emular, veces, filas }, null, 1));
  console.log(`Mediana: listo en ${(med(filas.map(f => f.listo)) / 1000).toFixed(1)} s; .glb ${filas[0].glb ? filas[0].glb.kb.toFixed(0) + ' kB' : '?'}${filas[0].formas ? `; formas ${filas[0].formas.kb.toFixed(0)} kB` : ''}`
    + (region === 'hombro' ? '; ' + Object.keys(filas[0].movs).map(id => `${id}: entrar ${med(filas.map(f => f.movs[id].entrar))} ms, pose ${med(filas.map(f => f.movs[id].pose))} ms`).join(' · ') : ''));
} finally { await b.close(); srv.cerrar?.(); }
