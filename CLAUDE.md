# CLAUDE.md

Guía para Claude Code (y para quien trabaje en este repositorio).

## Qué es

kinatomia es un visor 3D de anatomía con movimiento articular, en el navegador, sin compilación ni dependencias:
módulos ES, three.js copiado en `lib/vendor/three/` y un modelo `.glb` derivado de Z-Anatomy. Hoy, la rodilla derecha:
9 capas de tejidos, la flexión de 0 a 140° y 11 tests clínicos (Lachman, cajones, valgo y varo a 0 y 30°,
rotaciones, deslizamiento de la rótula), 9 de ellos también con la rodilla lesionada. Cada cifra del movimiento lleva
su fuente en el registro (`data/referencias.js`). En camino, el hombro derecho: exportado y abierto para explorar
(`index.html?region=hombro`, 151 piezas: 145 de Z-Anatomy y 6 dibujadas; desde el paso 3, con la elevación en el plano de la
escápula de 14 a 120° y su ritmo escapulohumeral in vivo (Kai 2016); desde el 3b, con el deslizamiento escapulotorácico, la
rotación axial del húmero de Kolz 2021 y formas por ángulo; desde el 3c, con la flexión y la abducción coronal de 14 a 130°,
con los datos crudos in vivo de Henninger 2025; desde el 3d, los tres movimientos con Henninger 2025 en el plano de elevación
medido en los sujetos (34, 75 y 21°, en su nombre) y las formas por ángulo aparte, en `hombro-formas.glb`, que el visor pide al
entrar en un movimiento; desde el 3e, el plano escapular también hasta 130° y el cierre de las elevaciones, con su tabla del criterio y
sus límites aceptados; desde el 4, las rotaciones con el brazo al lado (−60 a 40°) y a 82° de elevación en un plano de 13° (0 a 80°; en los extremos llegan menos sujetos, 15 como mínimo, y el visor lo dice: `hombro.sujetos`),
con Henninger 2025, y la cápsula y los ligamentos glenohumerales como bandas entre sus inserciones, sin colores por falta de fuente por
ángulo; `docs/hombro/inventario.md`).

Viene de «Entrena 3D» de physiq-assessment (trasladado de **physiq-assessment@4209bcc**, 2026-12-12; paso (a) de la
migración). Entrena lo usará desde aquí (paso (b)) y el registro de referencias de lo 3D se irá de PhysiQ (paso (c)).
Mientras tanto, el código del visor se mantiene **igual que en Entrena** salvo lo anotado en `docs/modelo-y-visor.md`,
«Paso (a): traslado a kinatomia», para que el diff de (b) y (c) sea trivial: por eso los archivos conservan su nombre
(`entrena-3d.js`, `entrena-3d.css`).

## Memoria de Kinema y coordinación con Codex

Instrucción permanente de Edu (23 dic 2026). Este proyecto forma parte de Kinema y su memoria común está en el repositorio privado `physiodevapp/kinema-workspace`.

- **Antes de empezar**, lee en su rama `main` `AGENTS.md`, `ESTADO.md`, `COORDINACION.md` y `educacion/kinatomia.md`. Si el repositorio no está en la sesión, añádelo con `add_repo` y permiso de escritura, o léelo con `gh api "repos/physiodevapp/kinema-workspace/contents/<archivo>?ref=main"`. Si no tienes acceso, díselo a Edu antes de seguir.
- **Al completar** una auditoría, investigación, revisión técnica, fase o decisión arquitectónica relevante, regístrala allí aunque la fase siga abierta, según «Registro y coordinación con Codex» de su `AGENTS.md`. Codex la consulta en GitHub.
- Esa memoria manda en prioridades, reparto y coordinación. Para el código de este repositorio mandan estas instrucciones.

## Estructura

| Archivo | Qué es |
|---|---|
| `index.html` | Página mínima: monta el visor en modo explorar con movimiento, sin juegos ni enlaces externos. La usan las herramientas, el smoke y la comparación con Entrena. `?region=hombro` abre el hombro (sin ella, la rodilla). Lo que se ve queda en la dirección, tras `#`. En la rodilla monta `salidas.js`. |
| `salidas.js`, `salidas.css` | Las dos salidas de la rodilla (Kinema 3B, paso 1), solo de la página y solo en la rodilla: «Dentro del músculo» incrusta BioKinema y «En el organismo» abre Radiostasis en otra pestaña, con sus avisos y sus fallos. Salen debajo del visor con un vientre del cuádriceps elegido y la rodilla doblada. El visor no las conoce y Entrena no las usa. Las direcciones de los destinos son un contrato: `docs/visor.md` de biokinema y los casos de Radiostasis. |
| `entrena-3d.js` | El visor: `montarVisor(raiz, region, opciones)` → `{ destruir, escena, test, lugar, … }`. Exporta también `THREE`, `ruta`, `CSS_VISOR`, `soporta3d`. |
| `entrena-3d.css` | Su hoja. Solo variables `--v3-*`, con valores por defecto (tema claro) en `:where(:root)`; la página que lo usa las asigna desde su tema. Sus reglas generales (botones, párrafos) van sin peso (`:where`). |
| `lib/modelo3d.js` | Lógica pura del visor: capas, sistemas, piezas visibles, ocultas, aislar, acierto de un toque, mallas del `.glb`. |
| `lib/movimiento3d.js` | Motor de movimiento puro: poses de los huesos, acoplamientos, alargamiento de ligamentos y su color, rango de un test con lesión, `problemasMovimiento()` (valida un movimiento contra el modelo y el registro). El hombro: `girosHombro()` (cadena tórax–clavícula–escápula–húmero con marcos de la ISB, ritmo de la escápula por tabla, contacto de la clavícula e intermedios de la piel). |
| `lib/estado3d.js` | El estado en la dirección (Kinema 3B, paso 1): el formato, versión 1, `escribirEstado()` y `leerEstado()`, que lo comprueba todo. Lo carga la página, no el visor. |
| `data/modelo3d.js` | Los modelos (`rodilla`, `hombro`): piezas (id = nombre de malla del `.glb`), capas (las de la rodilla, `CAPAS_3D`, o las del modelo, `capas`), sistemas, zonas, vistas, envolventes y crédito. `idsModelo(region)`: el contrato de ids. |
| `data/movimientos3d.js` | Movimientos y tests, con su fuente, marcas, lesión y freno secundario `limite` (opcional): un defecto del modelo que el visor dice en el pie y en la leyenda (hoy, el solape del troquíter con el acromion). |
| `data/referencias.js` | Registro de las referencias que citan los dos archivos de datos. |
| `modelos/` | `rodilla.glb` y sus JSON (puntos, inserciones, pliegue, cruzados, colateral, meniscos), `hombro.glb`, `hombro-formas.glb` (las formas por ángulo, aparte desde el paso 3d, con el SHA del `.glb` con el que casan), `hombro-puntos.json` y `hombro-esqueleto.json` (puntos del esqueleto y huella de las formas, con el SHA del `.glb`), y `LICENCIA.txt` (CC BY-SA 4.0). |
| `lib/vendor/three/` | three.js 0.186.1 y el decodificador meshopt, sin cambios salvo la importación de `three` (ver su `LEEME.md`). |
| `tools/modelo-3d/` | Exportador (Blender: `exportar.py`, la rodilla y el despacho por región; `exportar_hombro.py`, que llama a `hombro-dibujadas.mjs` para la piel, el subcutáneo, el cartílago, los cordones y las zonas sin rótulo, y a `hombro-esqueleto.mjs` para el esqueleto y los pesos; lo común en `exportar_comun.py`) y herramientas que regeneran el modelo y sus JSON; las que miden abren `index.html` en Playwright. Del hombro: `medir-hombro.mjs` (la medición), `criterio-hombro.mjs` (el «suficientemente bueno»), `hombro-contacto.mjs` (el deslizamiento escapulotorácico), `hombro-formas.mjs` (formas por ángulo), `kolz2021-axial.py` (la rotación axial de los datos de Kolz 2021), `henninger-ritmo.py` (el ritmo de la escápula y la rotación
axial de los tres movimientos y su plano medido, de los datos de Henninger 2025), `henninger-rotaciones.py` (las rotaciones de los mismos datos; paso 4), `hombro-bandas.mjs` (la cápsula y los ligamentos glenohumerales como bandas entre sus inserciones; paso 4), `separar-formas.mjs` (pasa las formas por ángulo del `.glb` comprimido a `hombro-formas.glb`, sin pérdida; paso 3d), `hombro-fascia-pesos.mjs` (la prueba descartada del paso 3e: la fascia braquial con los pesos de los músculos de debajo; no está en la cadena), `medir-carga.mjs` (la carga en un móvil emulado) y `capturas-hombro.mjs` (capturas del visor real). |
| `tests/` | Pruebas (abajo), `dom-shim.mjs` (DOM mínimo para Node), `servidor.mjs` (servidor estático), `comparar-entrena.mjs`, `fixtures/ids-modelo3d.json`. |
| `docs/modelo-y-visor.md` | Historia y decisiones del modelo, el motor y el visor (antes `docs/entrena-3d.md`). |
| `docs/medicion-flexion.md` | Medición de la flexión y criterio de cierre de la rodilla (antes `docs/entrena-3d-medicion-flexion.md`). |
| `docs/hombro/inventario.md` | Hombro: inventario de piezas (paso 1), las 11 decisiones aceptadas, la exportación (paso 2), lo dibujado (paso 2b), los músculos bajo la fascia (paso 2c), el movimiento (paso 3: criterio, herramienta, esqueleto, pesos y la primera elevación) y sus arreglos (paso 3b: deslizamiento, Kolz 2021, formas); la flexión y la abducción coronal (paso 3c: Henninger 2025); las formas aparte y los tres movimientos con Henninger 2025 en el plano medido (paso 3d); el plano escapular hasta 130°, la prueba de la fascia braquial con pesos (descartada) y el cierre de las elevaciones (paso 3e); las rotaciones, las bandas de la cápsula y el rodete con formas (paso 4). |

Todo lo que el visor carga (el `.glb`, los JSON, `LICENCIA.txt`, su CSS) se resuelve respecto a su propio módulo
(`RAIZ = new URL('./', import.meta.url)`), así que funciona igual copiado en otra carpeta (`vendor/kinatomia/`).

### Opciones de `montarVisor`

`ayuda`, `alCambiarAyuda(v)` (la línea de gestos; el visor no guarda nada), `movimientos` (lista de
`data/movimientos3d.js`), `panel` (panel lateral desde 1024 px en horizontal), `enlacesPieza(id) → [{ url, texto,
titulo?, idioma? }]` (enlaces de la ficha; el visor no conoce Kenhub), `textoMas` (título de «Más» en la ficha del
movimiento), `indice(id) → { n, html }`, `ver(clave)`, `verEnlace(clave)` e `historial` («Relacionado», que pone quien
lo usa), `estado` (`{ inicial, alCambiar(e) }`, apagada por defecto: guardar y recuperar capas, tejidos, piezas, movimiento
y cámara; añade `recuperar(e)`, `avisarEstado()` y `estadoActual()` a lo devuelto), y `juego` (modos con puntos: un toque pone una marca y llama a `juego.alTocar`). Detalle en el comentario
de `montarVisor()` en `entrena-3d.js`.

## Contrato de ids (API versionada)

Quien usa el visor cita piezas y zonas por su id (Entrena: los `lugar` de las hipótesis, `data/anatomia3d.js`, los
enlaces fijos). `idsModelo(region)` da `{ piezas, zonas }` en su orden y `tests/fixtures/ids-modelo3d.json` los fija:
cualquier cambio hace fallar `node tests/unit.js`.

- **Renombrar o quitar** un id de pieza o de zona es un cambio incompatible: **versión mayor**, con aviso a quien lo
  usa (Entrena) y la lista de lo que hay que cambiar allí.
- **Añadir** un id (al final) es una versión menor.
- Reordenar no rompe a nadie pero también cambia el fixture: hazlo solo a propósito.

Versión actual del contrato: **1.2.0** (rodilla: 93 piezas y 15 zonas; hombro, añadido en la 1.1.0 con 145 piezas y 21
zonas, y en la 1.2.0 con 6 piezas dibujadas y 4 zonas al final: 151 piezas y 25 zonas). Al cambiarlo, actualiza el
fixture y esta línea.

## Regenerar el modelo y los JSON derivados

El `.glb` sale de `Startup.blend` de Z-Anatomy con Blender como módulo de Python (ver la cabecera de
`tools/modelo-3d/exportar.py`):

```
python -m venv venv && venv/bin/pip install bpy==5.2.5
venv/bin/python tools/modelo-3d/exportar.py <Startup.blend> .     # necesita node y npx (paso 7c: compresión)
venv/bin/python tools/modelo-3d/exportar.py <Startup.blend> . hombro   # el hombro: modelos/hombro.glb y hombro-puntos.json
```

`Startup.blend` está en `Z-Anatomy.zip` de `Z-Anatomy/Models-of-human-anatomy` (commit bed2eb0). El hombro no tiene
JSON derivados todavía (no se mueve). Para rehacer solo lo dibujado del hombro sin Blender (paso 2b; quita lo que ya hubiera):
`descomprimir.mjs modelos/hombro.glb <tmp>` → `node tools/modelo-3d/hombro-dibujadas.mjs <tmp> <tmp2> --puntos
modelos/hombro-puntos.json` → `hombro-esqueleto.mjs <tmp2> <tmp3> --json modelos/hombro-esqueleto.json` → `hombro-bandas.mjs <tmp3> <tmp3b>` →
`hombro-formas.mjs <tmp3b> <tmp4> --json modelos/hombro-esqueleto.json` → `comprimir.mjs <tmp4> <tmp5>` → `separar-formas.mjs <tmp5> modelos/hombro.glb modelos/hombro-formas.glb` → `hombro-esqueleto.mjs --sellar modelos/hombro.glb modelos/hombro-esqueleto.json`
(dibujadas.mjs necesita el `.glb` sin esqueleto: el del paso 2c). Tras cambiar el `.glb` del hombro o su movimiento:
`node tools/modelo-3d/hombro-contacto.mjs --comprobar` (los cinco movimientos) y `node tools/modelo-3d/medir-hombro.mjs --salida <carpeta fuera
del repo> --visor` (el criterio, `docs/hombro/inventario.md`, «Paso 3» a «Paso 4» y «Cierre de las elevaciones»; `--glb <ruta>` mide otro `.glb` antes de publicarlo). Si cambia el movimiento del hombro,
rehaz también sus formas por ángulo (una prueba compara su huella): `descomprimir.mjs modelos/hombro.glb <tmp>` (desde el paso
3d `hombro.glb` ya no lleva formas) → `node tools/modelo-3d/hombro-formas.mjs <tmp> <tmp2> --json modelos/hombro-esqueleto.json`
→ `comprimir.mjs <tmp2> <tmp3>` → `separar-formas.mjs <tmp3> modelos/hombro.glb modelos/hombro-formas.glb` →
`hombro-esqueleto.mjs --sellar …`. `separar-formas.mjs` necesita el codificador de meshoptimizer 1.1.1 (no es dependencia: lo
instala con npm en una caché la primera vez, o `MESHOPT_DIR`). El orden en el movimiento: primero `hombro-contacto.mjs` (la
tabla del deslizamiento), luego las formas. Para medir la carga: `node tools/modelo-3d/medir-carga.mjs --region hombro|rodilla`.

El exportador escribe `modelos/rodilla.glb`, `rodilla-puntos.json` y `rodilla-inserciones.json` y llama a
`ajustes.mjs`, `cartilago.mjs`, `envolventes.mjs`, `vasos-huecos.mjs` y `comprimir.mjs`. Los JSON que dependen del
`.glb` publicado guardan su SHA-256 (`glb`) y las pruebas fallan si no coincide; **tras reexportar**, en este orden:

```
node tools/modelo-3d/medir-flexion.mjs --salida <carpeta fuera del repo> --tope modelos/rodilla-pliegue.json
node tools/modelo-3d/cruzados.mjs        # modelos/rodilla-cruzados.json
node tools/modelo-3d/colateral.mjs       # modelos/rodilla-colateral.json
node tools/modelo-3d/meniscos.mjs        # modelos/rodilla-meniscos.json
node tools/modelo-3d/separar-tests.mjs --comprobar   # `separa` de los tests en data/movimientos3d.js
node tools/modelo-3d/medir-flexion.mjs --salida <carpeta> --criterio   # criterio de cierre (docs/medicion-flexion.md)
```

Las que abren el visor usan Playwright (no es dependencia: `npm i --no-save playwright` o uno global con
`NODE_PATH`). Si cambia un movimiento de `data/movimientos3d.js`, vuelve a generar los JSON que lo recorren
(cruzados, colateral, meniscos). Cualquier pieza nueva dibujada aquí se anota en `modelos/LICENCIA.txt`.

## Pruebas

```
node tests/unit.js            # unitarias, Node puro (~1 min): modelo, motor, JSON derivados, licencias, referencias
node tests/smoke.mjs          # smoke del visor en index.html (Playwright, móvil 390 y ancho 1280; rodilla y hombro)
node tests/estado.mjs         # el estado en la dirección, al recargar y al volver atrás (Playwright; --rapida, la de la CI; --solo=412|1440)
node tests/salidas.mjs        # «Dentro del músculo» y «En el organismo» (Playwright; --rapida, la de la CI, con destinos de mentira; con copias locales o --web, su cabecera)
node tests/comparar-entrena.mjs /ruta/a/physiq-assessment [--salida dir]   # mismo estado y mismas capturas que Entrena
```

- `tests/unit/modelo3d.mjs`: mallas ↔ `data/modelo3d.js`, capas y sistemas, volúmenes cerrados, la luz de los vasos,
  esqueleto y pesos, nada se mete en el hueso al flexionar, rótula fuera del fémur (0–140°), cada movimiento sin
  problemas frente al modelo y al registro, formas intermedias, cartílago, meniscos, cruzados y colateral con el SHA
  del `.glb`, lesión y freno secundario, el contrato de ids, la frontera y la hoja del visor.
- `tests/unit/hombro.mjs`: el hombro: mallas ↔ datos, lista cerrada del exportador, recorte, capas y tipos, volúmenes
  cerrados, vasos huecos, tendón del bíceps, zonas, licencia y peso del `.glb`; lo dibujado (paso 2b): el cartílago
  fuera de su hueso y sin entrar en el de enfrente, los cordones fuera de hueso y vasos, la piel por fuera de todo y
  nada dentro del subcutáneo, y las cuatro zonas marcadas; los músculos bajo la fascia (paso 2c): ninguno por fuera de
  las fascias de la capa 3 ni más dentro de un hueso que antes.
- `tests/unit/hombro-movimiento.mjs`: el movimiento del hombro (paso 3): puntos del esqueleto con el SHA del `.glb`,
  esqueleto y piel virtual (rígidas, pesos que suman 1 y en su cadena), los tres movimientos frente a Henninger 2025 (cadena
  unida, elevación pedida, escápula como en la tabla más el desvío del deslizamiento, el plano medido en el nombre y el húmero
  en ese plano), el deslizamiento escapulotorácico, la rotación axial en Y-X'-Y'', las formas por ángulo (en su archivo, con
  el SHA del `.glb`) hechas con el movimiento de ahora y los topes del criterio (no se suben); las dos rotaciones del paso 4 frente a
  su tabla y las formas con ángulos negativos y en piezas rígidas.
- `tests/unit/estado3d.mjs`: el estado en la dirección: ida y vuelta en las dos regiones, nada mal escrito, cortado o de otra
  versión pasa, y el visor no lo carga por su cuenta.
- `tests/unit/salidas.mjs`: cuándo salen los botones, sus direcciones, y que el visor no los carga ni los nombra.
- `tests/unit/referencias.mjs`: toda cita «Autor Año» de los datos tiene entrada en el registro y toda entrada se cita.
- El runner es síncrono: el cuerpo de un `test()` nunca es `async` (pasaría sin comprobar nada).
- La CI (`.github/workflows/tests.yml`) corre unitarias, smoke, `estado.mjs --rapida` y `salidas.mjs --rapida` en cada PR.
- `comparar-entrena.mjs` no va en la CI (necesita physiq-assessment al lado). Úsala al tocar el visor mientras Entrena
  tenga su propia copia, y para comprobar el paso (b).

## Licencias

Código MIT (`LICENSE`); `modelos/` CC BY-SA 4.0 (obra derivada de Z-Anatomy y BodyParts3D, `modelos/LICENCIA.txt`);
three.js y meshopt MIT; las cifras de la rótula de Rajagopal 2016 (OpenSim), MIT con su aviso en
`modelos/LICENCIA.txt`. Nada de piezas con licencia no comercial de Z-Anatomy (lo comprueba una prueba). El ritmo de la escápula, la rotación axial del húmero y el plano de los tres movimientos del hombro salen de los datos de Henninger 2025 (Zenodo, CC BY 4.0), con su atribución en `modelos/LICENCIA.txt` (y la de Kolz 2021, que se usó hasta el paso 3c); también las dos rotaciones (paso 4).

## Convenciones

- Español en el código, los comentarios, los commits (cortos, en imperativo) y la documentación.
- Toda cifra de movimiento con fuente leída y en el registro; lo que no tiene fuente se dice («sin cifra propia»), no
  se inventa.
- Sin dependencias de proyecto: nada de `npm install` para usar el visor; Playwright solo en herramientas, smoke y CI.
