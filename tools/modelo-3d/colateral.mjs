#!/usr/bin/env node
// Calcula modelos/rodilla-colateral.json: cuánto se aparta hacia fuera cada tramo de la banda del ligamento
// colateral medial (porción superficial) para rodear el hueso, en la flexión de rodilla y en cada test. No la carga
// la app; el visor (entrena-3d.js, formaLigamento) solo lee el archivo.
//
//   node tools/modelo-3d/colateral.mjs               escribe modelos/rodilla-colateral.json y lo comprueba
//   node tools/modelo-3d/colateral.mjs --comprobar   solo comprueba el archivo que hay
//
// Por qué (usuario, 2026-12-06, capturas a 51 y 129°): en el movimiento el visor pinta el LCM superficial como una
// banda recta entre sus inserciones; al flexionar cortaba el cóndilo medial (43 vértices, 3,4 mm) y la tibia, y la
// porción profunda, que va con la piel del modelo, quedaba por delante de ella. Anatómicamente la superficial pasa
// siempre por fuera de la profunda, del menisco y del hueso. Aquí se abre el visor real en Chromium y, en cada
// valor de cada movimiento, se mide por tramo de la banda cuánto le falta para quedar por fuera de OBSTACULOS
// (caja.colateralNecesita: desde 30 mm por fuera de cada vértice, hacia dentro, la primera superficie); lo que
// sobrepasa lo que ya tenía en reposo con ese obstáculo (las huellas de inserción) es lo que se aparta, con MARGEN,
// alisado a lo largo de la banda y entre valores vecinos sin bajar nunca de lo necesario.
// El extremo femoral va anclado al hueso (usuario, 2026-12-07; ANCLA_LIG en entrena-3d.js): la huella no se aparta
// nunca y la banda sale de ella curvándose hacia la tibia; lo que falta se mide sobre esa banda curva y se repite la
// medida con lo ya apartado (REPASOS), porque junto a la huella lo apartado solo se aplica en parte.
// Volver a lanzarlo si cambian ANCLA_LIG, rodilla.glb, las inserciones, el eje o los acoplamientos de la flexión, o los tests.
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createHash } from 'node:crypto';
import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const tiene = n => process.argv.includes('--' + n);
const ARCHIVO = path.join(RAIZ, 'modelos/rodilla-colateral.json');
export const LIG = 'lcm_superficial', OBSTACULOS = ['femur', 'tibia', 'menisco_medial', 'lcm_profundo'];
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
export const PUNTOS = 25, PASO_FLEXION = 1, PASOS_TEST = 16, MARGEN = 0.0003, VENTANA = +arg('ventana', 0), SIGMA_TRAMOS = 1.5, SIGMA_VALORES = 1, REPASOS = 4, TOPE = 0.008;

const gauss = (x, sigma) => x.map((_, i) => { let w = 0, s = 0; for (let j = 0; j < x.length; j++) { const g = Math.exp(-((i - j) ** 2) / (2 * sigma * sigma)); w += g; s += g * x[j]; } return s / w; });
// Lo que hay que apartar cada tramo: lo que le falta (ya descontado lo tolerado en reposo), con margen
export function apartar(falta) {
  const pide = falta.map((d, j) => { const t = j / (falta.length - 1); return d <= 0 ? 0 : (d + MARGEN * Math.min(1, d / 0.001)) * (VENTANA ? Math.min(1, t / VENTANA, (1 - t) / VENTANA) : 1); });
  let d = pide.slice(); for (let k = 0; k < 6; k++) d = gauss(d, SIGMA_TRAMOS).map((v, j) => Math.max(v, pide[j]));
  return d.map(v => v < 2e-5 ? 0 : v);
}
// Entre valores vecinos de un movimiento: alisar sin bajar de lo calculado
export function alisarValores(filas) {
  const N = filas[0].length, r = filas.map(f => f.slice());
  for (let j = 0; j < N; j++) { const col = gauss(filas.map(f => f[j]), SIGMA_VALORES); col.forEach((v, k) => { r[k][j] = Math.max(filas[k][j], v < 2e-5 ? 0 : v); }); }
  return r;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { MOVIMIENTOS_3D } = await import(pathToFileURL(path.join(RAIZ, 'data/movimientos3d.js')).href);
  const movs = MOVIMIENTOS_3D.rodilla.map(m => { const [a, b] = m.rango, n = m.id === 'flexion' ? Math.round((b - a) / PASO_FLEXION) : PASOS_TEST; return { id: m.id, desde: a, paso: (b - a) / n, n: n + 1, hasta: b }; });
  const require = createRequire(import.meta.url);
  let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = await import('playwright')); }
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
  const srv = http.createServer((q, r) => { const p = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!p.startsWith(RAIZ)) { r.writeHead(403); return r.end(); } fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d); } }); });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
  const nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const abrir = async ({ sinArchivo }) => {
    const page = await nav.newPage({ viewport: { width: 1000, height: 1500 } });
    page.on('pageerror', e => console.error('error en la página:', e.message));
    if (sinArchivo) await page.route('**/*-colateral.json', r => r.fulfill({ status: 404, body: '' }));
    await page.goto(`http://127.0.0.1:${srv.address().port}/index.html`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.visor-3d[data-listo="1"]', { timeout: 120000 });
    await page.click('.v3-herr [data-v3="movimiento"]');
    await page.waitForSelector('#v3MovRango');
    return page;
  };
  // Pone el movimiento en su valor (con `previa`, lo que se aparta la banda; null = lo guardado) y mide
  const medir = (page, id, valor, previa, conPuntos) => page.evaluate(async ({ id, valor, previa, conPuntos, LIG, OBSTACULOS, PUNTOS }) => {
    const c = document.querySelector('.visor-3d'); c.colateralPrevia = previa ? { [LIG]: previa } : undefined;
    if (!await c.movimiento(id, valor)) throw new Error('no hay movimiento ' + id);
    const r = { necesita: c.colateralNecesita(LIG, OBSTACULOS, PUNTOS) };
    if (conPuntos) { r.puntos = c.formaPuntos(LIG); r.dentro = c.formaDentro(LIG, OBSTACULOS); }
    return r;
  }, { id, valor, previa, conPuntos, LIG, OBSTACULOS, PUNTOS });
  // Por tramo, lo que le falta frente al obstáculo que más pide, descontado lo que ya tenía en reposo con ese obstáculo
  const falta = (nec, rep) => Array.from({ length: PUNTOS }, (_, j) => Math.max(...OBSTACULOS.map(h => nec[h][j] - Math.max(0, rep[h][j]))));
  const ceros = new Array(PUNTOS).fill(0);

  if (!tiene('comprobar')) {
    const page = await abrir({ sinArchivo: true });
    const reposo = (await medir(page, 'flexion', 0, ceros)).necesita, salida = {};
    // El extremo femoral va anclado al hueso (ANCLA_LIG en el visor): ahí lo apartado no se aplica (peso 0) y en la
    // rampa que le sigue solo en parte, así que se repite la medida con lo ya apartado y se añade lo que aún falta
    const peso = await page.evaluate(({ LIG, PUNTOS }) => document.querySelector('.visor-3d').colateralPeso(LIG, PUNTOS), { LIG, PUNTOS });
    console.log('peso de lo apartado por tramo:', peso.map(w => w.toFixed(2)).join(' '));
    for (const m of movs) {
      let filas = [];
      for (let k = 0; k < m.n; k++) {
        const v = m.desde + k * m.paso; let f = apartar(falta((await medir(page, m.id, v, ceros)).necesita, reposo));
        for (let r = 0; r < REPASOS; r++) {
          const queda = falta((await medir(page, m.id, v, f)).necesita, reposo); if (Math.max(...queda.map((d, j) => peso[j] > 0 ? d : 0)) < 5e-5) break;
          const mas = apartar(queda.map((d, j) => peso[j] > 0 && d > 0 ? d / Math.max(peso[j], 0.3) : 0)); f = f.map((x, j) => Math.min(TOPE, x + mas[j]));
        }
        filas.push(f.map((x, j) => peso[j] > 0 ? x : 0));
      }
      filas = alisarValores(filas);
      salida[m.id] = { desde: m.desde, paso: +m.paso.toFixed(6), datos: Buffer.from(Int16Array.from(filas.flat().map(x => Math.round(x * 1e5))).buffer).toString('base64') };
      console.log(`${m.id}: ${m.n} valores; se aparta como mucho ${(Math.max(...filas.flat()) * 1000).toFixed(1)} mm (extremo femoral ${(Math.max(...filas.map(f => f[0])) * 1000).toFixed(1)}, tibial ${(Math.max(...filas.map(f => f[PUNTOS - 1])) * 1000).toFixed(1)})`);
    }
    await page.close();
    const glb = createHash('sha256').update(fs.readFileSync(path.join(RAIZ, 'modelos/rodilla.glb'))).digest('hex');
    fs.writeFileSync(ARCHIVO, JSON.stringify({ nota: 'Ligamento colateral medial (porción superficial) en el movimiento: cuánto se aparta hacia fuera cada uno de los `puntos` tramos de su banda (centésimas de mm), por movimiento, desde `desde` cada `paso` (grados o mm). Lo escribe tools/modelo-3d/colateral.mjs; volver a generarlo si cambia el .glb.', glb, puntos: PUNTOS, movimientos: { [LIG]: salida } }) + '\n');
    console.log(`escrito ${path.relative(RAIZ, ARCHIVO)} (${(fs.statSync(ARCHIVO).size / 1024).toFixed(0)} KB)`);
  }

  // Comprobación con el visor como lo verá el usuario: antes (banda recta) y después (lo guardado)
  {
    const page = await abrir({ sinArchivo: false });
    console.log('usa el archivo:', await page.evaluate(() => document.querySelector('.visor-3d').colateralGuardado()));
    const r0 = await medir(page, 'flexion', 0, ceros, true), reposo = Object.fromEntries(OBSTACULOS.map(h => [h, r0.necesita[h].map(x => Math.max(0, x))]));
    const sobra = nec => Object.fromEntries(OBSTACULOS.map(h => [h, Math.max(0, ...nec[h].map((x, j) => x - reposo[h][j])) * 1000]));
    const fmt = o => OBSTACULOS.map(h => o[h].toFixed(1)).join(' / ');
    let malo = false;
    for (const m of movs) {
      const fino = m.id === 'flexion' ? 1 : m.paso / 2, peor = { antes: Object.fromEntries(OBSTACULOS.map(h => [h, 0])), despues: Object.fromEntries(OBSTACULOS.map(h => [h, 0])) }, dentroMax = Object.fromEntries(OBSTACULOS.map(h => [h, 0]));
      let previo = null, previoA = null, salto = [0, 0], saltoA = 0, filas = [];
      const mayor = (P, Q) => { let mx = 0; for (let i = 0; i < P.length; i += 3) mx = Math.max(mx, Math.hypot(P[i] - Q[i], P[i + 1] - Q[i + 1], P[i + 2] - Q[i + 2])); return mx * 1000; };
      for (let v = m.desde; v <= m.hasta + 1e-9; v += fino) {
        const a0 = await medir(page, m.id, v, ceros, true), a = sobra(a0.necesita), d = await medir(page, m.id, v, null, true), b = sobra(d.necesita);
        if (previoA) saltoA = Math.max(saltoA, mayor(a0.puntos, previoA)); previoA = a0.puntos;
        for (const h of OBSTACULOS) { peor.antes[h] = Math.max(peor.antes[h], a[h]); peor.despues[h] = Math.max(peor.despues[h], b[h]); dentroMax[h] = Math.max(dentroMax[h], d.dentro[h] - r0.dentro[h]); }
        if (previo) { const mx = mayor(d.puntos, previo); if (mx > salto[0]) salto = [mx, v]; }
        previo = d.puntos;
        if (m.id === 'flexion' && Math.round(v) % 10 === 0) filas.push(`  ${Math.round(v)}° | por dentro de ${OBSTACULOS.join(' / ')} (mm de más que en reposo): antes ${fmt(a)} → después ${fmt(b)}`);
      }
      if (filas.length) console.log(filas.join('\n'));
      console.log(`${m.id}: lo peor, antes ${fmt(peor.antes)} mm → después ${fmt(peor.despues)} mm · vértices de muestra dentro, de más que en reposo: ${OBSTACULOS.map(h => dentroMax[h]).join(' / ')} · mayor movimiento de un vértice entre dos valores (${fino}${m.id === 'flexion' ? '°' : ''}): ${salto[0].toFixed(2)} mm en ${(+salto[1]).toFixed(1)} (con la banda recta, ${saltoA.toFixed(2)})`);
      if (Math.max(...Object.values(peor.despues)) > 0.3) malo = true;
    }
    await page.close();
    if (malo) console.log('AVISO: queda algún tramo más de 0,3 mm por dentro de un obstáculo');
  }
  await nav.close(); srv.close();
}
