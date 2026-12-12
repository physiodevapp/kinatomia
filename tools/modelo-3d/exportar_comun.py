# ============================================================
# kinatomia · TOOLS/MODELO-3D/EXPORTAR_COMUN.PY
# Lo que comparten los exportadores de cada región (exportar.py: rodilla; exportar_hombro.py: hombro). No lo carga
# la app. Son las mismas funciones que tenía exportar.py, sin cambios: la rodilla sale byte a byte igual
# (comprobado al separarlas, 2026-12-12).
# ============================================================

import bpy, bmesh, json, struct


def malla_mundo(obj, dg):
    # Malla de un objeto con sus modificadores aplicados (los nervios y vasos de Z-Anatomy son curvas con grosor) y en
    # coordenadas del mundo.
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


# 7b. Pesos en 8 bits: el exportador de glTF los escribe como float (16 bytes por vértice); glTF admite
# WEIGHTS_0 en UNSIGNED_BYTE normalizado (4 bytes), y three.js los lee igual. Se reescribe el bloque binario
# del .glb con esos datos (cada peso redondeado a 1/255 y el mayor ajustado para que sumen 1). Así la piel
# añade unos 0,4 MB en vez de 1,2 MB. Sin pesos (un modelo sin esqueleto), el .glb no cambia de contenido.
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


# 5c. Meter bajo la fascia (paso 5c de la rodilla; generalizado por región para el hombro, 2026-12-12). Z-Anatomy
# dibuja los músculos pegados a la fascia y en algunos puntos por fuera, y a través de la fascia translúcida se ven
# manchas. Cada vértice de las piezas de `bajo` que queda por fuera de la fascia o a menos de `bajo_mm` por dentro se
# mueve a `bajo_mm` por dentro, a lo largo de la normal de la fascia (árbol BVH de todas las de `fascias` juntas,
# buscando hasta `radio`). No se toca la fascia. Lo que cambia por región:
#   · fuera_de(loc, nf): la normal de la fascia orientada hacia fuera en ese punto, o None para no tocarlo (rodilla:
#     desde el eje del miembro; hombro: la normal de Z-Anatomy, que ya mira hacia fuera).
#   · Como en la rodilla, solo se mueve la cara de fuera del músculo (su normal, a menos de 60° de la de la fascia).
#     Con `tambien_fuera`, también cualquier vértice que ya esté por fuera de la fascia, mire adonde mire (en el
#     hombro, el músculo envuelve el borde de la fascia en algunos sitios).
#   · lateral: si se da, no se mueve un vértice que queda más allá del borde de la fascia (no hay fascia que
#     atravesar): su punto más cercano está en una arista de borde y se aparta de la normal más de `lateral`.
#   · hueso(p) → bool: si se da, no se mueve un vértice a un punto dentro de un hueso (se cuenta y se devuelve).
#   · pasadas: vueltas (al moverse, el punto más cercano de la fascia puede ser otro).
# Devuelve (vértices distintos movidos, [(id, índice) de los que no se movieron por caer en hueso]).
def en_borde(cara, p):
    # p está en una arista de borde de la cara
    from mathutils.geometry import intersect_point_line
    for e in cara.edges:
        if not e.is_boundary: continue
        q, t = intersect_point_line(p, e.verts[0].co, e.verts[1].co)
        if 0 <= t <= 1 and (q - p).length < 1e-7: return True
        if min((p - e.verts[0].co).length, (p - e.verts[1].co).length) < 1e-7: return True
    return False


def bajo_fascia(creados, fascias, bajo, fuera_de, bajo_mm=0.0015, radio=0.008, tambien_fuera=False, lateral=None,
                hueso=None, pasadas=1):
    from mathutils.bvhtree import BVHTree
    bmf = bmesh.new()
    for id_ in fascias: bmf.from_mesh(creados[id_].data)
    bmf.normal_update(); bmf.faces.ensure_lookup_table()
    arbol = BVHTree.FromBMesh(bmf)
    movidos, en_hueso = set(), {}
    for _ in range(pasadas):
        for id_ in bajo:
            me = creados[id_].data
            for v in me.vertices:
                loc, nf, cara, d = arbol.find_nearest(v.co, radio)
                if loc is None: continue
                fuera = fuera_de(loc, nf)
                if fuera is None: continue
                if v.normal.dot(fuera) < 0.5 and not (tambien_fuera and (v.co - loc).dot(fuera) > 0): continue
                if (v.co - loc).dot(fuera) > -bajo_mm:
                    if lateral is not None and en_borde(bmf.faces[cara], loc) and \
                            ((v.co - loc) - fuera * (v.co - loc).dot(fuera)).length > lateral: continue
                    p = loc - fuera * bajo_mm
                    if hueso is not None and hueso(p):
                        if (id_, v.index) not in movidos: en_hueso[(id_, v.index)] = 1
                        continue
                    v.co = p; movidos.add((id_, v.index)); en_hueso.pop((id_, v.index), None)
            me.update()
    bmf.free()
    return len(movidos), sorted(en_hueso)
