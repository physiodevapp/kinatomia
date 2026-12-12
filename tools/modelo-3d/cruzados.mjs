#!/usr/bin/env node
// Calcula modelos/rodilla-cruzados.json: cuánto se aparta la línea central de cada ligamento cruzado de su curva sin
// separar, en la flexión de rodilla, de 0 a 140°. No la carga la app; el visor (entrena-3d.js) solo lee el archivo.
//
//   node tools/modelo-3d/cruzados.mjs               escribe modelos/rodilla-cruzados.json y lo comprueba
//   node tools/modelo-3d/cruzados.mjs --comprobar   solo comprueba el archivo que hay (o, con --sin-archivo, el
//                                                    visor calculando cada ángulo desde cero, como antes)
//
// Por qué: el visor separaba los dos cruzados resolviendo cada ángulo desde cero (separarCruzados) y entre 43 y 45°
// cambiaba de solución: la forma saltaba 6,8 mm en un grado (docs/entrena-3d-medicion-flexion.md). Aquí se abre el
// visor real en Chromium y se recorre la flexión grado a grado; cada ángulo parte de la solución del anterior
// (caja.cruzadosPrevia), algo aflojada (AFLOJA) para que lo apartado no se quede puesto cuando ya no hace falta, y el
// propio separarCruzados() del visor termina de quitar el solape. Así la cuenta es la misma que pinta el visor y el
// movimiento por grado queda acotado. Se guarda cada PASO grados, en centésimas de milímetro.
// Volver a lanzarlo si cambian rodilla.glb, las inserciones, el eje de la flexión o separarCruzados().
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { createHash } from 'node:crypto';
import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const tiene = n => process.argv.includes('--' + n), arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const ARCHIVO = path.join(RAIZ, 'modelos/rodilla-cruzados.json'), LIGS = ['lca', 'lcp'], PASO = 2, MAX = 140, AFLOJA = +arg('afloja', 0.9);

const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = await import('playwright')); }
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { const p = path.join(RAIZ, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!p.startsWith(RAIZ)) { r.writeHead(403); return r.end(); } fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d); } }); });
await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
const nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

async function abrir({ sinArchivo }) {
  const page = await nav.newPage({ viewport: { width: 1000, height: 1500 } });
  page.on('pageerror', e => console.error('error en la página:', e.message));
  if (sinArchivo) await page.route('**/*-cruzados.json', r => r.fulfill({ status: 404, body: '' }));
  await page.goto(`http://127.0.0.1:${srv.address().port}/index.html`, { waitUntil: 'networkidle' });
  await page.waitForSelector('.visor-3d[data-listo="1"]', { timeout: 120000 });
  await page.click('.v3-herr [data-v3="movimiento"]');
  await page.waitForSelector('#v3MovRango');
  return page;
}
// Pone la flexión en `a` grados (con `previa`, de dónde parte la separación) y devuelve lo apartado y, si se pide, las formas
const poner = (page, a, previa, medir) => page.evaluate(({ a, previa, medir, LIGS }) => {
  const c = document.querySelector('.visor-3d'); c.cruzadosPrevia = previa || undefined;
  const el = document.querySelector('#v3MovRango'); el.value = a; el.dispatchEvent(new Event('input', { bubbles: true }));
  const r = { cruzados: c.cruzados() };
  if (medir) { r.puntos = Object.fromEntries(LIGS.map(l => [l, c.formaPuntos(l)])); r.dentro = Object.fromEntries(LIGS.map(l => [l, c.formaDentro(l)])); r.uno = { lcaEnLcp: c.formaEnForma('lca', 'lcp'), lcpEnLca: c.formaEnForma('lcp', 'lca') }; }
  return r;
}, { a, previa, medir, LIGS });

if (!tiene('comprobar')) {
  const page = await abrir({ sinArchivo: true });
  let previa = null, reposo = null; const dentroHueso = [], VUELTAS = +arg('vueltas', 8), EMPUJE = +arg('empuje', 0.0003); const guardado = Object.fromEntries(LIGS.map(l => [l, []]));
  for (let a = 0; a <= MAX; a++) {
    let { cruzados } = await poner(page, a, previa && Object.fromEntries(LIGS.map(l => [l, previa[l].map(v => v.map(x => x * AFLOJA))])));
    if (!cruzados?.lca || !cruzados?.lcp) throw new Error('el visor no da los cruzados a ' + a + '°');
    previa = cruzados;
    // Fuera del hueso: lo que al rodear al otro cruzado queda dentro del fémur o la tibia (sin contar lo que ya lo
    // está en reposo, las huellas de inserción) se saca empujando su sección hacia su línea central, poco a poco y
    // repartido a lo largo; el visor vuelve a separar los dos tras cada empujón. Se queda la vuelta con menos dentro.
    if (!tiene('sin-hueso')) {
      const leer = () => page.evaluate(LIGS => Object.fromEntries(LIGS.map(l => [l, document.querySelector('.visor-3d').cruzadoEnHueso(l)])), LIGS);
      let h = await leer(); if (a === 0) reposo = Object.fromEntries(LIGS.map(l => [l, new Set(h[l].dentro)]));
      const nuevos = h => LIGS.reduce((s, l) => s + h[l].dentro.filter(i => !reposo[l].has(i)).length, 0);
      let mejor = { n: nuevos(h), previa };
      for (let vuelta = 0; vuelta < VUELTAS && mejor.n > 0 && a > 0; vuelta++) {
        const sig = {};
        for (const l of LIGS) { const N = previa[l].length, emp = Array.from({ length: N }, () => [0, 0, 0]), cuenta = new Array(N).fill(0), v = Array.from({ length: N }, () => [0, 0, 0]);
          // solo los vértices que no estaban dentro en reposo
          for (const i of h[l].dentro) if (!reposo[l].has(i)) cuenta[h[l].muestra[i]]++;
          for (let j = 0; j < N; j++) if (cuenta[j]) { const d = h[l].secciones[j].v, n = Math.hypot(...d) || 1, k = EMPUJE * Math.min(1, cuenta[j] / 3); emp[j] = d.map(x => x / n * k); }
          for (let j = 0; j < N; j++) { let w = 0; for (let q = -6; q <= 6; q++) { const x = j + q; if (x < 0 || x >= N) continue; const g = Math.exp(-(q * q) / 18); w += g; for (let c = 0; c < 3; c++) v[j][c] += emp[x][c] * g; } const u = j / (N - 1), movil = Math.min(1, Math.max(0, 4 * u * (1 - u) * 1.6 - 0.1)); for (let c = 0; c < 3; c++) v[j][c] = v[j][c] / w * movil * 3; }
          sig[l] = previa[l].map((p, j) => p.map((x, c) => x + v[j][c])); }
        previa = (await poner(page, a, sig)).cruzados; h = await leer();
        if (nuevos(h) < mejor.n) mejor = { n: nuevos(h), previa };
      }
      if (mejor.previa !== previa) previa = (await poner(page, a, mejor.previa)).cruzados;
      dentroHueso.push(mejor.n);
    }
    cruzados = previa;
    if (a % PASO === 0) for (const l of LIGS) guardado[l].push(cruzados[l]);
  }
  await page.close(); if (dentroHueso.length) console.log('vértices nuevos dentro de hueso al calcular, cada 10°:', dentroHueso.filter((_, i) => i % 10 === 0).join(' '));
  const puntos = guardado.lca[0].length;
  const b64 = filas => Buffer.from(Int16Array.from(filas.flat(2).map(x => Math.round(x * 1e5))).buffer).toString('base64');
  const glb = createHash('sha256').update(fs.readFileSync(path.join(RAIZ, 'modelos/rodilla.glb'))).digest('hex');
  fs.writeFileSync(ARCHIVO, JSON.stringify({ nota: 'Ligamentos cruzados en la flexión: cuánto se aparta cada punto de su línea central de la curva sin separar (x, y, z en centésimas de mm), cada `paso` grados desde 0. Lo escribe tools/modelo-3d/cruzados.mjs; volver a generarlo si cambia el .glb.', glb, paso: PASO, puntos, ligamentos: Object.fromEntries(LIGS.map(l => [l, b64(guardado[l])])) }) + '\n');
  console.log(`escrito ${path.relative(RAIZ, ARCHIVO)} (${(fs.statSync(ARCHIVO).size / 1024).toFixed(0)} KB, ${guardado.lca.length} ángulos × ${puntos} puntos)`);
}

// Comprobación, grado a grado, con el visor como lo verá el usuario
{
  const page = await abrir({ sinArchivo: tiene('sin-archivo') });
  console.log('usa el archivo:', await page.evaluate(() => document.querySelector('.visor-3d').cruzadosGuardados()));
  let antes = null; const paso = { lca: [], lcp: [] }, peor = { lca: [0, 0], lcp: [0, 0] }, filas = [], maxDentro = { 'lca>femur': 0, 'lca>tibia': 0, 'lcp>femur': 0, 'lcp>tibia': 0, lcaEnLcp: 0, lcpEnLca: 0 }, aparta = { lca: 0, lcp: 0 };
  let reposo = null;
  for (let a = 0; a <= MAX; a++) {
    const r = await poner(page, a, null, true); if (a === 0) reposo = r;
    for (const l of LIGS) { if (antes) { let m = 0; const P = r.puntos[l], Q = antes.puntos[l]; for (let i = 0; i < P.length; i += 3) m = Math.max(m, Math.hypot(P[i] - Q[i], P[i + 1] - Q[i + 1], P[i + 2] - Q[i + 2])); paso[l].push(m * 1000); if (m * 1000 > peor[l][0]) peor[l] = [m * 1000, a]; }
      for (const h of ['femur', 'tibia']) maxDentro[`${l}>${h}`] = Math.max(maxDentro[`${l}>${h}`], r.dentro[l][h] - reposo.dentro[l][h]);
      aparta[l] = Math.max(aparta[l], ...r.cruzados[l].map(v => Math.hypot(...v) * 1000)); }
    maxDentro.lcaEnLcp = Math.max(maxDentro.lcaEnLcp, r.uno.lcaEnLcp); maxDentro.lcpEnLca = Math.max(maxDentro.lcpEnLca, r.uno.lcpEnLca);
    if (a % 10 === 0 || (a >= 40 && a <= 48)) filas.push(`${a}° | LCA en fémur ${r.dentro.lca.femur} tibia ${r.dentro.lca.tibia} | LCP en fémur ${r.dentro.lcp.femur} tibia ${r.dentro.lcp.tibia} | LCA en LCP ${r.uno.lcaEnLcp}, LCP en LCA ${r.uno.lcpEnLca} | aparta LCA ${Math.max(...r.cruzados.lca.map(v => Math.hypot(...v) * 1000)).toFixed(1)} LCP ${Math.max(...r.cruzados.lcp.map(v => Math.hypot(...v) * 1000)).toFixed(1)} mm`);
    antes = r;
  }
  const med = x => [...x].sort((p, q) => p - q)[x.length >> 1];
  console.log(filas.join('\n'));
  for (const l of LIGS) console.log(`${l}: movimiento máximo de un vértice por grado, mediana ${med(paso[l]).toFixed(2)} mm, peor ${peor[l][0].toFixed(2)} mm (${peor[l][1] - 1}→${peor[l][1]}°); pasos de más de 1 mm: ${paso[l].filter(x => x > 1).length}; se aparta como mucho ${aparta[l].toFixed(1)} mm`);
  console.log('vértices de muestra dentro, lo peor de 0 a 140° (hueso: nuevos respecto al reposo):', JSON.stringify(maxDentro), '· en reposo:', JSON.stringify(reposo.dentro));
  await page.close();
}
await nav.close(); srv.close();
