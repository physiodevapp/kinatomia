// kinatomia · el movimiento del hombro (paso 3; docs/hombro/inventario.md, «Paso 3»): el esqueleto y los pesos de
// modelos/hombro.glb (tools/modelo-3d/hombro-esqueleto.mjs), el motor de la cadena tórax–clavícula–escápula–húmero
// (girosHombro de lib/movimiento3d.js) frente a su fuente, el contacto escapulotorácico (hombro-contacto.mjs) y el criterio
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

test('hombro, paso 3: la elevación en el plano de la escápula, sin problemas y con su fuente leída (Kai 2016)', () => {
  assert.deepEqual(MV.problemasMovimiento(MOV, { puntos: PTS, registro: REFERENCIAS }), []);
  assert.ok(REFERENCIAS['Kai 2016'].doi === '10.1589/jpts.28.1876' && REFERENCIAS['Kolz 2021']);
  assert.equal(MOV.hombro.planoElevacion, 30);
  assert.deepEqual(MOV.hombro.ritmo.angulos, [20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120]);
  assert.ok(MV.problemasMovimiento({ ...MOV, rango: [14, 130] }, { puntos: PTS, registro: REFERENCIAS }).some(x => /pasa de lo que mide la fuente/.test(x)), 'no se extrapola más allá de la tabla');
  assert.ok(MV.problemasMovimiento({ ...MOV, rango: [20, 120], referencia: 20 }, { puntos: PTS, registro: REFERENCIAS }).some(x => /reposo del modelo/.test(x)), 'la referencia es el reposo del modelo');
});

test('hombro, paso 3: el motor — reposo quieto, cadena unida, elevación pedida y escápula como en la fuente', () => {
  const r = MV.reposoHombro(PTS);
  assert.ok(Math.abs(r.elevacion - MOV.referencia) < 0.5, `reposo a ${r.elevacion.toFixed(2)}°`);
  const g0 = MV.girosHombro(MOV, MOV.referencia, PTS);
  for (const [s, gs] of Object.entries(g0)) for (const k of Object.keys(PTS)) assert.ok(cerca(MV.aplicarGiros(PTS[k], gs), PTS[k]), `${s} se mueve en el reposo`);
  const T = r.T, Tt = [0, 1, 2].map(i => T.map(f => f[i])), mx = (A, B) => A.map(f => [0, 1, 2].map(j => f[0] * B[0][j] + f[1] * B[1][j] + f[2] * B[2][j]));
  const tabla = (serie, e) => MV.interpolar(MOV.hombro.ritmo.angulos.map((a, i) => [a, serie[i]]), e);
  for (const e of [14, 20, 35, 60, 90, 115, 120]) {
    const X = MV.transformacionesHombro(MOV, e, PTS), ap = (A, p) => [0, 1, 2].map(i => A.R[i][0] * p[0] + A.R[i][1] * p[1] + A.R[i][2] * p[2] + A.t[i]);
    assert.ok(cerca(ap(X.clavicula, PTS.articulacion_ac), ap(X.escapula, PTS.articulacion_ac)), `${e}°: la acromioclavicular se separa`);
    assert.ok(cerca(ap(X.escapula, PTS.centro_cabeza_humeral), ap(X.humero, PTS.centro_cabeza_humeral)), `${e}°: la cabeza se sale de la glenoides`);
    assert.ok(cerca(ap(X.clavicula, PTS.articulacion_ec), PTS.articulacion_ec), `${e}°: la esternoclavicular se mueve`);
    const u = MV.elevacionDe([0, 1, 2].map(i => X.humero.R[i][0] * (PTS.eje_humero_distal[0] - PTS.centro_cabeza_humeral[0]) + X.humero.R[i][1] * (PTS.eje_humero_distal[1] - PTS.centro_cabeza_humeral[1]) + X.humero.R[i][2] * (PTS.eje_humero_distal[2] - PTS.centro_cabeza_humeral[2])), T);
    // la referencia (14°) es el reposo del modelo redondeado (13,98°): el motor corre la elevación esa diferencia
    assert.ok(Math.abs(u - (e + r.elevacion - MOV.referencia)) < 0.05, `${e}°: elevación humerotorácica ${u.toFixed(2)}°`);
    // la escápula: ángulos ISB (YXZ) respecto al tórax = reposo + cambio de Kai 2016 (desde el reposo del modelo)
    const ang = MV.eulerYXZ(mx(Tt, mx(X.escapula.R, MV.marcoEscapula(PTS)))), S = MV.SIGNOS_HOMBRO.escapula, esc = MOV.hombro.ritmo.escapula;
    for (const [k, [i, sg]] of Object.entries(S)) { const esperado = r.escapula[i] + sg * (tabla(esc[k], e) - tabla(esc[k], MOV.referencia));
      assert.ok(Math.abs(ang[i] - esperado) < 0.01, `${e}°, escápula ${k}: ${ang[i].toFixed(2)} y no ${esperado.toFixed(2)}`); }
  }
  // un intermedio está entre sus dos huesos: el de escápula y húmero al 50 % gira, respecto a la escápula, la mitad que el húmero
  const g = MV.girosHombro(MOV, 90, PTS), rot = gs => { const o = MV.aplicarGiros([0, 0, 0], gs), c = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(e => MV.aplicarGiros(e, gs).map((x, k) => x - o[k])); return [0, 1, 2].map(i => c.map(v => v[i])); };
  const rel = gs => MV.ejeAngulo(mx([0, 1, 2].map(i => rot(g.escapula).map(f => f[i])), rot(gs))).grados;
  assert.ok(Math.abs(rel(g.escapula_humero_50) - rel(g.humero) / 2) < 0.01, `intermedio: ${rel(g.escapula_humero_50).toFixed(2)}° de ${rel(g.humero).toFixed(2)}°`);
});

// El contacto escapulotorácico (arreglo 1 del paso 3): con el giro de la clavícula de los datos, la escápula queda a 2 mm o
// más del tórax hasta 80°, y la clavícula no entra en la 1.ª costilla; desde 90° no basta (límite documentado).
const CTX = await K.preparar();
test('hombro, paso 3: contacto escapulotorácico — la clavícula gira lo justo hasta 80°, y desde 90° es un límite', () => {
  const h = (e, hueso) => K.holgura(CTX, MOV, e, MV.contactoClavicula(MOV.hombro, e), hueso);
  for (const e of [14, 30, 40, 50, 60, 70, 80]) { assert.ok(h(e) >= K.HOLGURA_MM - 0.01, `${e}°: escápula a ${h(e).toFixed(2)} mm del tórax`); assert.ok(h(e, 'clavicula') >= 1.99, `${e}°: clavícula a ${h(e, 'clavicula').toFixed(2)} mm`); }
  // sin el giro, ya a 50° entraba (lo que arregla)
  assert.ok(K.holgura(CTX, MOV, 50, { retraccion: 0, elevacion: 0 }) < 0, 'sin giro de la clavícula la escápula entra en el tórax a 50°');
  // el límite, medido: a 120° la escápula entra en el tórax (si deja de entrar, actualizar el inventario)
  assert.ok(h(120) < 0, `a 120°: ${h(120).toFixed(1)} mm`);
});

test('hombro, paso 3: criterio de «suficientemente bueno» — los topes no se suben y la función evalúa', () => {
  // Topes escritos antes del primer arreglo (decisión 11). Cambiarlos es una decisión del usuario, nunca para que pase.
  assert.deepEqual(Object.fromEntries(Object.entries(C.CRITERIO).map(([k, v]) => [k, v.topes])), {
    huesoEnHueso: [[180, 0]], cabezaFuera: [[180, 1]], ligamentoEnHuesoVertices: [[120, 6]], ligamentoEnHuesoMm: [[120, 2]],
    fasciaPieza: [[90, 90], [120, 280]], fasciaTotal: [[30, 130], [60, 690], [90, 850], [120, 1270]], hondoPieza: [[120, 85]],
    caraDentro: [[90, 5], [120, 30]], pielDestapada: [[60, 2], [90, 10], [120, 35]], pielVueltos: [[45, 5], [60, 35], [90, 180], [120, 290]],
    hondo79Pieza: [], pegadoAlHueso: [[180, 8]], poseVisor: [[180, 0.05]] });
  const vista = { asomaFascia: {}, hondo: {}, caraDentro: {}, piel: {} }, pose = a => ({ mov: 'm', angulo: a, huesos: { 'a–b': { nuevoCm2: 0 } }, cabeza: { huecoMm: 1 }, blandos: {}, vistas: { anterior: structuredClone(vista) }, vueltos: { piel: 0 } });
  const m = { reposo: { cabeza: { huecoMm: 1 } }, pegado: { pct: 1 }, capas: {}, poses: [pose(30), pose(90)] };
  assert.ok(C.evaluar(m).ok, 'todo a cero se cumple');
  m.poses[1].huesos['a–b'].nuevoCm2 = 0.01; assert.ok(!C.evaluar(m).ok, 'hueso en hueso no admite nada');
  m.poses[1].huesos['a–b'].nuevoCm2 = 0; m.poses[0].vistas.anterior.asomaFascia.x = 91; assert.ok(!C.evaluar(m).ok, 'una pieza por delante de su fascia: 90 mm² hasta 90°');
});
