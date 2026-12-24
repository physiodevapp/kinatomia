// kinatomia · el movimiento del hombro (paso 3; docs/hombro/inventario.md, «Paso 3»): el esqueleto y los pesos de
// modelos/hombro.glb (tools/modelo-3d/hombro-esqueleto.mjs), el motor de la cadena tórax–clavícula–escápula–húmero
// (girosHombro de lib/movimiento3d.js) frente a su fuente, el deslizamiento escapulotorácico (hombro-contacto.mjs), la
// rotación axial (Kolz 2021), las formas por ángulo (hombro-formas.mjs) y el criterio
// de «suficientemente bueno» (criterio-hombro.mjs). Lo ejecuta tests/unit.js.
import { assert, leer, test, RAIZ } from './comun.mjs';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { glbPlano } from './modelo3d.mjs';
const { MODELOS_3D } = await import('../../data/modelo3d.js');
const { MOVIMIENTOS_3D } = await import('../../data/movimientos3d.js');
const { REFERENCIAS } = await import('../../data/referencias.js');
const MV = await import('../../lib/movimiento3d.js');
const E = await import('../../tools/modelo-3d/hombro-esqueleto.mjs');
const C = await import('../../tools/modelo-3d/criterio-hombro.mjs');
const K = await import('../../tools/modelo-3d/hombro-contacto.mjs');

const H = MODELOS_3D.hombro, glb = readFileSync(join(RAIZ, H.archivo)), ESQ = JSON.parse(leer(H.esqueleto));
const PTS = { ...JSON.parse(leer(H.puntos)), ...ESQ.puntos }, MOV = MOVIMIENTOS_3D.hombro.find(m => m.id === 'elevacion_plano_escapular');
// las elevaciones (tanda i) y las rotaciones (tanda ii, paso 4)
const ELEV = MOVIMIENTOS_3D.hombro.filter(m => !m.hombro.rotacion), ROT = MOVIMIENTOS_3D.hombro.filter(m => m.hombro.rotacion);
const cerca = (a, b, mm = 1e-3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * 1000 <= mm;

test('hombro, paso 3: puntos del esqueleto con la huella del .glb publicado, y no son zonas', () => {
  assert.equal(ESQ.glb, createHash('sha256').update(glb).digest('hex'), 'modelos/hombro-esqueleto.json es de otro .glb: tools/modelo-3d/hombro-esqueleto.mjs --sellar');
  assert.deepEqual(Object.keys(ESQ.puntos), MV.PUNTOS_HOMBRO);
  for (const k of MV.PUNTOS_HOMBRO) assert.ok(!H.zonas.some(z => z.id === k), `${k} no es una zona (contrato de ids)`);
  // centrado en la cabeza humeral; ISB: IJ por encima de PX, C7 por encima de T8, AA lateral a TS, AI por debajo de todo
  const p = ESQ.puntos;
  assert.ok(Math.hypot(...p.centro_cabeza_humeral) < 0.006 && ESQ.radioCabezaMm > 18 && ESQ.radioCabezaMm < 26, 'centro y radio de la cabeza');
  assert.ok(p.incisura_yugular[1] > p.xifoides[1] && p.c7[1] > p.t8[1] && p.angulo_acromial[0] < p.trigono_espinal[0] && p.angulo_inferior[1] < p.trigono_espinal[1] - 0.08);
  assert.ok(p.articulacion_ec[0] > p.articulacion_ac[0] + 0.1, 'la esternoclavicular, medial');
});

test('hombro, paso 3: esqueleto del .glb (un hueso por segmento y sus intermedios) y piel virtual', () => {
  const { json: J, vista } = glbPlano(new Uint8Array(glb)), segs = MV.segmentosHombro();
  assert.equal(J.skins?.length, 1);
  assert.deepEqual(J.skins[0].joints.map(j => J.nodes[j].name), segs.map(s => 'seg_' + s));
  for (const j of J.skins[0].joints) { const n = J.nodes[j]; assert.ok(!n.translation && !n.rotation && !n.scale && !n.matrix, `${n.name}: en el origen y sin giro`); }
  const hijoDe = {}; J.nodes.forEach((n, i) => (n.children || []).forEach(c => { hijoDe[J.nodes[c].name] = n.name; }));
  const rigida = Object.fromEntries(Object.entries(E.RIGIDAS).flatMap(([s, ids]) => ids.map(id => [id, s])));
  const leer = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], dv = vista(a.bufferView), paso = v.byteStride || 4; return Array.from({ length: a.count }, (_, n) => [0, 1, 2, 3].map(c => dv.getUint8((a.byteOffset || 0) + n * paso + c))); };
  const vecinosCadena = new Set(); for (const [par, fs] of Object.entries(MV.INTERMEDIOS_HOMBRO)) { const [a, b] = par.split('_'), cad = [a, ...fs.map(f => `${par}_${f}`), b]; for (let i = 0; i + 1 < cad.length; i++) vecinosCadena.add(cad[i] + '|' + cad[i + 1]).add(cad[i + 1] + '|' + cad[i]); }
  let deformadas = 0;
  for (const n of J.nodes) { if (n.mesh === undefined) continue; const pr = J.meshes[n.mesh].primitives[0], s = rigida[n.name];
    if (s) { assert.equal(pr.attributes.JOINTS_0, undefined, `${n.name}: rígida, sin piel`); assert.equal(hijoDe[n.name], s === 'torax' ? undefined : 'seg_' + s, `${n.name}: cuelga de su hueso`); continue; }
    assert.equal(n.skin, 0, `${n.name}: con piel`); deformadas++;
    const Jt = leer(pr.attributes.JOINTS_0), W = leer(pr.attributes.WEIGHTS_0);
    for (let i = 0; i < W.length; i++) { assert.equal(W[i].reduce((a, b) => a + b, 0), 255, `${n.name}: pesos que suman 1`);
      const usados = [0, 1, 2, 3].filter(k => W[i][k]).map(k => segs[Jt[i][k]]);
      assert.ok(usados.length <= 2 && (usados.length < 2 || vecinosCadena.has(usados.join('|'))), `${n.name}, vértice ${i}: ${usados}`); } }
  assert.ok(deformadas >= 90, `${deformadas} piezas con piel`);
});

test('hombro, pasos 3, 3d y 3e: la elevación en el plano de la escápula, sin problemas y con su fuente leída (Henninger 2025; Kai 2016 y Kolz 2021, para comparar)', () => {
  assert.deepEqual(MV.problemasMovimiento(MOV, { puntos: PTS, registro: REFERENCIAS }), []);
  assert.ok(REFERENCIAS['Kai 2016'].doi === '10.1589/jpts.28.1876' && REFERENCIAS['Kolz 2021'], 'Kai 2016 y Kolz 2021 siguen en el registro (para comparar)');
  assert.deepEqual(MOV.rango, [14, 130], 'el plano escapular, hasta 130° (decisión 3 del paso 3e: lo que cubren los 20 sujetos de Henninger 2025)');
  assert.deepEqual(MOV.hombro.ritmo.angulos, [30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130]);
  assert.ok(MV.problemasMovimiento({ ...MOV, rango: [14, 140] }, { puntos: PTS, registro: REFERENCIAS }).some(x => /pasa de lo que mide la fuente/.test(x)), 'no se extrapola más allá de la tabla');
  assert.ok(MV.problemasMovimiento({ ...MOV, rango: [20, 120], referencia: 20 }, { puntos: PTS, registro: REFERENCIAS }).some(x => /reposo del modelo/.test(x)), 'la referencia es el reposo del modelo');
});

test('hombro, pasos 3c y 3d: los tres movimientos con Henninger 2025, en el plano medido, que va en su nombre', () => {
  const ids = MOVIMIENTOS_3D.hombro.map(m => m.id);
  assert.deepEqual(ids, ['elevacion_plano_escapular', 'elevacion_flexion', 'elevacion_abduccion', 'rotacion_0', 'rotacion_90']);
  assert.ok(REFERENCIAS['Henninger 2025']?.doi === '10.5281/zenodo.17632996', 'Henninger 2025 en el registro, con el DOI del depósito');
  assert.ok(leer('modelos', 'LICENCIA.txt').includes('10.5281/zenodo.17632996'), 'atribución CC BY 4.0 de los datos en LICENCIA.txt');
  const T = MV.reposoHombro(PTS).T, col = k => [T[0][k], T[1][k], T[2][k]], d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], u0 = [0, 1, 2].map(i => PTS.eje_humero_distal[i] - PTS.centro_cabeza_humeral[i]);
  // planos medidos en los datos (henninger-ritmo.py, media de los 20 en el rango que cubren todos): SA 34,2°, FE 74,9°, CA 20,8°
  for (const [id, plano, desde, hasta] of [['elevacion_plano_escapular', 34, 30, 130], ['elevacion_flexion', 75, 40, 130], ['elevacion_abduccion', 21, 30, 130]]) {
    const m = MOVIMIENTOS_3D.hombro.find(x => x.id === id), H = m.hombro;
    assert.deepEqual(MV.problemasMovimiento(m, { puntos: PTS, registro: REFERENCIAS }), [], id);
    assert.equal(H.planoElevacion, plano, `${id}: el plano medido`); assert.ok(m.nombre.includes(`${plano}°)`) && m.nombre.length <= 32, `${id}: el plano en el nombre, que cabe en el móvil («${m.nombre}»)`);
    assert.equal(H.planoDesde, desde, `${id}: el plano, desde el primer ángulo de la tabla`);
    assert.deepEqual(m.rango, [14, hasta]); assert.equal(m.fuente, 'Henninger 2025');
    assert.equal(H.ritmo.fuente, 'Henninger 2025'); assert.equal(H.rotacionAxial.fuente, 'Henninger 2025'); assert.equal(H.rotacionAxial.secuencia, 'YXY');
    assert.equal(H.ritmo.angulos[0], desde); assert.equal(H.ritmo.angulos.at(-1), hasta); assert.deepEqual(H.rotacionAxial.angulos, H.ritmo.angulos);
    assert.ok(!H.ritmo.clavicula, `${id}: los datos no traen la clavícula`);
    // el plano real del húmero en el modelo es el del nombre, desde planoDesde
    for (let e = desde; e <= hasta; e += 10) { const u = MV.transformacionesHombro(m, e, PTS).humero.R.map(f => d(f, u0)), f = Math.atan2(d(u, col(0)), d(u, col(2))) * 180 / Math.PI;
      assert.ok(Math.abs(f - plano) < 0.05, `${id} a ${e}°: el húmero va en un plano de ${f.toFixed(2)}° y no de ${plano}°`); }
  }
});

test('hombro, paso 3: el motor — reposo quieto, cadena unida, elevación pedida y escápula como en la fuente', () => {
  for (const MOV of ELEV) motorHombro(MOV);
});
function motorHombro(MOV) {
  const r = MV.reposoHombro(PTS);
  assert.ok(Math.abs(r.elevacion - MOV.referencia) < 0.5, `reposo a ${r.elevacion.toFixed(2)}°`);
  const g0 = MV.girosHombro(MOV, MOV.referencia, PTS);
  for (const [s, gs] of Object.entries(g0)) for (const k of Object.keys(PTS)) assert.ok(cerca(MV.aplicarGiros(PTS[k], gs), PTS[k]), `${s} se mueve en el reposo`);
  const T = r.T, Tt = [0, 1, 2].map(i => T.map(f => f[i])), mx = (A, B) => A.map(f => [0, 1, 2].map(j => f[0] * B[0][j] + f[1] * B[1][j] + f[2] * B[2][j]));
  const tabla = (serie, e) => MV.interpolar(MOV.hombro.ritmo.angulos.map((a, i) => [a, serie[i]]), e);
  for (const e of [14, 20, 35, 60, 90, 115, 120, 125, 130].filter(x => x <= MOV.rango[1])) {
    const X = MV.transformacionesHombro(MOV, e, PTS), ap = (A, p) => [0, 1, 2].map(i => A.R[i][0] * p[0] + A.R[i][1] * p[1] + A.R[i][2] * p[2] + A.t[i]);
    // la acromioclavicular se separa lo que dice el deslizamiento (a lo largo de la clavícula), ni más ni menos
    const D = MV.deslizamientoHombro(MOV.hombro, e), sep = Math.hypot(...[0, 1, 2].map(k => ap(X.clavicula, PTS.articulacion_ac)[k] - ap(X.escapula, PTS.articulacion_ac)[k])) * 1000;
    assert.ok(Math.abs(sep - D.separacionAC) < 1e-3, `${e}°: la acromioclavicular se separa ${sep.toFixed(3)} mm y no ${D.separacionAC}`);
    assert.ok(cerca(ap(X.escapula, PTS.centro_cabeza_humeral), ap(X.humero, PTS.centro_cabeza_humeral)), `${e}°: la cabeza se sale de la glenoides`);
    assert.ok(cerca(ap(X.clavicula, PTS.articulacion_ec), PTS.articulacion_ec), `${e}°: la esternoclavicular se mueve`);
    const u = MV.elevacionDe([0, 1, 2].map(i => X.humero.R[i][0] * (PTS.eje_humero_distal[0] - PTS.centro_cabeza_humeral[0]) + X.humero.R[i][1] * (PTS.eje_humero_distal[1] - PTS.centro_cabeza_humeral[1]) + X.humero.R[i][2] * (PTS.eje_humero_distal[2] - PTS.centro_cabeza_humeral[2])), T);
    // la referencia (14°) es el reposo del modelo redondeado (13,98°): el motor corre la elevación esa diferencia
    assert.ok(Math.abs(u - (e + r.elevacion - MOV.referencia)) < 0.05, `${e}°: elevación humerotorácica ${u.toFixed(2)}°`);
    // la escápula: ángulos ISB (YXZ) respecto al tórax = reposo + cambio de Kai 2016 (desde el reposo del modelo) + el
    // desvío del deslizamiento escapulotorácico (del modelo, paso 3b)
    const ang = MV.eulerYXZ(mx(Tt, mx(X.escapula.R, MV.marcoEscapula(PTS)))), S = MV.SIGNOS_HOMBRO.escapula, esc = MOV.hombro.ritmo.escapula;
    for (const [k, [i, sg]] of Object.entries(S)) { const esperado = r.escapula[i] + sg * (tabla(esc[k], e) - tabla(esc[k], MOV.referencia) + D.escapula[k]);
      assert.ok(Math.abs(ang[i] - esperado) < 0.01, `${MOV.id} a ${e}°, escápula ${k}: ${ang[i].toFixed(2)} y no ${esperado.toFixed(2)}`); }
  }
  // un intermedio está entre sus dos huesos: el de escápula y húmero al 50 % gira, respecto a la escápula, la mitad que el húmero
  const g = MV.girosHombro(MOV, 90, PTS), rot = gs => { const o = MV.aplicarGiros([0, 0, 0], gs), c = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(e => MV.aplicarGiros(e, gs).map((x, k) => x - o[k])); return [0, 1, 2].map(i => c.map(v => v[i])); };
  const rel = gs => MV.ejeAngulo(mx([0, 1, 2].map(i => rot(g.escapula).map(f => f[i])), rot(gs))).grados;
  assert.ok(Math.abs(rel(g.escapula_humero_50) - rel(g.humero) / 2) < 0.01, `intermedio: ${rel(g.escapula_humero_50).toFixed(2)}° de ${rel(g.humero).toFixed(2)}°`);
}

// El deslizamiento escapulotorácico (paso 3b): en cada ángulo de la tabla, la escápula a 2 mm o más del tórax, la clavícula no
// más cerca de él que lo pedido y la acromioclavicular sin meterse una en otra; entre dos ángulos (interpolado), nada dentro.
const CTX = await K.preparar();
test('hombro, paso 3b: deslizamiento escapulotorácico — la escápula ya no entra en el tórax en ningún ángulo', () => {
  for (const M of MOVIMIENTOS_3D.hombro) { const X = e => MV.transformacionesHombro(M, e, PTS), h = (e, hueso) => K.holgura(CTX, M, e, null, hueso, X(e));
    const separado = M.hombro.rotacion?.brazo === 'separado';
    for (const [e] of M.hombro.deslizamiento.tabla) { if (e === M.referencia && !separado) continue;
      assert.ok(h(e) >= K.HOLGURA_MM - 0.01, `${M.id} a ${e}°: escápula a ${h(e).toFixed(2)} mm del tórax`); assert.ok(h(e, 'clavicula') >= 1.99, `${M.id} a ${e}°: clavícula a ${h(e, 'clavicula').toFixed(2)} mm`);
      assert.equal(K.acDentro(CTX, X(e)), 0, `${M.id} a ${e}°: clavícula y escápula una en otra`);
      // paso 3c: la esternoclavicular, no más dentro que en reposo
      assert.ok(K.ecDentro(CTX, X(e)) - CTX.ec0 <= K.EC_TOLERANCIA_MM2 + 1e-6, `${M.id} a ${e}°: clavícula y tórax uno en otro (${(K.ecDentro(CTX, X(e)) - CTX.ec0).toFixed(1)} mm²)`); }
    for (let e = M.rango[0] + 1; e <= M.rango[1]; e += 5) assert.ok(h(e) >= 0, `${M.id} a ${e}°: la escápula entra en el tórax (${h(e).toFixed(2)} mm)`);
    for (const f of M.hombro.deslizamiento.tabla) assert.ok(Math.hypot(f[4], f[5], f[6]) <= 12 && f[7] <= 3, `${M.id} a ${f[0]}°: desvío de la escápula ${Math.hypot(f[4], f[5], f[6]).toFixed(1)}°, separación AC ${f[7]} mm`); }
  // sin el deslizamiento, con el ritmo de la fuente, la escápula entra en el tórax desde 50° (paso 3d, Henninger 2025: 2 mm a
  // 50°, 6 mm a 90°; con Kai 2016, en los pasos 3 a 3c, también)
  const libre = { ...MOV, hombro: { ...MOV.hombro, deslizamiento: null } };
  assert.ok(K.holgura(CTX, libre, 50, {}) < 0 && K.holgura(CTX, libre, 90, {}) < 0, 'sin deslizamiento entra');
  // lo que se aparta de la fuente, acotado (si crece, se dice en el inventario): escápula, 12° como mucho del todo
  for (const f of MOV.hombro.deslizamiento.tabla) assert.ok(Math.hypot(f[4], f[5], f[6]) <= 12 && f[7] <= 3, `${f[0]}°: desvío de la escápula ${Math.hypot(f[4], f[5], f[6]).toFixed(1)}°, separación AC ${f[7]} mm`);
});

test('hombro, pasos 3c y 3d: la rotación axial de los tres movimientos sigue a Henninger 2025 (el cambio, Y-X\'-Y\'\')', () => {
  const T = MV.reposoHombro(PTS).T, u0 = [0, 1, 2].map(i => PTS.eje_humero_distal[i] - PTS.centro_cabeza_humeral[i]), vuelta = d => d - 360 * Math.round(d / 360);
  for (const M of ELEV) { const RA = M.hombro.rotacionAxial, ax = e => MV.axialHumero(MV.transformacionesHombro(M, e, PTS).humero.R, u0, T, 'YXY'), a0 = ax(RA.angulos[0]);
    for (let e = RA.angulos[0]; e <= M.rango[1]; e += 5) { const esperado = MV.interpolar(RA.angulos.map((a, i) => [a, RA.externa[i]]), e) - RA.externa[0];
      assert.ok(Math.abs(vuelta(ax(e) - a0 - esperado)) < 0.01, `${M.id} a ${e}°: ${vuelta(ax(e) - a0).toFixed(2)}° y no ${esperado.toFixed(2)}°`); }
    // por debajo del primer ángulo (sin cifra), sin rotación añadida al giro plano
    const sin = { ...M, hombro: { ...M.hombro, rotacionAxial: null } }, e = RA.angulos[0] - 5;
    assert.ok(Math.abs(MV.axialHumero(MV.transformacionesHombro(M, e, PTS).humero.R, u0, T, 'YXY') - MV.axialHumero(MV.transformacionesHombro(sin, e, PTS).humero.R, u0, T, 'YXY')) < 1e-6); }
});

const F = await import('../../tools/modelo-3d/hombro-formas.mjs');
const { nombreFormaHombro, pesosFormasHombro } = await import('../../lib/modelo3d.js');
test('hombro, pasos 3b y 3d: formas por ángulo (aparte, en su archivo) calculadas con el movimiento de ahora', () => {
  const { json: J } = glbPlano(new Uint8Array(glb)), bf = readFileSync(join(RAIZ, H.formas)), JF = JSON.parse(bf.subarray(20, 20 + bf.readUInt32LE(12)));
  assert.ok(!J.meshes.some(m => m.primitives.some(p => p.targets?.length)), 'el .glb ya no lleva formas (paso 3d): van en ' + H.formas);
  assert.equal(JF.extras?.glb, createHash('sha256').update(glb).digest('hex'), 'las formas son de otro .glb: tools/modelo-3d/separar-formas.mjs');
  assert.equal(ESQ.formas?.huella, F.huella(MOVIMIENTOS_3D.hombro), 'el movimiento del hombro ha cambiado: rehacer las formas (tools/modelo-3d/hombro-formas.mjs --json)');
  const con = Object.keys(JF.extras.formas), nodo = Object.fromEntries(J.nodes.filter(n => n.mesh !== undefined).map(n => [n.name, n]));
  assert.deepEqual([...con].sort(), [...ESQ.formas.piezas].sort(), 'las piezas con formas son las que dice hombro-esqueleto.json');
  assert.ok(con.length >= 20, `${con.length} piezas con formas`);
  for (const id of con) { const x = JF.extras.formas[id], n = nodo[id];
    assert.ok(n, `${id}: no está en el .glb`); if (!F.FORMAS_RIGIDAS.includes(id)) assert.equal(n.skin, 0, `${id}: formas sin piel`);
    const base = J.accessors[J.meshes[n.mesh].primitives[0].attributes.POSITION].count;
    assert.ok(x.accesores.every(a => JF.accessors[a]?.count === base && JF.accessors[a].type === 'VEC3'), `${id}: formas con tantos vértices como la malla`);
    assert.deepEqual(x.nombres, MOVIMIENTOS_3D.hombro.flatMap(m => F.angulosFormas(m).map(a => nombreFormaHombro(m.id, a))), `${id}: nombres de las formas`); }
  // paso 4: las rotaciones, cada 10° de su rango («m» = negativo), sin la referencia salvo con el brazo separado
  assert.deepEqual(F.angulosFormas(MOVIMIENTOS_3D.hombro.find(m => m.id === 'rotacion_0')), [-60, -50, -40, -30, -20, -10, 10, 20, 30, 40]);
  assert.deepEqual(F.angulosFormas(MOVIMIENTOS_3D.hombro.find(m => m.id === 'rotacion_90')), [0, 10, 20, 30, 40, 50, 60, 70, 80]);
  // el rodete y las demás rígidas blandas también llevan formas (sin piel; el visor las pone igual)
  assert.ok(con.includes('rodete_glenoideo'), 'el rodete con formas');
  for (const id of con.filter(x => F.FORMAS_RIGIDAS.includes(x))) assert.equal(nodo[id].skin, undefined, `${id}: rígida`);
  assert.deepEqual(F.angulosFormas(MOVIMIENTOS_3D.hombro[1]), [20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130]);
});

// ───────── Paso 4: las rotaciones (tanda ii) ─────────
test('hombro, paso 4: las dos rotaciones con Henninger 2025 (ERaR y ERa90), sin problemas, con su rango y su postura', () => {
  const R0 = ROT.find(m => m.id === 'rotacion_0'), R90 = ROT.find(m => m.id === 'rotacion_90');
  for (const m of ROT) { assert.deepEqual(MV.problemasMovimiento(m, { puntos: PTS, registro: REFERENCIAS }), [], m.id); assert.equal(m.fuente, 'Henninger 2025'); assert.equal(m.hombro.ritmo.fuente, 'Henninger 2025');
    assert.ok(m.nombre.length <= 32, m.nombre); assert.ok(!m.hombro.ritmo.clavicula, `${m.id}: los datos no traen la clavícula`);
    // el rango es hasta donde llegan 15 sujetos o más (henninger-rotaciones.py), y no se extrapola
    assert.deepEqual([m.hombro.ritmo.angulos[0], m.hombro.ritmo.angulos.at(-1)], m.rango, `${m.id}: el rango es el de la tabla`);
    assert.ok(MV.problemasMovimiento({ ...m, rango: [m.rango[0] - 10, m.rango[1]] }, { puntos: PTS, registro: REFERENCIAS }).some(x => /pasa de lo que mide la fuente/.test(x)), `${m.id}: no se extrapola`); }
  assert.deepEqual([R0.rango, R0.referencia, R0.hombro.rotacion.brazo], [[-60, 40], 0, 'reposo']);
  assert.deepEqual([R90.rango, R90.referencia, R90.hombro.rotacion.brazo], [[0, 80], 20, 'separado']);
  assert.ok(/82°/.test(R90.nombre) && /13°/.test(R90.nombre), 'la elevación y el plano medidos, en el nombre');
  // el valor es la rotación clínica del antebrazo, a 0,01°; con el brazo al lado el húmero no se separa; a 90°, la elevación y el
  // plano de la tabla de los sujetos
  const T = MV.reposoHombro(PTS).T, u0 = [0, 1, 2].map(i => PTS.eje_humero_distal[i] - PTS.centro_cabeza_humeral[i]), n0 = Math.hypot(...u0), u = u0.map(x => x / n0);
  const xt = [T[0][0], T[1][0], T[2][0]], dd = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], x0 = (() => { const v = xt.map((x, i) => x - dd(xt, u) * u[i]), l = Math.hypot(...v); return v.map(x => x / l); })(), mx = (R, v) => R.map(f => dd(f, v));
  for (const m of ROT) for (let r = m.rango[0]; r <= m.rango[1]; r += 5) { const X = MV.transformacionesHombro(m, r, PTS), ue = mx(X.humero.R, u);
    assert.ok(Math.abs(MV.rotacionClinica(mx(X.humero.R, x0), ue, T, m.hombro.rotacion.brazo) - r) < 0.01, `${m.id} a ${r}°: rotación`);
    const Q = m.hombro.rotacion, e = Q.brazo === 'reposo' ? MV.reposoHombro(PTS).elevacion : MV.interpolar(Q.angulos.map((a, i) => [a, Q.elevacion[i]]), r);
    assert.ok(Math.abs(MV.elevacionDe(ue, T) - e) < 0.01, `${m.id} a ${r}°: elevación ${MV.elevacionDe(ue, T).toFixed(2)}° y no ${e.toFixed(2)}°`);
    const ap = (A, p) => [0, 1, 2].map(i => A.R[i][0] * p[0] + A.R[i][1] * p[1] + A.R[i][2] * p[2] + A.t[i]);
    assert.ok(cerca(ap(X.escapula, PTS.centro_cabeza_humeral), ap(X.humero, PTS.centro_cabeza_humeral)), `${m.id} a ${r}°: la cabeza se sale de la glenoides`);
    // la escápula: reposo del modelo + (tabla − postura de la fuente en el reposo) + desvío del deslizamiento
    const r0 = MV.reposoHombro(PTS), Tt = [0, 1, 2].map(i => T.map(f => f[i])), mm = (A, B) => A.map(f => [0, 1, 2].map(j => f[0] * B[0][j] + f[1] * B[1][j] + f[2] * B[2][j]));
    const ang = MV.eulerYXZ(mm(Tt, mm(X.escapula.R, MV.marcoEscapula(PTS)))), D = MV.deslizamientoHombro(m.hombro, r), R = m.hombro.ritmo;
    for (const [k, [i, sg]] of Object.entries(MV.SIGNOS_HOMBRO.escapula)) { const esperado = r0.escapula[i] + sg * (MV.interpolar(R.angulos.map((a, j) => [a, R.escapula[k][j]]), r) - R.reposo.escapula[k] + D.escapula[k]);
      assert.ok(Math.abs(ang[i] - esperado) < 0.01, `${m.id} a ${r}°, escápula ${k}`); } }
  // con el brazo al lado, a 0° nada se mueve (el reposo del modelo)
  for (const [s, gs] of Object.entries(MV.girosHombro(R0, 0, PTS))) for (const k of Object.keys(PTS)) assert.ok(cerca(MV.aplicarGiros(PTS[k], gs), PTS[k]), `${s} se mueve a 0°`);
});

test('hombro, rotaciones: en los extremos el visor sabe cuántos sujetos hay, y no se pasa de 15', () => {
  const [R0, R90] = ROT, s = (m, v) => MV.sujetosEn(m, v)?.n ?? null;
  assert.deepEqual([-60, -55, -50, -45, -40, 0, 30, 31, 40].map(v => s(R0, v)), [15, 15, 18, 18, null, null, null, 15, 15]);
  assert.deepEqual([0, 5, 10, 15, 20, 70, 71, 80].map(v => s(R90, v)), [15, 15, 19, 19, null, null, 16, 16]);
  assert.equal(MV.sujetosEn(MOVIMIENTOS_3D.hombro[0], 100), null, 'las elevaciones, con todos los sujetos');
  for (const m of ROT) assert.ok(MV.problemasMovimiento({ ...m, hombro: { ...m.hombro, sujetos: { ...m.hombro.sujetos, n: m.hombro.sujetos.n.map((x, i) => i ? x : 14) } } }, { puntos: PTS, registro: REFERENCIAS }).some(x => /sujetos/.test(x)), `${m.id}: con 14 se rechaza`);
});

test('hombro, paso 4: las formas de las rotaciones, con ángulos negativos y la referencia del brazo separado', () => {
  const n = ['rotacion_0_m40', 'rotacion_0_m10', 'rotacion_0_10', 'rotacion_90_20', 'rotacion_90_30', 'elevacion_flexion_20'];
  assert.deepEqual(pesosFormasHombro(n, 'rotacion_0', 0, 0), [0, 0, 0, 0, 0, 0]);
  assert.deepEqual(pesosFormasHombro(n, 'rotacion_0', -5, 0), [0, 0.5, 0, 0, 0, 0]);
  assert.deepEqual(pesosFormasHombro(n, 'rotacion_0', -25, 0), [0.5, 0.5, 0, 0, 0, 0]);
  assert.deepEqual(pesosFormasHombro(n, 'rotacion_0', 30, 0), [0, 0, 1, 0, 0, 0]);
  assert.deepEqual(pesosFormasHombro(n, 'rotacion_90', 20, 20), [0, 0, 0, 1, 0, 0]);
  assert.deepEqual(pesosFormasHombro(n, 'rotacion_90', 25, 20), [0, 0, 0, 0.5, 0.5, 0]);
  // las elevaciones, como antes: de la referencia (sin forma) a la primera
  assert.deepEqual(pesosFormasHombro(n, 'elevacion_flexion', 17, 14), [0, 0, 0, 0, 0, 0.5]);
  assert.equal(nombreFormaHombro('rotacion_0', -40), 'rotacion_0_m40');
});

test('hombro: el solape del troquíter con el acromion va dicho como límite del modelo, donde se midió', () => {
  const con = MOVIMIENTOS_3D.hombro.filter(m => m.limite).map(m => m.id);
  assert.deepEqual(con, ['elevacion_plano_escapular', 'elevacion_abduccion', 'rotacion_90']);
  for (const m of MOVIMIENTOS_3D.hombro.filter(m => m.limite)) { assert.ok(/No indica pinzamiento/.test(m.limite.corto) && /no indica pinzamiento/.test(m.limite.texto), m.id);
    assert.ok(MV.problemasMovimiento({ ...m, limite: { corto: 'x' } }, { puntos: PTS, registro: REFERENCIAS }).some(x => /límite/.test(x)), `${m.id}: sin explicación se rechaza`); }
  assert.ok(MOVIMIENTOS_3D.rodilla.every(m => !m.limite), 'la rodilla no cambia');
});
