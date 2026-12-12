# ============================================================
# PhysiQ-Assessment · TOOLS/MODELO-3D/EXPORTAR.PY
# Exporta la rodilla derecha de Z-Anatomy a modelos/rodilla.glb para el
# modo 3D de Entrena (docs/entrena-3d.md). No lo carga la app.
#
#   python -m venv venv && venv/bin/pip install bpy==5.2.5
#   venv/bin/python tools/modelo-3d/exportar.py <Startup.blend> <carpeta del repo>
#   (el paso 7c necesita además node y npx en el PATH)
#
# Startup.blend sale de Z-Anatomy.zip, en
# https://github.com/Z-Anatomy/Models-of-human-anatomy (CC BY-SA 4.0,
# derivado de BodyParts3D, CC BY-SA 2.1 Japón). Probado con el commit de
# 2024-01 (Startup.blend del 2023-05-02).
#
# Qué hace, y es todo lo que se cambia respecto a Z-Anatomy (lo recoge
# modelos/LICENCIA.txt):
#   1. Toma SOLO las piezas de PIEZAS (lista cerrada, por nombre exacto):
#      nunca entra nada no pedido ni ninguna pieza con licencia no
#      comercial (oído interno, riñón).
#   2. Aplica sus modificadores y convierte en malla los nervios y vasos
#      (curvas con grosor).
#   3. Recorta todo entre Z_MIN y Z_MAX (tercio distal del muslo, tercio
#      proximal de la pierna).
#   4. Separa del recto femoral la parte por debajo del vértice de la
#      rótula, que en Z-Anatomy es el ligamento rotuliano (no tiene pieza
#      propia).
#   5. Reduce triángulos (Decimate) hasta TRI_MAX por pieza.
#   5b. Cierra cada pieza con una tapa plana donde quedó abierta (los cortes
#      de 3 y 4, los extremos de nervios y vasos), para que sea un volumen
#      cerrado y no se vea hueca, ni ahora ni en un plano de corte futuro
#      (decisión del usuario, 2026-11). Salvo LAMINAS (cápsula y fascias),
#      que son membranas.
#   5c. Mete bajo la fascia los músculos y el ligamento rotuliano: Z-Anatomy
#      los dibuja pegados a ella y en algunos puntos por fuera, y a través
#      de la fascia translúcida se veían manchas rojas (usuario, 2026-11).
#      Cada vértice que queda por fuera o a menos de BAJO_FASCIA por dentro
#      se mueve a BAJO_FASCIA por dentro, a lo largo de la normal de la
#      fascia. No se toca la fascia (hincharla tapaba la safena, que va por
#      fuera) ni las venas y nervios.
#   5d. Dibuja la plica medial, esquemática y de tipo B de Sakakibara (no está en Z-Anatomy), con su
#      recorrido calculado a partir de la bolsa suprarrotuliana, la tróclea
#      y la grasa de Hoffa. Dibujada por PhysiQ, como la piel (5e).
#   5e. Dibuja la piel, esquemática (no está en Z-Anatomy): un tubo que envuelve todo lo exportado, entre
#      PIEL_HOLGURA_MM y PIEL_SUELO_MM por fuera de lo más externo y suavizado, abierto por arriba y por abajo.
#      La otra pieza dibujada por PhysiQ (decisión del usuario, 2026-12-03); en el visor, la capa 1, apagada al
#      entrar.
#   6. Centra la rodilla en el origen (centro de la rótula en X e Y; Z de
#      la superficie articular de la tibia).
#   6b. Calcula las inserciones de los ligamentos de LIG_INSERCIONES (centro de su huella de contacto
#      con cada hueso) para el motor de movimiento: modelos/rodilla-inserciones.json.
#   6c. Esqueleto con piel virtual (bloque 0.4b): huesos seg_femur, seg_tibia y seg_rotula (y tres
#      intermedios, seg_medio_25/50/75, que el visor gira una fracción de la tibia); las
#      piezas de RIGIDAS cuelgan de su hueso y las demás llevan pesos por vértice según su distancia a
#      cada hueso del modelo (en la cara posterolateral, un campo angular alrededor del eje de flexión para
#      que la superficie no se dé la vuelta al flexionar: peso_angular()). Imprime el reparto medio de cada pieza para revisarlo antes de dar por
#      buena la exportación. La geometría en reposo no cambia.
#   6d. Pesos de la piel: los de lo que tiene debajo, suavizados, y ajustados para que en la flexión no asome
#      nada de lo que cubre (ver el paso).
#   7b. Escribe los pesos en 8 bits (UNSIGNED_BYTE normalizado) en vez de float.
#   7a. Ajustes de la geometría sobre el .glb sin comprimir (tools/modelo-3d/ajustes.mjs, necesita node): corta
#      las cuatro cabezas del cuádriceps en la base de la rótula (Z-Anatomy las hace rodearla y bajar hasta la tibia)
#      y saca de los huesos la cara profunda de los músculos que Z-Anatomy dibuja metida en ellos (2026-12-04); separa
#      su tramo final como pieza nueva, el tendón del cuádriceps, y estira el borde de arriba del ligamento rotuliano
#      hasta el polo inferior de la rótula (2026-12-04).
#   7a2. Cartílago articular del fémur, la tibia y la rótula, dibujado por PhysiQ sobre el .glb ya ajustado
#      (tools/modelo-3d/cartilago.mjs; decisión del usuario, 2026-12-06): Z-Anatomy solo trae las etiquetas de las
#      superficies articulares. Tres piezas rígidas, cada una con su hueso.
#   7b2. Formas intermedias (morph targets) de los tendones que se doblan: piloto, el semimembranoso
#      (tools/modelo-3d/envolventes.mjs).
#   7b3. Arterias y venas huecas en sus cortes: la tapa de cada extremo pasa a ser un anillo (la pared) y el
#      centro queda abierto (tools/modelo-3d/vasos-huecos.mjs).
#   7c. Comprime el .glb con meshopt (tools/modelo-3d/comprimir.mjs; necesita node y npx).
#   7. Escribe además modelos/rodilla-puntos.json: la posición de los
#      puntos de referencia de PUNTOS (el extremo que toca la estructura de
#      la línea de cada etiqueta «.j» de Z-Anatomy),
#      en el sistema de glTF (Y arriba), para las «zonas» de
#      data/modelo3d.js.
# ============================================================

import bpy, bmesh, sys, os, json
from mathutils import Vector

BLEND, REPO = sys.argv[-2], sys.argv[-1]
Z_MIN, Z_MAX = 0.29, 0.60          # metros, en el sistema de Z-Anatomy (Z arriba)
TRI_MAX = 6000                     # por pieza, tras recortar
TRI_MAX_GRANDE = 9000              # huesos y fascia, que se ven enteros

# (id, nombre en Z-Anatomy sin «.r»)
PIEZAS = [
  # Huesos
  ('femur', 'Femur'), ('tibia', 'Tibia'), ('perone', 'Fibula'), ('rotula', 'Patella'),
  # Articulación
  ('lca', 'Anterior cruciate ligament'), ('lcp', 'Posterior cruciate ligament'),
  ('menisco_medial', 'Medial meniscus'), ('menisco_lateral', 'Lateral meniscus'),
  ('lig_transverso', 'Transverse ligament of knee'),
  ('meniscotibial_ant_med', 'Anterior meniscotibial ligament (Medial meniscus)'),
  ('meniscotibial_ant_lat', 'Anterior meniscotibial ligament (Lateral meniscus)'),
  ('meniscotibial_post_med', 'Posterior meniscotibial ligament (Medial meniscus)'),
  ('meniscotibial_post_lat', 'Posterior meniscotibial ligament (Lateral meniscus)'),
  ('meniscopatelar', 'Meniscopatellar ligament'),
  ('capsula', 'Articular capsule of knee joint'),
  ('grasa_hoffa', 'Infrapatellar fat pad'),
  ('lcm_superficial', 'Superficial part of tibial collateral ligament'),
  ('lcm_profundo', 'Deep part of tibial collateral ligament'),
  ('lle', 'Fibular collateral ligament'),
  ('popliteo_oblicuo', 'Oblique popliteal ligament'),
  ('popliteo_arqueado', 'Arcuate popliteal ligament'),
  ('popliteofibular', 'Popliteofibular ligament'),
  ('capsula_tibioperonea', 'Articular capsule of superior tibiofibular joint'),
  ('lig_cabeza_perone_ant', 'Anterior ligament of fibular head'),
  ('lig_cabeza_perone_post', 'Posterior ligament of fibular head'),
  # Retináculos y fascia
  ('retinaculo_medial', 'Medial patellar retinaculum'),
  ('retinaculo_lateral', 'Lateral patellar retinaculum'),
  ('cintilla_iliotibial', 'Iliotibial tract'),
  ('fascia_lata', 'Fascia lata'), ('fascia_crural', 'Crural fascia'),
  ('fascia_poplitea', 'Popliteal fascia'),
  # Músculos
  ('recto_femoral', 'Rectus femoris muscle'), ('vasto_lateral', 'Vastus lateralis muscle'),
  ('vasto_medial', 'Vastus medialis muscle'), ('vasto_intermedio', 'Vastus intermedius muscle'),
  ('sartorio', 'Sartorius muscle'), ('gracil', 'Gracilis muscle'),
  ('semitendinoso', 'Semitendinosus muscle'), ('semimembranoso', 'Semimembranosus muscle'),
  ('biceps_largo', 'Long head of biceps femoris'), ('biceps_corto', 'Short head of biceps femoris'),
  ('gemelo_medial', 'Medial head of gastrocnemius'), ('gemelo_lateral', 'Lateral head of gastrocnemius'),
  ('plantar', 'Plantaris muscle'), ('popliteo', 'Popliteus muscle'), ('soleo', 'Soleus muscle'),
  ('tibial_anterior', 'Tibialis anterior muscle'), ('peroneo_largo', 'Fibularis longus muscle'),
  ('extensor_largo_dedos', 'Extensor digitorum longus'), ('aductor_mayor', 'Adductor magnus'),
  # Bursas
  ('bursa_anserina', 'Anserine bursa'),
  ('bursa_prerrotuliana_subcutanea', 'Subcutaneous prepatellar bursa'),
  ('bursa_prerrotuliana_subfascial', 'Subfacial prepatellar bursa'),
  ('bursa_prerrotuliana_subtendinosa', 'Subtendinous prepatellar bursa'),
  ('bursa_infrarrotuliana_subcutanea', 'Subcutaneous infrapatellar bursa'),
  ('bursa_infrarrotuliana_profunda', 'Deep infrapatellar bursa'),
  ('bursa_tuberosidad', 'Subcutaneous bursa of tuberosity of tibia'),
  ('bursa_suprarrotuliana', 'Suprapatellar bursa'),
  ('bursa_semimembranoso', 'Semimembranosus bursa'),
  ('bursa_gemelo_medial', 'Medial subtendinous bursa of gastrocnemius muscle'),
  ('bursa_gemelo_lateral', 'Lateral subtendinous bursa of gastrocnemius muscle'),
  ('bursa_sartorio', 'Subtendinous bursa of sartorius muscle'),
  ('bursa_biceps', 'Inferior subtendinous bursa of biceps femoris muscle'),
  # Nervios
  ('nervio_tibial', 'Tibial nerve'), ('nervio_peroneo_comun', 'Common fibular nerve'),
  ('nervio_safeno', 'Saphenous nerve'), ('rama_infrarrotuliana', 'Infrapatellar branch of saphenous nerve'),
  ('nervio_ciatico', 'Sciatic nerve'),
  ('nervio_peroneo_superficial', 'Superficial fibular nerve'), ('nervio_peroneo_profundo', 'Deep fibular nerve'),
  # Vasos
  ('arteria_poplitea', 'Popliteal artery'), ('vena_poplitea', 'Popliteal vein'),
  ('arteria_femoral', 'Femoral artery'), ('vena_femoral', 'Femoral vein'),
  ('vena_safena_mayor', 'Great saphenous vein'), ('vena_safena_menor', 'Small saphenous vein'),
  ('arteria_tibial_anterior', 'Anterior tibial artery'), ('arteria_tibial_posterior', 'Posterior tibial artery'),
  ('arteria_peronea', 'Fibular artery'),
  ('geniculada_sup_med', 'Superior medial genicular artery'), ('geniculada_sup_lat', 'Superior lateral genicular artery'),
  ('geniculada_inf_med', 'Inferior medial genicular artery'), ('geniculada_inf_lat', 'Inferior lateral genicular artery'),
  ('geniculada_media', 'Middle genicular artery'),
]

GRANDES = {'femur', 'tibia', 'perone', 'fascia_lata', 'fascia_crural', 'cintilla_iliotibial'}
# Membranas: se quedan como lámina (en un corte, una línea), sin tapas. La piel (5e) también.
LAMINAS = {'capsula', 'fascia_lata', 'fascia_crural', 'fascia_poplitea', 'cintilla_iliotibial', 'piel'}

# Puntos de referencia (etiquetas «.j» de Z-Anatomy, sin lado: van en la derecha)
PUNTOS = [
  ('tuberosidad_tibial', 'Tibial tuberosity'),
  ('epicondilo_femoral_lateral', 'Lateral epicondyle of femur'),
  ('epicondilo_femoral_medial', 'Medial epicondyle of femur'),
  ('condilo_femoral_lateral', 'Lateral condyle of femur'),
  ('condilo_femoral_medial', 'Medial condyle of femur'),
  ('condilo_tibial_lateral', 'Lateral condyle of tibia'),
  ('condilo_tibial_medial', 'Medial condyle of tibia'),
  ('meseta_tibial', 'Tibial plateau'),
  ('cabeza_perone', 'Head of fibula'),
  ('cuello_perone', 'Neck of fibula'),
  ('tuberculo_iliotibial', 'Tubercle of iliotibial tract'),
  ('tuberculo_aductor', 'Adductor tubercle'),
  ('fosa_intercondilea', 'Intercondylar fossa'),
  ('superficie_rotuliana_femur', 'Patellar surface of femur'),
]
# Puntos que Z-Anatomy no etiqueta: el centro de una zona de inserción
# (colección «Muscular insertions»: «.or» origen, «.er» inserción, derecha).
PUNTOS_INSERCION = [
  ('polo_inferior_rotula', 'Patellar ligament.or'),
]

bpy.ops.wm.open_mainfile(filepath=BLEND)
dg = bpy.context.evaluated_depsgraph_get()

def malla_mundo(obj):
    ev = obj.evaluated_get(dg)
    m = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=False, depsgraph=dg)
    m.transform(obj.matrix_world)
    return m

def tapar(bm):
    # Rellena cada agujero (lazo de aristas de borde) con una tapa y la triangula. Antes quita las
    # caras degeneradas (sin área), que el exportador de glTF descarta dejando un agujero.
    bmesh.ops.dissolve_degenerate(bm, dist=1e-7, edges=bm.edges[:])
    borde = [e for e in bm.edges if e.is_boundary]
    if borde:
        r = bmesh.ops.holes_fill(bm, edges=borde, sides=0)
        if r['faces']: bmesh.ops.triangulate(bm, faces=r['faces'], quad_method='BEAUTY', ngon_method='BEAUTY')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])

def bordes(me):
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6)
    n = sum(1 for e in bm.edges if e.is_boundary); bm.free(); return n

# Corte escalonado por tejido: si todo se corta a la misma altura, las tapas de un vaso encajado en un
# músculo (o de un hueso con el músculo pegado) quedan en el mismo plano y el visor no sabe cuál va
# delante: salen rayas que cambian al girar (lo vio el usuario, 2026-11). Los vasos y nervios asoman
# 1 mm y los huesos 0,5 mm más allá del corte de los músculos, así sus tapas nunca coinciden.
NEUROVASCULAR = {'nervio_ciatico', 'nervio_tibial', 'nervio_peroneo_comun', 'nervio_safeno', 'rama_infrarrotuliana',
                 'nervio_peroneo_superficial', 'nervio_peroneo_profundo', 'arteria_poplitea', 'vena_poplitea',
                 'arteria_femoral', 'vena_femoral', 'vena_safena_mayor', 'vena_safena_menor', 'arteria_tibial_anterior',
                 'arteria_tibial_posterior', 'arteria_peronea', 'geniculada_sup_med', 'geniculada_sup_lat',
                 'geniculada_inf_med', 'geniculada_inf_lat', 'geniculada_media'}
HUESOS = {'femur', 'tibia', 'perone'}
def margen(id_):
    return 0.001 if id_ in NEUROVASCULAR else 0.0005 if id_ in HUESOS else 0.0

def recortar(bm, m=0.0):
    for z, exterior in ((Z_MIN - m, 'abajo'), (Z_MAX + m, 'arriba')):
        geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
        r = bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(0, 0, z), plane_no=(0, 0, 1),
                                   clear_inner=(exterior == 'abajo'), clear_outer=(exterior == 'arriba'))
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')

nueva = bpy.data.collections.new('Exportar')
bpy.context.scene.collection.children.link(nueva)
creados = {}
faltan = []
for id_, nombre in PIEZAS:
    src = bpy.data.objects.get(nombre + '.r')
    if src is None or src.type not in ('MESH', 'CURVE'):
        faltan.append(nombre); continue
    m = malla_mundo(src)
    bm = bmesh.new(); bm.from_mesh(m)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6)
    recortar(bm, margen(id_))
    if not bm.faces:
        bm.free(); faltan.append(nombre + ' (fuera del recorte)'); continue
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.to_mesh(m); bm.free()
    o = bpy.data.objects.new(id_, m)
    nueva.objects.link(o)
    creados[id_] = o

if faltan:
    print('FALTAN:', faltan); sys.exit(1)

# 4. Ligamento rotuliano = recto femoral por debajo del vértice de la rótula (corte plano)
rot = bpy.data.objects['Patella.r']
z_vertice = min((rot.matrix_world @ Vector(c)).z for c in rot.bound_box)
rf = creados['recto_femoral']
def partir(me, quedar):
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, z_vertice),
                           plane_no=(0, 0, 1), clear_inner=(quedar == 'arriba'), clear_outer=(quedar == 'abajo'))
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    return bm
m2 = bpy.data.meshes.new('ligamento_rotuliano')
bm2 = partir(rf.data, 'abajo'); bm2.to_mesh(m2); bm2.free()
bm = partir(rf.data, 'arriba'); bm.to_mesh(rf.data); bm.free()
o = bpy.data.objects.new('ligamento_rotuliano', m2); nueva.objects.link(o); creados['ligamento_rotuliano'] = o

# 5. Reducir triángulos
for id_, o in creados.items():
    t = len(o.data.polygons)
    tope = TRI_MAX_GRANDE if id_ in GRANDES else TRI_MAX
    if t > tope:
        mod = o.modifiers.new('dec', 'DECIMATE'); mod.ratio = tope / t
        bpy.context.view_layer.objects.active = o
        with bpy.context.temp_override(object=o, active_object=o):
            bpy.ops.object.modifier_apply(modifier='dec')

# 5b. Tapar (después de reducir: Decimate puede abrir algún agujero pequeño)
abiertas = []
for id_, o in creados.items():
    if id_ in LAMINAS: continue
    bm = bmesh.new(); bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6)
    tapar(bm); bm.to_mesh(o.data); bm.free()
    n = bordes(o.data)
    if n: abiertas.append(f'{id_} ({n})')
if abiertas: print('SIGUEN ABIERTAS:', abiertas)

# 5c. Meter bajo la fascia (ver cabecera). Árbol BVH de todas las fascias juntas. «Fuera» es la normal de
# la fascia orientada hacia fuera de la pierna (desde el eje del fémur y la tibia, en horizontal), y solo
# se mueven los vértices del músculo cuya normal también mira hacia fuera (su cara externa): con la
# normal del propio músculo, la cara interna se iba hacia fuera de la fascia (primer intento, 2026-11).
from mathutils.bvhtree import BVHTree
BAJO_FASCIA = 0.0015
FASCIAS = ['fascia_lata', 'fascia_crural', 'fascia_poplitea', 'cintilla_iliotibial', 'retinaculo_medial', 'retinaculo_lateral']
BAJO = ['ligamento_rotuliano', 'recto_femoral', 'vasto_lateral', 'vasto_medial', 'vasto_intermedio', 'sartorio', 'gracil',
        'semitendinoso', 'semimembranoso', 'biceps_largo', 'biceps_corto', 'gemelo_medial', 'gemelo_lateral', 'plantar',
        'popliteo', 'soleo', 'tibial_anterior', 'peroneo_largo', 'extensor_largo_dedos', 'aductor_mayor']
ejes = [v.co for id_ in ('femur', 'tibia') for v in creados[id_].data.vertices]
eje = Vector((sum(c.x for c in ejes) / len(ejes), sum(c.y for c in ejes) / len(ejes), 0))
bmf = bmesh.new()
for id_ in FASCIAS: bmf.from_mesh(creados[id_].data)
bmf.normal_update(); bmf.faces.ensure_lookup_table()
arbol = BVHTree.FromBMesh(bmf)
movidos = 0
for id_ in BAJO:
    me = creados[id_].data
    for v in me.vertices:
        loc, nf, _, d = arbol.find_nearest(v.co, 0.008)
        if loc is None: continue
        radial = Vector((loc.x - eje.x, loc.y - eje.y, 0))
        if radial.length < 1e-6 or abs(nf.dot(radial.normalized())) < 0.3: continue
        fuera = nf if nf.dot(radial) > 0 else -nf
        if v.normal.dot(fuera) < 0.5: continue
        if (v.co - loc).dot(fuera) > -BAJO_FASCIA:
            v.co = loc - fuera * BAJO_FASCIA; movidos += 1
    me.update()
bmf.free()
print(f'Bajo la fascia: {movidos} vértices movidos')

# 5d. Plica medial esquemática, dibujada por PhysiQ (Z-Anatomy no trae plica ni sinovial; decisión del
# usuario, 2026-11, que levanta para esta pieza la regla de no modelar a mano). No se dibuja a ojo: su
# recorrido sale de piezas del modelo. Nace en la pared medial de la bolsa suprarrotuliana (su punto más
# medial en la mitad inferior), baja por el borde anteromedial de la tróclea, 4 mm por fuera del hueso
# (el modelo no trae cartílago), y termina en el borde medial de la grasa de Hoffa (su punto más medial en
# la mitad superior). Esa curva es su borde libre. Tipo B de Sakakibara (usuario, 2026-11-28; Hayashi 2013,
# Ravikanth 2020): una repisa que no cubre la superficie anterior de la tróclea medial, así que la cinta (hasta
# 10 mm de ancho, 1,5 mm de grosor) se extiende desde ese borde hacia medial, hacia la pared de la que nace,
# nunca hacia el centro de la tróclea, y nunca se mete en el fémur (2,5 mm de margen). Al final se comprueba
# que ningún vértice queda delante de la cara anterior de la tróclea (ver ANTERIOR_MAX).
import math
ANTEROMEDIAL = Vector((0.6, -0.8, 0)).normalized()   # Blender: medial +X, delante −Y
def vertices(id_): return [v.co.copy() for v in creados[id_].data.vertices]
def tramo(vs, desde, hasta):
    z0, z1 = min(v.z for v in vs), max(v.z for v in vs)
    return [v for v in vs if z0 + desde * (z1 - z0) <= v.z <= z0 + hasta * (z1 - z0)]
p0 = max(tramo(vertices('bursa_suprarrotuliana'), 0, 0.4), key=lambda v: v.x)
p2 = max(tramo(vertices('grasa_hoffa'), 0.5, 1), key=lambda v: v.x)
zm = (p0.z + p2.z) / 2
corte = [v for v in vertices('femur') if abs(v.z - zm) < 0.003]
p1 = max(corte, key=lambda v: v.dot(ANTEROMEDIAL)) + ANTEROMEDIAL * 0.004
bmh = bmesh.new(); bmh.from_mesh(creados['femur'].data); bmh.normal_update()
hueso = BVHTree.FromBMesh(bmh)
ctrl = 2 * p1 - (p0 + p2) / 2                         # Bézier que pasa por p1 en la mitad
N, K = 24, 4
filas = []
for i in range(N + 1):
    t = i / N
    p = (1 - t) ** 2 * p0 + 2 * (1 - t) * t * ctrl + t ** 2 * p2
    tg = (2 * (1 - t) * (ctrl - p0) + 2 * t * (p2 - ctrl)).normalized()
    loc, nf, _, _ = hueso.find_nearest(p, 0.05)
    fuera = (p - loc).normalized() if loc is not None and (p - loc).length > 1e-6 else ANTEROMEDIAL
    w = tg.cross(fuera).normalized()
    if w.x < 0: w = -w                                # hacia medial: tipo B, no cubre la cara anterior
    ancho = 0.010 * math.sin(math.pi * t) ** 0.6 + 0.0015
    fila = []
    for k in range(K + 1):
        q = p + w * ancho * k / K
        loc, nf, _, _ = hueso.find_nearest(q, 0.05)
        if loc is not None:
            if nf.dot((q - loc)) < 0 or (q - loc).length < 0.0025: q = loc + nf.normalized() * 0.0025
        fila.append((q, fuera))
    filas.append(fila)
# Comprobación del tipo B: a la altura de la rótula (la tróclea; por encima, la cinta nace bajo la bolsa,
# sobre la diáfisis) el hueso más cercano a cada punto de la cinta mira hacia anteromedial o medial, nunca
# hacia delante. Ángulo de su normal, en planta, desde la dirección anterior (ANTEROMEDIAL está a 37°).
# No cuentan los puntos sobre la cara inferior del cóndilo (normal casi vertical) ni los que miran hacia
# atrás (la punta distal pasa junto a la escotadura, camino de la grasa de Hoffa): no son la tróclea.
ANTERIOR_MAX = 30
zr = [v.z for v in vertices('rotula')]
angulos = []
for fila in filas:
    for q, _ in fila:
        loc, nf, _, _ = hueso.find_nearest(q, 0.05)
        if min(zr) <= q.z <= max(zr) and abs(nf.z) < 0.7 and nf.y < 0:
            angulos.append(math.degrees(math.atan2(nf.x, -nf.y)))
peor = min(angulos)
assert peor > ANTERIOR_MAX, f'La plica cubre la cara anterior de la tróclea ({peor:.0f}°)'
print(f'Plica tipo B: {len(angulos)} puntos sobre la tróclea, normal del hueso a {peor:.0f}° de la anterior como mínimo')
bmh.free()
# Volumen cerrado: cara de fuera y de dentro (± 0,75 mm a lo largo de «fuera») y los cuatro bordes.
G = 0.00075
bmp = bmesh.new()
ext = [[bmp.verts.new(q + n * G) for q, n in fila] for fila in filas]
inn = [[bmp.verts.new(q - n * G) for q, n in fila] for fila in filas]
for i in range(N):
    for k in range(K):
        bmp.faces.new((ext[i][k], ext[i + 1][k], ext[i + 1][k + 1], ext[i][k + 1]))
        bmp.faces.new((inn[i][k + 1], inn[i + 1][k + 1], inn[i + 1][k], inn[i][k]))
borde = [(i, 0) for i in range(N)] + [(N, k) for k in range(K)] + [(i, K) for i in range(N, 0, -1)] + [(0, k) for k in range(K, 0, -1)]
sig = borde[1:] + borde[:1]
for (a, b), (c, d) in zip(borde, sig):
    bmp.faces.new((ext[a][b], inn[a][b], inn[c][d], ext[c][d]))
bmesh.ops.triangulate(bmp, faces=bmp.faces[:])
bmesh.ops.recalc_face_normals(bmp, faces=bmp.faces[:])
mp = bpy.data.meshes.new('plica_medial'); bmp.to_mesh(mp); bmp.free()
op = bpy.data.objects.new('plica_medial', mp); nueva.objects.link(op); creados['plica_medial'] = op
print(f'Plica: {len(mp.polygons)} triángulos, {bordes(mp)} aristas de borde')

# 5e. Piel esquemática, dibujada por PhysiQ (Z-Anatomy no trae piel; decisión del usuario, 2026-12-03: una capa
# nueva por fuera, «1 · Piel», opaca y apagada al entrar). No se dibuja a ojo: es un tubo que envuelve todo lo
# exportado entre Z_MIN y Z_MAX, abierto por arriba y por abajo (una lámina: va en LAMINAS, sin tapas). Una rejilla de
# PIEL_LADOS columnas alrededor del eje del miembro por anillos cada PIEL_PASO_MM: en cada nodo, el radio de lo más
# externo que hay debajo (un rayo desde fuera hacia el centro del anillo y, como los rayos pueden pasar entre dos ramas
# finas, la proyección de cada vértice de cada pieza sobre los cuatro nodos que lo rodean). El suelo de la piel es ese
# radio dilatado y suavizado más PIEL_SUELO_MM; la piel empieza a PIEL_HOLGURA_MM y se suaviza (laplaciano) sin bajar
# nunca de su suelo: así no copia cada relieve y las venas superficiales quedan debajo. Comprobado al final: en reposo
# no corta nada (ningún vértice de otra pieza por fuera).
import numpy as np
PIEL_LADOS, PIEL_PASO_MM = 56, 4.5
PIEL_HOLGURA_MM, PIEL_SUELO_MM, PIEL_DILATAR, PIEL_SUAVIZAR = 4.0, 3.0, 2, 100
# Tejido subcutáneo (decisión del usuario, 2026-12-05; docs/entrena-3d.md, «Espacio entre la piel y las capas de
# debajo»): grosor en mm por dirección de la rejilla (ángulo en grados: 0 medial, 90 detrás, 180 lateral, 270
# delante). Delante y medial, Kızılgöz 2023 (RM, sin condromalacia: prerrotuliana 4,6; medial, junto a la cara
# posterior del cóndilo femoral medial, 21,4); lateral, 21,4 × 29,9 / 37,1 (la proporción lateral/medial de Rust
# 2026, epicóndilos, que mide una población de más grosor); detrás, la media de las dos de Kızılgöz: sin cifra propia.
GRASA_GROSOR_MM = {'medial': (0, 21.4), 'detras': (90, 13.0), 'lateral': (180, 17.2), 'delante': (270, 4.6)}
GRASA_DENTRO_MM, PIEL_SOBRE_GRASA_MM, GRASA_SUAVIZAR_DENTRO = 1.0, 1.0, 4
# Lo que va dentro de la grasa y no cuenta para su cara interna: las venas y el nervio subcutáneos y las bursas
# subcutáneas.
SUBCUTANEAS = {'vena_safena_mayor', 'vena_safena_menor', 'rama_infrarrotuliana', 'bursa_prerrotuliana_subcutanea',
               'bursa_infrarrotuliana_subcutanea', 'bursa_tuberosidad'}
def lap_rejilla(X):
    # Media de los cuatro vecinos en la rejilla (anillos × columnas, que dan la vuelta); en los anillos de los
    # extremos, de los tres que tienen.
    Y = X.copy(); izq, der = np.roll(X, 1, 1), np.roll(X, -1, 1)
    Y[1:-1] = (X[:-2] + X[2:] + izq[1:-1] + der[1:-1]) / 4
    Y[0] = (X[1] + izq[0] + der[0]) / 3; Y[-1] = (X[-2] + izq[-1] + der[-1]) / 3
    return Y
# Lo más externo por nudo de la rejilla (radio desde el centro del anillo): un rayo desde fuera hacia el centro y,
# como los rayos pueden pasar entre dos ramas finas, la proyección de cada vértice sobre los cuatro nudos que lo rodean.
def radio_externo(ids):
    bmt = bmesh.new()
    for id_ in ids: bmt.from_mesh(creados[id_].data)
    arbol = BVHTree.FromBMesh(bmt); bmt.free()
    vs = np.array([v.co[:] for id_ in ids for v in creados[id_].data.vertices])
    r = np.full((PIEL_ANILLOS, PIEL_LADOS), np.nan)
    for k, z in enumerate(zs):
        zc = min(max(z, Z_MIN + 0.0015), Z_MAX - 0.0015)
        for a in range(PIEL_LADOS):
            d = dirs[a]
            loc, _, _, dist = arbol.ray_cast(Vector((cen[k, 0] + d[0] * LEJOS, cen[k, 1] + d[1] * LEJOS, zc)), Vector((-d[0], -d[1], 0)), LEJOS)
            if loc is not None: r[k, a] = LEJOS - dist
    for _ in range(50):
        m = np.isnan(r)
        if not m.any(): break
        r[m] = np.nanmean(np.stack([np.roll(r, 1, 1), np.roll(r, -1, 1)]), 0)[m]
    kv = np.clip((vs[:, 2] - Z_MIN) / (zs[1] - zs[0]), 0, PIEL_ANILLOS - 1)
    k0 = np.floor(kv).astype(int); k1 = np.minimum(k0 + 1, PIEL_ANILLOS - 1)
    rel = vs[:, :2] - np.c_[np.interp(vs[:, 2], zs, cen[:, 0]), np.interp(vs[:, 2], zs, cen[:, 1])]
    av = (np.arctan2(rel[:, 1], rel[:, 0]) % (2 * math.pi)) / (2 * math.pi / PIEL_LADOS)
    a0 = np.floor(av).astype(int) % PIEL_LADOS; a1 = (a0 + 1) % PIEL_LADOS
    for kk in (k0, k1):
        for aa in (a0, a1): np.maximum.at(r, (kk, aa), (rel * dirs[aa]).sum(1))
    return r
def suelo_de(r, mas_mm):
    s = r.copy()
    for _ in range(PIEL_DILATAR):
        s = np.maximum.reduce([s, np.roll(s, 1, 1), np.roll(s, -1, 1), np.r_[s[:1], s[:-1]], np.r_[s[1:], s[-1:]]])
    for _ in range(PIEL_DILATAR): s = lap_rejilla(s)
    return np.maximum(s + mas_mm / 1000, r + 0.001)
todo_v = np.array([v.co[:] for o in creados.values() for v in o.data.vertices])
PIEL_ANILLOS = int(round((Z_MAX - Z_MIN) * 1000 / PIEL_PASO_MM)) + 1
zs = np.linspace(Z_MIN, Z_MAX, PIEL_ANILLOS)
# Centro de cada anillo: el centroide (x, y) de lo que hay a ±6 mm, suavizado a lo largo del miembro.
cen = np.array([todo_v[np.abs(todo_v[:, 2] - z) < 0.006][:, :2].mean(0) for z in zs])
for _ in range(20): cen[1:-1] = (cen[:-2] + 2 * cen[1:-1] + cen[2:]) / 4
ang = np.arange(PIEL_LADOS) * 2 * math.pi / PIEL_LADOS
dirs = np.c_[np.cos(ang), np.sin(ang)]
LEJOS = 0.25
rh = radio_externo(list(creados))                                   # todo, también lo que va dentro de la grasa
rh_prof = radio_externo([i for i in creados if i not in SUBCUTANEAS]) # bajo la grasa: la fascia y lo que asoma de ella
# Orientación de la rejilla, comprobada con la rótula (delante) y el epicóndilo medial no hace falta: rodilla
# derecha, medial = +X de Blender, delante = −Y. La rótula tiene que caer cerca de 270°.
_cr = np.array([v.co[:] for v in creados['rotula'].data.vertices]).mean(0)
_kr = int(np.argmin(np.abs(zs - _cr[2]))); _ar = math.degrees(math.atan2(_cr[1] - cen[_kr, 1], _cr[0] - cen[_kr, 0])) % 360
assert abs(_ar - 270) < 35, f'la rótula sale a {_ar:.0f}°, no delante'
# Grosor de la grasa por dirección (mm): ángulos de la rejilla (0 medial, 90 detrás, 180 lateral, 270 delante) y
# entre ellos una curva periódica suave (coseno entre cada dos). Sin cifras por altura: igual en todo el recorte.
def grosor_grasa(a_deg):
    nudos = sorted((ang_, mm) for ang_, mm in GRASA_GROSOR_MM.values())
    nudos = nudos + [(nudos[0][0] + 360, nudos[0][1])]
    a = a_deg % 360
    if a < nudos[0][0]: a += 360
    for (a0_, m0), (a1_, m1) in zip(nudos, nudos[1:]):
        if a0_ <= a <= a1_:
            t = (a - a0_) / (a1_ - a0_); t = (1 - math.cos(math.pi * t)) / 2
            return m0 + (m1 - m0) * t
    return nudos[0][1]
G = np.array([grosor_grasa(math.degrees(x)) for x in ang]) / 1000          # (PIEL_LADOS,)
# Cara interna de la grasa: GRASA_DENTRO_MM por fuera de lo de debajo, suavizada sin bajar de su suelo.
# Pegada a la fascia (usuario, 2026-12-05: con el suelo dilatado de la piel, la grasa hacía de puente sobre las
# zonas donde la fascia se mete hacia dentro y quedaban 8–13 mm de aire entre las dos): sin dilatar, y con pocas
# vueltas de suavizado (GRASA_SUAVIZAR_DENTRO), que solo pueden subirla.
suelo_in = rh_prof + GRASA_DENTRO_MM / 1000
r_in = suelo_in.copy()
for _ in range(GRASA_SUAVIZAR_DENTRO): r_in = np.maximum(lap_rejilla(r_in), suelo_in)
# Cara externa: la interna más el grosor de su dirección, suavizada sin bajar de él ni de PIEL_SUELO_MM por fuera de
# todo (así las venas y la rama infrarrotuliana quedan dentro de la grasa).
suelo_out = np.maximum(suelo_de(rh, PIEL_SUELO_MM), r_in + G[None, :])
r_out = r_in + G[None, :]
for _ in range(PIEL_SUAVIZAR): r_out = np.maximum(lap_rejilla(r_out), suelo_out)
radio = r_out + PIEL_SOBRE_GRASA_MM / 1000                          # la piel
def anillos(R):
    return np.stack([np.c_[cen[k, 0] + dirs[:, 0] * R[k], cen[k, 1] + dirs[:, 1] * R[k], np.full(PIEL_LADOS, zs[k])] for k in range(PIEL_ANILLOS)])
def tubo(bm, P, fuera=True):
    vv = [[bm.verts.new(tuple(P[k, a])) for a in range(PIEL_LADOS)] for k in range(PIEL_ANILLOS)]
    for k in range(PIEL_ANILLOS - 1):
        for a in range(PIEL_LADOS):
            b = (a + 1) % PIEL_LADOS   # (k, a) → (k, a+1) → (k+1, a+1): con el ángulo creciente hacia +Y, la normal mira fuera
            t1, t2 = (vv[k][a], vv[k][b], vv[k + 1][b]), (vv[k][a], vv[k + 1][b], vv[k + 1][a])
            for t in (t1, t2):
                f = bm.faces.new(t if fuera else t[::-1]); f.smooth = True
    return vv
bmp = bmesh.new()
tubo(bmp, anillos(radio))
bmp.normal_update()
fuera_ok = sum((f.normal.dot(Vector((f.calc_center_median().x - cen[0, 0], f.calc_center_median().y - cen[0, 1], 0))) > 0) for f in bmp.faces[:200])
assert fuera_ok > 150, 'la piel mira hacia dentro'
mpi = bpy.data.meshes.new('piel'); bmp.to_mesh(mpi); bmp.free()
opi = bpy.data.objects.new('piel', mpi); nueva.objects.link(opi)
# 5e'. Tejido subcutáneo (grasa y fascia superficial), dibujado por PhysiQ (decisión del usuario, 2026-12-05): un
# volumen cerrado entre r_in y r_out sobre la misma rejilla (vértices: primero los nudos de dentro, luego los de
# fuera, en el orden de la piel, para que 6d les dé el peso de su nudo), con una tapa en anillo arriba y abajo: al
# cortar se ve grasa, no el hueco de aire entre la piel y la fascia.
bmg = bmesh.new()
v_in = tubo(bmg, anillos(r_in), fuera=False)
v_out = tubo(bmg, anillos(r_out), fuera=True)
for k, haciaArriba in ((0, False), (PIEL_ANILLOS - 1, True)):
    for a in range(PIEL_LADOS):
        b = (a + 1) % PIEL_LADOS
        q = (v_in[k][a], v_in[k][b], v_out[k][b], v_out[k][a])
        f = bmg.faces.new(q if haciaArriba else q[::-1]); f.smooth = False
bmesh.ops.triangulate(bmg, faces=[f for f in bmg.faces if len(f.verts) == 4])
bmg.normal_update()
mg = bpy.data.meshes.new('grasa_subcutanea'); bmg.to_mesh(mg); bmg.free()
og = bpy.data.objects.new('grasa_subcutanea', mg); nueva.objects.link(og)
assert bordes(mg) == 0, 'la grasa no es un volumen cerrado'
# Comprobación: en reposo, ningún vértice de otra pieza por fuera de la grasa (ni, por tanto, de la piel) entre los
# dos cortes.
bmc = bmesh.new(); bmc.from_mesh(mpi); arbol_piel = BVHTree.FromBMesh(bmc); bmc.free()
asoman = 0
for o in creados.values():
    for v in o.data.vertices:
        if not (Z_MIN + 0.002 < v.co.z < Z_MAX - 0.002): continue
        loc, nor, _, _ = arbol_piel.find_nearest(v.co)
        if loc is not None and (v.co - loc).dot(nor) > -PIEL_SOBRE_GRASA_MM / 1000 + 0.0002: asoman += 1
assert asoman == 0, f'{asoman} vértices por fuera de la grasa en reposo'
creados['piel'] = opi
creados['grasa_subcutanea'] = og
_g = r_out - r_in
print(f'Grasa: {len(mg.polygons)} triángulos, grosor medio {_g.mean() * 1000:.1f} mm (mín. {_g.min() * 1000:.1f}, máx. '
      f'{_g.max() * 1000:.1f}); por dirección: ' + ', '.join(f'{n} {_g[:, int(round(a_ / 360 * PIEL_LADOS)) % PIEL_LADOS].mean() * 1000:.1f}'
      for n, (a_, _) in GRASA_GROSOR_MM.items()))
print(f'Piel: {len(mpi.polygons)} triángulos ({PIEL_ANILLOS} anillos × {PIEL_LADOS}), {PIEL_SOBRE_GRASA_MM} mm por fuera '
      f'de la grasa; en reposo no asoma nada')

# 5f. Grasa del hueco poplíteo, dibujada por PhysiQ y sin cifra propia (decisión del usuario, 2026-12-05,
# opción b de docs/entrena-3d.md, «Cierre de rodilla», R6): ninguna fuente leída da su grosor ni su volumen; Peri
# 1991 (leído solo el resumen) la pone en el sector intermedio del compartimento profundo, bajo la fascia poplítea,
# con el paquete vasculonervioso. Así que rellena el hueco que el modelo deja ahí, sin inventar una forma: una
# rejilla de vóxeles de GP_PASO_MM en el sector de detrás (GP_SECTOR, grados de la rejilla de la piel), entre
# GP_Z_MM de la interlínea; un vóxel es grasa si queda bajo la fascia (su radio, GP_BAJO_FASCIA_MM por dentro de lo
# más externo de debajo de la grasa subcutánea), fuera de toda pieza y a GP_HOLGURA_MM de cualquier superficie, con
# hueso o cápsula delante (un rayo hacia delante) y fascia detrás (un rayo hacia atrás). Se abre (erosión y
# dilatación) para quitar láminas de un vóxel entre dos músculos, se queda la parte conexa más grande, y su borde se
# rehace con Remesh, se suaviza y se aparta GP_HOLGURA_MM de lo que toque.
GP_PASO_MM, GP_HOLGURA_MM, GP_BAJO_FASCIA_MM = 1.5, 0.6, 1.0
GP_SECTOR, GP_Z_MM = (35, 145), (-45, 75)
GP_DELANTE = {'femur', 'tibia', 'perone', 'capsula', 'menisco_medial', 'menisco_lateral'}
GP_DETRAS = {'fascia_poplitea', 'fascia_lata', 'fascia_crural'}
z_art = bpy.data.objects['Superior articular surfaces of tibia.j'].matrix_world.translation.z
def bvh_de(ids):
    b = bmesh.new()
    for i in ids:
        if i in creados: b.from_mesh(creados[i].data)
    t = BVHTree.FromBMesh(b); b.free(); return t
# Vasos y nervios van dentro de la grasa (no le abren huecos ni la empujan; usuario, 2026-12-05: la primera versión
# salía como una lámina con agujeros y picos donde la rozaban)
GP_DENTRO = {'nervio_ciatico', 'nervio_tibial', 'nervio_peroneo_comun', 'nervio_safeno', 'nervio_peroneo_superficial',
             'nervio_peroneo_profundo', 'arteria_femoral', 'arteria_poplitea', 'vena_femoral', 'vena_poplitea',
             'arteria_tibial_anterior', 'arteria_tibial_posterior', 'arteria_peronea', 'geniculada_sup_med',
             'geniculada_sup_lat', 'geniculada_inf_med', 'geniculada_inf_lat', 'geniculada_media', 'vena_safena_mayor',
             'vena_safena_menor', 'rama_infrarrotuliana'}
_ids_todo = [i for i in creados if i not in ('piel', 'grasa_subcutanea') and i not in GP_DENTRO]
bvh_todo, bvh_delante, bvh_detras = bvh_de(_ids_todo), bvh_de(GP_DELANTE), bvh_de(GP_DETRAS)
_paso = GP_PASO_MM / 1000
_zz = np.arange(z_art + GP_Z_MM[0] / 1000, z_art + GP_Z_MM[1] / 1000, _paso)
_vz = todo_v[(todo_v[:, 2] > _zz[0]) & (todo_v[:, 2] < _zz[-1])]
_xx = np.arange(_vz[:, 0].min(), _vz[:, 0].max(), _paso); _yy = np.arange(_vz[:, 1].min(), _vz[:, 1].max(), _paso)
lleno = np.zeros((len(_xx), len(_yy), len(_zz)), bool)
for c, z in enumerate(_zz):
    k = int(np.argmin(np.abs(zs - z)))
    for a_, x in enumerate(_xx):
        for b_, y in enumerate(_yy):
            dx, dy = x - cen[k, 0], y - cen[k, 1]
            angd = math.degrees(math.atan2(dy, dx)) % 360
            if not (GP_SECTOR[0] <= angd <= GP_SECTOR[1]): continue
            col = int(round(angd / 360 * PIEL_LADOS)) % PIEL_LADOS
            if math.hypot(dx, dy) > rh_prof[k, col] - GP_BAJO_FASCIA_MM / 1000: continue
            pv = Vector((x, y, z))
            loc, nor, _, dist = bvh_todo.find_nearest(pv)
            if loc is None or dist < GP_HOLGURA_MM / 1000 or (pv - loc).dot(nor) < 0: continue
            if bvh_delante.ray_cast(pv, Vector((0, -1, 0)), 0.09)[0] is None: continue
            if bvh_detras.ray_cast(pv, Vector((0, 1, 0)), 0.09)[0] is None: continue
            lleno[a_, b_, c] = True
def _vecinos6(m, op):
    r = m.copy()
    for ax in range(3):
        for d in (1, -1):
            sh = np.roll(m, d, ax)
            idx = [slice(None)] * 3; idx[ax] = 0 if d == 1 else -1; sh[tuple(idx)] = False
            r = op(r, sh)
    return r
permitido = lleno.copy()
# Cierre (rellena los huecos y entrantes pequeños) y apertura (quita las láminas finas), siempre dentro de lo permitido;
# luego la forma se redondea: media de 3 × 3 × 3 vóxeles, tres veces, con umbral 0,5.
for _ in range(2): lleno = _vecinos6(lleno, np.logical_or)
for _ in range(2): lleno = _vecinos6(lleno, np.logical_and)
lleno &= permitido
lleno = _vecinos6(_vecinos6(lleno, np.logical_and), np.logical_or) & lleno
_f = lleno.astype(float)
for _ in range(3):
    _g = np.zeros_like(_f)
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            for dz in (-1, 0, 1): _g += np.roll(np.roll(np.roll(_f, dx, 0), dy, 1), dz, 2)
    _f = _g / 27
lleno = (_f > 0.5) & permitido
# La parte conexa más grande (6 vecinos)
etiqueta = np.zeros(lleno.shape, int); n_et = 0; tam = {}
for semilla in zip(*np.nonzero(lleno)):
    if etiqueta[semilla]: continue
    n_et += 1; pila = [semilla]; etiqueta[semilla] = n_et; t_ = 0
    while pila:
        q = pila.pop(); t_ += 1
        for ax in range(3):
            for d in (1, -1):
                v_ = list(q); v_[ax] += d; v_ = tuple(v_)
                if 0 <= v_[ax] < lleno.shape[ax] and lleno[v_] and not etiqueta[v_]: etiqueta[v_] = n_et; pila.append(v_)
    tam[n_et] = t_
mayor = max(tam, key=tam.get); lleno = etiqueta == mayor
print(f'Grasa poplítea: {lleno.sum()} vóxeles de {GP_PASO_MM} mm ({lleno.sum() * GP_PASO_MM ** 3 / 1000:.1f} cm³), '
      f'{n_et} partes, la mayor de {tam[mayor]}')
# Borde de los vóxeles como caras, Remesh (vóxel) para una malla cerrada y suave, suavizado y apartado de lo que toca.
bgp = bmesh.new(); vmap = {}
def _v(i, j, k):
    if (i, j, k) not in vmap: vmap[(i, j, k)] = bgp.verts.new((_xx[0] + (i - .5) * _paso, _yy[0] + (j - .5) * _paso, _zz[0] + (k - .5) * _paso))
    return vmap[(i, j, k)]
for i, j, k in zip(*np.nonzero(lleno)):
    for ax in range(3):
        for d in (1, -1):
            n_ = [i, j, k]; n_[ax] += d
            if 0 <= n_[ax] < lleno.shape[ax] and lleno[tuple(n_)]: continue
            o_ = [i, j, k]; o_[ax] += (1 if d == 1 else 0)
            u, w = [a__ for a__ in range(3) if a__ != ax]
            esq = []
            for du, dw in ((0, 0), (1, 0), (1, 1), (0, 1)):
                c_ = list(o_); c_[u] += du; c_[w] += dw; esq.append(_v(*c_))
            try: bgp.faces.new(esq if d == 1 else esq[::-1])
            except ValueError: pass
mgp = bpy.data.meshes.new('grasa_poplitea'); bgp.to_mesh(mgp); bgp.free()
ogp = bpy.data.objects.new('grasa_poplitea', mgp); nueva.objects.link(ogp)
rem = ogp.modifiers.new('rem', 'REMESH'); rem.mode = 'VOXEL'; rem.voxel_size = 0.002
dg2 = bpy.context.evaluated_depsgraph_get()
mgp2 = bpy.data.meshes.new_from_object(ogp.evaluated_get(dg2), preserve_all_data_layers=False, depsgraph=dg2)
ogp.modifiers.clear(); ogp.data = mgp2
bgp = bmesh.new(); bgp.from_mesh(mgp2)
for _ in range(25): bmesh.ops.smooth_laplacian_vert(bgp, verts=bgp.verts[:], lambda_factor=0.5, lambda_border=0.0,
                                                    use_x=True, use_y=True, use_z=True, preserve_volume=True)
bmesh.ops.triangulate(bgp, faces=bgp.faces[:])
bgp.to_mesh(mgp2); bgp.free()
GP_TRI_MAX = 1800   # una masa lisa: con menos triángulos basta, y el modelo no pasa de 1,5 MB
if len(mgp2.polygons) > GP_TRI_MAX:
    mod = ogp.modifiers.new('dec', 'DECIMATE'); mod.ratio = GP_TRI_MAX / len(mgp2.polygons)
    with bpy.context.temp_override(object=ogp, active_object=ogp):
        bpy.ops.object.modifier_apply(modifier='dec')
for vuelta in range(6):   # apartar lo que entra en otra pieza o queda a menos de la holgura (vuelve hacia el hueco),
    if vuelta:            # con un suavizado suave entre vueltas para que lo apartado no quede en picos
        bms = bmesh.new(); bms.from_mesh(ogp.data)
        bmesh.ops.smooth_laplacian_vert(bms, verts=bms.verts[:], lambda_factor=0.3, lambda_border=0.0,
                                        use_x=True, use_y=True, use_z=True, preserve_volume=True)
        bms.to_mesh(ogp.data); bms.free()
    movidos = 0
    for v in ogp.data.vertices:
        loc, nor, _, dist = bvh_todo.find_nearest(v.co)
        if loc is None: continue
        if (v.co - loc).dot(nor) < GP_HOLGURA_MM / 2000:
            v.co = loc + nor * (GP_HOLGURA_MM / 2000); movidos += 1
    if not movidos: break
bmf = bmesh.new(); bmf.from_mesh(ogp.data); tapar(bmf); bmf.to_mesh(ogp.data); bmf.free()
assert bordes(ogp.data) == 0, 'la grasa poplítea no es un volumen cerrado'
creados['grasa_poplitea'] = ogp
print(f'Grasa poplítea: {len(ogp.data.polygons)} triángulos; {movidos} vértices apartados en la última vuelta')

# 6. Centrar
bb = [rot.matrix_world @ Vector(c) for c in rot.bound_box]
cx = sum(v.x for v in bb) / 8; cy = sum(v.y for v in bb) / 8
cz = bpy.data.objects['Superior articular surfaces of tibia.j'].matrix_world.translation.z
centro = Vector((cx, cy, cz))
for o in creados.values():
    o.data.transform(__import__('mathutils').Matrix.Translation(-centro))

def a_gltf(v):   # Blender Z arriba → glTF Y arriba
    v = v - centro
    return [round(v.x, 5), round(v.z, 5), round(-v.y, 5)]

puntos = {}
for id_, nombre in PUNTOS:
    o = bpy.data.objects.get(nombre + '.j')
    if o is None: print('FALTA PUNTO', nombre); sys.exit(1)
    # «.j» es la línea de la etiqueta: dos vértices, uno junto al texto (el origen del objeto) y otro
    # enganchado (Hook) a la estructura. El punto es este último, no el origen: tomar el origen dejaba
    # los puntos flotando fuera del hueso (revisión del paso 4, 2026-11).
    m = malla_mundo(o)
    origen = o.matrix_world.translation
    punta = max((v.co.copy() for v in m.vertices), key=lambda c: (c - origen).length)
    puntos[id_] = a_gltf(punta)
for id_, nombre in PUNTOS_INSERCION:
    o = bpy.data.objects.get(nombre)
    m = malla_mundo(o)
    c = sum((v.co for v in m.vertices), Vector()) / len(m.vertices)
    puntos[id_] = a_gltf(c)

# 6b. Inserciones de los ligamentos (bloque 0.3 de docs/entrena-3d.md: el motor de movimiento los dibuja
# como tubos entre sus inserciones). Z-Anatomy no las marca para estos ligamentos (solo para músculos:
# colección «Muscular insertions»), así que salen de su propia malla: la huella de cada ligamento sobre
# cada hueso es el conjunto de sus vértices a menos de CONTACTO del hueso, y la inserción, el centro de esa
# huella. Un ligamento debe tocar exactamente dos huesos; si no, falla. Cada inserción dice de dónde
# sale: «vertices» (huella, con su número de vértices) o «zanatomy» (la zona marcada en la fuente).
CONTACTO = 0.002
LIG_INSERCIONES = ['lca', 'lcp', 'lcm_superficial', 'lle']
# Donde Z-Anatomy sí marca la zona de inserción («.or» origen, «.er» inserción), se usa su centro.
INSERCIONES_ZA = {'ligamento_rotuliano': {'rotula': 'Patellar ligament.or', 'tibia': 'Patellar ligament.er'}}
HUESOS = ['femur', 'tibia', 'perone', 'rotula']
arboles = {}
for h in HUESOS:
    bh = bmesh.new(); bh.from_mesh(creados[h].data); arboles[h] = BVHTree.FromBMesh(bh); bh.free()
def gltf_local(v): return [round(v.x, 5), round(v.z, 5), round(-v.y, 5)]   # ya centrado
inserciones = {}
for lig in LIG_INSERCIONES:
    huellas = {h: [] for h in HUESOS}
    for v in creados[lig].data.vertices:
        for h in HUESOS:
            loc, _, _, d = arboles[h].find_nearest(v.co, CONTACTO)
            if loc is not None: huellas[h].append(v.co.copy())
    tocados = {h: vs for h, vs in huellas.items() if len(vs) >= 3}
    if len(tocados) != 2: print('INSERCIONES', lig, {h: len(vs) for h, vs in huellas.items()}); sys.exit(1)
    inserciones[lig] = {h: {'centro': gltf_local(sum(vs, Vector()) / len(vs)), 'vertices': len(vs)} for h, vs in tocados.items()}
    print('Inserciones', lig, {h: x['vertices'] for h, x in inserciones[lig].items()})
for lig, zonas in INSERCIONES_ZA.items():
    inserciones[lig] = {}
    for h, nombre in zonas.items():
        m = malla_mundo(bpy.data.objects[nombre])
        inserciones[lig][h] = {'centro': a_gltf(sum((v.co for v in m.vertices), Vector()) / len(m.vertices)), 'zanatomy': nombre}

# 6c. Esqueleto con piel virtual (bloque 0.4b de docs/entrena-3d.md, aceptado por el usuario el 2026-11-28):
# un hueso por segmento — fémur (quieto, la raíz), tibia con peroné, rótula — para que en un movimiento se
# mueva todo, no solo los huesos. Tres clases de pieza:
#   · RIGIDAS: van enteras con su segmento, sin deformarse (los huesos, los meniscos y sus ligamentos, lo que
#     está entero a un lado de la rodilla). Las del fémur se quedan como estaban (el fémur no se mueve); las
#     de la tibia y la rótula cuelgan de su hueso del esqueleto (en glTF, hijas de su articulación).
#   · El resto cruza la rodilla (cápsula, colaterales y cruzados, músculos, tendones, fascias, vasos y
#     nervios) y se deforma: cada vértice reparte su peso entre los segmentos según lo cerca que está de cada
#     hueso del modelo (peso ∝ 1/d^POTENCIA, d = distancia a la superficie del hueso, en mm, más 1 mm para no
#     dividir por cero). Lo pegado a un hueso va con él (sus inserciones) y lo que queda entre dos se reparte.
# El visor solo gira los huesos del esqueleto; la tarjeta gráfica deforma las mallas (sin coste en el
# procesador). Los pesos se revisan antes de exportar con REVISAR_PESOS (ver abajo).
SEGMENTOS = {'femur': ['femur'], 'tibia': ['tibia', 'perone'], 'rotula': ['rotula']}
RIGIDAS = {
  'femur': ['femur', 'arteria_femoral', 'vena_femoral', 'nervio_ciatico'],
  'tibia': ['tibia', 'perone', 'menisco_medial', 'menisco_lateral', 'lig_transverso',
            'meniscotibial_ant_med', 'meniscotibial_ant_lat', 'meniscotibial_post_med', 'meniscotibial_post_lat',
            'capsula_tibioperonea', 'lig_cabeza_perone_ant', 'lig_cabeza_perone_post',
            'arteria_tibial_anterior', 'arteria_tibial_posterior', 'arteria_peronea',
            'nervio_peroneo_superficial', 'nervio_peroneo_profundo',
            'bursa_tuberosidad', 'bursa_anserina', 'bursa_biceps', 'bursa_sartorio', 'bursa_infrarrotuliana_profunda'],
  'rotula': ['rotula', 'bursa_prerrotuliana_subcutanea', 'bursa_prerrotuliana_subfascial', 'bursa_prerrotuliana_subtendinosa'],
}
POTENCIA = 3
# Banda (mm): un segmento solo pesa en un vértice si su hueso está a menos de BANDA de más que el hueso más
# cercano, con caída suave (1 − x)². Así, lejos de la rodilla todo va al 100 % con su hueso. Sin banda, un
# resto del 1 % del muslo en la mitad de la pierna la movía ~2 mm en la flexión, más que los 1,5 mm que hay
# entre la fascia y los músculos (paso 5c), y los músculos asomaban a manchas a través de la fascia
# (usuario, 2026-11-29). Por lo mismo, los músculos bajo la fascia (sóleo, tibial anterior, peroneo largo,
# extensor largo de los dedos, aductor mayor) no van rígidos: llevan el mismo campo de pesos que su fascia.
BANDA = 40
# Huesos intermedios (usuario, 2026-11-29: ruido en la cara anterior al final de la flexión). La piel lineal
# mezcla matrices: un vértice a medias entre el fémur (0°) y la tibia (140°) se hunde hacia el eje (a 140°, a
# un tercio de su distancia), y la fascia de delante de la rodilla quedaba por dentro de las bursas de la
# rótula. Con tres huesos entre los dos, que el visor gira 1/4, 1/2 y 3/4 de lo que gira la tibia, lo que
# repartía fémur–tibia reparte entre dos vecinos de la cadena, a menos de 35° uno de otro: el hundimiento
# baja a menos del 5 %. Mismo reparto de fondo (s = peso de la tibia entre fémur y tibia), solo repartido
# en la cadena; la rótula no cambia.
CADENA = ['femur', 'medio_25', 'medio_50', 'medio_75', 'tibia']
def en_cadena(w):
    ft = w['femur'] + w['tibia']
    r = {'rotula': w['rotula']}
    if ft <= 0: return r
    x = w['tibia'] / ft * (len(CADENA) - 1)
    k = min(int(x), len(CADENA) - 2); f = x - k
    r[CADENA[k]] = r.get(CADENA[k], 0) + ft * (1 - f)
    r[CADENA[k + 1]] = r.get(CADENA[k + 1], 0) + ft * f
    return r
rigida = {id_: s for s, ids in RIGIDAS.items() for id_ in ids}
assert all(id_ in creados for id_ in rigida), [id_ for id_ in rigida if id_ not in creados]
desde_gltf = lambda p: Vector((p[0], -p[2], p[1]))     # glTF (Y arriba) → Blender (Z arriba), ya centrado
pivote = (desde_gltf(puntos['epicondilo_femoral_lateral']) + desde_gltf(puntos['epicondilo_femoral_medial'])) / 2
c_rot = sum((creados['rotula'].data.vertices[i].co for i in range(len(creados['rotula'].data.vertices))), Vector()) / len(creados['rotula'].data.vertices)
arm_data = bpy.data.armatures.new('esqueleto')
arm = bpy.data.objects.new('esqueleto', arm_data); nueva.objects.link(arm)
bpy.context.view_layer.objects.active = arm
for o in bpy.context.scene.objects: o.select_set(False)
arm.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
huesos_esq = {}
for s, cabeza, cola in (('femur', pivote, pivote + Vector((0, 0, 0.05))), ('tibia', pivote, pivote - Vector((0, 0, 0.05))),
                        ('rotula', c_rot, c_rot + Vector((0, 0, 0.02))),
                        *((m, pivote, pivote - Vector((0, 0, 0.05))) for m in CADENA[1:-1])):
    b = arm_data.edit_bones.new('seg_' + s); b.head = cabeza; b.tail = cola; huesos_esq[s] = b
for s in ['tibia', 'rotula', *CADENA[1:-1]]: huesos_esq[s].parent = huesos_esq['femur']
bpy.ops.object.mode_set(mode='OBJECT')
# Árboles de distancia de cada segmento (la tibia con el peroné)
arb_seg = {}
for s, ids in SEGMENTOS.items():
    bs = bmesh.new()
    for id_ in ids: bs.from_mesh(creados[id_].data)
    arb_seg[s] = BVHTree.FromBMesh(bs); bs.free()
def pesos_vertice(co):
    d = {s: a.find_nearest(co, 1.0)[3] * 1000 for s, a in arb_seg.items()}
    dmin = min(d.values())
    w = {s: max(0.0, 1 - (x - dmin) / BANDA) ** 2 / (x + 1.0) ** POTENCIA for s, x in d.items()}
    t = sum(w.values())
    return {s: x / t for s, x in w.items()}
# Pesos suavizados en el espacio (usuario, 2026-11-29: ruido en la cara medial y el hueco poplíteo). El peso
# por distancia al hueso cambia con la profundidad, así que dos capas vecinas (fascia, isquiotibiales, gemelo)
# a pocos mm se movían distinto en la flexión y se atravesaban (manchas de la cara de corte). Cada vértice con
# piel toma (lejos del hueso, ver ANCLA_MM) la media gaussiana (sigma SUAVE_MM) de los pesos crudos de todo lo que hay a menos de 2·sigma, de
# todas las piezas; los vértices de las rígidas entran como anclas con su segmento al 100 %, para que lo pegado
# a un hueso siga con él. Se promedia en una rejilla de VOXEL_MM para que sea rápido.
SUAVE_MM, VOXEL_MM = 22.0, 3.0
# Lo pegado al hueso no se suaviza (sus inserciones siguen con él): hasta ANCLA_MM[0] del hueso más cercano, el
# peso por distancia; desde ANCLA_MM[1], el suavizado entero; en medio, la mezcla lineal. Medido (2026-11-29) con
# la cara de corte pintada de verde en 18 vistas a 58°, 100° y 140°: los píxeles de pliegue bajaron a una cuarta
# parte con sigma 22 mm, y el informe «Pegado al hueso» de abajo vigila que las inserciones no se despeguen.
ANCLA_MM = (2.0, 10.0)
# Campo angular en la cara posterolateral (usuario, 2026-12-03: a 120–140° se abría por fuera una ventana entre
# el bíceps femoral largo y la cintilla iliotibial por la que asomaban el cóndilo y la cápsula). La causa: alrededor
# del eje de flexión, el peso de la tibia de la fascia lata, la crural y el bíceps pasaba de ~0,2 a ~0,9 en unos
# 45°. Si un vértice gira θ·s (s = su peso de tibia) y s cambia con el ángulo φ alrededor del eje, la superficie se
# da la vuelta cuando dφ'/dφ = 1 − θ·ds/dφ < 0: a 140° de flexión, cualquier transición más estrecha que ~140°. Así
# que en esa cara s se lleva hacia una recta en φ que va de 0 (a ANGULAR_PHI[0]° del muslo) a 1 (a
# ANGULAR_PHI[1]°, la pierna; tibia y peroné quedan desde 149° en ese sector, así que lo pegado a ellos sigue con
# su hueso), 145° de ancho: a 140° se comprime pero no se da la vuelta. Para que las capas no se separen, el peso de
# la mezcla (k) depende de dónde está el vértice, no de su profundidad: del sector alrededor del eje largo del
# miembro (ψ: meseta en ANGULAR_SECTOR, cae en 30° a cada lado; fuera, nada cambia: ni la cara medial, ni el centro
# del hueco poplíteo, que lleva el pliegue del visor) y de la altura respecto al eje (todo hasta
# ANGULAR_ALTURA_MM[0], nada desde [1]). Solo detrás del plano frontal del eje (delante, la flexión estira y no
# pliega). Lo pegado al fémur (ANGULAR_ANCLA_MM) se queda con él. Probado y descartado: en toda la cara posterior (la
# safena mayor se abombaba en la medial), con máscara mediolateral o con el anclaje de ANCLA_MM a todos los huesos
# (capas a distinta profundidad con pesos distintos: manchas rojas) y reducido cerca del eje (peor). Medido con el
# .glb (triángulos dados la vuelta a 140°): bíceps largo 244 → 79, fascia lata 51 → 19, crural 339 → 185, gemelo
# lateral 750 → 288, nervio peroneo común 341 → 204; la cara medial igual; «Pegado al hueso» sin cambios.
ANGULAR_PHI = (5.0, 150.0)
ANGULAR_SECTOR = (-150.0, -60.0)    # ψ en grados: 0 delante, −90 lateral, ±180 detrás (rodilla derecha)
ANGULAR_ALTURA_MM = (50.0, 110.0)
ANGULAR_ANCLA_MM = (2.0, 4.0)
# Dentro de la cápsula: no tocan las capas de fuera y con el campo se daban la vuelta (LCA 199 → 244 triángulos,
# geniculada media 0 → 506): se quedan con sus pesos.
ANGULAR_EXCLUIR = {'lca', 'lcp', 'geniculada_media'}
def _suave(x): x = min(1.0, max(0.0, x)); return x * x * (3 - 2 * x)
_eje_ang = (desde_gltf(puntos['epicondilo_femoral_medial']) - desde_gltf(puntos['epicondilo_femoral_lateral'])).normalized()
_arriba_ang = (Vector((0, 0, 1)) - _eje_ang * _eje_ang.z).normalized()
_delante_ang = _eje_ang.cross(_arriba_ang)        # hacia delante (−Y de Blender)
def peso_angular(co):
    """(k, s): cuánto se lleva el peso de tibia (entre fémur y tibia) hacia s, la recta en φ."""
    rel = co - pivote
    ax = rel.dot(_eje_ang); rad = rel - _eje_ang * ax
    phi = math.degrees(math.atan2(rad.dot(_delante_ang), rad.dot(_arriba_ang)))
    if phi >= 0: return 0.0, 0.0
    psi = math.degrees(math.atan2(rel.x, -rel.y))
    k = (_suave((psi - (ANGULAR_SECTOR[0] - 30)) / 30) * _suave(((ANGULAR_SECTOR[1] + 30) - psi) / 30) * _suave(-phi / 15)
         * _suave((ANGULAR_ALTURA_MM[1] - abs(rel.dot(_arriba_ang)) * 1000) / (ANGULAR_ALTURA_MM[1] - ANGULAR_ALTURA_MM[0])))
    return k, min(1.0, max(0.0, (-phi - ANGULAR_PHI[0]) / (ANGULAR_PHI[1] - ANGULAR_PHI[0])))
from mathutils.kdtree import KDTree
DIBUJADAS_6D = {'piel', 'grasa_subcutanea'}   # pesos en 6d, por nudo de la rejilla
# La grasa poplítea (5f) toma sus pesos del campo como las demás, pero no entra en él: así no cambia los de nadie.
NO_SUMAN = {'grasa_poplitea'}
celdas = {}
def sumar_celda(co, w):
    k = tuple(int(c * 1000 // VOXEL_MM) for c in co)
    c = celdas.setdefault(k, [Vector(), 0, {s: 0.0 for s in SEGMENTOS}])
    c[0] += co; c[1] += 1
    for s_, x in w.items(): c[2][s_] += x
crudos = {}
for id_, o in creados.items():
    if id_ in DIBUJADAS_6D: continue             # la piel y la grasa llevan sus pesos aparte (6d) y no cambian los de nadie
    s = rigida.get(id_)
    for v in o.data.vertices:
        w = {x: float(x == s) for x in SEGMENTOS} if s else pesos_vertice(v.co)
        if not s: crudos[(id_, v.index)] = w
        if id_ not in NO_SUMAN: sumar_celda(v.co, w)
lista_celdas = [(c[0] / c[1], c[1], c[2]) for c in celdas.values()]
arbol_celdas = KDTree(len(lista_celdas))
for i, (co, _, _) in enumerate(lista_celdas): arbol_celdas.insert(co, i)
arbol_celdas.balance()
def pesos_suaves(co):
    tot, acc = 0.0, {s: 0.0 for s in SEGMENTOS}
    for _, i, d in arbol_celdas.find_range(co, 2 * SUAVE_MM / 1000):
        _, n, w = lista_celdas[i]
        g = __import__('math').exp(-0.5 * (d * 1000 / SUAVE_MM) ** 2)
        tot += g * n
        for s_ in SEGMENTOS: acc[s_] += g * w[s_]
    return {s_: x / tot for s_, x in acc.items()} if tot else None
REVISAR_PESOS = []                               # (id, reparto medio por segmento) para el informe de abajo
PEGADOS = []                                     # peso de su hueso en lo que está a <2 mm de él (revisión)
ANGULARES = []                                   # k de los vértices que toca el campo angular (revisión)
DEBAJO = {}                                      # pesos (fémur, tibia, rótula) de cada vértice, para la piel (6d)
for id_, o in sorted(creados.items()):
    if id_ in DIBUJADAS_6D: continue
    s = rigida.get(id_)
    if s: DEBAJO[id_] = np.tile([float(s == 'femur'), float(s == 'tibia'), float(s == 'rotula')], (len(o.data.vertices), 1))
    if s == 'femur': continue
    if s:
        # Rígida de la tibia o la rótula: cuelga de su hueso sin moverse de sitio (la matriz inversa del padre
        # deshace la posición de la cola del hueso, que es de donde cuelga un hijo de hueso en Blender).
        pb = arm.pose.bones['seg_' + s]
        o.parent = arm; o.parent_type = 'BONE'; o.parent_bone = 'seg_' + s
        o.matrix_parent_inverse = (arm.matrix_world @ pb.matrix @ __import__('mathutils').Matrix.Translation((0, pb.length, 0))).inverted()
        continue
    grupos = {s: o.vertex_groups.new(name='seg_' + s) for s in ['rotula', *CADENA]}
    suma_seg = {s: 0.0 for s in SEGMENTOS}
    DEBAJO[id_] = np.zeros((len(o.data.vertices), 3))
    for v in o.data.vertices:
        crudo, suave = crudos[(id_, v.index)], pesos_suaves(v.co)
        d_ = {s_: a_.find_nearest(v.co, 1.0)[3] * 1000 for s_, a_ in arb_seg.items()}
        s0 = min(d_, key=d_.get)
        t = 0.0 if suave is None else min(1.0, max(0.0, (d_[s0] - ANCLA_MM[0]) / (ANCLA_MM[1] - ANCLA_MM[0])))
        w = {s_: (1 - t) * crudo[s_] + t * suave[s_] for s_ in SEGMENTOS}
        ka, sa = (0.0, 0.0) if id_ in ANGULAR_EXCLUIR else peso_angular(v.co)
        if s0 == 'femur': ka *= _suave((d_[s0] - ANGULAR_ANCLA_MM[0]) / (ANGULAR_ANCLA_MM[1] - ANGULAR_ANCLA_MM[0]))   # lo pegado al fémur, con él
        if ka > 0:
            ft = w['femur'] + w['tibia']
            st = (1 - ka) * (w['tibia'] / ft if ft > 0 else 0) + ka * sa
            w['tibia'], w['femur'] = ft * st, ft * (1 - st)
            ANGULARES.append(ka)
        if d_[s0] < 2: PEGADOS.append(w[s0])
        for s, x in en_cadena(w).items():
            if x >= 0.004: grupos[s].add([v.index], x, 'REPLACE')
        for s, x in w.items(): suma_seg[s] += x
        DEBAJO[id_][v.index] = (w['femur'], w['tibia'], w['rotula'])
    o.parent = arm
    mod = o.modifiers.new('esqueleto', 'ARMATURE'); mod.object = arm
    n = len(o.data.vertices)
    REVISAR_PESOS.append((id_, {s: round(x / n, 2) for s, x in suma_seg.items()}))
# 6d. Pesos de la piel (5e). Una sola lámina, así que no tiene el problema de las capas que se atraviesan entre sí; lo
# que importa es que no deje asomar nada de lo que cubre. Tres pasos:
#   1. Cada vértice toma el peso de lo que tiene justo debajo (el punto más cercano de cualquier otra pieza, con sus
#      pesos ya hechos arriba, interpolados en el triángulo), y se suaviza sobre la lámina (PIEL_SUAVE_TIBIA vueltas del
#      laplaciano de la rejilla para el peso de tibia, PIEL_SUAVE_ROTULA para el de la rótula).
#   2. Ajuste del peso de tibia: en la flexión de 20° a 140° (bisagra en el eje transepicondíleo como el visor; la
#      rótula, solo su basculación de Nha 2008), y con el pliegue del hueco poplíteo del visor (PLIEGUE en
#      entrena-3d.js), cada vértice mira, para 41 pesos posibles, cuánto queda por fuera de todo lo que hay a menos de
#      PIEL_AJUSTE_MM en la peor pose (su holgura). Luego elige, a la vez que sus vecinos (modos condicionales iterados,
#      PIEL_ITERAR vueltas), el peso con más holgura hasta PIEL_HOLGURA_OBJ_MM, penalizando PIEL_NEGATIVA veces más la
#      holgura negativa (algo asoma), y con un coste por alejarse del peso de debajo (PIEL_LAMBDA, mm por unidad de
#      peso) y de la media de sus vecinos (PIEL_LAMBDA_VECINOS): así solo cambia donde algo asomaba y sin escalones.
#   3. Otro suavizado corto (PIEL_SUAVE_FINAL) y lo de menos de 0,01 o más de 0,99, a 0 o 1: lejos de la rodilla,
#      exactamente con su hueso.
# Probado y descartado (2026-12-03): un campo solo angular alrededor del eje, de 140° o más de ancho, como pedía la
# condición 1 − θ·ds/dφ > 0. En la cara de detrás del miembro no cabe: entre lo más alto del muslo (φ ≈ −18°) y lo más
# bajo de la pierna (φ ≈ −156°) hay 138°, así que a 140° se da la vuelta igual, y además la piel giraba más que el muslo
# que cubre y se metía en él (asomaban los isquiotibiales). Con los pesos de debajo sin ajustar asomaban la fascia
# crural y la safena mayor en la cara medial por debajo de la rodilla, y el cóndilo tibial medial a 92°.
PIEL_SUAVE_TIBIA, PIEL_SUAVE_ROTULA, PIEL_SUAVE_FINAL = 20, 40, 3
PIEL_AJUSTE_MM, PIEL_HOLGURA_OBJ_MM, PIEL_NEGATIVA, PIEL_LAMBDA, PIEL_LAMBDA_VECINOS, PIEL_ITERAR = 35.0, 2.0, 8.0, 4.0, 100.0, 30
PIEL_POSES = [20, 40, 60, 80, 92, 100, 120, 130, 140]
# Basculación de la rótula en la flexión (data/movimientos3d.js, Nha 2008): grados de rótula por grado de tibia, por
# tramos; quieta pasados los 135°. Su acercamiento a la escotadura (Rajagopal 2016) no se usa aquí: la mete hacia dentro.
NHA = [(0, 30, 0.4533), (30, 90, 0.74), (90, 135, 0.6378)]
def rotula_grados(t): return sum(f * max(0.0, min(t, b) - a) for a, b, f in NHA)
pie = creados['piel']
ids_debajo = [id_ for id_ in creados if id_ not in DIBUJADAS_6D]
Vd = np.concatenate([np.array([v.co[:] for v in creados[id_].data.vertices]) for id_ in ids_debajo])
Wd = np.concatenate([DEBAJO[id_] for id_ in ids_debajo])                      # (n, 3): fémur, tibia, rótula
con_pliegue = np.concatenate([np.full(len(creados[id_].data.vertices), id_ not in rigida) for id_ in ids_debajo])
caras, ini = [], 0
for id_ in ids_debajo:
    caras += [tuple(ini + i for i in p.vertices) for p in creados[id_].data.polygons]; ini += len(creados[id_].data.vertices)
arbol_debajo = BVHTree.FromPolygons([tuple(x) for x in Vd], caras)
Vp_ = np.array([v.co[:] for v in pie.data.vertices]); Np_ = np.array([v.normal[:] for v in pie.data.vertices])
s_piel = np.zeros(len(Vp_)); r_piel = np.zeros(len(Vp_))
for i, x in enumerate(Vp_):
    loc, _, fi, _ = arbol_debajo.find_nearest(Vector(x))
    idx = caras[fi]; A = Vd[list(idx)]; L = np.array(loc[:])
    if len(idx) == 3:
        v0, v1, v2 = A[1] - A[0], A[2] - A[0], L - A[0]
        d00, d01, d11, d20, d21 = v0 @ v0, v0 @ v1, v1 @ v1, v2 @ v0, v2 @ v1
        den = d00 * d11 - d01 * d01 or 1e-12
        wb = (d11 * d20 - d01 * d21) / den; wc = (d00 * d21 - d01 * d20) / den
        w3 = np.clip([1 - wb - wc, wb, wc], 0, 1); w3 /= w3.sum()
    else:
        w3 = np.zeros(len(idx)); w3[np.argmin(np.linalg.norm(A - L, axis=1))] = 1
    f_, t_, r_ = w3 @ Wd[list(idx)]
    r_piel[i] = r_; s_piel[i] = t_ / (f_ + t_) if f_ + t_ > 0 else 0
rej = lambda x: x.reshape(PIEL_ANILLOS, PIEL_LADOS)
s_piel, r_piel = rej(s_piel), rej(r_piel)
for _ in range(PIEL_SUAVE_TIBIA): s_piel = lap_rejilla(s_piel)
for _ in range(PIEL_SUAVE_ROTULA): r_piel = lap_rejilla(r_piel)
s_piel, r_piel = s_piel.ravel(), r_piel.ravel()
# Poses (en el sistema de Blender, ya centrado): matrices 4×4 de fémur, intermedios, tibia y rótula.
from mathutils import Matrix
def giro(grados):
    return Matrix.Translation(pivote) @ Matrix.Rotation(math.radians(grados), 4, _eje_ang) @ Matrix.Translation(-pivote)
NOMBRES_CAD = ['femur', 'medio_25', 'medio_50', 'medio_75', 'tibia', 'rotula']
FRAC = {'femur': 0, 'medio_25': 0.25, 'medio_50': 0.5, 'medio_75': 0.75, 'tibia': 1}
def cadena(s, r):
    """Pesos (n, 6) en NOMBRES_CAD, como en_cadena()."""
    W = np.zeros((len(s), 6)); x = s * 4; k = np.minimum(x.astype(int), 3); f = x - k
    for q in range(4):
        m = k == q; W[m, q] += ((1 - r) * (1 - f))[m]; W[m, q + 1] += ((1 - r) * f)[m]
    W[:, 5] += r; return W
def pliegue_np(v, a_tib, t, activo):
    # El de entrena-3d.js (PLIEGUE): solo detrás de la rodilla, desde 30° y entero desde 45° (entra suave).
    if t <= 30: return v
    rampa = min(1.0, (t - 30) / 15); activo = activo * rampa * rampa * (3 - 2 * rampa)
    R3 = np.array(giro(t).to_3x3()); muslo = np.array([0, 0, 1.0]); pierna = R3 @ np.array([0, 0, -1.0])
    e = np.array(_eje_ang[:]); p0 = np.array(pivote[:])
    at = muslo + pierna; at -= e * (at @ e); at /= np.linalg.norm(at)
    n = np.cross(e, at); n /= np.linalg.norm(n)
    if n @ muslo < 0: n = -n
    lado = 1 - 2 * a_tib; tt = np.clip((v @ at - at @ p0 + 0.03) / 0.03, 0, 1)
    k = np.abs(lado) * tt * tt * (3 - 2 * tt) * activo
    sg = np.sign(lado); d = (v @ n - n @ p0) * sg; x = d / 0.005
    e_ = np.where(x >= 1, d, 0.005 * np.exp(np.minimum(x, 1) - 1))
    return v + n[None] * (sg * (e_ - d) * k)[:, None]
POSE = []
ft = Wd[:, 0] + Wd[:, 1]
Wcad_d = cadena(np.where(ft > 0, Wd[:, 1] / np.maximum(ft, 1e-9), 0), Wd[:, 2])
a_tib_d = Wcad_d[:, :5] @ np.array([0, 0.25, 0.5, 0.75, 1])
for t in PIEL_POSES:
    Ms = np.stack([np.array((giro(FRAC[nm] * t) if nm != 'rotula' else giro(rotula_grados(t)))) for nm in NOMBRES_CAD])  # (6,4,4)
    q = np.einsum('nj,jab,nb->na', Wcad_d, Ms[:, :3, :3], Vd) + Wcad_d @ Ms[:, :3, 3]
    POSE.append((t, Ms, pliegue_np(q, a_tib_d, t, con_pliegue.astype(float))))
kd_debajo = KDTree(len(Vd))
for i, x in enumerate(Vd): kd_debajo.insert(Vector(x), i)
kd_debajo.balance()
SC = np.linspace(0, 1, 41)
holgura = np.full((len(Vp_), len(SC)), PIEL_HOLGURA_OBJ_MM)
for i in range(len(Vp_)):
    vec = kd_debajo.find_range(Vector(Vp_[i]), PIEL_AJUSTE_MM / 1000)
    if not vec: continue
    nb = np.array([k for _, k, _ in vec]); Wc = cadena(SC, np.full(len(SC), r_piel[i])); peor = np.full(len(SC), np.inf)
    for t, Ms, Q in POSE:
        Pc = Wc @ (np.einsum('jab,b->ja', Ms[:, :3, :3], Vp_[i]) + Ms[:, :3, 3])
        Pc = pliegue_np(Pc, SC * (1 - r_piel[i]), t, np.ones(len(SC)))
        Nc = Wc @ np.einsum('jab,b->ja', Ms[:, :3, :3], Np_[i]); Nc /= np.linalg.norm(Nc, axis=1, keepdims=True)
        peor = np.minimum(peor, np.einsum('kna,ka->kn', Pc[:, None, :] - Q[nb][None], Nc).min(1))
    holgura[i] = peor * 1000
s_debajo = s_piel.copy(); s_aj = s_piel.copy()
for _ in range(PIEL_ITERAR):
    vecinos = lap_rejilla(rej(s_aj)).ravel()
    nota = (np.minimum(holgura, PIEL_HOLGURA_OBJ_MM) + PIEL_NEGATIVA * np.minimum(holgura, 0)
            - PIEL_LAMBDA * np.abs(SC[None] - s_debajo[:, None]) - PIEL_LAMBDA_VECINOS * np.abs(SC[None] - vecinos[:, None]))
    s_aj = SC[nota.argmax(1)]
cambiados = int((np.abs(s_aj - s_debajo) > 0.03).sum())
s_piel = rej(s_aj)
for _ in range(PIEL_SUAVE_FINAL): s_piel = lap_rejilla(s_piel)
s_piel = np.clip(s_piel.ravel(), 0, 1); r_piel = np.clip(r_piel, 0, 1)
s_piel[s_piel < 0.01] = 0; s_piel[s_piel > 0.99] = 1; r_piel[r_piel < 0.01] = 0
grupos = {s: pie.vertex_groups.new(name='seg_' + s) for s in ['rotula', *CADENA]}
suma_seg = {s: 0.0 for s in SEGMENTOS}
for i in range(len(Vp_)):
    w = {'femur': (1 - r_piel[i]) * (1 - s_piel[i]), 'tibia': (1 - r_piel[i]) * s_piel[i], 'rotula': r_piel[i]}
    for s, x in en_cadena(w).items():
        if x >= 0.004: grupos[s].add([i], x, 'REPLACE')
    for s, x in w.items(): suma_seg[s] += x
pie.parent = arm
mod = pie.modifiers.new('esqueleto', 'ARMATURE'); mod.object = arm
REVISAR_PESOS.append(('piel', {s: round(x / len(Vp_), 2) for s, x in suma_seg.items()}))
# La grasa (5e'): cada vértice, el peso de su nudo (dentro y fuera, el mismo), así cada corte gira entero con la piel.
gra = creados['grasa_subcutanea']; n_nudos = len(Vp_)
assert len(gra.data.vertices) == 2 * n_nudos, 'la grasa no tiene un vértice por nudo dentro y otro fuera'
grupos = {s: gra.vertex_groups.new(name='seg_' + s) for s in ['rotula', *CADENA]}
for j in range(2 * n_nudos):
    i = j % n_nudos
    w = {'femur': (1 - r_piel[i]) * (1 - s_piel[i]), 'tibia': (1 - r_piel[i]) * s_piel[i], 'rotula': r_piel[i]}
    for s, x in en_cadena(w).items():
        if x >= 0.004: grupos[s].add([j], x, 'REPLACE')
gra.parent = arm
mod = gra.modifiers.new('esqueleto', 'ARMATURE'); mod.object = arm
REVISAR_PESOS.append(('grasa_subcutanea', REVISAR_PESOS[-1][1]))
neg = holgura[np.arange(len(Vp_)), np.rint(s_debajo * 40).astype(int)] < 0
print(f'Piel, pesos: ajustados {cambiados} de {len(Vp_)} vértices; con el peso de debajo, {int(neg.sum())} asomaban algo en alguna pose')
# Revisión de los pesos (para leerla antes de dar por buena una exportación): reparto medio de cada pieza que
# cruza. Una pieza que va casi entera con un segmento quizá deba ir en RIGIDAS; una que reparte con la rótula
# sin tocarla, revisarla.
PEGADOS.sort()
print(f'Pegado al hueso (<2 mm, {len(PEGADOS)} vértices): peso de su hueso, mediana {PEGADOS[len(PEGADOS)//2]:.2f}, '
      f'p10 {PEGADOS[len(PEGADOS)//10]:.2f}, por debajo de 0,8: {sum(x < 0.8 for x in PEGADOS) / max(1, len(PEGADOS)):.1%}')
print(f'Campo angular posterolateral: {len(ANGULARES)} vértices, {sum(k > 0.5 for k in ANGULARES)} con k > 0,5')
print('Pesos (reparto medio fémur / tibia / rótula):')
for id_, r in REVISAR_PESOS: print(f"  {id_:34s} {r['femur']:.2f} {r['tibia']:.2f} {r['rotula']:.2f}")
tot_rig = sum(1 for id_ in creados if id_ in rigida)
print(f'Esqueleto: {tot_rig} piezas rígidas, {len(REVISAR_PESOS)} con piel')

# 7. Exportar
for o in bpy.context.scene.objects: o.select_set(False)
for o in creados.values(): o.select_set(True)
arm.select_set(True)
salida = os.path.join(REPO, 'modelos', 'rodilla.glb')
os.makedirs(os.path.dirname(salida), exist_ok=True)
import tempfile
sin_comprimir = os.path.join(tempfile.mkdtemp(), 'rodilla-sin-comprimir.glb')   # 7c lo comprime en `salida`
bpy.ops.export_scene.gltf(filepath=sin_comprimir, export_format='GLB', use_selection=True,
                          export_apply=True, export_materials='NONE', export_texcoords=False,
                          export_normals=True, export_yup=True, export_draco_mesh_compression_enable=False)
# 7b. Pesos en 8 bits: el exportador de glTF los escribe como float (16 bytes por vértice); glTF admite
# WEIGHTS_0 en UNSIGNED_BYTE normalizado (4 bytes), y three.js los lee igual. Se reescribe el bloque binario
# del .glb con esos datos (cada peso redondeado a 1/255 y el mayor ajustado para que sumen 1). Así la piel
# añade unos 0,4 MB en vez de 1,2 MB.
import struct
def pesos_8bits(ruta):
    b = open(ruta, 'rb').read()
    lj = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + lj])
    bin0 = 20 + lj + 8; datos = b[bin0:bin0 + struct.unpack('<I', b[20 + lj:24 + lj])[0]]
    pesos = {p['attributes']['WEIGHTS_0'] for m in j['meshes'] for p in m['primitives'] if 'WEIGHTS_0' in p['attributes']}
    vistas = [bytes(datos[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]) for v in j['bufferViews']]
    for i in pesos:
        a = j['accessors'][i]; assert a['componentType'] == 5126 and not a.get('byteOffset')
        v = j['bufferViews'][a['bufferView']]; assert not v.get('byteStride')
        f = struct.unpack(f"<{a['count'] * 4}f", vistas[a['bufferView']])
        out = bytearray()
        for k in range(a['count']):
            q = [round(x * 255) for x in f[4 * k:4 * k + 4]]
            q[q.index(max(q))] += 255 - sum(q)
            out += bytes(q)
        vistas[a['bufferView']] = bytes(out)
        a['componentType'] = 5121; a['normalized'] = True
        a.pop('min', None); a.pop('max', None)
    nuevo = bytearray()
    for v, d in zip(j['bufferViews'], vistas):
        while len(nuevo) % 4: nuevo += b'\0'
        v['byteOffset'] = len(nuevo); v['byteLength'] = len(d); nuevo += d
    while len(nuevo) % 4: nuevo += b'\0'
    j['buffers'][0]['byteLength'] = len(nuevo)
    js = json.dumps(j, separators=(',', ':')).encode()
    while len(js) % 4: js += b' '
    total = 12 + 8 + len(js) + 8 + len(nuevo)
    with open(ruta, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, total)); f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
        f.write(struct.pack('<II', len(nuevo), 0x004E4942)); f.write(nuevo)
pesos_8bits(sin_comprimir)
# 7c. Compresión meshopt (EXT_meshopt_compression, posiciones sin cuantizar, normales en 8 bits):
# 3,49 → 0,83 MB sin cambiar mallas, nombres ni pesos (docs/entrena-3d.md, «Modelo comprimido»).
# Necesita node y npx (gltfpack con versión fija, en tools/modelo-3d/comprimir.mjs).
import subprocess
# 7b2. Formas intermedias de los tendones que se doblan (piloto: semimembranoso; tools/modelo-3d/envolventes.mjs,
# docs/entrena-3d.md, «Tendones que se doblan»), sobre el .glb sin comprimir.
con_formas = os.path.join(os.path.dirname(sin_comprimir), 'rodilla-con-formas.glb')
# 7a. Cuádriceps cortado en la rótula y músculos fuera del hueso (tools/modelo-3d/ajustes.mjs)
ajustado = os.path.join(os.path.dirname(sin_comprimir), 'rodilla-ajustada.glb')
subprocess.run(['node', os.path.join(REPO, 'tools', 'modelo-3d', 'ajustes.mjs'), sin_comprimir, ajustado], check=True)
# 7a2. Cartílago articular (tools/modelo-3d/cartilago.mjs, docs/entrena-3d.md, «Cartílago articular»)
con_cartilago = os.path.join(os.path.dirname(sin_comprimir), 'rodilla-con-cartilago.glb')
subprocess.run(['node', os.path.join(REPO, 'tools', 'modelo-3d', 'cartilago.mjs'), ajustado, con_cartilago], check=True)
subprocess.run(['node', os.path.join(REPO, 'tools', 'modelo-3d', 'envolventes.mjs'), con_cartilago, con_formas], check=True)
# 7b3. Arterias y venas huecas en sus cortes: cada tapa pasa a ser un anillo (tools/modelo-3d/vasos-huecos.mjs,
# docs/entrena-3d.md, «Vasos huecos en los cortes»).
huecos = os.path.join(os.path.dirname(sin_comprimir), 'rodilla-vasos-huecos.glb')
subprocess.run(['node', os.path.join(REPO, 'tools', 'modelo-3d', 'vasos-huecos.mjs'), con_formas, huecos], check=True)
subprocess.run(['node', os.path.join(REPO, 'tools', 'modelo-3d', 'comprimir.mjs'), huecos, salida], check=True)
json.dump(puntos, open(os.path.join(REPO, 'modelos', 'rodilla-puntos.json'), 'w'), indent=1)
json.dump(inserciones, open(os.path.join(REPO, 'modelos', 'rodilla-inserciones.json'), 'w'), indent=1)
tot = sum(len(o.data.polygons) for o in creados.values())
print(f'OK {len(creados)} piezas, {tot} triángulos, {os.path.getsize(salida)/1e6:.2f} MB')
