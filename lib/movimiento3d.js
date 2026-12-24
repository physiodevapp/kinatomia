// ============================================================
// PhysiQ-Assessment · LIB/MOVIMIENTO3D.JS
// Motor de movimiento del modo 3D de Entrena (bloque 0.3 de docs/entrena-3d.md, Fase R): pura, sin
// three.js ni DOM. Un movimiento es un dato (data/movimientos3d.js): qué huesos mueve, alrededor de qué
// eje (dos puntos del modelo, modelos/<región>-puntos.json), en qué rango y desde qué posición de
// referencia, con su fuente. Los ligamentos son segmentos entre sus inserciones
// (modelos/<región>-inserciones.json); su «tensión» es solo el alargamiento respecto a su longitud en la
// posición de referencia, en una escala de color rotulada «esquema» (decisión 2 del plan: nunca fuerza ni
// carga). Coordenadas en metros, sistema de glTF (Y arriba).
// ============================================================

const resta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const suma = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const por = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const largo = a => Math.hypot(a[0], a[1], a[2]);
export const distancia = (a, b) => largo(resta(a, b));
const unitario = a => { const l = largo(a); if (!l) throw new Error('Eje de longitud cero'); return por(a, 1 / l); };

// Gira el punto p `grados` alrededor del eje que pasa por `pivote` con dirección `eje` (regla de la mano
// derecha; fórmula de Rodrigues).
export function rotarPunto(p, pivote, eje, grados) {
  const k = unitario(eje), t = grados * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
  const v = resta(p, pivote);
  const r = suma(suma(por(v, c), por(cruz(k, v), s)), por(k, punto(k, v) * (1 - c)));
  return suma(r, pivote);
}

// Eje de un movimiento desde dos puntos con nombre: pasa por su punto medio y va del primero al segundo.
export function ejeDesdePuntos(puntos, [a, b]) {
  if (!puntos[a] || !puntos[b]) throw new Error(`Falta el punto ${!puntos[a] ? a : b}`);
  return { pivote: por(suma(puntos[a], puntos[b]), 0.5), eje: unitario(resta(puntos[b], puntos[a])) };
}

// Pose de los huesos para un movimiento en un ángulo: para cada hueso que se mueve, la lista de giros que
// se le aplican en orden (el principal y, si los hay, los acoplamientos). Un acoplamiento gira `factor`
// grados por grado del movimiento principal, solo dentro de su tramo [desde, hasta] (p. ej., la rotación
// de la tibia en los últimos grados de extensión), contado desde la referencia.
export function poseHuesos(mov, angulo, puntos, todos = []) {
  if (mov.hombro) return girosHombro(mov, angulo, puntos);   // el hombro (cadena de tres huesos; abajo)
  const giros = {};
  const añadir = (huesos, paso) => { for (const h of huesos) (giros[h] = giros[h] || []).push(paso); };
  // Un test (tipo 'traslacion'): la tibia se desplaza `angulo` mm en su dirección, en la pose de su
  // movimiento base (p. ej., la flexión a 20° del Lachman). El desplazamiento va primero, en el sistema
  // de la tibia en la referencia, y luego la base lo gira con ella.
  // Un test de apertura (tipo 'apertura', estrés en valgo o en varo): la tibia bascula alrededor de un eje
  // anteroposterior que pasa por el cóndilo tibial del otro lado, lo justo para que el lado que se abre
  // (`lado`) se separe `angulo` mm a la altura de su cóndilo. También va primero y la base lo gira.
  if (mov.tipo === 'apertura') {
    const g = giroApertura(mov, angulo, puntos);
    if (g.grados) añadir(mov.mueve, g);
  }
  // Rotación de la tibia (tipo 'rotacion'): gira alrededor del eje largo de la tibia, aproximado como la
  // vertical del modelo (el recorte no trae la tibia distal) por el punto medio de sus cóndilos. Positivo =
  // externa. También va primero, en el sistema de la tibia, y la base (la flexión) lo gira con ella.
  if (mov.tipo === 'rotacion') {
    const g = giroRotacion(mov, angulo, puntos);
    if (g.grados) añadir(mov.mueve, g);
  }
  if (['traslacion', 'apertura', 'rotacion'].includes(mov.tipo)) {
    const d = (angulo - mov.referencia) / 1000;
    if (d && mov.tipo === 'traslacion') añadir(mov.mueve, { desplazar: por(DIRECCIONES[mov.direccion], d) });
    // Separación por contacto (`separa`: { direccion, tabla: [[valor, mm]…] }): lo que el hueso que se mueve se
    // aparta, en su propio sistema, para no entrar en el de enfrente en ese valor del test. No es una cifra de
    // fuente: la calcula tools/modelo-3d/separar-tests.mjs sobre los huesos del modelo (hallazgo H18).
    if (mov.separa) { const mm = interpolar(mov.separa.tabla, angulo); if (mm) añadir(mov.mueve, { desplazar: por(DIRECCIONES[mov.separa.direccion], mm / 1000) }); }
    const base = todos.find(m => m.id === mov.base.movimiento);
    if (!base) throw new Error(`Movimiento base que no existe: ${mov.base.movimiento}`);
    for (const [h, gs] of Object.entries(poseHuesos(base, mov.base.angulo, puntos, todos))) for (const g of gs) añadir([h], g);
    return giros;
  }
  // Acoplamientos primero (giran el hueso sobre su propio eje en la referencia) y luego el principal,
  // que se lleva el eje con él.
  for (const ac of mov.acoplamientos || []) {
    if (ac.acercar) continue;
    const [d, h] = ac.tramo, lo = Math.min(d, h), hi = Math.max(d, h);
    const dentro = x => Math.max(lo, Math.min(hi, x));
    const grados = (dentro(angulo) - dentro(mov.referencia)) * ac.factor;
    if (grados) añadir(ac.mueve || mov.mueve, { ...ejeDesdePuntos(puntos, ac.eje), grados });
  }
  // Acercamiento al eje (p. ej., la rótula que se mete en la escotadura al flexionar): después de sus giros,
  // el hueso se traslada hacia el eje, en perpendicular a él, los mm de la tabla `acercar` ([ángulo, mm],
  // en línea recta entre puntos y fija fuera de ella), medidos en su punto `punto` desde la referencia.
  for (const ac of mov.acoplamientos || []) {
    if (!ac.acercar) continue;
    const mm = interpolar(ac.acercar, angulo) - interpolar(ac.acercar, mov.referencia);
    if (!mm) continue;
    const { pivote, eje } = ejeDesdePuntos(puntos, ac.eje);
    for (const h of ac.mueve) {
      const v = resta(aplicarGiros(puntos[ac.punto], giros[h]), pivote);
      const radial = resta(v, por(eje, punto(v, eje)));
      añadir([h], { desplazar: por(unitario(radial), -mm / 1000) });
    }
  }
  const delta = angulo - mov.referencia;
  if (delta) añadir(mov.mueve, { ...ejeDesdePuntos(puntos, mov.eje), grados: delta });
  return giros;
}
// Cuánto se acerca al eje en un ángulo el punto de un acoplamiento `acercar` (para comprobarlo en los tests).
export function distanciaAlEje(p, puntos, ejePuntos) {
  const { pivote, eje } = ejeDesdePuntos(puntos, ejePuntos), v = resta(p, pivote);
  return largo(resta(v, por(eje, punto(v, eje))));
}
// «Patología en 3D» (niveles 1 y 2): con la lesión elegida, el deslizador acaba en la cifra de la rodilla lesionada
// (una marca del test con fuente leída); sin cifra, o sin lesión, en el final de siempre.
export function rangoTest(mov, lesion = false) {
  return lesion && mov.lesion && typeof mov.lesion.valor === 'number' ? [mov.rango[0], mov.lesion.valor] : mov.rango;
}
// Lo que se pinta roto: una pieza (`pieza`) o una estructura entera (`piezas`, la esquina posterolateral).
export const piezasLesion = l => !l ? [] : l.piezas || (l.pieza ? [l.pieza] : []);
export function valorInicialLesion(mov) { return typeof mov.lesion?.valor === 'number' ? mov.lesion.valor : mov.rango[1]; }

// Direcciones fijas del modelo (glTF: X medial en la rodilla derecha, Y arriba, Z anterior).
// Planos del movimiento que prueba cada test (la lista del menú Movimiento se agrupa así).
export const PLANOS = { sagital: 'Sagital', frontal: 'Frontal (coronal)', transversal: 'Transversal' };

// La lista del menú: primero los movimientos (sin tipo), luego los tests por plano, en el orden de
// PLANOS y, dentro de cada grupo, en el de los datos. Cada elemento lleva su índice original.
export function gruposMovimientos(movs) {
  const conI = movs.map((m, i) => ({ m, i }));
  const grupos = [{ titulo: 'Movimiento', items: conI.filter(x => !x.m.tipo) }];
  for (const [k, t] of Object.entries(PLANOS)) grupos.push({ titulo: t, items: conI.filter(x => x.m.tipo && x.m.plano === k) });
  return grupos.filter(g => g.items.length);
}

export const DIRECCIONES = { anterior: [0, 0, 1], posterior: [0, 0, -1], medial: [1, 0, 0], lateral: [-1, 0, 0], distal: [0, -1, 0] };
// Cóndilos tibiales del modelo que hacen de bisagra y de lado que se abre (estrés en valgo: se abre el medial).
export const CONDILOS = { medial: 'condilo_tibial_medial', lateral: 'condilo_tibial_lateral' };
// Rodilla derecha (X medial, Z anterior): con la rotación externa la tuberosidad tibial va hacia lateral (−X), que
// alrededor de +Y es un giro negativo.
export function giroRotacion(mov, grados, puntos) {
  const m = puntos[CONDILOS.medial], l = puntos[CONDILOS.lateral];
  return { pivote: por(suma(m, l), 0.5), eje: [0, 1, 0], grados: -(grados - mov.referencia) };
}
// En mm (`unidad: 'mm'`), lo que se separa el lado que se abre a la altura de su cóndilo; en grados (`unidad: '°'`,
// el varo de Nau 2005), lo que bascula la tibia, sin pasar por medidas del modelo.
export function giroApertura(mov, valor, puntos) {
  const abre = puntos[CONDILOS[mov.lado]], bisagra = puntos[CONDILOS[mov.lado === 'medial' ? 'lateral' : 'medial']];
  const ancho = Math.abs(abre[0] - bisagra[0]);
  const t = mov.unidad === '°' ? valor - mov.referencia : Math.atan(((valor - mov.referencia) / 1000) / ancho) * 180 / Math.PI;
  // Alrededor de +Z (anterior): el lado medial (+X) baja con giro negativo; el lateral, con giro positivo.
  return { pivote: bisagra, eje: [0, 0, 1], grados: mov.lado === 'medial' ? -t : t };
}
export function aplicarGiros(p, giros = []) { return giros.reduce((q, g) => g.desplazar ? suma(q, g.desplazar) : rotarPunto(q, g.pivote, g.eje, g.grados), p); }

// Posición de las dos inserciones de un ligamento en una pose (las de un hueso quieto no cambian).
export function insercionesEnPose(ins, giros) {
  return Object.fromEntries(Object.entries(ins).map(([hueso, x]) => [hueso, aplicarGiros(x.centro, giros[hueso])]));
}
// Alargamiento relativo de cada ligamento. Con `ligamentos` en el movimiento, sale de la fuente: la
// curva medida (pares [ángulo, (L − L₀)/L₀]) interpolada en línea recta entre sus puntos (decisión 2 del
// plan: cada «se tensa en…» con fuente leída). Sin ella, de la geometría del modelo: (L − L₀)/L₀ entre
// sus inserciones, con L₀ en la referencia (solo para comprobar el motor; la app no lo pinta).
export function interpolar(puntos, x) {
  if (x <= puntos[0][0]) return puntos[0][1];
  for (let i = 1; i < puntos.length; i++) {
    const [x0, y0] = puntos[i - 1], [x1, y1] = puntos[i];
    if (x <= x1) return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
  }
  return puntos[puntos.length - 1][1];
}
export function alargamientos(mov, angulo, puntos, inserciones, todos = []) {
  if (mov.ligamentos) return Object.fromEntries(Object.entries(mov.ligamentos).map(([lig, c]) => [lig, interpolar(c.puntos, angulo)]));
  const g0 = poseHuesos(mov, mov.referencia, puntos, todos), g = poseHuesos(mov, angulo, puntos, todos);
  return Object.fromEntries(Object.entries(inserciones).map(([lig, ins]) => {
    const l0 = distancia(...Object.values(insercionesEnPose(ins, g0))), l = distancia(...Object.values(insercionesEnPose(ins, g)));
    return [lig, (l - l0) / l0];
  }));
}

// Una sola escala de color, con leyenda (rotulada «esquema» en el visor): de acortado (azul) a sin cambio
// (gris) y alargado (naranja → rojo). Los cortes son de dibujo, no umbrales clínicos.
export const ESCALA_ALARGAMIENTO = [
  { hasta: -0.05, color: 0x3b82f6, texto: 'Más corto' },
  { hasta: 0.02, color: 0x9ca3af, texto: 'Igual' },
  { hasta: 0.08, color: 0xf59e0b, texto: 'Algo más largo' },
  { hasta: Infinity, color: 0xef4444, texto: 'Más largo' },
];
export const colorAlargamiento = e => ESCALA_ALARGAMIENTO.find(x => e <= x.hasta).color;

// Problemas de un movimiento (un test unitario exige ninguno en data/movimientos3d.js). `todos`: los de su
// región (el movimiento base de un test); `ligamentos`: los que tienen inserciones en el modelo.
export function problemasMovimiento(mov, { puntos = {}, huesos = [], registro = {}, todos = [], ligamentos = [] } = {}) {
  if (mov.hombro) return problemasHombro(mov, { puntos, registro });
  const p = [];
  const apertura = mov.tipo === 'apertura', rotacion = mov.tipo === 'rotacion';
  const traslacion = mov.tipo === 'traslacion' || apertura || rotacion;   // tests sobre un movimiento base
  const req = ['id', 'nombre', 'plano', 'articulacion', 'mueve', 'rango', 'referencia', 'fuente', ...(traslacion ? ['base', 'carga'] : ['eje']), ...(traslacion && !rotacion ? ['direccion'] : []), ...(apertura ? ['lado'] : [])];
  for (const k of req) if (mov[k] === undefined || mov[k] === '') p.push(`sin ${k}`);
  if (p.length) return p;
  if (!PLANOS[mov.plano]) p.push(`plano desconocido: ${mov.plano}`);
  if (mov.tipo && !['traslacion', 'apertura', 'rotacion'].includes(mov.tipo)) p.push(`tipo desconocido: ${mov.tipo}`);
  if (rotacion && (!puntos[CONDILOS.medial] || !puntos[CONDILOS.lateral])) p.push('rotación sin cóndilos tibiales en el modelo');
  if (apertura && (!CONDILOS[mov.lado] || !puntos[CONDILOS.medial] || !puntos[CONDILOS.lateral])) p.push(`apertura sin lado o sin cóndilos en el modelo: ${mov.lado}`);
  if (!Array.isArray(mov.rango) || mov.rango.length !== 2 || !(mov.rango[0] < mov.rango[1])) p.push('rango mal formado');
  else if (mov.referencia < mov.rango[0] || mov.referencia > mov.rango[1]) p.push('referencia fuera del rango');
  const ejes = [...(traslacion ? [] : [mov.eje]), ...(mov.acoplamientos || []).map(a => a.eje)];
  for (const e of ejes) if (!Array.isArray(e) || e.length !== 2 || e.some(n => !puntos[n])) p.push(`eje con puntos que no están en el modelo: ${JSON.stringify(e)}`);
  for (const h of [...mov.mueve, ...(mov.acoplamientos || []).flatMap(a => a.mueve || [])]) if (!huesos.includes(h)) p.push(`mueve algo que no es un hueso del modelo: ${h}`);
  for (const a of mov.acoplamientos || []) {
    if (a.acercar) {
      const xs = a.acercar.map(x => x[0]);
      if (!a.fuente || !a.mueve?.length || !puntos[a.punto] || !a.acercar.length || xs.some((x, i) => i && x <= xs[i - 1])) p.push('acercamiento sin fuente, hueso, punto del modelo o tabla ordenada');
      if ((a.mueve || []).some(h => mov.mueve.includes(h))) p.push('acercamiento de un hueso que también mueve el giro principal');
    } else if (!Array.isArray(a.tramo) || a.tramo.length !== 2 || typeof a.factor !== 'number' || !a.fuente) p.push('acoplamiento sin tramo, factor o fuente');
  }
  if (traslacion) {
    if (!rotacion && !DIRECCIONES[mov.direccion]) p.push(`dirección desconocida: ${mov.direccion}`);
    const base = todos.find(m => m.id === mov.base.movimiento);
    if (!base || base.tipo) p.push(`movimiento base que no existe o no es un giro: ${mov.base.movimiento}`);
    else if (mov.base.angulo < base.rango[0] || mov.base.angulo > base.rango[1]) p.push('ángulo base fuera del rango de su movimiento');
    for (const l of mov.carga) if (!ligamentos.includes(l)) p.push(`carga un ligamento sin inserciones: ${l}`);
    if (mov.separa) { const xs = (mov.separa.tabla || []).map(x => x[0]);
      if (!DIRECCIONES[mov.separa.direccion] || xs.length < 2 || xs.some((x, i) => i && x <= xs[i - 1]) || xs[0] !== mov.rango[0] || xs.at(-1) !== mov.rango[1] || mov.separa.tabla.some(x => !(x[1] >= 0)) || interpolar(mov.separa.tabla, mov.referencia) !== 0) p.push('separación mal formada: dirección, tabla ordenada de un extremo al otro del rango y 0 en la referencia'); }
    for (const m of mov.marcas || []) if (typeof m.valor !== 'number' || m.valor < mov.rango[0] || m.valor > mov.rango[1] || !m.texto) p.push('marca mal formada o fuera del rango');
    if (mov.tipo === 'apertura' && !['mm', '°'].includes(mov.unidad)) p.push(`apertura sin unidad (mm o °): ${mov.unidad}`);
    for (const r of mov.resaltar || []) if (mov.carga.includes(r)) p.push(`resaltado que ya carga: ${r}`);
    if (mov.secundaria) {
      const s2 = mov.secundaria;
      if (!s2.piezas?.length || !s2.fuente) p.push('freno secundario sin piezas o sin fuente');
      else if (!registro[s2.fuente]) p.push(`fuente fuera del registro: ${s2.fuente}`);
      for (const l of s2.piezas || []) { if (!ligamentos.includes(l)) p.push(`freno secundario sin inserciones: ${l}`); if (mov.carga.includes(l)) p.push(`freno secundario que ya es principal: ${l}`); }
    }
    if (mov.lesion) {
      const l = mov.lesion, pz = piezasLesion(l);
      if ((l.pieza && l.piezas) || !pz.length) p.push('lesión con `pieza` y `piezas` a la vez, o sin ninguna');
      for (const x of pz) if (!mov.carga.includes(x) && !(mov.resaltar || []).includes(x)) p.push(`lesión de algo que el test no carga: ${x}`);
      if (!pz.some(x => mov.carga.includes(x))) p.push('lesión sin ninguna pieza que el test cargue');
      if (!l.corto) p.push('lesión sin nombre corto');
      if (l.valor !== undefined) {
        if (!(mov.marcas || []).some(m => m.valor === l.valor)) p.push(`lesión con una cifra que no es una de sus marcas: ${l.valor}`);
        if (!l.fuente || !l.texto || l.sinCifra) p.push('lesión con cifra sin fuente o sin texto');
        else if (!registro[l.fuente]) p.push(`fuente fuera del registro: ${l.fuente}`);
      } else if (!l.sinCifra) p.push('lesión sin cifra que no dice por qué (sinCifra)');
    }
  }
  for (const [lig, c] of Object.entries(mov.ligamentos || {})) {
    if (!ligamentos.includes(lig)) p.push(`curva de un ligamento sin inserciones: ${lig}`);
    const xs = (c.puntos || []).map(x => x[0]);
    if (!c.fuente || !c.puntos?.length || c.puntos[0][0] !== mov.referencia || c.puntos[0][1] !== 0) p.push(`${lig}: la curva empieza en [referencia, 0] y lleva su fuente`);
    if (xs.some((x, i) => i && x <= xs[i - 1])) p.push(`${lig}: ángulos de la curva sin ordenar`);
    if (xs[xs.length - 1] < mov.rango[1]) p.push(`${lig}: la curva no llega al final del rango`);
  }
  const fuentes = [mov.fuente, ...(mov.acoplamientos || []).map(a => a.fuente), ...Object.values(mov.ligamentos || {}).map(c => c.fuente)];
  for (const f of fuentes.filter(Boolean)) if (!registro[f]) p.push(`fuente fuera del registro: ${f}`);
  return p;
}

// ============================================================
// Hombro (kinatomia, paso 3 del hombro; docs/hombro/inventario.md, «Paso 3»): cadena tórax (quieto) → clavícula
// (esternoclavicular) → escápula (acromioclavicular) → húmero (glenohumeral). Un movimiento del hombro lleva `hombro`:
//   { planoElevacion: <grados, 0 = abducción (coronal), 90 = flexión (sagital); ISB, Wu 2005>,
//     ritmo: { angulos: [elevación humerotorácica…],
//              escapula: { rotacionInterna: […], rotacionSuperior: […], basculacionPosterior: […] },
//              clavicula: { retraccion: […], elevacion: […], rotacionPosterior: […] }, fuente } }
// El valor del deslizador es la elevación humerotorácica (el ángulo entre el eje largo del húmero y el eje vertical
// del tórax de la ISB). Las rotaciones de la escápula y la clavícula respecto al tórax son las del reposo del modelo
// MÁS el cambio que da la fuente entre el ángulo de reposo del modelo y el pedido (interpolado en línea recta; fuera
// de la tabla, quieto en su extremo): la postura de reposo de un sujeto (el de Z-Anatomy) no se fuerza a la media de
// la fuente. La clavícula gira alrededor de la esternoclavicular; la escápula, alrededor de la acromioclavicular, que
// sigue a la clavícula; el húmero gira alrededor del centro de su cabeza, que sigue a la glenoides (sin traslación
// propia de la cabeza: fase iv). El húmero gira alrededor de un eje horizontal fijo, perpendicular al plano de
// elevación, lo justo para llegar a la elevación pedida: sin rotación axial añadida (sin cifra propia).
// Los puntos que usa (`PUNTOS_HOMBRO`) los escribe tools/modelo-3d/hombro-esqueleto.mjs en modelos/hombro-esqueleto.json.
// ============================================================
export const PUNTOS_HOMBRO = ['centro_cabeza_humeral', 'eje_humero_distal', 'articulacion_ec', 'articulacion_ac', 'angulo_acromial', 'trigono_espinal',
  'angulo_inferior', 'incisura_yugular', 'xifoides', 'c7', 't8'];
// Segmentos del esqueleto del hombro y sus intermedios (piel lineal entre dos huesos que giran mucho uno respecto al
// otro: como seg_medio_25/50/75 de la rodilla). Cada intermedio `a_b_pct` es a seguido de pct % del giro de b respecto
// a a, alrededor de la articulación que los une (PIVOTE_PAR).
export const SEGMENTOS_HOMBRO = ['torax', 'clavicula', 'escapula', 'humero'];
export const INTERMEDIOS_HOMBRO = { torax_clavicula: [50], torax_escapula: [50], clavicula_escapula: [50], torax_humero: [25, 50, 75], clavicula_humero: [25, 50, 75], escapula_humero: [25, 50, 75] };
const PIVOTE_PAR = { torax_clavicula: 'articulacion_ec', torax_escapula: 'articulacion_ac', clavicula_escapula: 'articulacion_ac', torax_humero: 'centro_cabeza_humeral', clavicula_humero: 'centro_cabeza_humeral', escapula_humero: 'centro_cabeza_humeral' };
export const segmentosHombro = () => [...SEGMENTOS_HOMBRO, ...Object.entries(INTERMEDIOS_HOMBRO).flatMap(([par, fs]) => fs.map(f => `${par}_${f}`))];

// Matrices 3×3 por filas (arrays de 3 filas) y transformaciones rígidas { R, t }: x → R x + t.
const mxv = (M, v) => M.map(f => punto(f, v));
const mxm = (A, B) => A.map(f => [0, 1, 2].map(j => f[0] * B[0][j] + f[1] * B[1][j] + f[2] * B[2][j]));
const tr = A => [0, 1, 2].map(i => A.map(f => f[i]));
const columnas = (x, y, z) => [[x[0], y[0], z[0]], [x[1], y[1], z[1]], [x[2], y[2], z[2]]];
const Rx = a => { const c = Math.cos(a), s = Math.sin(a); return [[1, 0, 0], [0, c, -s], [0, s, c]]; };
const Ry = a => { const c = Math.cos(a), s = Math.sin(a); return [[c, 0, s], [0, 1, 0], [-s, 0, c]]; };
const Rz = a => { const c = Math.cos(a), s = Math.sin(a); return [[c, -s, 0], [s, c, 0], [0, 0, 1]]; };
const RAD = Math.PI / 180;
// Secuencia de Euler Y-X'-Z'' de la ISB para la escápula y la clavícula respecto al tórax: R = Ry(a) Rx(b) Rz(c).
export const matrizYXZ = ([a, b, c]) => mxm(mxm(Ry(a * RAD), Rx(b * RAD)), Rz(c * RAD));
export const eulerYXZ = R => [Math.atan2(R[0][2], R[2][2]) / RAD, Math.asin(Math.max(-1, Math.min(1, -R[1][2]))) / RAD, Math.atan2(R[1][0], R[1][1]) / RAD];
// Giro (eje y grados) de una matriz de rotación
export function ejeAngulo(R) {
  const c = Math.max(-1, Math.min(1, (R[0][0] + R[1][1] + R[2][2] - 1) / 2)), t = Math.acos(c);
  if (t < 1e-9) return { eje: [0, 1, 0], grados: 0 };
  if (Math.PI - t < 1e-6) { const d = [0, 1, 2].map(i => Math.sqrt(Math.max(0, (R[i][i] + 1) / 2))); const k = d.indexOf(Math.max(...d)); const v = [0, 1, 2].map(j => j === k ? d[k] : (R[k][j] + R[j][k]) / (4 * d[k])); return { eje: unitario(v), grados: 180 }; }
  return { eje: unitario([R[2][1] - R[1][2], R[0][2] - R[2][0], R[1][0] - R[0][1]]), grados: t / RAD };
}
const rotEje = (eje, grados) => { const k = unitario(eje), t = grados * RAD, c = Math.cos(t), s = Math.sin(t), v = 1 - c, [x, y, z] = k;
  return [[c + x * x * v, x * y * v - z * s, x * z * v + y * s], [y * x * v + z * s, c + y * y * v, y * z * v - x * s], [z * x * v - y * s, z * y * v + x * s, c + z * z * v]]; };
const componer = (A, B) => ({ R: mxm(A.R, B.R), t: suma(mxv(A.R, B.t), A.t) });          // A ∘ B
const inversa = A => { const Ri = tr(A.R); return { R: Ri, t: por(mxv(Ri, A.t), -1) }; };
const aplicarT = (A, p) => suma(mxv(A.R, p), A.t);
const IDENTIDAD = { R: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], t: [0, 0, 0] };
// Fracción f de una transformación rígida, girando alrededor del punto q: R^f alrededor de q y f del resto.
function fraccion(A, q, f) {
  const { eje, grados } = ejeAngulo(A.R), Rf = rotEje(eje, grados * f), d = resta(aplicarT(A, q), q);
  return { R: Rf, t: suma(resta(q, mxv(Rf, q)), por(d, f)) };
}
// Una transformación rígida como giros del motor (los que entiende aplicarGiros y el visor): un giro alrededor de
// `pivote` y un desplazamiento.
export function girosDeTransformacion(A, pivote) {
  const { eje, grados } = ejeAngulo(A.R), g = [];
  if (grados > 1e-9) g.push({ pivote, eje, grados });
  const d = resta(aplicarT(A, pivote), pivote);
  if (largo(d) > 1e-12) g.push({ desplazar: d });
  return g;
}

// Marcos de la ISB (Wu 2005) en el sistema del .glb (X medial = izquierda del sujeto en el hombro derecho, Y arriba,
// Z delante). ISB: X delante, Y arriba, Z a la derecha (lateral en el lado derecho). Columnas: X, Y, Z del marco.
export function marcoTorax(p) {
  const y = unitario(resta(por(suma(p.incisura_yugular, p.c7), 0.5), por(suma(p.xifoides, p.t8), 0.5)));
  const zp = cruz(resta(p.incisura_yugular, p.c7), resta(por(suma(p.xifoides, p.t8), 0.5), p.c7));   // normal al plano IJ–C7–punto medio PX/T8
  let z = unitario(zp); if (z[0] > 0) z = por(z, -1);                                                   // a la derecha del sujeto (−X del .glb)
  const x = unitario(cruz(y, z)); return columnas(x, unitario(cruz(z, x)), z);
}
export function marcoEscapula(p) {
  const z = unitario(resta(p.angulo_acromial, p.trigono_espinal));
  let x = unitario(cruz(resta(p.trigono_espinal, p.angulo_inferior), resta(p.angulo_acromial, p.angulo_inferior))); if (x[2] < 0) x = por(x, -1);   // hacia delante
  return columnas(x, unitario(cruz(z, x)), z);
}
export function marcoClavicula(p, T) {
  const z = unitario(resta(p.articulacion_ac, p.articulacion_ec)), yt = [T[0][1], T[1][1], T[2][1]];
  const x = unitario(cruz(yt, z)); return columnas(x, unitario(cruz(z, x)), z);
}
// Signos: lo que la fuente llama positivo, en la secuencia Y-X-Z de la ISB del lado derecho (Ry positivo lleva el extremo
// lateral hacia delante; Rx positivo baja el lado lateral; Rz positivo lleva lo de arriba hacia atrás).
export const SIGNOS_HOMBRO = {
  escapula: { rotacionInterna: [0, 1], rotacionSuperior: [1, -1], basculacionPosterior: [2, 1] },
  clavicula: { retraccion: [0, -1], elevacion: [1, -1], rotacionPosterior: [2, 1] },
};
// Rotación axial humerotorácica (grados, externa +) del húmero girado con R, como el tercer ángulo de la secuencia X-Z'-Y''
// (Kolz 2021, que sigue a Wu 2005 en los ejes del tórax): el marco del húmero en reposo es Y a lo largo de la diáfisis (hacia
// la cabeza) y X la de delante del tórax, perpendicular a ella (el recorte no deja los epicóndilos; solo se usa el cambio).
// `secuencia` 'YXY' (la de la ISB para el húmero; paso 3c, flexión y abducción coronal, donde X-Z'-Y'' es singular hacia los 90°
// de flexión): tercer ángulo de Y-X'-Y'', externa +. Solo se usa su cambio, como el de X-Z'-Y''.
export function axialHumero(R, u0, T, secuencia = 'XZY') {
  const xt = [T[0][0], T[1][0], T[2][0]], y = unitario(por(u0, -1)), x = unitario(resta(xt, por(y, punto(xt, y)))), z = cruz(x, y);
  const A = mxm(tr(T), mxm(R, columnas(x, y, z)));   // en el marco del tórax: A = Rx(a) Rz(b) Ry(c), o Ry(a) Rx(b) Ry(c)
  if (secuencia === 'YXY') return -Math.atan2(A[1][0], -A[1][2]) / RAD;
  return -Math.atan2(A[0][2], A[0][0]) / RAD;
}
// Elevación humerotorácica (grados) de un eje del húmero (del centro de la cabeza hacia distal) en el marco T
export const elevacionDe = (u, T) => Math.acos(Math.max(-1, Math.min(1, -punto(unitario(u), [T[0][1], T[1][1], T[2][1]])))) / RAD;
export function reposoHombro(p) {
  const T = marcoTorax(p), Tt = tr(T);
  return { T, escapula: eulerYXZ(mxm(Tt, marcoEscapula(p))), clavicula: eulerYXZ(mxm(Tt, marcoClavicula(p, T))), elevacion: elevacionDe(resta(p.eje_humero_distal, p.centro_cabeza_humeral), T) };
}
// Cambio de los ángulos de un hueso entre dos elevaciones, según la tabla de la fuente
function deltaRitmo(ritmo, hueso, e0, e) {
  const d = [0, 0, 0];
  for (const [nombre, [k, s]] of Object.entries(SIGNOS_HOMBRO[hueso])) { const serie = ritmo[hueso]?.[nombre]; if (!serie) continue;
    const tabla = ritmo.angulos.map((a, i) => [a, serie[i]]); d[k] += s * (interpolar(tabla, e) - interpolar(tabla, e0)); }
  return d;
}
// ── Rotaciones (paso 4, tanda ii; docs/hombro/inventario.md, «Paso 4») ── Un movimiento con `hombro.rotacion` tiene como valor
// la rotación «clínica» del húmero (externa +, grados): el ángulo del antebrazo (con el codo a 90°, el X del húmero de la ISB)
// en el plano perpendicular al eje largo, desde «hacia delante» (0°). Con el brazo al lado (`brazo: 'reposo'`), «delante» es el X
// del tórax perpendicular al húmero y la externa lleva el antebrazo hacia fuera; con el brazo separado (`brazo: 'separado'`),
// «delante» es Y_tórax × eje del húmero y la externa lo lleva hacia arriba. Es la misma cuenta que hace
// tools/modelo-3d/henninger-rotaciones.py con los puntos de la fuente. El X del húmero del modelo en reposo es el X del tórax
// perpendicular a la diáfisis (el recorte no deja los epicóndilos; sin cifra propia: en reposo, rotación 0).
// `ritmo`: la escápula por valor de rotación (`angulos`), con `reposo`, la postura de la fuente que corresponde al reposo del
// modelo (se usa el cambio desde ella, como en las elevaciones). `rotacion.elevacion`/`plano`: tablas por valor de la elevación
// humerotorácica y el plano del húmero (brazo separado); con el brazo al lado, el húmero se queda en el reposo del modelo y solo gira.
export function rotacionClinica(xh, eje, T, brazo) {
  const xt = [T[0][0], T[1][0], T[2][0]], yt = [T[0][1], T[1][1], T[2][1]], e = unitario(eje);
  const f0 = brazo === 'reposo' ? unitario(resta(xt, por(e, punto(xt, e)))) : unitario(cruz(yt, e)), g = cruz(e, f0);
  return Math.atan2(punto(xh, g), punto(xh, f0)) / RAD;
}
function deltaRotacion(ritmo, hueso, r) {
  const d = [0, 0, 0];
  for (const [nombre, [k, s]] of Object.entries(SIGNOS_HOMBRO[hueso])) { const serie = ritmo[hueso]?.[nombre]; if (!serie) continue;
    d[k] += s * (interpolar(ritmo.angulos.map((a, i) => [a, serie[i]]), r) - ritmo.reposo[hueso][nombre]); }
  return d;
}
function humeroRotacion(Q, r, p, T) {
  const xt = [T[0][0], T[1][0], T[2][0]], yt = [T[0][1], T[1][1], T[2][1]], zt = [T[0][2], T[1][2], T[2][2]];
  const u = unitario(resta(p.eje_humero_distal, p.centro_cabeza_humeral)), x0 = unitario(resta(xt, por(u, punto(xt, u))));
  let Rsw = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  if (Q.brazo !== 'reposo') {
    const tabla = k => Q.angulos.map((a, i) => [a, Q[k][i]]), e = interpolar(tabla('elevacion'), r) * RAD, f = interpolar(tabla('plano'), r) * RAD;
    const d = suma(por(yt, -Math.cos(e)), por(suma(por(zt, Math.cos(f)), por(xt, Math.sin(f))), Math.sin(e))), c = cruz(u, d), sn = largo(c);
    if (sn > 1e-12) Rsw = rotEje(c, Math.atan2(sn, punto(u, d)) / RAD);
  }
  const eje = mxv(Rsw, u), c = rotacionClinica(mxv(Rsw, x0), eje, T, Q.brazo);
  return mxm(rotEje(eje, r - c), Rsw);
}
// Transformaciones (mundo, desde el reposo) de la clavícula, la escápula y el húmero a una elevación humerotorácica.
// `opciones` (solo para medir: tools/modelo-3d/medir-hombro.mjs, poses de tres grados de libertad): `plano` cambia el plano
// de elevación del movimiento y `rotacion`, grados de rotación externa (+) o interna (−) del húmero alrededor de su eje
// largo, antes de elevar. El visor no los usa (ningún movimiento tiene todavía rotación con fuente).
// `deslizamiento` (en `hombro`; el deslizamiento escapulotorácico, paso 3b): con el ritmo de la fuente, sobre los huesos de
// este sujeto, la escápula entra en el tórax. La tabla dice, por elevación, lo que se aparta la postura de la de la fuente para
// que no entre: giro de la clavícula (retracción, elevación y rotación posterior, grados desde el reposo), desvío de la escápula (rotación
// interna, rotación superior y basculación posterior, grados) y separación de la acromioclavicular (mm, a lo largo de la
// clavícula). No es una cifra de fuente: lo calcula tools/modelo-3d/hombro-contacto.mjs con los huesos del modelo, lo más
// cerca posible de la fuente (como `separa` en los tests de la rodilla). `deslizamiento` (opciones, solo para medir) lo
// sustituye.
export const COLUMNAS_DESLIZAMIENTO = ['retraccion', 'elevacion', 'rotacionPosterior', 'rotacionInterna', 'rotacionSuperior', 'basculacionPosterior', 'separacionAC'];
export function deslizamientoHombro(H, elevacion) {
  const t = H.deslizamiento?.tabla, v = k => t ? interpolar(t.map(f => [f[0], f[1 + COLUMNAS_DESLIZAMIENTO.indexOf(k)]]), elevacion) : 0;
  return { clavicula: { retraccion: v('retraccion'), elevacion: v('elevacion'), rotacionPosterior: v('rotacionPosterior') }, escapula: { rotacionInterna: v('rotacionInterna'), rotacionSuperior: v('rotacionSuperior'), basculacionPosterior: v('basculacionPosterior') }, separacionAC: v('separacionAC') };
}
export function transformacionesHombro(mov, elevacion, p, { plano = null, rotacion = 0, deslizamiento = null } = {}) {
  const H = mov.hombro, r = reposoHombro(p), T = r.T, Tt = tr(T);
  // R_mundo = (T · R_nueva) · (T · R_reposo)ᵀ = T R_nueva R_reposoᵀ Tᵀ
  const D = deslizamiento || deslizamientoHombro(H, elevacion), extra = { escapula: [0, 0, 0], clavicula: [0, 0, 0] };
  for (const hueso of ['clavicula', 'escapula']) for (const [nombre, x] of Object.entries(D[hueso] || {})) { const [k, s] = SIGNOS_HOMBRO[hueso][nombre]; extra[hueso][k] += s * x; }
  const giroHueso = (hueso, marco0) => { const R0 = mxm(Tt, marco0), d = H.rotacion ? deltaRotacion(H.ritmo, hueso, elevacion) : deltaRitmo(H.ritmo, hueso, r.elevacion, elevacion), R1 = matrizYXZ(r[hueso].map((a, i) => a + d[i] + extra[hueso][i])); return mxm(mxm(T, mxm(R1, tr(R0))), Tt); };
  const Rc = giroHueso('clavicula', marcoClavicula(p, T)), Rs = giroHueso('escapula', marcoEscapula(p));
  const sc = p.articulacion_ec, ac = p.articulacion_ac, c0 = p.centro_cabeza_humeral;
  const clav = { R: Rc, t: resta(sc, mxv(Rc, sc)) };
  const acNuevo = suma(aplicarT(clav, ac), por(unitario(resta(aplicarT(clav, ac), sc)), (D.separacionAC || 0) / 1000)), esc = { R: Rs, t: resta(acNuevo, mxv(Rs, ac)) };
  if (H.rotacion) { const Rh = humeroRotacion(H.rotacion, elevacion, p, T), cNuevo = aplicarT(esc, c0); return { torax: IDENTIDAD, clavicula: clav, escapula: esc, humero: { R: Rh, t: resta(cNuevo, mxv(Rh, c0)) } }; }
  // Húmero: giro alrededor del eje horizontal perpendicular al plano de elevación, lo justo para la elevación pedida
  const xt = [T[0][0], T[1][0], T[2][0]], yt = [T[0][1], T[1][1], T[2][1]], zt = [T[0][2], T[1][2], T[2][2]];
  const fi = (plano ?? H.planoElevacion) * RAD, h = suma(por(zt, Math.cos(fi)), por(xt, Math.sin(fi))), eje = unitario(cruz(por(yt, -1), h));
  const u0 = resta(p.eje_humero_distal, c0), elevar = g => elevacionDe(mxv(rotEje(eje, g), u0), T);
  // la elevación, en función del giro, baja hasta que el brazo pasa por la vertical del tórax (gMin) y luego sube: se busca en
  // la rama que sube (desde gMin), donde es monótona
  let a = -90, b = 90; for (let i = 0; i < 80; i++) { const m1 = a + (b - a) / 3, m2 = b - (b - a) / 3; if (elevar(m1) < elevar(m2)) b = m2; else a = m1; }
  // rotación axial: alrededor del eje largo (hacia distal, el del brazo derecho: + = externa), antes de elevar. Con
  // `rotacionAxial` (en `hombro`), la que hace que la rotación axial humerotorácica de la fuente (X-Z'-Y'', ER+) cambie desde
  // el reposo lo que dice su tabla; `rotacion` (opciones, solo para medir) se suma.
  // Por debajo del primer ángulo de la tabla, sin rotación añadida (sin cifra propia); desde él, la del giro plano en ese
  // ángulo más el cambio de la tabla, para que no haya salto.
  // giroA: el giro para una elevación (la referencia del movimiento es el reposo del modelo redondeado a grados, 14° por
  // 13,98°: la elevación pedida se corre esa diferencia para que en la referencia no se mueva nada)
  const giroA = x => { let a1 = (a + b) / 2, b1 = 200; const o = x + r.elevacion - (mov.referencia ?? r.elevacion); for (let i = 0; i < 60; i++) { const m = (a1 + b1) / 2; if (elevar(m) < o) a1 = m; else b1 = m; } return (a1 + b1) / 2; };
  // `planoDesde` (paso 3c, la flexión): el reposo del modelo tiene el brazo en otro plano (−45°) y el giro alrededor de un eje
  // fijo saltaría en la referencia (el reposo no está en la rama que sube). Entonces el húmero va, con el giro más corto, a la
  // dirección de la elevación pedida en un plano que pasa en línea recta del de reposo (en la referencia) al del movimiento (en
  // `planoDesde` y desde ahí): sin cifra propia.
  const giroPlano = x => { const ref = mov.referencia ?? r.elevacion, s = Math.max(0, Math.min(1, (x - ref) / (H.planoDesde - ref))), u = unitario(u0);
    const f0 = Math.atan2(punto(u, xt), punto(u, zt)), f1 = (plano ?? H.planoElevacion) * RAD, df = Math.atan2(Math.sin(f1 - f0), Math.cos(f1 - f0)), f = f0 + s * df, ep = (x + r.elevacion - ref) * RAD;
    const d = suma(por(yt, -Math.cos(ep)), por(suma(por(zt, Math.cos(f)), por(xt, Math.sin(f))), Math.sin(ep))), c = cruz(u, d), sn = largo(c);
    return sn < 1e-12 ? [[1, 0, 0], [0, 1, 0], [0, 0, 1]] : rotEje(c, Math.atan2(sn, punto(u, d)) / RAD); };
  const giroElev = x => H.planoDesde ? giroPlano(x) : rotEje(eje, giroA(x));
  const Re = giroElev(elevacion), RA = H.rotacionAxial, axialDe = (R, g) => axialHumero(mxm(R, rotEje(u0, g)), u0, T, RA?.secuencia);
  let g0 = 0;
  if (RA && !(plano !== null && plano !== H.planoElevacion) && elevacion > RA.angulos[0]) {
    const tabla = RA.angulos.map((x, i) => [x, RA.externa[i]]), objetivo = axialDe(giroElev(RA.angulos[0]), 0) + interpolar(tabla, elevacion) - RA.externa[0];
    // el giro sobre el eje largo cambia el tercer ángulo (Y'') lo mismo que gira: con Y-X'-Y'' (que cruza ±180°), directo
    if (RA.secuencia === 'YXY') { const d = objetivo - axialDe(Re, 0); g0 = d - 360 * Math.round(d / 360); }
    else { let a1 = -120, b1 = 120; for (let i = 0; i < 60; i++) { const m = (a1 + b1) / 2; if (axialDe(Re, m) < objetivo) a1 = m; else b1 = m; } g0 = (a1 + b1) / 2; } }
  const Rh = mxm(Re, rotEje(u0, g0 + rotacion)), cNuevo = aplicarT(esc, c0), hum = { R: Rh, t: resta(cNuevo, mxv(Rh, c0)) };
  return { torax: IDENTIDAD, clavicula: clav, escapula: esc, humero: hum };
}
// Giros de cada segmento (y de cada intermedio) del esqueleto del hombro
export function girosHombro(mov, elevacion, p, opciones = {}) {
  const X = transformacionesHombro(mov, elevacion, p, opciones), giros = {};
  for (const s of SEGMENTOS_HOMBRO) if (s !== 'torax') giros[s] = girosDeTransformacion(X[s], p[s === 'clavicula' ? 'articulacion_ec' : s === 'escapula' ? 'articulacion_ac' : 'centro_cabeza_humeral']);
  for (const [par, fs] of Object.entries(INTERMEDIOS_HOMBRO)) {
    const [a, b] = par.split('_'), q = p[PIVOTE_PAR[par]], rel = componer(inversa(X[a]), X[b]);
    for (const f of fs) giros[`${par}_${f}`] = girosDeTransformacion(componer(X[a], fraccion(rel, q, f / 100)), q);
  }
  return giros;
}
// Cuántos sujetos hay detrás de un valor, si no llegan todos (`hombro.sujetos`: total, ángulos de la tabla y n en cada uno): entre
// dos ángulos, el menor de los dos. null donde llegan todos o si el movimiento no lo lleva.
export function sujetosEn(mov, valor) {
  const S = mov.hombro?.sujetos; if (!S) return null;
  const i = S.angulos.findLastIndex(a => a <= valor + 1e-9), j = S.angulos.findIndex(a => a >= valor - 1e-9), n = Math.min(S.n[Math.max(i, 0)], S.n[j < 0 ? S.n.length - 1 : j]);
  return n < S.total ? { n, total: S.total } : null;
}
export function problemasHombro(mov, { puntos = {}, registro = {} } = {}) {
  const p = [], H = mov.hombro;
  for (const k of ['id', 'nombre', 'plano', 'articulacion', 'mueve', 'rango', 'referencia', 'fuente']) if (mov[k] === undefined || mov[k] === '') p.push(`sin ${k}`);
  if (p.length) return p;
  if (!PLANOS[mov.plano]) p.push(`plano desconocido: ${mov.plano}`);
  for (const k of PUNTOS_HOMBRO) if (!puntos[k]) p.push(`falta el punto del esqueleto ${k}`);
  const Q = H.rotacion;
  if (!Q && (typeof H.planoElevacion !== 'number' || H.planoElevacion < 0 || H.planoElevacion > 90)) p.push('plano de elevación fuera de 0–90°');
  if (Q) {
    if (!['reposo', 'separado'].includes(Q.brazo) || !Q.fuente) p.push('rotación sin brazo (reposo o separado) o sin fuente');
    if (Q.brazo === 'separado' && (!Q.angulos?.length || ['elevacion', 'plano'].some(k => Q[k]?.length !== Q.angulos.length) || Q.angulos.some((a, i) => i && a <= Q.angulos[i - 1]) || Q.plano.some(x => x < 0 || x > 90)))
      p.push('rotación con el brazo separado sin tablas de elevación y plano (ordenadas, tantas como ángulos, plano 0–90°)');
    for (const k of Object.keys(SIGNOS_HOMBRO.escapula)) if (H.ritmo?.escapula?.[k] && typeof H.ritmo.reposo?.escapula?.[k] !== 'number') p.push(`rotación sin la postura de reposo de la fuente: escapula.${k}`);
  }
  const R = H.ritmo;
  if (!R?.angulos?.length || R.angulos.some((a, i) => i && a <= R.angulos[i - 1])) p.push('ritmo sin ángulos ordenados');
  for (const [hueso, cosas] of Object.entries(SIGNOS_HOMBRO)) for (const k of Object.keys(R?.[hueso] || {})) { if (!cosas[k]) p.push(`ángulo desconocido: ${hueso}.${k}`); else if (R[hueso][k].length !== R.angulos.length || R[hueso][k].some(x => typeof x !== 'number')) p.push(`${hueso}.${k}: tantas cifras como ángulos`); }
  if (!Array.isArray(mov.rango) || !(mov.rango[0] < mov.rango[1]) || (Q ? mov.referencia < mov.rango[0] || mov.referencia > mov.rango[1] : mov.referencia !== mov.rango[0])) p.push('rango mal formado o referencia que no es su inicio (en una rotación, dentro del rango)');
  if (R?.angulos && (mov.rango[1] > R.angulos.at(-1) + 1e-9 || (Q && mov.rango[0] < R.angulos[0] - 1e-9))) p.push('el rango pasa de lo que mide la fuente');
  if (Q?.brazo === 'separado' && (mov.rango[0] < Q.angulos[0] - 1e-9 || mov.rango[1] > Q.angulos.at(-1) + 1e-9)) p.push('el rango pasa de las tablas del húmero');
  if (!Q && !p.length && PUNTOS_HOMBRO.every(k => puntos[k])) { const e0 = reposoHombro(puntos).elevacion; if (Math.abs(e0 - mov.referencia) > 0.5) p.push(`referencia ${mov.referencia}° y reposo del modelo ${e0.toFixed(1)}°`); }
  if (H.deslizamiento) { const t = H.deslizamiento.tabla || [], n = 1 + COLUMNAS_DESLIZAMIENTO.length;
    if (t.length < 2 || t.some(f => f.length !== n || f.some(x => typeof x !== 'number')) || t.some((f, i) => i && f[0] <= t[i - 1][0]) || t[0][0] !== mov.rango[0] || t.at(-1)[0] !== mov.rango[1] || (Q?.brazo !== 'separado' && (t.find(f => f[0] === mov.referencia) || [0, 1]).slice(1).some(x => x !== 0)) || t.some(f => f[1] < 0 || f[2] < 0 || f[3] < 0 || f[n - 1] < 0) || !H.deslizamiento.nota)
      p.push(`deslizamiento mal formado: tabla [elevación, ${COLUMNAS_DESLIZAMIENTO.join(', ')}] ordenada de un extremo al otro del rango, 0 en la referencia, clavícula y separación ≥ 0, y su nota`); }
  if (H.planoDesde !== undefined && !(H.planoDesde > mov.rango[0] && H.planoDesde <= mov.rango[1])) p.push('planoDesde fuera del rango');
  const RA = H.rotacionAxial;
  if (RA && (!RA.angulos?.length || RA.angulos.length !== RA.externa?.length || RA.angulos.some((a, i) => i && a <= RA.angulos[i - 1]) || !['XZY', 'YXY', undefined].includes(RA.secuencia) || !RA.fuente))
    p.push('rotación axial mal formada: ángulos ordenados, tantas cifras como ángulos, secuencia XZY o YXY y su fuente');
  if (mov.limite && !(mov.limite.corto && mov.limite.texto)) p.push('límite sin su texto corto y su explicación');
  const S = H.sujetos;
  if (S && (!Number.isInteger(S.total) || S.angulos?.length !== S.n?.length || JSON.stringify(S.angulos) !== JSON.stringify(R?.angulos) || S.n.some(x => !Number.isInteger(x) || x < 15 || x > S.total) || !S.n.includes(S.total)))
    p.push('sujetos mal formado: total y, para cada ángulo del ritmo, cuántos llegan (15 como mínimo)');
  if (Q && RA) p.push('una rotación no lleva rotacionAxial (el valor ya es la rotación)');
  for (const f of [mov.fuente, R?.fuente, RA?.fuente, Q?.fuente].filter(Boolean)) if (!registro[f]) p.push(`fuente fuera del registro: ${f}`);
  return p;
}
