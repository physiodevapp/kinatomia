# Entrena 3D: medición de lo que se superpone mal al flexionar la rodilla (2026-12-06)

> **Trasladado de physiq-assessment@4209bcc2997fff3cb1d18844936ba0c23ddb38db** (`docs/entrena-3d-medicion-flexion.md`),
> entero: es la medición del modelo en la flexión y su criterio de cierre. `tools/modelo-3d/medir-flexion.mjs` abre
> ahora la página mínima (`index.html`) en vez de `entrena.html#rodilla`; las demás rutas de PhysiQ que cita son de
> aquel repositorio. El documento hermano es `docs/modelo-y-visor.md` (antes `docs/entrena-3d.md`).


Inventario medido de los fallos visuales de `modelos/rodilla.glb` durante la flexión. **No cambia el modelo, el
exportador ni el visor**: los arreglos van después, de uno en uno y con revisión del usuario en el móvil. Rama de
partida: `entrena-3d-meshopt` en `048148e` («Ver ›» y el ojo de las filas…), sin commits nuevos durante la medida.

Herramienta: `tools/modelo-3d/medir-flexion.mjs` (no la carga la app, no se despliega). Para repetirla:

```
node tools/modelo-3d/medir-flexion.mjs --salida <carpeta fuera del repo>     # unos 6 min
node tools/modelo-3d/medir-flexion.mjs --salida <carpeta> --reusar            # vuelve a medir sin navegador (3 min)
node tools/modelo-3d/medir-flexion.mjs --salida <carpeta> --rapido            # solo comprobación, vueltos y «Pegado»
node tools/modelo-3d/medir-flexion.mjs --salida <carpeta> --sin-tope --aislados popliteo --angulos 0,76   # una pieza aislada, con el pliegue entero
```

Deja en la carpeta `informe.md` (todas las tablas, unas 800 líneas), `medicion.json`, `comprobacion.json`, la
geometría leída (`geo/`) y las capturas (`capturas/<ángulo>-<vista>-<capa>.png`). Las cifras de este documento salen
de ese `informe.md`; las capturas no van al repo.

## Método

**Camino (a): se mide dentro del visor real.** Chromium (Playwright, `--use-angle=swiftshader`) abre Entrena,
entra en «Flexión de rodilla» con todo a la vista y lee la geometría que el propio visor tiene posada: esqueleto,
piel lineal, formas `flexion_*` (y `aislado_*` aislando cada músculo desde su ficha) y las formas de los cuatro
ligamentos (`forma:lca`…). Sin tocar `entrena-3d.js`: la escena se alcanza colgándose de
`Object3D.prototype.onBeforeRender`.

- **El pliegue** vive en el sombreador y `getVertexPosition` no lo trae. La herramienta lo aplica con la misma cuenta,
  leyendo del visor sus uniformes (`uPliegue`, `uPliegueAtras`, `uPliegueAncho`, `uPliegueActivo`), sus atributos
  (`aTibia`, `aRotula`, `aTramo`) y el `uTramo` de cada material. Guarda cada pieza **con** y **sin** pliegue, y eso
  permite atribuir cada fallo al pliegue o a los pesos.
- **Ángulos:** 0, 30, 46, 60, 92, 120 y 140°. El reposo es la captura de 0°.
- **Interpenetración por pares:** vértices de A dentro de B (paridad de cortes de un rayo, confirmada con dos más),
  B cerrada; solo lo **nuevo respecto al reposo**, vértice a vértice. Profundidad = distancia a la superficie de B
  (máxima y p95), área = la de los vértices metidos. Las cabezas del cuádriceps y su tendón entran como un solo
  volumen. No entran como B las piezas abiertas: cápsula, fascias, cintilla, piel (y el gemelo medial, con 6 aristas
  de borde).
- **Triángulos dados la vuelta:** el criterio de `docs/entrena-3d.md` (normal posada contra la de reposo girada lo
  que gira ese sitio). Entre corchetes, el criterio del test unitario del semimembranoso (fracción del tramo libre).
- **Lo visible desde fuera, tres formas:**
  1. *Rayos paralelos* cada 1,5 mm (0,5 mm con piel) desde siete vistas (anterior, posterior, medial, lateral,
     posteromedial, posterolateral, anterolateral; en el repo solo estaban nombradas cuatro de las «siete» de la
     medida del 2026-12-03) y cinco de más, aparte (anteromedial, posteroinferior, posterosuperior, inferomedial,
     inferolateral). Con piel: el primer corte tiene que ser la cara de fuera de la piel. Capa 2 (grasa sin piel): lo
     mismo con la grasa. Sin piel ni grasa (capa 3, **la vista con la que entra el visor**): una pieza de las capas
     4–9 por delante de la fascia que la tapa (a menos de 15 mm), la cara de dentro de una pieza opaca, o algo de las
     capas 5–9 como primero visto. No cuenta lo que ya se ve así en reposo (por triángulo, con dos anillos de
     vecinos), ni lo que se ve por los extremos abiertos del recorte (tapas sobre el borde de la piel y 12 mm de
     margen).
  2. *Píxel a píxel en el lienzo del visor*, con piel: cuatro pasadas del propio visor (la escena; sin la piel; sin
     la cara de dentro de la piel; sin unas tapas provisionales en los extremos). Donde quitar la piel no cambia el
     píxel, se está viendo otra cosa. Es la única medida que ve el parpadeo entre capas casi coplanares.
  3. *Cada músculo con solo juego «aislado»*, aislado: triángulos vueltos, cara de dentro a la vista y vértices dentro
     del hueso.
- **Controles:** «Pegado al hueso» (vértices con piel a menos de 2 mm de un hueso: peso en ese hueso), lo aplastado
  contra el plano del pliegue y la holgura piel–grasa.

### Comprobación de que la pose es la del visor

La herramienta no mide si falla. Proyecta la geometría leída con la cámara del visor y compara su silueta con la del
lienzo (42 siluetas: 7 ángulos × 3 vistas × con y sin piel). **IoU mínimo 0,9936, mediana 0,9955**; lo que difiere
(360–620 px de 60 000–140 000) es el borde suavizado. Sin aplicar el pliegue la silueta sí cambia, así que la
comprobación lo detecta:

| Ángulo | Vista, capa | IoU | px distintos | IoU sin el pliegue | px distintos sin el pliegue |
|---|---|---|---|---|---|
| 46° | medial, sin piel | 0,9945 | 512 | 0,9920 | 743 |
| 92° | medial, sin piel | 0,9942 | 500 | 0,9821 | 1555 |
| 92° | medial, con piel | 0,9961 | 441 | 0,9920 | 910 |
| 140° | medial, con piel | 0,9955 | 453 | 0,9728 | 2783 |
| 140° | posterolateral, con piel | 0,9957 | 453 | 0,9806 | 2058 |
| 140° | posterior, sin piel | 0,9936 | 423 | 0,9919 | 538 |

**Y el criterio de «vueltos» es el del documento.** Pasada la herramienta sobre el modelo del 2026-12-03 (`4836d7f`,
el de las cifras de «Piel»): piel 41 / 124 / 248 / 326 sin pliegue y 23 / 72 / 146 / 179 con él a 60 / 92 / 120 / 140°
(el documento: 41 / 124 / 248 / 325 y 23 / 72 / 146 / 178); semimembranoso 56 / 82 / 94 / 98 (documento: 56, 80 a 90°,
94, 98); «Pegado al hueso» mediana 1,00, p10 1,00, 0,3 % (documento: 1,00 / 0,99 / 0,3 %). En el modelo de hoy el
semimembranoso da 38 a 60° con el criterio del test (documento: 39).

## Los dos controles que salen peor que lo documentado: es el modelo, no la medida (paso 0)

Pasada la misma herramienta, con el mismo criterio, sobre el `.glb` de 14 commits (del 2026-12-03 a hoy; solo
triángulos vueltos y «Pegado al hueso»):

| Commit | Qué cambió en el modelo | «Pegado al hueso»: p10 · % bajo 0,8 | Piel vuelta con pliegue, 60 / 92 / 120 / 140° |
|---|---|---|---|
| `4836d7f` (12-03) | Capa de piel | 1,00 · 0,3 % | 23 / 72 / 146 / 179 |
| `d4938db`, `e075f0d` (12-04) | Meshopt y formas; cuádriceps cortado | 1,00 · 0,2–0,3 % | 23 / 72 / 147 / 178 |
| `caec86c` | Vasos que giran enteros (`VASOS_SIGMA`) | 0,98 · 1,8 % | 23 / 72 / 147 / 178 |
| `309f572` | **Gemelos fuera del menisco, opción B** | **0,71 · 13,8 %** | **0 / 120 / 259 / 314** |
| `689635c`, `dba6031`, `244282b` | Freno del fémur (4c) | 0,96 · 2,8–2,9 % | 0 / 92–93 / 230–238 / 275–281 |
| `e52297d`, `3c2057a`, `c18ca0e` (12-05) | Grasa subcutánea y poplítea | 0,96–0,97 · 2,8–2,9 % | 22–25 / 151–156 / 235–254 / 295–317 |
| `9e8a8d3` | **Nada atraviesa la tibia (4e)** | **0,90 · 6,2 %** | 17 / 145 / 246 / 313 |
| `c2baa97`, `bd50d58` (hoy) | Vasos poplíteos; vasos huecos | 0,90 · 6,2–6,5 % | 17 / 145 / 246 / 313 |

- **No se mide de otra forma.** En el modelo del 2026-12-03 salen las cifras del documento (0,3 %; 23 / 72 / 146 /
  178). Las de `docs/entrena-3d.md` no se volvieron a medir después: «Pegado al hueso» lo imprime `exportar.py`
  antes de `ajustes.mjs`, y la piel vuelta se midió una sola vez.
- **«Pegado al hueso» empeoró en dos pasos**, los dos campos de pesos de `ajustes.mjs`: la opción B de los gemelos
  (0,3 → 13,8 %, que el freno del fémur dejó en 2,9 %) y el paso 4e (2,9 → 6,2 %). Suben el peso de tibia de lo que
  la tibia atravesaría, también de vértices pegados al fémur.
- **La piel vuelta se dobló con la opción B** (72 → 120 a 92°; 179 → 314 a 140°) y desde entonces se mueve poco. La
  grasa subcutánea la subió algo a 60–92°; el 4e no la cambió.
- El mismo campo movió el doblez de sitio en los músculos (triángulos vueltos con pliegue a 140°, 12-03 → hoy):
  semimembranoso 125 → 264, gemelo lateral 210 → 397, bíceps largo 72 → 304, fascia lata 15 → 119; gemelo medial 434
  → 481; fascia crural 106 → 20.

**Cifras de referencia desde ahora** (modelo de `048148e`, esta herramienta): «Pegado al hueso» mediana 1,00, p10
0,89, 6,6 % por debajo de 0,8 (12 305 vértices); piel vuelta 60 / 270 / 389 / 502 sin pliegue y 17 / 145 / 246 / 313
con él a 60 / 92 / 120 / 140°. Un arreglo no debería empeorarlas; las del 2026-12-03 quedan como lo mejor que ha dado
el modelo, no como el punto de partida.

## Arreglos hechos desde la medición

Las tablas de abajo son la medición del 2026-12-06 **antes** de ningún arreglo. Cada arreglo, con su antes y después:

- **Paso 1 (2026-12-06, revisado por el usuario en el móvil): H9.** Lo articular hondo fuera del pliegue y un tope del
  pliegue por vértice. Cápsula en el fémur: 348–439 vértices → 0–10; gemelos, plantar, poplíteo y safena menor en la
  tibia: 0; gemelo medial en el menisco: 0; todo lo que entra en hueso o menisco a 140°: 5973 → 2038 (lo que queda es
  de los pesos, no del pliegue). Precio: más cruce interno entre músculos a 140° y gemelos con más triángulos
  vueltos. Detalle en `docs/entrena-3d.md`, «El pliegue ya no mete la cápsula en los cóndilos…». De paso, el nervio
  peroneo común dentro del gemelo lateral (H11) baja de 142 / 203 a 81 / 89 vértices a 120 / 140°.
- **Paso 2 (2026-12-06, revisado por el usuario en el móvil, también en los tests): el salto de los cruzados.** Sus formas en la flexión
  salen de `modelos/rodilla-cruzados.json`, calculado fuera del visor ángulo a ángulo (`tools/modelo-3d/cruzados.mjs`).
  Mayor movimiento de un vértice en un grado: LCA 6,8 → 0,9 mm, LCP 3,4 → 0,8 mm; ninguno dentro del otro; LCP en
  la tibia 33 / 32 / 21 vértices a 46 / 60 / 92° → 0; LCA en el fémur 23 a 60° → 1 (3 a 120°, hasta 1,2 mm). Precio:
  el LCA se aparta hasta 10,2 mm de su curva sin separar a 140°. Detalle en `docs/entrena-3d.md`, «Cruzados sin salto
  entre 43 y 45°…».
- **Paso 3 (2026-12-06, revisado por el usuario en el móvil): H4, semimembranoso y semitendinoso por la fascia.** Se
  arregla en los pesos, no con formas: el campo del paso 4e de `ajustes.mjs` les llega también a ellos
  (`CAMPO_4E_TAMBIEN`), y el semitendinoso además no gira menos que la fascia que lo tapa (`SIGUE_FASCIA`). Solo
  cambian los pesos de esos dos músculos (1458 de 2419 vértices y 532 de 1099) y sus formas; el resto del `.glb` es
  el mismo. Lo que asoma por delante de la fascia, semimembranoso + semitendinoso, mm²:

  | Vista | 30° | 46° | 60° | 92° | 120° | 140° |
  |---|---|---|---|---|---|---|
  | Posterior, antes | 83 + 47 | 266 + 536 | 464 + 819 | 0 | 34 + 4 | 112 + 0 |
  | Posterior, después | 0 | 0 + 4 | 0 + 25 | 0 | 0 | 0 |
  | Posteromedial, antes | 50 + 27 | 148 + 396 | 225 + 718 | 322 + 720 | 232 + 281 | 259 + 0 |
  | Posteromedial, después | 0 | 0 + 2 | 0 + 14 | 0 + 38 | 4 + 36 | 0 |
  | Medial, antes | 0 | 0 + 47 | 0 + 164 | 27 + 119 | 124 + 236 | 142 + 27 |
  | Medial, después | 0 | 0 | 0 | 0 | 0 | 0 |
  | Posterolateral, antes | 68 + 40 | 241 + 387 | 410 + 544 | 410 + 216 | 0 | 0 |
  | Posterolateral, después | 0 | 0 + 4 | 0 + 29 | 0 | 0 | 0 |

  Todo lo que asoma sin piel, sumadas las 12 vistas: 767 / 3220 / 5344 / 4104 / 3607 / 2920 mm² a 30 / 46 / 60 / 92 /
  120 / 140° → **189 / 475 / 929 / 1152 / 2059 / 2169**. De paso: el codo del semimembranoso baja (triángulos vueltos
  a 23 / 36 / 60° con el criterio de la prueba, 16 / 19 / 38 → 9 / 13 / 30; topes 10 / 22 / 40 sin tocar), el
  semitendinoso se da menos la vuelta a 92 / 120 / 140° (99 / 137 / 162 → 46 / 81 / 144), los dos músculos entran
  menos en hueso o menisco (2 / 11 / 31 / 101 vértices a 60 / 92 / 120 / 140° → 6 / 5 / 6 / 12) y el gemelo medial entra
  menos en el semimembranoso (124 / 149 / 173 → 81 / 70 / 85 a 60 / 92 / 120°). **Precio:** el semimembranoso se da más
  la vuelta al final (121 / 198 / 271 → 142 / 244 / 347 a 92 / 120 / 140°); los dos músculos se cruzan más entre sí por
  dentro (semitendinoso dentro del semimembranoso 85 / 63 / 93 / 145 → 160 / 178 / 304 / 346 a 60 / 92 / 120 / 140°); a
  140° el semimembranoso roza el aductor mayor (0 → 35 vértices); el gemelo medial asoma algo más (posteromedial a
  60°, 22 → 47 mm²; medial a 92 / 120 / 140°, 9 / 90 / 61 → 20 / 99 / 70; lateral a 120°, 4 → 32); y «Pegado al hueso»
  pasa de p10 0,89 y 6,6 % a **p10 0,88 y 6,8 %**. Sin cambios: piel (triángulos vueltos 25 / 161 / 262 / 330), lo que
  se ve con piel, cápsula en el fémur, cruzados (el archivo regenerado es idéntico salvo la huella del `.glb`), hueso
  con hueso y la comprobación de la pose (IoU mínimo 0,9936). Detalle en `docs/entrena-3d.md`, «Los isquiotibiales
  giran con su fascia».
- **Paso 4 (2026-12-06, primero del plan de cierre; revisado por el usuario en el móvil (2026-12-07)): H5, los dos bíceps por la
  fascia.** El usuario, tras el paso 3: «ahora se nota el bíceps femoral al flexionar». Misma causa que H4, y se
  arregla igual, en los pesos (paso 4e de `ajustes.mjs`): al bíceps corto le llega también el campo
  (`CAMPO_4E_TAMBIEN`) y los dos bíceps no giran menos que la fascia que tienen pegada (`SIGUE_FASCIA`, que ahora
  vale también para una pieza sin reparto propio, con `cerca`: entero hasta 8 mm de la fascia, nada desde 20). Solo
  cambian los pesos de los dos bíceps y sus formas (las de «flexion» del corto quedan vacías: la piel lineal ya se
  da menos la vuelta). Bíceps corto + largo por delante de la fascia, mm²:

  | Vista | 60° | 92° | 120° | 140° |
  |---|---|---|---|---|
  | Posterolateral, antes | 0 + 7 | 47 + 65 | 509 + 209 | 243 + 218 |
  | Posterolateral, después | 0 + 5 | 0 + 43 | 7 + 254 | 65 + 99 |
  | Posterosuperior, antes | 0 + 2 | 36 + 56 | 74 + 74 | 0 |
  | Posterosuperior, después | 0 + 2 | 0 + 45 | 5 + 29 | 0 |
  | Inferolateral, antes | 0 | 11 + 18 | 70 + 88 | 59 + 72 |
  | Inferolateral, después | 0 | 0 + 16 | 0 + 90 | 38 + 99 |
  | Lateral, antes | 0 | 20 + 20 | 61 + 38 | 47 + 52 |
  | Lateral, después | 0 | 0 + 16 | 0 + 47 | 0 + 70 |
  | Posterior, antes | 0 + 5 | 0 | 0 + 5 | 0 + 52 |
  | Posterior, después | 0 + 2 | 0 | 0 | 0 |
  | Anterolateral, antes | 0 | 0 | 0 + 11 | 0 + 27 |
  | Anterolateral, después | 0 | 0 | 0 + 32 | 0 + 52 |

  Todo lo que asoma por la fascia sin piel, sumadas las 12 vistas (solo `asomaFascia.nuevos`; la cifra del paso 3
  sumaba además otras categorías): 108 / 315 / 628 / 927 / 1773 / 1566 mm² a 30 / 46 / 60 / 92 / 120 / 140° → **108 / 315
  / 623 / 767 / 1145 / 1276**. De paso: las dos cabezas dejan de cruzarse (largo dentro del corto, 181 / 149 / 138 / 202 /
  260 / 218 vértices a 30–140° → 5 / 15 / 19 / 49 / 103 / 115; corto dentro del largo, 167 / 167 / 162 / 182 / 101 / 92 →
  12 / 15 / 18 / 40 / 91 / 133), entran menos en la grasa subcutánea a 120 / 140° (corto 53 / 70 → 0 / 27; largo 56 / 105
  → 9 / 51) y el largo se da menos la vuelta (triángulos vueltos a 92 / 120 / 140°, 102 / 226 / 371 → 89 / 198 / 326).
  **Precio:** el corto se da más la vuelta al final (43 / 97 / 178 → 47 / 136 / 236); la geniculada superior lateral
  queda dentro del corto en flexión (0 → 40 / 74 / 109 / 85 vértices a 60 / 92 / 120 / 140°) y más dentro del largo a
  140° (112 → 186), y asoma algo más (posterolateral a 120°, 7 → 27 mm²); la bolsa del gemelo lateral entra en el
  corto (hasta 46 vértices a 120°); el nervio tibial se ve algo más desde lateral (9 → 25 mm² a 120°, 11 → 34 a
  140°); el largo aislado se da algo más la vuelta (2 / 4 / 8 / 11 / 15 / 88 → 4 / 6 / 9 / 14 / 21 / 97); «Pegado al hueso»
  6,8 → 6,9 %. Sin cambios: piel y lo que se ve con piel, grasa poplítea dentro del largo, semimembranoso y
  semitendinoso, lo que entra en hueso o menisco, holgura fémur–tibia, cruzados (regenerados: mismas cifras) y la
  comprobación de la pose (IoU mínimo 0,9936). **Queda:** unos 250 mm² de bíceps largo a 120° desde posterolateral,
  en motas junto al pliegue (65 de 113 rayos salen también sin el pliegue). Variantes probadas y descartadas, en el
  «Relevo». Detalle en `docs/entrena-3d.md`, «Los dos bíceps giran con su fascia».
- **Paso 5 (2026-12-07, segundo del plan de cierre; revisado por el usuario en el móvil (2026-12-07)): el colateral medial.** La
  banda del LCM superficial, que el visor pintaba recta entre sus inserciones, rodea ahora el hueso: cada tramo se
  aparta hacia fuera lo que diga `modelos/rodilla-colateral.json`, calculado fuera del visor por movimiento y valor
  (`tools/modelo-3d/colateral.mjs`; flexión y los nueve tests). Vértices nuevos dentro a 30 / 46 / 60 / 92 / 120 / 140°:
  LCM superficial en el fémur 8 / 14 / 24 / 40 / 41 / 43 → **0**; en la tibia 0 / 1 / 5 / 10 / 14 / 16 → **0**; en la
  porción profunda 12 / 19 / 10 / 1 / 1 / 3 → 1 / 0 / 0 / 0 / 0 / 0 (y la profunda en la superficial, 4 / 6 / 4 / 2 / 1 / 0 →
  0 / 1 / 0 / 0 / 0 / 0). Por tramo, lo peor de más que en reposo: 3,5 mm de fémur, 1,5 de tibia y 4,0 de porción
  profunda → 0; en los tests, hasta 5,6 mm de tibia → 0 (0,2 mm de fémur en la rotación a 90°). **Precio:** la banda
  se aparta hasta 4,3 mm y su extremo femoral hasta 4,1 (queda algo separado del epicóndilo en vez de hundido); roza
  más lo que le pasa por encima: grácil 8 / 11 / 12 / 10 / 6 / 5 → 23 / 29 / 37 / 31 / 32 / 32 vértices (hasta 2,3 mm),
  sartorio 0 / 0 / 0 / 0 / 11 / 19 → 0 / 0 / 0 / 21 / 28 / 18, semimembranoso 35 → 50 a 92°, retináculo medial hasta 19;
  asoma por la fascia 2–9 mm² a 120–140° desde medial. Lo demás, igual. Detalle en `docs/entrena-3d.md`, «El colateral
  medial rodea el hueso».

## Hallazgos, por lo que se ve en el móvil

Áreas en mm² de la proyección (rayos × paso², o píxeles × 0,39 mm²). «Resto n» = el número de la lista de restos que
la sesión anterior ya conocía.

### Con la piel puesta

| # | Qué se ve | Zona | Ángulos | Cifras | ¿Conocido? | Capturas |
|---|---|---|---|---|---|---|
| H1 | Grasa amarilla a rayas a través de la piel | Pantorrilla medial junto al pliegue; línea en el pliegue | 140° (algo desde 92°) | Lienzo: 177 mm² en anteromedial a 140° y 14 en medial (0 a 120°). Geométricamente la piel sigue por fuera ahí (rayos: 0–1 mm²). Es coplanaridad: **95 cm² de piel a menos de 0,05 mm de la grasa a 140°** (12 cm² a 120°, 6 a 92°, 0 a 46°) | Resto 2, mayor de lo anotado | `140-anteromedial-con-piel.png`, `…-con-piel-marcado.png`, `140-medial-con-piel.png` |
| H2 | Cara de dentro de la piel en el pliegue (rendija) | Pliegue posterior y posteromedial | 60–140° | Lienzo: 43 / 21 / 51 / 60 mm² en posterior a 60 / 92 / 120 / 140°; 36 / 63 / 66 en posteromedial a 92 / 120 / 140° (ruido en reposo: 0–15). Por la rendija ya no asoman la fascia crural ni la safena: 0 mm² destapados en medial a 120° | Resto 1, cambiado: ahora es la cara de dentro de la piel | `140-posteromedial-con-piel-marcado.png`, `140-posterior-con-piel-marcado.png` |
| H3 | Grasa subcutánea por fuera de la piel | Muslo posterolateral y lateral | 92–140° | Rayos: 14 / 21 / 22 mm² en posterolateral a 92 / 120 / 140°; 39 / 51 en inferolateral a 120 / 140°; 9–10 en medial y lateral a 92°. En el lienzo: 14–17 y 27–41 mm² en esas dos vistas | Nuevo | `120-posterolateral-con-piel-marcado.png`, `140-inferolateral-con-piel-marcado.png` |

Con la piel puesta no asoma ningún músculo, fascia ni vaso en ninguna de las 12 vistas (salvo 9 mm² de fascia lata
en inferolateral a 140°). En la capa 2 (grasa sin piel) no asoma nada: 0 mm² en todas las vistas y ángulos, salvo 11
mm² de fascia lata en inferolateral a 140°.

### Sin piel, desde la capa de la fascia (la vista de entrada)

| # | Qué se ve | Zona | Ángulos | Cifras | ¿Conocido? | Capturas |
|---|---|---|---|---|---|---|
| H4 | **Semitendinoso y semimembranoso en rojo vivo por delante de la fascia** | Cara posterior y posteromedial del muslo, sobre el hueco poplíteo | 30–92° (máximo a 60°); sigue en posteromedial hasta 140° | Posterior: 83 + 47 mm² (semimembranoso + semitendinoso) a 30°, 293 + 529 a 46°, **482 + 819 a 60°**, 0 a 92° (lo tapa el pliegue). Posteromedial: 464 + 740 a 92°, 306 + 248 a 120°, 270 a 140°. **No es el pliegue**: sin él, 452 + 803 a 60° | Nuevo. El documento decía que con las formas no asomaba nada nuevo | `46-posterior-sin-piel.png`, `60-posterior-sin-piel.png`, `60-posteromedial-sin-piel.png`, `92-posteromedial-sin-piel.png` |
| H5 | Vetas rojas junto al bíceps y su cara de dentro | Cara posterolateral, muslo y rodilla | 120–140° (algo desde 92°) | Posterolateral: bíceps corto 574 mm² y largo 203 a 120°; 356 y 227 a 140°. Cara de dentro del bíceps largo: 72 mm² a 120°, 176 a 140°. El pliegue lo empeora: sin él, 232 y 167 a 120° | Resto 3, ahora medido | `120-posterolateral-sin-piel.png`, `140-posterolateral-sin-piel.png` |
| H6 | Gemelos por delante de la fascia crural | Lateral: bajo la rodilla; medial: pantorrilla medial | 92–140° | Gemelo lateral 83 mm² en anterolateral a 92° (108 sin pliegue: es de los pesos). Gemelo medial 43 mm² en medial a 92° y 207 en anteromedial a 140° | Resto 10 | `92-anterolateral-sin-piel.png`, `140-anteromedial-sin-piel.png` |
| H7 | Huecos pequeños por los que se ve lo de debajo | Lateral: junto al bíceps. Medial: en el pliegue | 120–140° | Lateral a 140°: bursa del bíceps 43 mm², vena poplítea 32, nervio tibial 23, peroneo común 11. Medial a 120°: tibia 68 y menisco medial 25. El cóndilo no vuelve a verse por fuera (fémur: 0 mm²); la cápsula, hasta 20 mm² en medial a 140° | El del menisco, conocido (a 103°). El lateral es lo que queda de la ventana posterolateral | `140-lateral-sin-piel.png`, `120-medial-sin-piel.png` |
| H8 | Capas aplastadas en el mismo plano (pueden parpadear una a través de otra) | Plano del pliegue | 92–140° | A menos de 0,2 mm del plano a 140°: fascia crural 107 cm², gemelo medial 85, gemelo lateral 76, plantar 15 (a 120°: 46, 41 y 24; a 92°: 13, 12 y 7). No medido en píxeles | Resto 2 (misma causa) | — |

Los otros cuatro músculos con solo juego «aislado» apenas asoman con todo a la vista: grácil ≤ 16 mm² y sartorio ≤
11 mm² (posteromedial, 120–140°).

### Por dentro (al quitar capas o con el hueso opaco)

| # | Qué pasa | Ángulos | Cifras (vértices nuevos; entre corchetes, sin el pliegue) | ¿Conocido? |
|---|---|---|---|---|
| H9 | **El pliegue mete tejidos en los huesos.** Los tests unitarios cuentan sin pliegue y dan 0 | Cápsula desde 46°; músculos desde 92–120° | *En el fémur:* cápsula 348 → 439 de 46 a 140° [0–10], p95 8–10 mm, máx 16; semimembranoso 81 / 83 / 98 a 92 / 120 / 140° [0], p95 6–7 mm; semitendinoso 32–40 [0]; poplíteo arqueado 234 a 140° [0]; grasa poplítea 243 a 140° [5]; nervio safeno 68 a 46–60° [0]; plica medial 60 y grasa de Hoffa 62 a 46° [0]. *En la tibia:* gemelo medial 83 a 120° y 205 a 140° [0], p95 3–7 mm; gemelo lateral 102, plantar 153, poplíteo 98, popliteofibular 257, safena menor 155, geniculadas inferiores 179 y 365, todos a 140° [0]. *En el peroné a 140°:* sóleo 131, peroneo largo 70, gemelo lateral 57, bíceps 33–36 [0]. *Gemelo medial en el menisco medial:* 63 a 120°, 44 a 140° [0] | Nuevo. Solo estaba anotada la safena menor. Deja a medias «Nada atraviesa la tibia» y «Gemelos fuera del menisco» en lo que se pinta |
| H10 | Lo que entra en el hueso también sin pliegue (pesos o formas) | 60–140° | Tendón del cuádriceps en el fémur 70 / 106 / 128 a 92 / 120 / 140°, p95 1,2–3,4 mm; geniculada superior medial en el fémur 56–138; poplíteo arqueado en la tibia 54–70 y oblicuo 24–33 desde 60°, p95 9–10 mm (ligamentos: fuera del paso 4e); menisco lateral en el fémur 15–25 de 30 a 92°, hasta 4 mm (va rígido con la tibia y la flexión es una bisagra); LCM superficial (su forma) en el fémur 40–43; gemelos en el fémur 19–23 a 140°; grasa subcutánea en la tibia 23 a 120° y 60 a 140° (98 con pliegue, p95 7 mm) | Grasa: resto 7 (es más que un roce). Plantar en el cóndilo, 8 a 140°: resto 6, igual. El resto, nuevo |
| H11 | Qué se mete en el gemelo lateral | 120–140° | Nervio peroneo común 142 a 120° y 203 a 140° [44 y 84], p95 2 mm (20 en reposo). A 140° además: ligamento popliteofibular 112, bursa del bíceps 88, **la cabeza del peroné 61**, plantar 59, cápsula tibioperonea 53. Sin pliegue lo que más entra es otra cosa: grasa poplítea 775, bíceps largo 405, geniculada superior lateral 309, semimembranoso 172, bíceps corto 114 | Resto 4: la pieza es el nervio peroneo común (el peroneo largo, 0) |
| H12 | Las dos cabezas del bíceps se cruzan entre sí | Desde 30° | Bíceps largo en el corto: 181 a 30°, 321 a 120°, p95 3–4 mm (38 en reposo) | Nuevo, menor |
| H13 | Vasos y nervios poplíteos plegados al final | 140° | Vena poplítea 370 triángulos vueltos (18 % de su área; 14 a 120°), arteria 179, nervio tibial 147, peroneo común 144 | Conocido («a 140° no mejoran») |
| H14 | Grasa de Hoffa y ligamento meniscopatelar se dan la vuelta | Desde 60° | Hoffa 71 / 130 / 153 / 162 vueltos a 60 / 92 / 120 / 140° (10–25 % de su área); meniscopatelar 15–30 %. Solo se ve en las capas 7–8 | Nuevo, menor |

### Músculos aislados (resto 10)

| Músculo | Triángulos vueltos aislado, 60 / 92 / 120 / 140° | Con todo a la vista (piel lineal) | Dentro del hueso, aislado (con pliegue / sin pliegue) | Cara de dentro a la vista |
|---|---|---|---|---|
| Grácil | 0 / 1 / 2 / 3 | 7 / 16 / 22 / 28 | 0 | Igual que en reposo |
| Sartorio | 4 / 9 / 7 / 8 | 6 / 11 / 20 / 20 | 0–3 | 65–81 mm², como en reposo (70): es del modelo, no de la flexión |
| Gemelo medial | **77 / 192 / 452 / 678** | 77 / 192 / 453 / 676 | Tibia 83 / 0 a 120° y 205 / 0 a 140°; fémur 53 / 0 a 140° | 252 mm² en posterior a 140° (27 en reposo) |
| Gemelo lateral | 15 / 60 / 412 / 622 | 45 / 173 / 412 / 624 | **Peroné 50 / 50 a 30°, 99 / 153 a 60°, 109 / 157 a 92°**; tibia 50 / 126 a 92°, 102 / 0 a 140° | 108 mm² en lateral a 140° (0 en reposo) |
| Bíceps largo | 8 / 11 / 15 / 88 | 26 / 108 / 225 / 360 | Peroné 36 / 0 a 140° | Igual que en reposo |

- **El gemelo medial aislado no tiene formas que doblen**: sus siete formas son `aislado_<ángulo>_hueso` (la piel
  lineal sacada del hueso). Aislado da los mismos triángulos vueltos que con todo a la vista. El documento esperaba
  4 a 60° y 49 a 100°. Capturas: `120-medial-aislado-gemelo_medial.png`, `140-posterior-aislado-gemelo_medial.png`.
- **El gemelo lateral aislado se mete en la cabeza del peroné** de 30 a 92°, también sin pliegue: el test «ninguna
  forma lo mete en el fémur ni en la tibia» no mira el peroné. A 92° también queda en la tibia (126
  vértices sin pliegue): el test comprueba cada forma a su ángulo, y 92° es una mezcla de las de 80 y 100°.
  Captura: `92-lateral-aislado-gemelo_lateral.png`.
- **Aislado, el pliegue sigue actuando** y es lo que mete los gemelos en la tibia y el fémur a 120–140°.

## Lo ya arreglado: qué sigue bien y qué ha vuelto

| Arreglo | Estado medido |
|---|---|
| Pliegue poplíteo | Sigue: con piel no asoma ningún músculo ni fascia. Coste nuevo: H1, H8 y H9 |
| Ventana posterolateral a 120–140° | No ha vuelto: el cóndilo no se ve por fuera en ninguna vista. Quedan huecos de 11–43 mm² (H7) |
| Piel y grasa subcutánea | Capa 2 limpia. **Triángulos de piel vueltos con pliegue: 17 / 145 / 246 / 313 a 60 / 92 / 120 / 140°, el doble que el 2026-12-03** (23 / 72 / 146 / 178). Ya eran 0 / 120 / 259 / 314 el 2026-12-04 (`021fb9e`), tras el campo de los gemelos. Se ven poco (H2) |
| Envolventes | Semimembranoso 38 a 60° (tope 40). Semitendinoso 21 y bíceps corto 15 a 60°. Pero asoman por la fascia (H4) y el gemelo medial aislado se quedó sin formas |
| Cuádriceps cortado, tendón y rotuliano | El grupo cierra (0 aristas de borde). El tendón entra en el fémur a 92–140° (H10) |
| Gemelos fuera del menisco | Sin pliegue, 0. Con pliegue, 63 vértices a 120° (H9) |
| Fémur fuera del plantar y del gemelo lateral | Sin pliegue: plantar 8 y gemelo lateral 23 a 140°. Con pliegue: 30 y 49 |
| Nada atraviesa la tibia (4e) | Sin pliegue se cumple (salvo grasa subcutánea, safeno y los dos ligamentos poplíteos). **Con pliegue no** (H9) |
| Bursas prerrotulianas | No aparecen como primero visto en ninguna vista anterior, 92–140° |
| Vasos y nervios a 122° | No medido su ancho (cinta); sus triángulos vueltos son pocos hasta 120° (geniculada inferior lateral 32 con pliegue) |
| Cruzados | Ningún vértice de uno dentro del otro de 0 a 140°. El LCP entra en la tibia hasta 33 vértices más que en reposo (30–60°), como estaba anotado |
| Grasa del hueco poplíteo | En reposo ya queda por delante de la fascia en 240 mm² (vista posterior). Con pliegue entra en el fémur (243 a 140°) |
| **«Pegado al hueso»** | **Mediana 1,00, p10 0,89, 6,6 % por debajo de 0,8** (documento: 0,99 y 0,3 %). El 2026-12-04 era p10 0,71 y 13,8 %. El exportador imprime ese informe antes de `ajustes.mjs`, así que no vio lo que cambiaron los campos de pesos de los pasos 4–4e |

### Los diez restos conocidos

| Resto | Hoy |
|---|---|
| 1. Rendija medial de la piel | Ya no asoman fascia ni safena. Se ve la cara de dentro de la piel, 51–66 mm² (H2) |
| 2. Línea fina en el pliegue | Sigue, y a 140° son rayas de grasa sobre la pantorrilla medial, hasta 177 mm² (H1) |
| 3. Vetas rojas junto al bíceps | Siguen: hasta 574 + 203 mm² a 120° (H5) |
| 4. Peroneo común en el gemelo lateral | 142 a 120° con pliegue, 44 sin él (antes 194). Es el nervio (H11) |
| 5. Semimembranoso a 60° | 38 triángulos vueltos (criterio del test) |
| 6. Plantar en el cóndilo a 140° | 8 sin pliegue, 30 con él |
| 7. Grasa subcutánea y tibia | 29 vértices a 120° y 98 a 140°, hasta 7 mm; bajo la piel |
| 8. Nervio safeno | 115 en reposo y 10 más desde 30° (no desde 60°). Con pliegue entra además en el fémur: 68 a 46–60° |
| 9. Isquiotibiales y gemelos en la tibia con piel lineal | Resuelto sin pliegue (0). Con pliegue vuelven los gemelos (H9) y 18 vértices del semitendinoso a 140° |
| 10. Músculos con solo juego «aislado» | Tabla de arriba y H6 |

## Causas y propuestas

Coste: S = una sesión corta en el visor; M = una sesión con `ajustes.mjs` o `envolventes.mjs` (11 s por prueba);
L = reexportar con Blender. Cada una se puede medir antes y después con esta herramienta.

| Para | Causa probable | Propuesta | Coste | Riesgo |
|---|---|---|---|---|
| H4 | Los pesos, no el pliegue. Desde el paso 4e el semimembranoso y el semitendinoso se ajustan dentro de su pieza y la fascia de encima va con el campo general: giran distinto y el músculo la cruza. Sus formas `flexion_*` solo garantizan «no más fuera que la piel lineal», que ya está fuera | **(a)** En `envolventes.mjs`, que la condición bajo la fascia sea absoluta (1,5 mm por dentro aunque la piel lineal esté fuera) y recalcular las formas de los dos, hasta 90° si hace falta. **(b)** En `ajustes.mjs`, tras 4e, acercar los pesos del músculo a los de la fascia donde la cruza | M | (a) Puede devolver el codo al semimembranoso a 60° (hay test) y sube el peso unos 50–80 KB. (b) Puede deshacer el 4e (tibia) |
| H9, H11, parte de H5 | El pliegue empuja hacia el plano bisector sin saber dónde están los huesos, ni las piezas que no se pliegan (los vasos hondos) | **(a)** Sacar del pliegue las piezas articulares hondas, como ya se hizo con los vasos (`TUBOS_SIN_PLIEGUE`): cápsula, poplíteos arqueado y oblicuo, popliteofibular, plica, Hoffa, LCM profundo, retináculos. **(b)** Para los músculos, un tope por vértice: cuánto pliegue admite antes de entrar en el fémur, la tibia o el peroné; calculado al cargar o en un `.json` junto al modelo | (a) S. (b) M | (a) Bajo: van bajo los músculos. (b) Donde se frene el pliegue, muslo y pierna vuelven a cruzarse por dentro; hay que mirar que no asome por la fascia |
| H1, H8, H2 | El pliegue comprime con una exponencial: lo que cruzó el plano 30 mm queda a micras, y piel, grasa y fascia acaban coplanares | **(a)** Que cada capa se aplaste contra un plano algo distinto (la piel en el plano, la grasa 0,3 mm más adentro, la fascia 0,6…), con un uniforme por material. **(b)** Más barato y solo para piel–grasa: `polygonOffset` en la grasa | (a) S–M. (b) S | (a) Bajo; cambia el sombreador del pliegue y el exportador lo reproduce en el paso 6d. (b) Muy bajo, pero no arregla H8 |
| H13 del gemelo medial, aislados | `envolventes.mjs` vacía todas las formas desde el primer ángulo en que la forma deja más triángulos vueltos que la piel lineal (con 2 de margen); tras el 4e eso pasa ya a 20°. El pliegue sigue activo con una pieza aislada. `FUERA_HUESO` no mira el peroné | **(a)** Sin pliegue mientras hay una pieza aislada: no hay con qué chocar. **(b)** Añadir el peroné a `FUERA_HUESO` y al test. **(c)** Decidir por el total del recorrido, no por el primer ángulo | (a) S. (b) y (c) M | (a) Bajo. (c) Revisar las capturas aisladas del gemelo medial |
| H5 | Pesos de la cara posterolateral más el pliegue: el bíceps cruza la fascia lata y la cintilla, y se le ve la cara de dentro | Tras el tope de H9, volver a medir. Si sigue: formas `flexion_*` del bíceps corto más allá de 40° con la condición absoluta de H4 | M | La ventana posterolateral (120–140°) es la misma zona |
| H3, H6, H7 | Pesos de la piel y la grasa en el muslo posterolateral; gemelos con piel lineal | Volver a medir después de H4 y H9. Lo que quede, en el ajuste de la piel (paso 6d) | L | Reexportar |
| H10 | El tendón del cuádriceps va con la rótula y el fémur no sabe de él; los ligamentos poplíteos quedaron fuera del 4e | Sacar del hueso por ángulo, como hacen las formas `_hueso`, o incluir los dos ligamentos en el 4e | M | Bajo |
| Control | El informe «Pegado al hueso» sale antes de `ajustes.mjs` | Un test unitario sobre el `.glb` final con el tope de hoy (p10 ≥ 0,85, ≤ 8 % por debajo de 0,8), para que no empeore sin verlo | S | Ninguno |

## Orden recomendado

Escrito antes de recibir las observaciones del usuario; con ellas, el primero pasa a ser H9 (a) y el segundo los
cruzados (ver «Observaciones del usuario en el móvil», abajo).

1. **H4**, isquiotibiales por la fascia: es lo más grande que se ve en la vista de entrada (13 cm² de rojo vivo a 60°)
   y de 30 a 92°, el tramo que más se usa. Opción (a).
2. **H9 (a)** y **H13 (a)**: dos cambios cortos del visor (piezas hondas sin pliegue; sin pliegue al aislar).
3. **H1**: capas separadas en el plano del pliegue (o `polygonOffset` como paso previo).
4. **H9 (b)**: tope del pliegue junto al hueso para los músculos; después, volver a medir H5, H6, H7 y H11.
5. **H13 (b) y (c)**: peroné en `FUERA_HUESO` y formas del gemelo medial aislado.
6. El test de «Pegado al hueso» y, si se quiere bajar, buscar qué paso dobló los triángulos vueltos de la piel.
7. H10, H12 y H14, solo si se ven en el móvil.

## Observaciones del usuario en el móvil, cruzadas con lo medido

Llegaron por mensaje de la sesión que lanzó el encargo cuando la primera medida ya estaba subida; la herramienta se
amplió para ellas (continuidad grado a grado de las formas de los ligamentos, cruces por aristas, cápsula por caras y
capturas desde la capa 7).

| Observación | ¿La explica la medida? | Cifras | Capturas |
|---|---|---|---|
| 1. Los cruzados ya no se superponen, pero **saltan de forma entre 39° y 49°** | **Sí.** El salto está entre 43 y 45° | Un vértice de la forma se mueve como máximo 0,5 mm por grado en el LCA y 0,8 en el LCP (mediana de 0 a 140°). De 43 a 44°, **6,8 mm el LCA y 3,4 mm el LCP**; de 44 a 45°, otros 3,2 mm el LCA. Fuera de 42–48° ningún paso pasa de 1,0 mm. Los colaterales no saltan (1,1 y 0,9 mm por grado, constantes). Ninguno dentro del otro de 0 a 140° | — (es un salto entre dos ángulos) |
| 2. Vasos poplíteos | En parte | No atraviesan el fémur (0 aristas) ni, la vena, la tibia; la arteria roza la tibia con 2–3 aristas a 46, 120 y 140°. **A 140° cortan la piel por dentro del pliegue**: arteria 37 aristas, nervio tibial 66, peroneo común 76 (vena, 0); desde fuera no se ve (0 mm²). Plegado sobre sí mismos: 10 / 14 triángulos vueltos la vena y 5 / 8 la arteria a 92 / 120°, y **370 y 179 a 140°**. Safena menor: corta la piel a 120–140° (52 y 48 aristas) y la tibia a 140° (64 aristas, 155 vértices), solo con pliegue. No se midió a 80, 100, 110 ni 130° | `140-posterior-sin-piel.png` |
| 3. Colateral medial «mal» en la flexión | Sí, tres cosas | **Superficial (su forma):** entra en el epicóndilo femoral, 8 / 24 / 40 / 43 vértices nuevos a 30 / 60 / 92 / 140°, hasta 3,2 mm (p95); en la tibia, hasta 16 vértices y 1,1 mm; no toca el menisco; corta la cápsula a 120–140° (4 y 9 aristas). **Se cruza con el profundo** el doble que en reposo de 30 a 60° (58 aristas; 25 en reposo). **Profundo:** el pliegue lo mete en el fémur de 46 a 92° (24 vértices, 4 mm; 0 sin pliegue). Además la forma es una banda recta entre inserciones, que en flexión queda como una barra por detrás del cóndilo | `60-medial-capa7.png`, `92-medial-capa7.png` |
| 4. La cápsula atraviesa los cóndilos femorales | **Sí: es H9, y lo causa el pliegue** | Dentro del fémur, nuevo respecto al reposo (113 de 1671 vértices ya están dentro): 348 vértices a 46° y 439 a 140°; **sin pliegue, 0–10**. Por caras a 92°: lateral 100 (p95 14 mm, máx 16), posterior 133 (8,6), medial 106 (7,4), anterior 32 (4). Empieza entre 30 y 46°, justo donde entra el pliegue. En la tibia: 9 a 92°, 82 a 120° y 151 a 140°, casi todo posterior (hasta 10 mm); sin pliegue, 11–14 | `46-posterior-capa7.png`, `92-posterolateral-capa7.png`, `120-posterior-capa7.png` |

**Cruzados: (a) o (b).** Recomiendo **(a)**, formas calculadas fuera del visor, ángulo a ángulo, como las de
`envolventes.mjs`. El salto no es un defecto de ajuste sino de método: `separarCruzados()` resuelve cada ángulo desde
cero y entre 43 y 45° cambia de solución (6,8 mm en un grado, trece veces lo normal). Calculadas fuera, cada ángulo
puede partir de la solución del anterior y el visor solo mezcla dos formas vecinas, así que el movimiento por grado
queda acotado por construcción; además ahorra los 3 ms por movimiento del deslizador. Coste: una sesión M y unos 100
KB si van cada 10° (816 vértices × 14 formas). Límite: solo cubre la flexión; en el Lachman, los cajones y las
rotaciones seguiría la forma calculada en el visor (donde no se han visto saltos, y no se han medido aquí). La opción
(b), bandas sin retorcer, quita el salto con seguridad pero deshace lo que el usuario pidió el 2026-12-06 (el mismo
diseño dentro y fuera del movimiento). No he medido cómo quedaría (a): la cifra a comprobar después es que ningún
paso de un grado pase de 1 mm.

**Con esto cambia el orden recomendado:** la observación 4 es lo que el usuario ya ve, y su arreglo es el más corto
(H9 (a): sacar del pliegue la cápsula y las demás piezas articulares hondas, entre ellas el LCM profundo). Pasa a ser
el **primer arreglo**; después los cruzados (a), y luego H4 y el resto como estaba. El LCM superficial en el
epicóndilo necesita aparte que `formaLigamento()` se apoye en el hueso en vez de ir en línea recta.

Sin observación del usuario todavía: H1–H3 (con «Piel», a 120–140°, desde delante y por dentro), H4 (al entrar en el
movimiento, sin piel, de 40 a 90° desde atrás) y H5 (a 120–140° desde atrás y por fuera).

## Revisión del paso 1 en el móvil (usuario, 2026-12-06)

El usuario dio por buenos los cuatro puntos del paso 1 y mandó seis capturas con cinco cosas más. Ninguna la
introduce el paso 1; tres son hallazgos nuevos (H15–H17), una confirma H4 y la última es una pregunta. Para medirlas
la herramienta ganó tres cosas: hueso con hueso **por caras** (antes solo por vértices), `--aislados a,b` y
`--sin-tope` (el visor con el pliegue entero, como antes del paso 1).

| # | Qué vio | Dónde y cuándo | Qué sale al medir | ¿Es del paso 1? |
|---|---|---|---|---|
| H15 | **El cóndilo femoral parece hundirse en la meseta tibial** | 99°, lateral y posterolateral, capas hondas | **El hueso no entra en el hueso**: 0 cm² de fémur dentro de la tibia y de tibia dentro del fémur a 0, 35, 40, 50… 140° (superficie muestreada cada 1 mm; por vértices se quedaba corto, el fémur tiene 905 y la tibia 571). Lo que pasa es que **se cierra el hueco entre los dos** (no hay piezas de cartílago, así que ese hueco es lo único que los separa): en el lado lateral, 4,7 mm a 0°, 2,2 a 50°, 0,9 a 70°, **0,5 a 90°**, 1,0 a 100°, 2,0 a 120° y 3,3 a 140°; en el medial, 3,1 a 35°, 2,1 a 80°, **1,0 a 100–110°**, 2,7 a 140°. Y **el fémur sí entra en los meniscos**: en el lateral 0,25 cm² ya en reposo, 1,1 a 35°, **1,8 cm² y 2,3 mm de hondo a 70°**, 1,6 a 100°, 0,5 a 140°; en el medial casi nada hasta 40°, **0,56 cm² y 1,3 mm a 100°**, 0 a 140° | No. Huesos y meniscos son rígidos y el pliegue no los toca |
| H16 | **El tendón de origen del poplíteo se arruga en acordeón** | 76°, lateral, poplíteo aislado con «Hueso» opaco | El acordeón **está igual sin pliegue alguno**: aristas dobladas en ángulo agudo, 41 en reposo y **98 a 76° sin pliegue**, 98 con el pliegue entero (antes del paso 1) y 102 con el paso 1. Viene de los pesos: los 39 vértices del origen van con el fémur, el vientre con la tibia y entre los dos solo hay 35 vértices; **49 aristas saltan más de 0,3 de peso de un vértice al siguiente y 17 más de 0,6** (p95 de la pendiente 0,17 por mm; una banda lineal de 40 mm da 0,025) | **No lo crea, pero ahora se ve.** Antes el pliegue arrastraba ese origen 6 mm de media (hasta 14,5) y metía 12 de sus 39 vértices en el cóndilo (17 a 93°, hasta 2,9 mm): quedaba aplastado y medio escondido en el hueso. Con el tope del paso 1 el pliegue lo mueve 0,5 mm de media, ninguno entra en el hueso, y el acordeón de los pesos queda a la vista |
| H17 | **El extremo proximal del gemelo medial se ve cortado, con borde dentado** | 93°, gemelo medial aislado con «Hueso» opaco | El origen (502 vértices con peso de tibia < 0,3) **no lo mueve el pliegue ni antes ni después del paso 1: 0,0 mm**. El borde dentado es la malla de la inserción tal como viene, pegada al fémur, y es igual a 0°. Lo que cambia con la flexión es el tramo de paso (432 vértices): aristas dobladas 113 en reposo, **375 a 93° sin pliegue**, 360 con el pliegue entero y 382 con el paso 1. Es el músculo aislado doblándose solo con la piel lineal: sus formas `aislado_*` son todas `_hueso` (H13) | No. Mismo origen, y en el tramo de paso las tres cifras son equivalentes |

**D. Isquiotibiales por la fascia a 109°, vista posteromedial: es H4.** Medido a 92° desde posteromedial, 464 mm² de
semimembranoso y 740 de semitendinoso; a 120°, 306 y 248. Es lo que arregla el paso 3.

**E. El gemelo se ve más aplanado al final de la flexión (131°, con piel, sobre los cortes).** Sí, es el pliegue: a
partir de 30° aplasta contra el plano bisector lo que queda a menos de 5 mm de él, sin conservar el volumen, y a 131°
la pantorrilla ya toca el muslo en toda su longitud, así que el aplastamiento llega hasta el corte. No se buscaba como
efecto: es el precio de que la pantorrilla no atraviese el muslo. El paso 1 lo **redujo**, no lo creó: superficie de
gemelo aplastada, medial 12,4 / 40,8 / 84,9 cm² a 92 / 120 / 140° antes y **0,6 / 14,1 / 46,6** después; lateral
6,5 / 23,7 / 76,0 antes y **2,0 / 10,9 / 50,9** después. Para que no se aplane haría falta repartir el volumen hacia
los lados (un abombamiento en el sombreador, proporcional a lo aplastado), que hoy no existe.

**Causas y propuestas (no se arregla nada de esto ahora):**

- **H15.** Lo confirma la bisagra: la tibia solo gira sobre el eje transepicondíleo, sin rodadura ni deslizamiento, y
  los meniscos van fijos a la tibia. El cóndilo lateral no es un círculo alrededor de ese eje, y el hueco lateral pasa
  de 4,7 a 0,5 mm. En la rodilla real el fémur rueda hacia atrás sobre la meseta, más en el lado lateral, y los
  meniscos se van con él. Tres salidas: **(a)** un acoplamiento más en la flexión, como el `acercar` de la rótula:
  la tibia se separa del fémur unos milímetros según el ángulo, lo justo para mantener el hueco; corto (S), pero es
  una cifra nuestra, sin fuente. **(b)** rodadura hacia atrás con cifras publicadas (traslación posterior del contacto
  por cóndilo y rotación interna acoplada) y meniscos que retroceden: es lo anatómico, pero exige una fuente leída y
  revisión del usuario (regla de la Fase R), cambia la pose de la tibia y con ella todo lo ajustado a la bisagra
  (pesos, formas, tope del pliegue, pruebas con cifras): L. **(c)** solo los meniscos: que cada uno se deslice hacia
  atrás lo necesario para no entrar en el cóndilo, calculado ángulo a ángulo; quita los 1,8 cm² de menisco pero no
  abre el hueco entre los huesos: S–M. Recomiendo decidirlo antes de dar por cerrados los cruzados: sus formas se
  calculan para la pose de la tibia en cada ángulo y, si esa pose cambia, hay que volver a generarlas (es volver a
  lanzar el guion, no rehacerlo).
- **H16.** En `ajustes.mjs`, repartir el peso a lo largo del tendón del poplíteo (como en los vasos, media a lo largo
  de la pieza) para que ninguna arista salte más de 0,1; o darle formas `flexion_*` como a los isquiotibiales. S–M.
  Riesgo: el poplíteo volvió a estar fuera de la tibia con el tope del paso 1; hay que volver a generar el tope y medir.
- **H17.** Es H13 (c): formas de doblado para el gemelo medial aislado. El borde dentado de la inserción es de la malla
  de origen; alisarlo sería un retoque del exportador (S), solo estético.

## Relevo (2026-12-07, plan de cierre terminado: pasos 1 a 5)

Para una sesión que no ha visto la conversación en la que se hizo esto. Rama `claude/medicion-flexion-1796558884`.

### Estado

| Paso | Qué | Estado |
|---|---|---|
| Medición | Herramienta, tabla de hallazgos H1–H14, causas y orden | Hecha |
| 0 | Por qué «Pegado al hueso» y los triángulos vueltos de la piel salían peor que lo documentado | Hecho: cambió el modelo, no la medida |
| 1 | Lo articular hondo fuera del pliegue y tope del pliegue por vértice (`modelos/rodilla-pliegue.json`) | Hecho y **revisado por el usuario en el móvil** |
| 2 | Cruzados sin salto, calculados fuera del visor (`modelos/rodilla-cruzados.json`) | Hecho y **revisado por el usuario en el móvil** (flexión y tests: sin saltos ni cruces) |
| 3 | Semimembranoso y semitendinoso que asomaban por la fascia de 30 a 120° (H4) | Hecho y **dado por bueno por el usuario** («salvo que ahora se nota el bíceps femoral al flexionar») |
| 4 (cierre 1) | Los dos bíceps que asomaban por la fascia a 92–140° (H5) | Hecho y **revisado por el usuario en el móvil (2026-12-07)** |
| 5 (cierre 2) | Colateral medial: la banda superficial rodea el hueso y la porción profunda queda debajo (`modelos/rodilla-colateral.json`) | Hecho y **revisado por el usuario en el móvil (2026-12-07)**; la «zona púrpura» de su captura 3: sin incidencia (usuario, 2026-12-07) |
| 6 (cierre 3) | Cartílago articular (fémur, mesetas tibiales, rótula): tres piezas dibujadas por PhysiQ (`tools/modelo-3d/cartilago.mjs`), 93 en total | Hecho y **revisado por el usuario en el móvil (2026-12-07)**; el cuarto inferior de la rótula sin cartílago sigue sin fuente leída (sería Grelsamer, Proctor y Bazos 1994 (Am J Sports Med 22(1):61-6, doi 10.1177/036354659402200111), pendiente de que el usuario aporte el PDF o un texto de anatomía) |
| 7 (cierre 4) | H15: los meniscos **se amoldan** al cóndilo por ángulo (`modelos/rodilla-meniscos.json`, `tools/modelo-3d/meniscos.mjs`); deslizarlos hacia atrás, que era la opción (c), empeoraba la entrada del cóndilo (medido) | Hecho y **revisado por el usuario en el móvil (2026-12-07)**; que no retrocedan, aceptado como límite por ahora: hay un experimento de rodadura del fémur en marcha en la rama `claude/rodadura-rodilla` (fase 1: versión simple con Rajagopal 2016, con punto de decisión); si sale bien, este límite cambiará |
| 8 (cierre 5) | Medición final; H18 arreglado (`separa` en tres tests, `tools/modelo-3d/separar-tests.mjs`); criterio de «suficientemente bueno» con cifras (`tools/modelo-3d/criterio-rodilla.mjs`); «Límites conocidos de la rodilla» y «Lecciones para las siguientes articulaciones» en `docs/entrena-3d.md` | Hecho y **revisado por el usuario en el móvil (2026-12-07)**: todo dado por bueno, también los límites propuestos (lista abajo) |

Desde el 2026-12-06 hay un **plan de cierre** acordado con el usuario: `docs/encargos/entrena-3d-cierre-rodilla.md`
en la rama `ccr-6f05e0a2-i1hynl` (`git fetch origin ccr-6f05e0a2-i1hynl && git show
FETCH_HEAD:docs/encargos/entrena-3d-cierre-rodilla.md`; las capturas del usuario, en
`docs/encargos/capturas-cierre-rodilla/` de esa rama). Cinco pasos en orden; el usuario **no revisa entre pasos**,
sino al final, así que ya no se para a esperarle: al terminar cada paso se avisa a la sesión coordinadora y se sigue
(o se pide relevo). Lo que debe mirar en el móvil se va acumulando en esos avisos.

Regla acordada con el usuario: un arreglo por paso; en cada uno medir antes y después, pasar `node tests/unit.js` y
las secciones de humo `entrena-3d*` (sin subir topes de pruebas ya existentes para que pasen), documentar aquí y en
`docs/entrena-3d.md` y subir. (Hasta el paso 3 se paraba a esperar la revisión del usuario; con el plan de cierre,
no.) Si un paso sale peor que lo que arregla, se revierte y se dice en el aviso.

### Arreglo tras la revisión: la inserción femoral del LCM (2026-12-07, pendiente de revisión del usuario)

El usuario, con el cierre ya revisado, mandó una captura a 118° (vista anterior): la inserción femoral del LCM
superficial quedaba oblicua y tocaba el epicóndilo por un punto. Era el precio anotado del paso 5 (la banda giraba
entera con la recta entre inserciones y su extremo se apartaba hasta 4 mm). Ahora la huella femoral va rígida con el
fémur y la banda sale de ella curvándose (una polea de 5 mm) hacia la tibia; `rodilla-colateral.json` regenerado.

| Qué | Antes | Después |
|---|---|---|
| Huella femoral: cuánto se mueve respecto al fémur (flexión, 30 / 60 / 90 / 118 / 140°) | 2,8 / 5,4 / 7,9 / 10,3 / 12,0 mm | 0 (72 vértices rígidos); 0,8 mm como mucho en los 6 siguientes |
| Tramos que tocan el fémur en reposo: cuánto se separan (mismos ángulos) | 1,6 / 2,2 / 2,4 / 2,9 / 2,7 mm | 0 |
| Lo mismo en los tests (lo peor) | 9,4 mm de movimiento (cajón posterior), 2,8 de separación (rotación a 90°) | 0 · ≤ 0,1 mm |
| Banda dentro de fémur / tibia / menisco medial / porción profunda (`colateral.mjs --comprobar`, lo peor) | 0, salvo 0,2 mm de fémur en la rotación a 90° | 0, salvo 0,1 mm de fémur en las dos rotaciones |
| Lo que se aparta la banda, flexión · cajón posterior | 4,3 · 5,9 mm | 6,8 · 6,5 mm (nunca en la huella) |
| Mayor movimiento de un vértice del LCM en un grado (tope 1,3) | 1,13 mm | 1,23 mm |
| LCM en grácil / sartorio / semimembranoso (vértices, lo peor) | 37 / 28 / 50 | 23 / 17 / 33 |
| Criterio de cierre (`medir-flexion.mjs --criterio`) | se cumple | se cumple, sin subir topes |

**Precio:** al final de la flexión la banda hace un gancho anguloso junto al epicóndilo (gira unos 120° en 5 mm) y
se aparta más en su tramo medio. **Qué mirar en el móvil:** capas articulares con «Hueso» opaco, flexión de 90 a 140°
desde anterior y desde medial: la inserción femoral apoyada en el epicóndilo con toda su anchura, sin la barra que
salía hacia fuera; que el gancho se vea natural; y lo mismo en valgo a 0 y 30°, varo, cajones, Lachman y rotaciones.
Detalle, lo probado y descartado: `docs/entrena-3d.md`, «La inserción femoral del colateral medial queda pegada al
epicóndilo». `node tests/unit.js` 983 de 983; humo `entrena-3d*` en verde.

### Regla de relevo

Pedida por el usuario a través de la sesión coordinadora (2026-12-06), para todas las sesiones de este plan:

- Si la ventana de contexto pasa de un 50 % de uso (o antes, si se ve que el paso no cabe), no esperar a llenarla:
  dejar el trabajo en un punto estable, actualizar este «Relevo» (estado exacto, qué falta, las cifras «antes» que ya
  se tengan y cómo se regeneran), hacer commit y push, y avisar a la sesión coordinadora de que hace falta relevo y
  con qué modelo. Ella lanza la sesión siguiente.
- Al terminar un paso, aunque quede contexto: el aviso normal (qué cambió, antes → después, qué mirar en el móvil) y
  parar.
- Modelo recomendado por tipo de tarea: **Fable** para lo que cambia geometría, pesos, formas, exportador o el visor
  3D, y para las mediciones; **Opus** para cambios acotados de interfaz o CSS (por ejemplo, la cabecera del inicio en
  3D en pantalla ancha) y para documentación.

### Qué revisar en el móvil (lista única del plan de cierre, pasos 1 a 5)

Vista previa: https://claude-medicion-flexion-1796558884-physiq-assessment.edu-gamboa-rodriguez.workers.dev/entrena
(rodilla → «Explorar en 3D» → Movimiento). Por orden de lo que más importa:

1. **Vista de entrada, flexión de 0 a 120°, sin piel** (como entra el visor), girando por detrás: desde
   posterolateral y desde arriba y atrás ya no debe verse la franja roja del bíceps (paso 1; su captura 1). Quedan
   motas del bíceps largo junto al pliegue a 120° y algo de gemelos: ¿le valen como límite?
2. **Los dos bíceps aislados**, de 60 a 140° (paso 1): que no se doblen en codo ni se metan en el hueso.
3. **Colateral medial** (paso 2), capas articulares con «Hueso» opaco: a 51° la porción profunda ya no pasa por
   delante de la superficial y a 129° el LCM no atraviesa la tibia (sus capturas 2 y 3); lo mismo en valgo a 0° y 30°
   y en varo. Precio que debe juzgar: al final de la flexión el extremo femoral de la banda queda hasta 4 mm separado
   del epicóndilo (**arreglado el 2026-12-07** tras su captura a 118°: ver «Arreglo tras la revisión», arriba).
4. **Pregunta abierta (su captura 3, LCM a 129°):** preguntaba si es normal la porción profunda en una «zona
   púrpura»; en la captura no se identifica ninguna zona púrpura (se ven el LCM en gris, las bolsas en azul y la
   cápsula translúcida). ¿Cuál es? Si la señala o manda otra captura, se mira. **Cerrada: sin incidencia
   (usuario, 2026-12-07)**; dio por buena la revisión sin volver a plantearla.
5. **Cartílago** (paso 3): capa 9 en reposo (fémur, mesetas y rótula, de otro color que el hueso), su ficha (grosor
   y fuente, «dibujado por PhysiQ»), aislarlo para ver el grosor, y en el movimiento que no se vea entrar uno en
   otro. Decide: el cuarto inferior de la rótula va sin cartílago (regla sin fuente leída).
6. **Meniscos** (paso 4): en el movimiento con «Hueso» translúcido y en la capa 8, de 30 a 120° y en los tests, el
   cóndilo apoya en el menisco sin atravesarlo (se le hunde la cara de arriba). **No retroceden al flexionar** (el
   modelo es una bisagra sin rodadura): ¿le vale como límite, o quiere la rodadura (opción b de H15, obra grande)?
7. **Tres tests** (paso 5, H18): cajón posterior a 90°, rotación de la tibia a 90° y deslizamiento lateral de la
   rótula, con «Hueso» opaco y llevando el deslizador al final: el hueso ya no entra en el de enfrente; a cambio la
   tibia se separa hasta 2 mm y la rótula sube hasta 2,7 mm por el borde de la tróclea. ¿Se ve natural?
8. **Sin saltos:** mover despacio el deslizador de la flexión de 0 a 140° mirando cruzados, LCM y meniscos.
9. **Límites que se le proponen aceptar** (`docs/entrena-3d.md`, «Límites conocidos de la rodilla»): lo de 130–140°
   (gemelos aplastados, grasa a través de la piel, parpadeo en el pliegue), los ligamentos poplíteos arqueado y
   oblicuo dentro de la tibia desde 60° (capa honda, hueso opaco, vista posterior), el LLE recto y las piezas
   aisladas en ángulos extremos.

**Revisión del usuario (2026-12-07).** Lo revisó en el móvil y lo dio todo por bueno (pasos 1 a 5, criterio, límites
y lecciones), también los límites del punto 9. Dos matices:

- **Cartílago de la rótula (punto 5):** el cuarto inferior sin cartílago sigue **sin fuente leída**. La fuente sería
  Grelsamer, Proctor y Bazos 1994 (Am J Sports Med 22(1):61-6, doi 10.1177/036354659402200111); pendiente de que el usuario aporte
  el PDF o un texto de anatomía.
- **Meniscos que no retroceden (punto 6):** aceptado como límite por ahora. Hay un experimento de rodadura del fémur en marcha en la rama `claude/rodadura-rodilla` (fase 1: versión simple con Rajagopal 2016, con punto de decisión); si sale bien, este límite cambiará.

### Cifras del cierre (paso 8; medición completa final del 2026-12-07)

- La medición de la flexión **no cambia** respecto a la del paso 7 (el arreglo de este paso solo toca tres tests):
  todo lo que asoma por la fascia 108 / 315 / 623 / 767 / 1152 / 1301 mm²; todo lo que entra en hueso o menisco 40 / 60
  / 141 / 393 / 708 / 1901 vértices; piel vuelta 0 / 0 / 25 / 161 / 262 / 330; hueso con hueso 0 cm²; IoU 0,9936;
  «Pegado al hueso» 6,9 %. La tabla del criterio, con sus topes, en `docs/entrena-3d.md`, «Criterio de cierre de la
  rodilla». **Criterio: se cumple** (`medir-flexion.mjs --criterio`).
- H18, antes → después (`separar-tests.mjs --comprobar`): cajón posterior 1,90 mm dentro → 0,23 mm de holgura;
  rotación a 90° 0,52 → 0,22; deslizamiento de la rótula 2,28 → 0,27. Cóndilo en los meniscos en el cajón posterior
  1,5 → 0,19 mm. LCM en los tests, tras regenerar: 0 mm en todos salvo 0,2 mm de fémur en la rotación a 90° (igual
  que antes).
- `node tests/unit.js`: 983 de 983. Humo `entrena` y las seis `entrena-3d*`, en verde (en `entrena-3d-movimiento`, el cajón posterior comprueba ahora los 12 mm más los 2,2 mm que se aparta).

### Cifras del paso 7 (meniscos amoldados): antes → después, misma medición completa

- Fémur dentro del menisco lateral, de 0 a 140°: 0,25 / 0,94 / 1,41 / 1,71 / 1,59 / 1,1 / 0,52 cm² → 0 en todos; del
  medial, hasta 0,56 → 0. Cartílago del fémur en los meniscos: hasta 2,88 y 0,8 cm² → 0,01 como mucho.
- Todo lo que entra en hueso o menisco a 30 / 46 / 60 / 92 / 120 / 140° (guion de esta sesión): 89 / 142 / 252 / 525 /
  808 / 1955 → 40 / 60 / 141 / 393 / 708 / 1901.
- Por fuera, nada: fascia 108 / 315 / 623 / 767 / 1152 / 1301 mm², piel, holguras e IoU (0,9936), idénticos.
- La herramienta, grado a grado: cóndilo con su cartílago dentro del menisco lateral 4,7 → 0,05 mm y del medial 2,7 →
  0,06 en la flexión; tests ≤ 0,1 mm salvo el cajón posterior (6,7 → 1,5 mm; H18).
- `node tests/unit.js`: 981 de 981. Humo `entrena` y las seis `entrena-3d*`, en verde.
- Estas son las cifras de referencia vigentes para el paso 5 (con la medición guardada fuera del repo: hay que
  lanzarla una vez para tener el «antes»).

### Cifras del paso 6 (cartílago): antes → después, misma medición completa

- Por fuera no cambia nada: lo que asoma por la fascia sin piel 108 / 315 / 623 / 767 / 1152 / 1301 mm² antes y después;
  triángulos vueltos de la piel, holguras fémur–tibia (medial 0,3 / 2,9 / 3,1 / 3,0 / 1,4 / 1,1 / 2,7 mm de 0 a 140°;
  lateral 4,7 / 4,0 / 2,5 / 1,7 / 0,5 / 2,0 / 3,3) e IoU de la pose (0,9936), idénticos. Las 90 piezas anteriores tienen
  los mismos vértices, pesos y formas; `rodilla-cruzados.json` y `rodilla-colateral.json` regenerados salen iguales
  salvo la huella del `.glb`.
- Cartílago contra cartílago y contra el hueso de enfrente, de 0 a 140°: 0 cm² en los cuatro pares.
- Lo nuevo que cuenta la medición es el mismo H15 visto con la pieza nueva: el cartílago del fémur entra en los
  meniscos como entraba el fémur (lateral 0,3 / 1,4 / 2,3 / 2,9 / 2,7 / 1,8 / 0,5 cm² de 0 a 140°; el fémur solo, 0,25 /
  0,94 / 1,41 / 1,71 / 1,59 / 1,1 / 0,52: la superficie del cartílago está muestreada más fina). Por eso «todo lo que
  entra en hueso o menisco» sube de 58 / 94 / 185 / 447 / 759 / 1946 a 89 / 142 / 252 / 525 / 808 / 1955 vértices con el
  guion de esta sesión (`b` que empieza por fémur, tibia, peroné, rótula o `menisco_`): son los vértices del cartílago
  dentro de los meniscos. Es la entrada del paso 4.
- En los tests (no medidos hasta ahora): **H18**, abajo.
- `node tests/unit.js`: 977 de 977.

### Cifras de referencia de antes del paso 6 (después del paso 4)

- Comprobación de la pose: IoU mínimo de silueta 0,9936 (se exige ≥ 0,985).
- «Pegado al hueso»: mediana 1,00, p10 0,88, 6,9 % por debajo de 0,8 (antes del paso 4: 6,8 %; antes del 3: 6,6 %).
- Piel, triángulos vueltos con pliegue a 30 / 46 / 60 / 92 / 120 / 140°: 0 / 0 / 25 / 161 / 262 / 330.
- Cápsula dentro del fémur (vértices nuevos) a 46 / 60 / 92 / 120 / 140°: 0 / 1 / 5 / 7 / 10.
- Todo lo que entra en hueso o menisco a 30 / 46 / 60 / 92 / 120 / 140° (suma de `pares[].porAngulo[g].nuevos` con
  `b` fémur, tibia, peroné, rótula o menisco): 73 / 120 / 225 / 514 / 848 / 2058 (antes del paso 4: … / 2059; la sesión
  del paso 3 daba 65 / 108 / 213 / 494 / 811 / 1971 contando de otra forma: comparar siempre dos `medicion.json` con el
  mismo guion).
- Cruzados: mayor movimiento de un vértice en un grado, LCA 0,93 mm y LCP 0,83; ninguno dentro del otro; LCA en el
  fémur 0 / 0 / 1 / 1 / 3 / 2 vértices a 30–140° y LCP en la tibia 1 / 0 / 0 / 0 / 1 / 1.
- Hueso con hueso: 0 cm². Holgura fémur–tibia lateral 4,7 / 4,0 / 2,5 / 1,7 / 0,5 / 2,0 / 3,3 mm (sin cambios).
- H4 (paso 3), sin cambios: quedan 25–29 mm² de semitendinoso a 60° desde atrás y 36–38 a 92–120° desde
  posteromedial. Triángulos vueltos con pliegue a 30 / 46 / 60 / 92 / 120 / 140°: semimembranoso 9 / 19 / 29 / 142 / 244 /
  347; semitendinoso 2 / 10 / 23 / 46 / 81 / 144.
- H5 (paso 4): tabla de «Arreglos hechos». Queda bíceps largo: 254 mm² a 120° desde posterolateral, 90–99 desde
  inferolateral a 120–140°. Triángulos vueltos: bíceps corto 0 / 4 / 10 / 47 / 136 / 236; largo 4 / 12 / 26 / 89 / 198 / 326.
- Todo lo que asoma por la fascia sin piel (`visible.sinPiel[*].asomaFascia.*.nuevos` × 2,25, 12 vistas): 108 / 315 /
  623 / 767 / 1145 / 1276 mm². Lo mayor que queda son los gemelos (H6) y el bíceps largo a 120°.
- `node tests/unit.js`: 971 de 971.

### Herramientas

| Orden | Para qué | Tarda |
|---|---|---|
| `node tools/modelo-3d/medir-flexion.mjs --salida <carpeta fuera del repo>` | La medición completa: `informe.md`, `medicion.json`, `geo/`, `capturas/` | unos 6–10 min |
| `… --reusar` | Volver a medir sobre la geometría guardada, sin navegador | unos 3 min |
| `… --rapido` | Solo comprobación de la pose, triángulos vueltos y «Pegado al hueso» | 1–2 min |
| `… --angulos 0,76,93 --aislados popliteo,gemelo_medial` | Otros ángulos; aislar otras piezas en vez de los músculos con solo juego «aislado» | — |
| `… --sin-tope` | El visor con el pliegue entero, como antes del paso 1 (para comparar) | — |
| `… --sin-fotos`, `--sin-continuidad`, `--paso 1.5` | Sin capturas; sin la serie grado a grado de los ligamentos; separación de los rayos | — |
| `… --salida <carpeta> --tope modelos/rodilla-pliegue.json` | Escribe el tope del pliegue por vértice | 14 s |
| `node tools/modelo-3d/cruzados.mjs` | Escribe `modelos/rodilla-cruzados.json` y lo comprueba grado a grado | unos 2 min |
| `node tools/modelo-3d/colateral.mjs` (`--comprobar` solo comprueba) | Escribe `modelos/rodilla-colateral.json` (LCM superficial, flexión y tests) y lo comprueba antes/después | unos 5 min |
| `node tools/modelo-3d/descomprimir.mjs modelos/rodilla.glb <a.glb>` → `node tools/modelo-3d/cartilago.mjs <a.glb> <b.glb>` → `node tools/modelo-3d/comprimir.mjs <b.glb> modelos/rodilla.glb` | Vuelve a dibujar el cartílago sobre el modelo publicado (sustituye sus tres piezas) e imprime el contacto en la flexión y en los tests | 1 min |
| `node tools/modelo-3d/meniscos.mjs` (`--comprobar` solo comprueba; `--deslizar` mide el deslizamiento rígido descartado) | Escribe `modelos/rodilla-meniscos.json` (cuánto baja cada vértice de cada menisco, por movimiento y valor) y lo comprueba grado a grado; sin navegador | 1,5 min |
| `node tools/modelo-3d/separar-tests.mjs` (`--comprobar`: holgura mínima de cada test con los datos actuales) | Calcula las tablas `separa` de `data/movimientos3d.js` (se pegan a mano); sin navegador | 1,5 min |
| `node tools/modelo-3d/medir-flexion.mjs --salida <carpeta> --criterio` · `node tools/modelo-3d/criterio-rodilla.mjs <medicion.json>` | La medición completa evalúa el criterio de cierre y sale con 2 si no se cumple; lo segundo, sobre una medición guardada | — |
| `node tools/modelo-3d/cruzados.mjs --comprobar [--sin-archivo]` | Solo comprueba (con `--sin-archivo`, el visor calculando desde cero, como antes del paso 2) | 1 min |
| `node tools/modelo-3d/ajustes.mjs <rodilla-sin-comprimir.glb> <ajustada.glb>` | Los ajustes del paso 7a sobre el exportado sin comprimir | **5,5 min** (no 11 s) |
| `node tools/modelo-3d/trasplantar-pesos.mjs <publicado descomprimido> <ajustada.glb> <salida.glb> a,b` | Trae al modelo publicado solo los pesos de esas piezas | 1 s |
| `node tools/modelo-3d/envolventes.mjs <entrada> <salida> --solo a,b` | Rehace solo las formas de esas piezas | 10 s |

**Si cambia `modelos/rodilla.glb`, regenerar por este orden:** las tablas `separa` (`separar-tests.mjs`; también si cambia la flexión o el recorrido de un test), `rodilla-meniscos.json` (`meniscos.mjs`; va por vértice), `rodilla-pliegue.json` (`--tope`), después
`rodilla-cruzados.json` y `rodilla-colateral.json` (`colateral.mjs`; mide contra huesos, menisco medial y porción
profunda ya posados). Cuatro pruebas unitarias fijan el SHA-256 del `.glb` en cada archivo y fallan si no se hace.
`rodilla-cruzados.json` se regenera también si cambian las inserciones, el eje o los acoplamientos de la flexión, o
`separarCruzados()`.

**Cambiar pesos (`ajustes.mjs`) sin publicar un modelo distinto en lo demás** (lo que se hizo en el paso 3; detalle y
órdenes en `docs/entrena-3d.md`, «Los isquiotibiales giran con su fascia»): reexportar con Blender desde Z-Anatomy
funciona en el contenedor (git + `pip install bpy==5.2.5`, unos 10 min), pero **ya no sale byte a byte igual que el
publicado**: mismas posiciones y mismos pesos en 74 de las 90 piezas; la grasa poplítea y la plica salen con 25 y 37
vértices más, y 14 vasos difieren en 5–120 vértices (las tapas huecas). Por eso no se publica el reexportado: de él se usa `rodilla-sin-comprimir.glb` (queda
en `/tmp/tmp*/`), se le pasa `ajustes.mjs` con el cambio y con `trasplantar-pesos.mjs` se traen al modelo publicado
(descomprimido) solo los pesos de las piezas que cambian; luego `envolventes.mjs --solo`, `comprimir.mjs`, tope y
cruzados. Control hecho: con `ajustes.mjs` sin cambiar, el trasplante no cambia ningún vértice; y el `ajustes.mjs`
final reproduce exactamente los pesos publicados.

Para comparar dos mediciones basta leer los dos `medicion.json` (claves `pares`, `vueltos`, `aplastado`, `visible`,
`continuidad`, `huesos`, `holguraFemurTibia`; lo que asoma por la fascia está en `visible.sinPiel["<ángulo>|<vista>"]
.asomaFascia.<pieza>.nuevos`, en rayos: × paso² = mm²). Las medidas quedan fuera del repo: una sesión nueva tiene que
lanzar la medición completa una vez para tener su «antes».

Entorno: las capturas y medidas usan Chromium con swiftshader; para servir la app a mano, `npx serve . -l 3000` en
segundo plano. Desde el entorno en la nube no se alcanza `*.workers.dev`: la vista previa de Cloudflare la abre el
usuario en el móvil y no se puede comprobar desde aquí que se haya construido.

### Probado y descartado

- **Paso 1.** Tope del pliegue sin herencia a las capas de encima: los gemelos asomaban por la fascia crural (+250–380
  mm²) y la grasa por la piel (+100 mm² a 60–92°). Herencia a 30 mm en vez de 20: +17 % de triángulos vueltos en la
  piel. El poplíteo no va en `HONDAS_SIN_PLIEGUE` (es un músculo): lleva tope.
- **Paso 2.** Cada ángulo desde el anterior pero sin apartar del hueso: quitaba el salto y metía el LCA en el fémur a
  120–140° (14 y 24 vértices, hasta 4,6 mm). La opción (b), bandas sin retorcer, no se probó: deshacía el diseño que
  pidió el usuario.
- **Paso 3.** *La opción (a) del plan, formas con la condición absoluta bajo la fascia:* sin el pliegue del visor, las
  fascias del hueco poplíteo se hunden 10–40 mm con la piel lineal, así que «meter el músculo 1,5 mm por debajo de la
  fascia» lo empuja vértice a vértice hasta 40 mm y lo arruga (semimembranoso, 172 triángulos vueltos a 60° y 630 a
  120°, frente a 67 y 205). Habría que calcular las formas con el pliegue puesto, que vive en el sombreador.
  *El suelo de la fascia (`SIGUE_FASCIA`) también en el semimembranoso:* con el campo ya no asoma, y el suelo le
  devolvía el codo (72 triángulos vueltos a 60° con la piel lineal; el tope de la prueba es 40). *Una forma de
  «flexion» en el semitendinoso solo a 60°* (ahorraba 2 triángulos): asomaba 180 mm² desde atrás; por eso
  `AHORRO_MIN`. *Tramos más cortos para el semimembranoso* (0/−50, 10/−45): menos codo con todo a la vista, pero
  aislado, a 90–140°, entre un 30 y un 120 % más de triángulos vueltos que el publicado; se quedó en 15/−50.
- **Paso 4 (H5).** Cada variante con su medición completa (bíceps corto + largo a 120° desde posterolateral; antes,
  509 + 209 mm²): *solo el campo para el corto*, 88 + 419; *campo y suelo de la fascia solo para el corto*, 0 + 497 (al
  retirarse el corto queda a la vista el largo que tenía detrás); *suelo para los dos sin `cerca`*, 2 + 245, pero la
  cara honda del largo subía con la fascia y se metía en la grasa poplítea (199 vértices y 1,8 mm a 30°, 6,6 mm a
  140°); *con la cintilla entre las fascias del suelo*, 61 + 322; *que además no giren más que la fascia («igualar»)*,
  0 + 479 con sigma 10 y 11 + 322 con sigma 6; *sigma 6*, 18 + 225 sin `cerca` y 14 + 230 con ella, pero el corto con
  290–299 triángulos vueltos a 140° (236 con lo publicado). Lo publicado (sigma 10, `cerca` 8/20): 7 + 254.
  Para probar variantes sin tocar el repo: un guion que importa `ajustar()` y le pasa `campo4e` y `sigueFascia`
  (tres a la vez, unos 6 min), y una copia del repo por variante (`git ls-files | tar`) con su `.glb` para lanzar
  `medir-flexion.mjs` desde ella (tres mediciones a la vez, unos 11 min).
- **Paso 5 (colateral medial).** La primera versión (extremos de la banda sin apartar, con una «ventana» del 6 %; 8
  pasos por test y la flexión cada 2°; tolerancia de reposo con cualquier pieza y no con cada una) dejaba la punta
  tibial 5,6 mm dentro de la tibia en el cajón posterior y 2,5 en el varo, 0,3–0,8 mm dentro de la porción profunda
  en la flexión y 1,1–1,3 mm de tibia en las rotaciones; se cambiaron las tres cosas a la vez. Humo: `entrena-3d`
  falló una vez en «pulsación larga» con las seis secciones 3D a la vez y pasa sola; no es de este cambio (sensible
  a la carga de la máquina).
- **Paso 6 (cartílago).** *Como capa encima del hueso:* no cabe; los meniscos tocan el hueso (0,01–0,08 mm) y el
  compartimento medial está a 0,3 mm en reposo, así que va hacia dentro (detalle en `docs/entrena-3d.md`, «Cartílago
  articular»). *Sin tope hacia atrás en los cóndilos:* la bisagra lleva la meseta contra la metáfisis posterior a
  120–140° y la pintaba de cartílago (dos manchas sobre los cóndilos y una isla de 2 cm² junto al tubérculo aductor).
  *Excluir de la rótula solo lo que toca la grasa de Hoffa:* la toca en un punto; se usa el cuarto inferior (sin
  fuente). *Aristas de 2,6 mm:* 31 700 triángulos; con 4 mm, 12 300. *Cara de fuera a 0,15 mm también bajo los
  meniscos:* 3,2 cm² del cartílago tibial dentro de la cara inferior del menisco lateral; ahora el hueco con los
  meniscos en reposo también limita ese margen. *Signo de «dentro» por la cara más cercana:* falla junto al borde de
  la cáscara (un vértice «3,6 mm dentro»); se confirma con rayos. `gltfpack` reordena los vértices de todas las piezas:
  para comparar dos `.glb` hay que hacerlo como conjuntos, y el tope del pliegue se regenera siempre.
- **Paso 7 (meniscos).** *Deslizarlos hacia atrás (la opción c del plan):* con la bisagra, mete más el cóndilo a todos
  los ángulos (lateral a 90°: 4,6 mm quieto, 5,3 / 5,9 / 6,3 con 3 / 6 / 9 mm hacia atrás). *Sacarlos hacia fuera:* lo
  quita con 6 mm (lateral) y 4–6 (medial), más que lo publicado (Chen 2014: unos 2 mm a 40°) y con aspecto de extrusión.
  *El signo de «dentro» por rayos en la exploración:* 10 min; por la cara más cercana del fémur, 1 min. Tabla y
  razones en `docs/entrena-3d.md`, «Meniscos que se amoldan al cóndilo».
- **Medición.** `WebGLRenderer.prototype.render` no se puede enganchar (es propiedad de instancia): se usa
  `Object3D.prototype.onBeforeRender`. Contar vértices de hueso dentro de hueso se queda corto (el fémur tiene 905):
  se muestrea la superficie cada 1 mm.

### Paso siguiente

El plan de cierre está terminado y **revisado por el usuario en el móvil (2026-12-07)**: visto bueno a todo, con los
dos matices de «Qué revisar en el móvil» (fuente del cartílago de la rótula; la rodadura, en prueba en
`claude/rodadura-rodilla`). Después, lo previsto: sacar Entrena 3D a un repositorio aparte y empezar el hombro con `docs/entrena-3d.md`, «Lecciones para las
siguientes articulaciones». No hacer más arreglos de la rodilla sin que él lo pida.

### Hallazgos que quedan para después

- **H15, lo que queda tras el paso 7:** el cóndilo ya no entra en los meniscos (se amoldan), pero el hueco fémur–tibia
  sigue cerrándose (lateral, 0,5 mm a 92°) y los meniscos no retroceden. El usuario lo aceptó como límite por ahora
  (2026-12-07); hay un experimento de rodadura del fémur en marcha en la rama `claude/rodadura-rodilla` (fase 1: versión simple con Rajagopal 2016, con punto de decisión); si sale bien, este límite cambiará. Lo que sigue es texto de antes del paso 7.
- **Ligamentos poplíteos arqueado y oblicuo** (son ligamentos de la cápsula posterior, no los vasos) **dentro de la tibia** desde 60° (hasta 70 y 33 vértices, 10–11 mm) y **geniculada
  media dentro del menisco lateral** a 140° (822 vértices): medidos en los pasos 6 y 7, sin tocar. En el paso 8 se valoró arreglar los ligamentos y se dejó como límite documentado: no se ven en la vista de entrada, y el arreglo es de pesos (reexportar con Blender, trasplantar, regenerar los cuatro archivos y volver a medir) o una herramienta nueva por ángulo, ninguno corto.
- **H15, el hueco entre fémur y tibia se cierra y el cóndilo entra en los meniscos.** Decisión del usuario pendiente:
  (a) separar la tibia unos milímetros según el ángulo (corto, cifra nuestra sin fuente); (b) rodadura hacia atrás con
  cifras publicadas y meniscos que retroceden (lo anatómico; fuente leída, revisión del usuario y rehacer lo ajustado a
  la bisagra); (c) solo deslizar los meniscos (corto; no abre el hueco). (a) y (b) obligan a regenerar los cruzados.
- **H18 — arreglado en el paso 8** (`separa`; `docs/entrena-3d.md`, «Tests sin hueso dentro de hueso»). Lo de antes: cajón posterior a 90°: desde 4 mm de traslación, hasta
  1,9 mm de fémur en la tibia con 14 mm. Rotación de la tibia a 90°: en los extremos (−10° y desde 10°), 0,5 mm.
  Deslizamiento lateral de la rótula a 30°: desde 7,5 mm, la rótula entra en el borde lateral de la tróclea, 2,3 mm
  con 15 mm. Lachman, cajón anterior, valgo, varo y rotación a 30°: nada. Lo mide `contacto()` de `cartilago.mjs` y
  lo lleva anotado una prueba unitaria (`CONOCIDOS`). Sin arreglar: es de la pose de cada test, no del cartílago.
- **El hueco lateral en reposo (4,7 mm) queda sin cartílago que lo llene**: el modelo de Z-Anatomy no es coherente
  entre compartimentos (el medial está a 0,3 mm). No se ha movido ningún hueso.
- **H16**, acordeón del tendón de origen del poplíteo (pesos que saltan en una arista).
- **H17 y H13**, músculos aislados: gemelo medial sin formas de doblado; gemelo lateral aislado dentro del peroné de 30
  a 92°; el pliegue sigue actuando sobre una pieza aislada.
- **H1–H3**, con piel a 120–140°: franjas de grasa a través de la piel y capas casi coplanares en el plano del pliegue.
- **H6–H7**, piel y grasa del muslo posterolateral; de H5 quedan las motas del bíceps largo a 120° (unos 250 mm²).
- Precio del paso 4 por recuperar: la geniculada superior lateral dentro del bíceps corto en flexión (y a la vista,
  27 mm² a 120°); el corto se da más la vuelta a 120–140°; la bolsa del gemelo lateral dentro del corto.
- Precio del paso 5: la banda del LCM roza el grácil, el sartorio y el semimembranoso (hasta 1,6 mm; 2,3 antes del
  anclaje femoral). Lo del extremo femoral separado del epicóndilo está **arreglado** (2026-12-07, «Arreglo tras la
  revisión», arriba); a cambio la banda hace un gancho junto al epicóndilo al final de la flexión. El LLE sigue recto
  (no medido).
- **Vasos poplíteos y safena menor a 140°**: cortan la piel por dentro del pliegue y se pliegan sobre sí mismos.
- **Gemelos aplanados** al final de la flexión: el pliegue no conserva el volumen.
- Precio del paso 1 por recuperar: más cruce interno entre músculos a 140° y más triángulos vueltos en los gemelos.
- Precio del paso 3 por recuperar: el semimembranoso se da más la vuelta a 92–140° y se cruza más con el
  semitendinoso por dentro; lo que queda del semitendinoso por la fascia (25–38 mm²).
- **Un vértice del extensor largo de los dedos dentro de la tibia en reposo** (95 mm por debajo de la interlínea). Ya
  estaba en el modelo publicado: la prueba «nada se mete en el hueso» miraba uno de cada tres vértices y no lo veía;
  ahora los mira todos y lo lleva anotado como conocido. Se quita con el paso 7a de `ajustes.mjs` (reexportar).
- Una prueba unitaria de «Pegado al hueso» sobre el `.glb` final, que hoy no existe (6,8 %; el tope propuesto era 8 %).
- ~~La cabecera del inicio en 3D en pantalla ancha~~: arreglada (2026-12-07; `docs/entrena-3d.md`, «La cabecera del
  inicio en 3D en pantalla ancha»).

### Lo que convendría saber al empezar de cero

- El usuario dio por bueno el paso 3 y, el 2026-12-07, todo el plan de cierre (pasos 4 a 8) en el móvil, límites
  incluidos. Matices: meniscos que no retroceden, aceptado como límite por ahora (rodadura en prueba en
  `claude/rodadura-rodilla`); cuarto inferior de la rótula sin cartílago, sin fuente leída (pendiente del PDF de
  Grelsamer, Proctor y Bazos 1994).
- H15: el plan de cierre elegía la opción (c), meniscos que se deslizan; medida, no sirve con la bisagra y se hizo que se amolden (paso 7). Si el usuario quiere que además retrocedan, hace falta la rodadura (opción b).
- Los tests (Lachman, cajones, valgo y varo, rotaciones) no están medidos grado a grado; solo la flexión. En ellos
  los dos músculos siguen a la tibia con los pesos nuevos: no se ha medido si asoman.
- Todo se ha medido en swiftshader, con rayos paralelos desde 12 direcciones y a siete ángulos: lo que el usuario ve
  en su móvil a otro ángulo o desde otra dirección puede no estar en las tablas. Sus capturas mandan. En concreto,
  109° (su captura) no se midió: se midieron 92 y 120°.
- La sección «Orden recomendado» de arriba es anterior a las observaciones del usuario; el orden vigente es el de este
  relevo.

## Límites

- Las medidas de rayos son paralelas y desde 12 direcciones; el visor tiene perspectiva y gira libre. Un hueco
  estrecho puede verse desde una dirección que no está aquí.
- H1 se mide en el lienzo de swiftshader. Es un parpadeo de profundidad entre capas casi coplanares: en el móvil
  puede verse más, menos o en otro sitio, según su tarjeta gráfica.
- La interpenetración cuenta vértices: una pieza de malla gruesa que atraviesa a otra fina puede contar poco. Se mide
  en los dos sentidos, pero no contra las piezas abiertas (fascias, cápsula, piel), que se miden con los rayos.
- Las áreas de «delante de la fascia» dependen del margen de 15 mm y de la línea base de reposo por triángulo.
- No se midió el ancho de los vasos (si se aplanan como una cinta) ni el parpadeo sin piel en píxeles (H8).
- Las capturas desde la capa 7 (H9, LCM) salen con el hueso translúcido, como lo pinta el visor al entrar ahí: la
  cápsula hundida en el cóndilo se aprecia peor que con «Hueso» opaco.
- Los extremos abiertos del recorte se excluyen con tapas sobre el borde de la piel y 12 mm de margen.
- `node tests/unit.js`: 968 de 968 tras añadir la herramienta. La medición no tocó `modelos/`, `exportar.py`,
  `ajustes.mjs`, `envolventes.mjs`, `entrena-3d.js` ni `data/`; los arreglos posteriores sí (ver «Arreglos hechos»).
