// kinatomia · el modelo del hombro (paso 2: exportación; docs/hombro/inventario.md, decisiones aceptadas el
// 2026-12-12): modelos/hombro.glb y hombro-puntos.json frente a data/modelo3d.js y tools/modelo-3d/exportar_hombro.py.
// Sin movimiento todavía. Lo ejecuta tests/unit.js.
import { assert, leer, test, RAIZ } from './comun.mjs';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { bordesGLB, glbPlano, triangulosDelReves } from './modelo3d.mjs';
const { MODELOS_3D, SISTEMAS_3D, TIPOS_PIEZA, CAPAS_3D } = await import('../../data/modelo3d.js');
const L = await import('../../lib/modelo3d.js');
const { tapasDe, LUZ } = await import('../../tools/modelo-3d/vasos-huecos.mjs');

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
const rangoY = id => { const [P] = geo(id); let a = Infinity, b = -Infinity; for (let i = 1; i < P.length; i += 3) { a = Math.min(a, P[i]); b = Math.max(b, P[i]); } return [a, b]; };

test('hombro: cada malla del .glb es una pieza de data/modelo3d.js, y al revés (145)', () => {
  const ids = H.piezas.map(p => p.id);
  assert.equal(new Set(ids).size, ids.length, 'ids repetidos');
  assert.equal(ids.length, 145, 'el recorte recomendado: 144 mallas de Z-Anatomy y el tendón del bíceps');
  assert.deepEqual([...L.mallasGLB(bin(H.archivo))].sort(), [...ids].sort());
});

test('hombro: la lista cerrada del exportador es la de data/modelo3d.js, sin vísceras ni nada no comercial', () => {
  // Mismo orden; el tendón del bíceps no está en PIEZAS: sale del corte de la cabeza larga (TENDON)
  assert.deepEqual(PIEZAS_PY.map(p => p.id), H.piezas.map(p => p.id).filter(id => id !== 'tendon_biceps_largo'));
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
    assert.ok(Number.isInteger(p.capa) && p.capa >= 3 && p.capa <= 9, `${p.id}: capa ${p.capa}`);
    assert.ok(sis.includes(p.sistema) && p.sistema !== 'piel', `${p.id}: sistema ${p.sistema}`);
    assert.ok(!('anatomia' in p), p.id);
  }
  const capa = id => H.piezas.find(p => p.id === id).capa;
  // Opción A: deltoides (4) por fuera de las bursas subacromial y subdeltoidea (5), por fuera del manguito (6)
  assert.ok(capa('deltoides_acromial') === 4 && capa('bursa_subacromial') === 5 && capa('bursa_subdeltoidea') === 5 && capa('supraespinoso') === 6);
  assert.deepEqual(H.piezas.filter(p => p.capa === 5).map(p => p.id).sort(), ['bursa_subacromial', 'bursa_subdeltoidea']);
  assert.equal(capa('tendon_biceps_largo'), 6);
  // Capa 9: huesos y cartílagos costales; rodete y discos AC/EC como menisco, discos intervertebrales como cartílago
  assert.ok(H.piezas.filter(p => p.capa === 9).every(p => p.tipo === 'hueso' || /^cartilago_costal_/.test(p.id)));
  assert.equal(H.piezas.find(p => p.id === 'rodete_glenoideo').tipo, 'menisco');
  assert.ok(H.piezas.filter(p => /^disco_[ct]\d/.test(p.id)).every(p => p.tipo === 'cartilago' && p.capa === 8));
  // Pendiente (decisión 3): piel, tejido subcutáneo, cartílago articular y cordones lateral y medial aún sin dibujar.
  // Cuando se dibujen, este test cambia a propósito.
  for (const id of ['piel', 'grasa_subcutanea', 'cartilago_humero', 'cartilago_glenoides', 'plexo_cordon_lateral', 'plexo_cordon_medial'])
    assert.ok(!H.piezas.some(p => p.id === id), `${id} ya está: actualiza este test y docs/hombro/inventario.md`);
  assert.ok(!H.piezas.some(p => p.capa <= 2) && H.capaEntrada === 3);
  // Se entra en la 3 y «Poner capa» no va más allá (no hay piel ni grasa); «Quitar capa» recorre 3 → 9
  const E = L.estadoInicial3d(H);
  assert.equal(L.ponerCapa(H, E), 3);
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
  const abiertas = Object.entries(bordesGLB(bin(H.archivo))).filter(([id, n]) => n > 0 && !LAMINAS.includes(id) && n > (tol[id] || 0) + (GLTF[id] || 0));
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
  assert.equal(H.zonas.length, 21);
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
  assert.ok(lic.includes('hombro.glb') && lic.includes('exportar_hombro.py'), 'LICENCIA.txt describe el hombro');
});

test('hombro: peso del .glb publicado (decisión 10, pendiente del usuario con esta cifra)', () => {
  // 1,53 MB comprimido el 2026-12-12 (docs/hombro/inventario.md, «Paso 2»). Si crece, que sea a propósito.
  const mb = statSync(join(RAIZ, H.archivo)).size / 1e6;
  assert.ok(mb < 1.7, `hombro.glb pesa ${mb.toFixed(2)} MB`);
});
