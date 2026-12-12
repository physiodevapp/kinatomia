// Registro de referencias (data/referencias.js) frente a las citas de los datos del modelo y del movimiento:
// toda cita «Autor Año» de un texto de data/movimientos3d.js o de data/modelo3d.js tiene entrada, y toda entrada se
// cita. Las citas se buscan en los textos (cadenas) de los datos, no en los comentarios del código.
import { assert, test } from './comun.mjs';
const { REFERENCIAS } = await import('../../data/referencias.js');
const { MOVIMIENTOS_3D } = await import('../../data/movimientos3d.js');
const { MODELOS_3D } = await import('../../data/modelo3d.js');

const textos = [];
(function recoger(x) {
  if (typeof x === 'string') textos.push(x);
  else if (Array.isArray(x)) x.forEach(recoger);
  else if (x && typeof x === 'object') Object.values(x).forEach(recoger);
})([MOVIMIENTOS_3D, MODELOS_3D]);
const todo = textos.join('\n');
const formas = Object.entries(REFERENCIAS).flatMap(([k, r]) => [k, ...(r.citadaComo || [])].map(f => [f, k]));

test('referencias: toda cita «Autor Año» de los datos tiene entrada en el registro', () => {
  // «Apellido Año», «Apellido y Apellido Año» (con tildes y guiones); las que empiezan por minúscula no son citas
  const citas = new Set([...todo.matchAll(/\b([A-ZÁÉÍÓÚÜ][\p{L}'’-]+(?: (?:y|et al\.) [A-ZÁÉÍÓÚÜ][\p{L}'’-]+)?) ((?:19|20)\d{2})\b/gu)].map(m => `${m[1]} ${m[2]}`));
  const sin = [...citas].filter(c => !formas.some(([f]) => f === c || f.startsWith(c + ' ') || f.startsWith(c + ',')));
  assert.deepEqual(sin, [], 'citas sin entrada en data/referencias.js');
});

test('referencias: toda entrada del registro se cita en los datos (por su clave o su citadaComo)', () => {
  const sinUso = Object.entries(REFERENCIAS).filter(([k, r]) => ![k, ...(r.citadaComo || [])].some(f => todo.includes(f))).map(([k]) => k);
  assert.deepEqual(sinUso, [], 'entradas que ya no se citan');
});

test('referencias: cada entrada con autores, título y publicación; el DOI vacío o con forma de DOI, y lo que falta, dicho', () => {
  for (const [k, r] of Object.entries(REFERENCIAS)) {
    assert.ok(r.autores && r.titulo && r.publicacion, k);
    assert.ok(r.doi === '' || r.doi === undefined || /^10\.\d{4,}\//.test(r.doi), `${k}: doi ${r.doi}`);
    if (!r.doi) assert.ok(r.pendiente || r.url, `${k}: sin DOI ni motivo`);
  }
  // Las cuatro que estaban solo en el texto de las notas
  for (const k of ['Chen 2022 (cartílago)', 'Kızılgöz 2023', 'Rust 2026', 'Peri 1991']) assert.ok(REFERENCIAS[k], k);
  assert.ok(!REFERENCIAS['Chen 2022'], 'la clave «Chen 2022» de PhysiQ es otro artículo: aquí es «Chen 2022 (cartílago)»');
});
