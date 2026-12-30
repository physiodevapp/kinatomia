// Las dos salidas de la rodilla (salidas.js; Kinema 3B, paso 1): cuándo salen y a dónde van. Lo demás, en tests/salidas.mjs.
import { test, assert, leer } from './comun.mjs';
import { DESTINOS, TEXTOS, VIENTRES, grados, haySalidas } from '../../salidas.js';
import { MODELOS_3D } from '../../data/modelo3d.js';

const estado = (elegida, valor, id = 'flexion', region = 'rodilla') => ({ region, elegida, movimiento: id && { id, valor } });

test('salidas: solo en la rodilla, doblada y con un vientre del cuádriceps elegido', () => {
  const ids = MODELOS_3D.rodilla.piezas.map(p => p.id);
  assert.ok(VIENTRES.every(v => ids.includes(v)));
  assert.deepEqual(ids.filter(id => haySalidas(estado(id, 90))).sort(), [...VIENTRES].sort());
  for (const e of [null, estado(null, 90), estado('vasto_lateral', 0), estado('vasto_lateral', 30, 'valgo_30'), estado('vasto_lateral', 0, null), estado('vasto_lateral', 90, 'flexion', 'hombro')]) assert.equal(haySalidas(e), false);
  assert.ok(haySalidas(estado('vasto_lateral', 0.4)) && grados(0.4) === 1 && grados(93.15) === 93);
});

test('salidas: los destinos acordados con BioKinema (paso 3, no el 6 de Radiostasis) y Radiostasis (el caso fijo)', () => {
  assert.deepEqual(DESTINOS, { musculo: 'https://biokinema.edu-gamboa-rodriguez.workers.dev/?visor#contraccion-sarcomero/3',
    organismo: 'https://radiostasis.edu-gamboa-rodriguez.workers.dev/#e=sesionFuerza:0.5&m=durante' });
});

test('salidas: el recto femoral tiene su frase y ningún otro la lleva; el corazón se avisa siempre', () => {
  for (const v of VIENTRES) for (const t of [TEXTOS.musculo(v).html, TEXTOS.paso(3, v).html, TEXTOS.paso(4, v).html]) {
    assert.equal(/recto femoral cruza la rodilla y la cadera/.test(t), v === 'recto_femoral');
    assert.equal(/este vasto se acorta/.test(t), v !== 'recto_femoral');
    assert.ok(/Esta animación es del corazón/.test(t));
  }
  assert.deepEqual([1, 2, 3, 4, 5, 6].filter(n => TEXTOS.paso(n, 'vasto_medial').comun), [3, 4]);
});

test('salidas: son de la página; ni el visor ni su hoja las nombran, y la hoja propia solo toca lo suyo', () => {
  for (const f of ['entrena-3d.js', 'entrena-3d.css', 'lib/estado3d.js']) assert.ok(!/salidas|biokinema|radiostasis/i.test(leer(f)), f);
  assert.ok(!/\.v3-|\.visor-3d|#visor/.test(leer('salidas.css')));
});
