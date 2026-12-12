// Servidor estático mínimo (Node puro) para el smoke y la comparación con Entrena: sirve una carpeta en un puerto libre.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.glb': 'model/gltf-binary', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };

export async function servir(raiz) {
  raiz = path.resolve(raiz);
  const srv = http.createServer((q, r) => {
    let p = path.join(raiz, decodeURIComponent(new URL(q.url, 'http://x').pathname));
    if (!p.startsWith(raiz)) { r.writeHead(403); return r.end(); }
    if (p.endsWith(path.sep)) p = path.join(p, 'index.html');
    fs.readFile(p, (e, d) => {
      if (e) { r.writeHead(404); return r.end(); }
      r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(d);
    });
  });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
  return { url: `http://127.0.0.1:${srv.address().port}/`, cerrar: () => new Promise(ok => srv.close(ok)) };
}

// Playwright no es dependencia del proyecto: se usa el que haya (local o global, con NODE_PATH).
export async function cargarChromium() {
  try { return (await import('playwright')).chromium; } catch {}
  const { createRequire } = await import('node:module');
  return createRequire(import.meta.url)('playwright').chromium;
}
// WebGL por software en Chromium sin pantalla (como el smoke de Entrena)
export const ARGS_WEBGL = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
