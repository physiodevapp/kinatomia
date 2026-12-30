// El estado en la dirección (lib/estado3d.js; Kinema 3B, paso 1): ida y vuelta, y que nada mal escrito pase.
import { test, assert, leer } from './comun.mjs';
import { escribirEstado, leerEstado, VERSION_ESTADO } from '../../lib/estado3d.js';
import { MODELOS_3D, SISTEMAS_3D } from '../../data/modelo3d.js';
import { MOVIMIENTOS_3D } from '../../data/movimientos3d.js';
import { rangoTest } from '../../lib/movimiento3d.js';

const de = region => ({ region, modelo: MODELOS_3D[region], movimientos: MOVIMIENTOS_3D[region], sistemas: SISTEMAS_3D });
const base = (region = 'rodilla') => ({ version: 1, region, lado: MODELOS_3D[region].lado, capa: 4, soloCapa: false, tejidos: ['hueso', 'articular', 'musculo', 'neurovascular'],
  ocultas: [], aislada: null, elegida: null, natural: false, movimiento: null, camara: { posicion: [-0.329703, 0.039064, 0.317714], objetivo: [0.01258, 0.002582, -0.076037] } });
const BUENA = escribirEstado({ ...base(), ocultas: ['recto_femoral', 'vasto_medial'], elegida: 'vasto_lateral', movimiento: { id: 'flexion', valor: 90, lesion: false, hueso: null } });
const cambia = (k, v) => { const q = new URLSearchParams(BUENA); v === null ? q.delete(k) : q.set(k, v); return q.toString(); };

test('estado: lo escrito se lee igual, con cada movimiento en sus extremos, sano y con lesión, en las dos regiones', () => {
  for (const region of Object.keys(MODELOS_3D)) {
    const ids = MODELOS_3D[region].piezas.map(p => p.id);
    const casos = [base(region), { ...base(region), soloCapa: true, tejidos: [], ocultas: [...ids].reverse(), aislada: ids[3], elegida: ids[3], natural: true }];
    for (const m of MOVIMIENTOS_3D[region]) for (const lesion of m.lesion ? [false, true] : [false]) for (const valor of rangoTest(m, lesion)) for (const hueso of [null, true, false])
      casos.push({ ...base(region), movimiento: { id: m.id, valor, lesion, hueso } });
    casos.push({ ...base(region), movimiento: { id: MOVIMIENTOS_3D[region][0].id, valor: 61.37, lesion: false, hueso: null } });
    for (const e of casos) {
      const t = escribirEstado(e), r = leerEstado('#' + t, de(region));
      assert.equal(r.motivo, null, `${r.motivo}: ${t}`);
      assert.deepEqual(r.estado, e);
      assert.equal(escribirEstado(r.estado), t);
      assert.ok(t.length < 4000, `dirección de ${t.length} caracteres`);
      // Lo que llega de un mensajero con las comas escapadas también vale
      assert.deepEqual(leerEstado(t.replaceAll(',', '%2C'), de(region)).estado, e);
    }
  }
});

test('estado: sin estado en la dirección, ni estado ni aviso', () => {
  for (const t of ['', '#', '#rodilla', '#rodilla/3d/lachman', '#a=1&b=2', null, undefined]) assert.deepEqual(leerEstado(t, de('rodilla')), { estado: null, motivo: null }, String(t));
});

test('estado: mal escrito, de otra versión, de otra región o cortado, no se lee nada', () => {
  assert.ok(leerEstado(BUENA, de('rodilla')).estado);
  const malos = { v: ['', '0', '2', '1.0', 'uno'], region: ['hombro', ''], lado: ['izquierda', 'derecho', ''], capa: ['0', '10', '4.5', 'x', '', '-1'], tejidos: ['piel', 'hueso,hueso', 'nada', 'hueso,'],
    ocultas: ['noexiste', 'lca,lca', 'lca,,lcp', '__proto__'], aislada: ['', 'toString', 'condilo_femoral_medial'], elegida: ['', 'VASTO_LATERAL', '<b>'], natural: ['0', 'si', ''], solo: ['0'],
    mov: ['', 'sentadilla', 'elevacion_flexion'], valor: ['141', '-1', 'NaN', 'Infinity', '1e1', '', ' 90'], lesion: ['1', '0'], hueso: ['2', ''],
    camara: ['', '1,2', '1,2,3,4', '1,2,x', '1e999,0,0', '11,0,0', '0.01258,0.002582,-0.076037'], objetivo: ['0,0', 'NaN,0,0'], otro: ['1'] };
  for (const [k, vs] of Object.entries(malos)) for (const v of vs) { const r = leerEstado(cambia(k, v), de('rodilla')); assert.ok(r.estado === null && r.motivo, `${k}=${v} se ha leído`); }
  for (const k of ['region', 'lado', 'capa', 'tejidos', 'camara', 'objetivo', 'mov', 'valor']) assert.ok(leerEstado(cambia(k, null), de('rodilla')).motivo, `sin ${k}`);
  assert.ok(leerEstado(BUENA + '&capa=5', de('rodilla')).motivo, 'campo repetido');
  assert.ok(leerEstado(BUENA + '&x='.padEnd(9000, 'a'), de('rodilla')).motivo, 'larguísima');
  assert.ok(leerEstado(BUENA, de('hombro')).motivo, 'la rodilla en el hombro');
  // Cortada en cualquier punto (un mensajero que parte el enlace) no vale nunca
  for (let i = 0; i < BUENA.length; i++) assert.equal(leerEstado(BUENA.slice(0, i), de('rodilla')).estado, null, `cortada en ${i}`);
});

test('estado: el visor no carga el formato (Entrena no lo necesita), escribe su misma versión y lo tiene apagado', () => {
  const v = leer('entrena-3d.js');
  assert.ok(!/from '\.\/lib\/estado3d\.js'/.test(v));
  assert.equal(+/const estadoActual = [\s\S]*?version: (\d+)/.exec(v)[1], VERSION_ESTADO);
  assert.ok(/textoMas = null, estado = null \} = \{\}\)/.test(v));
});
