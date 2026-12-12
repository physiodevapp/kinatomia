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
