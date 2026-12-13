# ============================================================
# kinatomia · TOOLS/MODELO-3D/EXPORTAR_HOMBRO.PY
# Paso 2 del hombro (docs/hombro/inventario.md, decisiones aceptadas el 2026-12-12): exporta el hombro derecho de
# Z-Anatomy a modelos/hombro.glb y modelos/hombro-puntos.json. No lo carga la app. Lo llama exportar.py:
#
#   venv/bin/python tools/modelo-3d/exportar.py <Startup.blend> <carpeta del repo> hombro
#   (necesita node y npx en el PATH, como la rodilla)
#
# Mismo Startup.blend que la rodilla (Z-Anatomy, commit bed2eb0, del 2023-05-02; CC BY-SA 4.0, derivado de
# BodyParts3D, CC BY-SA 2.1 Japón). Qué hace, y es todo lo que se cambia respecto a Z-Anatomy (lo recoge
# modelos/LICENCIA.txt):
#   1. Toma SOLO las piezas de PIEZAS (lista cerrada, por nombre exacto: las 144 mallas del recorte recomendado del
#      inventario, «núcleo + contexto»). Nada no pedido, nada con licencia no comercial, sin vísceras ni nervio
#      frénico (decisión 4).
#   2. Aplica sus modificadores y convierte en malla los nervios y vasos (curvas con grosor).
#   3. Recorta por cuatro planos (decisión 2; coordenadas de Z-Anatomy, metros, Z arriba, la derecha en −X):
#        · arriba, z = Z_MAX (1,53): deja C3–C7 enteras y corta el cuello alto;
#        · abajo, z = Z_MIN (1,13) en el tórax y z = Z_BRAZO (1,22) en las piezas del brazo (BRAZO): el húmero, sus
#          músculos, la fascia braquial y los nervios y vasos que bajan por él (el 58 % proximal del húmero);
#        · medial, x = X_MEDIAL (+0,035): nada del lado izquierdo, salvo lo de la línea media que va entero
#          (ENTEROS: vértebras, discos, manubrio y cuerpo del esternón; las vértebras llegan a ±0,039).
#      Como en la rodilla, el corte va escalonado por tejido (margen()) para que dos tapas no queden en el mismo plano.
#   4. Separa de la cabeza larga del bíceps su tendón (decisión 7): lo que queda por encima de Z_TENDON_BICEPS, donde
#      el vientre se estrecha a menos de 10 mm (medido sobre la malla: 31 mm de ancho a 1,25 m, 12 a 1,31, 9 a 1,319).
#      Corte plano, como el ligamento rotuliano de la rodilla. Ni el manguito ni las bursas se separan.
#   5. Cierra cada pieza con una tapa plana donde quedó abierta (cortes de 3 y 4, extremos de nervios y vasos), salvo
#      LAMINAS (cápsulas y fascias, que son membranas), y reduce triángulos (Decimate) hasta TRI_MAX por pieza
#      (TRI_MAX_GRANDE en huesos y fascias). Se tapa antes de reducir: reducida abierta, el dorsal ancho quedaba con
#      31 aristas de borde que holes_fill no cerraba; cerrada, Decimate la deja cerrada.
#   5b. Vuelve a tapar lo que Decimate haya abierto. Quedan abiertas solo dos piezas que ya lo están en Z-Anatomy
#      (TOLERADAS: aristas con más de dos caras y bordes sueltos en la malla de origen, no del recorte).
#   5c. Mete los músculos bajo la fascia, como el paso 5c de la rodilla (bajo_fascia() de exportar_comun.py): la cara
#      de fuera de cada músculo de BAJO que queda por fuera de una de las FASCIAS o a menos de BAJO_FASCIA por dentro
#      pasa a BAJO_FASCIA por dentro, a lo largo de la normal de la fascia. Lo que cambia respecto a la rodilla:
#      «fuera» es la normal de la fascia tal como la trae Z-Anatomy (mira hacia fuera: medido, ver FASCIAS); también
#      se mete lo que ya asoma por fuera aunque no sea la cara de fuera (el músculo envuelve el borde de la fascia en
#      algunos sitios); nada más allá del borde de la fascia (LATERAL); y nada se mete en un hueso (si el punto de
#      destino cae dentro de uno, el vértice se queda: es donde la fascia se inserta en él). No se toca la fascia.
#   6. Centra el modelo en el centro de la cabeza humeral (esfera ajustada a su malla; ver centro_cabeza()).
#   7. Escribe modelos/hombro-puntos.json: el extremo enganchado de cada rótulo «.j» de PUNTOS, en el sistema de glTF
#      (el de la abertura torácica superior, reflejado del lado izquierdo al derecho: ESPEJO).
#   7b. Arterias y venas huecas en sus cortes (vasos-huecos.mjs), como la rodilla.
#   7c. Lo que Z-Anatomy no trae (paso 2b; decisión 3): la piel, el tejido subcutáneo, el cartílago de la cabeza humeral
#      y de la glenoides y los cordones lateral y medial del plexo, y las cuatro zonas sin rótulo, que añade a
#      hombro-puntos.json (tools/modelo-3d/hombro-dibujadas.mjs).
#   7d. El esqueleto y los pesos (paso 3: el movimiento; tools/modelo-3d/hombro-esqueleto.mjs), que escribe también
#      modelos/hombro-esqueleto.json; la cápsula y los ligamentos glenohumerales como bandas entre sus inserciones (paso 4,
#      hombro-bandas.mjs); las formas por ángulo del movimiento (paso 3b; tools/modelo-3d/hombro-formas.mjs, que
#      escribe su huella en ese JSON). Después, la compresión meshopt (comprimir.mjs), las formas a su propio archivo
#      (paso 3d; separar-formas.mjs: modelos/hombro-formas.glb, que el visor pide al entrar en un movimiento) y el sello del
#      .glb en ese JSON.
#      Tras reexportar: tools/modelo-3d/hombro-contacto.mjs --comprobar y medir-hombro.mjs (docs/hombro/inventario.md, «Paso 3»).
#
# TRAPECIO: en Z-Anatomy, «Descending part of trapezius muscle» es la porción de abajo (z 1,12–1,41, hasta T12) y
# «Ascending part», la de arriba (z 1,42–1,58, del cuello a la clavícula): los nombres están cruzados. Aquí cada id
# va con la malla que le corresponde por su sitio (trapecio_descendente = fibras de arriba, que descienden hacia la
# clavícula).
# ============================================================

import bpy, bmesh, sys, os, json, math, subprocess, tempfile
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
from exportar_comun import malla_mundo, tapar, bordes, pesos_8bits, bajo_fascia

Z_MIN, Z_MAX, Z_BRAZO, X_MEDIAL = 1.13, 1.53, 1.22, 0.035
Z_TENDON_BICEPS = 1.32
TRI_MAX = 6000
TRI_MAX_GRANDE = 9000

# (id, nombre exacto de la malla en Z-Anatomy). El orden es el de data/modelo3d.js.
PIEZAS = [
  ('escapula', 'Scapula.r'),
  ('clavicula', 'Clavicle.r'),
  ('humero', 'Humerus.r'),
  ('manubrio', 'Manubrium of sternum'),
  ('esternon_cuerpo', 'Body of sternum'),
  ('costilla_1', 'First rib.r'),
  ('costilla_2', 'Second rib.r'),
  ('costilla_3', 'Third rib.r'),
  ('costilla_4', 'Fourth rib.r'),
  ('costilla_5', 'Fifth rib.r'),
  ('costilla_6', 'Sixth rib.r'),
  ('costilla_7', 'Seventh rib.r'),
  ('costilla_8', 'Eighth rib.r'),
  ('cartilago_costal_1', 'Costal cartilage of first rib.r'),
  ('cartilago_costal_2', 'Costal cartilage of second rib.r'),
  ('cartilago_costal_3', 'Costal cartilage of third rib.r'),
  ('cartilago_costal_4', 'Costal cartilage of fourth rib.r'),
  ('cartilago_costal_5', 'Costal cartilage of fifth rib.r'),
  ('cartilago_costal_6', 'Costal cartilage of sixth rib.r'),
  ('cartilago_costal_7', 'Costal cartilage of seventh rib.r'),
  ('vertebra_c3', 'Vertebra C3'),
  ('vertebra_c4', 'Vertebra C4'),
  ('vertebra_c5', 'Vertebra C5'),
  ('vertebra_c6', 'Vertebra C6'),
  ('vertebra_c7', 'Vertebra C7'),
  ('vertebra_t1', 'Vertebra T1'),
  ('vertebra_t2', 'Vertebra T2'),
  ('vertebra_t3', 'Vertebra T3'),
  ('vertebra_t4', 'Vertebra T4'),
  ('vertebra_t5', 'Vertebra T5'),
  ('vertebra_t6', 'Vertebra T6'),
  ('vertebra_t7', 'Vertebra T7'),
  ('vertebra_t8', 'Vertebra T8'),
  ('disco_c3_c4', 'Intervertebral disc C3-C4'),
  ('disco_c4_c5', 'Intervertebral disc C4-C5'),
  ('disco_c5_c6', 'Intervertebral disc C5-C6'),
  ('disco_c6_c7', 'Intervertebral disc C6-C7'),
  ('disco_c7_t1', 'Intervertebral disc C7-T1'),
  ('disco_t1_t2', 'Intervertebral disc T1-T2'),
  ('disco_t2_t3', 'Intervertebral disc T2-T3'),
  ('disco_t3_t4', 'Intervertebral disc T3-T4'),
  ('disco_t4_t5', 'Intervertebral disc T4-T5'),
  ('disco_t5_t6', 'Intervertebral disc T5-T6'),
  ('disco_t6_t7', 'Intervertebral disc T6-T7'),
  ('disco_t7_t8', 'Intervertebral disc T7-T8'),
  ('capsula_glenohumeral', 'Articular capsule of glenohumeral joint.r'),
  ('glenohumeral_superior', 'Superior glenohumeral ligament.r'),
  ('glenohumeral_medio', 'Middle glenohumeral ligament.r'),
  ('glenohumeral_inferior', 'Inferior glenohumeral ligament.r'),
  ('coracohumeral', 'Coracohumeral ligament.r'),
  ('lig_humeral_transverso', 'Transverse humeral ligament.r'),
  ('rodete_glenoideo', 'Glenoid labrum.r'),
  ('vaina_intertubercular', 'Intertubercular tendon sheath.r'),
  ('coracoacromial', 'Coraco-acromial ligament.r'),
  ('capsula_ac', 'Articular capsule of acromioclavicular joint.r'),
  ('lig_acromioclavicular', 'Acromioclavicular ligament.r'),
  ('disco_ac', 'Articular disc of acromioclavicular joint.r'),
  ('conoide', 'Conoid ligament.r'),
  ('trapezoide', 'Trapezoid ligament.r'),
  ('escapular_transverso_sup', 'Superior transverse scapular ligament.r'),
  ('capsula_ec', 'Articular capsule of sternoclavicular joint.r'),
  ('esternoclavicular_ant', 'Anterior sternoclavicular ligament.r'),
  ('esternoclavicular_post', 'Posterior sternoclavicular ligament.r'),
  ('interclavicular', 'Interclavicular ligament.r'),
  ('costoclavicular', 'Costoclavicular ligament.r'),
  ('disco_ec', 'Articular disc of sternoclavicular joint.r'),
  ('bursa_acromial_subcutanea', 'Subcutaneous acromial bursa.r'),
  ('bursa_subacromial', 'Subacromial bursa.r'),
  ('bursa_subdeltoidea', 'Subdeltoid bursa.r'),
  ('bursa_coracobraquial', 'Coracobrachial bursa.r'),
  ('fascia_deltoidea', 'Deltoid fascia.r'),
  ('fascia_pectoral', 'Pectoral fascia.r'),
  ('fascia_braquial', 'Brachial fascia.r'),
  ('fascia_cervical_superficial', 'Superficial investing cervical fascia.r'),
  ('fascia_clavipectoral', 'Clavipectoral fascia.r'),
  ('deltoides_clavicular', 'Clavicular part of deltoid muscle.r'),
  ('deltoides_acromial', 'Acromial part of deltoid muscle.r'),
  ('deltoides_espinal', 'Scapular spinal part of deltoid muscle.r'),
  ('trapecio_descendente', 'Ascending part of trapezius muscle.r'),     # nombres cruzados en Z-Anatomy: ver TRAPECIO
  ('trapecio_transverso', 'Transverse part of trapezius muscle.r'),
  ('trapecio_ascendente', 'Descending part of trapezius muscle.r'),     # ídem
  ('pectoral_mayor_clavicular', 'Clavicular head of pectoralis major muscle.r'),
  ('pectoral_mayor_esternocostal', 'Sternocostal head of pectoralis major muscle.r'),
  ('pectoral_mayor_abdominal', '(Abdominal part of pectoralis major muscle).r'),
  ('dorsal_ancho', 'Latissimus dorsi muscle.r'),
  ('esternocleidomastoideo', 'Sternocleidomastoid muscle.r'),
  ('triceps_largo', 'Long head of triceps brachii.r'),
  ('triceps_lateral', 'Lateral head of triceps brachii.r'),
  ('triceps_medial', 'Medial head of triceps brachii.r'),
  ('biceps_largo', 'Long head of biceps brachii.r'),
  ('biceps_corto', 'Short head of biceps brachii.r'),
  ('braquial', 'Brachialis muscle.r'),
  ('supraespinoso', 'Supraspinatus muscle.r'),
  ('infraespinoso', 'Infraspinatus muscle.r'),
  ('redondo_menor', 'Teres minor muscle.r'),
  ('subescapular', 'Subscapularis muscle.r'),
  ('redondo_mayor', 'Teres major muscle.r'),
  ('coracobraquial', 'Coracobrachialis muscle.r'),
  ('pectoral_menor', 'Pectoralis minor muscle.r'),
  ('subclavio', 'Subclavius muscle.r'),
  ('serrato_anterior', 'Serratus anterior muscle.r'),
  ('romboides_mayor', 'Rhomboid major muscle.r'),
  ('romboides_menor', 'Rhomboid minor muscle.r'),
  ('elevador_escapula', 'Levator scapulae.r'),
  ('escaleno_anterior', 'Scalenus anterior muscle.r'),
  ('escaleno_medio', 'Scalenus medius muscle.r'),
  ('escaleno_posterior', 'Scalenus posterior muscle.r'),
  ('plexo_raices', 'Roots of brachial plexus.r'),
  ('plexo_tronco_sup', 'Superior trunk of brachial plexus.r'),
  ('plexo_tronco_medio', 'Middle trunk of brachial plexus.r'),
  ('plexo_tronco_inf', 'Inferior trunk of brachial plexus.r'),
  ('plexo_cordon_post', 'Posterior cord of brachial plexus.r'),
  ('nervio_axilar', 'Axillary nerve.r'),
  ('nervio_radial', 'Radial nerve.r'),
  ('nervio_musculocutaneo', 'Musculocutaneous nerve.r'),
  ('nervio_mediano', 'Median nerve.r'),
  ('nervio_cubital', 'Ulnar nerve.r'),
  ('nervio_supraescapular', 'Suprascapular nerve.r'),
  ('nervio_toracico_largo', 'Long thoracic nerve.r'),
  ('nervio_escapular_dorsal', 'Dorsal scapular nerve.r'),
  ('nervio_accesorio', 'Accessory nerve (XI).r'),
  ('nervio_toracodorsal', 'Thoracodorsal nerve.r'),
  ('nervio_subescapular_sup', 'Superior subscapular nerve.r'),
  ('nervio_subescapular_inf', 'Inferior subscapular nerve.r'),
  ('nervio_pectoral_lateral', 'Lateral pectoral nerve.r'),
  ('nervio_pectoral_medial', 'Medial pectoral nerve.r'),
  ('arteria_subclavia', 'Right subclavian artery'),
  ('arteria_axilar', 'Axillary artery.r'),
  ('arteria_braquial', 'Brachial artery.r'),
  ('arteria_supraescapular', 'Suprascapular artery.r'),
  ('arteria_subescapular', 'Subscapular artery.r'),
  ('arteria_circunfleja_escapular', 'Circumflex scapular artery.r'),
  ('arteria_circunfleja_humeral_ant', 'Anterior circumflex humeral artery.r'),
  ('arteria_circunfleja_humeral_post', 'Posterior circumflex humeral artery.r'),
  ('arteria_toracica_lateral', 'Lateral thoracic artery.r'),
  ('arteria_cervical_transversa', 'Transverse cervical artery.r'),
  ('vena_subclavia', 'Right subclavian vein'),
  ('vena_axilar', 'Axillary vein.r'),
  ('venas_braquiales', 'Brachial veins.r'),
  ('vena_subescapular', 'Subscapular vein.r'),
  ('vena_braquiocefalica', 'Right brachiocephalic vein'),
  ('vena_cefalica', 'Cephalic vein.r'),
  ('vena_basilica', 'Basilic vein.r'),
  ('vena_yugular_externa', 'External jugular vein.r'),
]
# Derivada: no es malla de Z-Anatomy, sale del corte del paso 4.
TENDON = ('tendon_biceps_largo', 'biceps_largo')

BRAZO = {'humero', 'fascia_braquial', 'triceps_largo', 'triceps_lateral', 'triceps_medial', 'biceps_largo',
         'biceps_corto', 'braquial', 'coracobraquial', 'nervio_radial', 'nervio_musculocutaneo', 'nervio_mediano',
         'nervio_cubital', 'arteria_braquial', 'venas_braquiales', 'vena_cefalica', 'vena_basilica'}
ENTEROS = {'manubrio', 'esternon_cuerpo', *(f'vertebra_{v}' for v in ('c3', 'c4', 'c5', 'c6', 'c7', 't1', 't2', 't3',
           't4', 't5', 't6', 't7', 't8')), *(f'disco_{d}' for d in ('c3_c4', 'c4_c5', 'c5_c6', 'c6_c7', 'c7_t1', 't1_t2',
           't2_t3', 't3_t4', 't4_t5', 't5_t6', 't6_t7', 't7_t8'))}
HUESOS = {'escapula', 'clavicula', 'humero', 'manubrio', 'esternon_cuerpo', *(f'costilla_{i}' for i in range(1, 9)),
          *(i for i in ENTEROS if i.startswith('vertebra_'))}
FASCIAS = {'fascia_deltoidea', 'fascia_pectoral', 'fascia_braquial', 'fascia_cervical_superficial', 'fascia_clavipectoral'}
GRANDES = HUESOS | FASCIAS
# Abiertas en la malla de Z-Anatomy (aristas de borde que quedan tras tapar): el húmero, 4 (en la cabeza, lejos del
# corte), y T8, 55 (la malla trae 30 aristas con más de dos caras). Medido el 2026-12-12; un test lo vigila.
TOLERADAS = {'humero': 4, 'vertebra_t8': 55}
# Membranas: se quedan como lámina, sin tapas.
LAMINAS = {'capsula_glenohumeral', 'capsula_ac', 'capsula_ec', 'fascia_deltoidea', 'fascia_pectoral', 'fascia_braquial',
           'fascia_cervical_superficial', 'fascia_clavipectoral'}

# 5c. Bajo la fascia. Las cuatro fascias de la capa 3, las que tapan músculos. Sus normales en Z-Anatomy miran hacia
# fuera: comprobado con un rayo desde cada cara hacia los dos lados; de las caras en que da con un hueso, el más
# cercano queda detrás en el 100 % de la pectoral, el 99 % de la deltoidea, el 98 % de la cervical y el 88 % de la
# braquial. En las demás no es que la cara esté dada la vuelta: el rayo de fuera da antes con otro hueso al otro lado
# de la axila o del cuello (braquial y cervical) o la fascia pasa bajo el borde del acromion, donde se inserta
# (deltoidea). La clavipectoral (capa 6) no entra: envuelve al pectoral menor y al subclavio (sus normales miran a un
# lado y a otro, 531 y 389 caras), no los tapa.
BAJO_FASCIA = 0.0015                # como la rodilla
FASCIAS = ['fascia_deltoidea', 'fascia_pectoral', 'fascia_braquial', 'fascia_cervical_superficial']
# Todos los músculos del modelo y el tendón del bíceps (ninguno va por fuera de la fascia de la capa 3). Los que no
# llegan a menos de 8 mm de ella no cambian.
BAJO = ['deltoides_clavicular', 'deltoides_acromial', 'deltoides_espinal', 'trapecio_descendente', 'trapecio_transverso',
        'trapecio_ascendente', 'pectoral_mayor_clavicular', 'pectoral_mayor_esternocostal', 'pectoral_mayor_abdominal',
        'dorsal_ancho', 'esternocleidomastoideo', 'triceps_largo', 'triceps_lateral', 'triceps_medial', 'biceps_largo',
        'biceps_corto', 'braquial', 'supraespinoso', 'infraespinoso', 'redondo_menor', 'subescapular', 'redondo_mayor',
        'coracobraquial', 'pectoral_menor', 'subclavio', 'serrato_anterior', 'romboides_mayor', 'romboides_menor',
        'elevador_escapula', 'escaleno_anterior', 'escaleno_medio', 'escaleno_posterior', 'tendon_biceps_largo']
RADIO_FASCIA = 0.008                # como la rodilla
LATERAL = 0.0005                    # más allá del borde de la fascia, a más de esto de su normal: no se toca

# Zonas: rótulos «.j» de Z-Anatomy (sin lado; el extremo enganchado está en la estructura derecha), los 21 del
# inventario (sección 2.11).
PUNTOS = [
  ('acromion', 'Acromion'), ('apofisis_coracoides', 'Coracoid process'), ('fosa_glenoidea', 'Glenoid fossa'),
  ('tuberculo_mayor', 'Greater tubercle'), ('tuberculo_menor', 'Lesser tubercle'),
  ('surco_intertubercular', 'Intertubercular sulcus'), ('cuello_anatomico', 'Anatomical neck of humerus'),
  ('cuello_quirurgico', 'Surgical neck of humerus'), ('cabeza_humeral', 'Head of humerus'),
  ('tuberosidad_deltoidea', 'Deltoid tuberosity'), ('espina_escapular', 'Spine of scapula'),
  ('angulo_superior_escapula', 'Superior angle of scapula'), ('angulo_inferior_escapula', 'Inferior angle of scapula'),
  ('borde_medial_escapula', 'Medial border of scapula'), ('tuberculo_supraglenoideo', 'Supraglenoid tubercle'),
  ('tuberculo_infraglenoideo', 'Infraglenoid tubercle'), ('escotadura_espinoglenoidea', 'Spinoglenoid notch'),
  ('extremo_acromial_clavicula', 'Acromial end'), ('faceta_clavicular_acromion', 'Clavicular facet'),
  ('faceta_acromial_clavicula', 'Acromial facet'), ('abertura_toracica_superior', 'Superior thoracic aperture'),
]

# La línea de «Superior thoracic aperture.j» acaba en el lado izquierdo (x = +0,05): se refleja al derecho.
ESPEJO = {'abertura_toracica_superior'}

NEUROVASCULAR_PREFIJOS = ('nervio_', 'plexo_', 'arteria_', 'vena_', 'venas_')
def margen(id_):
    return 0.001 if id_.startswith(NEUROVASCULAR_PREFIJOS) else 0.0005 if id_ in HUESOS else 0.0

def recortar(bm, id_):
    m = margen(id_)
    planos = [((0, 0, Z_MAX + m), (0, 0, 1)), ((0, 0, (Z_BRAZO if id_ in BRAZO else Z_MIN) - m), (0, 0, -1))]
    if id_ not in ENTEROS: planos.append(((X_MEDIAL + m, 0, 0), (1, 0, 0)))
    for co, no in planos:   # quita lo que queda del lado de la normal
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no, clear_outer=True)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')


# Dentro de una malla cerrada (árbol BVH): paridad de cortes con tres rayos, por mayoría (como dentro() de las pruebas).
RAYOS = [Vector(d).normalized() for d in ((0.371, 0.588, 0.719), (-0.642, 0.297, -0.707), (0.153, -0.911, 0.383))]
def dentro(arbol, p):
    votos = 0
    for d in RAYOS:
        q, n = p, 0
        while True:
            h = arbol.ray_cast(q, d, 1.0)
            if h[0] is None: break
            n += 1; q = h[0] + d * 1e-7
        votos += n & 1
    return votos >= 2


def centro_cabeza(me):
    # Centro de la cabeza humeral: esfera por mínimos cuadrados a los vértices del húmero por encima del cuello
    # quirúrgico (z > 1,36), quitando en cada vuelta los que se alejan más de 2 mm de ella (los tubérculos).
    P = np.array([v.co[:] for v in me.vertices]); P = P[P[:, 2] > 1.36]
    for _ in range(6):
        A = np.c_[2 * P, np.ones(len(P))]; b = (P ** 2).sum(1)
        x = np.linalg.lstsq(A, b, rcond=None)[0]; c = x[:3]; r = math.sqrt(x[3] + c @ c)
        d = np.abs(np.linalg.norm(P - c, axis=1) - r); P = P[d < 0.002] if (d < 0.002).sum() > 50 else P
    return Vector(c), r, len(P)


def exportar(BLEND, REPO):
    bpy.ops.wm.open_mainfile(filepath=BLEND)
    dg = bpy.context.evaluated_depsgraph_get()
    nueva = bpy.data.collections.new('Exportar'); bpy.context.scene.collection.children.link(nueva)
    creados, faltan, cortadas = {}, [], []
    for id_, nombre in PIEZAS:
        src = bpy.data.objects.get(nombre)
        if src is None or src.type not in ('MESH', 'CURVE'): faltan.append(nombre); continue
        m = malla_mundo(src, dg)
        bm = bmesh.new(); bm.from_mesh(m)
        bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6)
        zs, xs = [v.co.z for v in bm.verts], [v.co.x for v in bm.verts]
        if max(zs) > Z_MAX or min(zs) < (Z_BRAZO if id_ in BRAZO else Z_MIN) or (id_ not in ENTEROS and max(xs) > X_MEDIAL):
            cortadas.append(id_)
        recortar(bm, id_)
        if not bm.faces: bm.free(); faltan.append(nombre + ' (fuera del recorte)'); continue
        bmesh.ops.triangulate(bm, faces=bm.faces[:])
        bm.to_mesh(m); bm.free()
        o = bpy.data.objects.new(id_, m); nueva.objects.link(o); creados[id_] = o
    if faltan: print('FALTAN:', faltan); sys.exit(1)
    print(f'Recorte: {len(creados)} piezas; {len(cortadas)} cortadas por algún plano: {", ".join(cortadas)}')

    # 4. Tendón de la porción larga del bíceps: lo de la cabeza larga por encima de Z_TENDON_BICEPS.
    def partir(me, quedar):
        bm = bmesh.new(); bm.from_mesh(me)
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, Z_TENDON_BICEPS),
                               plane_no=(0, 0, 1), clear_inner=(quedar == 'arriba'), clear_outer=(quedar == 'abajo'))
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
        bmesh.ops.triangulate(bm, faces=bm.faces[:])
        return bm
    vientre = creados[TENDON[1]]
    mt = bpy.data.meshes.new(TENDON[0]); bmt = partir(vientre.data, 'arriba'); bmt.to_mesh(mt); bmt.free()
    bmv = partir(vientre.data, 'abajo'); bmv.to_mesh(vientre.data); bmv.free()
    ot = bpy.data.objects.new(TENDON[0], mt); nueva.objects.link(ot); creados[TENDON[0]] = ot
    print(f'Tendón del bíceps: {len(mt.polygons)} triángulos por encima de z = {Z_TENDON_BICEPS}; vientre, {len(vientre.data.polygons)}')

    # 5. Tapar y reducir triángulos
    for id_, o in creados.items():
        if id_ in LAMINAS: continue
        bm = bmesh.new(); bm.from_mesh(o.data); tapar(bm); bm.to_mesh(o.data); bm.free()
    for id_, o in creados.items():
        t = len(o.data.polygons); tope = TRI_MAX_GRANDE if id_ in GRANDES else TRI_MAX
        if t > tope:
            mod = o.modifiers.new('dec', 'DECIMATE'); mod.ratio = tope / t
            bpy.context.view_layer.objects.active = o
            with bpy.context.temp_override(object=o, active_object=o):
                bpy.ops.object.modifier_apply(modifier='dec')

    # 5b. Tapar (después de reducir)
    abiertas = []
    for id_, o in creados.items():
        if id_ in LAMINAS: continue
        bm = bmesh.new(); bm.from_mesh(o.data)
        bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6)
        tapar(bm); bm.to_mesh(o.data); bm.free()
        n = bordes(o.data)
        if n > TOLERADAS.get(id_, 0): abiertas.append(f'{id_} ({n})')
    if abiertas: print('SIGUEN ABIERTAS:', abiertas); sys.exit(1)

    # 5c. Bajo la fascia (ver cabecera y FASCIAS)
    bmh = bmesh.new()
    for id_ in sorted(HUESOS): bmh.from_mesh(creados[id_].data)
    arbol_hueso = BVHTree.FromBMesh(bmh); bmh.free()
    movidos, en_hueso = bajo_fascia(creados, FASCIAS, BAJO, lambda loc, nf: nf, BAJO_FASCIA, RADIO_FASCIA,
                                    tambien_fuera=True, lateral=LATERAL, hueso=lambda p: dentro(arbol_hueso, p), pasadas=3)
    por_pieza = {}
    for id_, _ in en_hueso: por_pieza[id_] = por_pieza.get(id_, 0) + 1
    print(f'Bajo la fascia: {movidos} vértices movidos; se quedan {len(en_hueso)} cuyo destino cae en un hueso: {por_pieza}')

    # 6. Centrar en la cabeza humeral
    centro, radio, n_ajuste = centro_cabeza(creados['humero'].data)
    print(f'Centro de la cabeza humeral: ({centro.x:.4f}, {centro.y:.4f}, {centro.z:.4f}), radio {radio * 1000:.1f} mm '
          f'({n_ajuste} vértices en el ajuste)')
    for o in creados.values(): o.data.transform(Matrix.Translation(-centro))
    def a_gltf(v):   # Blender Z arriba → glTF Y arriba
        v = v - centro
        return [round(v.x, 5), round(v.z, 5), round(-v.y, 5)]

    # 7. Puntos (el extremo de la línea del rótulo enganchado a la estructura, como en la rodilla)
    puntos = {}
    for id_, nombre in PUNTOS:
        o = bpy.data.objects.get(nombre + '.j')
        if o is None: print('FALTA PUNTO', nombre); sys.exit(1)
        m = malla_mundo(o, dg); origen = o.matrix_world.translation
        punta = max((v.co.copy() for v in m.vertices), key=lambda c: (c - origen).length)
        # Rótulos sin lado que Z-Anatomy engancha en la mitad izquierda, fuera del recorte (ESPEJO): se reflejan en el
        # plano sagital medio (x = 0), al mismo sitio del lado derecho. Ninguno más puede caer fuera.
        if punta.x > X_MEDIAL:
            assert id_ in ESPEJO, f'{id_}: el rótulo cae en el lado izquierdo (x = {punta.x:.3f})'
            punta.x = -punta.x
        puntos[id_] = a_gltf(punta)

    # Exportar, vasos huecos y comprimir
    for o in bpy.context.scene.objects: o.select_set(False)
    for o in creados.values(): o.select_set(True)
    salida = os.path.join(REPO, 'modelos', 'hombro.glb')
    tmp = tempfile.mkdtemp()
    sin_comprimir = os.path.join(tmp, 'hombro-sin-comprimir.glb')
    bpy.ops.export_scene.gltf(filepath=sin_comprimir, export_format='GLB', use_selection=True,
                              export_apply=True, export_materials='NONE', export_texcoords=False,
                              export_normals=True, export_yup=True, export_draco_mesh_compression_enable=False)
    pesos_8bits(sin_comprimir)   # sin esqueleto aquí (lo pone hombro-esqueleto.mjs, 7d): solo deja el .glb con el mismo formato
    huecos = os.path.join(tmp, 'hombro-vasos-huecos.glb')
    subprocess.run(['node', os.path.join(REPO, 'tools', 'modelo-3d', 'vasos-huecos.mjs'), sin_comprimir, huecos], check=True)
    ruta_puntos = os.path.join(REPO, 'modelos', 'hombro-puntos.json')
    json.dump(puntos, open(ruta_puntos, 'w'), indent=1)
    dibujado = os.path.join(tmp, 'hombro-dibujado.glb')
    subprocess.run(['node', os.path.join(REPO, 'tools', 'modelo-3d', 'hombro-dibujadas.mjs'), huecos, dibujado, '--puntos', ruta_puntos], check=True)
    con_esqueleto = os.path.join(tmp, 'hombro-esqueleto.glb')
    ruta_esqueleto = os.path.join(REPO, 'modelos', 'hombro-esqueleto.json')
    subprocess.run(['node', os.path.join(REPO, 'tools', 'modelo-3d', 'hombro-esqueleto.mjs'), dibujado, con_esqueleto, '--json', ruta_esqueleto], check=True)
    # paso 4: la cápsula glenohumeral y sus ligamentos, bandas entre sus inserciones (hombro-bandas.mjs), antes de las formas
    con_bandas = os.path.join(tmp, 'hombro-bandas.glb')
    subprocess.run(['node', os.path.join(REPO, 'tools', 'modelo-3d', 'hombro-bandas.mjs'), con_esqueleto, con_bandas], check=True)
    con_formas = os.path.join(tmp, 'hombro-formas.glb')
    subprocess.run(['node', os.path.join(REPO, 'tools', 'modelo-3d', 'hombro-formas.mjs'), con_bandas, con_formas, '--json', ruta_esqueleto], check=True)
    comprimido = os.path.join(tmp, 'hombro-comprimido.glb')
    subprocess.run(['node', os.path.join(REPO, 'tools', 'modelo-3d', 'comprimir.mjs'), con_formas, comprimido], check=True)
    subprocess.run(['node', os.path.join(REPO, 'tools', 'modelo-3d', 'separar-formas.mjs'), comprimido, salida, os.path.join(REPO, 'modelos', 'hombro-formas.glb')], check=True)
    subprocess.run(['node', os.path.join(REPO, 'tools', 'modelo-3d', 'hombro-esqueleto.mjs'), '--sellar', salida, ruta_esqueleto], check=True)
    tot = sum(len(o.data.polygons) for o in creados.values())
    print(f'Sin comprimir: {os.path.getsize(sin_comprimir) / 1e6:.2f} MB')
    print(f'OK {len(creados)} piezas de Z-Anatomy ({tot} triángulos) y las dibujadas, {os.path.getsize(salida) / 1e6:.2f} MB')
