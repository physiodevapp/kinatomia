// ============================================================
// PhysiQ-Assessment · DATA/MODELO3D.JS
// Modelo 3D del modo «Anatomía 3D» de Entrena (docs/entrena-3d.md).
// Datos técnicos, no clínicos: qué pieza del .glb es cada estructura, con
// su nombre en español, su capa y su sistema, las vistas de cámara y los
// puntos de referencia. El dónde de cada hipótesis (dato clínico) irá en
// cada hipótesis de data/<región>.js, cuando el usuario haya revisado el
// modelo (paso 3 del documento).
//
// El .glb lo genera tools/modelo-3d/exportar.py desde Z-Anatomy
// (CC BY-SA 4.0, derivado de BodyParts3D, CC BY-SA 2.1 Japón); su licencia
// y lo que se cambió, en modelos/LICENCIA.txt. Cada `id` es el nombre de una
// malla del .glb (test unitario).
//
// Pieza: { id, nombre, tipo, capa, sistema, nota?, de?, fuentes? }
//   tipo     — de qué color se pinta (TIPOS_PIEZA).
//   capa     — 1 (la piel) a 9 (huesos): «Quitar capa» quita la de
//              fuera de las que quedan. Orden revisado en la revisión
//              anatómica (docs/entrena-3d.md, 2026-11). La piel (capa 1) y
//              el tejido subcutáneo (capa 2), dibujados por PhysiQ
//              (2026-12), están apagados al entrar: el visor empieza en
//              `capaEntrada` (la 3) y Capas llega a la 2 y la 1.
//   nota     — una línea más en la ficha (hoy, los grosores de la grasa).
//   sistema  — uno de SISTEMAS_3D: interruptores que se combinan con la capa.
//   (Sin enlaces a contenido de PhysiQ: la clave de Kenhub de cada pieza y
//   los alias de «Relacionado» están en data/anatomia3d.js, lado Entrena;
//   docs/entrena-3d.md, «Visor preparado para kinatomia».)
// ============================================================

// `fijo`: no se apaga en Tejidos; la piel y la grasa se ven o no solo con su capa (la 1 y la 2), y la entrada es la 3.
export const SISTEMAS_3D = [
  { id: 'hueso', nombre: 'Huesos' },
  { id: 'articular', nombre: 'Ligamentos y cápsula' },
  { id: 'musculo', nombre: 'Músculos y tendones' },
  { id: 'neurovascular', nombre: 'Nervios y vasos' },
  { id: 'piel', nombre: 'Piel y tejido subcutáneo', fijo: true },
];

export const CAPAS_3D = [
  { n: 1, nombre: 'Piel (esquemática)' },
  { n: 2, nombre: 'Tejido subcutáneo (esquemático)' },
  { n: 3, nombre: 'Fascia, cintilla iliotibial, retináculos, bursas subcutáneas y venas y nervio superficiales' },
  { n: 4, nombre: 'Músculos' },
  { n: 5, nombre: 'Ligamento rotuliano, bursas bajo los tendones y grasa del hueco poplíteo' },
  { n: 6, nombre: 'Nervios y vasos' },
  { n: 7, nombre: 'Cápsula, colaterales, ligamentos posteriores y bursas profundas' },
  { n: 8, nombre: 'Interior de la articulación: cruzados, meniscos y grasa de Hoffa' },
  { n: 9, nombre: 'Huesos y cartílago articular' },
];

// Opacidad de los tejidos translúcidos en el visor (los demás, opacos): se ve a través de ellos y
// un toque los atraviesa hasta la primera pieza opaca (entrena-3d.js y el test de alcance).
export const OPACIDAD_3D = { capsula: 0.55, fascia: 0.5, bursa: 0.85 };
export const TIPOS_PIEZA = ['piel', 'hueso', 'cartilago', 'ligamento', 'menisco', 'capsula', 'sinovial', 'grasa', 'bursa', 'fascia', 'musculo', 'tendon', 'nervio', 'arteria', 'vena'];

// corto: nombre breve de los ligamentos que el movimiento enseña como tubos (los chips de su leyenda).
const CORTO = { lca: 'LCA', lcp: 'LCP', lcm_superficial: 'LCM', lle: 'LLE' };
const P = (id, nombre, tipo, capa, sistema) => ({ id, nombre, tipo, capa, sistema, ...(CORTO[id] ? { corto: CORTO[id] } : {}) });

const PIEZAS_RODILLA = [
  // Piel: no está en Z-Anatomy; la dibuja PhysiQ sobre la capa de fuera (tools/modelo-3d/exportar.py, 5e;
  // decisión del usuario, 2026-12-03), esquemática. Su nombre lo dice.
  P('piel', 'Piel (esquemática, dibujada por PhysiQ)', 'piel', 1, 'piel'),
  // Tejido subcutáneo (grasa y fascia superficial): tampoco está en Z-Anatomy; lo dibuja PhysiQ entre la piel y la
  // fascia (exportar.py, 5e; decisión del usuario, 2026-12-05), con los grosores de su nota (docs/entrena-3d.md).
  { ...P('grasa_subcutanea', 'Tejido subcutáneo (esquemático, dibujado por PhysiQ)', 'grasa', 2, 'piel'),
    nota: 'Grosores: delante 4,6 mm y medial 21,4 mm (Kızılgöz 2023); lateral 17,2 mm, escalado con Rust 2026; detrás, en el hueco poplíteo, 13 mm sin cifra propia.' },
  // Huesos
  P('femur', 'Fémur', 'hueso', 9, 'hueso'),
  P('tibia', 'Tibia', 'hueso', 9, 'hueso'),
  P('perone', 'Peroné', 'hueso', 9, 'hueso'),
  P('rotula', 'Rótula', 'hueso', 9, 'hueso'),
  // Cartílago articular: tampoco está en Z-Anatomy (solo las etiquetas de las superficies articulares); lo dibuja
  // PhysiQ (tools/modelo-3d/cartilago.mjs; decisión del usuario, 2026-12-06; pendiente de su revisión). En
  // Z-Anatomy los meniscos tocan el hueso, así que su superficie ya es la articular: cada pieza es la capa de fuera
  // de su hueso (`de`), con el grosor de Chen 2022 hacia dentro. Con los huesos en Capas y en Tejidos.
  { ...P('cartilago_femur', 'Cartílago articular del fémur (esquemático, dibujado por PhysiQ)', 'cartilago', 9, 'hueso'), de: 'femur',
    nota: 'Cóndilos y tróclea. Grosor: tróclea 1,6–2,0 mm; cóndilo medial 1,4–1,6; cóndilo lateral 1,5–1,6 (medianas de rodillas sanas en resonancia; Chen 2022, cartílago).' },
  { ...P('cartilago_tibia', 'Cartílago articular de la tibia (esquemático, dibujado por PhysiQ)', 'cartilago', 9, 'hueso'), de: 'tibia',
    nota: 'Las dos mesetas, hasta la periferia de cada menisco. Grosor: meseta medial 1,4–1,8 mm; lateral 1,7–2,5 (Chen 2022, cartílago).' },
  { ...P('cartilago_rotula', 'Cartílago articular de la rótula (esquemático, dibujado por PhysiQ)', 'cartilago', 9, 'hueso'), de: 'rotula',
    nota: 'Cara posterior, sin el cuarto inferior (el vértice, no articular). Grosor: 1,7–3,1 mm, el mayor de la rodilla, en el centro de la carilla medial (Chen 2022, cartílago). Ese cuarto es aproximado: en radiografías laterales, la superficie articular de la rótula más frecuente mide unos 3,3 de sus 4,5 cm (Grelsamer 1994); el resto, ≈27 %, es una cuenta nuestra.', fuentes: ['Grelsamer 1994'] },
  // Interior de la articulación
  P('lca', 'Ligamento cruzado anterior', 'ligamento', 8, 'articular'),
  P('lcp', 'Ligamento cruzado posterior', 'ligamento', 8, 'articular'),
  P('menisco_medial', 'Menisco medial', 'menisco', 8, 'articular'),
  P('menisco_lateral', 'Menisco lateral', 'menisco', 8, 'articular'),
  P('lig_transverso', 'Ligamento transverso de la rodilla', 'ligamento', 8, 'articular'),
  P('meniscotibial_ant_med', 'Ligamento meniscotibial anterior (menisco medial)', 'ligamento', 8, 'articular'),
  P('meniscotibial_ant_lat', 'Ligamento meniscotibial anterior (menisco lateral)', 'ligamento', 8, 'articular'),
  P('meniscotibial_post_med', 'Ligamento meniscotibial posterior (menisco medial)', 'ligamento', 8, 'articular'),
  P('meniscotibial_post_lat', 'Ligamento meniscotibial posterior (menisco lateral)', 'ligamento', 8, 'articular'),
  P('meniscopatelar', 'Ligamento meniscorrotuliano', 'ligamento', 8, 'articular'),
  P('grasa_hoffa', 'Grasa de Hoffa (cuerpo adiposo infrarrotuliano)', 'grasa', 8, 'articular'),
  // Dibujada por PhysiQ sin cifra propia (usuario, 2026-12-05): rellena el hueco bajo la fascia poplítea, alrededor
  // del paquete vasculonervioso (exportador, paso 5f). Capa 5: con los músculos quitados se ve, y en la 6 deja ver los vasos.
  { ...P('grasa_poplitea', 'Grasa del hueco poplíteo (esquemática, dibujada por PhysiQ)', 'grasa', 5, 'musculo'), nota: 'Sin cifra publicada de su grosor: rellena el hueco que el modelo deja bajo la fascia poplítea, alrededor de los vasos y el nervio (Peri 1991, leído solo el resumen).' },
  // Cápsula, colaterales, ligamentos posteriores y bursas profundas
  P('capsula', 'Cápsula articular de la rodilla', 'capsula', 7, 'articular'),
  P('lcm_superficial', 'Ligamento colateral medial (porción superficial)', 'ligamento', 7, 'articular'),
  P('lcm_profundo', 'Ligamento colateral medial (porción profunda)', 'ligamento', 7, 'articular'),
  P('lle', 'Ligamento colateral lateral', 'ligamento', 7, 'articular'),
  P('popliteo_oblicuo', 'Ligamento poplíteo oblicuo', 'ligamento', 7, 'articular'),
  P('popliteo_arqueado', 'Ligamento poplíteo arqueado', 'ligamento', 7, 'articular'),
  P('popliteofibular', 'Ligamento popliteoperoneo', 'ligamento', 7, 'articular'),
  P('capsula_tibioperonea', 'Cápsula de la articulación tibioperonea proximal', 'capsula', 7, 'articular'),
  P('lig_cabeza_perone_ant', 'Ligamento anterior de la cabeza del peroné', 'ligamento', 7, 'articular'),
  P('lig_cabeza_perone_post', 'Ligamento posterior de la cabeza del peroné', 'ligamento', 7, 'articular'),
  P('bursa_suprarrotuliana', 'Bursa suprarrotuliana', 'bursa', 7, 'articular'),
  // La única pieza que no viene de Z-Anatomy: dibujada por PhysiQ, esquemática (tools/modelo-3d/exportar.py, 5d;
  // decisión del usuario, 2026-11). Su nombre lo dice, para no confundirla con anatomía de la fuente.
  P('plica_medial', 'Plica medial (esquemática, tipo B de Sakakibara, dibujada por PhysiQ)', 'sinovial', 7, 'articular'),
  P('bursa_infrarrotuliana_profunda', 'Bursa infrarrotuliana profunda', 'bursa', 7, 'articular'),
  P('bursa_semimembranoso', 'Bursa del semimembranoso', 'bursa', 7, 'articular'),
  P('bursa_gemelo_medial', 'Bursa subtendinosa medial del gastrocnemio', 'bursa', 7, 'articular'),
  P('bursa_gemelo_lateral', 'Bursa subtendinosa lateral del gastrocnemio', 'bursa', 7, 'articular'),
  P('bursa_biceps', 'Bursa subtendinosa inferior del bíceps femoral', 'bursa', 7, 'articular'),
  // Nervios y vasos
  P('nervio_ciatico', 'Nervio ciático', 'nervio', 6, 'neurovascular'),
  P('nervio_tibial', 'Nervio tibial', 'nervio', 6, 'neurovascular'),
  P('nervio_peroneo_comun', 'Nervio peroneo común', 'nervio', 6, 'neurovascular'),
  P('nervio_safeno', 'Nervio safeno', 'nervio', 6, 'neurovascular'),
  P('nervio_peroneo_superficial', 'Nervio peroneo superficial', 'nervio', 6, 'neurovascular'),
  P('nervio_peroneo_profundo', 'Nervio peroneo profundo', 'nervio', 6, 'neurovascular'),
  P('arteria_femoral', 'Arteria femoral', 'arteria', 6, 'neurovascular'),
  P('arteria_poplitea', 'Arteria poplítea', 'arteria', 6, 'neurovascular'),
  P('vena_femoral', 'Vena femoral', 'vena', 6, 'neurovascular'),
  P('vena_poplitea', 'Vena poplítea', 'vena', 6, 'neurovascular'),
  P('arteria_tibial_anterior', 'Arteria tibial anterior', 'arteria', 6, 'neurovascular'),
  P('arteria_tibial_posterior', 'Arteria tibial posterior', 'arteria', 6, 'neurovascular'),
  P('arteria_peronea', 'Arteria peronea', 'arteria', 6, 'neurovascular'),
  P('geniculada_sup_med', 'Arteria geniculada superior medial', 'arteria', 6, 'neurovascular'),
  P('geniculada_sup_lat', 'Arteria geniculada superior lateral', 'arteria', 6, 'neurovascular'),
  P('geniculada_inf_med', 'Arteria geniculada inferior medial', 'arteria', 6, 'neurovascular'),
  P('geniculada_inf_lat', 'Arteria geniculada inferior lateral', 'arteria', 6, 'neurovascular'),
  P('geniculada_media', 'Arteria geniculada media', 'arteria', 6, 'neurovascular'),
  // Ligamento rotuliano y bursas bajo los tendones
  P('ligamento_rotuliano', 'Ligamento (tendón) rotuliano', 'tendon', 5, 'musculo'),
  P('bursa_anserina', 'Bursa anserina', 'bursa', 5, 'articular'),
  P('bursa_sartorio', 'Bursa subtendinosa del sartorio', 'bursa', 5, 'articular'),
  P('bursa_prerrotuliana_subfascial', 'Bursa prerrotuliana subfascial', 'bursa', 5, 'articular'),
  P('bursa_prerrotuliana_subtendinosa', 'Bursa prerrotuliana subtendinosa', 'bursa', 5, 'articular'),
  // Músculos
  P('recto_femoral', 'Recto femoral', 'musculo', 4, 'musculo'),
  P('vasto_lateral', 'Vasto lateral', 'musculo', 4, 'musculo'),
  P('vasto_medial', 'Vasto medial', 'musculo', 4, 'musculo'),
  P('vasto_intermedio', 'Vasto intermedio', 'musculo', 4, 'musculo'),
  // Tendón del cuádriceps: Z-Anatomy lo dibuja como el final de las cuatro cabezas; lo separa tools/modelo-3d/ajustes.mjs (paso 7a)
  P('tendon_cuadricipital', 'Tendón del cuádriceps', 'tendon', 4, 'musculo'),
  P('sartorio', 'Sartorio', 'musculo', 4, 'musculo'),
  P('gracil', 'Grácil', 'musculo', 4, 'musculo'),
  P('semitendinoso', 'Semitendinoso', 'musculo', 4, 'musculo'),
  P('semimembranoso', 'Semimembranoso', 'musculo', 4, 'musculo'),
  P('biceps_largo', 'Bíceps femoral (cabeza larga)', 'musculo', 4, 'musculo'),
  P('biceps_corto', 'Bíceps femoral (cabeza corta)', 'musculo', 4, 'musculo'),
  P('gemelo_medial', 'Gastrocnemio (cabeza medial)', 'musculo', 4, 'musculo'),
  P('gemelo_lateral', 'Gastrocnemio (cabeza lateral)', 'musculo', 4, 'musculo'),
  P('plantar', 'Plantar', 'musculo', 4, 'musculo'),
  P('popliteo', 'Poplíteo', 'musculo', 4, 'musculo'),
  P('soleo', 'Sóleo', 'musculo', 4, 'musculo'),
  P('tibial_anterior', 'Tibial anterior', 'musculo', 4, 'musculo'),
  P('peroneo_largo', 'Peroneo largo', 'musculo', 4, 'musculo'),
  P('extensor_largo_dedos', 'Extensor largo de los dedos', 'musculo', 4, 'musculo'),
  P('aductor_mayor', 'Aductor mayor', 'musculo', 4, 'musculo'),
  // Fascia, cintilla, retináculos y bursas subcutáneas
  P('fascia_lata', 'Fascia lata', 'fascia', 3, 'musculo'),
  P('fascia_crural', 'Fascia crural', 'fascia', 3, 'musculo'),
  P('fascia_poplitea', 'Fascia poplítea', 'fascia', 3, 'musculo'),
  P('cintilla_iliotibial', 'Cintilla iliotibial', 'fascia', 3, 'musculo'),
  P('retinaculo_medial', 'Retináculo rotuliano medial', 'fascia', 3, 'articular'),
  P('retinaculo_lateral', 'Retináculo rotuliano lateral', 'fascia', 3, 'articular'),
  P('bursa_prerrotuliana_subcutanea', 'Bursa prerrotuliana subcutánea', 'bursa', 3, 'articular'),
  P('bursa_infrarrotuliana_subcutanea', 'Bursa infrarrotuliana subcutánea', 'bursa', 3, 'articular'),
  P('bursa_tuberosidad', 'Bursa subcutánea de la tuberosidad tibial', 'bursa', 3, 'articular'),
  // Venas y nervio subcutáneos: se quitan con la capa de fuera (revisión anatómica, 2026-11)
  P('vena_safena_mayor', 'Vena safena mayor', 'vena', 3, 'neurovascular'),
  P('vena_safena_menor', 'Vena safena menor', 'vena', 3, 'neurovascular'),
  P('rama_infrarrotuliana', 'Rama infrarrotuliana del nervio safeno', 'nervio', 3, 'neurovascular'),
];

// Puntos de referencia: posición en modelos/rodilla-puntos.json (la escribe
// el script, de las etiquetas de Z-Anatomy). Para lo que no es una pieza
// entera («tuberosidad tibial»). `hueso`: la pieza en cuya superficie está
// (índice por estructura, bloque 0.1: tocar la tibia enseña lo que tiene su
// sitio en la meseta o la tuberosidad).
const ZONAS_RODILLA = [
  { id: 'tuberosidad_tibial', nombre: 'Tuberosidad tibial', hueso: 'tibia' },
  { id: 'polo_inferior_rotula', nombre: 'Polo inferior de la rótula', hueso: 'rotula' },
  { id: 'epicondilo_femoral_lateral', nombre: 'Epicóndilo femoral lateral', hueso: 'femur' },
  { id: 'epicondilo_femoral_medial', nombre: 'Epicóndilo femoral medial', hueso: 'femur' },
  { id: 'condilo_femoral_lateral', nombre: 'Cóndilo femoral lateral', hueso: 'femur' },
  { id: 'condilo_femoral_medial', nombre: 'Cóndilo femoral medial', hueso: 'femur' },
  { id: 'condilo_tibial_lateral', nombre: 'Cóndilo tibial lateral', hueso: 'tibia' },
  { id: 'condilo_tibial_medial', nombre: 'Cóndilo tibial medial', hueso: 'tibia' },
  { id: 'meseta_tibial', nombre: 'Meseta tibial', hueso: 'tibia' },
  { id: 'cabeza_perone', nombre: 'Cabeza del peroné', hueso: 'perone' },
  { id: 'cuello_perone', nombre: 'Cuello del peroné', hueso: 'perone' },
  { id: 'tuberculo_iliotibial', nombre: 'Tubérculo de Gerdy', hueso: 'tibia' },
  { id: 'tuberculo_aductor', nombre: 'Tubérculo del aductor', hueso: 'femur' },
  { id: 'fosa_intercondilea', nombre: 'Fosa intercondílea', hueso: 'femur' },
  { id: 'superficie_rotuliana_femur', nombre: 'Tróclea femoral', hueso: 'femur' },
];

// Vistas: dirección desde la que mira la cámara, en el sistema del .glb
// (Y arriba, Z hacia delante; rodilla derecha, así que medial es +X).
const VISTAS_RODILLA = [
  { id: 'anterior', nombre: 'Anterior', dir: [0, 0, 1] },
  { id: 'medial', nombre: 'Medial', dir: [1, 0, 0] },
  { id: 'lateral', nombre: 'Lateral', dir: [-1, 0, 0] },
  { id: 'posterior', nombre: 'Posterior', dir: [0, 0, -1] },
];

export const MODELOS_3D = {
  rodilla: {
    lado: 'derecha',
    archivo: 'modelos/rodilla.glb',
    capaEntrada: 3, // la piel (capa 1) y la grasa (capa 2) apagadas al entrar
    puntos: 'modelos/rodilla-puntos.json',
    inserciones: 'modelos/rodilla-inserciones.json', // motor de movimiento (lib/movimiento3d.js)
    // Tendones con formas intermedias en la flexión (tools/modelo-3d/envolventes.mjs; docs/entrena-3d.md,
    // «Tendones que se doblan»): su tramo libre, en mm de altura respecto al eje de flexión, entre el final del
    // vientre (con el fémur) y su apoyo en la tibia, elegido por músculo midiendo (docs/entrena-3d.md). Solo los
    // que no dejan asomar nada nuevo a través de la fascia hasta 70°, el tramo con formas (los demás músculos
    // probados: el grácil, el sartorio y los gemelos asomaban por debajo de sus vecinos; la cabeza larga del
    // bíceps no mejoraba a ningún ángulo).
    // 2026-12-06 (H4, docs/entrena-3d.md, «Los isquiotibiales giran con su fascia»): el semimembranoso pasa de
    // 20/−50 a 15/−50 con sus pesos nuevos (sus formas de «flexion» vuelven a usarse, de 30 a 70°).
    // 2026-12-07 (H5, «Los dos bíceps giran con su fascia»): con sus pesos nuevos las formas de «flexion» del
    // bíceps corto quedan vacías (la piel lineal se da menos la vuelta); las «aislado» siguen.
    envolventes: {
      semimembranoso: { desde: 15, hasta: -50 },
      semitendinoso: { desde: 20, hasta: -50 },
      biceps_corto: { desde: 100, hasta: -50 },
      // Solo con el músculo aislado (soloAislado: sin juego «flexion», con todo a la vista siguen con la piel lineal;
      // formas cada 20°, vacías desde el primer ángulo en que empeoran; docs/entrena-3d.md).
      gracil: { desde: 60, hasta: -90, soloAislado: true },
      sartorio: { desde: 60, hasta: -90, soloAislado: true },
      gemelo_medial: { desde: 30, hasta: -160, soloAislado: true },
      gemelo_lateral: { desde: 30, hasta: -160, soloAislado: true },
      biceps_largo: { desde: 100, hasta: -50, soloAislado: true },
      // Vasos poplíteos (completo: formas con todo a la vista en todo el recorrido; el pliegue del visor no los toca).
      arteria_poplitea: { desde: 50, hasta: -50, completo: true },
      vena_poplitea: { desde: 50, hasta: -40, completo: true },
    },
    piezas: PIEZAS_RODILLA,
    zonas: ZONAS_RODILLA,
    vistas: VISTAS_RODILLA,
    credito: 'Modelo: Z-Anatomy (CC BY-SA 4.0), derivado de BodyParts3D © The Database Center for Life Science (CC BY-SA 2.1 Japón); recortado y simplificado por PhysiQ, que dibujó el cartílago articular (esquemático), la plica medial (esquemática, tipo B de Sakakibara), la grasa del hueco poplíteo, el tejido subcutáneo y la piel (esquemáticos). Visor: three.js (MIT).',
  },
};

// Contrato con quien usa el visor (docs/entrena-3d.md, «Visor preparado para kinatomia»): los ids de pieza (nombres de
// malla del .glb) y de zona de un modelo, en su orden. Entrena los cita en los `lugar` de las hipótesis
// (data/<región>.js) y en data/anatomia3d.js; tests/fixtures/ids-modelo3d.json los fija, así que renombrar o quitar uno
// es un cambio visible en una revisión, no un enlace roto en silencio.
export function idsModelo(region) {
  const M = MODELOS_3D[region];
  return M ? { piezas: M.piezas.map(p => p.id), zonas: (M.zonas || []).map(z => z.id) } : null;
}
