// ============================================================
// PhysiQ-Assessment · LIB/MODELO3D.JS
// Lógica pura del modo «Anatomía 3D» de Entrena (docs/entrena-3d.md): qué
// piezas se ven con una capa y unos sistemas, qué se ve al aislar una, y la
// lectura de los nombres de malla de un .glb (para el test unitario). Sin
// DOM ni three.js.
// ============================================================

// Estado de la vista: capa = la más externa que se ve (1 = todas, con la piel; la última = solo
// huesos); soloCapa = ver solo esa capa, no de ella hacia dentro; sistemas = los encendidos;
// aislada = id de la pieza aislada o null. Se entra en `modelo.capaEntrada` (rodilla: la 2, sin la
// piel; decisión del usuario, 2026-12-03). La piel es un sistema fijo (SISTEMAS_3D): siempre
// encendido, se ve o no solo con su capa.
export const capaEntrada = modelo => modelo.capaEntrada || 1;
export const ultimaCapa = modelo => Math.max(...modelo.piezas.map(p => p.capa));
export function estadoInicial3d(modelo) {
  return { capa: capaEntrada(modelo), soloCapa: false, sistemas: new Set(['hueso', 'articular', 'musculo', 'neurovascular', 'piel']), aislada: null, elegida: null, ocultas: [], modelo };
}

// Piezas ocultas a mano (usuario, 2026-12-04: «seleccionar estructuras y retirarlas» para ver qué hay debajo y
// si un tejido se mete en otro). `ocultas` es una lista en el orden en que se ocultaron («Mostrar última»).
// Se suma a capas y tejidos; una pieza aislada se ve aunque esté oculta.
const oculta = (pieza, estado) => !!estado.ocultas?.includes(pieza.id);
export function piezaVisible(pieza, estado) {
  if (estado.aislada) return pieza.id === estado.aislada;
  return !oculta(pieza, estado) && (estado.soloCapa ? pieza.capa === estado.capa : pieza.capa >= estado.capa) && estado.sistemas.has(pieza.sistema);
}
// Se vería con las capas y los tejidos de ahora, pero está oculta (la lista de Estructuras la enseña tachada).
export const piezaOcultaVisible = (pieza, estado) => oculta(pieza, estado) && !estado.aislada && piezaVisible(pieza, { ...estado, ocultas: [] });
export function ocultarPieza(estado, id) { if (id && !estado.ocultas.includes(id)) estado.ocultas.push(id); }
export function mostrarPieza(estado, id) { const i = estado.ocultas.indexOf(id); if (i >= 0) estado.ocultas.splice(i, 1); }
export const mostrarUltima = estado => estado.ocultas.pop() || null;

// Con «Solo esta capa», los huesos quedan de fondo en transparente para no perder la orientación
// (no se pueden elegir ni cuentan como visibles); no si la capa es la de los huesos o si están
// apagados en Tejidos. Con una pieza aislada, siempre los demás huesos (usuario, 2026-12-04: así una
// arteria o un tendón aislados se ven en su sitio respecto al hueso), como ya pasaba en el movimiento.
// El cartílago articular (tipo 'cartilago', con `de`: su hueso) es la superficie de su hueso, dibujada aparte
// (tools/modelo-3d/cartilago.mjs): en el visor cuenta como hueso (de fondo, translúcido en el movimiento).
export const esHueso = pieza => !!pieza && (pieza.tipo === 'hueso' || pieza.tipo === 'cartilago');
export function piezaFondo(pieza, estado) {
  if (oculta(pieza, estado)) return false;
  if (estado.aislada) return esHueso(pieza) && pieza.id !== estado.aislada;
  return !!estado.soloCapa && esHueso(pieza) && pieza.capa !== estado.capa && estado.sistemas.has(pieza.sistema);
}

export function piezasVisibles(modelo, estado) {
  return modelo.piezas.filter(p => piezaVisible(p, estado));
}

// «Quitar capa»: pasa a la siguiente capa que deja algo visible con los
// sistemas encendidos (no se queda en una capa vacía). «Poner capa»: al revés.
export function quitarCapa(modelo, estado) {
  for (let c = estado.capa + 1; c <= ultimaCapa(modelo); c++) {
    if (modelo.piezas.some(p => p.capa === c && estado.sistemas.has(p.sistema))) return c;
  }
  return estado.capa;
}
// Una capa tiene algo propio que enseñar con los sistemas encendidos (el menú de capas apaga las que no).
export function capaConPiezas(modelo, estado, n) {
  return modelo.piezas.some(p => p.capa === n && estado.sistemas.has(p.sistema));
}
export function ponerCapa(modelo, estado) {
  for (let c = estado.capa - 1; c >= 1; c--) {
    if (modelo.piezas.some(p => p.capa === c && estado.sistemas.has(p.sistema))) return c;
  }
  return estado.capa;
}

// Lista accesible de estructuras: las visibles, agrupadas por sistema (en el orden de SISTEMAS_3D)
// y en orden alfabético dentro de cada grupo; con `busqueda`, solo las que la contienen (sin
// distinguir mayúsculas ni tildes). Los grupos vacíos no salen.
const normalizar = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function gruposLista(modelo, estado, sistemas, busqueda = '') {
  const q = normalizar(busqueda.trim());
  // También las ocultas a mano que se verían sin ocultarlas: la lista es por donde se vuelven a mostrar.
  const vis = modelo.piezas.filter(p => (piezaVisible(p, estado) || piezaOcultaVisible(p, estado)) && (!q || normalizar(p.nombre).includes(q)));
  return sistemas.map(s => ({ id: s.id, nombre: s.nombre, piezas: vis.filter(p => p.sistema === s.id).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')) }))
    .filter(g => g.piezas.length);
}

// ---- Tendones con formas intermedias (tools/modelo-3d/envolventes.mjs) ----
// Cuánto gira con la tibia un punto del tramo libre (u = 0 arriba, con el fémur; 1 abajo, con la tibia), con la
// misma curva suave que reparte el doblez en el exportador.
export const suave = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
export const fraccionEnvolvente = (alturaMm, env) => suave((env.desde - alturaMm) / (env.desde - env.hasta));
// Influencia de cada forma (una por ángulo de `angulos`, en orden) a una flexión dada: lineal entre las dos más
// cercanas; por debajo de la primera, entre 0° (sin forma) y ella; por encima de la última, la última.
export function pesosFormas(angulos, grados) {
  const w = angulos.map(() => 0);
  if (!(grados > 0) || !angulos.length) return w;
  if (grados >= angulos.at(-1)) { w[w.length - 1] = 1; return w; }
  const k = angulos.findIndex(a => a >= grados), a0 = k ? angulos[k - 1] : 0, f = (grados - a0) / (angulos[k] - a0);
  w[k] = f; if (k) w[k - 1] = 1 - f;
  return w;
}
// Las formas de una malla por juego, desde su nombre: «flexion_30» (con todo a la vista, hasta 70°) y
// «aislado_30» (con el músculo aislado, todo el recorrido). Cada una con su ángulo y su índice. «aislado_140_hueso»
// no dobla el tramo: es la piel lineal sacada del hueso (tramo: false; el pliegue sigue los pesos de la piel).
export function juegosFormas(nombres) {
  const out = { flexion: [], aislado: [] };
  (nombres || []).forEach((n, k) => { const m = /^(flexion|aislado)_(\d+)(_hueso)?$/.exec(n); if (m) out[m[1]].push(m[3] ? { angulo: +m[2], k, tramo: false } : { angulo: +m[2], k }); });
  return out;
}
// Formas del hombro (tools/modelo-3d/hombro-formas.mjs): «<movimiento>_<ángulo>». Peso de cada una (en el orden de `nombres`)
// para un movimiento a un ángulo: las dos más cercanas, en línea recta; de la referencia (sin forma) a la primera, de 0 a 1.
export function pesosFormasHombro(nombres, movId, grados, referencia) {
  // Desde el paso 4 (rotaciones): ángulos negativos («m40» = −40) y, si el movimiento ya parte de una postura con forma (el brazo
  // separado), una forma en la propia referencia. Entre dos puntos, en línea recta; la referencia sin forma propia pesa 0; fuera
  // de los extremos, el extremo. En las elevaciones da lo mismo que antes (pesosFormas desde la referencia).
  const w = (nombres || []).map(() => 0), lista = [];
  (nombres || []).forEach((n, k) => { const x = n.startsWith(movId + '_') ? n.slice(movId.length + 1) : ''; if (/^m?\d+$/.test(x)) lista.push({ a: x[0] === 'm' ? -x.slice(1) : +x, k }); });
  if (!lista.length) return w;
  if (!lista.some(f => f.a === referencia)) lista.push({ a: referencia, k: -1 });
  lista.sort((x, y) => x.a - y.a);
  const g = Math.max(lista[0].a, Math.min(lista.at(-1).a, grados));
  let i = 0; while (i < lista.length - 2 && g > lista[i + 1].a) i++;
  const A = lista[i], B = lista[i + 1] || A, f = B.a === A.a ? 0 : (g - A.a) / (B.a - A.a);
  if (A.k >= 0) w[A.k] += 1 - f; if (B.k >= 0 && B !== A) w[B.k] += f; else if (B === A && A.k >= 0) w[A.k] = 1;
  return w;
}
// Nombre de una forma del hombro: «<movimiento>_<ángulo>», con «m» delante si es negativo (paso 4)
export const nombreFormaHombro = (movId, a) => `${movId}_${a < 0 ? 'm' + -a : a}`;
// Ángulos de las formas de un juego (por defecto, «flexion»), en el orden en que están.
export const angulosFormas = (nombres, juego = 'flexion') => juegosFormas(nombres)[juego].map(f => f.angulo);

export const pieza = (modelo, id) => modelo.piezas.find(p => p.id === id) || null;

// Nombres de las mallas de un .glb, leyendo su bloque JSON (sin three.js).
export function mallasGLB(buffer) {
  const dv = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  if (dv.getUint32(0, true) !== 0x46546C67) throw new Error('no es un .glb');
  const largo = dv.getUint32(12, true);
  if (dv.getUint32(16, true) !== 0x4E4F534A) throw new Error('el primer bloque no es JSON');
  const json = JSON.parse(new TextDecoder().decode(buffer.subarray(20, 20 + largo)));
  return (json.nodes || []).filter(n => n.mesh !== undefined).map(n => n.name);
}

// ---- Modos con puntos (paso 5): ¿Dónde está?, ¿Qué sale aquí?, Del árbol al cuerpo ----
// Una zona es un punto de rodilla-puntos.json (un sitio del hueso). Cuenta como tocada si queda
// bajo el dedo: a menos de RADIO_ZONA (2,5 cm) de la línea del toque, que es justo el círculo que
// se dibuja al corregir, y no más de PROFUNDIDAD_ZONA (4 cm) por detrás del primer hueso que hay
// bajo el dedo, aunque lo tapen partes blandas (se toca «encima», como al palpar). Así el cóndilo
// femoral medial se acierta de frente (queda 3,3 cm por detrás de la superficie anterior del
// fémur), pero no el cuello del peroné tocando la tibia por medial (5,3 cm detrás) ni la
// tuberosidad tibial desde atrás (4,5 cm). Medido sobre el modelo: docs/entrena-3d.md,
// «Modos con puntos».
export const RADIO_ZONA = 0.025, PROFUNDIDAD_ZONA = 0.04;

// Un toque, tal como lo da el visor: ids = piezas bajo el dedo hasta la primera opaca incluida
// (las translúcidas dejan ver lo de detrás); puntos = dónde cae el dedo en cada una; hueso = el
// primer punto de hueso en esa línea; rayo = { o, d } (origen y dirección unitaria del toque).
// Acierta si toca una pieza del lugar o una de sus zonas.
const resta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// 'bajo' = la zona está bajo el dedo; 'detras' = en la línea del dedo, pero detrás del hueso
// tocado; null = lejos.
export function zonaEnToque(p, toque, radio = RADIO_ZONA) {
  const { o, d } = toque.rayo, v = resta(p, o), t = punto(v, d);
  if (t < 0 || Math.hypot(...v.map((x, i) => x - t * d[i])) > radio) return null;
  const ref = toque.hueso || (toque.puntos || [])[0];
  if (!ref) return 'bajo';
  const tRef = punto(resta(ref, o), d);
  return t - tRef > PROFUNDIDAD_ZONA ? 'detras' : t < tRef - radio ? null : 'bajo';
}
export function aciertaToque(lugar, toque, puntos, radio = RADIO_ZONA) {
  if (!lugar || !toque) return false;
  if ((toque.ids || []).some(id => lugar.piezas.includes(id))) return true;
  return lugar.zonas.some(z => puntos[z] && zonaEnToque(puntos[z], toque, radio) === 'bajo');
}
// Para explicar un fallo: la zona estaba en la línea del dedo, pero al otro lado del hueso.
export const zonaDetras = (lugar, toque, puntos, radio = RADIO_ZONA) =>
  !!lugar && !!toque && lugar.zonas.some(z => puntos[z] && zonaEnToque(puntos[z], toque, radio) === 'detras');

// Dos lugares iguales (mismas piezas y zonas): no pueden ser opciones de la misma pregunta.
const clave = l => l ? [...l.piezas].sort().join(',') + '|' + [...l.zonas].sort().join(',') : '';
export const mismoLugar = (a, b) => clave(a) === clave(b);

// El lugar en palabras, para la corrección: «Menisco medial y menisco lateral».
export function lugarTexto(modelo, lugar) {
  const n = [...lugar.piezas.map(id => pieza(modelo, id)?.nombre), ...lugar.zonas.map(z => modelo.zonas.find(x => x.id === z)?.nombre)]
    .filter(Boolean).map((t, i) => i ? t.charAt(0).toLowerCase() + t.slice(1) : t);
  return n.length > 1 ? n.slice(0, -1).join(', ') + ' y ' + n[n.length - 1] : n[0] || '';
}
