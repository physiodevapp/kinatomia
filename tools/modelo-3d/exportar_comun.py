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
