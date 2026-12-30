# ============================================================
# kinatomia · TOOLS/ARTEFACTO-VISOR.PY
# Copia de prueba autocontenida del visor (hombro, modo explorar) para publicarla como artefacto privado de
# claude.ai y revisarla en el móvil cuando el repositorio es privado y no hay vista previa publicada.
# No la carga ninguna página ni se despliega; el repositorio no cambia.
#
#   python3 tools/artefacto-visor.py <carpeta de salida> [hombro|rodilla]
#
# Escribe en <carpeta>: index.html y los módulos que importa (siguiendo los import), la hoja, los datos del modelo y
# <carpeta>/mapa.json (la lista para el campo `files` de la herramienta Artifact, con `root` = <carpeta> y
# `file_path` = <carpeta>/index.html). Cambios solo en la copia, porque claude.ai no sirve .glb ni deja leer «data:»:
#   1. El modelo va como texto en base64 (modelos/<región>-glb.txt) y data/modelo3d.js apunta a él.
#   2. entrena-3d.js lo descarga como texto y se lo pasa a GLTFLoader.parse() (con el decodificador meshopt).
#   3. index.html fija la región (el artefacto no tiene ?region=) y añade arriba la lista de comprobación.
# Si una sustitución deja de encontrar su texto, el script falla: revisa la línea y actualiza el script.
# ============================================================

import base64, json, os, re, shutil, sys

REPO = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
if len(sys.argv) < 2: sys.exit('Uso: python3 tools/artefacto-visor.py <carpeta> [hombro|rodilla]')
SALIDA = os.path.abspath(sys.argv[1])
REGION = sys.argv[2] if len(sys.argv) > 2 else 'hombro'
if REGION not in ('hombro', 'rodilla'): sys.exit('Región: hombro o rodilla')
JSON = [f'modelos/{REGION}-puntos.json', f'modelos/{REGION}-esqueleto.json'] if REGION == 'hombro' else [
    f'modelos/rodilla-{s}.json' for s in ('puntos', 'inserciones', 'pliegue', 'cruzados', 'colateral', 'meniscos')]
EXTRA = ['index.html', 'entrena-3d.css', 'modelos/LICENCIA.txt'] + JSON
IMPORT = re.compile(r"""(?:from|import)\s*\(?\s*['"](\.[^'"]+)['"]""")

# Lista de comprobación de lo que se revisa en el hombro (arriba de la página).
LISTA = """<details class="revisar" open>
  <summary>Qué revisar</summary>
  <ol>
    <li><b>Casquete de cartílago humeral:</b> su borde es criterio del modelo, sin fuente. ¿Cubre lo que debe de la cabeza?</li>
    <li><b>Cordones lateral y medial</b> (capa de nervios): el recorrido deja hueco con los troncos y no se unen a sus ramas.</li>
    <li><b>«Oreja» delante y arriba del cuello:</b> ¿se ve rara o sobra?</li>
    <li><b>Tórax:</b> ¿baja recto bajo las costillas?</li>
    <li><b>Músculos bajo la fascia (capa 3):</b> que no asome ninguno, sobre todo deltoides y brazo; 245 triángulos girados donde el músculo rodea el borde de la fascia.</li>
    <li><b>Movimiento (pasos 3 y 3b):</b> botón Movimiento → «Elevación (plano escapular, 34°)», de 14 a 130° (hasta 120° antes del paso 3e). ¿La escápula gira y bascula como esperas? Con «Hueso» y capa 9: no entra en las costillas (deslizamiento escapulotorácico: la clavícula gira y la escápula se aparta de la fuente lo mínimo, hasta 6,75° desde el paso 3d).</li>
    <li><b>Cápsula y fascia al elevar (paso 3b):</b> capa 8 (cápsula junto a la glenoides) y capa 3 (menos músculo asomando por la fascia), con las formas por ángulo. El troquíter roza el acromion desde ~75° (límite).</li>
    <li><b>Piel y axila al elevar:</b> capa 1 a 90–120°; lo que asoma en la axila sigue siendo un límite medido.</li>
    <li><b>Flexión y abducción (paso 3c):</b> Movimiento → «Flexión (plano de 75°)» o «Abducción (plano de 21°)», de 14 a 130° (datos in vivo de Henninger 2025, 20 hombros). Con «Hueso» y capa 9: ritmo de la escápula y la escápula sobre las costillas.</li>
    <li><b>Paso 3d:</b> los tres movimientos con Henninger 2025, en el plano medido en los sujetos (escápula 34°, flexión 75°, abducción 21°; va en el nombre). Las formas por ángulo se cargan aparte al entrar en el primer movimiento (unos segundos). Capa 3 en la flexión: el tríceps ya casi no asoma por la fascia braquial. En la abducción, el troquíter roza el acromion desde ~90° (como en el plano escapular).</li>
    <li><b>Paso 3e (cierre de las elevaciones):</b> el plano escapular llega a 130° (Henninger 2025, los 20 sujetos); a 125–130° el troquíter ya no roza el acromion. Límites aceptados: el troquíter en el plano escapular y la abducción (hasta tener fuente de la traslación de la cabeza), la axila (dorsal ancho por la fascia y la piel), el tríceps que queda en la flexión, la cápsula y el rodete junto a la glenoides.</li>
  </ol>
  <p>Capas 1–9, cartílago humeral y glenoideo y las 4 zonas nuevas se pueden abrir desde el propio visor. La lista con capturas y casillas está en el artifact «Revisión visor hombro».</p>
</details>
<style>
.revisar { padding: 12px 16px; border-radius: 14px; background: var(--v3-surface, #fff); font-size: .9rem; }
.revisar summary { font-weight: 600; cursor: pointer; }
.revisar ol { margin: 8px 0 4px; padding-left: 20px; } .revisar li { margin: 4px 0; } .revisar p { margin: 6px 0 0; color: var(--v3-text2, #4a5673); }
</style>
"""

def modulos(inicio):
    vistos, pila = set(), list(inicio)
    while pila:
        f = os.path.normpath(pila.pop())
        if f in vistos: continue
        vistos.add(f)
        if not f.endswith('.js') and not f.endswith('.html'): continue
        for m in IMPORT.findall(open(os.path.join(REPO, f), encoding='utf-8').read()):
            pila.append(os.path.join(os.path.dirname(f), m))
    return vistos

def sustituir(ruta, viejo, nuevo):
    s = open(ruta, encoding='utf-8').read()
    if viejo not in s: sys.exit(f'No encuentro «{viejo}» en {ruta}: actualiza tools/artefacto-visor.py')
    open(ruta, 'w', encoding='utf-8').write(s.replace(viejo, nuevo, 1))

shutil.rmtree(SALIDA, ignore_errors=True)
# index.html tiene el módulo en línea: sus import se siguen desde entrena-3d.js y data/ a mano.
for f in sorted(modulos(['entrena-3d.js', 'data/modelo3d.js', 'data/movimientos3d.js', 'lib/estado3d.js']) | set(EXTRA)):
    destino = os.path.join(SALIDA, f)
    os.makedirs(os.path.dirname(destino), exist_ok=True)
    shutil.copy(os.path.join(REPO, f), destino)
with open(os.path.join(SALIDA, 'modelos', f'{REGION}-glb.txt'), 'w') as t:
    t.write(base64.b64encode(open(os.path.join(REPO, 'modelos', f'{REGION}.glb'), 'rb').read()).decode())
sustituir(os.path.join(SALIDA, 'data', 'modelo3d.js'), f"archivo: 'modelos/{REGION}.glb'", f"archivo: 'modelos/{REGION}-glb.txt'")
if REGION == 'hombro':   # paso 3d: las formas por ángulo van aparte y se piden al entrar en un movimiento; igual, como texto
    with open(os.path.join(SALIDA, 'modelos', 'hombro-formas-glb.txt'), 'w') as t:
        t.write(base64.b64encode(open(os.path.join(REPO, 'modelos', 'hombro-formas.glb'), 'rb').read()).decode())
    sustituir(os.path.join(SALIDA, 'data', 'modelo3d.js'), "formas: 'modelos/hombro-formas.glb'", "formas: 'modelos/hombro-formas-glb.txt'")
    sustituir(os.path.join(SALIDA, 'entrena-3d.js'), "if (!r.ok) throw new Error('formas ' + r.status); return r.arrayBuffer(); })",
              "if (!r.ok) throw new Error('formas ' + r.status); return r.text(); }).then(t => Uint8Array.from(atob(t.trim()), c => c.charCodeAt(0)).buffer)")
sustituir(os.path.join(SALIDA, 'entrena-3d.js'), 'cargador().loadAsync(ruta(M.archivo))',
          "fetch(ruta(M.archivo)).then(r => { if (!r.ok) throw new Error('modelo ' + r.status); return r.text(); })"
          ".then(t => { const b = Uint8Array.from(atob(t.trim()), c => c.charCodeAt(0)); "
          "return new Promise((ok, ko) => cargador().parse(b.buffer, '', ok, ko)); })")
# derivado('-pliegue.json') etc. se calculan a partir de M.archivo: con el .txt apuntarían a archivos que no hay.
sustituir(os.path.join(SALIDA, 'entrena-3d.js'), "M.archivo.replace(/\\.glb$/, sufijo)", "M.archivo.replace(/-glb\\.txt$/, sufijo)")
html = os.path.join(SALIDA, 'index.html')
sustituir(html, "new URLSearchParams(location.search).get('region')", f"'{REGION}'")
if REGION == 'hombro':
    sustituir(html, '<main class="app">\n  <h1>', '<main class="app">\n  ' + LISTA + '  <h1>')
# claude.ai envuelve la página en su propio esqueleto: fuera doctype, html, head y body, y las metas de charset y viewport.
s = open(html, encoding='utf-8').read()
for patron in (r'<!doctype html>\s*', r'</?html[^>]*>\s*', r'</?head>\s*', r'</?body>\s*', r'<meta charset[^>]*>\s*',
               r'<meta name="viewport"[^>]*>\s*', r'<meta name="description"[^>]*>\s*', r'<link rel="preconnect"[^>]*>\s*'):
    s = re.sub(patron, '', s)
titulo = f'kinatomia {REGION}'
s = re.sub(r'<title>[^<]*</title>', f'<title>{titulo}</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n'
           f'<meta name="claude:search" content="Visor 3D de anatomía {'de la rodilla derecha' if REGION == 'rodilla' else 'del hombro derecho'}: capas de tejidos de la piel al hueso, cartílagos, nervios y zonas, y la elevación del brazo. '
           f'Se gira, se acerca y se toca cada pieza. Copia de revisión de kinatomia (modelo derivado de Z-Anatomy), con una lista de comprobación arriba.">', s, count=1)
open(html, 'w', encoding='utf-8').write(s)
mapa = {}
for raiz, _, archivos in os.walk(SALIDA):
    for a in archivos:
        r = os.path.relpath(os.path.join(raiz, a), SALIDA).replace(os.sep, '/')
        if r not in ('index.html', 'mapa.json'): mapa[r] = r
json.dump(mapa, open(os.path.join(SALIDA, 'mapa.json'), 'w'), indent=1, sort_keys=True)
total = sum(os.path.getsize(os.path.join(SALIDA, r)) for r in mapa)
print(f'{len(mapa)} archivos ({total / 1e6:.1f} MB) en {SALIDA}; lista para `files` en {SALIDA}/mapa.json')
