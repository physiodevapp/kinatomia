// kinatomia · el modelo del hombro (paso 2: exportación; paso 2b: lo dibujado; paso 2c: los músculos bajo la fascia;
// docs/hombro/inventario.md, decisiones aceptadas el 2026-12-12): modelos/hombro.glb y hombro-puntos.json frente a
// data/modelo3d.js, tools/modelo-3d/exportar_hombro.py y hombro-dibujadas.mjs. Sin movimiento todavía. Lo ejecuta tests/unit.js.
import { assert, leer, test, RAIZ } from './comun.mjs';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { bordesGLB, glbPlano, triangulosDelReves } from './modelo3d.mjs';
const { MODELOS_3D, SISTEMAS_3D, TIPOS_PIEZA, CAPAS_3D } = await import('../../data/modelo3d.js');
const L = await import('../../lib/modelo3d.js');
const { tapasDe, LUZ } = await import('../../tools/modelo-3d/vasos-huecos.mjs');
const D = await import('../../tools/modelo-3d/hombro-dibujadas.mjs');

const H = MODELOS_3D.hombro;
const bin = ruta => new Uint8Array(readFileSync(join(RAIZ, ruta)));
const py = leer('tools', 'modelo-3d', 'exportar_hombro.py');
const sinComentarios = py.replace(/#.*$/gm, '');
// Conjunto de ids de Python: NOMBRE = {'a', 'b', ...}
const conjuntoPy = nombre => { const m = py.match(new RegExp(`^${nombre} = \\{([^}]*)\\}`, 'm')); assert.ok(m, nombre); return [...m[1].matchAll(/'([a-z0-9_]+)'/g)].map(x => x[1]); };
const PIEZAS_PY = [...sinComentarios.match(/^PIEZAS = \[([\s\S]*?)^\]/m)[1].matchAll(/\('([a-z0-9_]+)', '([^']+)'\)/g)].map(m => ({ id: m[1], malla: m[2] }));

// Geometría de una pieza del .glb (posiciones e índices), ya descomprimida
const { json: J, vista } = glbPlano(bin(H.archivo));
const leerAcc = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], dv = vista(a.bufferView), ini = a.byteOffset || 0;
  const k = a.type === 'VEC3' ? 3 : 1, tam = { 5126: 4, 5125: 4, 5123: 2 }[a.componentType], paso = v.byteStride || tam * k;
  const fn = { 5126: 'getFloat32', 5125: 'getUint32', 5123: 'getUint16' }[a.componentType];
  return Float64Array.from({ length: a.count * k }, (_, q) => dv[fn](ini + Math.floor(q / k) * paso + (q % k) * tam, true)); };
const geo = id => { const n = J.nodes.find(x => x.name === id), pr = J.meshes[n.mesh].primitives[0]; return [leerAcc(pr.attributes.POSITION), leerAcc(pr.indices)]; };
const pt = (P, i) => [P[3 * i], P[3 * i + 1], P[3 * i + 2]];
const rangoY = id => { const [P] = geo(id); let a = Infinity, b = -Infinity; for (let i = 1; i < P.length; i += 3) { a = Math.min(a, P[i]); b = Math.max(b, P[i]); } return [a, b]; };

test('hombro: cada malla del .glb es una pieza de data/modelo3d.js, y al revés (151)', () => {
  const ids = H.piezas.map(p => p.id);
  assert.equal(new Set(ids).size, ids.length, 'ids repetidos');
  assert.equal(ids.length, 151, 'el recorte recomendado: 144 mallas de Z-Anatomy, el tendón del bíceps y 6 dibujadas');
  // las dibujadas (paso 2b), al final: el contrato de ids solo añade
  assert.deepEqual(ids.slice(-6), D.PIEZAS);
  assert.deepEqual([...L.mallasGLB(bin(H.archivo))].sort(), [...ids].sort());
});

test('hombro: la lista cerrada del exportador es la de data/modelo3d.js, sin vísceras ni nada no comercial', () => {
  // Mismo orden; el tendón del bíceps no está en PIEZAS: sale del corte de la cabeza larga (TENDON)
  assert.deepEqual(PIEZAS_PY.map(p => p.id), H.piezas.map(p => p.id).filter(id => id !== 'tendon_biceps_largo' && !D.PIEZAS.includes(id)));
  assert.match(py, /hombro-dibujadas\.mjs/, 'el exportador llama a hombro-dibujadas.mjs');
  assert.match(py, /^TENDON = \('tendon_biceps_largo', 'biceps_largo'\)/m);
  assert.ok(!/inner ear|kidney|lung|heart|atrium|ventricle|pleura|diaphragm|phrenic/i.test(PIEZAS_PY.map(p => p.malla).join('|')), 'decisión 4: sin vísceras ni nervio frénico');
  assert.ok(PIEZAS_PY.every(p => /\.r$/.test(p.malla) || /^(Vertebra|Intervertebral disc|Manubrium|Body of sternum|Right )/.test(p.malla)), 'lado derecho (o línea media)');
  // Las porciones del trapecio, cada una con la malla de su sitio (Z-Anatomy las nombra al revés)
  const malla = Object.fromEntries(PIEZAS_PY.map(p => [p.id, p.malla]));
  assert.equal(malla.trapecio_descendente, 'Ascending part of trapezius muscle.r');
  assert.equal(malla.trapecio_ascendente, 'Descending part of trapezius muscle.r');
  assert.ok(rangoY('trapecio_descendente')[1] > rangoY('trapecio_ascendente')[1] + 0.1, 'la porción descendente es la de arriba');
});

test('hombro: recorte de la decisión 2 (húmero en z = 1,22, tórax en 1,13, cuello en 1,53, plano medial en x = +0,035)', () => {
  assert.match(py, /^Z_MIN, Z_MAX, Z_BRAZO, X_MEDIAL = 1\.13, 1\.53, 1\.22, 0\.035$/m);
  // En el .glb (centrado en la cabeza humeral): el húmero acaba unos 16 cm bajo el centro, el tórax unos 9 cm más abajo
  const [h0] = rangoY('humero'), [d0, d1] = rangoY('dorsal_ancho');
  assert.ok(Math.abs(h0 - (1.22 - 1.383)) < 0.002, `húmero, corte a ${h0.toFixed(3)}`);
  assert.ok(Math.abs(d0 - (1.13 - 1.383)) < 0.002 && d1 < 1.53 - 1.383, `dorsal ancho entre ${d0.toFixed(3)} y ${d1.toFixed(3)}`);
  // Ningún vértice por encima del corte del cuello
  for (const p of H.piezas) assert.ok(rangoY(p.id)[1] < 1.53 - 1.383 + 0.0015, `${p.id} pasa del corte del cuello`);
});

test('hombro: piezas con nombre, tipo, capa y sistema; sin tipos nuevos (decisión 6); capas de la opción A (decisión 5)', () => {
  const sis = SISTEMAS_3D.map(s => s.id);
  assert.deepEqual(H.capas.map(c => c.n), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.notEqual(H.capas, CAPAS_3D, 'el hombro tiene sus capas');
  for (const p of H.piezas) {
    assert.ok(p.nombre && /^[A-ZÁÉÍÓÚ1-9]/.test(p.nombre), p.id);
    assert.ok(TIPOS_PIEZA.includes(p.tipo), `${p.id}: tipo ${p.tipo}`);
    assert.ok(Number.isInteger(p.capa) && p.capa >= 1 && p.capa <= 9, `${p.id}: capa ${p.capa}`);
    assert.ok(sis.includes(p.sistema), `${p.id}: sistema ${p.sistema}`);
    assert.equal(p.sistema === 'piel', ['piel', 'grasa_subcutanea'].includes(p.id), `${p.id}: sistema ${p.sistema}`);
    assert.ok(!('anatomia' in p), p.id);
  }
  const capa = id => H.piezas.find(p => p.id === id).capa;
  // Opción A: deltoides (4) por fuera de las bursas subacromial y subdeltoidea (5), por fuera del manguito (6)
  assert.ok(capa('deltoides_acromial') === 4 && capa('bursa_subacromial') === 5 && capa('bursa_subdeltoidea') === 5 && capa('supraespinoso') === 6);
  assert.deepEqual(H.piezas.filter(p => p.capa === 5).map(p => p.id).sort(), ['bursa_subacromial', 'bursa_subdeltoidea']);
  assert.equal(capa('tendon_biceps_largo'), 6);
  // Capa 9: huesos, cartílagos costales y articulares; rodete y discos AC/EC como menisco, discos intervertebrales como cartílago
  assert.ok(H.piezas.filter(p => p.capa === 9).every(p => p.tipo === 'hueso' || /^cartilago_(costal_|humero$|glenoides$)/.test(p.id)));
  assert.equal(H.piezas.find(p => p.id === 'rodete_glenoideo').tipo, 'menisco');
  assert.ok(H.piezas.filter(p => /^disco_[ct]\d/.test(p.id)).every(p => p.tipo === 'cartilago' && p.capa === 8));
  // Dibujadas (decisión 3, paso 2b): rotuladas, con su tipo, capa y sistema; el cartílago, con su hueso
  const de = id => H.piezas.find(p => p.id === id);
  assert.deepEqual(['piel', 'grasa_subcutanea'].map(id => [de(id).tipo, de(id).capa]), [['piel', 1], ['grasa', 2]]);
  for (const id of D.PIEZAS) assert.match(de(id).nombre, /esquemátic[oa], dibujad[oa] por PhysiQ/, id);
  assert.equal(de('cartilago_humero').de, 'humero'); assert.equal(de('cartilago_glenoides').de, 'escapula');
  for (const id of ['plexo_cordon_lateral', 'plexo_cordon_medial']) assert.ok(de(id).tipo === 'nervio' && de(id).capa === 7 && /^Sin fuente/.test(de(id).nota), id);
  // Política sin fuente: el subcutáneo no lleva cifra de grosor; el cartílago, la de Schleich 2017
  assert.ok(/^Sin cifra propia/.test(de('grasa_subcutanea').nota) && !/\d\s*mm/.test(de('grasa_subcutanea').nota));
  for (const id of ['cartilago_humero', 'cartilago_glenoides']) assert.ok(/Schleich 2017/.test(de(id).nota) && de(id).fuentes.includes('Schleich 2017'), id);
  assert.equal(H.capaEntrada, 3);
  // Se entra en la 3; «Poner capa» lleva a la 2 (subcutáneo) y a la 1 (piel); «Quitar capa» recorre 3 → 9
  const E = L.estadoInicial3d(H);
  assert.equal(L.ponerCapa(H, E), 2);
  assert.equal(L.ponerCapa(H, { ...E, capa: 2 }), 1);
  const vistas = [];
  for (;;) { vistas.push(E.capa); const c = L.quitarCapa(H, E); if (c === E.capa) break; E.capa = c; }
  assert.deepEqual(vistas, [3, 4, 5, 6, 7, 8, 9]);
});

test('hombro: volúmenes cerrados salvo cápsulas y fascias (LAMINAS) y dos mallas abiertas en Z-Anatomy (TOLERADAS)', () => {
  const LAMINAS = conjuntoPy('LAMINAS');
  assert.deepEqual(LAMINAS.sort(), H.piezas.filter(p => p.tipo === 'capsula' || p.tipo === 'fascia').map(p => p.id).sort());
  const tol = Object.fromEntries([...py.match(/^TOLERADAS = \{([^}]*)\}/m)[1].matchAll(/'([a-z0-9_]+)': (\d+)/g)].map(m => [m[1], +m[2]]));
  assert.deepEqual(tol, { humero: 4, vertebra_t8: 55 });
  // El escaleno anterior sale cerrado de Blender, pero el exportador de glTF quita un triángulo degenerado y deja 2
  // aristas de borde (como el gemelo medial de la rodilla).
  const GLTF = { escaleno_anterior: 2 };
  // La piel es una lámina (como la de la rodilla): abierta, pero solo en los cortes (abajo se comprueba). Las demás
  // dibujadas, cerradas.
  const abiertas = Object.entries(bordesGLB(bin(H.archivo))).filter(([id, n]) => n > 0 && !LAMINAS.includes(id) && id !== 'piel' && n > (tol[id] || 0) + (GLTF[id] || 0));
  assert.deepEqual(abiertas, [], 'piezas abiertas: vuelve a exportar con exportar.py … hombro');
});

test('hombro: arterias y venas con la luz en sus cortes (vasos-huecos.mjs)', () => {
  const vasos = H.piezas.filter(p => p.tipo in LUZ);
  assert.equal(vasos.length, 18);
  for (const p of vasos) {
    const [P, I] = geo(p.id);
    assert.equal(tapasDe(P, I).length, 0, `${p.id}: le queda una tapa`);
    assert.ok(triangulosDelReves(P, I) >= 2 * 10, `${p.id}: sin la luz en sus extremos`);
  }
});

test('hombro: el tendón de la porción larga del bíceps, separado por encima de su vientre (decisión 7)', () => {
  assert.match(py, /^Z_TENDON_BICEPS = 1\.32$/m);
  const [t0, t1] = rangoY('tendon_biceps_largo'), [, v1] = rangoY('biceps_largo');
  assert.ok(Math.abs(t0 - v1) < 0.0005 && Math.abs(t0 - (1.32 - 1.383)) < 0.0005, `tendón desde ${t0}, vientre hasta ${v1}`);
  assert.ok(t1 > 0.01, 'llega por encima del centro de la cabeza (al tubérculo supraglenoideo)');
  assert.equal(H.piezas.find(p => p.id === 'tendon_biceps_largo').tipo, 'tendon');
});

test('hombro: zonas de los rótulos de Z-Anatomy, en el lado derecho y en su sitio', () => {
  const pts = JSON.parse(leer(H.puntos));
  assert.deepEqual(Object.keys(pts).sort(), H.zonas.map(z => z.id).sort());
  assert.equal(H.zonas.length, 25, '21 rótulos de Z-Anatomy y 4 marcadas con la geometría (paso 2b)');
  assert.deepEqual(H.zonas.slice(-4).map(z => z.id), D.ZONAS);
  const huesos = new Set(H.piezas.filter(p => p.tipo === 'hueso').map(p => p.id));
  for (const z of H.zonas) assert.ok(huesos.has(z.hueso), `${z.id}: ${z.hueso}`);
  // Centrado en la cabeza humeral (Y arriba, Z delante; hombro derecho, medial = +X). La línea media cae en x ≈ +0,17
  for (const [k, v] of Object.entries(pts)) {
    assert.ok(v.length === 3 && v.every(x => Number.isFinite(x) && Math.abs(x) < 0.3), k);
    assert.ok(v[0] < 0.17 + 0.035, `${k}: en el lado izquierdo`);
  }
  assert.ok(Math.hypot(...pts.cabeza_humeral) < 0.03, 'la cabeza humeral junto al origen');
  assert.ok(pts.tuberculo_mayor[0] < pts.tuberculo_menor[0], 'troquíter lateral al troquín');
  assert.ok(pts.apofisis_coracoides[2] > pts.acromion[2], 'la coracoides por delante del acromion');
  assert.ok(pts.angulo_inferior_escapula[1] < pts.angulo_superior_escapula[1] - 0.1, 'ángulo inferior bajo el superior');
  assert.ok(pts.borde_medial_escapula[0] > pts.fosa_glenoidea[0] + 0.05, 'borde medial hacia la columna');
  assert.ok(pts.tuberculo_supraglenoideo[1] > pts.tuberculo_infraglenoideo[1]);
  assert.match(py, /^ESPEJO = \{'abertura_toracica_superior'\}$/m);
});

test('hombro: vistas unitarias, crédito y licencia', () => {
  for (const v of H.vistas) assert.ok(Math.abs(Math.hypot(...v.dir) - 1) < 1e-3, v.id);
  assert.ok(H.credito.includes('Z-Anatomy') && H.credito.includes('BodyParts3D') && H.credito.includes('CC BY-SA'));
  const lic = leer('modelos', 'LICENCIA.txt');
  assert.ok(lic.includes('hombro.glb') && lic.includes('hombro-formas.glb') && lic.includes('exportar_hombro.py'), 'LICENCIA.txt describe el hombro');
});

test('hombro: peso del .glb publicado (decisión 10, pendiente del usuario con esta cifra)', () => {
  // 1,53 MB comprimido tras el paso 2; 1,97 MB con lo dibujado del paso 2b, y lo mismo tras el 2c (2026-12-12;
  // docs/hombro/inventario.md); 2,25 MB con el esqueleto y los pesos del paso 3 (2026-12-13; los pesos de la piel
  // virtual, 4 + 4 bytes por vértice de lo que se deforma); 2,85 MB con las formas por ángulo del paso 3b (2026-12-13;
  // 47 piezas × 11 ángulos). Decisión 10 (usuario, 2026-12-13): un solo .glb por ahora, y medir en un móvil modesto cuando
  // el movimiento esté cerrado. Si crece, que sea a propósito. 4,26 MB con la flexión y la abducción coronal (paso 3c,
  // 2026-12-13; 61 piezas × 35 formas). Decisión 6 del paso 3c: 2,85 MB aceptado; medido en móvil emulado al cerrar las
  // elevaciones (tools/modelo-3d/medir-carga.mjs: 40 s hasta listo frente a 32 s con 2,85 MB y 26,5 s la rodilla, mediana de 3); si pesa
  // demasiado, las formas irán aparte: lo decide el usuario (inventario, «Paso 3c»). Paso 3d (decisión del usuario,
  // 2026-12-13): las formas van aparte (modelos/hombro-formas.glb, que el visor pide al entrar en un movimiento): el .glb que
  // se carga al abrir vuelve a 2,26 MB. Avisa si pasa de 2,3 MB (el que se carga al abrir) o si las formas pasan de 3 MB (2,84 con los
  // extremos de las rotaciones, 2026-12-24; antes 2,49, tope 2,5).
  const mb = statSync(join(RAIZ, H.archivo)).size / 1e6, mbf = statSync(join(RAIZ, H.formas)).size / 1e6;
  assert.ok(mb < 2.3, `hombro.glb pesa ${mb.toFixed(2)} MB`);
  assert.ok(mbf < 3, `hombro-formas.glb pesa ${mbf.toFixed(2)} MB`);
});

// ---------- Paso 2b: lo dibujado (tools/modelo-3d/hombro-dibujadas.mjs) ----------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = Math.hypot(...a); return a.map(x => x / l); };
const { cercaTri } = (await import('../../tools/modelo-3d/cartilago.mjs')).GEO;
// Malla con rejilla de celdas para buscar cerca; caja para descartar rápido
const malla = id => mallaPI(...geo(id));
const mallaPI = (P, I) => { const m = new Map(), c = 0.01, k = p => p.map(x => Math.floor(x / c)).join();
  for (let t = 0; t < I.length; t += 3) { const v = [0, 1, 2].map(e => pt(P, I[t + e])), lo = [0, 1, 2].map(q => Math.floor(Math.min(...v.map(x => x[q])) / c)), hi = [0, 1, 2].map(q => Math.floor(Math.max(...v.map(x => x[q])) / c));
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const q = [x, y, z].join(); (m.get(q) || m.set(q, []).get(q)).push(t); } }
  const mn = [0, 1, 2].map(q => Math.min(...Array.from({ length: P.length / 3 }, (_, i) => P[3 * i + q]))), mx = [0, 1, 2].map(q => Math.max(...Array.from({ length: P.length / 3 }, (_, i) => P[3 * i + q])));
  return { P, I, m, c, mn, mx }; };
// distancia con signo a la cara más cercana (positiva del lado de la normal), hasta `tope`; null si no hay nada
const firmada = (g, p, tope) => { let mejor = tope, s = null; const r = Math.ceil(tope / g.c), c = p.map(x => Math.floor(x / g.c)), vistos = new Set();
  for (let x = c[0] - r; x <= c[0] + r; x++) for (let y = c[1] - r; y <= c[1] + r; y++) for (let z = c[2] - r; z <= c[2] + r; z++) for (const t of g.m.get([x, y, z].join()) || []) { if (vistos.has(t)) continue; vistos.add(t);
    const a = pt(g.P, g.I[t]), b = pt(g.P, g.I[t + 1]), cc = pt(g.P, g.I[t + 2]), e = sub(p, cercaTri(p, a, b, cc)), d = Math.hypot(...e); if (d < mejor) { mejor = d; s = dot(e, cruz(sub(b, a), sub(cc, a))) >= 0 ? 1 : -1; } }
  return s === null ? null : s * mejor; };
// dentro de una malla cerrada: paridad de cortes con tres rayos, por mayoría (como contacto() de cartilago.mjs)
const DIRS = [unit([0.371, 0.588, 0.719]), unit([-0.642, 0.297, -0.707]), unit([0.153, -0.911, 0.383])];
const dentro = (g, o) => { if ([0, 1, 2].some(q => o[q] < g.mn[q] || o[q] > g.mx[q])) return false;
  return DIRS.reduce((s, d) => { let n = 0; for (let t = 0; t < g.I.length; t += 3) { const a = pt(g.P, g.I[t]), e1 = sub(pt(g.P, g.I[t + 1]), a), e2 = sub(pt(g.P, g.I[t + 2]), a), h = cruz(d, e2), det = dot(e1, h); if (Math.abs(det) < 1e-18) continue;
    const s0 = sub(o, a), u = dot(s0, h) / det; if (u < 0 || u > 1) continue; const q = cruz(s0, e1), v = dot(d, q) / det; if (v < 0 || u + v > 1) continue; if (dot(e2, q) / det > 0) n++; } return s + (n & 1); }, 0) >= 2; };
const C = D.CORTES, enCorte = (p, mm = 3) => { const e = mm / 1000; return p[1] < C.torax + e || p[1] > C.cuello - e || p[0] > C.medial - e || Math.abs(p[1] - C.brazo) < e + 0.016 && p[0] < 0.06; };
const OTRAS = H.piezas.filter(p => !D.PIEZAS.includes(p.id)).map(p => p.id);

test('hombro, paso 2b: cartílago de la cabeza humeral y de la glenoides, la capa de fuera de su hueso (Schleich 2017)', () => {
  // Grosor de Schleich 2017, tabla 2 (medias, mm): el del código es el de la tabla
  assert.deepEqual(D.GROSOR.glenoides, { anterior: { superior: 1.4, central: 1.5, inferior: 1.5 }, media: { superior: 1.4, central: 1.5, inferior: 1.5 }, posterior: { superior: 1.4, central: 1.4, inferior: 1.4 } });
  assert.deepEqual(D.GROSOR.humero, { anterior: { superior: 1.5, central: 1.5, inferior: 1.5 }, media: { superior: 1.5, central: 1.4, inferior: 1.3 }, posterior: { superior: 1.3, central: 1.3, inferior: 1.2 } });
  const g = { humero: malla('humero'), escapula: malla('escapula'), cartilago_humero: malla('cartilago_humero'), cartilago_glenoides: malla('cartilago_glenoides') };
  for (const [id, hueso, otro, otroCart] of [['cartilago_humero', 'humero', 'escapula', 'cartilago_glenoides'], ['cartilago_glenoides', 'escapula', 'humero', 'cartilago_humero']]) {
    const c = g[id], n = c.P.length / 3; let fuera = 0, lejos = 0, enOtro = 0, maxFuera = 0, maxDentro = 0;
    // cáscara: la cara de fuera, como mucho EPS_MM por fuera del hueso; la de dentro, el grosor por dentro (gltfpack
    // reordena los vértices: se distinguen por el lado del hueso en que quedan)
    for (let i = 0; i < n; i++) { const p = pt(c.P, i), d = firmada(g[hueso], p, 0.004);
      if (d === null) { lejos++; continue; } if (d >= 0) { fuera++; maxFuera = Math.max(maxFuera, d); } else maxDentro = Math.max(maxDentro, -d);
      if (dentro(g[otro], p) || dentro(g[otroCart], p)) enOtro++; }
    assert.equal(lejos, 0, `${id}: ${lejos} vértices a más de 4 mm de ${hueso}`);
    assert.ok(fuera >= 0.4 * n && maxFuera <= D.EPS_MM / 1000 + 5e-5, `${id}: cara de fuera (${fuera} de ${n} vértices, hasta ${(maxFuera * 1000).toFixed(2)} mm fuera de ${hueso})`);
    assert.ok(maxDentro < 0.0016, `${id}: hasta ${(maxDentro * 1000).toFixed(2)} mm dentro de ${hueso} (Schleich 2017: como mucho 1,5)`);
    assert.equal(enOtro, 0, `${id}: ${enOtro} vértices dentro de ${otro} o de ${otroCart}`);
  }
  // Tamaño (medida del modelo): la cabeza, más del doble de la glenoides
  const area = id => { const [P, I] = geo(id); let a = 0; for (let t = 0; t < I.length; t += 3) a += Math.hypot(...cruz(sub(pt(P, I[t + 1]), pt(P, I[t])), sub(pt(P, I[t + 2]), pt(P, I[t])))) / 2; return a / 2 * 1e4; };
  const ah = area('cartilago_humero'), ag = area('cartilago_glenoides');
  assert.ok(ah > 15 && ah < 30 && ag > 5 && ag < 11 && ah > 2 * ag, `áreas ${ah.toFixed(1)} y ${ag.toFixed(1)} cm²`);
});

test('hombro, paso 2b: cordones lateral y medial, de las divisiones de Z-Anatomy junto a la arteria axilar, fuera de hueso y vasos', () => {
  const vecinos = ['clavicula', 'escapula', 'humero', 'costilla_1', 'costilla_2', 'arteria_axilar', 'vena_axilar', 'plexo_cordon_post', 'pectoral_menor', 'subescapular'].map(id => [id, malla(id)]);
  for (const id of ['plexo_cordon_lateral', 'plexo_cordon_medial']) {
    const [P] = geo(id), n = P.length / 3, inicio = D.DIVISIONES[id.endsWith('lateral') ? 'lateral' : 'medial'].reduce((s, q) => s.map((x, k) => x + q[k] / 1000 / D.DIVISIONES[id.endsWith('lateral') ? 'lateral' : 'medial'].length), [0, 0, 0]);
    let cerca = Infinity, largo = 0; for (let i = 0; i < n; i++) cerca = Math.min(cerca, Math.hypot(...sub(pt(P, i), inicio)));
    assert.ok(cerca < D.RADIO_CORDON_MM / 1000 + 0.0005, `${id}: no sale de las divisiones (${(cerca * 1000).toFixed(1)} mm)`);
    for (const [otro, g] of vecinos) { let k = 0; for (let i = 0; i < n; i++) if (dentro(g, pt(P, i))) k++; assert.equal(k, 0, `${id}: ${k} vértices dentro de ${otro}`); }
    for (let i = 0; i < n; i++) largo = Math.max(largo, Math.hypot(...sub(pt(P, i), inicio)));
    assert.ok(largo > 0.025 && largo < 0.07, `${id}: ${(largo * 1000).toFixed(0)} mm`);
  }
  // el lateral por encima de la arteria, el medial por debajo, al final
  const fin = id => { const [P] = geo(id); let y = 0, n = 0; for (let i = 0; i < P.length / 3; i++) if (pt(P, i)[0] < 0.04) { y += P[3 * i + 1]; n++; } return y / n; };
  assert.ok(fin('plexo_cordon_lateral') > fin('plexo_cordon_medial'));
});

test('hombro, paso 2b: la piel cubre todo (abierta solo en los cortes) y nada se mete en el tejido subcutáneo', () => {
  const piel = malla('piel'), grasa = malla('grasa_subcutanea'), fuera = {}, enGrasa = {};
  // bordes de la piel: todos en un plano de corte
  const [Pp, Ip] = geo('piel'), cuenta = new Map(), clave = i => pt(Pp, i).map(x => x.toFixed(5)).join();
  for (let t = 0; t < Ip.length; t += 3) for (let e = 0; e < 3; e++) { const a = clave(Ip[t + e]), b = clave(Ip[t + (e + 1) % 3]), q = a < b ? a + '|' + b : b + '|' + a; cuenta.set(q, (cuenta.get(q) || 0) + 1); }
  const bordes = [...cuenta].filter(([, n]) => n === 1).map(([q]) => q.split('|')[0].split(',').map(Number));
  assert.ok(bordes.length > 100 && bordes.every(p => enCorte(p, 1)), 'la piel solo se abre en los cortes');
  for (const id of OTRAS) { const [P] = geo(id); let a = 0, b = 0;
    for (let i = 0; i < P.length / 3; i++) { const p = pt(P, i); if (enCorte(p)) continue;
      const d = firmada(piel, p, 0.02); if (d !== null && d > 0) a++;
      if (!D.SUBCUTANEAS.includes(id)) { const g = firmada(grasa, p, 0.004); if (g !== null && g < -0.0002 && dentro(grasa, p)) b++; } }
    if (a) fuera[id] = a; if (b) enGrasa[id] = b; }
  assert.deepEqual(fuera, {}, 'vértices por fuera de la piel');
  assert.deepEqual(enGrasa, {}, 'vértices dentro del tejido subcutáneo');
  // la cara de fuera del subcutáneo, bajo la piel
  const [Pg] = geo('grasa_subcutanea'); let sobre = 0; for (let i = 0; i < Pg.length / 3; i++) { const p = pt(Pg, i); if (enCorte(p)) continue; const d = firmada(piel, p, 0.02); if (d !== null && d > 0) sobre++; }
  assert.equal(sobre, 0, 'el subcutáneo asoma por la piel');
});

test('hombro, paso 2b: las cuatro zonas sin rótulo, marcadas con la geometría del modelo y en su sitio', () => {
  const z = JSON.parse(leer(H.puntos)), dist = (id, p) => Math.abs(firmada(malla(id), p, 0.03) ?? 1);
  // espacio subacromial: entre el acromion y la cabeza, a pocos mm de los dos
  assert.ok(dist('humero', z.espacio_subacromial) < 0.004 && dist('escapula', z.espacio_subacromial) < 0.004 && z.espacio_subacromial[1] > 0.015);
  // intervalo de los rotadores: por delante y por encima del centro de la cabeza, junto a la coracoides
  assert.ok(z.intervalo_de_los_rotadores[2] > 0 && z.intervalo_de_los_rotadores[1] > 0 && Math.hypot(...sub(z.intervalo_de_los_rotadores, z.apofisis_coracoides)) < 0.04);
  // receso axilar: por debajo de la glenoides y del cuello anatómico
  assert.ok(z.receso_axilar[1] < z.fosa_glenoidea[1] && z.receso_axilar[1] < z.cuello_anatomico[1]);
  // espacio escapulotorácico: por delante de la escápula (entre ella y las costillas) y medial a la glenoides
  assert.ok(z.espacio_escapulotoracico[0] > z.fosa_glenoidea[0] + 0.03 && dist('escapula', z.espacio_escapulotoracico) < 0.015);
});

// ---------- Músculos bajo la fascia (paso 5c de la rodilla, aplicado al hombro; exportar_hombro.py) ----------
test('hombro, bajo la fascia: ningún músculo atraviesa las fascias de la capa 3 ni se mete en un hueso por ello', () => {
  const lista = nombre => { const m = py.match(new RegExp(`^${nombre} = \\[([^\\]]*)\\]`, 'm')); assert.ok(m, nombre); return [...m[1].matchAll(/'([a-z0-9_]+)'/g)].map(x => x[1]); };
  const FASCIAS = lista('FASCIAS'), BAJO = lista('BAJO');
  const num = nombre => +py.match(new RegExp(`^${nombre} = ([0-9.]+)`, 'm'))[1];
  const BAJO_MM = num('BAJO_FASCIA'), LATERAL = num('LATERAL'), RADIO = num('RADIO_FASCIA');
  assert.equal(BAJO_MM, 0.0015, 'como la rodilla');
  // Las fascias de la capa 3 (la clavipectoral, de la 6, envuelve al pectoral menor: no lo tapa) y todos los músculos
  assert.deepEqual(FASCIAS.sort(), H.piezas.filter(p => p.tipo === 'fascia' && p.capa === 3).map(p => p.id).sort());
  assert.deepEqual(BAJO.sort(), H.piezas.filter(p => p.tipo === 'musculo' || p.tipo === 'tendon').map(p => p.id).sort());
  // Las fascias juntas (normal de cada triángulo: la de Z-Anatomy, hacia fuera) y los huesos
  const P = [], I = []; for (const id of FASCIAS) { const [p, i] = geo(id), o = P.length / 3; P.push(...p); I.push(...Array.from(i, x => x + o)); }
  const F = mallaPI(Float64Array.from(P), Uint32Array.from(I));
  // aristas de borde de las fascias (por posición: gltfpack puede repetir vértices)
  const clave = i => pt(F.P, i).map(x => x.toFixed(6)).join(), arista = (i, j) => { const a = clave(i), b = clave(j); return a < b ? a + '|' + b : b + '|' + a; };
  const usos = new Map(); for (let t = 0; t < F.I.length; t += 3) for (let e = 0; e < 3; e++) { const q = arista(F.I[t + e], F.I[t + (e + 1) % 3]); usos.set(q, (usos.get(q) || 0) + 1); }
  // dentro de un hueso: como dentro(), pero con los triángulos de cada hueso repartidos, para cada rayo, en una rejilla
  // del plano perpendicular a él (aquí se prueban decenas de miles de puntos)
  const rejillaRayos = g => DIRS.map(d => { const u = unit(cruz(d, Math.abs(d[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])), w = cruz(d, u), c = 0.005, m = new Map();
    for (let t = 0; t < g.I.length; t += 3) { const v = [0, 1, 2].map(e => pt(g.P, g.I[t + e])), a = v.map(x => dot(x, u)), b = v.map(x => dot(x, w));
      for (let i = Math.floor(Math.min(...a) / c); i <= Math.floor(Math.max(...a) / c); i++) for (let j = Math.floor(Math.min(...b) / c); j <= Math.floor(Math.max(...b) / c); j++) { const q = i + ',' + j; (m.get(q) || m.set(q, []).get(q)).push(t); } }
    return { d, u, w, c, m }; });
  const dentroRapido = (g, R, o) => { if ([0, 1, 2].some(q => o[q] < g.mn[q] || o[q] > g.mx[q])) return false;
    return R.reduce((s, { d, u, w, c, m }) => { let n = 0; for (const t of m.get(Math.floor(dot(o, u) / c) + ',' + Math.floor(dot(o, w) / c)) || []) { const a = pt(g.P, g.I[t]), e1 = sub(pt(g.P, g.I[t + 1]), a), e2 = sub(pt(g.P, g.I[t + 2]), a), h = cruz(d, e2), det = dot(e1, h); if (Math.abs(det) < 1e-18) continue;
      const s0 = sub(o, a), uu = dot(s0, h) / det; if (uu < 0 || uu > 1) continue; const q = cruz(s0, e1), v = dot(d, q) / det; if (v < 0 || uu + v > 1) continue; if (dot(e2, q) / det > 0) n++; } return s + (n & 1); }, 0) >= 2; };
  const huesos = H.piezas.filter(p => p.tipo === 'hueso').map(p => { const g = malla(p.id); return [g, rejillaRayos(g)]; }), enHueso = p => huesos.some(([g, R]) => dentroRapido(g, R, p));
  // punto más cercano de la fascia (hasta RADIO): vector desde él, normal de su triángulo y si cae en una arista de borde
  const enSegmento = (q, a, b) => { const ab = sub(b, a), t = Math.max(0, Math.min(1, dot(sub(q, a), ab) / dot(ab, ab))); return Math.hypot(...sub(q, a.map((x, k) => x + t * ab[k]))) < 1e-7; };
  const cercano = p => { let mejor = RADIO, r = null; const k = Math.ceil(RADIO / F.c), c = p.map(x => Math.floor(x / F.c)), vistos = new Set();
    for (let x = c[0] - k; x <= c[0] + k; x++) for (let y = c[1] - k; y <= c[1] + k; y++) for (let z = c[2] - k; z <= c[2] + k; z++) for (const t of F.m.get([x, y, z].join()) || []) { if (vistos.has(t)) continue; vistos.add(t);
      const a = pt(F.P, F.I[t]), b = pt(F.P, F.I[t + 1]), cc = pt(F.P, F.I[t + 2]), q = cercaTri(p, a, b, cc), e = sub(p, q), d = Math.hypot(...e); if (d < mejor) { mejor = d; r = { e, n: unit(cruz(sub(b, a), sub(cc, a))), q, t }; } }
    if (r) r.borde = [0, 1, 2].some(e => { const i = F.I[r.t + e], j = F.I[r.t + (e + 1) % 3]; return usos.get(arista(i, j)) === 1 && enSegmento(r.q, pt(F.P, i), pt(F.P, j)); });
    return r; };
  const cruzan = {}, masEnHueso = {}; let n = 0, junto = 0, banda = 0;   // banda: los que quedan a BAJO_FASCIA por dentro
  for (const id of BAJO) { const [Pm] = geo(id);
    for (let i = 0; i < Pm.length / 3; i++) { const p = pt(Pm, i); if (enCorte(p, 1)) continue; const c = cercano(p); if (!c) continue; junto++;   // en los planos de corte, músculo y fascia acaban juntos
      const s = dot(c.e, c.n), lat = Math.hypot(...sub(c.e, c.n.map(x => x * s)));
      if (c.borde && lat > LATERAL - 2e-4) continue;   // más allá del borde de la fascia (margen: cuantización de gltfpack)
      if (s > 0) { const destino = sub(p, c.n.map(x => x * (s + BAJO_MM)));
        // se queda por fuera solo si meterlo lo llevaría dentro de un hueso (donde la fascia se inserta en él)
        if (!enHueso(destino)) cruzan[id] = (cruzan[id] || 0) + 1; else n++; }
      else if (s > -BAJO_MM - 2e-4 && s < -BAJO_MM + 2e-4) banda++; } }
  assert.ok(junto > 10000, `${junto} vértices de músculo a menos de ${RADIO * 1000} mm de la fascia`);
  assert.deepEqual(cruzan, {}, 'vértices de músculo por fuera de la fascia');
  assert.ok(n <= 20, `${n} vértices por fuera donde la fascia se inserta en un hueso (medido: 12)`);
  assert.ok(banda > 3000, `${banda} vértices a ${BAJO_MM * 1000} mm bajo la fascia`);
  // Nada se mete en un hueso: vértices de cada músculo dentro de un hueso (en sus inserciones, así viene de Z-Anatomy),
  // como mucho los que tenía el modelo antes de este paso (medido en el hombro.glb del paso 2b, 2026-12-12)
  const ANTES = { deltoides_clavicular: 199, deltoides_acromial: 45, deltoides_espinal: 97, trapecio_descendente: 62, trapecio_transverso: 31,
    trapecio_ascendente: 24, pectoral_mayor_clavicular: 5, pectoral_mayor_esternocostal: 53, dorsal_ancho: 76, esternocleidomastoideo: 54,
    triceps_largo: 127, triceps_lateral: 62, triceps_medial: 62, biceps_corto: 8, braquial: 14, supraespinoso: 125, infraespinoso: 88,
    redondo_menor: 39, subescapular: 145, redondo_mayor: 78, coracobraquial: 38, pectoral_menor: 152, subclavio: 13, serrato_anterior: 23,
    romboides_mayor: 84, romboides_menor: 4, elevador_escapula: 29, escaleno_anterior: 32, escaleno_medio: 37, escaleno_posterior: 29,
    tendon_biceps_largo: 3 };
  for (const id of BAJO) { const [Pm] = geo(id); let k = 0; for (let i = 0; i < Pm.length / 3; i++) if (enHueso(pt(Pm, i))) k++;
    if (k > (ANTES[id] || 0)) masEnHueso[id] = `${k} (antes ${ANTES[id] || 0})`; }
  assert.deepEqual(masEnHueso, {}, 'más vértices de músculo dentro de un hueso que antes de meterlos bajo la fascia');
});
