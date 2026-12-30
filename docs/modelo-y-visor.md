# El modelo, el motor de movimiento y el visor (rodilla)

> **Trasladado de physiq-assessment@4209bcc2997fff3cb1d18844936ba0c23ddb38db** (`docs/entrena-3d.md`), sin lo que es
> solo de Entrena: los modos con puntos («¿Dónde está?», «¿Qué sale aquí?», «Del árbol al cuerpo»), los `lugar` de las
> hipótesis, el inicio en 3D, «Relacionado», los créditos de su cabecera y los enlaces fijos a escenas con su catálogo.
> Esas secciones siguen en el documento de physiq-assessment. El resto es historia del modelo, del motor y del visor
> tal como se escribió allí: las rutas de PhysiQ que cita (`entrena.js`, `entrena.html`, `data/rodilla.js`,
> `tests/unit/entrena-3d.mjs`, `tests/smoke.mjs`…) son de aquel repositorio; las de aquí están en `CLAUDE.md`
> (las pruebas del modelo, en `tests/unit/modelo3d.mjs`). Lo nuevo del traslado, al final: «Paso (a): traslado a
> kinatomia».

## Origen: Entrena 3D: piloto de rodilla

**Estado (2026-11-26):** el usuario aceptó las 11 decisiones de abajo («Adelante con tus
recomendaciones»). **Hechos los pasos 1 y 2**: inventario de Z-Anatomy, script de exportación,
`modelos/rodilla.glb` y el modo **Explorar** en Entrena (girar, vistas, capas, sistemas, tocar para
elegir, aislar, Kenhub), con pruebas. **Siguiente: paso 3, la revisión anatómica del usuario** en
Explorar (lista al final). Ningún modo con puntos ni ningún `lugar` de hipótesis antes de esa revisión
(decisión 11).

**Probarlo en el móvil antes de fusionar:** cada rama tiene su previsualización en Cloudflare
(`wrangler.jsonc`, conectado el 2026-11-26), en `https://<rama>-physiq-assessment.edu-gamboa-rodriguez.workers.dev`
(rama en minúsculas, lo que no sea letra o número cambiado por `-`). La de este piloto:
`https://ccr-ca01d59d-p48brj-physiq-assessment.edu-gamboa-rodriguez.workers.dev/entrena.html#rodilla`
→ «Explorar en 3D».

## Qué es y qué no es

- Un **modo nuevo de Entrena** (`entrena.html`) para memorizar *dónde* está cada hipótesis del árbol
  de la rodilla: se toca la estructura en un modelo 3D que se puede girar, quitar capas y aislar.
- Sigue las reglas de Entrena (`docs/entrena.md`): lee los mismos datos que la app (`CIF_TREES`,
  `HYPOTHESES`), no pide ni guarda datos del paciente, no carga `app.js`, `state.js` ni `phase4*.js`.
- **No es un atlas** ni sustituye a Kenhub: el modelo enseña lo justo para ubicar las hipótesis, y cada
  estructura sigue enlazando a su artículo de Kenhub como en la 4b.
- **No escribe texto clínico nuevo.** El único dato clínico nuevo es *dónde* va cada hipótesis
  (`lugar`, abajo) y el orden de las capas, y los dos los revisa el usuario antes de `main`.
- Solo en Entrena. La app de valoración no carga nada de esto.

## Elecciones

| | Elección | Por qué |
|---|---|---|
| Librería | **three.js** (MIT) | Ligera en el móvil, la más usada. Elegir una estructura tocándola, resaltarla, hacer transparente lo de encima, quitar capas y cortar con un plano son ejemplos estándar. Babylon.js hace lo mismo con más peso; VTK.js solo compensa con estudios de imagen reales; `<model-viewer>` pone puntos pero cuesta aislar estructuras. |
| Modelo | **Z-Anatomy** (CC BY-SA 4.0), derivado de **BodyParts3D** (CC BY-SA 2.1 Japón) | El único libre con todo el cuerpo separado por estructuras y capas (huesos, cápsulas y ligamentos, músculos y tendones, bursas, nervios, vasos), con nombre, y del mismo sujeto, así que las capas encajan. |
| Región piloto | **Rodilla** | Es la parte que Z-Anatomy más rehízo respecto a BodyParts3D (cápsula con los ligamentos poplíteos, cruzados, sinovial) y la única con un atlas libre de resonancia (SPL Knee Atlas, Harvard) para comparar al revisarla. Sus 20 hipótesis son casi todas de una estructura concreta. |

Descartados como modelo: los atlas de resonancia o TAC (más fieles, pero un paciente distinto por
región, pocas regiones y licencia por comprobar; el de rodilla solo se usa para comparar, no se
distribuye) y BioDigital, Complete Anatomy o Zygote (de pago, sin permiso para redistribuir).

## Inventario de Z-Anatomy (paso 1, hecho)

- **Licencia leída** (`License.txt` del repositorio Models-of-human-anatomy): todo el contenido de
  Z-Anatomy es CC BY-SA 4.0, con atribución a «Z-Anatomy — The libre 3D atlas of anatomy» y a
  «BodyParts3D — The Database Center for Life Science — CC-BY-SA 2.1 Japan». Solo dos piezas tienen
  licencia no comercial (oído interno, riñón); ninguna se usa.
- **Formato**: `Startup.blend` de 307 MB (dentro de `Z-Anatomy.zip`, versión del 2023-05-02), 4 569
  mallas y 951 curvas (nervios y vasos). Se abre con Blender como módulo de Python (`pip install
  bpy==5.2.5`), en el contenedor de la sesión, sin instalar Blender.
- **Nombres en español**: el repositorio trae `TA2.csv` (Terminologia Anatomica 2 en siete idiomas).
  Los nombres del modo usan el vocabulario de la app (rótula, peroné), no el de TA2 (patela, fíbula).
- **Lo que trae la rodilla derecha**: fémur, tibia, peroné y rótula; LCA y LCP; los dos meniscos con
  sus ligamentos meniscotibiales, el transverso y el meniscorrotuliano; cápsula; grasa de Hoffa; el LCM
  en sus dos porciones; LLE; ligamentos poplíteo oblicuo, arqueado y popliteoperoneo; la
  tibioperonea proximal con su cápsula y ligamentos; retináculos rotulianos; cintilla iliotibial y
  fascias; 17 músculos; 14 bursas (prerrotulianas, infrarrotulianas, anserina, del semimembranoso, de
  los gemelos, del bíceps, del sartorio, suprarrotuliana, de la tuberosidad); nervios ciático, tibial,
  peroneo común y safeno; arterias y venas femorales y poplíteas, safenas.
- **Lo que no trae**: cartílago articular (ni femoral ni tibial ni rotuliano), plica sinovial,
  ligamento patelofemoral medial, y el **ligamento rotuliano como pieza propia**: va dentro del recto
  femoral (llega hasta la tuberosidad tibial). El script lo separa por debajo del vértice de la rótula.
- **Puntos de referencia**: Z-Anatomy trae una etiqueta con posición para cada accidente óseo
  (tuberosidad tibial, epicóndilos, cuello del peroné, tubérculo de Gerdy…). El script guarda 15 en
  `modelos/rodilla-puntos.json`, así que **las zonas salen del modelo, no se marcan a mano**; solo
  haría falta la herramienta de marcar para algo sin etiqueta (la plica, si se decide ubicarla).

## El modelo

### Preparación (hecha; se repite si una revisión pide cambiar algo)

```
python -m venv venv && venv/bin/pip install bpy==5.2.5
venv/bin/python tools/modelo-3d/exportar.py <Startup.blend> <carpeta del repo>
```

`tools/modelo-3d/exportar.py` (no lo carga la app; unos 15 s):

1. Toma **solo** las 84 piezas de su lista `PIEZAS`, por nombre exacto (nunca por patrón): no entra
   nada no pedido ni ninguna pieza con licencia no comercial.
2. Aplica sus modificadores (muchos ligamentos son unas pocas caras con «subdivisión» y «grosor») y
   convierte en malla los nervios y vasos, que son curvas con grosor.
3. Recorta entre el tercio distal del muslo y el tercio proximal de la pierna.
4. Separa del recto femoral, como pieza 85, el **ligamento rotuliano**: la parte por debajo del
   vértice de la rótula, con un corte plano.
5. Reduce triángulos (6 000 por pieza; 9 000 en huesos, fascias y cintilla), **cierra cada pieza**
   con tapas planas donde quedó abierta (cortes del recorte y del rotuliano, extremos de nervios y
   vasos; decisión del usuario, 2026-11, para que nada parezca hueco ni ahora ni en un plano de corte
   futuro) y centra la rodilla. El corte va **escalonado por tejido**: vasos y nervios asoman 1 mm y
   huesos 0,5 mm más allá del corte de los músculos, porque si todos se cortan a la misma altura las
   tapas de un vaso encajado en un músculo quedan en el mismo plano y salen rayas que cambian al girar
   (lo vio el usuario en el móvil, 2026-11). Quedan abiertas solo la cápsula y las fascias (`LAMINAS`), que son
   membranas, y dos agujeros de menos de 1 mm en el gemelo medial que el exportador de glTF deja al
   quitar dos triángulos (en Blender está cerrado). Test unitario: «volúmenes cerrados».
   En el visor, cada pieza opaca pinta su cara de fuera con luz y la de dentro de un color plano, el
   de su tejido un 22 % más oscuro (`colorCorte()`), como una superficie de corte; las translúcidas
   (cápsula, fascias, bursas) siguen con las dos caras iguales. El corte muestra un color por
   estructura, no su interior (cortical y esponjosa, fascículos): el modelo original no lo trae.
   Excepción: en arterias y venas el corte muestra la pared y la luz oscura (paso 7b3, «Vasos huecos en los cortes», abajo).
6. Escribe `modelos/rodilla.glb` y `modelos/rodilla-puntos.json` (15 etiquetas de Z-Anatomy y el
   centro de la inserción del ligamento rotuliano en la rótula). El `.glb` sale comprimido con
   meshopt (paso 7c; ver «Modelo comprimido», abajo).

Resultado: **87 piezas, 156 767 triángulos, 3,49 MB** con el esqueleto y la piel (85 de Z-Anatomy, la plica medial y la piel dibujadas por PhysiQ, ver abajo; antes de la piel, 86 piezas y 3,32 MB; antes de la plica, 85 piezas, 148 378 triángulos, 2,74 MB) (2,27 MB con gzip; 12 piezas añadidas en la revisión anatómica). **Comprimido con meshopt (2026-12-04): 0,83 MB** (ver «Modelo comprimido»). Rodilla derecha (decisión 4),
en extensión.

### Datos

- `modelos/rodilla.glb`, `modelos/rodilla-puntos.json` y `modelos/LICENCIA.txt` (atribución,
  licencia y qué se cambió; `.txt` para que el navegador lo enseñe en lugar de descargarlo).
- `data/modelo3d.js`: **datos técnicos, no clínicos.** Cada pieza (`id` = nombre de su malla en el
  `.glb`) con su nombre en español, tipo (el color), capa, sistema y, cuando la hay, su clave de
  `ESTRUCTURAS` para el enlace a Kenhub; las zonas (nombre de cada punto de `rodilla-puntos.json`);
  las vistas; el crédito.
- `lib/modelo3d.js`: lógica pura (qué se ve con una capa, unos sistemas o una pieza aislada; quitar y
  poner capa saltando las que quedarían vacías; leer los nombres de malla de un `.glb` para el test).
- `entrena-3d.js`: el visor (three.js), que `entrena.js` carga con `import()` al entrar en el modo.
- **Cambio respecto a la propuesta**: el `lugar` de cada hipótesis (paso 4) usará los `id` de las
  piezas y las zonas de `data/modelo3d.js`, no las claves de `ESTRUCTURAS`. Las piezas son más finas
  (el LCM son dos, hay bursas sin artículo en Kenhub) y así el juego comprueba el toque contra la malla
  exacta. Cada pieza sigue enlazando su artículo de Kenhub cuando lo hay.

```js
ro5: { …, lugar: { piezas: ['ligamento_rotuliano'], zonas: ['polo_inferior_rotula'] } },
ro17: { …, lugar: { piezas: […], zonas: […] } }, // la plica no viene en el modelo: por su recorrido
```

## Capas (dato clínico, lo revisa el usuario)

Como quedó en `data/modelo3d.js` (`CAPAS_3D` y la `capa` de cada pieza), de fuera a dentro. «−» quita
la capa de fuera de las que quedan y «＋» la devuelve, saltando las que quedarían vacías con los
sistemas apagados. **Desde el 2026-12-03 hay ocho** (decisión del usuario): la piel es la capa 1 y las
siete de antes pasan a ser la 2–8 (la numeración de las notas de más abajo anteriores a esa fecha es la
de siete capas).

1. **Piel** (esquemática, dibujada por PhysiQ: ver «Pliegue del hueco poplíteo»). **Apagada al entrar**:
   el visor empieza en la capa 2 (`capaEntrada` en `MODELOS_3D.rodilla`), en Explorar, en los juegos,
   en el inicio 3D y en el movimiento; Capas llega hasta la 1 y entonces se ve, opaca. En el movimiento,
   además, un botón «Piel» junto al deslizador la pone y la quita (lleva a la capa 1 y vuelve a la de
   antes). En el movimiento se pone sola en todo el recorrido si se ven tejidos blandos desde las capas 2–3,
   y se quita si dejan de verse (ver «Pliegue del hueco poplíteo», «Piel automática»).
2. Fascia lata, fascia crural y poplítea, cintilla iliotibial, retináculos rotulianos, bursas
   subcutáneas (prerrotuliana subcutánea, infrarrotuliana subcutánea, de la tuberosidad) y venas y
   nervio superficiales.
3. Músculos (17). Los tendones de la pata de ganso, el cuadricipital y el del bíceps van dentro de su
   músculo en Z-Anatomy, así que se quitan con él.
4. Ligamento rotuliano y bursas bajo los tendones (anserina, del sartorio, prerrotulianas subfascial
   y subtendinosa). **Cambio respecto a la propuesta**: la anserina pasa de la capa de fuera a esta,
   porque está bajo los tendones de la pata de ganso y fuera se vería por encima de ellos.
5. Nervios y vasos.
6. Cápsula, colaterales, ligamentos posteriores y popliteoperoneo, tibioperonea proximal y bursas
   profundas (suprarrotuliana, infrarrotuliana profunda, del semimembranoso, de los gemelos, del
   bíceps).
7. Interior: cruzados, meniscos y sus ligamentos, grasa de Hoffa (Z-Anatomy no trae cartílago ni
   sinovial aparte).
8. Huesos.

Cuatro interruptores por sistema (huesos · ligamentos y cápsula · músculos y tendones · nervios y
vasos). Las bursas y los retináculos van con «ligamentos y cápsula»; las fascias y la cintilla, con
«músculos y tendones». La piel tiene su propio sistema, `piel`, marcado `fijo` en `SISTEMAS_3D`: no sale
en Tejidos ni se apaga ahí (se ve o no solo con su capa) y en «Estructuras» es su propio grupo cuando se
ve. Tocarla la elige como «Piel» con su ficha (Aislar, ✕), como cualquier pieza: así se puede aislar o
soltar sin pasar por Capas.

## La plica dibujada (usuario, 2026-11)

La primera pieza que no viene de Z-Anatomy (la otra es la piel, 2026-12). La genera el exportador (paso 5d), no se dibuja a ojo: nace en la
pared medial de la bolsa suprarrotuliana (su punto más medial en la mitad inferior), baja por el borde
anteromedial de la tróclea, 4 mm por fuera del hueso (el modelo no trae cartílago), y termina en el borde
medial de la grasa de Hoffa (su punto más medial en la mitad superior): una curva de Bézier por esos tres
puntos. Es la forma típica, una cinta de hasta 10 mm de ancho (más estrecha en los extremos) y 1,5 mm de
grosor (así hasta el 2026-11-28 se extendía desde ese borde hacia el centro de la tróclea; ahora, tipo B, hacia
medial: ver abajo), con 2,5 mm de margen al fémur, y es un volumen cerrado como las demás. La plica es muy variable (no está en todas las rodillas y su forma
cambia), así que su nombre lo dice: «Plica medial (esquemática, tipo B de Sakakibara, dibujada por PhysiQ)», y el crédito del modo
y `modelos/LICENCIA.txt` también. **Sin fuente leída** (lo preguntó el usuario, 2026-11): ni imágenes ni
textos de artículos o libros se consultaron para dibujarla; su recorrido sigue la descripción anatómica
habitual de la plica mediopatelar (pared medial de la bolsa suprarrotuliana → borde medial de la tróclea →
sinovial sobre la grasa de Hoffa) y su forma (cinta, repisa) y medidas son las de un esquema. **Pendiente:
contrastarla con una fuente** (una revisión con figuras o la clasificación de Sakakibara de los tipos de
plica) cuando el usuario la aporte, y ajustar el exportador si no cuadra. Contraste hecho el 2026-11-28 (abajo). Tejido propio, `sinovial` (salmón claro, `0xe9b3a0`), capa 5, sistema
articular. El `lugar` de ro17 es solo esta pieza.


### Modelo comprimido (meshopt, 2026-12-04; aprobado por el usuario)

Antes de la segunda región y de las formas intermedias de los tendones (ver «Tendones que se doblan»), el
`.glb` se comprime con la compresión estándar de glTF **EXT_meshopt_compression** (+ KHR_mesh_quantization
para las normales): **3,49 → 0,83 MB (−76 %; 0,62 MB con gzip)**.

- **Herramienta:** `gltfpack` 1.3.0 (meshoptimizer, MIT) por `npx`, con versión fija y sin dependencias en el
  repo: `tools/modelo-3d/comprimir.mjs <entrada> <salida>`, que el exportador llama al final (paso 7c; antes
  escribe el `.glb` sin comprimir en una carpeta temporal). Se niega a comprimir un archivo ya comprimido.
  Opciones: `-cc` (compresión fuerte), `-vpf` (posiciones en coma flotante: la cuantización por defecto
  ahorraba 40 KB más, pero metía las mallas en nodos nuevos con escala y perdía sus nombres), `-kn -km -ke`
  (nodos con nombre, materiales, extras). Sin simplificar ni fundir mallas.
- **Decodificador:** el de three.js 0.186.1 (`lib/vendor/three/addons/libs/meshopt_decoder.module.js`,
  meshoptimizer 1.1, MIT, 29 KB, con el wasm dentro: sin red), copiado sin cambios y registrado en
  `entrena-3d.js` (`cargador()`: `GLTFLoader().setMeshoptDecoder(MeshoptDecoder)`). Se despliega con la
  carpeta `lib/vendor/three` que ya copiaba `deploy-to-hub.yml`. La copia para claude.ai
  (`tools/artefacto-entrena.py`) usa el mismo `cargador()`.
- **Qué cambia en el modelo (medido decodificando con el cargador del visor, vértice a vértice contra el
  anterior):** las mismas 87 mallas, la misma jerarquía (rígidas colgadas de su hueso) y el mismo esqueleto;
  los mismos triángulos en cada pieza; posiciones a 0,011 mm como mucho (filtro exponencial de meshopt);
  pesos de la piel idénticos; normales en 8 bits (1,2° como mucho). La plica medial pierde 141 vértices
  repetidos (gltfpack los une), sin cambiar ningún triángulo.
- **Aciertos de los modos con puntos:** la matriz entera de la prueba de rayos (cada hipótesis con `lugar`,
  cada punto de muestra, cada estado de capas y cada vista fija; los puntos de muestra tomados del modelo
  anterior). Apuntando al centro de un triángulo junto a cada vértice de muestra (lo que hace un dedo), cambia
  1 rayo de 5 496 (uno de ro6); centroides de pieza y zonas, 0 de 600. Apuntando exactamente a los vértices
  cambiaban 132 de 4 896, en los dos sentidos: un rayo que pasa justo por un vértice cae en una arista entre
  triángulos y lo decide una diferencia de 0,01 mm (caso degenerado, no del dedo). Toda hipótesis se sigue
  pudiendo acertar (test unitario).
- **Capturas** a 0°, 92° y 140° de flexión, en las cuatro vistas, solo huesos y con músculos (y piel
  automática): iguales a la vista; los píxeles distintos (1 % con huesos, 3–4 % con músculos) cambian casi
  todos 8/255 o menos (sombreado de las normales en 8 bits); más de 8/255, entre el 0,003 y el 0,05 %.
- **Tests:** los que leen bytes del `.glb` a mano (piezas cerradas, pesos de 8 bits) descomprimen cada
  bloque con el mismo decodificador (`glbPlano()` en `tests/unit/entrena-3d.mjs`); los de three.js
  (rayos, rótula contra el fémur) cargan con el decodificador; los nombres de mallas se leen del JSON, que
  no se comprime. Presupuesto del unitario: 1,2 MB (antes 3,5 MB), con margen para las formas
  intermedias. Test nuevo: el `.glb` exige meshopt, sus posiciones son float, el visor registra el
  decodificador, este no pide nada a la red y el exportador comprime.

### Contraste con imágenes y fuentes (2026-11-28)

**Imágenes que aportó el usuario.** Una, con etiquetas en español, lleva la marca de Gemini (generada con
IA) y es anatómicamente errónea: la «plica medial» es una banda gruesa de la rótula a la tibia que cruza
el cóndilo como un ligamento, el menisco medial es una arandela con agujero y la plica suprarrotuliana
parece un tendón. Descartada (y mejor que no llegue a alumnos ni pacientes). La otra, una ilustración en
inglés con las cuatro plicas (suprarrotuliana, medial, infrarrotuliana y lateral), coincide con nuestro
recorrido; la suya es algo más ancha. Sin autor ni licencia: no se cita ni se guarda en el repositorio.

**Fuentes leídas en texto completo** (búsqueda de un agente en PubMed Central; no hay una de acceso
abierto que dé medidas de anchura):
- Ravikanth R, Pilar A, Majumdar P. Tzu Chi Med J 2020;32(4):351-6 (doi:10.4103/tcmj.tcmj_150_19,
  PMC7605292; gratuita, sin licencia CC): «arises from the medial wall of the knee joint, runs obliquely
  downward, and inserts into the synovium covering the infrapatellar fat pad and frequently has a separate
  attachment or may be connected with the suprapatellar plica»; «The free border of a large mediopatellar
  plica can run under the medial facet of the patella or may extend over the medial facet of the
  trochlea». Grosor por resonancia: grado 1 < 1 mm, 2 < 2 mm, 3 < 3 mm (el 63,6 % de sus 22 rodillas
  sintomáticas, grado 2). Tipos de Sakakibara: A, abultamiento membranoso o en cordón en la pared medial;
  B, repisa cuya anchura supera 1/2–1/3 del cóndilo femoral medial; C, repisa grande que cubre la
  superficie anteromedial del cóndilo; D, como C con una rotura en asa de cubo y doble inserción.
- Griffith CJ, LaPrade RF. Curr Rev Musculoskelet Med 2008;1:53-60 (doi:10.1007/s12178-007-9006-z,
  PMC2684145; gratuita, sin licencia CC): proximalmente unida al músculo articular de la rodilla; distalmente
  pasa por la cara más medial del cóndilo femoral medial y se une a la sinovial distomedial, donde se funde
  con el ligamento patelotibial medial en la cara medial de la grasa de Hoffa; «a thin, well-vascularized
  intraarticular fold».
- Hayashi D y cols. BMC Musculoskelet Disord 2013;14:292 (doi:10.1186/1471-2474-14-292, PMC3853110,
  CC BY 2.0): tipo B, repisa que no cubre la superficie anterior de la tróclea medial; tipo C, la cubre;
  frecuencias (de Nakayama 2011) A 35,2 %, B 22,4 %, C 12,3 %, D 10,0 %; prevalencia artroscópica del 18,5
  al 80 %, el 47,7 % en su resonancia de rodillas con dolor.

**Qué cuadra:** el recorrido (pared medial alta → oblicua hacia abajo junto a la faceta medial → sinovial
sobre la grasa de Hoffa) y el grosor (1,5 mm, dentro del grado 2, el más frecuente en rodillas
sintomáticas). **Qué no dice la pieza:** de qué tipo es. Nuestra cinta llega «hacia el centro de la
tróclea», así que puede quedar entre B y C.

**Hecho (aceptado por el usuario, 2026-11-28): tipo B de Sakakibara** (repisa que no cubre la superficie
anterior de la tróclea medial: el primer tipo que se ve como repisa y el que suele tener sentido clínico;
Hayashi 2013, Ravikanth 2020). En `tools/modelo-3d/exportar.py`, paso 5d, la curva por los tres puntos es
ahora el **borde libre**, y la cinta se extiende desde él hacia medial, hacia la pared de la que nace, en
vez de hacia el centro de la tróclea. El exportador comprueba al final que, a la altura de la rótula, el
hueso más cercano a cada punto de la cinta mira hacia anteromedial o medial (normal a más de 30° de la
dirección anterior; sin contar la cara inferior del cóndilo ni la punta que pasa junto a la escotadura),
y falla si no: la cinta anterior llegaba a 14° (cubría la cara anterior, entre B y C) y la nueva queda a
34°. El nombre lo dice: «Plica medial (esquemática, tipo B de Sakakibara, dibujada por PhysiQ)», y el
crédito del modo y `modelos/LICENCIA.txt`. Reexportado con bpy 5.2.5 y el Startup.blend de Z-Anatomy
(2023-05-02): el exportador sin el cambio reproducía `rodilla.glb` byte a byte, así que solo cambia la
plica (mismas 86 piezas, 149 039 triángulos; `rodilla-puntos.json` igual). El `lugar` de ro17 se sigue
pudiendo tocar (`node tests/unit.js`).

## Interacción (hecha)

**Dónde está en el inicio** (decisión del usuario, 2026-11): en rodilla, la sección «Anatomía 3D ·
piloto» va justo después de «Hoy», con una sola ficha a todo el ancho y el icono del cubo (el mismo del
menú Vista): es otra forma de estudiar, no un modo más del árbol. No va como icono en la cabecera, junto
a la racha: la cabecera tiene tres botones que caben justos a 320 px, un icono suelto se descubre peor
que una ficha con nombre y en las demás regiones aparecería y desaparecería, moviendo los otros. En las
regiones sin modelo, su ficha bloqueada se queda abajo, para no ocupar arriba un botón que no se usa.

Al estilo de los atlas 3D (decisión del usuario, 2026-11: quedarse el mayor tiempo posible en el visor,
sin bajar). El visor ocupa casi toda la pantalla (`clamp(360px, 100dvh − 150px, 760px)`) y todo va
dentro de él:

- **Barra de iconos** arriba a la derecha (`role="toolbar"`, 44 px): **Estructuras** (lupa),
  **Vista**, **Capas**, **Tejidos**, **Encuadrar** y **Restablecer**. Cada uno de los cuatro primeros abre un menú
  junto a la barra; se cierra con el mismo botón, con Escape o tocando fuera, y un toque sobre el modelo
  para cerrarlo no elige ni suelta nada. Abre con una animación corta que sale del propio botón
  (desvanecido y leve desplazamiento, 0,17 s) y cierra igual, más rápido y sin recibir toques mientras se
  desvanece; sin animación si el sistema pide reducir el movimiento (decisión del usuario, 2026-11).
  **Tocar fuera del modelo** (usuario, 2026-11): con una pieza elegida en magenta, la deja en su color real
  (lo demás sigue en transparente; su ficha lo dice: «Toca fuera para verla en su color»), y otro toque
  fuera la suelta; con lugares resaltados (Recorre el árbol, el repaso), los pasa a su color real y otro
  toque los vuelve a sus colores. Las zonas se quedan con su círculo de color.
  **Restablecer** lo deja todo como al entrar: vista anterior, todas las capas («Hacia dentro»), todos
  los tejidos, sin pieza elegida ni aislada, así que las insignias desaparecen. **Encuadrar** (cuatro
  esquinas) devuelve solo la cámara a la de entrada —vista anterior, modelo entero, sin zoom— y deja
  capas, tejidos y la pieza elegida o aislada como estaban; el menú Vista sigue sirviendo para las otras
  vistas fijas (decisiones del usuario, 2026-11).
  - **Estructuras:** buscador (sin distinguir tildes; no se enfoca solo en pantalla táctil, para no
    abrir el teclado) y un grupo plegado por sistema con su número (`gruposLista()`,
    `lib/modelo3d.js`); se abre solo el grupo de la pieza elegida, los que abre el usuario y, buscando,
    los que tienen resultados. Elegir una cierra el menú. Es también la alternativa accesible al toque.
    Sin rueda giratoria: con 85 estructuras, escribir tres letras o abrir un grupo es más rápido que
    girar, la rueda enseña muy pocas a la vez y su inercia competiría con el giro del modelo.
  - **Vista:** Anterior · Medial · Lateral · Posterior (marca la actual; girar la quita). Se cierra al
    elegir.
  - **Capas:** − y + y las capas con su nombre (8 desde la piel, 2026-12-03), para saltar a cualquiera; se queda abierto mientras
    se ajusta. Los números de las capas van unidos por un **carril vertical**: arrastrar el dedo por él
    pasa de capa en capa y el modelo cambia mientras se arrastra; la capa elegida es la parada grande, lo
    que se ve (de ella hacia dentro) va en color y lo quitado en gris. No es una rueda giratoria: con 7
    capas en orden, un carril con paradas no se pasa de largo por la inercia ni tapa el modelo, y los
    botones de cada capa siguen siendo la vía accesible (decisión del usuario, 2026-11). Las capas sin
    nada con los tejidos encendidos salen apagadas y el carril se las salta (`capaConPiezas()`). La
    insignia del botón dice la capa desde la que se ve. Arriba, **«Hacia dentro» / «Solo esta»**: con
    «Solo esta» se ve solo esa capa (`soloCapa`, `piezaVisible()`), y deslizar por el carril enseña cada
    capa sola; los huesos quedan de fondo en transparente para no perder la orientación, sin poder
    elegirse ni contar como visibles (`piezaFondo()`; no en la capa de los huesos, con los huesos
    apagados en Tejidos ni aislando una pieza) (decisión del usuario, 2026-11).
  - **Tejidos:** los cuatro sistemas (huesos · ligamentos y cápsula · músculos y tendones · nervios y
    vasos) y «Mostrar todos»; la insignia dice cuántos hay encendidos cuando falta alguno.
  - Con una pieza aislada, Capas y Tejidos se apagan.
- **Gestos:** un dedo gira, dos dedos acercan y mueven; con ratón, arrastrar gira, el botón derecho
  mueve y la rueda acerca (sin botón «Mover»: decisión del usuario, 2026-11). **Doble toque** sobre una
  estructura: centra el giro en ese punto y la deja elegida. Abajo, dentro del visor, una línea dice los
  gestos (táctil o ratón, `(pointer: coarse)`) mientras no hay nada elegido ni un menú abierto (lo
  tapaba); su ✕ la oculta y deja en su sitio, abajo a la izquierda, un ⓘ que la vuelve a abrir;
  Entrena recuerda lo último en este dispositivo (`ayuda3d` en `physiq-entrena-prefs`, guardado por
  `entrena.js`: el visor no escribe nada). Los gestos siguen escritos al pie del menú Vista
  (decisiones del usuario, 2026-11).
- **Tocar** una estructura (un toque que se mueve menos de 8 px; si se mueve más, es girar): se
  resalta en **magenta**, un color que no es el de ningún tejido (decisión del usuario, 2026-11: con el
  azul de acento una arteria elegida parecía una vena; test unitario), el resto se vuelve translúcido y
  su **ficha** aparece encima del modelo, abajo: nombre, «Anatomía en Kenhub ↗» cuando lo hay
  (`enlacesAnatomia()`), «Aislar» / «Mostrar todo» y ✕. Aislada, la pieza se ve con el color de su
  tejido, sin el magenta de la selección, porque ya es la única a la vista (decisión del usuario,
  2026-11). Aislar deja solo esa pieza y gira alrededor de
  ella.
- Sin WebGL, la ficha del inicio sale bloqueada («sin 3D aquí») y no se descarga nada.
- **El gesto de volver desde el borde izquierdo no se activa sobre el visor** (chocaría con girar).
  Atrás del sistema vuelve al inicio, como en los demás modos, y libera el visor.
- Fuera de rodilla, la ficha sale bloqueada («solo rodilla»).
- Debajo del visor solo queda el crédito del modelo y su licencia.

## Peso y rendimiento

- **Se carga solo al entrar en el modo** (`import()` de `entrena-3d.js`, que trae three.js y el
  modelo); el resto de Entrena no cambia de peso (test unitario y smoke).
- three.js 0.186.1 **copiado en `lib/vendor/three/`** con su `LICENSE` y un `LEEME.md` (nada de CDN).
  El paquete de esa versión no trae archivos minimizados: `three.module.js` + `three.core.js` pesan
  2,1 MB (unos 420 KB con gzip, que GitHub Pages aplica a los `.js`). Único cambio: la importación
  `'three'` de los addons pasa a ruta relativa, para no necesitar un import map.
- Modelo: 2,74 MB y 148 378 triángulos, dentro del presupuesto (decisión 9; test unitario: ≤ 3 MB).
  Sin Draco ni meshopt entonces: no hizo falta. Con la piel y el esqueleto llegó a 3,49 MB y se comprimió
  con meshopt (2026-12-04, «Modelo comprimido», abajo): 0,83 MB.
- Densidad de píxeles limitada a 2.
- `sw.js` no cambia: ya guarda cada archivo propio al usarlo (red primero, caché si no hay red), así
  que el modelo se guarda la primera vez que se abre el modo, no al instalar.
- **Pendiente**: medir la fluidez en un móvil modesto real (en Chromium sin pantalla, con WebGL por
  software, carga en unos 2 s).

## Licencias

- **three.js** (MIT): su aviso en `lib/vendor/three/LICENSE`.
- **Modelo**: `modelos/rodilla.glb` es una obra derivada de Z-Anatomy y BodyParts3D, así que **se
  publica bajo CC BY-SA 4.0**, con `modelos/LICENCIA.txt` (atribución a Z-Anatomy y a BodyParts3D ©
  The Database Center for Life Science, enlace a la licencia y qué se cambió). El crédito se ve en el
  modo, como el de la silueta de la fase 2.
- El «compartir igual» afecta **solo al archivo del modelo**: no al código de la app ni a las hojas
  (CC BY-NC-ND 4.0). Se comprueba con el `LICENSE` de Z-Anatomy en el paso 1, antes de exportar nada.
- No se usa ninguna pieza de Z-Anatomy con licencia no comercial (la lista cerrada del script lo
  garantiza; test unitario sobre los nombres del `.glb`).

## Revisión anatómica (paso 3, hecha, 2026-11)

El usuario la delegó en Claude y aceptó de antemano sus recomendaciones (2026-11). **Método:** cada
pieza aislada en magenta, con los huesos translúcidos de fondo, desde delante, medial, detrás y lateral,
comparada con la anatomía de la rodilla (posición, lado, origen e inserción, relaciones); además, la
malla medida (cerrada o abierta) y el tamaño de cada pieza. **Límite:** es una revisión sobre imágenes
del propio modelo y conocimiento anatómico general, sin un atlas al lado ni una persona experta; si al
usarlo se ve algo raro, se corrige como cualquier otro dato.

**Resultado por grupo** (ninguna pieza mal situada, de lado cambiado ni mal nombrada):

- **Huesos:** fémur (cóndilos, tróclea, epicóndilos), tibia (meseta, tuberosidad), peroné (cabeza y
  cuello) y rótula, correctos.
- **Interior:** LCA de la cara medial del cóndilo lateral a la zona intercondílea anterior; LCP de la
  cara lateral del cóndilo medial a la zona intercondílea posterior; menisco medial en C y lateral casi
  en O; transverso, meniscotibiales y meniscorrotulianos en su sitio. Los cruzados y el LLE son cordones
  finos: así vienen en Z-Anatomy. La **grasa de Hoffa** está en su sitio pero es estrecha (1,2 cm de
  ancho, menos que en el adulto real): se deja, porque lo que se aprende es dónde está.
- **Colaterales y ligamentos posteriores:** LCM superficial, LCM profundo (con sus dos fascículos,
  meniscofemoral y meniscotibial), LLE del epicóndilo lateral a la cabeza del peroné, poplíteo oblicuo
  (de la inserción del semimembranoso hacia el cóndilo lateral), arqueado y popliteoperoneo: correctos.
- **Bursas (13):** todas en su sitio.
- **Músculos:** orígenes, trayectos e inserciones correctos, cada uno en su lado (vasto medial y pata de
  ganso mediales; bíceps, cintilla y plantar laterales; poplíteo del cóndilo lateral a la tibia
  posteromedial).
- **Ligamento rotuliano:** el corte queda a la altura del vértice de la rótula y llega a la
  tuberosidad (5,3 cm). Lo que queda del recto femoral cubre la cara anterior de la rótula hasta el
  vértice: es la expansión prerrotuliana del tendón del cuádriceps; se deja.
- **Recorte:** unos 15 cm por encima y por debajo de la interlínea; entra todo lo que usan las
  hipótesis de rodilla (pata de ganso y su bursa, tuberosidad, cabeza y cuello del peroné con el nervio
  peroneo, fosa poplítea). Sin cambios.
- **Nombres:** términos clínicos de uso en España (peroneo, colateral medial y lateral, safena mayor y
  menor), aunque la Terminología Anatómica actual diga fibular o colateral tibial y peroneo. Sin cambios.
- **Colores:** sin cambios.

**Cambios hechos:**

1. **12 piezas nuevas (73 → 85):**
   - Nervios **peroneo superficial y profundo**: el peroneo común acababa en seco en el cuello del
     peroné, justo donde se atrapa; ahora se ve cómo se divide.
   - Arterias **tibial anterior, tibial posterior y peronea**: la poplítea acababa en seco; ahora se ve su
     división, que importa en la luxación de rodilla.
   - Las cinco **arterias geniculadas** (superiores medial y lateral, inferiores medial y lateral, media):
     la red propia de la rodilla.
   - **Aductor mayor** (su tendón al tubérculo del aductor, referencia medial) y **extensor largo de los
     dedos** (compartimento anterolateral, junto a la cabeza del peroné).
2. **Capas:** las venas safenas mayor y menor y la rama infrarrotuliana del safeno son subcutáneas;
   pasan de la capa 4 a la 1 y se quitan con la fascia.

**Lo que Z-Anatomy no tiene** y por eso no se puede añadir: el cartílago articular, el ligamento
femororrotuliano medial, los ligamentos meniscofemorales, el ligamento anterolateral y el tendón del
cuádriceps como pieza propia. Las hipótesis que los necesitan (condropatía, inestabilidad rotuliana)
señalarán una **zona** sobre el hueso en su `lugar` (paso 4).

## Pruebas

- **Unitarias** (`tests/unit/entrena-3d.mjs`): cada malla del `.glb` es una pieza de
  `data/modelo3d.js` y al revés; cada pieza con nombre, tipo, capa, sistema y clave de `ESTRUCTURAS`
  válida, y las estructuras de los tests de rodilla con pieza; las zonas coinciden con
  `rodilla-puntos.json` y la orientación (medial +X, delante +Z); capas, sistemas y aislar de
  `lib/modelo3d.js`; el peso (≤ 3 MB); las licencias junto a los archivos; three.js sin importaciones
  sueltas; que `entrena.js` no importa three.js de forma estática, que nada toca la sesión y el
  despliegue.
- **Smoke** (sección `entrena-3d`, 320 px con letra grande, WebGL por software): bloqueada fuera de
  rodilla; nada de 3D se pide antes de entrar; carga todas las piezas sin errores; capas hasta los huesos
  y vuelta; tocar la tibia en el lienzo la elige, con su enlace a Kenhub; aislar y mostrar todo;
  arrastrar gira y no elige; los sistemas; la lista elige igual que tocar; cabe sin texto cortado; el
  gesto del borde no vuelve sobre el visor; Atrás vuelve al inicio.
- **Modos con puntos:** unitarias de `aciertaToque()` (pieza, zona bajo el dedo a 2 y 3 cm, zona
  detrás del hueso), `mismoLugar()`, `lugarTexto()` y el alcance de las 20 hipótesis (arriba). Smoke
  `entrena-3d-juego` (390 px): los tres modos solo en rodilla; ¿Dónde está? sin «Estructuras»,
  Comprobar tras la marca, acierto (marca verde, puntos, la siguiente empieza como al entrar), fallo
  (marca roja, el lugar en verde, «Tocaste: …», una vida menos) y fin sin vidas con el repaso y el
  récord; ¿Qué sale aquí? con el lugar resaltado sin poder tocar y cuatro hipótesis con lugares
  distintos; Del árbol al cuerpo con su paso y «1 de n»; Atrás.
- **Opacidad:** three.js compila cada material como opaco o transparente, así que al pasar de uno a
  otro el visor lo recompila (`needsUpdate`); sin eso, lo atenuado (pieza elegida, «Solo esta», el
  lugar de los modos con puntos) se seguía viendo entero.

## Planos de corte y paletas de imagen (apunte para más adelante)

Pedido del usuario (2026-11), sin hacer todavía. Con él irá también el **aspecto de la superficie de
corte** (otra petición del usuario, 2026-11): en vez de un color plano, el músculo con fascículos y el hueso
con su cortical, el hueso esponjoso y la cavidad medular. Z-Anatomy solo trae la superficie de cada pieza
(no hay datos de fascículos ni de médula), así que será un dibujo ilustrativo, con las proporciones de una
fuente leída y revisión del usuario. El plano de corte (frontal, sagital, transversal,
arrastrable) ya tiene la base: piezas cerradas y cara interior pintada (ver «El modelo»). Cuando se
haga, el color del corte se podrá **elegir como una prueba de imagen**:

| Paleta | Qué imita | Cómo se pinta cada tejido en el corte (a confirmar con fuente) |
|---|---|---|
| **Anatómica** | Por defecto | El color de su tejido, como ahora. |
| **TC** | Tomografía computarizada, por densidad | Escala de grises: hueso blanco, músculo y tendón gris medio, líquido gris oscuro, grasa casi negra. Con **ventana** elegible: ósea (el hueso se ve con detalle, las partes blandas grises sin contraste) o de partes blandas (al revés). |
| **RM T1** | Resonancia, potenciada en T1 | Grasa y médula ósea brillantes; músculo gris intermedio; líquido, tendón, ligamento, menisco y cortical oscuros. |
| **RM T2 / DP con supresión grasa** | La secuencia de las lesiones | Líquido brillante (bursas, derrame); grasa oscura; tendón, ligamento, menisco y cortical negros; músculo gris. La más útil para ver bursitis y derrames del modelo. |
| **Ecografía** | Corte en abanico o rectangular, como una sonda | Hueso: línea muy brillante con **sombra negra detrás**; tendón y ligamento: brillantes, fibrilares; músculo: gris oscuro con tabiques brillantes; nervio: «panal»; líquido y bursa: negros; cartílago hialino: banda negra; menisco: triángulo brillante; grasa: gris variable. |
| **Radiografía** (opcional) | No es un corte sino una **proyección** | Hueso blanco según su grosor atravesado y partes blandas casi transparentes; sirve para relacionar la anatomía con la placa simple. |

Ideas para la ecografía, que es la más útil para el fisioterapeuta: el plano se mueve como una sonda
apoyada en la piel, con la imagen en su forma (abanico o rectángulo) y la parte cercana a la sonda
arriba; la sombra acústica del hueso; y, más adelante, la **anisotropía** del tendón (se ve oscuro si
la sonda no queda perpendicular), que es un error clásico al aprender.

Límites que habrá que decir en pantalla: es una **simulación por tipo de tejido** con fines docentes,
no una imagen real; no hay física de la prueba (ruido, volumen parcial, artefactos salvo los que se
programen a propósito), ni anatomía interna (médula frente a cortical, fascículos) más allá de lo que
el modelo traiga, ni patología. Los tonos de cada tejido en cada paleta son un **dato que se escribe con
fuente leída y lo revisa el usuario** antes de publicarse, como el resto del contenido clínico.

## Pendientes de diseño (usuario, 2026-11-27) — hechos, 2026-11-27

1. **Qué hace cada modo puntuado, en pantalla.** Las fichas de «¿Dónde está?», «¿Qué sale aquí?» y
   «Del árbol al cuerpo» llevan bajo el título una línea corta (`extra.que` de `fichaHTML()`,
   `.ficha-modo .que`): «Nombre → sitio», «Sitio → nombre», «Paso → sus sitios». El `title` sigue
   para el ratón; la flecha se oculta al lector de pantalla y se lee «a». Añade una fila a esas tres
   fichas (las de la misma fila del mosaico quedan igual de altas), no a las demás.
   - **¿Dónde está?**: sale una hipótesis y tocas su sitio en la rodilla; 3 vidas, 45 s.
   - **¿Qué sale aquí?**: se resalta un sitio y eliges su hipótesis entre las vecinas del árbol,
     sin tocar el modelo; 3 vidas, 25 s.
   - **Del árbol al cuerpo**: sale un paso y ubicas, una tras otra, todas sus hipótesis; sin vidas,
     45 s por hipótesis.
2. **El número del paso nunca queda solo** en «Recorre el árbol»: `.r3-tit` es una rejilla de dos
   columnas, el círculo «1b» a la izquierda ocupando las dos filas y, a su derecha, el título (que
   parte en su propia columna) y «2 de 10» debajo. El smoke `entrena-3d-juego` lo comprueba a
   320 px con letra normal y grande (raíz a 18 y 21 px) en varios pasos, sin desbordar.

## Ideas para valorar (usuario, 2026-11-27; sin código todavía)

### A. Animaciones de movimientos articulares, tests de la 4b y banderas rojas

Idea del usuario: animar los movimientos de cada región con los tejidos poniéndose en tensión, como
en el modelo actual, y usarlo para los tests de la fase 4b y las banderas rojas por región.

Opinión de Claude:
- **Un control en vez de un vídeo.** Mejor un deslizador («Flexión 0–140°», «Valgo», «Cajón
  anterior») que mueve el modelo dentro del visor que una animación cerrada: se puede girar en pausa
  y siguen valiendo las capas, los tejidos y la selección.
- **La «tensión» sería nuestra, no medida.** Lo defendible es un esquema: la longitud de cada
  ligamento o unidad músculo-tendón (distancia entre sus inserciones) respecto a la de reposo,
  coloreada. Cada movimiento y cada «se tensa aquí» necesita una fuente leída y revisión del usuario,
  como el resto. Debe rotularse «esquema». Una animación transmite una certeza que el texto no.
- **La cinemática real no es una bisagra** (en rodilla: rodamiento-deslizamiento, rotación
  terminal). Inventarla a mano enseña mal. Fuente seria: modelos validados de OpenSim.
- **Herramientas.** Blender para preparar (ya es el exportador, `bpy`, y Z-Anatomy nace en Blender):
  esqueleto por articulación, inserciones de cada ligamento y glTF con animación por huesos (no
  *morph targets*: pesan demasiado con 86 piezas). Alternativas:
  - **OpenSim** (Stanford, gratis): cinemática y longitudes músculo-tendón validadas. Su geometría es
    más tosca y la licencia va por modelo, así que conviene usarlo como fuente del movimiento y
    aplicarlo a los huesos de Z-Anatomy.
  - **Procedural en three.js**: ángulos por código y ligamentos como tubos entre inserciones,
    recalculados en vivo. Es lo más ligero, sin animaciones horneadas, y encaja con el visor.
    Combinación propuesta: Blender (preparar) + datos de OpenSim (movimiento) + three.js (en vivo).
  - Maya, 3ds Max, Cinema 4D: de pago y sin ventaja aquí. Unity o Godot: demasiado para la web.
  - Atlas comerciales con animaciones (Complete Anatomy, Primal Pictures, Visible Body, Zygote):
    licencias de pago y no se pueden integrar.
- **Tests de la 4b.** Lo que el 3D aporta es qué movimiento produce el test y qué estructura carga
  (Lachman: la tibia hacia delante → se alarga el LCA). Las manos del examinador como flechas o
  marcas, no un avatar: animar manos cuesta mucho y enseña menos que un vídeo real. Para la técnica,
  mejor enlazar vídeos de personas.
- **Banderas rojas.** Casi ninguna es un movimiento (cauda equina, TVP, cáncer, fractura): les sirve
  el 3D estático, que resalta dónde está y qué comprime, no una animación. Cuidado especial con la
  arteria vertebral en la rotación cervical: los estudios de flujo no son concordantes (IFOMPT,
  Rushton 2023), y una animación de «la arteria se estira» enseñaría un mecanismo discutido.
- **Orden propuesto:** (1) en rodilla, flexión-extensión con longitud de ligamentos en color, más
  Lachman o cajón anterior, en procedural y con fuente; (2) medir fluidez en un móvil real y
  revisión del usuario; (3) solo entonces la cadena Blender + OpenSim por región.

### C. Acabado visual para vídeos aparte (posible mejora, 2026-12-03; sin código)

Origen: el usuario trajo una propuesta externa (Z-Anatomy + Blender + IA) para hacer animaciones
anatómicas «realistas y con rigor». Valoración de Claude, aceptada como posible mejora futura, no
como parte del visor:

- **Qué se podría hacer.** Vídeos divulgativos renderizados en Blender (Cycles) a partir de lo que ya
  hay: `rodilla.glb` con su esqueleto y los movimientos de `data/movimientos3d.js` (ángulo, eje,
  acoplamientos, colores de tensión) convertidos en fotogramas clave. Encima, un acabado visual:
  materiales con dispersión subsuperficial (función del motor de render, no de la IA) y, como mucho,
  un relieve sutil y genérico.
- **Condiciones.**
  - Va **aparte del visor y de Entrena**, rotulado «ilustración», nunca como contenido clínico. El
    visor sigue con colores planos por tejido, que enseñan mejor y pesan menos.
  - **La geometría, el movimiento y la tensión no cambian**: salen de los mismos datos con fuente
    leída y revisión del usuario. El acabado solo cambia el aspecto.
  - Licencia: derivado de Z-Anatomy, así que **CC BY-SA 4.0**, también lo retexturizado.
- **Descartado, aunque lo propusiera ese texto:**
  - Retexturizado con difusión (ControlNet + AnimateDiff, ComfyUI): inventa detalle (vasos, fibras),
    parpadea entre fotogramas y no respeta exactamente los bordes. Va contra el rigor.
  - Texturas PBR a partir de fotos médicas: necesitan UV buenas (las mallas reducidas no las tienen),
    engordan el modelo y las fotos tienen su propia licencia.
  - Captura de movimiento desde vídeo (Move.ai, Plask, Flow Studio): no capta traslaciones de
    milímetros, rotación tibial ni deslizamiento rotuliano, y su esqueleto no usa ejes anatómicos.
    El movimiento sigue saliendo de estudios y de OpenSim.
  - Fluidos (FLIP): solo aspecto, no hemodinámica, y fuera del ámbito musculoesquelético.
- **Límites heredados** (si los vídeos pidieran más): la deformación de los tejidos blandos es
  aproximada (pesos por distancia al hueso, sin contracción ni deslizamiento muscular); los
  movimientos encadenados (marcha, sentadilla) necesitarían curvas publicadas por articulación
  (p. ej. conjuntos de datos de marcha de OpenSim); y solo está hecha la rodilla.
- **Cuándo:** después de cerrar el bloque 0 y, si acaso, con varias regiones hechas. Antes, decisión
  del usuario.

## Plan de extensión a las 7 regiones (propuesta del 2026-11-27; decisiones 1–7 aceptadas por el usuario, 2026-11-28)

Objetivo: llevar la anatomía 3D, con movimiento y tejidos en tensión, a las 7 regiones de Entrena
(cervical, hombro, codo, lumbar, cadera, rodilla, tobillo y pie), y usar el visor como escenario de lo
que tiene sitio en el cuerpo. Desarrolla las ideas A y B de arriba. Seguimiento por región: **Fase R**
de `MIGRATION_PLAN.md`. Las 7 decisiones de abajo las aceptó el usuario el 2026-11-28; se empieza por
el bloque 0 en rodilla.

### Decisiones (aceptadas por el usuario, 2026-11-28)

1. **Movimiento en vivo, no vídeo.** Deslizador por movimiento dentro del visor, calculado en el
   navegador (three.js), con Blender solo para preparar el modelo. Propuesta: sí.
2. **Qué significa «en tensión».** Alargamiento de cada ligamento o unidad músculo-tendón respecto a
   su longitud en la posición de referencia, en color, rotulado «esquema». Nunca fuerza ni carga.
   Cada «se tensa en…» con fuente leída. Propuesta: sí.
3. **De dónde sale el movimiento.** Rangos articulares y acoplamientos de una fuente leída y, para
   la cinemática (rodamiento-deslizamiento, ritmo escapulohumeral, acoplamiento vertebral), de un
   modelo validado de OpenSim cuya licencia permita derivar y publicar. Nunca a ojo. Propuesta: sí.
4. **Orden de regiones** (propuesta, razonada en «Orden» abajo): rodilla → tobillo y pie → cadera →
   hombro → codo → lumbar → cervical. **Cambiado por el usuario (2026-12-05): tras rodilla va hombro.**
5. **El visor como inicio** de las regiones con modelo, con los modos en una hoja inferior. Los modos
   abstractos (Flechas, ¿En qué paso?, Ordena, Hoja fantasma, duelo) siguen con su pantalla.
   Propuesta: sí, primero como disposición alternativa en rodilla.
6. **Banderas rojas en 3D quietas** (dónde está y qué comprime), sin animación. Arteria vertebral:
   sin animar su «estiramiento» con la rotación cervical (mecanismo discutido). Propuesta: sí.
7. **Tests de la 4b**: el movimiento que produce el test y la estructura que carga. Las manos del
   examinador como flechas o marcas, nunca un avatar. La técnica se aprende con vídeo de personas
   (enlace, como Kenhub). Propuesta: sí.

### Bloque 0: común, una vez y en rodilla (antes de ninguna región nueva)

Se hace en rodilla porque ya tiene modelo, revisión anatómica y `lugar` de las hipótesis.

- **0.1 Índice por estructura.** Tocar una pieza abre una hoja con todo lo que la toca: hipótesis
  (`lugar`), tests de la 4b que la nombran (`anatomia` de la Fase K ↔ `anatomia` de cada pieza en
  `data/modelo3d.js`), pasos del árbol que llevan a esas hipótesis, preguntas de cribado y banderas
  rojas con esa estructura, y Kenhub. Sin dato clínico nuevo: solo cruza lo que ya existe. Un test
  unitario comprueba que cada clave `anatomia` de rodilla tiene pieza o un motivo escrito.
  **Hecho (2026-11-28).** `lib/indice3d.js` (`clavesPieza()`, `indiceEstructura()`, pura) cruza, para la
  pieza tocada: las hipótesis cuyo `lugar` la incluye o tiene una zona en su superficie (cada zona de
  `data/modelo3d.js` lleva ahora `hueso`: la tuberosidad tibial sale al tocar la tibia), los tests de
  la región con una de sus claves `anatomia`, los pasos del árbol con una respuesta que activa esas
  hipótesis y las preguntas de cribado de los sistemas propios de la región (nunca los transversales)
  con sus banderas enlazadas. Las claves que no tienen pieza propia van en `MODELOS_3D.rodilla.claves` (desde el 2026-12-11, `ANATOMIA_3D.rodilla.claves`, `data/anatomia3d.js`)
  con su motivo: `art_patelofemoral` se enseña en la rótula y `fosa_poplitea` en la fascia poplítea
  (su techo); `tensor_fascia_lata`, `gluteo_medio`, `art_cadera` y `nervio_obturador` quedan fuera del
  recorte del modelo. En el visor, la ficha de la pieza lleva «Relacionado (N) ›», que abre un menú
  dentro del visor (por encima de la ficha, sin taparla) con cuatro apartados: hipótesis con su sitio
  aquí, tests que la exploran (con su «cuánto pesa»), pasos del árbol que llevan aquí y preguntas de
  cribado (urgencia o derivación marcadas, banderas debajo). Sigue a la selección y Escape lo cierra.
  En Explorar y en Recorre el árbol; no en los modos con puntos (daría la respuesta). Entrena le pasa
  `indice` al visor, que no importa datos clínicos. Unitarios: toda clave de rodilla tiene pieza o
  motivo, el cruce no inventa nada (LCA → ro4, sus tests y sus pasos; tibia → Osgood por la
  tuberosidad; arteria poplítea → urgencias del cribado). Smoke `entrena-3d`.
  **Tarjetas que se ven en el 3D (usuario, 2026-11-28).** Cada tarjeta con algo que enseñar es un botón
  («Ver ›»); `vistaIndice()` (`lib/indice3d.js`) dice qué: una hipótesis, su `lugar`; un test, las piezas de
  sus claves `anatomia` (lo que explora, no el lugar de la hipótesis; `piezasDeClaves()`); un paso, cada
  hipótesis con lugar en su color, como Recorre el árbol, con «Abrir en Recorre el árbol →» (entra en ese
  paso); una pregunta de cribado, las piezas de sus claves, con «Urgencia» o «Derivación» en la barra. Una
  tarjeta cuyas claves están fuera del modelo dice «Fuera del modelo» y no es botón. Se ve como en los
  juegos (el sitio aunque esté por dentro; capas y tejidos no se tocan) y abajo, en lugar de la ficha,
  «Viendo · <qué> · ‹ <pieza>». La vuelta («‹ <pieza>», Atrás del sistema o el gesto del borde, Escape)
  deja la pieza de origen elegida, el panel abierto en el mismo punto, la cámara, las capas y, en Recorre
  el árbol, los lugares del paso como estaban; la vista ocupa una entrada del historial de Entrena
  (`historial` de `montarVisor`). Un solo nivel: tocar otra pieza en el modelo la elige (y la deja a la
  vista aunque su capa estuviera quitada) y la vuelta desaparece; Restablecer también la quita.
  Unitario «cada tarjeta enseña lo que le toca» y smoke `entrena-3d` (también letra grande a 21 px) y
  `entrena-3d-juego` (desde Recorre el árbol).
- **0.2 El visor como inicio (disposición alternativa).** En el móvil: visor a pantalla completa,
  barra de iconos arriba, hoja inferior de tres alturas (asomada con el nombre de la región; media
  con los modos; completa con la lista), pregunta como tarjeta flotante en la zona del pulgar, nada
  bajo la barra del sistema. Un interruptor para volver a la disposición actual. Smoke a 320 px con
  letra grande, como hoy.
  **Hecho (2026-11-28), como alternativa.** En rodilla, la sección «Anatomía 3D · piloto» del inicio de
  siempre lleva «Probar el inicio en 3D…»; elegido (`PREFS.inicio3d`, se recuerda), el inicio
  (`pintarInicio3d()`, `entrena.js`) es la cabecera de siempre, el visor de Explorar en 3D (con
  «Relacionado») llenando el resto de la pantalla y una hoja inferior: **asomada** (solo el asa, con
  «Rodilla · modos» y el estado del reto del día; el visor acaba donde empieza, así que no tapa nada),
  **media** (56 % de la pantalla: los modos 3D sin «Explorar en 3D», que ya es el inicio, y luego Hoy) y
  **completa** (hasta la cabecera, que se sigue viendo: todo el inicio, el crédito del modelo y «Volver al
  inicio clásico»). El asa se toca (asomada → media → completa → media) o se arrastra (a la altura más
  cercana, o a la siguiente con un gesto rápido); tocar el modelo baja la hoja. La hoja subida ocupa una
  sola entrada del historial: Atrás la baja y no sale del inicio. Un modo cualquiera suelta el visor y la
  hoja (también los que no son 3D, por `vista()`), y Atrás vuelve al inicio en 3D con la hoja asomada.
  Nada bajo la barra del sistema (`env(safe-area-inset-bottom)`); el aviso de versión nueva va encima de
  la hoja. En una región sin modelo, el inicio de siempre aunque esté elegido. La pregunta de los modos
  con puntos sigue en su pantalla, como hoy: llevarla a una tarjeta flotante sobre el visor es para
  cuando se decida con el uso si este inicio se queda. Smoke `entrena-3d-inicio` (320 px con letra
  grande: alturas, historial, tocar y arrastrar, salir y volver, recordar, volver al clásico, lumbar).
- **0.3 Motor de movimiento procedural.** Cada movimiento es un dato: `{ id, nombre, articulación,
  eje, rango: [min, max], referencia, fuente }`, más los acoplamientos (p. ej., rotación tibial en
  los últimos grados de extensión). Huesos que mueven, pivote y eje desde el modelo; ligamentos y
  tendones como tubos entre sus inserciones (puntos marcados en Blender), recalculados en cada
  fotograma, coloreados por alargamiento. Una sola escala de color con leyenda. Dibujar solo cuando
  algo cambia, como el visor actual. Tests: cada movimiento con fuente del registro; los rangos dentro
  de la fuente; las inserciones existen en el `.glb`; en la posición de referencia todo alargamiento
  es 0.
  **Hecha la parte pura (2026-11-28); el dibujo en el visor va con el 0.4**, porque sin un movimiento con
  fuente no hay nada que enseñar (el visor no pinta movimientos de prueba). Lo hecho:
  - `lib/movimiento3d.js` (pura): `rotarPunto()` (Rodrigues), `ejeDesdePuntos()` (eje por dos puntos con
    nombre del modelo, por su punto medio), `poseHuesos()` (los giros de cada hueso que se mueve, con los
    acoplamientos solo dentro de su tramo), `alargamientos()` ((L − L₀)/L₀ de cada ligamento entre sus
    inserciones, L₀ en la referencia), `ESCALA_ALARGAMIENTO`/`colorAlargamiento()` (una escala de cuatro
    colores: más corto, igual, algo más largo, más largo; cortes de dibujo, no umbrales clínicos) y
    `problemasMovimiento()`.
  - `data/movimientos3d.js`: el esquema `{ id, nombre, articulacion, mueve, eje: [punto, punto], rango,
    referencia, fuente, acoplamientos? }`, vacío hasta el 0.4.
  - **Inserciones** (`modelos/rodilla-inserciones.json`, paso 6b del exportador): Z-Anatomy solo marca
    las de los músculos (colección «Muscular insertions»), no las de cruzados ni colaterales. Salen de su
    propia malla: la huella de cada ligamento sobre cada hueso (sus vértices a menos de 2 mm del hueso) y
    su centro; cada uno debe tocar exactamente dos huesos o el exportador falla. LCA, LCP, LCM
    superficial (fémur–tibia) y LLE (fémur–peroné); el rotuliano usa sus zonas marcadas de Z-Anatomy
    (rótula «.or», tibia «.er»). Contraste con las etiquetas del modelo: inserción femoral del LCM a 3,7 mm
    del epicóndilo medial; la tibial del rotuliano, a 6 mm de la tuberosidad; el LLE a 13 mm del
    epicóndilo lateral y a 12 mm de la etiqueta de la cabeza del peroné (solo 12 y 6 vértices de huella:
    la menos precisa). LCA de posterolateral en el fémur a anteromedial en la tibia, LCP de medial en el
    fémur a posterior en la tibia; longitudes entre centros 26 y 28 mm (el centro de la huella acorta
    respecto a la longitud anatómica: es un esquema, y el alargamiento relativo no depende de eso).
    Reexportar no cambió `rodilla.glb`.
  - Unitarios (`tests/unit/entrena-3d.mjs`): el giro, las inserciones (dos huesos del modelo, su origen,
    al día con el exportador, dirección del LCA y del LCP), alargamiento 0 en la referencia y en un
    movimiento de cuerpo rígido, acoplamiento solo en su tramo, y cada movimiento de los datos sin
    problemas y con su fuente en el registro.
  **Visor hecho (2026-11-28):** botón «Movimiento» en la barra (solo en Explorar y en el inicio en 3D, no
  en Recorre el árbol ni en los modos con puntos, y solo si la región tiene movimientos). La primera vez
  entra en el primero sin abrir el menú; abajo, dentro del visor, «<movimiento> · 90° ESQUEMA», el
  deslizador, «Leyenda» y ✕ (el deslizador no va en el menú: lo tapaba). Solo se ven los huesos, en
  translúcido (los cruzados van por la escotadura), y los ligamentos como tubos; Capas y Tejidos no
  aplican; el giro se centra en el eje. «Leyenda» abre el menú: otros movimientos, la nota, la escala,
  cada ligamento con su color y palabra (la vía accesible), las notas de cada ligamento, lo que no se
  dibuja y la fuente. Salir o Restablecer lo dejan todo como estaba. Se pinta solo al mover el deslizador.
  Smoke `entrena-3d-movimiento`.
- **0.4 Primer movimiento y primer test** en rodilla: flexión-extensión 0–140° con LCA, LCP y
  colaterales en color, más Lachman o cajón anterior (la tibia hacia delante con la rodilla a 20–30°
  o a 90°). Cada «se tensa en…» con fuente leída y **revisión del usuario**.
  **Hecho (2026-11-28); revisado por el usuario en el móvil (2026-12-03).** Fuentes buscadas en abierto y leídas en texto completo
  en PMC por un agente (informe en esta sesión; lo que no se pudo abrir, abajo). En `data/movimientos3d.js`:
  - **Flexión de rodilla**, 0–140° desde 0° (Kono 2018: en cuclillas, de −2,8° a 145,5°, en carga; no
    es un rango de goniómetro). Bisagra alrededor del **eje transepicondíleo** (los dos epicóndilos del
    modelo): una aproximación, dicha en la leyenda; Kono 2018 lo da por cercano al de flexión y Hancock
    2013 (cadáver) prefiere el cilíndrico, del que se separa una media de 5° (2–11°). **Sin rotación
    automática**: las fuentes van de unos 4° a 17° y en tramos distintos (0–20° clásico; 0–40° en Kono
    2018), y el modelo recortado no tiene un punto para el eje largo de la tibia. Sin rótula ni ligamento
    rotuliano (su recorrido por la tróclea es otro movimiento, sin fuente).
  - **Colores de los ligamentos, de la fuente y no de la geometría.** Con la bisagra, el modelo daba el
    LCP (+26 % a 90°) y el LCM (+10 % a 100°) como Kono 2020 (+38 %, +10 %), pero el LCA se acortaba y
    volvía (−28 % a 60°, −5 % a 120°, frente a −30 % a 120° medido) y el LLE al revés (−14 % a 90°
    frente a +14 % de sus fibras anteriores): sin el rodamiento y deslizamiento ni la rotación, la
    geometría no basta. Por eso cada ligamento lleva su curva de Kono 2020 (en cuclillas, distancia
    entre inserciones, 0° de referencia), interpolada en línea recta: LCA [0°: 0; 120°: −30,15 %;
    150°: −12,85 %], LCP [0°: 0; 145°: +37,6 %, el final de las cuclillas de Kono 2018]. Los
    **colaterales en gris** («igual»), con la nota de que solo su porción anterior se alarga (LCM
    superficial +10 % hasta 100°; LLE hasta +14 %) y la media y la posterior no cambian de forma
    significativa: un tubo para todo el ligamento no puede enseñar eso. Kono 2020 avisa de que sus
    cambios (>30 %) son mayores que los de estudios previos (<10 %), y probablemente son las mismas 8
    rodillas que Kono 2018.
  - **Test de Lachman** (tipo «traslacion»): la tibia y el peroné avanzan 0–13 mm en la pose de la
    flexión a 20° (Rohman 2016: unos 20° para aislar el LCA; 15° en Tanaka 2022, que da la técnica: una
    mano fija el fémur y la otra lleva la tibia hacia delante; positivo, más desplazamiento que el lado
    sano). El color ya no es el alargamiento sino lo que el test pone a prueba (decisión 7): el LCA en
    magenta, los demás en gris, y una flecha en la tuberosidad tibial hacia donde va la mano. Marcas:
    5,8 mm de media en rodillas sanas y 13 mm sin LCA (KT-1000, Daniel y cols., citado en Rohman 2016),
    y en la nota la diferencia entre lados de 2–3 mm según el aparato. Un unitario comprueba que en la
    geometría del modelo esa traslación alarga el LCA más que ningún otro ligamento.
  - **No hecho: el cajón anterior**, porque no hay milímetros con fuente leída para él (la posición, 90°,
    sí: Tanaka 2022). Tampoco la hiperextensión (la fuente leída es de pacientes operados del LCA).
  - Registro: Kono 2018, Kono 2020, Hancock 2013, Rohman 2016 (nuevas) y Tanaka 2022; `docs/referencias.md`
    cuenta las citas de `data/movimientos3d.js` («Entrena · anatomía 3D (movimiento)»).
  - Lo que no se pudo abrir (la red de la sesión lo bloquea): el rango normativo de adultos (McKay 2017,
    1000 Norms Project, tabla solo en imagen; Soucie 2011, CDC), la gradación del Lachman en mm y
    StatPearls. Con esos PDF se podría afinar el rango y añadir el cajón.
  **Para tu revisión:** el rango 0–140°, el eje, dejar fuera la rotación automática, los colaterales en
  gris, los 20° y las dos marcas del Lachman.
- **0.4b Propuesta (usuario, 2026-11-28): todos los movimientos de la rodilla y todos los tejidos
  moviéndose, cada uno aislable, sin que sea un caos.** **Aceptada por el usuario (2026-11-28), con
  todas las recomendaciones.** Orden de trabajo: (1) esqueleto con piel virtual en el exportador
  (`tools/modelo-3d/exportar.py`; bpy 5.2.5 y el Startup.blend de Z-Anatomy, que reproduce el `.glb`
  byte a byte), revisando los pesos, y todos los tejidos moviéndose en la flexión; (2) Capas, Tejidos y
  Aislar dentro del movimiento, tocar un tubo para elegir el ligamento, leyenda como fila plegable sobre
  el deslizador; (3) los movimientos nuevos, uno a uno, solo con fuente leída (buscar en abierto o PDF
  del usuario: el rango normativo de adultos, la gradación del Lachman y los milímetros del cajón) y
  revisión del usuario. El (1) y el (2) no dependen de fuentes nuevas.
  **(1) y (2) hechos (2026-11-28), pendientes de tu revisión en la vista previa.**
  - **(1) Esqueleto con piel virtual** (`tools/modelo-3d/exportar.py`, paso 6c; el `.glb` sigue saliendo
    idéntico al reexportar). Tres huesos: `seg_femur` (la raíz, quieto), `seg_tibia` (tibia y peroné) y
    `seg_rotula`. Rígidas, colgadas de su hueso: los huesos, los meniscos y sus ligamentos, la tibioperonea
    proximal, los músculos, arterias y nervios de la pierna que no cruzan, las bursas de la tibia y las
    prerrotulianas (con la rótula); del fémur, el aductor mayor, la arteria y la vena femorales y el ciático
    (lista `RIGIDAS`, que un unitario compara con el `.glb`). Las otras 51 piezas llevan piel: cada vértice
    reparte su peso entre los tres segmentos según su distancia a cada hueso (1/d³, d en mm + 1): lo pegado a
    un hueso va con él y lo que queda entre dos se reparte. **Pesos revisados** con el reparto medio que
    imprime el exportador y con capturas a 0°, 90° y 140° desde medial y lateral: la safena, las fascias y
    los isquiotibiales se doblan sin saltos; a 140° la pantorrilla se mete en el muslo (no hay choques entre
    tejidos, y la piel lineal aplasta lo de detrás de la rodilla): un esquema, y la leyenda lo dice. Pesos en
    8 bits (paso 7b): el `.glb` pasa de 2,78 a 3,27 MB (presupuesto del unitario: 3,5 MB; el del 0.6, 4 MB).
  - **La rótula se mueve** (antes se ocultaba): bascula alrededor del eje transepicondíleo lo que mide
    **Nha 2008** (in vivo, en carga, 8 rodillas; flexión de la rótula respecto al fémur alrededor del mismo
    eje): 8,1° a 0°, 21,7° a 30°, 66,1° a 90° y 94,8° a 135°, contado desde su sitio a 0° y en línea recta
    entre esos puntos (tres acoplamientos en `data/movimientos3d.js`); quieta pasados los 135°. Sin su
    desplazamiento lateral ni su inclinación, y sin traslación (el texto no da milímetros): a 90° queda
    separada del fémur por un hueco parecido al del cartílago, que el modelo no trae. Buscada y leída por un
    agente en la sesión (texto completo en PMC). Para la longitud del ligamento rotuliano encontró DeFrate
    2007 (más largo de 0° a 30°, estable de 30° a 110°): no se usa todavía.
  - **(2) En el visor:** el visor solo gira los huesos del esqueleto (la tarjeta gráfica deforma la piel).
    Por defecto, en el movimiento solo los huesos (translúcidos) y los cuatro ligamentos con curva como
    tubos; **Capas y Tejidos** funcionan dentro y añaden lo demás en su color, sin la escala; al salir
    vuelve lo que se veía antes. **Tocar un tubo** elige su ligamento (un cilindro invisible de 5 mm de radio
    para el dedo; gana a los huesos translúcidos que lo envuelven): ficha con «Ahora: <estado>», Kenhub y
    Relacionado. **Aislar** deja solo esa estructura con los huesos de fondo, y el deslizador sigue. La
    **leyenda** es una fila de chips sobre el deslizador (color, nombre corto —LCA, LCP, LCM, LLE— y estado;
    tocar uno elige el ligamento), abierta al entrar y plegable con «Leyenda»; el botón Movimiento de la
    barra abre el menú con los otros movimientos, las notas, la piel virtual y las fuentes. Smoke
    `entrena-3d-movimiento` (320 px, letra grande).
  **Para tu revisión:** los pesos (cómo se doblan los tejidos), la rótula con Nha 2008 y lo que se ve por
  defecto en el movimiento (solo huesos y los cuatro tubos; los demás ligamentos salen con «Ligamentos y
  cápsula»).
  **Ficha de una línea (2026-11-29):** en el móvil, la ficha del ligamento elegido y la leyenda tapaban dos
  tercios del visor. Dentro del movimiento la ficha es una línea (nombre corto y estado, Aislar, ✕; Relacionado
  y Kenhub siguen fuera del movimiento), los chips van en una fila que se desliza y, en un test, primero lo
  que carga. El smoke comprueba que el pie no pasa del 45 % del visor.
  **Ruido entre tejidos al flexionar (usuario, 2026-11-29):** en el móvil, a 90° y 140°, los músculos asomaban
  a manchas rojas a través de la fascia. Causa: un resto de peso del otro segmento (≈1 % del muslo en mitad de
  la pierna) movía esos vértices unos 2 mm, más que los 1,5 mm entre fascia y músculo, y los músculos rígidos de
  la pierna no seguían a la fascia con piel. Arreglo en el exportador: cada segmento pesa solo dentro de una
  banda de 40 mm de más que el hueso más cercano (caída suave), así que lejos de la rodilla todo va al 100 % con
  su hueso, y sóleo, tibial anterior, peroneo largo, extensor largo de los dedos y aductor mayor llevan piel con
  el mismo campo que su fascia (30 rígidas, 56 con piel; `.glb` 3,32 MB). Comprobado con capturas antes y
  después a 91° y 140° desde lateral, medial y posterior: sin manchas en muslo y pierna; queda algo de
  solapamiento justo en la articulación a 140° (pantorrilla contra isquiotibiales), propio de la piel lineal sin
  choques.
  **Probar en el móvil sin vista previa (2026-11-29):** con la cuenta de GitHub bloqueada no hay push ni
  vista previa de Cloudflare. `python3 tools/artefacto-entrena.py <carpeta>` hace una copia de prueba de
  Entrena (el modelo en base64, porque claude.ai no sirve `.glb` ni deja leer `data:`) que se publica como
  artefacto privado en https://claude.ai/artifact/PSruoMSkdfoSbARMJGqH8C; en otra sesión, leerlo y publicar
  con ese `url`. El trabajo pasa de sesión en sesión como `git bundle` de la rama.
  **(3) Primer bloque: estrés en valgo y en varo (2026-11-29); revisado por el usuario en el móvil (2026-12-03).** Fuentes buscadas en
  abierto y leídas por un agente en la sesión. Un tipo nuevo de test, `apertura`: la tibia bascula sobre el
  cóndilo tibial del otro lado (eje anteroposterior) hasta que el lado que se abre se separa los mm del
  deslizador (`giroApertura()`, `lib/movimiento3d.js`); en magenta el colateral que carga y una flecha hacia
  donde va la pierna. Tres movimientos en `data/movimientos3d.js`:
  - **Valgo a 0°** (LCM superficial; marcas 3,2 · 6,4 · 12,0 mm) y **valgo a 30°** (6,0 · 10,7 · 19,6 mm): lo
    que se abre de más que la rodilla intacta al cortar el LCM superficial, luego el oblicuo posterior y luego
    el LCA, en cadáver con 10 Nm (**Briese 2025**, tabla 1, texto completo en PMC). La nota del de 30° da la
    gradación de Hughston (<5, 5–10, >10 mm) con el aviso de los autores: la rodilla intacta ya cae en sus
    grados I–II.
  - **Varo a 30°** (LLE; marcas 4 mm, esquina posterolateral de grado III según LaPrade a 20°, citado en
    **Figueroa 2021**, y 5,4 mm, mediana tras romperla en cadáver, **Henningsen 2023**).
  - **No hecho:** varo a 0° (ninguna fuente leída da mm en extensión; la nota del de 30° dice qué significa
    que abra también a 0°), y dónde van las manos (ninguna fuente abierta leída lo describe; StatPearls no se
    pudo abrir). Los artículos de LaPrade (2008, 2010) no están en PMC: sus cifras solo de segunda mano.
  **(3) Segundo bloque: rotación de la tibia a 90° y a 30° (2026-11-29); revisado por el usuario en el móvil (2026-12-03).** Tipo de
  test nuevo, `rotacion` (`giroRotacion()`): la tibia gira alrededor de su eje largo, aproximado como la vertical
  del modelo por el centro de los cóndilos tibiales (el recorte no trae la tibia distal), en la pose de la
  flexión base; positivo = externa, y la flecha cambia de sentido con el signo. Rango y marcas de **Moewis
  2016** (in vivo, fluoroscopia, 2,5 Nm): rodilla sana 4,0° interna y 10,0° externa a 90°, 3,7° y 7,6° a 30°;
  sin LCA 9,3° y 16,8°, 8,7° y 11,6°. En magenta el LCM superficial y el LCA; la nota dice qué fibras del LCM
  alarga cada rotación (**Willinger 2020**, cadáver). **No hecho:** a 0° (no se mide, por el bloqueo); el test
  del dial (la fuente que lo describe con el umbral de 10° no se pudo verificar en sus autores); el ligamento
  anterolateral (sin fuente abierta). Los ~25° de Lasmar 2010 (cadáver, 6 Nm) no se usan: incluyen la holgura
  del montaje. **Para tu revisión:** el eje aproximado, el par bajo de Moewis (2,5 Nm, menos que un test a mano)
  y que en magenta vayan el LCM y el LCA en los dos sentidos.
  **(3) Tercer bloque: cajones anterior y posterior a 90° (2026-11-29); revisado por el usuario en el móvil (2026-12-03).** Tipo
  `traslacion` sobre la flexión de 90°, como el Lachman. Fuentes buscadas en abierto y leídas en PMC por un
  agente en la sesión (autores comprobados en PubMed):
  - **Cajón anterior** (LCA en magenta; mm desde la posición neutra): 8,4 mm rodilla intacta y 16 mm sin LCA,
    cadáver con 134 N (**Nhan 2021**, tabla 1; el texto da ± 3,3 para la intacta y la tabla ± 3,6), y 4,2 mm
    en rodillas sanas in vivo con Rolimeter (**Lorenz 2015**). La nota añade el menisco medial como freno
    secundario en flexión alta (**Seon 2009**: +6,4 mm a 90° al quitar cuerpo y cuerno posterior a una rodilla
    sin LCA). **No hecho:** técnica a mano y gradación en mm (solo en StatPearls, que no se pudo abrir).
  - **Cajón posterior** (LCP en magenta; como el valgo, en mm **de más** que la rodilla intacta): 8 y 12 mm,
    umbrales de la radiografía de estrés en rodillas (rotura completa del LCP / lesión combinada), y la técnica
    (cadera a 45°, rodilla a 80–90°, mirar el escalón del platillo medial antes de empujar), de **Wilebski
    2026** (revisión narrativa, tabla 3); 9,8 mm con el LCP cortado y 15,4 mm con el complejo posteromedial,
    cadáver con Telos a 147 N (**Briese 2025, LCP**, tabla 1; distinto artículo que el de valgo, que pasa a
    `'Briese 2025 (valgo)'`). El hundimiento posterior (sag) no va: sus fuentes no dan mm.
  - En el modelo, la bisagra sin rodamiento deja el LCA a 90° cerca de su longitud mínima y la geometría lo
    alarga también en el cajón posterior; en los tests el visor no colorea por la geometría (solo la
    estructura que carga, según la fuente), así que no se ve.
  **(3) Cuarto bloque: rótula y tibioperonea (2026-11-29); el deslizamiento lateral de la rótula, revisado por el usuario en el móvil (2026-12-03).** Fuentes buscadas en
  abierto por un agente en la sesión.
  - **Hecho: deslizamiento lateral de la rótula a 30°** (`glide_rotula`: traslación de la rótula, flecha en
    su polo inferior, `flechaEn`). Marcas 9,3 mm intacta y 13,8 mm con el ligamento patelofemoral medial
    cortado, cadáver con 22 N (Hautamaa, citado en **Bhimani 2022**, cuyo texto se leyó en PMC; Hautamaa no
    está en abierto); nota con «más de 2 cuadrantes» (Bhimani 2022) y unos 11 mm en rodillas sanas vivas en
    extensión con 18 N (**Zheng 2008**). El freno principal, el ligamento patelofemoral medial, no es una pieza
    del modelo: el test no lleva `carga` y lo dice en `freno` («Freno: …» en el menú). El retináculo medial,
    que se estira con la piel, va en magenta con un chip «Se estira» el primero (`resaltar`; a petición del
    usuario, 2026-11-29).
  - **No hecho: traslación de la rótula en la flexión.** Ninguna fuente abierta da el desplazamiento
    proximal-distal ni anteroposterior respecto al fémur más allá de unos 50° (Suzuki 2012 y Westphal 2013
    llegan a 50°, cada uno con su origen, que no se pueden combinar). Por eso la rótula solo bascula (Nha 2008)
    y a 90° sigue quedando algo separada de los cóndilos. El desplazamiento medial-lateral de Nha 2008 (de
    4,3 a 5,0 mm, menos de 2 mm de cambio) no se ve en el modelo y no se ha añadido.
  - **No hecho: tibioperonea proximal.** Solo un cadáver de 4 especímenes (Scott 2007, 1–3 mm
    anteroposterior, leído en resumen) y una revisión narrativa sin cifras (Sarma 2015): ni cinemática in vivo
    ni milímetros del test clínico.
  **Ruido en la cara medial y el hueco poplíteo (usuario, 2026-11-29):** el peso por distancia al hueso cambia
  con la profundidad, así que capas vecinas (fascia, isquiotibiales, gemelos, grácil) se movían distinto y se
  plegaban; donde se plegaban se veía la cara de corte (manchas rojas). Medida: copia de prueba con la cara de
  corte en verde (los extremos recortados del modelo no la usan) y 18 vistas a 0°, 58°, 100° y 140°; luego, con
  un color por pieza, qué piezas se pliegan (gemelo lateral y bíceps largo a 58°; grácil y gemelos a 140°).
  Arreglo en el exportador (paso 6c): los pesos se suavizan en el espacio, entre todas las piezas (gaussiana de
  sigma 22 mm sobre una rejilla de 3 mm; las rígidas entran como anclas con su hueso al 100 %), y lo que está a
  menos de 2 mm de un hueso conserva su peso por distancia (mezcla lineal hasta 10 mm). Píxeles de pliegue
  respecto al modelo anterior: 5 254 → 1 982 a 58°, 7 340 → 4 653 a 100° y 16 826 → 3 793 a 140°; el informe
  «Pegado al hueso» del exportador da mediana 1,00 y solo un 0,3 % por debajo de 0,8 (sin anclas, con sigma
  22 mm, era un 31 %: las inserciones se habrían despegado). Queda algo de pliegue a 100°–140° en el hueco
  poplíteo, donde la pantorrilla y el muslo chocan: eso ya pide choques entre tejidos.
  **Leyenda con los demás tejidos (usuario, 2026-11-29):** tras los chips de los cuatro ligamentos con curva
  (los únicos con escala, de Kono 2020), «Sin tensión medida:» y un chip discontinuo por cada tipo de tejido
  a la vista, en su color, sin estado: se mueven con la piel, pero ninguna fuente leída mide cuánto se estiran.
  **Ruido en la cara anterior al final de la flexión (usuario, 2026-11-29):** la piel lineal mezcla matrices:
  un vértice a medias entre fémur (0°) y tibia (140°) se hunde hacia el eje, y las capas de delante de la
  rodilla (fascia, retináculos, tendón) se cruzaban a manchas. Tres huesos intermedios (`seg_medio_25/50/75`,
  exportador, paso 6c) que el visor gira 1/4, 1/2 y 3/4 de lo que hace la tibia alrededor del centro de los
  epicóndilos (`fraccionTibia()`, `entrena-3d.js`): el mismo reparto fémur–tibia, repartido en la cadena, con
  vecinos a menos de 35°. Comprobado con capturas desde delante y abajo a 120° y 140°: casi sin manchas por
  delante. Queda el solapamiento por detrás (pantorrilla contra isquiotibiales), que pide choques.
  **Para tu revisión:** las marcas (son cadáver con carga fija, no un test a mano), los 30° de la base del
  varo con la marca de LaPrade medida a 20°, y que el valgo a 0° solo pinte el LCM (el oblicuo posterior y
  los cruzados, que también lo frenan, no son tubos).
  **PDF que se piden al usuario** (no se pudieron abrir desde la sesión, 2026-11-28; los trae cuando
  quiera, solo hacen falta para el (3)):
  - McKay 2017, 1000 Norms Project (rango normal de adultos de 20 a 59 años; la tabla 2 solo está como
    imagen): https://pmc.ncbi.nlm.nih.gov/articles/PMC5200854/
  - Soucie 2011, valores de referencia de los CDC: https://doi.org/10.1111/j.1365-2516.2010.02399.x (DOI
    de memoria, sin comprobar) y su página de los CDC, https://www.cdc.gov/ncbddd/jointrom/ (sin
    comprobar; puede haberse movido).
  - StatPearls del test de Lachman y del cajón anterior (búsqueda, sin capítulo concreto elegido):
    https://www.ncbi.nlm.nih.gov/books/?term=lachman+test
  - Gradación del Lachman en mm y milímetros normales del cajón anterior (búsqueda, sin artículo
    elegido): https://pubmed.ncbi.nlm.nih.gov/?term=lachman+anterior+drawer+grading+millimeters
  - Para valgo y varo, rotaciones tibiales, rótula y tibioperonea proximal: fuentes por buscar en
    abierto en la sesión que los añada.
  - **Tejidos que se mueven: piel virtual (skinning) preparada en Blender**, no a mano en el navegador.
    Un esqueleto con un hueso por segmento (fémur fijo; tibia con peroné; rótula aparte) y pesos por
    vértice: los huesos, los meniscos y lo que se inserta solo en la tibia van rígidos con su hueso; lo
    que cruza la articulación (cápsula, músculos, tendones, fascias, vasos, nervios) se deforma
    repartido entre los dos. Se exporta en el mismo `.glb` (three.js lo anima en la tarjeta gráfica, sin
    coste en el procesador) y los pesos se revisan en Blender antes de exportar. Es lo que el plan ya
    llevaba para el 0.5. Los ligamentos con curva de fuente siguen como tubos de color; los demás, con su
    malla deformada en su color.
  - **Limpio de ver, con tres reglas:**
    1. **Un movimiento a la vez**, con su deslizador abajo (como ahora) y una lista corta de
       movimientos en el menú.
    2. **Por defecto, solo huesos y ligamentos** (lo que el movimiento explica). Capas y Tejidos vuelven
       a funcionar dentro del movimiento para añadir músculos, cápsula, vasos… en su color, sin la
       escala de tensión (la escala es solo para lo que tiene curva con fuente).
    3. **Aislar dentro del movimiento:** tocar un ligamento (su tubo) o cualquier pieza la elige; «Aislar»
       deja solo esa estructura con los huesos en transparente de fondo, y el deslizador sigue
       funcionando. La leyenda se vuelve una fila de chips plegable sobre el deslizador en vez de un
       menú que tapa el modelo.
  - **Movimientos de la rodilla** (cada uno solo con fuente leída y revisión del usuario; si no hay
    fuente con cifras, no entra): flexión-extensión (hecho), rotación interna y externa de la tibia
    (rodilla flexionada), estrés en valgo y en varo a 0° y 30° (LCM y LLE), cajón anterior y posterior
    a 90° (LCA y LCP), Lachman (hecho), deslizamiento y basculación de la rótula, deslizamiento
    anteroposterior de la articulación tibioperonea proximal. La rotación automática y el rodamiento
    del fémur entran como acoplamientos cuando una fuente dé cifras en las que coincidan.
- **0.5 Prueba de la cadena Blender + OpenSim**, sin publicar nada: elegir el modelo de OpenSim de
  miembro inferior, leer su licencia, llevar su cinemática de rodilla a los huesos de Z-Anatomy y
  comparar con 0.3. Si la licencia no permite publicar un derivado, se usa solo para comprobar los
  rangos y la cinemática se escribe a partir de la fuente leída.
  **Resultado del 0.5 (2026-12-02), sin publicar nada.** Modelo elegido: Rajagopal 2016 (cuerpo entero,
  `Models/Rajagopal/Rajagopal2016.osim` del repositorio público opensim-org/opensim-models). **Licencia sin
  confirmar**: el repositorio no trae archivo de licencia ni la menciona en su README, y la página del
  proyecto (simtk.org/projects/full_body), la web de OpenSim y su wiki no se pueden abrir desde el entorno
  (el proxy las rechaza). Por eso, como dice el plan, sus datos solo se usan para comprobar y no entran en
  `data/` ni en el `.glb`. Lo que trae su rodilla: articulación `walker_knee_r` (flexión 0–120° con
  rotación de la tibia acoplada, hasta unos 15° hacia los 90°, y aducción de unos 2°, más traslaciones de
  1–7 mm) y una rótula con su propia articulación, `patellofemoral_r`, acoplada al ángulo de rodilla
  (basculación y dos traslaciones tabuladas cada 10°). Comparación con nuestro movimiento:
  - **Basculación de la rótula:** Rajagopal 14,5° a 30°, 72° a 90° y 102° a 120°; la nuestra (Nha 2008,
    desde la posición a 0°) 13,6° a 30° y 58° a 90°. Coinciden al principio; a 90° Rajagopal bascula unos
    14° más. Sin cambio: Nha 2008 es medida in vivo.
  - **Traslación de la rótula:** en Rajagopal el origen de la rótula se acerca al centro de la rodilla al
    flexionar, de 53,5 mm a 0° a 36 mm a 90° y 29 mm a 120° (unos 17–24 mm: se mete en la escotadura). En
    nuestro modelo la rótula solo gira alrededor del eje transepicondíleo y su polo inferior se queda a 47,6
    mm del eje en todo el recorrido. Eso explica que a 90° se vea separada de los cóndilos. Es la pieza que
    falta; entraría con los datos de Rajagopal si la licencia lo permite, o con una fuente leída que dé esas
    traslaciones (las de acceso abierto solo llegan a unos 50°: Suzuki 2012, Westphal 2013).
  - **Rotación de la tibia acoplada a la flexión:** Rajagopal la tiene (unos 15° a 90°); la nuestra no,
    porque las fuentes leídas no coinciden en ella (nota de la flexión). Sin cambio.
  **Licencia, segunda búsqueda (2026-12-02):** los dos artículos, leídos en PMC, no nombran licencia:
  Rajagopal 2016 (PMC5507211) dice que el modelo «is freely available for download at simtk.org» y anima a
  mejorarlo y compartirlo; su rótula sale de Arnold 2010 (PMC2903973), que dice «available for public
  evaluation, refinement, and application» y no da las cifras de la rótula en el texto. Ninguna de las dos
  frases es un permiso para publicar un derivado. Conclusión: con lo leído **no se puede usar**; solo queda
  la licencia de la página del proyecto en simtk.org, que esta sesión no puede abrir (red del entorno).
  **Licencia, resuelta (2026-12-02):** el usuario abrió simtk.org/projects/full_body: la descarga «Full Body
  Model» va con licencia **MIT** («MIT Use Agreement», «Copyright (c) 2015, Stanford University»). MIT
  permite usar, modificar y publicar derivados con la única condición de conservar el aviso de copyright y
  el texto de la licencia, y es compatible con publicar el `.glb` como CC BY-SA 4.0. **Hecho (2026-12-02); revisado por el usuario en el
  móvil (2026-12-03):** la flexión lleva un acoplamiento nuevo, `acercar` (`lib/movimiento3d.js`): tras su
  basculación (Nha 2008), la rótula se traslada hacia el eje transepicondíleo, en perpendicular a él, los mm de
  una tabla medidos en su polo inferior. Las cifras de Rajagopal (17,5 mm más cerca a 90°, 24,1 a 120°)
  metían nuestra rótula hasta 7 mm dentro del fémur, porque nuestros huesos no son los suyos; así que cada
  valor es el menor entre el de Rajagopal y el que deja la rótula a la misma distancia del fémur que a 0°
  (3,6 mm, el hueco del cartílago), medido con el `.glb` cada 10°: 1,1 · 1,2 · 2,3 · 3,3 · 5,2 · 7,2 · 7,8 ·
  8,7 · 11,1 · 12,8 · 13 · 12,7 mm de 10° a 120°, fijo después. Desde 20° manda el contacto, no Rajagopal: de
  él queda el sentido del movimiento (meterse en la escotadura) y que crezca con la flexión. El aviso MIT de
  Stanford está en `modelos/LICENCIA.txt` y el modelo en el registro (`'Rajagopal 2016'`). Tests unitarios:
  la tabla y que la rótula no atraviese el fémur de 0 a 140°. La rotación de la tibia acoplada sigue sin
  cambio: no es cuestión de licencia, sino de que las fuentes leídas no coinciden.
- **0.6 Medida en un móvil real** (fluidez, batería en 10 min, peso). Umbral propuesto: ≥ 30 fps al
  mover en un móvil de gama media, ≤ 4 MB por región. Si no pasa, se simplifica antes de seguir.
  **Contador hecho (2026-12-05, R2):** con `?fps=1` en la dirección (`…/entrena?fps=1#rodilla`), el visor
  pinta arriba a la izquierda «N fps · M ms · K k △ · D dib.» cada segundo mientras algo se mueve (el visor
  solo dibuja cuando cambia, así que quieto no cuenta): dibujos por segundo, milisegundos de cada dibujo,
  miles de triángulos y llamadas de dibujo (`medirFps()`, `entrena-3d.js`). Sin el parámetro no existe.
  La medida en un móvil real (girar 10 s con todo a la vista y en el movimiento, anotar los fps; la
  batería en 10 min) la hace el usuario; el peso ya está: 1,45 MB con las formas.
- **0.7 Revisión del usuario** de todo el bloque en la vista previa del móvil. Solo entonces se
  abre la primera región nueva.
- **0.8 Pendiente (usuario, 2026-11-28): qué juegos de siempre se pueden jugar desde el modelo.** Al
  acabar lo pendiente del bloque 0, revisar uno por uno los modos del árbol (Desliza, Flechas, ¿En qué
  paso?, Muerte súbita, Mezcla, Encuentra el error, Completa el paso, Caso, Detective inverso, Ordena,
  Hoja fantasma, Parejas) y de la 4b (¿De quién es?, Batería, Positivo si…, ¿Cuánto pesa?) y decir cuáles
  ganarían jugándose sobre el visor (la pregunta como tarjeta flotante y la respuesta tocando el modelo o
  viendo en él lo que se pregunta) y cuáles no (los de estructura y numeración de las hojas, decisión 5).
  Solo una propuesta razonada para el usuario, sin código; lo que se acepte entra como paso del bloque 0
  o de cada región.
  **Propuesta del 0.8 (2026-12-02), pendiente de tu respuesta.** Criterio: un modo gana en el visor
  cuando lo que pregunta es un sitio o un movimiento; no gana cuando pregunta la estructura o la
  numeración de las hojas (decisión 5).
  - **Sí, como variante 3D del mismo modo:**
    - *¿De quién es este test?* — el test se ve en el modelo (las estructuras de su `anatomia` en magenta
      y, si tiene movimiento, el movimiento) y se elige la hipótesis. Solo con los tests que tienen
      `anatomia` o movimiento; los demás siguen en texto.
    - *Detective inverso* — la pista inicial es el lugar de la hipótesis en el modelo en vez de su nombre.
    - *Caso* — al corregir, el camino del caso se repasa en el modelo, paso a paso, como en «Recorre el
      árbol». La pregunta sigue en texto.
  - **Sí, modo nuevo (hecho 2026-12-02; revisado por el usuario en el móvil, 2026-12-03):** *¿Qué test es?* — el visor hace el movimiento de un test de `data/movimientos3d.js`
    (Lachman, cajones, valgo y varo, rotaciones, deslizamiento de la rótula) y se elige su nombre entre
    cuatro; al corregir, lo que pone a prueba y sus marcas. Hoy serían 9 tests en rodilla.
    Hecho: `quetest3d` en `entrena.js` (3 vidas, 25 s, los 9 tests en orden al azar; la ficha sale con 4 o más
    tests con movimiento) y en el visor `test(id)` / `revelar()` / `pararTest()` (`entrena-3d.js`): el
    movimiento de ida y vuelta (quieto al final con movimiento reducido), de lado en las traslaciones
    anteroposteriores y de frente en lo demás, con todos los tubos en gris y la flecha; al corregir,
    lo que carga en magenta y «pone a prueba: …» (o «se estira: …» y el freno). Smoke `entrena-3d-juego`.
    Las otras tres variantes de esta lista, hechas el 2026-12-05 («Cierre de rodilla», R5).
  - **Más adelante:** *Hoy* con una pregunta 3D en las regiones con modelo; *Duelo* y *Pasar el móvil* con
    preguntas de ¿Dónde está? (el código del duelo tendría que llevar el tipo de pregunta).
  - **No:** Desliza, Flechas, ¿En qué paso?, Muerte súbita, Mezcla, Encuentra el error, Completa el paso,
    Ordena el árbol y Hoja fantasma (estructura y numeración de las hojas); Positivo si… y ¿Cuánto pesa?
    (criterios y cifras escritos; el modelo no añade nada); Batería (elegir los tests de una hipótesis: su
    lugar en el modelo sería solo decoración); Parejas (tarjetas pequeñas, un visor por carta pesaría
    demasiado).

#### Pliegue del hueco poplíteo (usuario, 2026-12)

A unos 90° y más, en el hueco poplíteo lo de detrás del muslo y lo de detrás de la pierna se atravesaban (la piel no choca) y asomaban manchas y ruido, también a través de la fascia en una vista oblicua. Ahora se aplastan uno contra otro (`PLIEGUE`, `ponerPliegue()` en `entrena-3d.js`, en la tarjeta gráfica): el plano que biseca el muslo y la pierna por el eje de la rodilla es la superficie de contacto, y cada vértice con piel, según su lado (`aTibia`: cuánto lo mueve la tibia, de sus pesos), no lo pasa nunca. A menos de 5 mm del plano se frena con una exponencial (igual a sí misma desde 5 mm y con la misma pendiente ahí), y lo que lo había cruzado queda pegado al plano en el mismo orden en que estaba, así que las capas de un lado no se cruzan entre sí. Solo detrás de la rodilla (se desvanece en los 3 cm antes del eje), solo en el movimiento y desde 30° de flexión, entrando poco a poco hasta 45° (usuario, 2026-12-04: encendido de golpe a 30° se veía un salto entre 27 y 35°; en ese grado lo de detrás de la rodilla se movía de una vez hasta 19 mm — gemelo medial 18,6, semitendinoso 15,2, fascia crural 9, semimembranoso 3,9 —, y con la entrada gradual el pliegue añade como mucho 2 mm por grado; por debajo de 30° y desde 45° no cambia; el exportador, paso 6d, reproduce la misma entrada); lo que mezcla muslo y pierna a partes iguales no se mueve. Se probaron antes, y se descartaron: recortar las piezas con el plano (huecos), llevarlas de golpe a él (láminas planas), no pintar la cara de dentro (quitaba las manchas de las vistas laterales, no el ruido de la oblicua), la fascia opaca en el pliegue (una lámina crema en diagonal) y no pintar lo de debajo de la fascia (un agujero). No conserva volumen (el tejido no se abomba hacia los lados) y no corrige la selección por toque en la zona aplastada (el rayo usa la forma sin aplastar). Queda, por fuera, una ventana pequeña a 120–140° por la que se ve el interior: no es del choque (ya estaba antes, como una ranura roja oscura que el gemelo metido dentro del muslo tapaba en parte). Al ocultar las piezas una a una (2026-12-03) se vio que es un hueco en la cara externa entre el bíceps femoral largo (su cara de dentro hace el borde rojo) y la cintilla iliotibial, por el que asoman el cóndilo femoral y la cápsula; la fascia lata llega solo hasta ese borde y el modelo no tiene piel. Abombar en el visor lo aplastado hacia los lados no lo cerró (probado y descartado). **Hecha la opción 1 (2026-12-03, pendiente de revisión del usuario):** la causa no era el choque sino la piel lineal. Alrededor del eje de flexión, en la cara posterolateral, el peso de la tibia de la fascia lata, la crural y el bíceps pasaba de ~0,2 a ~0,9 en unos 45°; si un vértice gira θ·s y s cambia con el ángulo φ alrededor del eje, la superficie se da la vuelta cuando 1 − θ·ds/dφ < 0, o sea, a 140° de flexión, con cualquier transición más estrecha que ~140°: esa cara vuelta del revés era la ventana (se veía la cara de dentro del bíceps y, por el hueco, el cóndilo y la cápsula). El exportador (`tools/modelo-3d/exportar.py`, paso 6c, `peso_angular()`) lleva ahora en esa cara el peso de tibia hacia una recta en φ que va de 0 a 5° del muslo a 1 a 150° (la pierna; tibia y peroné quedan desde 149°, así que lo pegado a ellos sigue con su hueso sin más), 145° de ancho: a 140° se comprime, pero no se da la vuelta. Para que las capas no se separen, cuánto se aplica depende de dónde está el vértice y no de su profundidad: un sector alrededor del eje largo del miembro (meseta de −150° a −60°, de posterolateral a lateral, y caída de 30° a cada lado; la cara medial y el centro del hueco poplíteo, que lleva el pliegue del visor, no cambian), la altura respecto al eje (entero hasta 5 cm, nada desde 11 cm) y solo detrás del plano frontal del eje. Lo pegado al fémur (a menos de 2–4 mm) se queda con él, y el LCA, el LCP y la geniculada media (dentro de la cápsula) conservan sus pesos. Se aplica a todas las piezas con piel de ese sector, no solo al bíceps, la cintilla y la fascia lata: con un campo solo en ellas, las capas de debajo (gemelo lateral, cápsula, nervio peroneo) se habrían separado. Probado y descartado: el campo en toda la cara posterior (la safena mayor se abombaba en la cara medial), con una máscara por la coordenada mediolateral (las capas a distinta profundidad tenían pesos distintos y asomaban manchas rojas en la pierna), reducido cerca del eje (más triángulos vueltos) y con el anclaje de 2–10 mm a todos los huesos (manchas rojas a 92–120°). Medido con el `.glb` (triángulos que se dan la vuelta a 140°, con las mismas poses que el visor): bíceps largo 244 → 79, fascia lata 51 → 19, crural 339 → 185, gemelo lateral 750 → 288, nervio peroneo común 341 → 204, poplíteo 184 → 75; la cara medial igual (gemelo medial 766 → 763). El informe «Pegado al hueso» no cambia (mediana 1,00, p10 0,99, 0,3 % por debajo de 0,8). Capturas a 92°, 120° y 140° en vista lateral, oblicua, posterior y medial antes y después: la ventana desaparece; quedan, a 120–140° en la oblicua, unas vetas rojas finas junto al bíceps, que se ven a través de la fascia translúcida, sin hueco. Si molestan, queda la opción 2: una capa de piel que envuelva la rodilla.

**Hecha la opción 2 (2026-12-03, decisión del usuario; pendiente de su revisión): una capa de piel.** Con solo pesos no se podía: se probaron otras 9 variantes del campo angular (rango de φ, anclajes, sector, altura, pivote desplazado) y lo que limpiaba 140° ensuciaba 92–120°, porque el ángulo alrededor del eje cambia con la profundidad y capas superpuestas recibían pesos distintos. Una sola lámina por fuera no tiene ese problema entre capas. Así quedó:

- **Pieza nueva `piel`**, «Piel (esquemática, dibujada por PhysiQ)», tipo `piel` (color propio, `0xc4977c`, un tono de piel neutro que no usa ningún tejido ni se parece al magenta de la selección), **capa 1**, opaca y con su cara de dentro pintada como las demás; **apagada al entrar** (ver «Capas»). Los pesos de las otras 86 piezas no cambian (comprobado vértice a vértice contra el `.glb` anterior) y la variante angular de arriba se queda como estaba.
- **Geometría** (`exportar.py`, paso 5e): Z-Anatomy no trae piel (comprobado), así que se dibuja sobre su geometría, como la plica. Un tubo abierto por arriba y por abajo entre Z_MIN y Z_MAX (va en `LAMINAS`, sin tapas): 70 anillos cada 4,5 mm × 56 columnas alrededor del centro de cada anillo. En cada nodo, el radio de lo más externo que hay debajo, de **todas** las piezas (no solo la capa 2: en algún punto un músculo asomaba de la fascia): un rayo desde fuera y, como los rayos pueden pasar entre dos ramas finas, la proyección de cada vértice sobre los cuatro nodos que lo rodean. Su suelo es ese radio dilatado y suavizado más 3 mm; la piel empieza a 4 mm y se suaviza 100 veces sin bajar del suelo, así que no copia cada relieve y las safenas quedan debajo (holgura media 9,2 mm, mínima 3,0). El exportador comprueba que en reposo no queda por fuera ningún vértice de otra pieza. En vez de un *shrinkwrap* de Blender, para controlar la holgura y el suavizado. +173 KB en el `.glb` (3 920 vértices, 7 728 triángulos, sombreado suave): 3,49 MB, dentro de los 3,5 MB del test.
- **Pesos** (paso 6d). El campo angular amplio que proponía el encargo (transición de 140° o más alrededor del eje) **no cabe** en la cara de detrás: entre lo más alto del muslo (φ ≈ −18°) y lo más bajo de la pierna (φ ≈ −156°) hay 138°, así que a 140° se da la vuelta igual, y además con un campo así la piel gira más que el muslo que cubre y se mete en él (asomarían los isquiotibiales). Así que la piel toma el peso de lo que tiene **justo debajo** (el punto más cercano de cualquier otra pieza, interpolado en el triángulo; el de la rótula también, para que siga a las bursas prerrotulianas), suavizado sobre la lámina, y luego se **ajusta**: para cada vértice y 41 pesos posibles, cuánto queda por fuera de todo lo que tiene a menos de 2 cm en la peor pose de la flexión (20–140°, bisagra transepicondílea como el visor, con el pliegue del visor reproducido en Python); un ajuste conjunto con sus vecinos (modos condicionales iterados) elige el peso con más holgura hasta 1 mm, penalizando 8 veces más que algo asome, sin alejarse mucho del de debajo ni de sus vecinos. Cambió el peso de 308 de 3 920 vértices; con el de debajo sin ajustar asomaban la fascia crural y la safena en la cara medial bajo la rodilla y el cóndilo tibial medial a 92°. Lejos de la rodilla, 0 o 1 exactos; en cadena con los huesos intermedios (`en_cadena`). El pliegue del visor actúa también sobre la piel.
- **Cifras** (con el `.glb` exportado y las poses del visor). Triángulos de la piel dados la vuelta: sin el pliegue del visor 41 / 124 / 248 / 325 a 60 / 92 / 120 / 140° (a 140°, el 4,1 % de su área); con el pliegue, 23 / 72 / 146 / 178. No llega a ~0: están todos en la cara posterior y posteromedial, de 4 cm por debajo a 2 cm por encima del eje, dentro del pliegue entre muslo y pierna (con 138° de recorrido en φ no cabe otra cosa), tapados por la propia piel. Lo que se ve desde fuera (rayos paralelos cada 1,5 mm desde siete vistas, sin contar lo que se ve por los extremos abiertos del recorte): en las vistas lateral, posterolateral y anterolateral, nada a 92, 120 ni 140°; en la medial, nada a 92° y una rendija en el pliegue medial a 120–140° (24 y 36 puntos de 1,5 mm en la vista medial, por la que asoman la fascia crural y algo de la safena mayor). «Pegado al hueso» igual (mediana 1,00, p10 0,99, 0,3 % por debajo de 0,8). Con la piel apagada, las capturas a 92/120/140° en las cuatro vistas son idénticas píxel a píxel a las de antes: el encuadre de la cámara no cuenta la piel (`cajaModelo` en `entrena-3d.js`), y con la piel puesta sigue cabiendo.
- **Límites honestos**: queda esa rendija pequeña en el pliegue medial a 120–140°; al quitar la piel con Capas, a 120–140° siguen las vetas rojas de la capa 2 junto al bíceps (no se tocó); la piel es un esquema (sin pliegues de la piel real, sin grosor de grasa medido) y, como todo lo de piel virtual, no conserva volumen. Por los extremos del recorte se sigue viendo el interior, como antes.
- **Piel automática en el movimiento (2026-12-03, recomendación aceptada por el usuario; pendiente de su revisión en el móvil).** El usuario vio, a 95° y sin piel, el pliegue de detrás de la rodilla abierto (esquirlas rojas, el cóndilo y los vasos poplíteos). Es la cara medial: la cabeza medial del gemelo cruza la fascia crural al doblar (triángulos vueltos a 92°: gemelo medial 4,7 % del área en `main` y 4,4 % en esta rama; crural 3,8 % → 1,3 %), que la opción 1 no tocó (su sector es posterolateral). Con la piel queda cerrado. Primero se encendía sola al pasar de 80°; el usuario prefirió que no cambiara a mitad del arrastre (y el semimembranoso ya se dobla de golpe a 23°, ver abajo), así que ahora, en cualquier movimiento, la piel se pone en todo el recorrido (`ajustarPiel()` en `entrena-3d.js`, en `pintar()`) cuando hay tejidos blandos a la vista (Ligamentos y cápsula, Músculos o Nervios y vasos) desde la capa 2 o 3, sin «Solo esta» ni pieza aislada, y se quita, a la capa en que se estaba, cuando dejan de verse (también al aislar una pieza; vuelve al «Mostrar todo»). Con solo huesos y ligamentos (como entra el movimiento), o mirando desde la capa 4 hacia dentro, no se pone. Si se toca «Piel», o Capas cambia de capa mientras está puesta, deja de hacerlo hasta salir del movimiento. Smoke `entrena-3d-movimiento` (`pielAuto`).
- **Límite: el doblez brusco del semimembranoso (2026-12-03, aceptado por el usuario como límite).** Aislado a 23–36° su tendón hace un codo y se aplasta detrás de la rodilla. Su tendón pasa a menos de 1 cm del cóndilo femoral medial y enseguida de la tibia, donde se inserta; lo pegado a un hueso va con él (`ANCLA_MM`), así que su peso de tibia pasa de 0 a 1 en unos 10 mm (de 2 a 3,2 cm por debajo del eje) y toda la curva se concentra ahí. Lo mismo, en menor grado, en otras piezas que tocan los dos huesos (ligamento colateral lateral, ligamento rotuliano, cápsula, poplíteo). Probado y descartado: suavizar el peso de tibia sobre la superficie de cada pieza (laplaciano, 40 vueltas, fijo solo lo que está a menos de 2 mm del hueso): en todas las piezas, los triángulos vueltos subieron un 50 % (bíceps, gemelos, cintilla); solo en el semimembranoso (150 vueltas), el codo apenas cambió (el tendón toca hueso a los dos lados) y sus triángulos vueltos pasaron de 82 a 201 a 92°. Con tejidos blandos en el movimiento la piel lo tapa. Arreglo de verdad, si se hace: ver «Tendones que se doblan: trayectoria con envolventes» (propuesta).
- **Tendones que se doblan: trayectoria con envolventes (propuesta 2026-12-03; piloto en el semimembranoso 2026-12-04, revisado por el usuario en el móvil; ampliado a semitendinoso y bíceps corto hasta 70°, pendiente de su revisión).**
  - **Qué trae Rajagopal 2016** (`Rajagopal2016.osim`, opensim-models, MIT): el semimembranoso, el semitendinoso y el grácil van de la pelvis a la tibia por un cilindro sobre los cóndilos fijado a la tibia (`SM_at_condyles` r = 35,2 mm, `ST_at_condyles` 42,5, `GR_at_condyles` 36, eje casi mediolateral, 2 cm por debajo del centro de la rodilla); los gemelos, por un cilindro en los cóndilos del fémur (r = 25) y otro en la pierna (r = 55); la cabeza corta del bíceps, por un cilindro junto al gemelo; la cabeza larga y el sartorio, sin envolvente (puntos de paso). Son líneas de acción de una dimensión sobre los huesos de Rajagopal: no se copian, como pasó con la rótula (bloque 0.5).
  - **Cómo se calcula** (`tools/modelo-3d/envolventes.mjs`, paso 7b2 del exportador, sobre el `.glb` sin comprimir): el tramo libre del tendón, de `desde` a `hasta` (mm de altura respecto al eje transepicondíleo, en el plano de la flexión; `envolventes` en `data/modelo3d.js`: semimembranoso 20 → −50), tiene una línea media de reposo (centroides cada 5 mm). Al flexionar θ, cada tramo de esa línea gira θ·S(u) (u = 0 arriba, con el fémur; 1 abajo, con la tibia; S suave) y el resto hasta donde la tibia lleva el extremo se reparte con S(u): es el doblez de menor curvatura para ese ángulo, como el de un tendón apoyado en una polea, y acaba exactamente en la tibia. Cada vértice guarda su nivel u (por altura) y su desplazamiento respecto a la línea, que gira con ella; lo de arriba de `desde` sigue con el fémur y lo de abajo de `hasta`, con la tibia (igual que la piel lineal).
  - **Formas intermedias:** una cada 10° (en el piloto, de 10 a 140°; ahora de 10 a 80°, ver «Ampliación»), cada una con lo que hay que sumar a cada vértice en reposo para que, tras la piel lineal del visor (las mismas matrices), quede en la línea doblada; posición y normal. Se llaman `flexion_<ángulo>` (gltfpack conserva los nombres, no los atributos propios). El visor (`ponerFormas()` en `posarMovimiento()`) mezcla las dos más cercanas según el giro exacto alrededor del eje (`giroFlexion()`; `pesosFormas()` en `lib/modelo3d.js`) y las quita al salir del movimiento. Los pesos de la piel no cambian: en el Lachman, los cajones y la rotación el músculo sigue a la tibia como antes, con la forma de su flexión base. El pliegue del visor mezcla, por músculo, cuánto gira cada vértice según su tramo (`aTramo`, `fraccionEnvolvente()`) y según sus pesos, en la proporción de sus formas no vacías a ese ángulo (`uTramo`).
  - **Peso:** piloto +80 KB (0,83 → 0,91 MB); con la ampliación, 0,92 MB.
  - **Medido** (mismas poses que el visor, sin el pliegue; triángulos vueltos = normal posada contra la de reposo girada lo que gira ese sitio): piel lineal → formas, 23° 12 → 0, 36° 25 → 1, 60° 56 → 2, 90° 80 → 4, 120° 94 → 89, **140° 98 → 151**. Vértices del semimembranoso por fuera de la fascia crural, la fascia lata o la piel: iguales (±9 a cualquier ángulo). Con otros tramos (de 0 a 30 mm arriba, de −40 a −50 abajo) 120–140° siguen entre 89 y 178: doblar 140° en unos 7 cm es el límite geométrico, y ahí el pliegue del visor aplasta lo de detrás de la rodilla. Capturas (aislado, con músculos y fascia sin piel, y con piel; vistas medial y posterior; 23, 36, 90 y 140°): aislado, el codo de 23° y 36° desaparece y a 90° el doblez es continuo; a 140° sigue atravesando los huesos (translúcidos), como antes; con músculos y fascia, y con piel, nada nuevo a la vista.
  - **Ampliación (2026-12-04, tras revisarlo el usuario en el móvil: «se podría ampliar al resto de músculos»).** Se probaron, uno a uno y con varios tramos, semitendinoso, grácil, sartorio, las dos cabezas del bíceps y los dos gemelos. Con tramos anchos el doblez mejora mucho (menos triángulos vueltos a 23–140°), pero el músculo, doblado de otra forma que la fascia de encima, asomaba a través de ella (hasta 165 vértices a 23–36°: manchas rojas). Tres cambios en `envolventes.mjs`: (1) **bajo las fascias y la piel**: a cada ángulo, ningún vértice queda más fuera de la fascia crural, la lata, la poplítea o la piel que con la piel lineal, ni a menos de 1,5 mm por dentro (triángulo más cercano, repetido hasta 6 veces); (2) **un solo tramo de ángulos con forma por músculo**, el que más triángulos vueltos ahorra (para que al mover no se ponga y se quite varias veces); (3) **formas cada 10°**. Aun así, contando en capturas los píxeles rojos vivos que se ven por la fascia (vistas medial, lateral y posterior a 36, 60, 90 y 120°; sin piel), cada músculo por separado: semimembranoso +139 y sartorio +144 a 90° medial, gemelo medial +166 a 120°, bíceps corto +39 a 90° lateral, gemelo lateral +16 y sartorio +11 a 60°; el grácil asomaba por debajo del sartorio que lo tapa (las formas no se ajustan a los músculos de encima, solo a las fascias y a la piel). Hasta 60° casi nada; desde 90°, donde ya aplasta el pliegue del visor, sí. **Queda así:** formas solo hasta 70° (la de 80° vacía: de 70 a 80° vuelve a la piel lineal) y solo en los tres que no dejan asomar nada nuevo hasta ahí: **semimembranoso** (20/−50), **semitendinoso** (20/−50) y **cabeza corta del bíceps** (100/−50). Píxeles rojos por la fascia: iguales o menos que sin formas en las 12 capturas (a 60° medial, 61 → 44). Triángulos vueltos, piel lineal → formas: semimembranoso 23° 12→0, 30° 20→3, 36° 25→7, 50° 41→4, 60° 56→12, 70° 64→46; semitendinoso 50° 31→5, 60° 48→12, 70° 61→38 (36°: 4→6); bíceps corto 60° 14→6, 70° 20→10. Lo que las formas añaden al movimiento de cada vértice: como mucho 2,1 mm por grado (entre 70 y 80°). Peso: 0,92 MB. Límite: desde 80° el semimembranoso vuelve a la piel lineal (y a su codo, que a esos ángulos tapa la piel automática); para ir más allá habría que ajustar cada músculo también a los de encima.
  - **Con el músculo aislado, todo el recorrido (2026-12-04, recomendación aceptada por el usuario tras ver el codo del semimembranoso aislado a 80–140° en el móvil).** Con nada encima no hay por dónde asomar, así que cada uno de los tres músculos lleva un segundo juego de formas, `aislado_10…140` (cada 10°, sin el ajuste a las fascias y la piel y sin elegir tramo: el doblez del piloto), y el visor lo usa solo mientras ese músculo está aislado (`juegosFormas()` en `lib/modelo3d.js`, `ponerFormas()` también al pintar, así que cambia al aislar o al mostrar todo, nunca a mitad del movimiento). Triángulos vueltos aislado, piel lineal → formas: semimembranoso 90° 80→4, 100° 87→21, 110° 90→44, 120° 94→89, 140° 98→151; semitendinoso 80° 74→4, 90° 84→28, 140° 125→215; bíceps corto 120° 49→0, 140° 104→46. Capturas aisladas (vistas medial y posterior; 23, 36, 60, 90, 110, 120 y 140°, antes y después): sin el codo a ningún ángulo en el semimembranoso y el semitendinoso; a 120–140° los triángulos vueltos de más quedan en la cara interna de la curva, que mira al hueso, y no se ven. Peso: 1,12 MB (más de lo estimado, 60 KB, porque son tres músculos y todo el recorrido).
  - **Con el músculo aislado, el resto de los que cruzan la rodilla (2026-12-04, petición del usuario).** El grácil, el sartorio, los dos gemelos y la cabeza larga del bíceps llevan solo el juego aislado (`soloAislado: true` en `envolventes`, `data/modelo3d.js`): con todo a la vista siguen con la piel lineal, porque sus formas habría que ajustarlas también a los músculos de encima, no solo a las fascias (trabajo aparte). Cada 20° (`aislado_20…140`, `ANGULOS_AISLADO_SOLO`), para el peso: cada 10° el modelo pasaba a 1,70 MB; cada 20°, 1,41 MB (presupuesto subido de 1,3 a 1,5 MB). Y, a diferencia de los tres primeros, desde el primer ángulo en que la forma deja más triángulos vueltos que la piel lineal sus formas se quedan vacías (vuelve a la piel lineal interpolando en esos 20°). Tramos elegidos midiendo: grácil y sartorio 60/−90, gemelos 30/−160 (los tramos cortos, 40/−40 o 30/−60, dejaban más triángulos vueltos desde 80°), bíceps largo 100/−50. Triángulos vueltos aislado, piel lineal → formas: grácil 0 a todos los ángulos (lineal 3–29); sartorio ≤ 4 (lineal hasta 20); gemelo medial 60° 166→4, 100° 430→49, 120° 616→372, 140° 764→755; gemelo lateral 80° 51→3, 100° 103→47, desde 110° piel lineal (la forma empeoraba: 139→280); bíceps largo 120° 33→15, 140° 78→74. Capturas aisladas (medial y posterior, 23–140°): el grácil y el sartorio hacen una U en vez del codo; el gemelo medial pierde el pellizco de 60–110°; el gemelo lateral mejora hasta 110°, igual que antes a 120–140°; la cabeza larga del bíceps apenas cambia (se deja: no empeora y pesa poco).

### Cuádriceps cortado en la rótula y músculos fuera del hueso (2026-12-04, aprobado por el usuario)

Paso 7a del exportador, `tools/modelo-3d/ajustes.mjs`, sobre el .glb sin comprimir (después de los pesos en 8 bits y antes de las formas intermedias). Se hace en node, no en Blender, porque son dos arreglos de la geometría ya exportada; los pesos de cada vértice no cambian.

- **Cuádriceps.** El usuario vio en el móvil el vasto medial aislado bajando por la tibia y un pliegue oscuro en el vasto lateral a 135°, y después el recto femoral envolviendo la rótula como un casquete y el vasto intermedio atravesándola. Medido: en Z-Anatomy las cuatro cabezas rodean y atraviesan la rótula, y el vasto medial, el lateral y el intermedio siguen por el sitio del ligamento rotuliano hasta la tuberosidad (unos 7 cm por debajo del eje). Anatómicamente se insertan en la base de la rótula (tendón del cuádriceps), y lo de debajo ya son la rótula, el ligamento rotuliano y los retináculos. Cortadas con un plano horizontal (`CORTES`, en mm desde el punto más alto de la rótula): el recto femoral a −12 mm, el intermedio a −2 y los vastos medial y lateral a −38, justo por encima del polo inferior (a −8 terminaban en el aire junto a la rótula, sin nada que los uniera a ella; usuario, 2026-12-04: su expansión baja por los bordes de la rótula hasta el retináculo, y ahora la siguen, sacada de la rótula a su superficie; lo que bajaba hasta la tibia sigue fuera). La base de la rótula baja por delante (su borde anterior está unos 12 mm por debajo del punto más alto), así que con las cuatro a −2 quedaba un hueco entre el tendón y la cara anterior de la rótula (usuario, 2026-12-04: «no hay continuidad del tendón cuadricipital hacia el polo superior»); ahora lo que queda dentro de la rótula sale a su superficie (punto siguiente) y el tendón se apoya sobre la base. El intermedio, que se inserta en la parte profunda de la base, se queda a −2. Lo cortado se tapa: con una tapa plana en abanico (siguen siendo volúmenes cerrados): fuera los triángulos de debajo y el borde al plano. Capturas aisladas a 0, 90 y 135° (anterior y lateral): sin la tira por la tibia ni el pliegue, terminando en la rótula. Se pierde el casquete del recto femoral sobre la rótula (las fibras prerrotulianas son una lámina fina, no un músculo).
- **Músculos fuera del hueso.** Las manchas claras del gemelo lateral aislado (usuario) eran el hueso de fondo, translúcido, pintado por delante del músculo donde Z-Anatomy dibuja su origen metido en el cóndilo. Cada vértice de músculo dentro de un hueso (mayoría de tres rayos) o a menos de `FUERA_MM` (0,5 mm) por fuera se lleva a 0,5 mm por fuera por la normal del triángulo de hueso más cercano; los que siguen dentro salen por el camino más corto de seis rayos. Sin tocar el plano del recorte (paso 3), que corta músculo y hueso a la vez. Movidos: aductor mayor ~600 vértices (hasta 5,4 mm), semimembranoso 310, plantar 259 (hasta 10,9 mm), gemelo medial 254, y menos en los demás; sartorio y grácil, ninguno. En reposo: en flexión, la piel lineal puede volver a meter algo, y el hueso de fondo sigue viéndose por delante del músculo cuando de verdad está delante (a 101° desde detrás, la tibia queda entre la cámara y el gemelo); eso es correcto, no un fallo.
- **La fascia lata con huecos** (pregunta del usuario): en Z-Anatomy no es un tubo entero. Su borde libre va por fuera (x −45 a −80 mm), donde sigue la cintilla iliotibial, pieza aparte, y por detrás (x 10 a 35 mm), donde sigue la fascia poplítea, también aparte; abajo termina a la altura de la rótula y sigue la fascia crural. Anatómicamente son la misma lámina continua: el hueco que se ve al elegirla sola lo llenan esas piezas. No se cambia.
- Con todo a la vista nada nuevo asoma a través de la fascia (capturas medial, lateral y posterior a 36–120°). Formas intermedias recalculadas sobre la geometría nueva (triángulos vueltos casi iguales). Modelo: 1,40 MB. Test: el cuádriceps termina en la base de la rótula y ningún vértice de músculo queda dentro de un hueso (`tests/unit/entrena-3d.mjs`).
- Probado y descartado por el camino: sin ajuste (pesos de debajo solo suavizados), que dejaba la rendija medial mucho más abierta y el cóndilo tibial asomando; el ajuste sin coste con los vecinos (picos en la silueta anterior); un pliegue del visor más estrecho para la piel (apenas cambiaba) y más resolución (4 veces más vértices: lo mismo).

### Tendón del cuádriceps y ligamento rotuliano hasta la rótula (2026-12-04, pendiente de revisión del usuario)

Preguntas del usuario en el móvil: «¿Está muy cortado el tendón rotuliano? ¿Y no hay tendón cuadricipital?». Las dos cosas venían de Z-Anatomy y se arreglan en el mismo paso 7a (`tools/modelo-3d/ajustes.mjs`); propuesta aceptada por el usuario.

- **Tendón del cuádriceps, pieza nueva** (`tendon_cuadricipital`, «Tendón del cuádriceps», tipo tendón, capa 3, sistema músculo, `anatomia: 'cuadriceps'`, el mismo artículo de Kenhub que las cuatro cabezas, que trata el tendón). Z-Anatomy lo dibuja como el final de las cuatro mallas, sin separarlo. Cada cabeza, ya cortada en la rótula (`CORTES`), se corta otra vez más arriba (`TENDON`, mm sobre el punto más alto de la rótula): lo de encima sigue siendo el músculo y lo de debajo pasa al tendón, los dos tapados (volúmenes cerrados); los cuatro trozos forman una sola pieza con la piel (pesos) de cada vértice. Alturas, aproximadas sobre el modelo (sin una fuente medida): recto femoral 45 mm (su sección se estrecha a 21 × 10 mm entre 15 y 40 mm; primero 35, subido a 45 al compararlo con un dibujo anatómico que el usuario aportó como referencia visual), intermedio 30, vasto lateral 20 y vasto medial 5 (llegan con carne casi a la rótula, el medial más; lo de los vastos que baja por los bordes de la rótula hasta −38 mm es su expansión, tendón también). Se puede tocar, aislar y quitar con su capa, como un músculo.
- **Lámina prerrotuliana** (usuario, 2026-12-04, con el mismo dibujo): el tendón sigue por delante de la rótula hasta el rotuliano. Z-Anatomy no la tiene: su recto femoral no pasa por delante sino por dentro de la rótula (z de −9 a +2 mm, con la cara anterior en +11), así que no sirve como lámina. Se construye de la cara anterior de la rótula (sus triángulos con normal z > 0,45, `LAMINA`): copiados a 0,6 y 2 mm por fuera y cerrados por el borde, en la misma pieza del tendón, colgada entera del hueso de la rótula (se mueve con ella). Sigue la malla simplificada de la rótula, así que su borde es algo dentado.
- **Ligamento rotuliano.** El paso 4 de `exportar.py` lo separa del recto femoral con un corte plano a la altura del vértice de la rótula, y ese corte es más ancho (29 mm) que el vértice (unos 7 mm): arriba parecía cortado, con las esquinas al aire. Su tramo de arriba (`LIGAMENTO_MM`, 10 mm) se estira hacia arriba hasta la cara de abajo de la rótula (del todo en el borde y nada al final del tramo; donde no hay rótula justo encima, el hueco del punto más cercano hacia el centro), y lo que entra en el hueso lo saca el paso de los músculos (que ahora incluye los tendones). Su borde sube unos 9 mm, abrazando el polo inferior. Los pesos no cambian (arriba ya son casi todos de la rótula).
- Test: cada cabeza acaba donde empieza su tendón, el tendón va del vértice de la rótula a 45 mm y cubre su cara anterior, el ligamento sube más de 5 mm por encima del vértice y ningún vértice de músculo ni de tendón queda dentro de un hueso. Modelo: 1,41 MB.

- **Unión músculo–tendón ondulada** (usuario, 2026-12-04: «que no sea una línea cortante recta»): el corte entre cada cabeza y su tendón no es un plano sino una onda suave, `ZIGZAG` (±8 mm alrededor de `TENDON`, tres lenguas por vuelta, en el ángulo alrededor del centro de la sección). Se probó antes un zigzag de cinco picos de ±7 mm: con esta malla salía dentado, como un borde roto. Músculo y tendón se cortan por la misma superficie, así que encajan sin hueco. **Corte exacto y sin tapa en la unión (2026-12-04, usuario: «superposición de planos» en el tendón, con dientes blancos y rojos entremezclados sobre el músculo):** `cortar()` guardaba entero, en los dos lados, cada triángulo que cruzaba el corte y llevaba al corte sus vértices de fuera, así que músculo y tendón pintaban los mismos triángulos en el mismo sitio; y la tapa en abanico, en las expansiones finas que rodean la rótula, caía fuera de la lámina y dejaba solapas al aire (con la onda, más). Ahora cada triángulo que cruza se parte justo en el corte (Sutherland–Hodgman sobre el triángulo; el punto de cada arista, por bisección sobre la onda, el mismo para los dos lados), y la unión músculo–tendón no lleva tapa (`cortar(…, tapar = false)`): las cuatro cabezas y el tendón comparten el borde y cierran juntos (la prueba de volúmenes cerrados los cuenta como un grupo, `cuadriceps`, con 0,01 mm de tolerancia por la compresión de las posiciones, que mueve cada copia unas milésimas de mm). Con dos tapas, una de cada lado, en la cresta de la onda (donde el corte va casi paralelo a la superficie) asomaban rayas. Los cortes planos de `CORTES` sí llevan tapa, triangulada por orejas con los vértices del borde (`THREE.ShapeUtils`; abanico desde el centro solo si el lazo no se puede triangular así: hoy en el recto femoral y el vasto lateral). Aislado el tendón o una cabeza, la unión se ve abierta con el color de corte de la cara de dentro.

#### Pendiente para la próxima sesión (2026-12-04, tarde)

Estado: rama `entrena-3d-meshopt`, todo subido. Comprobar en cada envío que la generación de la vista previa de Cloudflare no falla (el 2026-12-04 una se quedó sin tiempo instalando wrangler y el móvil siguió con el modelo anterior; se relanza desde Cloudflare o con un envío nuevo).

1. **Revisión del usuario en el móvil** (sin respuesta aún): unión músculo–tendón del cuádriceps cortada exacta y sin tapa (sin dientes), bursas prerrotulianas que ya no asoman a 127–138°, huesos de fondo al aislar cualquier pieza y, nuevo, el gemelo sin el menisco dentro (opción B, abajo) y sin el fémur dentro del plantar y del origen del gemelo lateral (paso 4c).
2. **Tejido subcutáneo** («Espacio entre la piel y las capas de debajo», abajo): hecho 2026-12-05, pendiente de revisión del usuario.
3. Lo demás de la Fase R sigue como en `MIGRATION_PLAN.md` (0.6 medida en móvil real, 0.7 revisión del usuario, variantes 3D de 0.8).

Reexportar (lo que se hizo el 2026-12-04 por la tarde): `Z-Anatomy.zip` se baja con git (el repositorio Z-Anatomy/Models-of-human-anatomy, rama `master`, `git clone --depth 1 --filter=blob:none --no-checkout` y `git checkout HEAD -- Z-Anatomy.zip`; la API de GitHub y la descarga directa están cerradas desde el entorno), bpy 5.2.5 en un venv, unos 2,5 min. Con el código sin cambios reproduce el `.glb` byte a byte. Para probar ajustes sin Blender: el exportador deja `rodilla-sin-comprimir.glb` en una carpeta `/tmp/tmp*`, y `node tools/modelo-3d/ajustes.mjs` + `envolventes.mjs` sobre él tardan unos 11 s. Para mirar sin el móvil sirvió una página de prueba que posa el `.glb` en la CPU con las matrices, las formas y el pliegue del visor y pinta cada pieza de un color (capturas con Playwright y `--use-angle=swiftshader`).

#### Gemelo y menisco (usuario, 2026-12-04; hecho: opción B, pendiente de revisión del usuario)

A partir de ~60° el menisco medial se veía clavado en el gemelo medial (vista posteromedial, sin piel). El menisco va rígido con la tibia; el gemelo, junto a la interlínea, mezcla fémur y tibia y gira menos que ella, así que el cuerno posterior lo atravesaba (con las poses del visor: 21 vértices del gemelo dentro del menisco en reposo, como viene de Z-Anatomy, y hasta 89 a 60°; el lateral, hasta 15). No era del pliegue: sin él asomaba igual.

**Arreglo** (paso 4 de `tools/modelo-3d/ajustes.mjs`, constantes `GEMELOS`, `GEMELOS_ANGULOS`, `GEMELOS_SIGMA`, `GEMELOS_MARGEN`): cada vértice del gemelo que el menisco atravesaría a 10–140° toma la menor fracción de tibia que lo deja fuera (con 1 mm de holgura); el aumento se lleva, como un campo con caída gaussiana, a todo lo que tiene piel alrededor, menos los ligamentos y la geniculada media. Test: «el menisco no atraviesa los gemelos» (0 vértices a 10–140°; lo que se solapa en reposo no cuenta).

Lo que se probó y por qué quedó así (el usuario eligió la opción 2 del primer planteamiento y luego, viendo las capturas, la B):
- Campo con sigma 10 mm sin los isquiotibiales (el parche de la sesión anterior): el semimembranoso hacía el codo a 60° (44 triángulos vueltos; el límite del test era 20).
- **Opción A**, sigma 20 mm sin los tendones con formas: el semimembranoso, bien (4 a 60°), pero la fascia se iba con el campo y el semimembranoso, el semitendinoso y el grácil asomaban por ella en la cara medial del muslo, de 60 a 120°.
- **Opción B (la aplicada)**, sigma 20 mm a todo, también a los isquiotibiales: casi nada asoma por la fascia (menos que antes del arreglo) y el menisco ya no se ve dentro del gemelo. El campo reparte el doblez del semimembranoso en la piel lineal (triángulos vueltos a 23 / 36 / 60°: 8 / 19 / 33, frente a 12 / 25 / 56 de Z-Anatomy), y sus formas de «flexion» ya no la mejoran y quedan vacías (antes: 1 / 5 / 12). El test del codo se relajó a ≤ 10 / 22 / 35 (que no vuelva el codo). El semitendinoso queda mejor que antes con piel lineal (60°: 7) y el bíceps corto usa formas hasta 40°.
- Con sigma 6–15 mm el codo volvía o se perdían formas; con 25–30 mm el gemelo medial aislado se quedaba sin formas.
- En `envolventes.mjs`, los músculos que solo tienen juego aislado admiten ahora 2 triángulos de margen antes de vaciar sus formas: el gemelo medial tenía 0 vueltos a 20° con piel lineal y 2 con forma, y perdía todas (ahora las usa hasta 100°).

**El fémur atravesaba el plantar y el origen del gemelo lateral** (usuario, 2026-12-04, con capturas, tras la opción B): los dos nacen en el fémur y, con más peso de tibia, se iban con la pierna; con las poses del visor, el plantar pasaba de 0 vértices dentro del fémur a 20° (sin el campo) a 73, y el gemelo lateral de 0 a 18 (404 y 529 a 140°). Arreglo (paso 4c, `GEMELOS_SIGMA_FRENO` 13 mm, `TUBO_SIGMA` 5 mm): cada vértice tocado por el campo busca la mayor subida que no lo deja dentro del fémur a ningún ángulo al que antes estaba fuera (sin holgura: el paso 3 deja lo que tocaba el hueso a 0,5 mm y con holgura todo contaba como ya dentro); lo que hay que frenar se reparte también como campo (frenar vértice a vértice dejaba saltos de peso en el grosor del safeno y la geniculada inferior lateral y devolvía el codo al semimembranoso), sin bajar nunca a un vértice del gemelo por debajo de lo que necesita para librar el menisco ni devolverlo a él, y en vasos y nervios la subida se promedia en su grosor. Resultado: plantar y gemelos como sin el campo hasta 100° (como mucho 4 vértices; al final del recorrido quedan los de antes: plantar 36 a 140°, gemelo lateral 28), el menisco sigue fuera de los gemelos y el semimembranoso sigue sin codo. Test: «el campo de los gemelos no mete el fémur en el plantar ni en los gemelos» (≤ 5 vértices a 20–100°). Pendiente de revisión del usuario en el móvil.

**Y al final de la flexión, ya sin el campo** (usuario, 2026-12-04, con captura del plantar entrando en el cóndilo, más claro con el hueso opaco). Pasaba desde el modelo original: a 120–140° el plantar (36 vértices a 140°), el gemelo lateral (17–28) y el semimembranoso (7) se movían algo con la tibia y se colaban en el cóndilo. El freno del paso 4c ahora también quita peso de tibia que el vértice ya traía: de la fracción que tendría (la suya más el campo) hacia el fémur puro, la mayor con la que no entra en el fémur a ningún ángulo, repartida como campo; como el cruce no crece de forma ordenada con el peso, repartir la bajada metía en el cóndilo a vecinos que no entraban (el plantar llegó a 95), así que al final cada vértice de un músculo que siga entrando busca la fracción más cercana con la que no entra (ni en el menisco, en los gemelos). A 140°: plantar 3, semimembranoso 0, gemelo lateral 20 y medial 13 (vértices sin solución en todo el rango); el menisco sigue fuera de los gemelos y el semimembranoso sin codo. Modelo 1,40 MB. Pendiente de revisión del usuario en el móvil.

Modelo: 1,33 MB (antes 1,41). A 103° el menisco todavía puede verse por el hueco entre los músculos del pliegue (no atravesándolos): lo taparía el tejido subcutáneo, si se dibuja (abajo).

#### Espacio entre la piel y las capas de debajo (usuario, 2026-12-04; decidido y hecho 2026-12-05, pendiente de revisión del usuario)

**Decisiones del usuario (2026-12-05):** se dibuja la grasa subcutánea (tejido subcutáneo: grasa y fascia superficial) como pieza de PhysiQ, en **una capa propia** entre la piel y la de la fascia (el modelo pasa a 9 capas; revisar `capaEntrada`, las capas de cada pieza en `data/modelo3d.js`, los textos del menú Capas y los tests que cuentan capas). Grosores de **Kızılgöz 2023** (prerrotuliana 4,6 mm; medial 21,4 mm), la cara lateral escalada con la proporción de Rust 2026 respecto a Kızılgöz (proponer la cifra antes de exportar), y en el **hueco poplíteo un grosor intermedio** entre los de Kızılgöz, marcado en el documento y en la ficha de la pieza como «sin cifra propia». Necesita el exportador completo (Blender como `bpy` y `Startup.blend` de Z-Anatomy, ver la cabecera de `tools/modelo-3d/exportar.py`): se construye como la piel (pasos 5e y 6d), con los pesos de lo que tiene debajo, y la piel pasa a quedar por fuera de ella. Tras exportar, el paso 7b2 (`envolventes.mjs`) ya saca las formas del hueso. Revisión del usuario en el móvil.

Con la piel puesta y cortada por arriba se ve un hueco de aire entre la piel y los músculos (sobre todo en la cara medial del muslo). En el cuerpo lo ocupa el tejido subcutáneo (grasa y fascia superficial). Si se dibuja, sería como la piel (exportador 5e/6d): una pieza de PhysiQ entre la piel y la fascia, con los pesos de lo que tiene debajo.

Fuentes abiertas leídas (texto completo en Europe PMC, 2026-12-04):
- **Kızılgöz 2023** (*J Int Med Res* 51(6):3000605231183581, PMC10328038, CC BY-NC 4.0): RM de 440 rodillas de 18 a 64 años, sin IMC. Grupo sin condromalacia (tabla 1): prepatelar (sagital, línea media, mitad de la rótula) 4,6 ± 1,7 mm (hombres 4,1 ± 1,1; mujeres 5,7 ± 2,3); medial (axial, grosor máximo junto a la cara posterior del cóndilo femoral medial) 21,4 ± 6,9 mm (hombres 18,9 ± 5,3; mujeres 27,0 ± 6,9). La fuente principal propuesta.
- **Rust 2026** (*Eur J Orthop Surg Traumatol*, PMC12996420, CC BY 4.0): radiografías de 302 pacientes con fractura de fémur distal, unos 73 años, IMC 31. Sin infección (tabla 2): epicóndilo lateral 29,9 (14,4), tendón rotuliano 7,7 (5,7), epicóndilo medial 37,1 (18,0) mm. La única cifra lateral; población de mayor grosor.
- **Ruggiero 2024** (*Int J Mol Sci* 25(3):1599, PMC10855605, CC BY 4.0): ecografía en 102 mujeres con lipedema, sin controles. Solo como cota alta: muslo distal medial 35,3, lateral 25,0; pierna proximal medial 22,7, lateral 14,3 mm.
- Descartadas: Mogedano-Cruz 2025 (unidades incoherentes), Müller 2018 (medias por segmento, no por zonas).
- **Hueco poplíteo: sin fuente abierta.** Habría que pedir un PDF o dejarlo sin cifra propia.

**Hecho (2026-12-05, propuesta aceptada por el usuario; pendiente de su revisión en el móvil).**
- **Pieza** `grasa_subcutanea`, «Tejido subcutáneo (esquemático, dibujado por PhysiQ)», tipo `grasa` (el color de la grasa de Hoffa), sistema `piel` (fijo: no se apaga en Tejidos), capa 2, con una `nota` en la ficha: «Grosores: delante 4,6 mm y medial 21,4 mm (Kızılgöz 2023); lateral 17,2 mm, escalado con Rust 2026; detrás, en el hueco poplíteo, 13 mm sin cifra propia.»
- **Construcción** (exportador, paso 5e, que ahora dibuja las dos piezas): la rejilla de la piel (anillos cada 4,5 mm, 56 columnas). Cara interna a `GRASA_DENTRO_MM` (1 mm) por fuera de lo de debajo, sin contar lo que va dentro de la grasa (`SUBCUTANEAS`: las dos safenas, la rama infrarrotuliana y las tres bursas subcutáneas), suavizada sin bajar de su suelo. Cara externa: la interna más el grosor de su dirección (`GRASA_GROSOR_MM`: 0° medial 21,4, 90° detrás 13,0, 180° lateral 17,2 = 21,4 × 29,9 / 37,1, 270° delante 4,6; entre ellas, transición coseno), suavizada sin bajar de ese grosor ni de 3 mm por fuera de todo (así las venas quedan dentro). Igual en toda la altura del recorte (ninguna fuente da cifras por altura). Volumen cerrado: las dos caras y una tapa en anillo arriba y abajo, de modo que al cortar se ve grasa y no el hueco. El exportador comprueba la orientación (la rótula, delante) y que en reposo nada quede por fuera de la grasa.
- **Grosor resultante** (el suavizado rellena las concavidades, nunca adelgaza): media por dirección a lo largo del recorte, medial 21,4, detrás 15,7 (el hueco poplíteo se rellena), lateral 17,5, delante 11,2 (por encima y por debajo de la rótula se rellena el escalón; sobre la rótula, 4,6).
- **La piel**, `PIEL_SOBRE_GRASA_MM` (1 mm) por fuera de la grasa, en la misma rejilla.
- **Pesos** (paso 6d): los de la piel, calculados igual que antes pero con la grasa fuera de «lo de debajo», y con el ajuste mirando a 35 mm (`PIEL_AJUSTE_MM`, antes 20) y con 2 mm de holgura objetivo (antes 1), porque la piel está ahora más lejos de lo que cubre. Cada vértice de la grasa, de dentro y de fuera, lleva el peso de su nudo, así cada corte gira entero. El campo de los gemelos (ajustes.mjs, paso 4) va por posición y separaba la grasa de la piel hasta 0,17 de fracción de tibia: la grasa asomaba por la piel en la cara lateral a 90–140°. Nuevo paso 4d: la grasa toma, nudo a nudo, la fracción de tibia de la piel (mismo anillo y la recta piel → grasa más cercana, hasta 40 mm hacia dentro). Test: «la grasa subcutánea gira con la piel».
- **Capas: 9.** 1 Piel · 2 Tejido subcutáneo · 3–9 las de antes (de la fascia a los huesos). `capaEntrada` pasa a 3, así que se entra como siempre. Capas llega a la 2 (grasa sin piel) y a la 1. El botón «Piel» del movimiento lleva a la capa 1 (piel y grasa) y al quitarla vuelve a la capa en que se estaba. El encuadre de entrada no cuenta ni la piel ni la grasa.
- Capturas (390 px): la grasa sola, desde delante, medial y detrás; cortada por arriba, un anillo amarillo alrededor de la fascia; con piel a 90° y 140°, nada asoma por los lados. Queda, como antes con la piel sola, una línea fina en el pliegue poplíteo a 90–140° (el pliegue del visor aplasta piel y grasa contra el mismo plano).
- Modelo: 1,45 MB (antes 1,39).
- **Corrección: grasa pegada a la fascia** (usuario, 2026-12-05, con captura del corte de arriba: «¿es normal esa holgura entre grasa y músculo?»). No lo era: la cara interna se construía con el suelo dilatado de la piel (cada nudo tomaba el más saliente de sus vecinos antes de suavizar) y hacía de puente sobre las zonas donde la fascia se mete hacia dentro, con 8–13 mm de aire entre las dos en el muslo y la pierna (mediana del hueco 8,7 mm medido por columnas de la rejilla). Ahora la cara interna es 1 mm por fuera de lo de debajo, sin dilatar, con 4 vueltas de suavizado (`GRASA_SUAVIZAR_DENTRO`) que solo pueden subirla; la mediana baja a unos 3 mm (en parte es la medida: con vértices de una fascia de triángulos grandes, en una franja de 3 mm a menudo no cae ninguno) y en las capturas de los dos cortes ya no se ve aire. La piel no se mueve, así que la grasa rellena lo que antes era aire: grosor mediano por dirección medial 21,4, delante 12,4, lateral 19,1 y detrás 17,8 mm (antes 21,2 / 11,9 / 17,3 / 15,5); las cifras de `GRASA_GROSOR_MM` siguen siendo el mínimo. Lo que queda entre la fascia y los músculos (1–4 mm) es el paso 5c, intencionado; el hueco del vértice poplíteo, con los vasos y el nervio, es grasa profunda que Z-Anatomy no trae (pieza propia, pendiente de fuentes y de decisión del usuario).

#### Menos botones sobre el modelo en el móvil (usuario, 2026-12-05; pendiente de su revisión)

«Dale una vuelta a la interfaz en móvil para optimizar el campo visual 3D y no ocuparlo con botones.» Sin panel lateral (por debajo de 1024 px o en vertical; en pantalla ancha nada cambia):
- **Encuadrar y Restablecer** salen de la barra y van al final del menú Vista («Encuadrar», «Restablecer todo»): la columna de la derecha pasa de 7 a 5 botones (unos 100 px menos de modelo tapado). Con el panel lateral siguen en la barra. La tecla 0 sigue encuadrando.
- **La barra**, translúcida y sin sombra (los botones siguen de 44 px).
- **Mientras se gira o se mueve el modelo** (solo cuando la cámara cambia de verdad, no con un toque), la barra y el pie se desvanecen (`.v3-girando`, de los eventos de OrbitControls) y vuelven al soltar. Sin animación con «reducir movimiento».
- **El pie del movimiento**, en dos filas (nombre y valor con Leyenda y ✕; Piel, Hueso y el deslizador): sin las etiquetas «esquema» y «arrastra la tibia», que ya dice su menú. Botones de 40 px y fondo algo translúcido. De unos 135 px a unos 90 a 390 px.
- **El visor, de borde a borde** hasta 552 px de ancho (sin margen ni esquinas redondeadas a los lados): 32 px más de ancho a 390 px.
- Smoke `entrena-3d-teclas` (a 390 px: la barra sin los dos botones, los dos en Vista, el visor de 390 px y el desvanecido al girar con el dedo); los demás smoke usan `accionVista3d()`.

#### Teclas en el ordenador y hueso opaco en el movimiento (usuario, 2026-12-04; pendiente de revisión del usuario)

- **Mover el modelo en el ordenador.** Ya se podía con el botón derecho, y con Mayús (o Ctrl, Cmd) + arrastrar con el izquierdo, que es lo que sirve con un trackpad; la ayuda no lo decía. Ahora la línea de gestos dice «Mayús o botón derecho + arrastra: mover».
- **Teclas** (`teclaCamara`, `entrena-3d.js`; solo sin pantalla táctil): flechas, girar; W A S D, mover; + y −, acercar y alejar; 0, volver al encuadre de entrada (como «Encuadrar»). Solo con el visor en pantalla y sin menú abierto, nunca escribiendo en la búsqueda de Estructuras ni con el foco en el deslizador del movimiento (ahí las flechas cambian el ángulo), y sin Ctrl, Cmd ni Alt. Están listadas al pie del menú Vista. Smoke `entrena-3d-teclas`.
- **Hueso en el movimiento.** Era siempre translúcido (0,4), para ver los cruzados por la escotadura; con músculos alrededor se veía por los huecos entre ellos como una mancha que confundía (captura del usuario a 93°). Ahora es translúcido con solo huesos y ligamentos, opaco en cuanto hay partes blandas a la vista (piel, fascia, músculo, tendón, nervio o vaso; nada aislado), y el botón «Hueso», junto a «Piel», lo cambia a mano hasta salir del movimiento. Fuera del movimiento no cambia nada.
- **El peroneo y el gemelo lateral** (captura del usuario, 2026-12-04): medido con las poses del visor, el peroneo largo no entra en el gemelo lateral a ningún ángulo; lo que sí entra más desde la opción B es el nervio peroneo común (a 120°, 194 vértices frente a 25 antes), el bíceps corto y el plantar. Pendiente de que el usuario diga qué pieza ve (su nombre en la ficha) antes de tocar el campo de pesos; quitar solo el gemelo lateral del campo no basta (el nervio, 77 a 120°).

**Hueso de fondo con algo aislado** (usuario, 2026-12-04, con captura: «por qué el hueso no es seleccionable y por qué con una estructura aislada el botón Hueso no lo vuelve opaco»). Al aislar una pieza (o con «Solo esta» capa) los huesos quedan de fondo: opacidad 0,14 y sin responder al toque, para que tocar a través de ellos elija la pieza aislada; el botón «Hueso» solo cambiaba los huesos normales del movimiento, así que ahí no hacía nada. Ahora, en el movimiento, con huesos de fondo el botón decide sobre ellos (`huesoPulsado()`, `huesoFondoOpaco()`): por defecto siguen transparentes e intocables, como antes; pulsado, se ven opacos y se pueden tocar sin salir del aislamiento (`huesoDeFondoTocable()`): su ficha trae «Aislar» y «Mostrar todo», y ✕ (o tocarlo otra vez) vuelve a la pieza aislada; al volver a transparente con un hueso elegido, la ficha vuelve también a la pieza aislada. Además, en el movimiento, un hueso opaco delante tapa el toque a lo de detrás (`toqueMovimiento()`; antes el toque lo atravesaba aunque fuera opaco). Fuera del movimiento no hay botón «Hueso» y nada cambia. Smoke: `entrena-3d-movimiento`, `huesoFondo`. Pendiente de revisión del usuario en el móvil.

**El movimiento respeta lo que se ve; la piel solo con su botón** (usuario, 2026-12-04: «al seleccionar la flexión el modelo parte solo de hueso y ligamento… ¿no debería respetar capas, filtros y selectores?»). Antes, `entrarMovimiento()` guardaba la vista, entraba con solo huesos y los cuatro ligamentos en tubo (bloque 0.4b, paso 2) y la devolvía al salir. Ahora entra con lo que se estaba viendo (capas, tejidos, ocultas, pieza aislada o elegida) y sale dejándolo como esté; solo «¿Qué test es?» entra con el esqueleto (`{ soloEsqueleto: true }`) y lo devuelve al salir. La piel ya no se enciende sola con partes blandas a la vista (`PIEL_AUTOMATICA = false`): solo con su botón, que con una pieza aislada queda desactivado como Capas y Tejidos (antes la desaislaba dejando la pieza elegida, y todo lo demás salía apagado y translúcido). Con partes blandas a la vista el hueso sale opaco (`huesoOpaco()`). Smoke `entrena-3d-movimiento` (`respeta`, `pielAuto`, `huesoFondo`). Pendiente de revisión del usuario en el móvil.

**Leyenda plegada al entrar** (usuario, 2026-12-04): la fila de chips del movimiento entra plegada; «Leyenda» la abre y se queda como la dejes mientras sigas en el movimiento (también al cambiar de test). Smoke `entrena-3d-movimiento` (`chips`).

#### Límites de la cámara y ocultar piezas a mano (usuario, 2026-12-04; pendiente de revisión del usuario)

- **Límites.** La traslación no tenía tope: el modelo podía salir de la vista sin parar. Ahora el centro del giro no sale de la caja del modelo (más un 10 % de su radio), así que siempre queda algo del modelo en el centro de la pantalla, y se puede seguir llevando cualquier parte al centro. El zoom tiene un mínimo (12 % del radio, para no meter la cámara en las piezas) y un máximo (2,5 veces la distancia de entrada). Vale para ratón, dedos y teclas.
- **Ocultar piezas.** Para ver lo que hay debajo y si un tejido se mete en otro (el menisco y el gemelo, el nervio peroneo y el gemelo lateral): «Ocultar» en la ficha de cualquier pieza (bajo «Aislar»; en el movimiento, al lado, para que la ficha siga en una línea), un ojo en cada fila de Estructuras (la oculta sale tachada, y tocar su nombre la vuelve a mostrar y la elige), y encima de la ficha la línea «N ocultas · Mostrar última · Todas». Se suma a Capas y Tejidos; una pieza aislada se ve aunque esté oculta; un hueso oculto no queda de fondo; en el movimiento siguen ocultas, también los tubos de los ligamentos; «Piel» la vuelve a mostrar si estaba oculta. No en los juegos con puntos (ni ficha ni Estructuras); Restablecer y salir del visor las muestran. Lógica en `lib/modelo3d.js` (`ocultas`, `ocultarPieza()`, `mostrarPieza()`, `mostrarUltima()`, `piezaOcultaVisible()`); unit «ocultar piezas a mano», smoke `entrena-3d-teclas`.

- **Teclas y menú de las ocultas** (usuario, 2026-12-04; pendiente de revisión del usuario). En el ordenador, **H** oculta la pieza elegida y **Mayús + H** muestra la última oculta, como «Ocultar» y «Mostrar última»; con las mismas condiciones que las teclas de la cámara (visor en pantalla, sin menú abierto, sin foco en un campo de texto o un deslizador), y además no en los juegos, ni con una pieza aislada ni en una vista de «Relacionado», donde esos botones no están. Listadas al pie del menú Vista. «Mostrar todas» no tiene tecla: Alt + H abre el menú Ayuda del navegador en Windows y Linux, y en Mac escribe «˙»; está en el menú. El contador de la línea de ocultas es ahora un botón, «N ocultas ▾», que abre un menú con las piezas ocultas, la última primero: el ojo de cada fila la vuelve a mostrar sin cerrar el menú (el foco pasa a la fila que queda en su sitio), tocar su nombre la muestra, la elige y cierra el menú, y «Mostrar todas» las muestra y lo cierra; se cierra solo al quedar ninguna. La línea sigue visible con su menú abierto, así que el mismo botón lo cierra. Smoke `entrena-3d-teclas` (`teclaH`, `menuOcultas`).

#### Plan por sesiones de lo que queda del visor (usuario, 2026-12-04)

Una cosa por sesión, en la rama `entrena-3d-meshopt`, cada una con su commit, su smoke y la URL de la vista previa para probarla antes de seguir:

1. **Hecha (2026-12-04):** teclas H / Mayús + H y el menú «N ocultas ▾» (arriba).
2. **Hecha (2026-12-04, pendiente de revisión del usuario; detalle abajo, «Panel lateral en pantalla ancha»):** **Panel lateral en pantalla ancha, parte 1: la disposición.** Desde 1024 px de ancho (tableta apaisada, ordenador), el visor a casi todo el ancho y un panel fijo a la derecha de unos 340 px, siempre visible. En él: la ficha de la pieza elegida (nombre, Kenhub, «Relacionado», Aislar, Ocultar), la búsqueda y la lista de Estructuras (que deja de ser un menú flotante en esa anchura) y las piezas ocultas (la lista del menú de ocultas, sin abrir nada). Vista, Capas y Tejidos siguen en la barra de iconos del visor, como menús. Por debajo de 1024 px y en tableta vertical, todo como ahora. Los modos con puntos: sin Estructuras ni ficha, como ahora; el panel muestra solo la pregunta y su línea, o no se muestra (decidir mirando el modo en pantalla). Smoke a 1280 × 800 (el panel visible, nada se tapa, la ficha y la lista en el panel, Escape y las teclas siguen) y a 390 px (nada cambia).
3. **Hecha (2026-12-05, pendiente de revisión del usuario; detalle en «Panel lateral en pantalla ancha»):** **Panel lateral, parte 2: el movimiento.** En la misma anchura, los controles del movimiento pasan al panel: el deslizador con su valor, la leyenda de los ligamentos (desplegada, ya que hay sitio), «Piel» y «Hueso», y la ficha de una línea vuelve a ser la ficha completa. El modelo queda libre debajo. Smoke del movimiento también a 1280 × 800.
4. **Pendientes de revisar en el móvil**, sin código mientras no se diga otra cosa: unión del cuádriceps, bursas, huesos de fondo, gemelo (opción B), fémur y plantar, el movimiento que respeta lo que se ve, la leyenda plegada, teclas y ocultas. Lo que salga, en su propia sesión.
5. **Sigue la Fase R:** la grasa subcutánea (hecha 2026-12-05, «Espacio entre la piel y las capas de debajo», arriba; pendiente de revisión del usuario, con su corrección «grasa pegada a la fascia» y los botones del móvil, «Menos botones sobre el modelo en el móvil»), y los bloques 0.6 (medida en un móvil real; ofrecer un contador de fotogramas visible solo con un parámetro en la URL), 0.7 (revisión del usuario) y 0.8 (variantes 3D de los modos) del bloque 0.

6. **Grasa del hueco poplíteo** (usuario, 2026-12-05; buscada sin cifras y dibujada rellenando el hueco, opción b: «Cierre de rodilla», R6; pendiente de revisión del usuario). En el corte de arriba, el vértice del hueco poplíteo deja un espacio con los vasos y el nervio bajo la fascia: en el cuerpo es grasa profunda que Z-Anatomy no trae. Sesión propia con Blender: (a) buscar fuentes en PubMed / Europe PMC («"popliteal fossa" fat MRI anatomy», «"popliteal fat pad"», «"posterior knee" fat MRI», «"popliteal fossa" cross-sectional anatomy»; mejor cortes axiales de RM o TC) y en Kenhub («Popliteal fossa») y StatPearls («Anatomy, Bony Pelvis and Lower Limb, Popliteal Fossa»), que basta que confirmen que el espacio es grasa alrededor del paquete vasculonervioso; (b) proponer al usuario, antes de exportar, la pieza: relleno del espacio que delimitan la fascia poplítea y lata, los músculos que lo bordean y los vasos, su capa (propuesta: la de nervios y vasos), su color (grasa) y cómo se mueve en la flexión (pesos de lo que tiene alrededor, aplastada por el pliegue). Sin cifras de grosor propias: la forma sale del hueco.

7. **Hecha (2026-12-05, pendiente de revisión del usuario): menús sin taparse con el pie, leyenda como icono y movimientos por plano.** (a) En el móvil, un menú abierto acaba encima del pie (su alto máximo resta `--v3-pie-alto`, que mide `medirPie()`) y el pie se atenúa sin recibir toques mientras está abierto (`.v3-con-menu`, puesto por `pintarPie()`, que también llama `cerrarMenu()`): nunca hay dos cosas una encima de otra. (b) En el pie del movimiento, «Leyenda» es un icono (`ICONO.leyenda`, `aria-label`), la etiqueta va en una línea con puntos suspensivos y el valor («95°», `#v3MovGrados`) va a la derecha del deslizador con ancho fijo, así que no salta de línea. (c) La lista del menú Movimiento va por grupos: «Movimiento» (la flexión) y los tests por plano, «Sagital» (Lachman, cajones), «Frontal (coronal)» (deslizamiento de la rótula, valgo, varo) y «Transversal» (rotaciones) — campo `plano` en cada entrada de `data/movimientos3d.js` (obligatorio, `problemasMovimiento()`), `PLANOS` y `gruposMovimientos()` en `lib/movimiento3d.js`; con la lista, su primer grupo hace de título. Unit «menú Movimiento: …», smoke `entrena-3d-movimiento` (grupos, el menú acaba sobre el pie, pie atenuado, etiqueta en una línea, icono).

**Siguiente región: hombro** (usuario, 2026-12-05), no tobillo y pie como proponía «Orden propuesto» (abajo).

#### Cierre de rodilla (usuario, 2026-12-05: «implementa según tus recomendaciones lo que queda pendiente en rodilla»)

**Medición de la flexión (2026-12-06, sin cambiar nada):** inventario medido de lo que se superpone mal de 0 a 140°, con sus regresiones, causas, propuestas y orden de arreglo, en `docs/entrena-3d-medicion-flexion.md` (herramienta `tools/modelo-3d/medir-flexion.mjs`, que mide dentro del visor real). Lo principal: con el pliegue aplicado, que es lo que se pinta, vuelven a entrar tejidos en la tibia, el fémur y el menisco (los tests cuentan sin pliegue), y sin piel el semitendinoso y el semimembranoso asoman por la fascia de 30 a 92°. Los arreglos, de uno en uno y con revisión del usuario en el móvil.

Lo que queda para dar rodilla por terminada, por sesiones y en este orden; al acabar, solo falta la revisión final del usuario en el móvil:

| # | Tarea | Cómo | Modelo / reparto |
|---|---|---|---|
| R1 | Menús, leyenda e índice por plano (punto 7) | Hecho | Esta sesión |
| R2 | 0.6: contador de fotogramas con `?fps=1` (la medida en un móvil real la hace el usuario) | **Hecho** (bloque 0.6, arriba) | Esta sesión |
| R3 | Paso 9: tests de la 4b con movimiento | **Hecho (2026-12-05, pendiente de revisión del usuario).** `mov3d: ['<id>']` en 7 tests de `data/rodilla.js`: Lachman → `lachman`; cajón anterior → `cajon_anterior`; valgo a 30° (LCM) → `valgo_30`; cajón posterior → `cajon_posterior`; varo a 30° (LLE) → `varo_30`; test del dial → `rotacion_30` y `rotacion_90`; movilidad rotuliana excesiva → `glide_rotula`. Ninguna cifra nueva: el movimiento, su rango y lo que carga son los de `data/movimientos3d.js`, ya revisados. En Entrena, «▶ Ver el movimiento en 3D» en la hoja de Confirmación en texto y al corregir los modos 4b (`verMov3dHTML()`), que abre el visor a pantalla completa (`abrirTest3d()`): el test con su nombre y lo que carga en magenta, dos idas y vueltas y quieto al final con el deslizador (`test(id, { oculto: false, veces: 2 })`); tocar el deslizador para la animación; con dos movimientos, ‹ ›. Sin animar: McMurray, Thessaly, pivot shift, sag posterior, test activo del cuádriceps, cajón posterolateral (no hay movimiento con fuente en el visor). Unit «tests de la 4b con movimiento», smoke `entrena-3d-tests` | Esta sesión |
| R4 | Paso 10: banderas rojas quietas | **Hecho (2026-12-05, pendiente de revisión del usuario).** Sin campo nuevo (`lugar3d` no hizo falta): las claves `anatomia` de las preguntas de cribado, ya revisadas en la Fase K, dan su sitio. `banderasRegion()` (`lib/indice3d.js`) toma las preguntas de los sistemas propios de la región con `urgencia` o `derivacion` y piezas en el modelo: en rodilla, 7 (TVP, isquemia arterial, artritis séptica, bursitis séptica, aparato extensor, luxación de rodilla con lesión de la poplítea, lesión del peroneo con la poplítea). Modo sin puntos «Banderas rojas en 3D» (`banderas3d`, `entrena.js`): una a una, con ‹ ›, el sitio en rojo y quieto, la pregunta y su mensaje («Derivación urgente» o «Derivación médica»). Nada de los sistemas transversales (condiciones especiales, sin sitio en la rodilla). Unit «banderas rojas en 3D», smoke `entrena-3d-tests` | Esta sesión |
| R5 | 0.8: variantes 3D de ¿De quién es?, Detective inverso y el repaso de Caso | **Hecho (2026-12-05, pendiente de revisión del usuario).** *¿De quién es? en 3D* (`dequien3d`, puntuado, 3 vidas, 25 s, 10 preguntas): el visor enseña lo que explora un test — sus piezas `anatomia` resaltadas o, con `mov3d`, su movimiento con lo que carga — y su nombre; se elige la hipótesis entre cuatro (la buena y vecinas del árbol); al corregir, su lugar en verde. Fuera los tests con solo la cápsula (no distinguen) y los nombres repetidos en dos hipótesis; en rodilla quedan 55. *Detective inverso*: «Ver dónde está en 3D» con las hipótesis del final del árbol, cada una en su color (la pista sigue en texto también). *Caso*: al acabar, «Repasar el camino en 3D», paso a paso con ‹ ›, como Recorre el árbol. Un visor a pantalla completa común (`abrirCapa3d()`, `entrena.js`) para esto y para «Ver el movimiento en 3D». Smoke `entrena-3d-tests` | Esta sesión |
| R6 | Grasa del hueco poplíteo (punto 6) | **Hecho con la opción (b) (usuario, 2026-12-05; pendiente de su revisión en el móvil).** Paso 5f del exportador: rejilla de vóxeles de 1,5 mm en el sector de detrás (35–145° de la rejilla de la piel), de 45 mm por debajo a 75 mm por encima de la interlínea; un vóxel es grasa si queda bajo la fascia, fuera de toda pieza y a 0,6 mm de cualquier superficie, con hueso o cápsula delante y fascia detrás. Se abre (quita láminas de un vóxel), se queda la parte conexa más grande (35,4 cm³), Remesh, suavizado y apartada 0,3 mm de lo que toca; 1800 triángulos (el modelo queda en 1,49 MB). Pieza `grasa_poplitea`, «Grasa del hueco poplíteo (esquemática, dibujada por PhysiQ)», tipo grasa, capa 5 (con los músculos quitados se ve; en la 6 deja ver los vasos), sistema músculos, con su `nota` sin cifra; la clave `fosa_poplitea` la enseña junto a la fascia poplítea. Pesos: los del campo de 6c, pero sin entrar en él (`NO_SUMAN`), para no cambiar los de nadie (con ella dentro, el semimembranoso volvía a hacer el codo). Unit «la grasa del hueco poplíteo…». Antes, la búsqueda: PubMed, 8 búsquedas: ninguna cifra publicada de grosor, volumen, área ni altura de la grasa profunda del hueco poplíteo humano. Solo describe su sitio Peri G, Valenza V, Farina-Lipari E, Ridola C. *A contribution to knowledge of the compartments and the fascial and septal formations of the popliteal fossa in the human fetus and the adult.* Arch Ital Anat Embriol 1991;96(3):201-17 (PMID 1817458; sin DOI ni PMC; **leído solo el resumen**): el compartimento profundo, bajo la fascia poplítea, tiene un sector intermedio con «el haz vasculonervioso y el cuerpo adiposo poplíteo». Descartados por ser otra grasa: Hellmund 2023 (cuerpo graso subpoplíteo, delante del poplíteo; PMID 36182003), Song 2017 («fat brook», en la fascia superficial; PMID 27824675); Falcon 2011 es en gato. Para seguir, una de dos (decisión del usuario): (a) con el PDF de Peri 1991, leído entero, dibujar el sector intermedio según sus figuras; (b) sin cifra propia, rellenar el hueco que queda en el modelo entre la fascia poplítea, los isquiotibiales, los gemelos y el paquete vasculonervioso, como se hizo con los 13 mm poplíteos de la grasa subcutánea, y decirlo en su ficha | Agente de búsqueda (resúmenes de PubMed) |
| R7 | Cierre: documentación, Fase R, smoke completo de Entrena | **Hecho (2026-12-05)** | Esta sesión |

**Grasa del hueco poplíteo rehecha (usuario, 2026-12-05).** La primera versión, aislada, era una lámina con agujeros y picos. Ahora vasos y nervios quedan dentro de la grasa en vez de abrirle huecos (`GP_DENTRO`), el campo de vóxeles se cierra (rellena huecos pequeños), se abre y se redondea (media 3 × 3 × 3, tres veces, umbral 0,5) antes de mallarlo a 2 mm, y se alisa conservando el volumen (`smooth_laplacian_vert`). Sale una masa compacta de 41 cm³, 1800 triángulos; el modelo sigue en 1,49 MB. Pendiente de revisión del usuario.

**El panel lateral, desde que empieza a cargar (usuario, 2026-12-05).** En pantalla ancha la página se pintaba primero en la columna de móvil y saltaba al panel cuando llegaba el modelo. Ahora el visor se construye ya con `.v3-ancho`, el panel visible y la barra en su cabecera, y antes incluso de cargar `entrena-3d.js` el contenedor (`data-panel3d`, Explorar y el inicio en 3D) reserva el ancho y el hueco del panel. Smoke `entrena-3d-teclas` (`cargaAncha`, con el modelo retrasado).

**Menús del panel como página y pista aparte (usuario, 2026-12-05).** En el panel lateral, un menú abierto («Relacionado», Capas, Vista…) era una tarjeta sobre la ficha, con dos barras de desplazamiento. Ahora ocupa el panel entero bajo la barra de herramientas y lo de detrás se oculta mientras está abierto; su ✕ o el botón de la barra vuelven a la ficha. En el móvil no cambia: un solo menú sobre el modelo. La pista de la ficha («Toca fuera para verla en su color») va aparte de la nota, con un icono de dedo y una línea discontinua encima (sin línea cuando no hay nota). Smoke `entrena-3d-teclas`.

**Ficha, crédito y Ajustes en el móvil (usuario, 2026-12-05).** La ficha de una pieza fuera del panel va como en el panel: nombre y ✕ arriba, «Aislar» y «Ocultar» en una fila a todo el ancho debajo (antes iban apilados a la derecha y estrechaban el texto); la del movimiento sigue en una línea. El crédito del modelo es una sola línea («Modelo: Z-Anatomy y BodyParts3D (CC BY-SA) ▾») que se despliega con el texto completo y la licencia. «Ajustes» y el altavoz ya no repintan el inicio: solo cambian el botón del altavoz (`pintarBotonSonido()`, `entrena.js`), así que el visor no se vuelve a montar ni pierde capas, tejidos o selección (smoke `entrena-3d-inicio`, `ajustesNoRecarga`).

**Capas, tema e inicio en 3D en el móvil (usuario, 2026-12-05).** En el menú Capas, una capa cuyo contenido está todo apagado en Tejidos sigue en la lista, en gris y con «Oculta en Tejidos» (capas = profundidad, Tejidos = tipo: se complementan, pero sin el aviso la capa 4 parecía rota con los músculos apagados). Ajustes tiene «Tema: Sistema / Claro / Oscuro», la misma preferencia que la app y la guía (`lib/apariencia.js`). El inicio en 3D del móvil ya no deja la hoja de modos asomada abajo: el visor llega casi al pie, la cabecera pone la región y «Árbol y confirmación» en una línea y debajo «Modos» (con «Reto pendiente / hecho») junto a los botones; «Modos» abre la hoja entera, y su asa («Cerrar»), Atrás o deslizarla hacia abajo la cierran. Smoke `entrena-3d-inicio` y `entrena-3d`.

**Menú Movimiento, pie, créditos y arrastre (usuario, 2026-12-05).** En el menú Movimiento quedan a la vista el nombre y el valor, la frase del esquema, la escala de colores y los ligamentos (o las marcas del test); lo explicativo (nota del movimiento, piel virtual, notas de cada ligamento, lo que no se dibuja, cómo arrastrar y la fuente) va en un plegable «Cómo está hecho y fuente», que se recuerda abierto aunque el menú se repinte con cada grado. El pie del movimiento vuelve a tener el botón de la leyenda en la primera fila, junto al nombre y la ✕ (la regla nueva de la ficha lo había bajado a una fila propia). En el inicio en 3D los créditos del modelo son «Créditos ▾» arriba a la derecha de la cabecera y se abren en una tarjeta flotante, que se cierra tocando fuera; en los demás visores siguen en una línea bajo el modelo. Arrastrar el hueso que se mueve atraviesa lo translúcido que haya delante y se para en lo opaco.

**Nada atraviesa la tibia (usuario, 2026-12-05).** La arteria y la vena poplíteas atravesaban la tibia desde unos 90° de flexión, y los gemelos hacia 125°. Medido en todo el modelo, también el plantar (desde 80°), la grasa poplítea (110°), los isquiotibiales mediales, el nervio tibial, la safena menor y las geniculadas a 130–140°: con pesos a medio camino entre fémur y tibia, la meseta tibial les pasa por encima. Paso 4e de `tools/modelo-3d/ajustes.mjs` (antes de 4d):
- Cada vértice que la tibia atravesaría a algún ángulo de `GEMELOS_ANGULOS` (y no ya en reposo) toma la menor fracción de tibia que lo deja fuera sin meterlo en el fémur a un ángulo nuevo; meterse en el fémur pesa cinco veces más que tocar la tibia.
- En vasos y nervios, el aumento se reparte por su pieza (`VASOS_SIGMA`), pasa a todo el corte del tubo y se promedia en su grosor (`TUBO_SIGMA`).
- En los tres músculos con formas de flexión (semimembranoso, semitendinoso, bíceps corto), solo dentro de su pieza.
- En lo demás (músculos, fascias, grasas), como un campo en el espacio (`GEMELOS_SIGMA`) que también lleva lo de encima, la piel incluida.
- Donde el reparto metería un vértice en el fémur, se queda en la mayor subida que no lo mete. El nervio safeno queda fuera: ya iba fuera de la tibia y el freno del fémur le rompía el grosor.

Resultado: a 90–140° ninguna pieza con piel deja más de 2 vértices nuevos dentro de la tibia (prueba unitaria), salvo la grasa subcutánea, que copia la piel nudo a nudo (4d) y a 120–140° la tibia roza su cara interna, siempre bajo la piel opaca, y el nervio safeno, que Z-Anatomy ya dibuja metido en el cóndilo tibial en reposo (115 vértices) y suma 10 desde 60°. Precio, pendiente de tu revisión: el semimembranoso hace algo más de codo a 60° (39 triángulos vueltos, tope subido de 35 a 40), y a 140° el plantar, apretado entre fémur y tibia, deja hasta 8 vértices rozando el cóndilo (tope de 5 a 8).

**Teclas en las etiquetas (usuario, 2026-12-05).** En el ordenador, al dejar el ratón encima: «Encuadrar (tecla 0)», «Ocultar (tecla H)», «Mostrar última (Mayús + H)» y la ✕ de los menús, «Cerrar (Esc)». Las flechas, W A S D y + − siguen listadas al pie del menú Vista (no tienen botón).

**Antes de hombro:** la migración acordada en la conversación de revisión de arquitectura («Knatomia architecture review»), cuando rodilla y su lista de revisión estén cerradas. Preparación hecha el 2026-12-11: «Visor preparado para kinatomia», al final de este documento.

**«Relacionado» con ✕ (usuario, 2026-12-05).** En el panel lateral, «Relacionado» se abría encima de la ficha sin forma de cerrarlo salvo Escape: no sale de un botón de la barra y en el panel no queda «fuera» donde tocar. Ahora él y «N ocultas ▾» llevan un ✕ en su cabecera, fija al desplazarse (`cabPop()`); smoke `entrena-3d-teclas`.

**Estado al cerrar rodilla (2026-12-05, noche).** Todo el código de rodilla está hecho; queda solo la revisión final del usuario en el móvil (vista previa de la rama), con esta lista: (1) lo pendiente del punto 4 y del «Estado al cerrar… tarde» de abajo (grasa subcutánea y su corrección, botones del móvil, tendones fuera del hueso, vasos y nervios a 122°, ventana posterolateral, rendija medial de la piel); (2) R1: menús que no tapan el pie, leyenda como icono, movimientos por plano; (3) R3: «Ver el movimiento en 3D» en los 7 tests (hoja de Confirmación en texto); (4) R4: «Banderas rojas en 3D»; (5) R5: «¿De quién es? en 3D», el repaso en 3D del Caso y del Detective; (6) R2: girar con `…/entrena?fps=1#rodilla` y anotar los fps (umbral ≥ 30 en gama media); (7) R6: la grasa del hueco poplíteo (opción b, hecha), en la capa 4 por detrás y en flexión. **Después, hombro** (no tobillo y pie): empezar por el inventario (paso 1 de «Paso a paso por región»).

**Estado al cerrar la sesión del 2026-12-05, tarde.** Hecho y pendiente de revisión del usuario en el móvil: la grasa subcutánea (capa 2 de 9) con su corrección (pegada a la fascia; la grasa sale algo más gruesa que las cifras de `GRASA_GROSOR_MM` donde rellena entrantes, que el usuario puede pedir ajustar), y los botones del móvil (Encuadrar y Restablecer en Vista, barra que se desvanece al girar, pie del movimiento en dos filas, visor de borde a borde). Anotado: la grasa del hueco poplíteo (punto 6). Lo demás, como dice el estado de la mañana, abajo.

**Estado al cerrar la sesión del 2026-12-05 (mañana).** Hechos y pendientes de revisión del usuario: punto 2 y 3 (panel lateral, herramientas y movimiento en el panel, «Modos» en la cabecera del inicio en 3D), y «Tendones fuera del hueso» (abajo). Lo que el usuario tiene por revisar en el móvil: punto 4 de esta lista, más los vasos y nervios a 122°, los tendones que se doblan (ya fuera del hueso), la ventana posterolateral a 120–140° y la rendija medial de la piel, el botón «Hueso» con algo aislado y los límites de la cámara; y decir qué pieza ve meterse en el gemelo lateral («El peroneo y el gemelo lateral», arriba). Sin tocar: con todo a la vista, la piel lineal mete el semimembranoso y el semitendinoso en la tibia a 130–140° y los gemelos desde unos 100° (por los pesos, solo si el usuario lo ve). Después de rodilla, el orden propuesto: revisión del usuario, 0.6, pasos 9 y 10 en rodilla; el inventario de tobillo y pie (pasos 1–3) puede empezar en paralelo.

Para empezar la siguiente sesión, tras la revisión del usuario: «Lee en docs/entrena-3d.md "Cierre de rodilla" y "Paso a paso por región" y empieza el inventario de hombro».

Para empezar la sesión 2: «Lee en docs/entrena-3d.md el plan por sesiones del visor y haz el punto 2».

#### Tendones fuera del hueso (usuario, 2026-12-05, pendiente de su revisión)

Captura del usuario: el semimembranoso aislado a 140°, con «Hueso» opaco, atravesado por la tibia. Medido con las poses del visor (vértices dentro del fémur o de la tibia; dentro = número impar de cortes de un rayo):

| Músculo | Piel lineal (todo a la vista) | Forma «aislado» antes | Después |
|---|---|---|---|
| Semimembranoso | tibia: 0 hasta 120°, 72 a 130°, 198 a 140° | tibia 6 a 20° … 280 a 140°; fémur hasta 20 | 0 |
| Semitendinoso | tibia 108 a 140° | tibia 127 a 140° | 0 |
| Bíceps corto | fémur 6 | fémur hasta 105 | 0 |
| Sartorio | 0 | fémur 28, tibia 14 | 0 |
| Gemelo medial | tibia 8 a 20° … 188 a 140° | tibia 713 a 100° | 0 |
| Gemelo lateral | tibia 22 a 100° … 63 a 140° | tibia 459 a 100° | 0 |
| Bíceps largo | 0 | fémur 36 a 140° | 0 |

La forma aislada dobla el tramo libre del tendón sin mirar los huesos (solo se ajustaba a las fascias y a la piel, y aislado ni eso). Ahora `tools/modelo-3d/envolventes.mjs` saca del hueso cada vértice de cada forma (las dos, «flexion» y «aislado»): si cae dentro del fémur o de la tibia posados a su ángulo, va al punto más cercano de la superficie y 0,5 mm por fuera (`FUERA_HUESO`, como el paso 7a de `ajustes.mjs` en reposo), así que el tendón se apoya en el hueso. En los músculos que solo tienen juego aislado, los ángulos que antes quedaban vacíos (volvía la piel lineal, con el hueso dentro) son ahora la piel lineal sacada del hueso, con nombre «aislado_<ángulo>_hueso»: no doblan el tramo, así que el pliegue del visor sigue los pesos de la piel (`juegosFormas()` les pone `tramo: false`; `formasLlenas` en `entrena-3d.js`). gltfpack solo conserva `targetNames` de los extras, por eso va en el nombre.

Sin Blender ni Z-Anatomy en el contenedor, las formas se rehicieron sobre el `.glb` publicado: `tools/modelo-3d/descomprimir.mjs` deshace la compresión meshopt (posiciones exactas, en coma flotante; normales en 8 bits, como estaban), luego `envolventes.mjs` y `comprimir.mjs` (1,40 → 1,39 MB). Un nuevo exportado con `exportar.py` da lo mismo, porque el paso 7b2 es este mismo script.

**Queda** (sin tocar): con todo a la vista, la piel lineal sigue metiendo en la tibia el semimembranoso y el semitendinoso a 130–140° y los gemelos desde unos 100° (tabla). Suele quedar tapado por otros tejidos; arreglarlo con formas «flexion» más allá de 70° chocaba con el pliegue (por eso se pararon en 70°), así que iría por los pesos, en una sesión aparte si se ve. Test: «con un músculo aislado, ninguna forma lo mete en el fémur ni en la tibia» (como mucho 2 vértices por forma).

#### Panel lateral en pantalla ancha (usuario, 2026-12-04, pendiente de su revisión)

Punto 2 del plan por sesiones. Con `(min-width: 1024px) and (orientation: landscape)` (una tableta en vertical y todo lo más estrecho, como siempre), `montarVisor(…, { panel: true })` pone el visor y un `<aside class="v3-panel">` de 340 px en una rejilla (`.v3-marco.v3-ancho`); el panel tiene la altura del visor y su propio scroll. Lo pide Entrena solo en Explorar en 3D y en el inicio en 3D; los modos con puntos (tienen su columna con la pregunta arriba y las respuestas debajo), Recorre el árbol y el repaso de fallos siguen sin panel. En el panel, de arriba abajo: la ficha de la pieza elegida (la misma `fichaPiezaHTML`, con Aislar y Ocultar en una fila) o «Viendo · ‹ pieza» de una tarjeta de «Relacionado», o «Toca una estructura…»; las ocultas (la lista del menú «N ocultas», cada una con su ojo, y «Mostrar todas»), solo si hay alguna; y Estructuras (buscador y lista por sistemas), siempre a la vista, así que el botón Estructuras de la barra se esconde. Vista, Capas, Tejidos, Movimiento, Encuadrar y Restablecer siguen en la barra con sus menús; «Relacionado» se sigue abriendo como menú sobre el modelo. Abajo en el visor queda solo la línea de gestos o su ⓘ. El movimiento sigue como antes (deslizador y ficha de una línea abajo; el panel lo dice) hasta el punto 3. Al girar la tableta o cambiar el tamaño de la ventana se pasa de una disposición a otra sin recargar (`ponerAncho()`, escucha del `matchMedia`). En el inicio en 3D, la hoja de modos queda bajo el visor, no bajo el panel. Smoke: `checkEntrena3dPanel`, dentro de la sección `entrena-3d-teclas` (1280 × 800, y 390 px sin panel); la parte de teclas de esa sección pasa a 1000 px, por debajo del panel.

**Segunda tanda (usuario, 2026-12-05: «optimizar la ventana de 3D con menos controles para maximizar la vista»; pendiente de su revisión).** En la misma anchura, sobre el modelo ya no queda nada: (1) la barra de iconos pasa a una fila en la cabecera del panel (`#v3PanelCab`; `ponerAncho()` mueve la barra y el menú `#v3Pop` al panel y los devuelve al visor al estrechar), y sus menús se abren debajo de ella, dentro del panel, nunca sobre el modelo; la línea de gestos o su ⓘ va al pie del panel (`#v3PanelPie`); (2) el movimiento (punto 3) va arriba en el panel (`#v3PanelMov`, `movHTML()`, el mismo bloque que abajo en el móvil): nombre y valor, ✕, el deslizador a todo el ancho, «Piel» y «Hueso», y la leyenda desplegada (sin botón «Leyenda», porque hay sitio); debajo, la ficha completa de la pieza (con «Ahora: …» si es un ligamento con tubo, Relacionado y Kenhub), no la de una línea; (3) en el inicio en 3D no hay hoja de modos abajo, así que el visor llega al pie: un botón «Modos» en la cabecera (con «Reto del día pendiente / hecho») abre la misma hoja como ventana centrada de hasta 1040 px con el mosaico en tres columnas y velo detrás (`MQ_ANCHO_3D` en `entrena.js`); la cierran «Cerrar», Escape, el velo y Atrás (la misma entrada del historial que la hoja subida). Por debajo de 1024 px, o en vertical, todo como antes. Smoke: `checkEntrena3dPanel` (nada sobre el modelo, menú dentro del panel, el movimiento en el panel, la ventana de modos centrada y sus cuatro formas de cerrarla).

#### Bursas prerrotulianas que asomaban a mucha flexión (usuario, 2026-12-04)

A 127–138°, delante y abajo de la rótula se veía una mancha azul sobre la lámina del tendón del cuádriceps: las bursas prerrotulianas subfascial y subtendinosa. En reposo la lámina las tapa enteras y las dos van con la rótula (la lámina con todo su peso en `seg_rotula`, las bursas rígidas colgadas de ella; medido en el visor con la pose: se separan menos de 0,4 mm). La causa era el pliegue del hueco poplíteo: a mucha flexión su plano cruza la rótula, y el visor aplastaba contra él la lámina (con piel), no las bursas (rígidas). El pliegue se multiplica ahora por `1 − aRotula` (el peso de cada vértice en `seg_rotula`, `entrena-3d.js`): nada de lo que cuelga de la rótula se pliega. Con el pliegue apagado la mancha no estaba; con este cambio, tampoco (capturas a 0, 48, 90, 127 y 138°).

### Vasos y nervios que se abrían en la flexión (2026-12-04, pendiente de revisión del usuario)

El usuario vio en el móvil la arteria geniculada inferior lateral, a 122°, ensanchada como una cinta. No era el pliegue del hueco poplíteo (sin él seguía igual): donde el tubo cruza el eje de la flexión, sus pesos cambiaban de fémur a tibia en pocos milímetros, hasta 0,66 de fracción de tibia entre vértices de la misma pieza, y los vértices de un mismo corte del tubo giraban ángulos distintos. Paso 3 de `tools/modelo-3d/ajustes.mjs`: en cada arteria, vena y nervio con piel, la fracción de tibia y el peso de la rótula de cada vértice pasan a ser la media gaussiana (`VASOS_SIGMA`, 8 mm) de su pieza, y se reparten otra vez en la cadena fémur → intermedios → tibia como en el exportador (la media de los pesos sueltos mezclaría fémur y tibia y hundiría el tubo hacia el eje). Así cada corte gira entero y la curva se reparte a lo largo de unos centímetros; a 122° la arteria queda como un tubo fino. Test: dos vértices de un vaso o nervio a menos de 3 mm no difieren en más de 0,15 de fracción de tibia (el modelo anterior no lo cumplía).

### Vasos huecos en los cortes (usuario, 2026-12-06; pendiente de su revisión)

El paso 5b tapaba también los vasos, así que en el corte del recorte y en el extremo de cada rama una arteria o una vena se veía maciza, como un cable. Ahora cada tapa de una arteria o una vena es un anillo, la pared, del color de su tejido, y dentro un disco oscuro, la luz. La pieza sigue cerrada. Los nervios no cambian.

- **Primera versión, descartada (usuario, 2026-12-06, con dos capturas):** el centro quedaba abierto y se veía la cara de dentro del tubo, pintada oscura. Por el anillo se veía el interior entero del vaso, en perspectiva, y con los músculos alrededor la vena abierta parecía un aro suelto: «el resultado se complica mucho». Ahora es solo un círculo oscuro en el plano del corte.
- **Paso 7b3**, `tools/modelo-3d/vasos-huecos.mjs`, sobre el .glb sin comprimir, después de las formas (7b2) y antes de comprimir (7c); `exportar.py` lo encadena. Busca las tapas en cada pieza de tipo arteria o vena (`data/modelo3d.js`): un grupo de triángulos vecinos casi en un plano (cada uno a menos de ~11° de su vecino y a menos de ~14° de la normal media), sin vértices dentro, cerrado y en ángulo de al menos ~53° con todo lo de alrededor (las caras del tubo, de 12 lados, van a 30° entre sí). Con el modelo de hoy: 42 tapas en 14 vasos (dos por tubo; la geniculada media 10 y la superior medial 6, por sus ramas; la safena mayor 4). Cada tapa pasa a ser un anillo hasta un lazo interior (vértices nuevos que copian los pesos y la normal del vértice de la tapa del que salen; su posición y sus desplazamientos de forma —la arteria y la vena poplíteas tienen formas— se acercan al centro con la proporción de su tejido) y un disco en abanico sobre ese lazo, **del revés** (sus caras miran hacia dentro del vaso): desde fuera se ve su cara de atrás, que el visor pinta con el color de dentro del vaso, oscuro (`colorDentro()` en `entrena-3d.js`: el color del tejido al 22 %, en vez del 78 % de las demás superficies de corte). Sin atributos nuevos en el .glb. Se puede repetir sin cambiar nada: el disco tiene del revés a todos sus vecinos y el anillo tiene del revés el disco, y no se toman por tapas (una tapa de la geniculada inferior lateral tiene al lado triángulos del revés de la punta doblada del tubo, y sí se toma). Esta vez se aplicó sobre el `.glb` publicado, descomprimido con `descomprimir.mjs`.
- **Proporción de la luz** (`LUZ`): radio de la luz / radio del vaso, 0,7 en las arterias y 0,85 en las venas. **Ilustrativa, sin fuente medida**: solo dice que la pared de la arteria es más gruesa que la de la vena. Se queda así, sin buscar fuente (decisión del usuario, 2026-12-06).
- Límite: el toque sobre el disco no elige el vaso (el material de fuera solo ve sus caras de delante); es un círculo pequeño y el anillo de alrededor sí lo elige.
- Modelo: 1,47 → 1,48 MB (límite del test, 1,5 MB).
- **Tests**: «volúmenes cerrados» sigue incluyendo los vasos; uno nuevo comprueba que a ningún vaso le queda una tapa (`tapasDe()` del propio script) y que cada uno lleva sus discos. Capturas desde arriba con la capa 6 sola y con la capa 4: la femoral con su pared roja y el círculo oscuro; el nervio ciático, macizo.

#### Arrastrar el hueso (usuario, 2026-12)

En el movimiento, además del deslizador, se arrastra con un dedo el hueso que se mueve (la tibia; la rótula en su deslizamiento lateral) y el visor lo lleva siguiendo el punto cogido: en cada movimiento del dedo calcula cuánto se desplaza ese punto en pantalla al cambiar el valor y cambia lo que lo acerca al dedo. Visto de frente la flexión casi no se mueve en pantalla, y entonces vale el arrastre vertical. Arrastrar cualquier otra cosa (el fémur, el fondo) sigue girando la vista; tocar sin arrastrar sigue eligiendo. El deslizador se queda como alternativa (teclado, lector de pantalla). No en los juegos ni mientras «¿Qué test es?» reproduce el test. Revisado por el usuario en el móvil (2026-12-03). Qué es «la tibia» lo decide el peso de la piel de la cara tocada (o el hueso del que cuelga la pieza). Smoke: `entrena-3d-movimiento`.

### Paso a paso por región (una región por sesión o por varias; revisión del usuario antes de `main`)

Lo de rodilla que ya está hecho se marca así en la tabla de la Fase R.

1. **Inventario** de Z-Anatomy para la región: piezas, capas, sistemas, lo que falta (como el paso 1
   de rodilla). Lista cerrada de piezas, sin nada con licencia no comercial.
2. **Exportación** con `tools/modelo-3d/exportar.py`: recorte, piezas cerradas, músculos bajo la
   fascia, `modelos/<region>.glb` + `<region>-puntos.json` + crédito en `modelos/LICENCIA.txt`.
   `data/modelo3d.js` con nombre, tipo, capa, sistema y `anatomia` de cada pieza. `node tests/unit.js`.
3. **Revisión anatómica** (como la de rodilla): piezas que faltan, capas, nombres en español.
4. **`lugar` de las hipótesis** de la región en `data/<region>.js` (piezas y zonas), con la prueba
   de rayos del test unitario. **Revisión del usuario.**
5. **Modos puntuados** (¿Dónde está?, ¿Qué sale aquí?, Del árbol al cuerpo, Recorre el árbol): salen
   solos con 2–4; solo se comprueban. Smoke por región.
6. **Índice por estructura** (0.1) en la región: claves `anatomia` de sus tests y su cribado con su
   pieza.
7. **Inserciones** de ligamentos y unidades músculo-tendón de la región, marcadas en Blender y
   exportadas como puntos.
8. **Movimientos de la región** (lista propuesta abajo), cada uno con rango, acoplamientos y fuente.
   Cinemática del modelo de OpenSim de la región si la licencia lo permite (0.5).
   **Revisión del usuario.**
9. **Tests de la 4b con movimiento**: solo los que son un movimiento o una carga reconocible
   (traslación, estrés en varo o valgo, rotación, compresión). Para cada uno: movimiento, posición
   de partida, estructura que carga y fuente. Hecho en rodilla con `mov3d` en el test (ids de
   `data/movimientos3d.js`; «Cierre de rodilla», R3). Los de palpación, fuerza o gesto testigo no se animan. **Revisión del
   usuario.**
10. **Banderas rojas en 3D quietas**: preguntas de cribado de la región con un sitio (qué estructura
    o zona resaltar y qué comprime). En rodilla bastaron las claves `anatomia` de cada pregunta
    (`banderasRegion()`, modo «Banderas rojas en 3D»; «Cierre de rodilla», R4); `lugar3d` solo si una
    región necesita una zona que ninguna clave da. Sin animación.
    **Revisión del usuario.**
11. **Pruebas**: unitarias (claves, inserciones, rangos con fuente, rayos) y smoke `entrena-3d-<región>`
    (carga, cabe a 320 px con letra grande, mover cada deslizador, Atrás).
12. **Documentación**: este archivo, `docs/entrena.md`, la Fase R y el crédito.

### Orden propuesto y lo propio de cada región

| Orden | Región | Por qué en este orden | Movimientos (propuesta) | Cuidado especial |
|---|---|---|---|---|
| 1 | Rodilla | Modelo y `lugar` hechos | Flexión-extensión con rotación terminal; varo-valgo; rotación tibial | Cinemática de rodamiento-deslizamiento |
| 2 | Tobillo y pie | Misma cadena y mismo modelo de OpenSim que rodilla; muchos esguinces (ligamentos) | Flexión dorsal y plantar; inversión-eversión (subastragalina); prono-supinación del antepié | Muchos huesos pequeños: peso y piezas que se tocan |
| 3 | Cadera | Mismo modelo de OpenSim de miembro inferior | Flexión-extensión; abducción-aducción; rotaciones; FADIR y FABER como posiciones | Articulación profunda: capas y labrum visible |
| 4 | Hombro | Primer miembro superior; cuatro articulaciones | Elevación en flexión y abducción con ritmo escapulohumeral; rotaciones a 0° y 90° | Escapulotorácica y clavícula acopladas; modelo de OpenSim del hombro |
| 5 | Codo | Comparte modelo de miembro superior con hombro | Flexión-extensión; prono-supinación (radiocubitales); varo-valgo | La rotación del antebrazo mueve el radio alrededor del cúbito |
| 6 | Lumbar | Varios segmentos, discos, raíces y cauda equina (banderas rojas con sitio) | Flexión-extensión; inclinación; rotación; repartido por segmento | Acoplamiento vertebral discutido: solo lo que diga la fuente |
| 7 | Cervical | La más delicada: médula y arterias | Flexión-extensión; rotación (C1–C2 y resto); inclinación | Arteria vertebral sin animar su «estiramiento»; médula y raíces quietas |

El orden es una propuesta: si el usuario prefiere lumbar antes por frecuencia clínica, se cambia aquí y
en la Fase R.

### Herramientas y modelos de OpenSim candidatos (de memoria: comprobar existencia y licencia en 0.5)

- Blender (GPL; lo que se exporta es nuestro + Z-Anatomy, CC BY-SA): rig, inserciones, exportación.
- OpenSim (Stanford, gratis), modelos candidatos: cuerpo entero o miembro inferior (Rajagopal 2016,
  Arnold 2010) para rodilla, tobillo y cadera; miembro superior (Holzbaur 2005 / Saul 2015) para
  codo; hombro toracoescapular (Seth 2016); columna lumbar (Christophy 2012); cuello (Vasavada 1998).
  Cada uno con su licencia y su artículo leídos antes de usarlo. Si un modelo entra en una fuente,
  va al registro de referencias.
- three.js (ya en `lib/vendor/three/`): movimiento y tubos en vivo, sin animaciones horneadas.
- Descartados: Maya, 3ds Max, Cinema 4D (de pago, sin ventaja), Unity y Godot (demasiado para una
  web), atlas comerciales con animaciones (licencia de pago, no se pueden integrar).

### Riesgos

- **Falsa precisión**: un esquema que parece medido. Se rotula «esquema», y cada afirmación lleva su
  fuente y la revisión del usuario.
- **Peso y batería** en móviles modestos: medida 0.6 por región; cargar el modelo solo al entrar,
  como hoy.
- **Accesibilidad**: el 3D no sirve con lector de pantalla. El índice por estructura y los modos de
  texto siguen siendo la vía accesible.
- **Licencias**: Z-Anatomy obliga a publicar los derivados como CC BY-SA 4.0; un modelo de OpenSim con
  licencia incompatible no se publica derivado (solo para comprobar).
- **Tiempo**: cada región son varias sesiones. El juego actual sigue funcionando entero mientras tanto.

## Pasos

0. ~~El usuario acepta este documento~~ (hecho, 2026-11-26).
1. ~~Descargar Z-Anatomy, leer la licencia, hacer el inventario~~ (hecho: «Inventario», arriba).
2. ~~Script de exportación, `rodilla.glb`, `data/modelo3d.js` y el modo **Explorar**~~ (hecho; falta
   medir la fluidez en un móvil real).
3. ~~Revisión anatómica~~ (hecha por Claude con permiso del usuario, 2026-11: «Revisión anatómica», arriba).
4. ~~`lugar` de las 20 hipótesis~~ (hecho, aceptado por el usuario, 2026-11: «`lugar` de las 20
   hipótesis», arriba).
5. ~~Modos ¿Dónde está?, ¿Qué sale aquí? y Del árbol al cuerpo~~ (hechos, 2026-11: «Modos», arriba).
6. Pruebas, despliegue y `docs/entrena.md` al día.
7. Plano de corte arrastrable y paletas de imagen (TC, RM, ecografía; ver «Planos de corte y paletas
   de imagen»), con los tonos por tejido de fuente leída y **revisión del usuario**.
8. Con el piloto usado, decidir si se extiende a otra región (una por sesión, como las fases D–K).
   Propuesta para eso: «Plan de extensión a las 7 regiones», arriba, y la Fase R de `MIGRATION_PLAN.md`.

## Decisiones (aceptadas por el usuario, 2026-11-26)

1. three.js (MIT), copiado en `lib/vendor/three/`, cargado solo en los modos 3D.
2. Z-Anatomy como único modelo; el atlas SPL solo para comparar al revisar.
3. Piloto en rodilla.
4. Solo la rodilla derecha (es anatomía, no el lado del paciente); el lado no se pregunta.
5. `lugar` en cada hipótesis de `data/rodilla.js` (dato clínico) y lo técnico en `data/modelo3d.js`.
6. Lo que el modelo no traiga se ubica como zona sobre otra estructura o se deja fuera; nunca se
   modela a mano una estructura que no esté en Z-Anatomy.
7. Orden de capas y cuatro interruptores por sistema, como arriba.
8. Modos del piloto: Explorar, ¿Dónde está?, ¿Qué sale aquí? y Del árbol al cuerpo.
9. Presupuesto de 3 MB y unos 150 000 triángulos; se guarda al usarlo, no al instalar.
10. El modelo exportado se publica bajo CC BY-SA 4.0 con su crédito visible; el resto no cambia de
    licencia.
11. Ningún modo con puntos antes de la revisión anatómica del usuario (paso 3).

### Mismo margen a los dos lados de los menús (2026-12-05)

El usuario vio en el móvil que «Relacionado» quedaba a 16 px del borde izquierdo del visor, mientras que la barra de
herramientas y la ficha de abajo quedan a 8 px de los bordes. Los menús (`.v3-pop`, también Estructuras y
Relacionado) miden ahora `100% - 68px` como máximo, así que también quedan a 8 px por la izquierda. La comprobación
«tocar fuera cierra el menú» del smoke `entrena-3d` ya no toca en (30, 120), que el menú más ancho tapaba (y que ya
fallaba a veces), sino justo debajo del menú.
En el móvil (≤552 px) todos los menús del visor van de 8 px del borde izquierdo hasta la barra (`left: 8px; width:
auto`): Vista, Capas y Tejidos medían 280 px y empezaban más adentro que Estructuras y Relacionado (usuario,
2026-12-05). En pantallas mayores siguen con su ancho, junto a la barra.

### El pliegue ya no mete los vasos hondos en la tibia (2026-12-05)

El usuario vio que desde 120° la tibia atravesaba la arteria poplítea y, un poco después, la vena. Los tests de la
tibia (paso 4e) cuentan vértices dentro del hueso con la piel lineal y daban 0: lo que los metía era el pliegue del
hueco poplíteo, que el visor aplica en el sombreador y empuja hacia la pierna lo que pesa en la tibia. Medido por
aristas (cada arista de un tubo que corta la tibia), con el pliegue: arteria poplítea desde 115°, vena desde 120°,
nervio tibial desde 120°, peroneo común desde 125–130° y safena menor desde 130°; sin el pliegue, ninguno. Contra la
piel plegada, sin el pliegue la safena menor sale de la piel desde 110° (con él no hasta 130°), y a 140° los hondos
la cortan en los dos casos (el peroneo común algo más sin pliegue). Así que solo los cuatro hondos quedan fuera del
pliegue (`TUBOS_SIN_PLIEGUE`, `entrena-3d.js`, que les pone `aRotula = 1`); la safena menor sigue plegándose y queda
pendiente su paso por la tibia a 130–140°. Test unitario que fija la lista.

### Arrastrar la tibia con una pieza aislada y tecla I (2026-12-05)

Con una pieza aislada, los huesos de fondo no se eligen al tocarlos, y eso también impedía arrastrar la tibia (solo
iba el deslizador). `cogerHueso` ahora los tiene en cuenta: arrastrarlos no es elegirlos (smoke
`entrena-3d-movimiento`, comprobado que falla sin el cambio). Y la tecla I hace lo de «Aislar» y, con una pieza ya
aislada, «Mostrar todo» (en las etiquetas de los dos botones y en la lista de teclas de Vista; smoke
`entrena-3d-teclas`).

### «Hueso» sin huesos y arrastrar donde estaría la pierna (2026-12-05)

Con los huesos quitados en Tejidos (y ninguna pieza aislada, que los pone de fondo), «Hueso» del movimiento queda en
gris: no hay nada que cambiar. Y con solo algunos tejidos a la vista (p. ej. nervios y vasos), para flexionar había
que acertar en una vena o una arteria: ahora, si bajo el dedo no hay nada visible, `cogerHueso` prueba la piel y la
tibia aunque estén quitadas, así que la pierna se coge por donde estaría; por el muslo sigue girando la vista
(usuario, 2026-12-05). Smoke `entrena-3d-movimiento`, comprobado que falla sin el cambio.

### «Relacionado» con la tecla R y manteniendo pulsado (2026-12-05)

El usuario propuso abrir «Relacionado» manteniendo pulsado en el móvil o con el botón derecho en el ordenador. El
botón derecho ya mueve la vista, así que en el ordenador va la tecla R (como H e I; en la etiqueta del enlace y en la
lista de teclas de Vista) y en el móvil mantener pulsada una pieza 550 ms (`PULSACION_LARGA_MS`) la elige y abre su
«Relacionado», con una vibración corta donde la haya; se cancela al mover el dedo, con un segundo dedo o al
levantarlo antes. Es un atajo: el enlace de la ficha sigue igual. El lienzo ya no abre el menú contextual del
navegador. Smoke `entrena-3d` (pulsación larga con toques reales por CDP) y `entrena-3d-teclas` (R).

### El pliegue ya no mete la cápsula en los cóndilos ni los músculos en el hueso (usuario, 2026-12-06; revisado por él en el móvil)

El usuario veía la cápsula articular atravesando los cóndilos femorales al flexionar. Medido con
`tools/modelo-3d/medir-flexion.mjs` (`docs/entrena-3d-medicion-flexion.md`, H9): lo hacía el pliegue del hueco
poplíteo, que empuja hacia su plano sin saber dónde están los huesos. Los tests de «nada atraviesa la tibia» cuentan
sin pliegue y daban 0. Dos cambios, los dos en el visor (el `.glb` no cambia):

- **Lo articular hondo no se pliega** (`HONDAS_SIN_PLIEGUE`, `entrena-3d.js`, igual que `TUBOS_SIN_PLIEGUE`): cápsula,
  LCM profundo, ligamentos poplíteos arqueado y oblicuo, popliteofibular, plica medial, grasa de Hoffa, ligamento
  meniscopatelar, los dos retináculos y las bursas del semimembranoso y de los gemelos. Van pegados al hueso, por
  dentro de los músculos.
- **Lo demás se pliega hasta su tope** (`modelos/rodilla-pliegue.json`, 104 KB, un byte por vértice): la mayor
  fracción del pliegue, en octavos y con un octavo de holgura, con la que ese vértice no queda dentro del fémur, la
  tibia, el peroné ni un menisco, ni a menos de 0,5 mm de ellos, a ningún ángulo de 35 a 140°. Las capas de encima
  heredan el tope de lo que tienen debajo a menos de 20 mm (subiendo en línea recta hasta el pliegue entero), para
  plegarse igual. El visor lo aplica a través de `aRotula` (el sombreador ya multiplica el pliegue por `1 − aRotula`),
  así que el sombreador no cambia. Lo escribe la propia herramienta de medida, leyendo la geometría del visor:
  `node tools/modelo-3d/medir-flexion.mjs --salida <carpeta> --tope modelos/rodilla-pliegue.json` (14 s). Va en el
  orden de los vértices del `.glb` publicado y guarda su SHA-256: **tras reexportar el modelo hay que volver a
  generarlo** (el test unitario falla si no). Si el archivo falta, el pliegue va entero.

Vértices nuevos dentro del hueso (respecto al reposo), antes → después, a 46 / 60 / 92 / 120 / 140°:

| | Antes | Después |
|---|---|---|
| Cápsula en el fémur | 348 / 361 / 371 / 377 / 439 | 0 / 1 / 5 / 7 / 10 |
| Cápsula en la tibia | 1 / 5 / 9 / 82 / 151 | 1 / 5 / 11 / 14 / 11 |
| LCM profundo en el fémur | 24 / 22 / 15 / 8 / 4 | 0 |
| Semimembranoso en el fémur | 1 / 1 / 81 / 83 / 98 | 0 / 1 / 0 / 0 / 0 |
| Gemelo medial en la tibia | 0 / 0 / 0 / 83 / 205 | 0 |
| Gemelo lateral, plantar y poplíteo en la tibia (140°) | 102, 153 y 98 | 0 |
| Gemelo medial en el menisco medial | 0 / 0 / 2 / 63 / 44 | 0 |
| Safena menor en la tibia (140°) | 155 | 0 |
| Sóleo y peroneo largo en el peroné (140°) | 131 y 70 | 0 |
| Todo lo que entra en un hueso o un menisco | 815 / 912 / 1230 / 2170 / 5973 | 157 / 267 / 441 / 776 / 2038 |

Lo que queda dentro del hueso no es del pliegue (pesos o formas): la geniculada media en el menisco lateral (823 a
140°), la geniculada superior medial y el tendón del cuádriceps en el fémur (138 y 128), los ligamentos poplíteos en
la tibia, la grasa subcutánea en la tibia (59) y los gemelos en el cóndilo al final (24 y 21 a 140°).

**Precio, medido:** donde el tope frena el pliegue, muslo y pierna vuelven a cruzarse por dentro. Los pares que no
son de hueso suben poco hasta 92° (4150 → 4445 vértices) y más a 140° (11 030 → 14 935); los gemelos tienen más triángulos
vueltos (medial 481 → 721 y lateral 397 → 571 a 140°) y asoman algo más por la fascia crural (gemelo medial +60 a
+160 mm² según el ángulo, sumadas doce vistas), aunque el total que asoma por la fascia baja o queda igual (92°: 4304
→ 3879 mm²; 140°: 2599 → 2313) y los huecos por los que se ve lo de debajo se reducen (140°: 434 → 266 mm²). Con la
piel puesta no cambia nada medible; la piel vuelta sube un 5 % (313 → 330 a 140°) y «Pegado al hueso» no cambia.

Probado y descartado: el tope sin llevarlo a las capas de encima (los gemelos salían por la fascia crural, +250 a
+380 mm², y la grasa por la piel a 60–92°, +100 mm²); llevarlo a 30 mm en vez de 20 (asoma algo menos por la fascia,
pero la piel vuelta sube un 17 %).

### Vasos poplíteos sin aplanarse en la flexión (2026-12-05)

El usuario vio la arteria poplítea aplanada como una cinta a 123° (y la vena igual). No era un aplanado del corte: con
la piel lineal, un tramo del tubo iba con el fémur y el siguiente con la tibia (los pesos del paso 4e suben a
saltos), y entre ellos se doblaba sobre sí mismo detrás del cóndilo. Los vasos poplíteos van por dentro del doblez:
al flexionar, muslo y pantorrilla se juntan detrás de la rodilla y al tubo le sobra largo. Se probó (y se descartó):
un sigma de suavizado mayor solo para ellos (20–30 mm: la vena peor) y una rampa de fracción de tibia por altura
(30–40 mm: el lazo seguía y a 140° la tibia los cortaba). Lo que funciona son formas intermedias como las de los
tendones (`envolventes.mjs`), con un modo nuevo, `completo: true` (`data/modelo3d.js`: arteria 50 a −50 mm, vena 50 a
−40 mm, su largo por debajo del eje): el tramo libre sigue una curva de Hermite del final de lo que va con el fémur al
principio de lo que va con la tibia, con sus direcciones de reposo (puede acortarse; una línea que guarda su largo
solo podía hacer un lazo), sin ajustarse a fascias ni piel (van hondos y el pliegue del visor ya no los toca) y
fuera del hueso como siempre; una forma cada 20° de 20 a 140°, todas usadas, en el juego «flexion» y sin juego
«aislado» (el visor usa «flexion» también aislados). Triángulos dados la vuelta frente a la piel lineal, vena: 80°
14→2, 100° 103→12, 120° 185→14; arteria: 100° 55→6, 120° 97→8; a 140° no mejoran por la cuenta (el hueco detrás de
la rodilla casi se cierra), pero en capturas el tubo ya no se pliega. Modelo 1,42 → 1,47 MB. Unit tests de formas y
smoke `entrena-3d-movimiento` (a 30°, mitad la forma de 20° y mitad la de 40°). Pendiente de revisión del usuario.

### Colaterales con su forma anatómica en el movimiento (2026-12-05)

El usuario pidió ligamentos con aspecto más anatómico sin perder la mecánica. En el movimiento, los cuatro ligamentos
con curva medida (LCA, LCP, LCM superficial y LLE) se veían como cilindros entre sus inserciones, coloreados por su
alargamiento. Mostrar su malla de Z-Anatomy con la piel lineal no sirve: a 120–140° el LLE se abría en abanico.
`formaLigamento()` (`entrena-3d.js`) lleva la malla a lo largo de la recta del tubo: cada vértice guarda su t sobre la
recta de reposo entre inserciones y su separación de ella; en la pose va al mismo t de la recta posada (se estira con
ella) con la separación girada del giro de un hueso al del otro, repartido por t, y alineada con la recta. El tubo
sigue midiendo el largo, dando el color y recibiendo los toques, sin pintarse. Solo los colaterales (`LIG_MALLA`): los
cruzados de Z-Anatomy son curvos, con un gancho en el fémur, y siguiendo la recta hacían una S a 60–140°; tienen su
propio método desde el 2026-12-06 (abajo, «Cruzados con su forma anatómica en el movimiento»). Smoke
`entrena-3d-movimiento` (forma con el magenta de elegido, tubo sin pintar). Pendiente de revisión del usuario.

### Cruzados con su forma anatómica en el movimiento (usuario, 2026-12-06; pendiente de su revisión)

El usuario preguntó si los cruzados podían tener en el movimiento el mismo diseño que fuera de él. Probado antes, con
capturas a 0–140°: (1) el método de los colaterales los retorcía (el gancho del LCA hacía un rizo junto al fémur);
(2) la malla con la piel del modelo, tal cual, se arrugaba desde 60°. Medido: la línea central de cada cruzado se aparta
hasta 9 mm (LCA) y 7 mm (LCP) de la recta entre sus centros de inserción.

`formaCruzado()` (`entrena-3d.js`, `LIG_CURVOS`): cada vértice guarda su t sobre esa recta y su separación de la línea
central de reposo (la media de los vértices en 14 franjas de t, suavizada). En la pose la línea central es una curva
de Hermite entre sus extremos, cada uno movido con su hueso y con su tangente girada con él, más lo que la línea de
reposo se apartaba de su propia Hermite (así en reposo sale idéntica); la separación de cada vértice gira del giro del
fémur al de la tibia, repartido por t, y se alinea con la tangente de la curva. Los extremos van rígidos con su hueso
(el gancho femoral incluido) y el LCA se retuerce al flexionar porque la tibia gira respecto al fémur. Igual que en los
colaterales, el tubo sigue midiendo, dando el color (Kono 2020) y recibiendo los toques, sin pintarse; la forma es
ilustrativa (una banda lisa, sin fascículos).

- **Escala de las tangentes de los extremos**: probadas 0,3, 0,6 y 1 (× la distancia entre extremos). Se queda 1: es la
  que menos los mete en el hueso (abajo); con menos, el tramo medio queda algo más recto pero el LCA entra en la tibia.
- **Dentro del hueso** (`caja.formaDentro()`, prueba: vértices de muestra dentro del fémur y la tibia, rayo y paridad).
  En reposo ya hay ~20 por hueso: las huellas de inserción, que Z-Anatomy dibuja metidas en él. Al flexionar, el LCA no
  pasa de lo de reposo; el LCP mete como mucho 18 más en la tibia (de ~210 de muestra), donde se apoya en su borde
  posterior. En el Lachman y el cajón posterior, nada más de lo de reposo. Smoke: como mucho 25 más a 60 y 140°.
- **Entre ellos**: se tocan (distancia mínima 0,2–0,7 mm hasta 80°, 4–7 mm a 120–140°), como en la rodilla real, donde
  se cruzan en contacto.



### Cruzados que se superponían (usuario, 2026-12-06, con captura a 73°; pendiente de su revisión)

Con la forma anatómica en el movimiento, LCA y LCP se metían el uno en el otro de 30 a 80° (hasta 16 vértices de
muestra de uno dentro del otro, frente a 3–5 en reposo, donde ya se tocan). `separarCruzados()` (`entrena-3d.js`):
antes de construir las dos formas, se apartan donde se meten; repartido a lo largo del ligamento (gaussiana de 3
muestras), nada en los extremos (van con su hueso), hasta 12 pasadas.

Segunda versión (usuario, 2026-12-06, con captura a 46°: «sigue superponiéndose»). La primera medía cada sección con
un radio medio (la mediana de sus vértices) y dejaba el solape que la malla ya traía en reposo; la prueba solo miraba
40, 60 y 80°, y a 46° quedaban 8 y 12 vértices de uno dentro del otro: el borde ancho del LCP, que un radio medio no
alcanza. Ahora, para cada par de secciones, cuenta hasta dónde llega cada una hacia la otra (el vértice de la sección
más adelantado en esa dirección, con la sección girada como se pinta, `girosSeccion()`), más medio milímetro de margen
(`MARGEN_CRUCE`), y no tolera solape en reposo. El LCA se aparta el doble que el LCP (`REPARTO_LCA = 2`): a partes
iguales, el LCP baja hacia la tibia a 40° (24 vértices de muestra más dentro de ella que en reposo); con el triple, el
LCA sube hacia el fémur a 60° (14 más); con el doble, 22 y 9.

Queda: ningún vértice de muestra de uno dentro del otro en ningún ángulo de 0 a 140° (también en reposo, que antes
tenía 3–5). Unos 3 ms por movimiento del deslizador en un ordenador. Prueba `caja.formaEnForma()`; smoke
`entrena-3d-movimiento`: como mucho 1 de uno dentro del otro a 0, 30, 40, 46, 50, 55, 60, 70 y 80°.

### Cruzados sin salto entre 43 y 45°: calculados fuera del visor, ángulo a ángulo (usuario, 2026-12-06; revisado por él en el móvil, en la flexión y en los tests)

El usuario veía que los cruzados «saltaban de forma» entre 39 y 49°. Medido
(`docs/entrena-3d-medicion-flexion.md`): de 43 a 44° un vértice del LCA se movía 6,8 mm y uno del LCP 3,4, cuando lo
normal es 0,5 y 0,8 mm por grado. `separarCruzados()` resolvía cada ángulo desde cero y ahí cambiaba de solución: la
curva sin separar del LCA atraviesa la del LCP hacia esos grados, y a partir de ahí el visor lo dejaba al otro lado
(las rectas entre inserciones no se cruzan nunca: entre 8,9 y 13,1 mm de 0 a 140°, siempre del mismo lado).

- **`tools/modelo-3d/cruzados.mjs`** abre el visor real en Chromium y recorre la flexión de 0 a 140°, grado a grado.
  Cada ángulo parte de lo apartado en el anterior (aflojado un 10 %, para que no se quede puesto si deja de hacer
  falta) y el propio `separarCruzados()` del visor termina de quitar el solape; así el LCA rodea siempre al LCP por
  el mismo lado que en reposo. Después saca del hueso lo que al rodearlo queda dentro del fémur o la tibia (sin contar
  las huellas de inserción, que ya lo están en reposo): empuja cada sección hacia su línea central, 0,3 mm por vuelta
  y repartido a lo largo, hasta 8 vueltas, volviendo a separar tras cada una, y se queda la vuelta con menos dentro.
- **`modelos/rodilla-cruzados.json`** (46 KB): cada 2°, cuánto se aparta cada uno de los 41 puntos de la línea central
  de cada cruzado de su curva sin separar, en centésimas de milímetro. Lleva el SHA-256 del `.glb` (test).
- **El visor** (`entrena-3d.js`, `cruzadoGuardado()`): en la flexión mezcla los dos ángulos vecinos del archivo y no
  vuelve a separar; la forma se sigue construyendo como antes (`formaCruzado()`). En los tests (Lachman, cajones,
  valgo y varo, rotaciones) parte de lo guardado para su flexión de base y termina de separar en el visor, así que al
  entrar en un test los cruzados están como en la flexión a ese ángulo. Sin el archivo, calcula como antes.

Medido antes → después (guion, grado a grado, y `medir-flexion.mjs`):

| | Antes | Después |
|---|---|---|
| Mayor movimiento de un vértice en un grado, LCA | 6,8 mm (43→44°); 4 pasos de más de 1 mm | **0,9 mm** (101→102°); ninguno de más de 1 mm |
| Ídem, LCP | 3,4 mm (43→44°) | **0,8 mm** |
| Uno dentro del otro, 0–140° | 0 | 0 |
| Vértices de muestra dentro de hueso, lo peor de 0 a 140° (nuevos respecto al reposo) | LCA en fémur 9, en tibia 3; LCP en tibia 23 | LCA 0 y 0; **LCP en tibia 2** |
| Todos los vértices, a 46 / 60 / 92 / 120 / 140°: LCP en tibia | 33 / 32 / 21 / 7 / 2 (hasta 2,8 mm) | 0 / 0 / 0 / 1 / 1 |
| Ídem, LCA en fémur | 11 / 23 / 0 / 0 / 5 (hasta 3,0 mm) | 0 / 1 / 1 / 3 / 2 (hasta 1,2 mm) |
| Todos los pares con un cruzado (cápsula, poplíteos, meniscotibiales…), vértices nuevos a 30 / 60 / 92 / 140° | 62 / 128 / 124 / 219 | 12 / 35 / 70 / 173 |

Lo demás del modelo no cambia (ningún otro par de la medición se mueve). Precio y límites:

- Para seguir del mismo lado, el LCA se aparta de su curva sin separar hasta **10,2 mm a 140°** (5,1 a 60°) y el LCP
  hasta 5,9; antes, 6,1 y 3,3 como mucho y nada desde 110°, pero porque lo había atravesado. En las capturas a 60, 100
  y 140° la forma se ve igual de lisa que antes.
- Una primera variante sin apartar del hueso quitaba el salto pero metía el LCA en el fémur a 120–140° (14 y 24
  vértices, hasta 4,6 mm): por eso el segundo paso del guion.
- Solo cubre la flexión. En los tests el visor sigue calculando, partiendo de lo guardado; ahí no se han visto saltos
  y no se han medido grado a grado.
- **Volver a lanzar el guion** (`node tools/modelo-3d/cruzados.mjs`, unos 2 min) si cambian `rodilla.glb`, las
  inserciones, el eje o los acoplamientos de la flexión, o `separarCruzados()`. En particular, si se decide H15
  (rodadura del fémur o separar la tibia), la pose de la tibia cambia y hay que regenerarlo.
- Pruebas: unitaria «los cruzados de la flexión salen del archivo…» (archivo del `.glb` de hoy, extremos sin apartar,
  cambio entre ángulos guardados ≤ 1 mm; hoy 0,73 el LCA y 0,33 el LCP). El tope de esa prueba se fijó con la variante
  definitiva; con la primera (sin apartar del hueso) eran 0,37 y 0,17.

### Los isquiotibiales giran con su fascia (usuario, 2026-12-06, captura a 109°; revisado por el usuario en el móvil)

El usuario veía el semitendinoso y el semimembranoso en rojo vivo por encima de la fascia, por detrás y por dentro del
muslo. Medido (`docs/entrena-3d-medicion-flexion.md`, H4): de 30 a 120°, hasta 13 cm² a 60° desde atrás. No lo hacía
el pliegue sino los pesos: en el paso 4e de `ajustes.mjs` («nada atraviesa la tibia») las fascias reciben el campo de
pesos de lo que tienen debajo, pero los tres músculos con formas de flexión se repartían solo dentro de su pieza
(«con el campo, el semimembranoso volvía a hacer el codo»). La fascia giraba con la tibia más que el músculo que
tapa, y el músculo la cruzaba. Es lo mismo que ya pasó en el paso 4 con el campo de los gemelos.

**Qué cambia (paso 4e de `tools/modelo-3d/ajustes.mjs`):**

- `CAMPO_4E_TAMBIEN = ['semimembranoso', 'semitendinoso']`: a estos dos les llega también el campo, además de su
  reparto propio. No aportan fuentes al campo, así que lo de alrededor no cambia.
- `SIGUE_FASCIA` (sigma 10 mm; solo el semitendinoso): cada vértice sube, como mínimo, a la fracción de tibia de las
  fascias de alrededor. De 5 a 7 cm por debajo del eje, hacia la pata de ganso, la fascia va pegada a la tibia y el
  semitendinoso se quedaba atrás aun con el campo (0,41 frente a 0,49; 0,57 frente a 0,70) y seguía asomando a
  46–60° (184 mm² desde atrás). Al semimembranoso no se le aplica: con el campo ya no asoma, y con este suelo volvía
  a hacer el codo (72 triángulos vueltos a 60° con la piel lineal, frente a 49).
- El freno del fémur del propio 4e sigue actuando sobre lo que el reparto sube de más.

**Formas (`envolventes.mjs`, `data/modelo3d.js`):** con los pesos nuevos la piel lineal del semimembranoso daría 49
triángulos vueltos a 60° (tope de la prueba, 40). Sus formas de «flexion», que estaban vacías desde el paso 4, vuelven
a usarse de 30 a 70° con el tramo libre 15/−50 (antes 20/−50): 9 / 13 / 30 triángulos vueltos a 23 / 36 / 60° (antes
16 / 19 / 38). El semitendinoso se queda sin formas de «flexion» (todas vacías): la única que mejoraba, la de 60°,
ahorraba 2 triángulos y asomaba 180 mm² por la fascia, porque dobla el tramo de otra manera que ella; de ahí
`AHORRO_MIN = 5` (un tramo de ángulos con forma solo se usa si ahorra al menos 5 triángulos en total; al bíceps corto
no le cambia nada). Las formas «aislado» de los dos se recalculan con los pesos nuevos; triángulos vueltos aislado,
publicado → ahora: semimembranoso a 60 / 90 / 120 / 140°, 23 / 56 / 205 / 303 → 21 / 66 / 240 / 328; semitendinoso,
16 / 63 / 240 / 270 → 14 / 51 / 225 / 258.

**Cómo se publicó, sin Blender en el resultado.** Reexportar desde Z-Anatomy (`exportar.py`, unos 10 min con git y
`pip install bpy==5.2.5`) funciona, pero ya no reproduce el `.glb` publicado byte a byte: mismas posiciones y pesos
en 74 de las 90 piezas; la grasa poplítea y la plica salen con 25 y 37 vértices más y 14 vasos difieren en sus tapas
huecas. Para no cambiar nada más que lo pedido:

```
# 1. exportar.py deja /tmp/tmp*/rodilla-sin-comprimir.glb; sobre él, los ajustes con el cambio (5,5 min)
node tools/modelo-3d/ajustes.mjs /tmp/tmp*/rodilla-sin-comprimir.glb ajustada.glb
# 2. el modelo publicado, descomprimido, con solo los pesos de esas dos piezas
node tools/modelo-3d/descomprimir.mjs modelos/rodilla.glb plano.glb
node tools/modelo-3d/trasplantar-pesos.mjs plano.glb ajustada.glb plano2.glb semimembranoso,semitendinoso
# 3. sus formas, comprimir, tope del pliegue y cruzados
node tools/modelo-3d/envolventes.mjs plano2.glb formas.glb --solo semimembranoso,semitendinoso
node tools/modelo-3d/comprimir.mjs formas.glb modelos/rodilla.glb
node tools/modelo-3d/medir-flexion.mjs --salida <carpeta fuera del repo> --tope modelos/rodilla-pliegue.json
node tools/modelo-3d/cruzados.mjs
```

`trasplantar-pesos.mjs` (nuevo) casa cada vértice por su posición (a menos de 20 µm) y los huesos por nombre, y
falla si alguno no tiene par. Controles: con `ajustes.mjs` sin cambiar, no cambia ningún vértice de las piezas
comparables; con el cambio, solo los de los dos músculos (1458 de 2419 y 532 de 1099); y el `ajustes.mjs` que queda
en el repo reproduce exactamente los pesos publicados. `envolventes.mjs --solo` deja las formas de las demás piezas
como están (los vasos ya van huecos y no se podían recalcular sobre el publicado). El `.glb` pasa de 1,48 a 1,45 MB.
Los cruzados regenerados son idénticos salvo la huella del `.glb`.

**Medido antes y después** (tabla completa en `docs/entrena-3d-medicion-flexion.md`, «Arreglos hechos», paso 3):
semimembranoso + semitendinoso por delante de la fascia, desde atrás, 464 + 819 mm² a 60° → 0 + 25; desde
posteromedial, 322 + 720 a 92° → 0 + 38 y 232 + 281 a 120° → 4 + 36; desde medial, 0 a todos los ángulos. Todo lo
que asoma sin piel, sumadas las 12 vistas, a 60°: 5344 → 929 mm².

**Precio:** el semimembranoso se da más la vuelta al final de la flexión (triángulos vueltos 121 / 198 / 271 → 142 /
244 / 347 a 92 / 120 / 140°); los dos músculos se cruzan más entre sí por dentro (semitendinoso dentro del
semimembranoso, 63 / 93 / 145 → 178 / 304 / 346 vértices); a 140° el semimembranoso roza el aductor mayor (35
vértices); el gemelo medial asoma algo más por la fascia (hasta +28 mm² en una vista) y «Pegado al hueso» pasa de
6,6 a 6,8 % (p10 0,89 → 0,88). No cambian la piel, lo que se ve con piel, la cápsula, los cruzados ni los huesos.

**Límites.** Queda semitendinoso a la vista: 25–29 mm² a 60° desde atrás y 36–38 mm² a 92–120° desde posteromedial.
109°, el ángulo de la captura del usuario, no se midió (sí 92 y 120°). En los tests (Lachman, cajones, rotaciones)
los dos músculos siguen a la tibia con los pesos nuevos y no se ha medido si asoman. Probado y descartado: la opción
(a) del plan, formas con la condición absoluta bajo la fascia (sin el pliegue del visor las fascias del hueco
poplíteo se hunden 10–40 mm con la piel lineal, y empujar el músculo bajo ellas vértice a vértice lo arrugaba: 630
triángulos vueltos a 120° frente a 205).

**Pruebas.** Unitaria nueva: «el semimembranoso y el semitendinoso giran con la fascia que los tapa» (junto a la
fascia, casi ningún vértice lleva más de 0,1 menos de fracción de tibia que ella: 55 de 702 y 6 de 386; antes, 167 y
107). La del codo pasa con sus topes de siempre. La de «nada se mete en el hueso» mira ahora **todos** los vértices
(miraba uno de cada tres, y su resultado dependía del orden en que gltfpack los deja): salió un vértice del extensor
largo de los dedos dentro de la tibia, 95 mm por debajo de la interlínea, que **ya estaba en el modelo publicado** y
queda anotado en la prueba como conocido; se quita con el paso 7a de `ajustes.mjs` en un reexportado. `node
tests/unit.js`: 971 de 971; humo `entrena-3d`, `-inicio`, `-teclas`, `-movimiento`, `-juego` y `-tests`.

### Los dos bíceps giran con su fascia (usuario, 2026-12-06, tras el paso 3; revisado por el usuario en el móvil (2026-12-07))

Tras dar por buenos los isquiotibiales mediales, el usuario: «ahora se nota el bíceps femoral al flexionar» (captura
posterolateral en flexión profunda: una franja roja junto al pliegue, a través de la fascia). Era H5 de la medición:
a 120°, desde posterolateral, 509 mm² de bíceps corto y 209 de bíceps largo por delante de la fascia.

**Causa, medida.** La misma que en H4, con un matiz por cabeza:

- *Bíceps corto:* es el tercer músculo con formas de flexión y, como los otros dos antes del paso 3, se repartía solo
  dentro de su pieza en el paso 4e de `ajustes.mjs`; la fascia de encima va con el campo. Junto a la fascia, 100 de
  sus 183 vértices llevaban más de 0,05 menos de fracción de tibia que ella.
- *Bíceps largo:* ya recibía el campo (no tiene reparto propio), y aun así llevaba 0,03–0,04 menos de tibia que la
  fascia de 10 a 30 mm por debajo del eje (0,24 / 0,33 / 0,53 frente a 0,27 / 0,37 / 0,57): a 120° eso son varios
  milímetros, más que los 1,5 mm que lo separan de ella. Además, al retirarse el corto queda a la vista el largo que
  tenía detrás: arreglar solo el corto dejaba 497 mm² de largo en esa vista.

**Qué cambia (paso 4e de `tools/modelo-3d/ajustes.mjs`):**

- `CAMPO_4E_TAMBIEN` suma `biceps_corto`: le llega el campo, además de su reparto propio.
- `SIGUE_FASCIA.piezas` suma `biceps_corto` y `biceps_largo`: no giran menos que la fascia de alrededor. El suelo vale
  ahora también para piezas sin reparto propio (el largo).
- `SIGUE_FASCIA.cerca = { piezas: los dos bíceps, lleno: 8, nada: 20 }`: en ellos el suelo solo cuenta entero hasta 8 mm
  de un vértice de fascia y se apaga a los 20. Sin esto, la cara honda del bíceps largo (a 20–30 mm de la fascia)
  subía con ella y se metía en la grasa poplítea: 199 vértices y 1,8 mm ya a 30°, 6,6 mm a 140°. El semitendinoso
  sigue como en el paso 3 (sin `cerca`): sus pesos no cambian.

**Formas.** Con los pesos nuevos la piel lineal del bíceps corto se da la vuelta menos que antes sus formas (25
triángulos a 80° frente a 62), así que `envolventes.mjs` deja vacías todas sus formas de «flexion» (como las del
semitendinoso): con todo a la vista va con la piel lineal. Las «aislado» de los dos se recalculan. El `.glb` pasa de
1,45 a 1,44 MB. Publicado como en el paso 3 (reexportar, `ajustes.mjs`, `trasplantar-pesos.mjs` con
`biceps_corto,biceps_largo`, `envolventes.mjs --solo`, `comprimir.mjs`, tope del pliegue y cruzados); controles: con
el `ajustes.mjs` de antes el trasplante no cambia ningún vértice de los cuatro isquiotibiales, y con el nuevo solo
cambian los dos bíceps (640 de 1071 y 506 de 1835).

**Medido antes y después** (bíceps corto + largo por delante de la fascia, mm²; tabla completa en
`docs/entrena-3d-medicion-flexion.md`, «Arreglos hechos», paso 4): desde posterolateral, 47 + 65 a 92° → 0 + 43; 509 +
209 a 120° → 7 + 254; 243 + 218 a 140° → 65 + 99. Todo lo que asoma por la fascia, sumadas las 12 vistas, a 92 / 120 /
140°: 927 / 1773 / 1566 → 767 / 1145 / 1276 mm². De paso, las dos cabezas dejan de cruzarse entre sí (181 vértices del
largo dentro del corto a 30° → 5; 260 a 120° → 103) y entran menos en la grasa subcutánea a 120–140°.

**Precio:** el bíceps corto se da más la vuelta al final (triángulos vueltos 43 / 97 / 178 → 47 / 136 / 236 a 92 / 120
/ 140°; el largo, menos: 102 / 226 / 371 → 89 / 198 / 326); la arteria geniculada superior lateral queda dentro del
bíceps corto en flexión (0 → 74 / 109 / 85 vértices a 92 / 120 / 140°) y asoma algo más (7 → 27 mm² a
120°); la bolsa del gemelo lateral entra en el corto (hasta 46 vértices); el nervio tibial se ve algo más desde
lateral (9 → 25 mm² a 120°, 11 → 34 a 140°); «Pegado al hueso», 6,8 → 6,9 %. No cambian la piel, lo que se ve con piel,
la grasa poplítea, los cruzados ni lo que entra en hueso.

**Límites.** Queda bíceps largo a la vista: unos 250 mm² a 120° desde posterolateral, ya no como una franja sino como
motas junto al pliegue (algo más de la mitad se ve también sin el pliegue del visor: es de los pesos; el resto lo
hace el pliegue). La captura del usuario no lleva ángulo; se midieron 92, 120 y 140°. En los tests no se ha medido.

**Probado y descartado** (cada variante, con su medición completa): solo el campo para el corto (quedaban 88 + 419
mm² a 120°); campo y suelo solo para el corto (0 + 497: el largo, al descubierto); el suelo sin `cerca` (247 mm², pero
el largo dentro de la grasa poplítea hasta 6,6 mm); añadir la cintilla a las fascias del suelo (383 mm²); que además
no giren *más* que la fascia, «igualar» (479 mm² con sigma 10, 333 con 6: asoma el doble); sigma 6 en vez de 10, con
o sin `cerca` (243 y 244 mm² a 120°, pero 290–299 triángulos vueltos en el corto a 140° frente a 236).

**Pruebas.** La unitaria del paso 3 se amplía a los dos bíceps («los isquiotibiales… giran con la fascia que los
tapa»): junto a la fascia, con un margen de 0,05, bíceps corto 100 de 183 → dentro del tope de 20, y largo 51 de 541 →
dentro del tope de 30. `node tests/unit.js`: 971 de 971; humo `entrena-3d`, `-inicio`, `-teclas`, `-movimiento`,
`-juego` y `-tests`.

### El colateral medial rodea el hueso (usuario, 2026-12-06, capturas a 51 y 129°; revisado por el usuario en el móvil (2026-12-07))

El usuario, con las capas articulares a la vista y el hueso opaco: a partir de unos 51° la porción profunda del LCM
«pasa de repente por delante» de la superficial, y a 129° el LCM «atraviesa la tibia».

**Causa.** En el movimiento, el visor pinta el LCM superficial con su forma anatómica a lo largo de la **recta** entre
sus inserciones (`formaLigamento`): su extremo femoral gira con esa recta (más de 100° al final de la flexión) y la
banda corta el cóndilo medial y el borde de la tibia. La porción profunda va con la piel del modelo, pegada a la
cápsula; la que se hundía era la superficial, y por eso la profunda quedaba «delante». Medido por tramo de la banda
(lo que queda por dentro de cada pieza, de más que en reposo): fémur hasta 3,5 mm, tibia 1,5 mm y porción profunda
4,0 mm en la flexión; en los tests, hasta 5,6 mm de tibia (cajón posterior) y 4,5 (rotación a 90°).

**Qué cambia.** Como los cruzados, se calcula fuera del visor: `tools/modelo-3d/colateral.mjs` abre el visor real y,
en cada valor de cada movimiento (la flexión grado a grado; cada test en 16 pasos de su recorrido: Lachman, cajones,
valgo a 0 y 30°, varo, rotaciones, deslizamiento de la rótula), mide por cada uno de 25 tramos de la banda cuánto le
falta para quedar por fuera del fémur, la tibia, el menisco medial y la porción profunda (desde 30 mm por fuera de
cada vértice, hacia dentro, la primera superficie). Lo que pasa de lo que ya tenía en reposo con esa pieza (las
huellas de inserción) es lo que el tramo se aparta hacia fuera —hacia medial, perpendicular a la recta—, con 0,3 mm
de margen, alisado a lo largo de la banda y entre valores vecinos sin bajar nunca de lo necesario. Queda en
`modelos/rodilla-colateral.json` (20 KB, centésimas de mm); el visor solo lo lee e interpola (`colateralAparta()`).
Sin archivo, la banda va recta, como antes. No cambian el `.glb`, el tubo que mide el ligamento, su color ni su
longitud: es solo la forma que se pinta. Fuera del movimiento el LCM es la malla del modelo, sin cambios.

**Medido antes → después** (`node tools/modelo-3d/colateral.mjs --comprobar`, lo peor de cada recorrido, mm por dentro
de fémur / tibia / menisco medial / porción profunda de más que en reposo): flexión 3,5 / 1,5 / 0 / 4,0 → 0 / 0 / 0 / 0;
Lachman 0 / 2,2 / 0 / 0,5 → 0; cajón anterior 2,0 / 3,8 / 0 / 2,5 → 0; cajón posterior 2,5 / 5,6 / 0 / 3,1 → 0; valgo a
0° 0 / 2,4 / 0 / 0,5 → 0; valgo a 30° 0,5 / 3,8 / 0 / 1,6 → 0; varo a 30° 0,3 / 2,5 / 0 / 2,2 → 0; rotación a 90° 4,0 /
4,5 / 0 / 2,7 → 0,2 / 0 / 0 / 0; rotación a 30° 0,5 / 2,2 / 0 / 1,0 → 0. Con la medición completa de la flexión
(vértices nuevos dentro, a 30 / 46 / 60 / 92 / 120 / 140°): LCM superficial en el fémur 8 / 14 / 24 / 40 / 41 / 43 → 0;
en la tibia 0 / 1 / 5 / 10 / 14 / 16 → 0; en la porción profunda 12 / 19 / 10 / 1 / 1 / 3 → 1 / 0 / 0 / 0 / 0 / 0. El mayor
movimiento de un vértice de la banda en un grado no cambia (1,13 mm, el de su extremo tibial al girar).

**Precio.** La banda se aparta como mucho 4,3 mm en la flexión (5,9 en el cajón posterior) y **sus extremos también**
(el femoral hasta 4,1 mm al final de la flexión): en vez de hundirse en el epicóndilo, la inserción queda algo
separada de él. (Arreglado después: «La inserción femoral del colateral medial queda pegada al epicóndilo», abajo.) Al ir más por fuera roza más lo que le pasa por encima: grácil (8–12 vértices → 23–37, hasta 2,3
mm), sartorio desde 90° (hasta 28 vértices, 1,6 mm), semimembranoso (35 → 50 a 92°) y retináculo medial (hasta 19,
0,4 mm); y en la vista de entrada asoma por la fascia 2–9 mm² a 120–140° desde medial. Nada más cambia en la
medición (piel, lo que se ve con piel, «Pegado al hueso», cruzados).

**Lo que pregunta el usuario sobre la porción profunda («zona púrpura» de su captura a 129°).** En la captura no se
identifica ninguna zona púrpura (se ven el LCM en gris, las bolsas en azul y la cápsula translúcida). Cerrada:
sin incidencia (usuario, 2026-12-07), que dio por buena la revisión sin volver a plantearla. La porción profunda no se ha tocado: va con la piel lineal y sin pliegue, y en la medición no
entra en hueso (1 vértice en el fémur a 140°).

**Probado y descartado.** La primera versión dejaba los extremos sin apartar (una «ventana» del 6 % en cada punta,
para que la inserción se viera unida), guardaba 8 pasos por test y la flexión cada 2°, y toleraba en cada tramo lo
que tenía en reposo con *cualquier* pieza (y no con cada una). Quedaban: la punta tibial 5,6 mm dentro de la tibia
en el cajón posterior y 2,5 en el varo; 0,3–0,8 mm dentro de la porción profunda en la flexión; y 1,1–1,3 mm de
tibia en las rotaciones. Las tres cosas se cambiaron a la vez; no se midió cuánto aporta cada una.

**Pruebas.** Unitaria «el colateral medial rodea el hueso…» (huella del `.glb`, todos los movimientos, siempre hacia
fuera y ≤ 8 mm, sin saltos entre valores guardados, 0 en reposo, el archivo se despliega). Humo
`entrena-3d-movimiento`: con el archivo, a 30, 51, 90, 129 y 140° ningún tramo queda más de 0,5 mm más por dentro de
esas cuatro piezas que en reposo. `node tests/unit.js`: 972 de 972. **Si cambia `rodilla.glb`, las inserciones, la
flexión o los tests de `data/movimientos3d.js`, volver a lanzar `colateral.mjs`** (unos 5 min con su comprobación).

### La inserción femoral del colateral medial queda pegada al epicóndilo (usuario, 2026-12-07, captura a 118°; revisado por el usuario (2026-12-11))

El usuario, tras revisar el cierre en el móvil: al final de la flexión (captura a 118°, vista anterior) la inserción
femoral del LCM superficial queda oblicua y solo toca el cóndilo por un punto, en vez de apoyar con toda su anchura.

**Causa.** Era el precio anotado arriba, y algo más. La banda se pintaba a lo largo de la recta entre inserciones:
toda ella, también su huella femoral, giraba con esa recta (más de 100° al final de la flexión), y además lo apartado
para rodear el cóndilo se aplicaba también al extremo. Medido en los 78 vértices del extremo femoral (hasta el 8 % de
la recta): respecto al fémur se movían 2,8 / 5,4 / 7,9 / 10,3 / 12,0 mm a 30 / 60 / 90 / 118 / 140°, y los tramos que en
reposo tocan el hueso se separaban de él 1,6 / 2,2 / 2,4 / 2,9 / 2,7 mm. En los tests, hasta 9,4 mm de movimiento
(cajón posterior) y 2,8 de separación (rotación a 90°).

**Qué cambia** (`ANCLA_LIG` y `formaLigamento()` en `entrena-3d.js`; solo el LCM superficial, solo su extremo
femoral). Hasta el 6 % de la recta de reposo (3 mm desde el centro de la inserción: 72 vértices, la huella) la banda
va **rígida con el fémur**, exactamente como en reposo. Desde ahí sale en la dirección que tenía en reposo y rodea,
de canto, una polea de 5 mm de radio en el plano que forman esa dirección y la inserción tibial; deja la polea por
la tangente y va recta a la tibia. El estiramiento se reparte en lo que queda de banda. Lo apartado hacia fuera no
se aplica en la huella y entra con una rampa en el 12 % siguiente; `tools/modelo-3d/colateral.mjs` mide ya sobre la
banda curva y repite la medida con lo apartado puesto (hasta 4 repasos), porque en la rampa solo se aplica en parte.
`modelos/rodilla-colateral.json` regenerado (mismo formato y tamaño). No cambian el `.glb`, el tubo que mide el
ligamento, su color, su longitud ni el extremo tibial.

**Medido antes → después.** Huella (72 vértices): se mueve respecto al fémur 12,0 → **0 mm** en toda la flexión y en
los nueve tests; con los 78 vértices de la medida de antes, 12,0 → 0,8 mm (los seis que ya están en la curva). Tramos
que tocan el hueso en reposo: se separan 2,9 → **0 mm** en la flexión y ≤ 0,1 mm en los tests (2,8 antes).
`colateral.mjs --comprobar`, lo peor de cada recorrido por dentro de fémur / tibia / menisco medial / porción
profunda de más que en reposo: 0 en todos, salvo 0,1 mm de fémur en las dos rotaciones (0,2 antes en la de 90°).
Medición completa (`medir-flexion.mjs --criterio`): **se cumple**, sin subir ningún tope; LCM superficial con 0
vértices nuevos dentro de fémur, tibia y menisco. Lo que roza por encima baja: grácil 23–37 vértices y 2,3 mm → 5–23
y 1,6 mm; sartorio hasta 28 y 1,6 mm → 17 y 1,2 mm; semimembranoso 50 a 92° → 33. Lo que asoma por la fascia sumadas
las 12 vistas, 1152 → 1145 mm² a 120° y 1301 → 1276 a 140°.

**Precio.** (1) Al final de la flexión la banda dibuja un **gancho** junto al epicóndilo: baja 3 mm desde la huella
y gira unos 120° en 5 mm de radio para ir hacia la tibia; con la malla del modelo (pocos vértices a lo largo) la
esquina se ve angulosa. Es lo que pide que la huella no gire; el ligamento real se retuerce ahí. (2) La banda curva,
sin apartar, quedaría más dentro del cóndilo que la recta (6,4 mm frente a 3,5), así que se aparta más: hasta 6,8 mm
en la flexión (4,3 antes) y 6,5 en el cajón posterior (5,9), siempre fuera de la huella. (3) El mayor movimiento de
un vértice de la banda en un grado sube de 1,13 a 1,23 mm (tope 1,3), sin saltos. El extremo tibial sigue como
estaba: gira con la recta y se aparta.

**Probado y descartado.** *Mezclar el giro del fémur con el de la recta según la posición a lo largo de la banda*
(rígida hasta el 6 %, giro completo al 45 %): la banda seguía hacia distal 2 cm y volvía en horquilla, con un lazo
separado del cóndilo. *Polea de 7 mm con el 8 % rígido:* gancho más grande, 8,0 mm apartados (el tope del archivo) y
1,27 mm por grado. Barrido sin apartar a 140° (mm dentro del fémur): recta 3,5; radio 3 / 4 / 5 / 7 mm, 5,4–5,6 /
5,8–6,1 / 6,3–6,4 / 7,5–7,6. *Solo dejar de apartar el extremo* (la «ventana» de la primera versión del paso 2) no
se repitió: la huella seguiría girando con la recta.

**Pruebas.** Unitaria del colateral: los dos primeros tramos (la huella) no se apartan en ningún valor de ningún
movimiento, y el visor lleva el anclaje. Humo `entrena-3d-movimiento`: a 30, 51, 90, 118, 129 y 140° los vértices de
la huella no se mueven de su sitio sobre el fémur (`caja.anclaDesvio()`, menos de 0,05 mm) ni sus tramos se separan
del hueso más de 0,5 mm. `node tests/unit.js`: 983 de 983; humo `entrena-3d*`, las seis secciones. **Si cambia
`ANCLA_LIG`, volver a lanzar `colateral.mjs`.**

### Cartílago articular (usuario, 2026-12-06; paso 3 del plan de cierre; revisado por el usuario en el móvil (2026-12-07))

El usuario pidió añadir el cartílago del fémur (cóndilos y tróclea), de las mesetas tibiales y de la cara posterior
de la rótula. Hecho el 2026-12-07 con `tools/modelo-3d/cartilago.mjs`. Tres piezas nuevas (93 en total):
`cartilago_femur`, `cartilago_tibia` y `cartilago_rotula`, de tipo `cartilago`, en la capa 9 («Huesos y cartílago
articular») y en el sistema «Huesos», cada una con su hueso en `de` y con «(esquemático, dibujado por PhysiQ)» en el
nombre, como la plica, la piel y la grasa.

**Z-Anatomy no lo trae.** Se abrió su `Startup.blend` (commit de 2024-01) y se buscaron todos los objetos con
«cartilage», «articular surface» o «hyaline»: hay cartílagos de la laringe, la nariz, las costillas y el trirradiado, y
de la rodilla solo etiquetas («Superior articular surfaces of tibia», «Articular surface of medial condyle»: líneas
de dos vértices), ninguna malla. Así que lo dibuja PhysiQ.

**Va hacia dentro del hueso, no encima.** Medido antes de dibujar: en el modelo los meniscos tocan el «hueso»
(0,01–0,08 mm de la tibia y 0,04–0,07 mm del fémur) y el compartimento medial está a 0,3–0,7 mm en reposo (el lateral,
a 4,8). No hay sitio para una capa de 3–4 mm entre los dos huesos: la superficie de los huesos de Z-Anatomy en la
rodilla ya es la superficie articular. Cada pieza es por eso la capa de fuera de su hueso: una cáscara cerrada cuya
cara externa va 0,15 mm por fuera del hueso (`EPS_MM`; menos donde el hueso de enfrente llega a acercarse en algún
movimiento, o un menisco en reposo: nunca más del 40 % del hueco, con un suelo de 0,02 mm; sin lo de los meniscos, 3,2 cm² del cartílago tibial quedaban dentro de la cara inferior del menisco lateral) y cuya cara interna va el grosor publicado por
dentro. El hueso no se toca. Con el hueso opaco se ve como su superficie articular, de otro color; aislada, oculto el
hueso o con el hueso translúcido del movimiento, se ve su grosor.

**Qué superficie es articular** no se dibuja a ojo; sale del propio modelo:

- *Tibia:* lo que mira hacia arriba dentro del contorno (envolvente convexa en planta) de cada menisco: el cartílago
  llega hasta la periferia del menisco. Menos lo que queda a menos de 1,5 mm de los cruzados.
- *Rótula:* su cara posterior, menos el cuarto inferior (el vértice, que no es articular: `APICE`, **regla anatómica
  general sin fuente leída en esta sesión**; la grasa de Hoffa del modelo solo toca un punto y no servía de criterio).
- *Fémur:* lo que queda de frente y a menos de 7 mm de la tibia articular o de un menisco (cóndilos) o de la rótula
  articular (tróclea) en algún ángulo de la flexión (0–140° cada 5°, con `poseHuesos()`, el motor del visor), menos
  las inserciones de los cruzados y sin pasar, hacia atrás y arriba, del ángulo del final de la flexión (`FI_MAX`;
  sin ese tope, la bisagra sin rodadura llevaba la meseta hasta la metáfisis posterior y la pintaba de cartílago).

El hueso se parte en aristas de 4 mm como mucho (las del fémur de Z-Anatomy llegan a 9,5 mm), el borde se corta por
donde el criterio cambia de signo (no por las aristas del hueso), se rellenan los agujeros pequeños y se quitan las
islas de menos de 40 mm².

**Grosor: Chen 2022** (Chen E et al., *Front Endocrinol* 13:911893, doi 10.3389/fendo.2022.911893; leído entero en
PMC, PMC9372396): tabla 4, mediana de 24 rodillas sanas (12 mujeres y 12 hombres, 36 ± 9 años), resonancia de 3 T
(DESS 3D), 21 subregiones. En mm:

| | | | |
|---|---|---|---|
| Fémur, cóndilo medial | posterior 1,37 | central 1,35 | anterior 1,59 |
| Fémur, tróclea | medial 1,55 | central 2,01 | lateral 1,68 |
| Fémur, cóndilo lateral | posterior 1,48 | central 1,55 | anterior 1,46 |
| Rótula, carilla lateral | inferior 1,68 | central 2,50 | superior 1,66 |
| Rótula, carilla medial | inferior 1,71 | central 3,06 | superior 1,94 |
| Tibia, meseta lateral | posterior 1,78 | central 2,45 | anterior 1,71 |
| Tibia, meseta medial | posterior 1,39 | central 1,75 | anterior 1,41 |

Lo que **no** da el artículo y es nuestro: los límites de las subregiones (aquí, por tercios de cada placa,
interpolando entre ellos) y cómo adelgaza hacia el borde (aquí, de 0 al grosor en 2,5 mm). Otra fuente buscada,
Shepherd y Seedhom 1999 (*Ann Rheum Dis* 58:27–34, cadáver): PMC no sirve su texto y no se pudo leer; no se usa.

**Resultado.** Fémur 62 cm² de superficie articular (7 176 triángulos, una sola pieza: cóndilos y tróclea unidos,
escotadura libre), tibia 20 cm² (dos mesetas de 10; 3 240 triángulos), rótula 13 cm² (1 896). Modelo: 1,44 → 1,49 MB
(límite de la prueba, 1,5 MB).

**Injertado en el `.glb` publicado, no reexportado.** `exportar.py` lleva ya el paso (7a2, entre `ajustes.mjs` y
`envolventes.mjs`), pero el modelo publicado se hizo así: `descomprimir.mjs` → `cartilago.mjs` → `comprimir.mjs`. Por
qué: reexportar con Blender ya no sale igual que lo publicado en 16 de las 90 piezas (relevo del paso 3), y el
cartílago solo depende de los huesos, los meniscos, los cruzados y la grasa de Hoffa, que sí salen iguales. Comprobado
después: las 90 piezas anteriores tienen exactamente los mismos vértices, pesos, formas y número de índices (comparadas
como conjuntos; `gltfpack` reordena los vértices, por eso se regenera `rodilla-pliegue.json`, que va por vértice).

**En el visor** (`esHueso()`, `lib/modelo3d.js`): el cartílago cuenta como hueso. Queda de fondo con «Solo esta» o con
una pieza aislada, se vuelve translúcido con los huesos en el movimiento (si no, la tróclea tapaba los cruzados) y
sigue al botón «Hueso»; en los juegos, tocarlo es tocar también su hueso (`de`), y se resalta con él cuando el hueso
es el lugar de una hipótesis. Se elige, se aísla y se oculta como cualquier pieza; su ficha lleva el grosor y la fuente.

**Contacto** (`contacto()`, la misma herramienta; lo fijan dos pruebas unitarias):

- *Flexión, 0–140° cada 5°:* ningún vértice de un cartílago dentro del de enfrente ni de su hueso. Por construcción:
  el hueco fémur–tibia es el de antes (la bisagra lo cierra hasta 0,5 mm a 92°) menos 0,04–0,3 mm.
- *Tests:* el cartílago entra donde **ya entraba el hueso** (no medido hasta ahora; **hallazgo H18**): cajón posterior
  a 90° desde 4 mm (hueso en hueso hasta 1,9 mm con 14 mm), rotación a 90° en los extremos (−10° y desde 10°; 0,5 mm)
  y deslizamiento lateral de la rótula desde 7,5 mm (rótula en la tróclea, 2,3 mm con 15 mm). Lachman, cajón anterior,
  valgo, varo y rotación a 30°: nada.

**Límites y pendiente.** El hueco fémur–tibia lateral en reposo (4,8 mm) queda sin cartílago que lo llene: el modelo
no es coherente entre compartimentos y no se ha movido ningún hueso. La regla del cuarto inferior de la rótula
necesita fuente: sería Grelsamer, Proctor y Bazos 1994 (Am J Sports Med 22(1):61-6, doi 10.1177/036354659402200111), pendiente
de que el usuario aporte el PDF o un texto de anatomía. El reparto por tercios es nuestro. Revisado por el usuario en
el móvil (2026-12-07), que lo dio por bueno con esa fuente pendiente.

### Meniscos que se amoldan al cóndilo (H15, paso 4 del plan de cierre, 2026-12-07; revisado por el usuario en el móvil (2026-12-07))

El plan de cierre elegía para H15 la opción (c): que los meniscos se deslizaran hacia atrás lo justo para que el
cóndilo, ya con su cartílago, no entrara en ellos. **Medido antes de hacerlo, no funciona con este modelo**, y se ha
hecho otra cosa con el mismo fin y el mismo mecanismo (un archivo por ángulo calculado fuera del visor).

**Por qué no se deslizan** (`node tools/modelo-3d/meniscos.mjs --deslizar`; mm de cóndilo dentro del menisco, lo peor):

| Menisco lateral | quieto | atrás 3 / 6 / 9 mm | hacia fuera 2 / 4 / 6 mm |
|---|---|---|---|
| 30° | 2,7 | 3,4 / 3,9 / 4,6 | 1,3 / 0,1 / 0,0 |
| 60° | 4,2 | 4,7 / 5,2 / 5,6 | 2,8 / 1,4 / 0,0 |
| 90° | 4,6 | 5,3 / 5,9 / 6,3 | 3,2 / 1,8 / 0,4 |
| 120° | 2,8 | 3,3 / 3,9 / 4,5 | 1,4 / 0,3 / 0,0 |

(El medial, igual pero menor: 2,7 mm a 90° quieto, 2,8–3,2 hacia atrás, 0,2 con 6 mm hacia fuera.) La rodilla del
modelo es una bisagra: el fémur no rueda hacia atrás, el hueco fémur–tibia se cierra (lateral, 0,5 mm a 92°) y el
cóndilo se hunde en vertical en la cuña del menisco. Llevar el menisco hacia atrás pone bajo el cóndilo una parte
más gruesa de la cuña y lo empeora a todos los ángulos; lo que lo quitaría es sacarlo 5–6 mm hacia fuera, más que
el desplazamiento radial publicado (Chen 2014, leído entero: 1,75 ± 0,18 mm el medial y 2,02 ± 0,26 el lateral de 0
a 40°; Vedi 1999, solo el resumen: 3,3–3,7 mm de 0 a 90°) y con aspecto de menisco extruido. Que el menisco
retroceda con la flexión es anatomía cierta (Chen 2014: de 0 a 40°, sin carga, cuerno anterior y posterior 5,96 y
4,76 mm el medial, 8,98 y 6,68 el lateral; Van Oevelen 2024, leído entero: máximos de 4,5–6,5 mm entre 30 y 90° con
carga simulada), pero acompaña a la rodadura del fémur, que este modelo no tiene: aquí dejaría los cuernos
posteriores colgando por detrás de la meseta con el cóndilo todavía encima del centro. Queda como límite, con H15 (b).

**Qué se ha hecho.** Las dos fuentes leídas dicen además que el menisco no se mueve como un bloque: se deforma (el
diámetro anteroposterior se acorta, la altura cambia). Eso sí se puede calcular por ángulo: `tools/modelo-3d/
meniscos.mjs` (sin navegador: los meniscos van rígidos con la tibia y la pose sale de `poseHuesos()`) escribe
`modelos/rodilla-meniscos.json` (72 KB): por movimiento y valor (la flexión cada 2°, cada test que mueve la tibia en
9 valores), cuánto **baja cada vértice hacia la meseta**, en vertical en el sistema de la tibia, para quedar 0,25 mm
por fuera del hueso del fémur (0,15 de su cartílago más 0,1 de holgura; 0,15 en medio de una cara), sin pasar nunca
de 0,1 mm por encima de la cara inferior del propio menisco. Un byte por vértice, en unidades de 0,05 mm. El
contorno, los cuernos y la cara inferior no se mueven: el menisco no cambia de sitio, se le hunde la cara de arriba
donde apoya el cóndilo. El visor (`amoldarMeniscos()`) lo interpola entre los dos valores guardados y mueve los
vértices de la malla en cada pose; al salir del movimiento vuelve la malla de reposo. El deslizamiento de la rótula
usa la flexión de su ángulo de base. No cambia `rodilla.glb` (no hay que regenerar pliegue, cruzados ni colateral),
pero el archivo va por vértice: **hay que regenerarlo si cambia el `.glb`** (una prueba fija su SHA-256).

**Resultado** (la herramienta lo comprueba grado a grado con lo guardado, interpolando como el visor):

- Flexión, 0–140°: cóndilo dentro del menisco medial 2,7 mm (89 muestras) → 0,06 (2); lateral 4,7 (274) → 0,05 (2).
  Mayor cambio de un vértice entre dos grados: 0,28 y 0,50 mm (sin saltos).
- Tests: Lachman 1,9 → 0,07 mm; cajón anterior 4,6 → 0,10; valgo a 0° y 30° y varo a 30°, 2,0–3,6 → 0,00; rotación a
  90° 4,9 → 0,07 y a 30° 3,2 → 0,04. **Cajón posterior: 6,7 → 1,5 mm** (medial 5,0 → 1,3): es donde el hueso entra en
  el hueso (H18) y no queda sitio.
- Lo que más baja un vértice: 7,3 mm (un cuerno posterior al final de la flexión y en los cajones).

**Medición completa después** (`medir-flexion.mjs`, que lee del visor la malla ya amoldada; frente a la del paso 3):
fémur dentro del menisco lateral 0,25 / 0,94 / 1,41 / 1,71 / 1,59 / 1,1 / 0,52 cm² de 0 a 140° → 0 en todos; del
medial, hasta 0,56 → 0; el cartílago del fémur, hasta 2,88 y 0,8 cm² → 0,01 como mucho. Vértices de los meniscos
dentro del fémur: de 25 (4,3 mm) y 9 (2,5 mm) a ninguno. Todo lo que entra en hueso o menisco: 89 / 142 / 252 / 525 /
808 / 1955 → 40 / 60 / 141 / 393 / 708 / 1901 vértices. Por fuera nada cambia (lo que asoma por la fascia, la piel, las
holguras, IoU 0,9936). Lo que pedía mirar el plan: la cápsula dentro de los meniscos baja un poco (lateral a 92 / 120 /
140°: 32 / 46 / 32 vértices → 26 / 29 / 12); los ligamentos meniscotibiales, el transverso y el músculo poplíteo no
aparecen (menos de 3 vértices a cualquier ángulo, antes y después). Sin cambio y para el cierre: los ligamentos
poplíteos arqueado y oblicuo dentro de la tibia desde 60° (hasta 70 y 33 vértices, 10–11 mm), la geniculada media
dentro del menisco lateral a 140° (822 vértices), la cápsula en fémur y tibia (hasta 14 vértices, 3,6 mm), y el
cartílago tibial que roza la cara inferior de los meniscos (2,9 y 0,9 cm² a todos los ángulos, como mucho los 0,15
mm de su margen: en Z-Anatomy el menisco descansa sobre el hueso, y en algún punto dentro de él).

**Límites.** No conserva el volumen (el menisco se aplasta, no rebosa hacia fuera). No retrocede (arriba): el
usuario lo aceptó como límite por ahora en su revisión en el móvil (2026-12-07); la rodadura queda aparcada (decisión del usuario, 2026-12-07): la fase 1 del experimento (rama `claude/rodadura-rodilla`, commit 448c52d) queda como base, y la rodadura por cóndilo y la rotación automática de la tibia, pendientes para el motor de articulaciones no bisagra del hombro («Límites conocidos de la rodilla»). Las mallas
son gruesas (144 y 236 vértices): el hundimiento es por vértice. Los ligamentos meniscotibiales, el transverso y la
cápsula no se han tocado. Solo actúa en el movimiento.

### Tests sin hueso dentro de hueso (H18, paso 5 del plan de cierre, 2026-12-07; revisado por el usuario en el móvil (2026-12-07))

Al medir el cartílago salió que en tres tests el hueso que se mueve entraba en el de enfrente: cajón posterior a 90°
desde 4 mm (1,9 mm de fémur en la tibia con 14 mm), rotación de la tibia a 90° en sus extremos (0,5 mm) y
deslizamiento lateral de la rótula a 30° desde 7,5 mm (2,3 mm en el borde lateral de la tróclea con 15 mm).

**Por qué no se acorta el recorrido.** Era la salida más corta, y falsearía los datos: las marcas con fuente del
cajón posterior están en 8, 9,8, 12 y 15,4 mm (Wilebski 2026; Briese 2025) y las de la rótula en 9,3 y 13,8 mm
(Bhimani 2022); cortar el deslizador donde el hueso toca (4 y 7,5 mm) las dejaría fuera.

**Qué se hace.** Un hueso no entra en otro: al desplazarse, resbala sobre él. Cada uno de esos tres tests lleva en
`data/movimientos3d.js` una tabla `separa: { direccion, tabla: [[valor, mm]…] }`: lo que el hueso que se mueve se
aparta, en su propio sistema y antes de que la flexión de base lo gire —la tibia hacia distal, la rótula hacia
anterior (sube por la carilla lateral de la tróclea)—, para quedar a 0,2 mm del de enfrente. `poseHuesos()`
(`lib/movimiento3d.js`) lo suma como un desplazamiento más, así que lo siguen el visor, los meniscos, el colateral
medial, los cruzados y la flecha sin más cambios. La calcula `tools/modelo-3d/separar-tests.mjs` (sin navegador, 1,5
min; muestrea la superficie de cada hueso y de su cartílago, y deja un punto de cada dos con lo más que piden sus
vecinos, para que la recta entre dos puntos nunca se quede corta). **La cifra del test no cambia** (los mm o grados
del deslizador y sus marcas); la separación es **del modelo, no de una fuente**, y lo dice el comentario de los datos.

| Test | Entraba | Se aparta, como mucho | Holgura mínima después |
|---|---|---|---|
| Cajón posterior a 90° | 1,90 mm | 2,2 mm hacia distal (desde 1 mm de traslación) | 0,23 mm |
| Rotación de la tibia a 90° | 0,52 mm | 0,8 mm hacia distal (interna desde −5°, externa desde 3,5°) | 0,22 mm |
| Deslizamiento lateral de la rótula a 30° | 2,28 mm | 2,7 mm hacia anterior (desde 5 mm) | 0,27 mm |

Los otros seis tests no la necesitan (holgura mínima: Lachman 2,4 mm; cajón anterior 0,4; valgo a 0° 0,2 —la del
reposo—; valgo y varo a 30° 2,8; rotación a 30° 1,3). Regenerados después `rodilla-meniscos.json` y
`rodilla-colateral.json` (miden contra los huesos ya posados); el `.glb`, el tope del pliegue y los cruzados no
cambian. De paso, en el cajón posterior el cóndilo deja de entrar en los meniscos (1,5 → 0,19 mm).

**Pruebas.** «tests sin hueso dentro de hueso» (los tres llevan `separa`, ≤ 3 mm, holgura ≥ 0,1 mm, y sin ella el
hueso vuelve a entrar; `problemasMovimiento()` rechaza una tabla mal formada); la del cartílago en los tests ya no
lleva conocidos: ningún par entra en ningún test; la de los meniscos en los tests, tampoco. **Si cambian
`rodilla.glb`, la flexión o el recorrido de un test, volver a lanzar `separar-tests.mjs`** y después `meniscos.mjs` y
`colateral.mjs`.

### Criterio de cierre de la rodilla: «suficientemente bueno», con cifras (2026-12-07)

Acordado con el usuario el 2026-12-06 y fijado aquí con la medición final (`tools/modelo-3d/medir-flexion.mjs`, 7
ángulos, 12 direcciones de vista; método en `docs/entrena-3d-medicion-flexion.md`). Los topes viven en
`tools/modelo-3d/criterio-rodilla.mjs` (`CRITERIO`): la medición completa los evalúa sola, añade la tabla al final de
su `informe.md` y, con `--criterio`, sale con error si algo los pasa.

**Tiene que estar bien, de 0 a 120°**, en la vista de entrada (desde la fascia) y con piel, desde anterior,
posterior, medial, lateral, las cuatro oblicuas y cuatro vistas desde arriba y desde abajo; y en los nueve tests a
su ángulo. Medido al cerrar → tope:

| Qué | 30° | 46° | 60° | 92° | 120° | 140° (sin tope) |
|---|---|---|---|---|---|---|
| Hueso o cartílago dentro del de enfrente, cm² (tope 0, también a 140°) | 0 | 0 | 0 | 0 | 0 | 0 |
| Fémur o su cartílago dentro de un menisco, cm² (tope 0,05) | 0 | 0,01 | 0 | 0,01 | 0 | 0 |
| LCA, LCP, LCM superficial o LLE dentro de un hueso: vértices · mm del peor par (tope 6 · 2) | 1 · 0,2 | 2 · 0,6 | 2 · 0,9 | 4 · 1,5 | 5 · 1,7 | 6 · 1,7 |
| Una pieza por delante de su fascia, en una vista, mm² | 18 → 90 | 56 → 90 | 77 → 90 | 72 → 90 | 254 → 280 | 230 |
| Todo lo que asoma por la fascia, 12 vistas, mm² | 108 → 130 | 315 → 350 | 623 → 690 | 767 → 850 | 1152 → 1270 | 1301 |
| Una pieza honda (capas 5–9) como lo primero que se ve, en una vista, mm² (tope 85) | 11 | 29 | 74 | 47 | 27 | 43 |
| Cara de dentro de una pieza a la vista, en una vista, mm² | 2 → 5 | 2 → 5 | 0 → 5 | 2 → 5 | 25 → 30 | 38 |
| Con piel: se ve otra cosa a través de ella, en una vista, mm² del lienzo | 0 → 2 | 0 → 2 | 0 → 2 | 7 → 10 | 27 → 35 | 177 |
| Piel: triángulos dados la vuelta | 0 → 5 | 0 → 5 | 25 → 35 | 161 → 180 | 262 → 290 | 330 |

Y sin ángulo: mayor movimiento de un vértice de un ligamento dibujado en un grado, 1,13 mm (1,23 desde el anclaje femoral del LCM; tope 1,3) y **ningún
salto**; «Pegado al hueso», 6,9 % (tope 8 %); la pose medida coincide con la del visor (IoU ≥ 0,985; hoy 0,9936).
**En los tests:** ningún hueso ni cartílago dentro del de enfrente (holgura ≥ 0,1 mm), cóndilo en los meniscos ≤ 0,15
mm en los valores guardados, LCM superficial ≤ 0,5 mm más dentro que en reposo de fémur, tibia, menisco medial y
porción profunda, y cruzados sin saltos ni uno dentro del otro.

**Cómo leer los topes.** Los de «dentro de» (hueso, menisco, ligamentos, saltos) son el criterio tal cual: cero o
casi. Los de superficie **no dicen que por debajo no se vea nada**: son lo medido al cerrar con un 10 % de margen,
para que ningún cambio posterior lo empeore sin que alguien lo decida. Hasta 92° lo mayor que asoma por la fascia es
una mancha de 77 mm² (el equivalente a 9 × 9 mm, repartida en motas) de gemelo medial desde arriba y atrás; a 120°
quedan dos excepciones que superan eso y van a «Límites»: el bíceps largo desde posterolateral (254 mm²) y el
gemelo medial desde anteromedial (149 mm²). No subir un tope para que pase: se arregla, o se documenta el límite
nuevo y lo aprueba el usuario.

**Qué lo vigila.**

| Qué | Dónde |
|---|---|
| Todo lo de la tabla (necesita navegador, 8–10 min) | `node tools/modelo-3d/medir-flexion.mjs --salida <carpeta fuera del repo> --criterio` tras cualquier cambio del `.glb`, de los pesos, del pliegue o de la pose |
| Hueso y cartílago, flexión cada 5° y cada test en 9 valores | unitarias «cartílago articular — en toda la flexión…» y «… en los tests tampoco…» |
| Tests sin hueso en hueso (`separa`) | unitaria «tests sin hueso dentro de hueso» |
| Meniscos, flexión y tests | unitarias «meniscos amoldados…» |
| Colateral medial | unitaria «el colateral medial rodea el hueso…» y humo `entrena-3d-movimiento` (30, 51, 90, 118, 129 y 140°; también que la huella femoral no se mueve ni se separa del fémur) |
| Cruzados sin salto | unitaria de `rodilla-cruzados.json` y `cruzados.mjs --comprobar` |
| Músculos junto a su fascia (pesos) | unitaria «los isquiotibiales… giran con la fascia que los tapa» |
| Nada dentro del hueso en reposo; formas 0,5 mm fuera del hueso | unitarias «nada se mete en el hueso» y de las formas |
| Los archivos por ángulo son del `.glb` publicado | cuatro unitarias con su SHA-256 (pliegue, cruzados, colateral, meniscos) |
| La función del criterio | unitaria «criterio de cierre de la rodilla» |

Lo de superficie (asomar por la fascia, piel) no tiene prueba unitaria: depende del visor real y del sombreador; lo
vigila la medición con `--criterio`.

### Límites conocidos de la rodilla (2026-12-07)

Lo que **no** se arregla con esta técnica (mallas estáticas de Z-Anatomy, pesos por distancia a tres huesos, un
pliegue en el sombreador y una bisagra con acoplamientos) y qué haría falta. El usuario los dio todos por
buenos en su revisión en el móvil (2026-12-07), con dos matices: la fuente del límite articular de la rótula (abajo) y
la rodadura.

**Rodadura aparcada (decisión del usuario, 2026-12-07).** La fase 1 del experimento (rama `claude/rodadura-rodilla`,
commit 448c52d) queda como base: probó la traslación del fémur de Rajagopal 2016 y vio que **no es una rodadura** (va
sobre todo en sentido proximal y hacia atrás al final de la flexión), y que los tejidos aguantaron hasta 5 mm. La
rodadura por cóndilo y la rotación automática de la tibia (el mecanismo de atornillamiento) quedan pendientes, para
hacerlas con el motor de articulaciones no bisagra que hará falta para el hombro, con fuentes de resonancia en
rodillas vivas. Mientras, la rodilla sigue siendo una bisagra con acoplamientos, y los límites de la tabla que dicen
«bisagra sin rodadura» siguen en pie.

| Límite | Cuánto | Causa | Qué haría falta |
|---|---|---|---|
| **Los meniscos no retroceden** al flexionar ni conservan volumen; el hueco fémur–tibia se cierra (lateral, 0,5 mm a 92°) | Publicado: 5–9 mm hacia atrás de 0 a 40° (Chen 2014) | La rodilla es una bisagra: el fémur no rueda hacia atrás. Deslizar solo el menisco mete más el cóndilo (medido) | Rodadura del fémur con cifras publicadas (opción b de H15): fuente leída, rehacer cartílago, cruzados, colateral, meniscos y los ajustes hechos a la bisagra. Aceptado por el usuario como límite por ahora (2026-12-07); la rodadura queda aparcada (decisión del usuario, 2026-12-07): la fase 1 del experimento (rama `claude/rodadura-rodilla`, commit 448c52d) queda como base, y la rodadura por cóndilo y la rotación automática de la tibia, pendientes para el motor de articulaciones no bisagra del hombro («Límites conocidos de la rodilla») |
| **Ligamentos poplíteos arqueado y oblicuo dentro de la tibia** desde 60° | 54–70 y 24–33 vértices, hasta 10–11 mm | Van con la piel lineal sin pliegue y casi todo su peso es del fémur; la meseta posterior gira a través de ellos. No se ven en la vista de entrada (capa honda): con el hueso opaco, desaparecen dentro de la tibia | Meterlos en el reparto del paso 4e de `ajustes.mjs` (reexportar) o calcular su forma por ángulo fuera del visor, como el LCM |
| Bíceps largo por delante de la fascia a 120° | 254 mm² desde posterolateral, 90 desde abajo y lateral | Mitad pesos, mitad pliegue (paso 4 del cierre: seis variantes probadas) | Formas por ángulo calculadas con el pliegue puesto |
| Gemelos: asoman por la fascia crural y se aplanan al final | Medial 99–149 mm² a 120°, 230 a 140°; lateral 63–99 | El pliegue aplasta contra un plano y no conserva el volumen | Simulación de tejido blando (Blender) horneada en formas por ángulo |
| A 130–140°: grasa a través de la piel, capas casi coplanares que parpadean, vasos y safena menor que cortan la piel por dentro del pliegue, geniculada media dentro del menisco lateral | 177 mm² con piel desde anteromedial a 140°; 822 vértices | Lo mismo | Lo mismo. Aceptado por el criterio |
| Cruce interno entre músculos que no se ve desde fuera, y triángulos vueltos del semimembranoso, bíceps y gemelos a 92–140° | Hasta 722 triángulos (gemelo medial, 140°) | Precio de los pasos 1, 3 y 4: quitar lo que asomaba lo llevó dentro | Aceptado por el criterio |
| LLE recto (su forma es la recta entre inserciones) | 5 vértices y 1,7 mm en el fémur a 120° | No se le ha hecho lo del LCM | `colateral.mjs` para el LLE |
| El LCM roza lo que le pasa por encima y, al final de la flexión, hace un gancho junto al epicóndilo | Hasta 1,6 mm (grácil); gira unos 120° en 5 mm de radio | Precio de sacarlo del hueso y de que su huella femoral no gire ni se separe (2026-12-07, pendiente de revisión del usuario) | Más vértices a lo largo de la banda, o una malla propia |
| La cápsula entra en fémur y tibia | Hasta 14 vértices, 3,6 mm | Malla abierta con piel lineal | Forma por ángulo |
| Compartimento lateral con 4,7 mm de hueco en reposo y medial con 0,3 | — | Los huesos de Z-Anatomy no son coherentes entre compartimentos; no se ha movido ninguno | Recolocar la tibia o el fémur (rehace todo) |
| Cartílago: el cuarto inferior de la rótula sin cartílago y el reparto por tercios son nuestros | — | Chen 2022 da grosores, no límites | Apoyo aproximado del cuarto inferior (usuario, 2026-12-11; `APICE` sigue en 0,25, sin regenerar el modelo): Grelsamer 1994, radiografías laterales de 500 pacientes (pp. 61-62); en su tabla 1 (n = 200) el tipo I, el 85 % (tabla 2), mide 4,5 ± 0,5 cm de rótula y 3,3 ± 0,4 cm de superficie articular (cociente 1,4 ± 0,1; tipo II 4,5 y 2,8, 1,6; tipo III 4,0 y 3,4, 1,2). El polo no articular, ≈27 % en el tipo I, sale de una diferencia de medias (cuenta nuestra) y de radiografías, no de anatomía. El reparto por tercios sigue sin fuente |
| La separación de los tres tests (`separa`) es del modelo | ≤ 2,7 mm | Bisagra sin rodadura: el hueco está casi cerrado a 90° | Con la rodadura, recalcular |
| Piezas aisladas en ángulos extremos (gemelo medial sin formas de doblado, gemelo lateral aislado dentro del peroné de 30 a 92°, acordeón del tendón del poplíteo: H13, H16, H17) | — | El pliegue actúa también sobre una pieza aislada; pesos que saltan en una arista | Aceptado por el criterio |
| Bordes de malla de origen de Z-Anatomy; un vértice del extensor largo de los dedos dentro de la tibia en reposo | — | Modelo de origen | Paso 7a de `ajustes.mjs` al reexportar |
| Todo se mide en swiftshader, con rayos paralelos, a 7 ángulos y 12 direcciones; los tests solo en lo que mira cada herramienta (hueso, cartílago, meniscos, LCM, cruzados), no lo que asoma por la fascia | — | — | Las capturas del usuario mandan |

### Lecciones para las siguientes articulaciones (para el repositorio aparte; la siguiente, el hombro)

Lo aprendido en la rodilla, ordenado para empezar otra articulación sin repetirlo. El detalle de cada punto está en
las secciones de este documento que se citan.

**Antes de tocar nada**

1. **Escribir el criterio de «suficientemente bueno» antes del primer arreglo**, con sus dos mitades: qué tiene que
   estar bien (rango útil, vistas, capas de entrada, tests) y qué se acepta como límite (extremos del rango, piezas
   aisladas, lo que no se ve). En la rodilla llegó al final y antes de él cada arreglo abría el siguiente.
2. **La herramienta de medición, desde el primer movimiento** (`medir-flexion.mjs`): lee la geometría ya posada del
   visor real, comprueba su silueta contra el lienzo antes de medir y da cifras por ángulo y vista. Sin ella no se
   distingue un arreglo de un traslado del problema. Guardar siempre el `medicion.json` de antes y comparar dos
   archivos con el mismo guion. Medir también los tests, no solo el movimiento principal (H18 llevaba semanas ahí).
3. **Medir el modelo de origen antes de diseñar:** ¿los huesos están a distancia de cartílago o ya en contacto?, ¿son
   coherentes los compartimentos?, ¿qué piezas son abiertas?, ¿qué trae el inventario (cartílago, cápsula, rodete)?
   En la rodilla el cartílago no cabía «encima» y hubo que hacerlo hacia dentro del hueso. En el hombro: mirar
   primero el hueco glenohumeral, el rodete y el espacio subacromial.
4. **Decidir la cinemática con fuente antes de ajustar tejidos a ella.** Aquí se ajustó todo a una bisagra y la
   rodadura ya no se puede añadir sin rehacer cartílago, ligamentos, meniscos y pesos. En el hombro el ritmo
   escapulohumeral y la traslación de la cabeza son parte del movimiento: fijarlos al principio.
   La rodadura quedó aparcada (2026-12-07): el experimento mostró que la traslación de Rajagopal 2016 no es una
   rodadura. **Para el hombro hará falta un motor de articulaciones no bisagra** (traslación y rotación acopladas
   por fuentes de resonancia en articulaciones vivas, no de modelos musculoesqueléticos), y con él volver a la
   rodilla: rodadura por cóndilo y rotación automática de la tibia, partiendo de la fase 1 de la rama
   `claude/rodadura-rodilla` (commit 448c52d).

**Al construir**

5. **Cartílago desde el inicio**, como pieza rígida de su hueso, y con él el contacto (hueso con hueso, cartílago
   con cartílago) como primera prueba unitaria de cada movimiento y de cada test.
6. **Pesos compartidos entre lo que se tapa:** un músculo y la fascia (o la piel) que lo cubre tienen que salir del
   mismo campo de pesos; si cada pieza se reparte por su cuenta, a 90–120° unos milímetros de diferencia la sacan
   por delante («Los isquiotibiales giran con su fascia», «Los dos bíceps giran con su fascia»).
7. **Ligamentos y estructuras intraarticulares: por ángulo y fuera del visor.** La piel lineal no sirve para una
   banda que va de un hueso a otro. Lo que funcionó: una herramienta que abre el visor (o usa `poseHuesos()` sin
   navegador), calcula la forma en cada valor partiendo del anterior, la saca del hueso con un margen, la alisa sin
   bajar de lo necesario y la guarda en un JSON pequeño que el visor solo interpola (`cruzados.mjs`,
   `colateral.mjs`, `meniscos.mjs`, `separar-tests.mjs`). Calcular en el visor ángulo a ángulo daba saltos.
8. **Cada archivo calculado lleva la huella del modelo** y una prueba que falla si no coincide; y un orden de
   regeneración escrito (aquí: separa → meniscos → pliegue → cruzados → colateral). Lo que va por vértice depende
   del orden que deja `gltfpack`: se regenera siempre que cambia el `.glb`.
9. **Un solo motor de pose** (`poseHuesos()`) para el visor, las herramientas y las pruebas. Gracias a eso el arreglo
   de H18 fueron una tabla en los datos y cuatro líneas.
10. **Lo que no viene de una fuente se rotula** («dibujado por PhysiQ», «del modelo, no de una fuente») en el nombre
    de la pieza, en la ficha o en el comentario de los datos, y queda «pendiente de revisión del usuario».
11. **No acortar un recorrido ni mover una marca con fuente para tapar un defecto del modelo.**

**Al arreglar**

12. **Un arreglo por paso, medición completa antes y después, y el precio escrito** (qué empeora). Casi todos los
    arreglos de pesos pasaron parte del problema a otra pieza; saberlo es lo que permite parar.
13. **Medir la hipótesis antes de construir el arreglo.** `meniscos.mjs --deslizar` costó segundos y demostró que la
    opción elegida en el plan empeoraba el resultado.
14. **Probar variantes en paralelo en copias del repo** fuera de él, cada una con su `.glb` y su medición.
15. **No subir el tope de una prueba para que pase**; los «conocidos» se anotan con su hallazgo y se quitan al
    arreglarlo (así se cerró H18).
16. **Reexportar desde Blender no es reproducible byte a byte** entre sesiones: para cambiar pesos de pocas piezas,
    trasplantarlos al modelo publicado (`trasplantar-pesos.mjs`) y comprobar que lo demás no cambia.

**Qué se descartó y por qué** (para no volver a probarlo): formas por ángulo calculadas sin el pliegue puesto (el
pliegue vive en el sombreador y las fascias se hunden 10–40 mm sin él); deslizar o sacar los meniscos como bloque;
cartílago como capa encima del hueso; el pliegue también en lo articular hondo (metía la cápsula en los cóndilos);
calcular los cruzados dentro del visor en cada ángulo; contar vértices para medir hueso con hueso (el fémur tiene
905: se muestrea la superficie); el signo de «dentro» solo por la cara más cercana (falla junto a los bordes: se
confirma con rayos); acortar el recorrido de un test. La lista completa, con cifras, en
`docs/entrena-3d-medicion-flexion.md`, «Probado y descartado».

**Lo que la técnica no da** (decidir al principio si se acepta o se cambia de técnica): conservación de volumen en
un pliegue, contacto entre tejidos blandos y deslizamiento entre capas. Para eso hace falta simular en Blender y
hornear formas por ángulo para todos los tejidos; en el hombro, con más grados de libertad, las formas por ángulo
se multiplican (elevación × plano × rotación), así que conviene elegir pocos movimientos con fuente y hornear solo
esos.

### Barras de desplazamiento redondeadas (2026-12-05)

En menús, panel y ventanas de Entrena (`.v3-pop`, `.v3-panel-cuerpo`, `.hoja-sel` y su lista, `.dialogo-centro`,
`.hoja3d-cuerpo`) la barra del sistema, con sus flechas, chocaba con las esquinas redondeadas (usuario, 2026-12-05).
Ahora es fina, redondeada, con el color del texto terciario, sin flechas y con 14 px de margen arriba y abajo
(`::-webkit-scrollbar`; en Firefox, `scrollbar-width: thin`).

### «‹ <pieza>» de «Viendo», arriba a la izquierda (2026-12-05)

En la ficha «Viendo» (una tarjeta de «Relacionado» enseñada en el modelo), el botón de volver a la pieza iba a la
derecha y una pregunta larga del cribado quedaba en una columna estrecha. El usuario preguntó si llevarlo a la esquina
de arriba a la derecha: ahí va el ✕ de cerrar en las demás fichas, y volver atrás va a la izquierda (como «‹
Herramientas» en la app). Ahora «‹ <pieza>» va arriba a la izquierda, delante de «Viendo · Urgencia», y el título usa
todo el ancho; sigue con 44 px de alto. Smoke `entrena-3d`.

### Movimiento como interruptor y «Más ▾» en la ficha del movimiento (usuario, 2026-12-07; revisado por el usuario (2026-12-11))

Dos cambios de interfaz pedidos juntos (encargo `docs/encargos/entrena-3d-ficha-en-movimiento.md`, rama de las capturas
`ccr-6f05e0a2-i1hynl`; maqueta aprobada por el usuario).

**El botón Movimiento enciende y apaga.** Antes, el primer toque entraba en la flexión y los siguientes abrían y cerraban
el menú; solo la ✕ del panel salía. Ahora el botón de la barra (`data-v3="movimiento"`, ya no `data-v3-menu`) es un
interruptor: un toque entra, otro sale, como la ✕ (que se queda). Encendido va relleno con el acento en los dos temas
(`aria-pressed="true"`) y conserva la insignia con el ángulo. La lista de movimientos se abre desde el nombre del panel,
que pasa a ser un selector visible «Flexión de rodilla ▾» (`.v3-mov-sel`, `data-v3-menu="movimiento"`, `aria-expanded`),
con la misma animación desde él; se cierra como los demás menús (tocar fuera, Escape). El menú lleva primero la lista
agrupada (Movimiento, Sagital, Frontal (coronal), Transversal) y, plegada al final en «Leyenda, cómo está hecho y
fuentes», todo lo que antes enseñaba: nombre y valor, la frase del esquema, la escala, cada ligamento o las marcas del
test, la nota, la piel virtual, lo que no se dibuja, cómo arrastrar y la fuente. Al volver a entrar en la misma visita
al visor vuelve el último movimiento con su valor (`ULTIMO_MOV`; no lo guardan «¿Qué test es?» ni «Ver en 3D» desde la
4b, que entran con el esqueleto). El icono de la leyenda del pie se queda.

**«Más ▾» en la ficha del movimiento.** En el movimiento la ficha de una línea (nombre, Aislar, Ocultar, ✕) perdía
Relacionado y Kenhub. Ahora su nombre lleva «▾» y es un botón (`data-v3="ficha-mas"`, `aria-expanded`; así Aislar y
Ocultar siguen en la línea a 320 px con letra grande): despliega la ficha completa (Relacionado, Anatomía en Kenhub en
pestaña nueva, Aislar, Ocultar, con «Menos ▴» junto a la ✕) y el bloque del movimiento se encoge a una línea con el
deslizador y su valor (`.v3-mov-corto`), que sigue funcionando. El foco va al primer enlace al desplegar y vuelve al
nombre al plegar; «Menos ▴», tocar fuera (el primer toque fuera solo pliega) o la ✕ la pliegan. La tecla R despliega y
abre Relacionado. «Ver» de una tarjeta de Relacionado sale del movimiento y Atrás (o «‹ <pieza>», o Escape) vuelve a él
en el mismo movimiento y ángulo, con la leyenda, el hueso, las capas y los tejidos como estaban, la ficha desplegada y
Relacionado abierto (`VISTA.mov`, `volverIndice()`): una sola vuelta, como la de «Viendo» a la pieza. En el panel
lateral la ficha ya era la completa; la vuelta al movimiento vale también ahí.

Smoke `entrena-3d-movimiento` (320 px, letra grande): `interruptor` (botón marcado, selector «… ▾», explicación plegada
al final), `leyendaCierra` (tocar fuera cierra la lista sin salir), `fichaMas` (despliega, foco, Kenhub con
`target=_blank`, línea corta solo con el deslizador, nada sale de pantalla, el deslizador sigue, Ver y Atrás al mismo
ángulo con la ficha abierta, «Menos ▴» devuelve el foco) y `recuerda` (volver a entrar trae el deslizamiento de la rótula
a 13 mm; otro toque sale). Comprobado además a mano a 320, 360 y 390 px en vertical y en horizontal (844 × 390, 667 ×
375), con letra normal y grande: nada cortado y el deslizador dentro del visor con la ficha desplegada.

### «Toca fuera para verla en su color» dice la verdad en el movimiento (usuario, 2026-12-07; revisado por el usuario (2026-12-11))

En el movimiento los huesos y su cartílago van translúcidos (salvo con «Hueso» pulsado), así que tocar fuera dejaba el
fémur elegido translúcido y la pista «Toca fuera para verla en su color» engañaba (captura del usuario: fémur a 75°).
Elegido: **tocar fuera enseña el hueso elegido opaco y en su color**, como fuera del movimiento (una sola condición en
`pintar()`: el hueso elegido con `E.natural` va a opacidad 1; los demás huesos siguen como estaban y otro toque fuera lo
suelta). Se eligió esto y no la pista «Pulsa «Hueso»…» porque tocar fuera ya significa «ver la pieza tal cual» en todo
el visor, y «Hueso» cambia todos los huesos a la vez. La pista lo dice: «Toca fuera para verla opaca y en su color».
Los ligamentos con tubo (los cuatro de la escala) no tienen «su color» en el movimiento: al soltar el magenta llevan el
color de la escala de alargamiento o, en un test, el del test; su pista dice «Toca fuera para ver su color en la escala»
o «… cómo lo pinta el test» (`pistaFicha()`). Revisado el resto: los tejidos blandos y lo que un test resalta
(`resaltar`, el retináculo medial) sí se ven en el color de su tejido al tocar fuera, así que conservan la pista de
siempre. Con la ficha del movimiento desplegada («Más ▾»), tocar fuera la pliega **y** hace lo que dice su pista (antes
solo la plegaba, y la pista mentía también ahí). Smoke `entrena-3d-movimiento` (`pista`).

### Doble toque medido con la hora del toque (2026-12-07)

El visor decidía si dos toques eran un doble toque (`DOBLE_TOQUE_MS`, 350 ms, y menos de 30 px) con `performance.now()`
al procesar cada toque. Con el hilo principal ocupado (el modelo pintándose en un móvil lento, o el runner de la CI
cargado) dos toques separados se procesaban seguidos y contaban como doble, y un doble de verdad podía procesarse
separado y contar como dos sueltos: la CI falló así tres veces el mismo día (`entrena-3d-movimiento`, `entrena-3d`).
Ahora se mide con `e.timeStamp`, la hora en que llegó el toque, en Explorar y en los modos con puntos. Las pruebas
de humo hacen el doble toque con `dobleToque3d()` (CDP `Input.dispatchTouchEvent` con `timestamp`, dos toques a
80 ms), y lo asíncrono que sigue a un «Atrás», a un gesto de borde o a un cambio de tamaño se espera por condición
(`waitForFunction`), no por un tiempo fijo.
Además, antes de cada rayo o proyección el visor pone al día las matrices de mundo de escena y cámara (`alDia()`):
three.js solo las actualiza al pintar, en el siguiente `requestAnimationFrame`, y un toque justo después de mover el
deslizador o la cámara podía lanzarse contra la pose anterior. Y en las pruebas, un punto de la pantalla se calcula
justo antes de tocarlo: tocar un elemento de una lista hace que Playwright desplace la página para verlo, y unas
coordenadas calculadas antes ya no caen en la pieza (el LCM se movió 23 px y el toque eligió el fémur de detrás).

### Patología en 3D, niveles 1 y 2 (2026-12-11; pendiente de revisión del usuario)

Petición del usuario (2026-12-11), sobre la propuesta por niveles que estaba aquí. Hechos el 1 y el 2; el 3 sigue
pendiente.

1. **Estructura marcada como rota en su test**, sin geometría nueva y sin cifras. Los tests con `lesion` en
   `data/movimientos3d.js` llevan, sobre el deslizador, dos botones del mismo ancho: «Rodilla sana» (al entrar) y
   «<lesión>» (`lesion.corto`): «LCA roto» en el Lachman y el cajón anterior, «LCP roto» en el cajón posterior, «LCM
   roto» en los valgos a 0° y 30°, «Esquina posterolateral rota» en los varos a 0° y 30° y en las rotaciones (test
   del dial). Con la lesión, lo roto (`pieza`, una de `carga`, o `piezas`, de `carga` o `resaltar`; `piezasLesion()`)
   deja el magenta de «cargado» y se pinta **discontinuo** (usuario, 2026-12-11: el rojo translúcido de antes se
   confundía con el «Más largo» de `ESCALA_ALARGAMIENTO`): tramos alternos transparentes cada 4 mm a lo largo de la
   pieza (`discontinuo()`, `entrena-3d.js`, un `discard` en el fragmento que se encadena con el pliegue; en el tubo y
   la forma, a lo largo de la recta entre inserciones; en el poplíteo y el popliteoperoneo, a lo largo del lado mayor
   de su caja), en un gris pizarra oscuro (`COLOR_ROTO`, #334155: no está en la escala, no es el magenta ni el gris
   claro de «no lo carga»). Su chip dice «Roto» y la leyenda «Roto (discontinuo): …». Es un esquema: sin geometría
   nueva. Nunca en «¿Qué test es?» (el test va sin nombre). No sale en la flexión ni en el deslizamiento de la
   rótula. El botón de la lesión pasa a dos líneas si no cabe, nunca con «…».
2. **El test con más desplazamiento**: con la lesión elegida, el deslizador acaba en la cifra de la rodilla
   lesionada y se pone ahí (`rangoTest()`, `valorInicialLesion()`, `lib/movimiento3d.js`), solo donde esa cifra ya era
   una marca del test con fuente leída — `problemasMovimiento()` rechaza una `lesion.valor` que no sea una marca, una
   lesión de algo que el test no carga y una cifra sin `fuente` del registro o sin `texto`:
   - Lachman: 13 mm, media sin LCA con el KT-1000 (Daniel, citado en Rohman 2016);
   - cajón anterior a 90°: 16 mm sin LCA en cadáver, 134 N (Nhan 2021, tabla 1);
   - cajón posterior a 90°: 9,8 mm de más que la rodilla intacta con el LCP cortado (Briese 2025, LCP, tabla 1);
   - valgo a 0° y 30°: 3,2 y 6 mm de más con el LCM profundo y superficial cortados (Briese 2025, valgo, tabla 1);
   - varo a 0° y 30°: 5,18° y 6,12° de varo con poplíteo, popliteoperoneo y LLE seccionados (Nau 2005);
   - rotación a 30° y 90°: 22,63° y 21,87° de rotación externa con la esquina seccionada y el LCP intacto (Nau 2005).
   «Rodilla sana» vuelve al rango de siempre y deja el valor donde estaba. La leyenda del menú (plegada, «Leyenda,
   cómo está hecho y fuentes») dice de dónde sale la cifra (`lesion.texto`).
   La decisión conservadora de antes (varo a 30° solo de nivel 1, con el LLE solo) queda sustituida por la esquina
   posterolateral de Nau 2005 (abajo). El motor sigue aceptando `sinCifra` para una lesión sin cifra leída.
- **Enlace fijo**: `?lesion=1` (`leerEnlace3d()`, `enlaceEscena3d(…, { lesion: true })`, `lib/entrena.js`) abre la
  escena con la lesión y, sin `angulo`, en su cifra (sin cifra, al final de siempre); `angulo` se lleva al rango de la
  rodilla lesionada, con aviso; `lesion=0` o una escena sin lesión la abren sana (esta última con aviso). El catálogo
  (`docs/catalogo-3d-rodilla.md`) lleva una línea «Lesión» por escena con su enlace.
- Al salir y volver a entrar con el botón Movimiento, vuelve con la lesión si estaba (`ULTIMO_MOV.lesion`).
- Dato del juego: nunca en el payload, los resúmenes ni el prompt de IA (unit: ningún módulo de la valoración importa
  los movimientos 3D ni sus textos). Unit «Entrena 3D: patología», smoke `entrena-3d-lesion` (320 px y panel ancho).

### Esquina posterolateral, freno secundario y lesión discontinua (2026-12-11; pendiente de revisión del usuario)

Aprobado por el usuario el 2026-12-11, para mirarlo en el móvil.

- **Varo en grados y varo a 0°.** Nau 2005 (Am J Sports Med 33(12):1838-45, PDF del usuario, leído entero en la
  sesión principal): 10 rodillas de cadáver, par en varo de 5 N·m (pp. 1839, 1842, figs. 6-7): intacta 2,59 ± 0,88° a
  0° y 3,23 ± 0,75° a 30°; con el poplíteo, el ligamento popliteoperoneo y el LLE seccionados en bloque (p. 1840),
  5,18 ± 1,32° y 6,12 ± 1,74°. Sin cifras por estructura. `varo_30` pasa a grados (`unidad: '°'`; `giroApertura()`
  bascula la tibia esos grados, sin pasar por medidas del modelo) y se añade `varo_0` (mismo motor, base 0°), los dos
  de 0 a 8°, con las marcas de Nau. Las marcas antiguas en mm (los 4 mm de LaPrade, citado en Figueroa 2021, y los
  5,4 mm de Henningsen 2023) no tienen cifra en grados con fuente: salen de las marcas y quedan en la nota, sin
  convertir. Qué frena a 0°, como lo dice Nau citando a otros: «según Nau 2005, citando a Nielsen y Helmig, el LLE
  es el freno principal; y citando a Gollehon y cols., solo la sección combinada del LLE y del complejo
  poplíteo-arqueado aumenta el varo». El test de la 4b «Varo forzado a unos 30° de flexión» lleva ahora
  `mov3d: ['varo_30', 'varo_0']` (su criterio ya pide repetirlo a 0°).
- **La esquina posterolateral, como una estructura.** En los dos varos y en las dos rotaciones, el LLE carga (tubo)
  y el poplíteo (su tendón va con el músculo: no hay pieza de tendón aparte; desde el 2026-12-11 solo se marca su
  tendón proximal, abajo) y el ligamento popliteoperoneo van en
  magenta (`resaltar`), sin repartir por estructura. La lesión, «Esquina posterolateral rota» (`lesion.piezas`), las
  pinta las tres discontinuas; nivel 2 en las cifras de Nau.
- **Test del dial** (`rotacion_30`, `rotacion_90`): Nau 2005 con par externo de 5 N·m (p. 1842, figs. 4-5): intacta
  11,01 ± 4,15° a 30° y 10,97 ± 3,49° a 90°; seccionada 22,63 ± 5,94° y 21,87 ± 4,39°, con el LCP intacto. El
  deslizador ya iba en grados de rotación externa (positivo), así que hay nivel 2: el rango sube a 23° y 22°, y la
  rotación a 90° recalculó su `separa` (`separar-tests.mjs`; a 30° no hace falta). Las cifras de Moewis 2016 (in
  vivo, 2,5 Nm) y las de Nau (cadáver, 5 N·m) conviven como marcas: la nota avisa de que no se comparan entre sí.
- **LCA, freno secundario del valgo a 0°** (`secundaria: { piezas: ['lca'], fuente: 'Briese 2025 (valgo)' }`): en
  rosa claro (`COLOR_SECUNDARIA`, #f9a8d4), con chip «Freno secundario» y su línea en la leyenda. Briese 2025 (valgo),
  tabla 1, p. 2442, apertura medial a 0°/30° con 10 N·m: intacta 5,0/6,0 mm; tras el LCM profundo 5,3/6,3; tras el
  superficial 8,2/12,0; tras el oblicuo posterior 11,4/16,7; tras el LCA 16,9/25,5. El LCA se cortó el último, en un
  orden fijo (limitación, p. 2444): su aporte es acumulado. Es una restricción secundaria (introducción, p. 2439); más
  de 10 mm en extensión sugiere una lesión añadida del oblicuo posterior (p. 2443). Del LCP y de la cápsula posterior
  no dice nada: no se añaden.
- **Herramientas**: `colateral.mjs`, `cruzados.mjs` y `medir-flexion.mjs` buscaban el botón Movimiento de la barra
  como menú (`[data-v3-menu="movimiento"]`); desde que es un interruptor (2026-12-07) es `[data-v3="movimiento"]`, y
  `colateral.mjs` no arrancaba. Corregido en las tres; `rodilla-colateral.json` y `rodilla-meniscos.json`
  regenerados con los movimientos nuevos.

### Tendón del poplíteo y violeta del freno secundario (2026-12-11; pendiente de revisión del usuario)

Decisiones del usuario del 2026-12-11, para mirarlas en el móvil.

- **Solo el tendón proximal del poplíteo.** Nau 2005 secciona el tendón del poplíteo (p. 1840), pero Z-Anatomy no
  tiene el tendón como pieza: va con el músculo, y se resaltaba (o se rompía) el poplíteo entero. Ahora, en los dos
  varos y en las dos rotaciones, solo su porción proximal va en magenta, o discontinua con «Esquina posterolateral
  rota»; el vientre queda en su color, sin brillo ni discontinuo. Sin regenerar el `.glb`: al cargar, el visor da a
  cada vértice del poplíteo su altura en reposo sobre la interlínea (`aTendon`, en mm, respecto al punto
  `condilo_tibial_lateral` de `rodilla-puntos.json`, que da -78 mm) y el fragmento cambia el color por debajo de cero
  (`tendonParcial()`, `TENDON_PROXIMAL`, `entrena-3d.js`; como es una distancia y no un 0/1, el corte sale recto y no
  en dientes). Va con la piel, así que sigue a la tibia en el test. `inserciones.json` no tiene el poplíteo, y
  `rodilla-puntos.json` no tiene su unión musculotendinosa; medido sobre la malla, el poplíteo es un cordón de
  4–9 mm de ancho desde su origen en el cóndilo femoral lateral (-35 mm) hasta unos -65 mm y se abre por debajo, así
  que la interlínea queda algo por debajo de donde la malla se ensancha. **El límite tendón–músculo es esquemático,
  sin fuente**: lo dicen la leyenda del menú (`.v3-tendon-nota`), los chips y la leyenda («Tendón del poplíteo
  (proximal)») y las notas de los cuatro tests. Si el usuario elige el poplíteo con el dedo, va entero en magenta,
  como cualquier pieza elegida. Smoke `entrena-3d-lesion` (`estado().movimiento.tendon`).
- **Freno secundario en violeta** (`COLOR_SECUNDARIA` #8b5cf6, antes rosa claro #f9a8d4). Comparado con capturas
  (Playwright, 1280 px, vista anterior del valgo a 0°, fondo claro y oscuro, solo huesos y con todos los tejidos) con
  #f9a8d4, #c084fc, #8b5cf6 y #f472b6: el rosa claro se distinguía bien del magenta del LCM en su tramo libre, pero
  la parte del LCA detrás del fémur translúcido, con fondo claro, casi se fundía con el hueso; #f472b6 se acercaba
  demasiado al magenta; el violeta se lee en los dos fondos y por detrás del hueso, y su tono está lejos del magenta.
  No es de `ESCALA_ALARGAMIENTO` (que en un test no se pinta) ni el magenta. Con los tejidos a la vista el LCA queda
  dentro y no se ve con ningún color: es lo esperado. El discontinuo de lo roto no cambia.

**Patología en 3D, nivel 3 (propuesta, pendiente).** Geometría nueva dibujada (asa de cubo, fractura de Segond,
lesión del cartílago, edema óseo): cara, solo si un punto de estudio concreto lo pide, con su fuente y la revisión
del usuario.

## Visor preparado para kinatomia (2026-12-11; decisión del usuario)

El visor 3D se trasladará a un repositorio aparte, `physiodevapp/kinatomia` (aún sin crear). Este paso es solo la
preparación dentro de physiq-assessment: se resolvieron los cuatro bloqueos de la revisión de arquitectura del
2026-12-04 sin cambiar nada de lo que se ve. Quedan el paso (a) (crear el repositorio y moverlo), el (b) (Entrena lo
usa desde allí) y el (c) (las referencias que se van con él).

### Frontera (actualizada)

**Se irá a kinatomia:**

- `entrena-3d.js` (el visor) y su hoja **`entrena-3d.css`** (nueva, abajo).
- `lib/modelo3d.js`, `lib/movimiento3d.js`, la parte técnica de `data/modelo3d.js` (piezas sin claves de PhysiQ,
  capas, sistemas, zonas, vistas, envolventes, crédito) y `data/movimientos3d.js`.
- `lib/vendor/three/` (con su decodificador meshopt).
- `modelos/`: además de `rodilla.glb`, `rodilla-puntos.json` y `rodilla-inserciones.json`, el visor lee desde el
  2026-12-04 **`rodilla-pliegue.json`, `rodilla-cruzados.json`, `rodilla-colateral.json` y `rodilla-meniscos.json`**
  (opcionales: sin ellos el visor funciona como antes de cada arreglo), y enlaza `LICENCIA.txt`.
- `tools/modelo-3d/` entero (exportador, ajustes, envolventes, cartílago, meniscos, cruzados, colateral,
  separar-tests, medir-flexion y su criterio, compresión). **Amplía la lista:** varias herramientas importan
  `tests/dom-shim.mjs` de PhysiQ (ajustes, envolventes, cartílago, meniscos, separar-tests) y tres abren la página de
  Entrena (`entrena.html#rodilla`: medir-flexion, cruzados, colateral): kinatomia necesitará su propio shim y una
  página mínima que monte el visor.
- La documentación técnica: este archivo (las partes del modelo, el motor y el visor) y
  `docs/entrena-3d-medicion-flexion.md`.
- Las pruebas del lado visor que hoy están en `tests/unit/entrena-3d.mjs` (el `.glb`, las formas, el motor, los JSON
  de `modelos/`) y las secciones de smoke que solo miran el visor.

**Se queda en Entrena:** `lib/indice3d.js` («Relacionado»), los `lugar` de las hipótesis (`data/<región>.js`),
**`data/anatomia3d.js`** (nuevo: pieza → clave de Kenhub, alias de «Relacionado» y los colores de los lugares), los
modos de juego de `entrena.js`, `PREFS`, los enlaces a Kenhub (`enlacesAnatomia`, `data/anatomia.js`), los enlaces
fijos (`leerEnlace3d`) y `docs/catalogo-3d-rodilla.md` (sale de los tests de la 4b), y las reglas de
`entrena.html` que encajan el visor en sus páginas (`#anat3d`, el inicio en 3D, los modos con puntos, la carga ancha
reservada `data-panel3d`, «Relacionado», «Créditos» de la cabecera).

### Los cuatro bloqueos

1. **Kenhub.** El visor ya no importa `lib/tests-4b.js`. Las piezas no llevan `anatomia` ni el modelo `claves`: van
   en `ANATOMIA_3D` (`data/anatomia3d.js`, lado Entrena), con el mismo contenido. `lib/indice3d.js` las recibe como
   parámetro (`A`): `clavesPieza(A, id)`, `piezasDeClaves(A, claves)`, `indiceEstructura({ M, A, … })`,
   `vistaIndice(clave, { A, … })`, `banderasRegion(M, A, cribado)`. La ficha de la pieza pinta lo que le da
   **`opciones.enlacesPieza(id) → [{ url, texto, titulo?, idioma? }]`**; Entrena la pasa en sus siete
   `montarVisor` (`enlacesPieza3d()`), con el mismo texto, título y «EN» de antes.
2. **CSS.** Las reglas `.v3-*`, `.visor-3d` y `.visor-cargando` pasan de `entrena.html` a `entrena-3d.css`, que solo
   usa variables `--v3-*` (con valores por defecto del tema claro en `:where(:root)`); `entrena.html` las asigna en
   su `:root` desde sus colores (`--v3-surface: var(--surface)`…), así que siguen el tema claro u oscuro. Entrena la
   enlaza en su `<head>`, antes de su `<style>`: sin parpadeo mientras llega el módulo (el marcador «Cargando el
   modelo…» y la carga ancha reservada ya tienen sus estilos). Si una página no la enlaza, `montarVisor()` la añade
   y espera a que cargue. Las barras de desplazamiento compartidas se partieron en dos reglas (la del visor y la de
   Entrena). Quedan en Entrena las de lo que Entrena pinta dentro del visor («Relacionado»: `.v3-ind*` salvo las
   etiquetas Urgencia/Derivación, que el visor también usa).
3. **Rutas.** Todo lo que el visor carga se resuelve respecto a su módulo: `RAIZ = new URL('./', import.meta.url)`
   y `ruta(p)` para el `.glb`, los JSON, `LICENCIA.txt` y su CSS (`CSS_VISOR`); three.js ya iba por `import`
   relativos. Igual desde `entrena.html`, el hub, la vista previa o un `vendor/kinatomia/`. `deploy-to-hub.yml` copia
   `entrena-3d.css`; `tools/artefacto-entrena.py` la copia y sustituye `cargador().loadAsync(ruta(M.archivo))`;
   `medir-flexion.mjs` toma three.js del propio visor (`entrena-3d.js` exporta `THREE`) en vez de una ruta fija;
   `sw.js` (caché en tiempo de ejecución del mismo origen) y `.assetsignore` no necesitaban cambios.
4. **Referencias.** `problemasMovimiento()` ya recibía el registro como parámetro (`registro`), y nada del lado
   kinatomia importa `data/referencias.js` (test unitario). El registro no se mueve aún (paso c).

### Contrato de ids

`idsModelo(region)` (`data/modelo3d.js`) da `{ piezas, zonas }` en su orden, y `tests/fixtures/ids-modelo3d.json`
los fija: renombrar, quitar, añadir o reordenar uno hace fallar `node tests/unit.js` con un mensaje que dice qué
actualizar (los `lugar`, `data/anatomia3d.js`, los enlaces de Entrena). El mismo test comprueba que todo lo que
Entrena cita del modelo existe en él. Rodilla: 93 piezas y 15 zonas.

### Referencias que se irán con kinatomia (paso c)

Citadas **solo** por lo 3D (`data/movimientos3d.js` y `fuentes` de las piezas), 19: Bhimani 2022, Briese 2025 (LCP),
Briese 2025 (valgo), Grelsamer 1994, Hancock 2013, Henningsen 2023, Kono 2018, Kono 2020, Lorenz 2015, Moewis 2016,
Nau 2005, Nha 2008, Nhan 2021, Rajagopal 2016, Rohman 2016, Seon 2009, Wilebski 2026, Willinger 2020 y Zheng 2008.
**Compartidas** con la 4b de rodilla (se quedan en el registro de PhysiQ y kinatomia necesitará una copia):
Figueroa 2021 y Tanaka 2022. **Sin entrada en el registro**: las notas de las piezas citan en el texto Chen 2022
(cartílago, *Front Endocrinol*; la clave `'Chen 2022'` del registro es otro artículo, del hematoma epidural),
Kızılgöz 2023 y Rust 2026 (grasa subcutánea) y Peri 1991 (grasa poplítea); `tests/referencias.mjs` solo cuenta las
`fuentes` de las piezas, así que no se detectaban.

### Comprobación de que nada cambió

Antes de tocar nada y después, con Playwright (escala 1), 103 estados fijos en móvil (390 × 780, táctil) y ancho
(1280 × 800, panel): el marcador de carga (con `entrena-3d.js` retenido), la entrada, cada una de las 9 capas, los
menús Vista, Tejidos y Estructuras, seis piezas con su ficha y su «Relacionado», la flexión a 0/30/90/140° y los 10
tests con y sin lesión. En cada uno, `caja.estado()` y `estadoTest()`, el HTML del visor, el estilo calculado y la
caja de cada elemento, y la captura. La referencia salió idéntica en dos pasadas. **Resultado:** las 103 capturas
idénticas píxel a píxel; `estado()`, `estadoTest()` y el HTML del visor idénticos (salvo el `href` de la licencia,
ahora absoluto, que resuelve a la misma URL); y los estilos calculados y las cajas de los 25 892 elementos medidos,
iguales en todo salvo la presencia de las propias variables `--v3-*`. El smoke cambió una sola comprobación: «three.js
y el modelo solo se piden al entrar» (`entrena-3d`) miraba cualquier petición con `entrena-3d` y ahora mira
`entrena-3d.js`, porque la hoja `entrena-3d.css` se pide con la página a propósito.

### Pendiente para el paso (a)

- Crear `physiodevapp/kinatomia` y mover lo de la frontera con su historial, y que Entrena lo use desde allí
  (`vendor/kinatomia/` copiado en el despliegue, o submódulo; a decidir).
- Una página mínima propia que monte el visor (para las herramientas que hoy abren `entrena.html`) y su propio
  `dom-shim`.
- La ficha usa aún tres clases del CSS de Entrena (`.anat`, `.anat-en` y `.enlace-ext`, en el enlace de la
  licencia) y el título del nombre de la ficha del movimiento dice «Más: Relacionado y Kenhub»: pasarlos a la hoja
  del visor y a un texto que dé quien lo usa.
- Partir `tests/unit/entrena-3d.mjs` y las secciones de smoke entre los dos repositorios.
- Paso (c): llevarse las 19 referencias de arriba (y una copia de las 2 compartidas) a un registro propio, y dar
  entrada a las 4 que hoy solo están en el texto de las notas.

## Paso (a): traslado a kinatomia (2026-12-12)

Hecho en la rama `traslado-rodilla` (copia sin historial de physiq-assessment@4209bcc). Lo que cambió respecto a la
copia, y por qué:

- **Hoja del visor (`entrena-3d.css`)**: el visor daba por hechas reglas generales de la página de Entrena. Fuera de
  ella, los botones tomaban la letra del navegador (Arial 13,3 px) y los párrafos su margen, y la línea de gestos subía
  24 px (lo encontró la comparación con Entrena). Ahora la hoja lleva, sin peso (`:where`), `button { font: inherit;
  color: inherit; cursor: pointer }` con su `:focus-visible`, `p, h1–h3 { margin: 0 }` y las clases de la ficha que
  ponía Entrena (`.anat`, `.anat a`, `.anat-en`, `.enlace-ext`) con variables `--v3-*`. En Entrena no cambia nada:
  sus reglas tienen más peso y los mismos valores.
- **Título de «Más» en la ficha del movimiento**: decía «Más: Relacionado y Kenhub». Ahora sale de la opción nueva
  `textoMas` de `montarVisor()`; sin ella, de lo que se pase («Relacionado» si hay `indice`, «enlaces» si hay
  `enlacesPieza`). La página mínima pasa `textoMas: ''` («Más»). **Para el paso (b):** Entrena debe pasar
  `textoMas: 'Relacionado y Kenhub'` para conservar su texto.
- **Cita del cartílago**: las notas de las tres piezas de cartílago citan «Chen 2022, cartílago» (antes «Chen 2022»,
  que en el registro de PhysiQ es otro artículo); su entrada es `'Chen 2022 (cartílago)'` con `citadaComo`.
- **Herramientas**: `colateral.mjs`, `cruzados.mjs` y `medir-flexion.mjs` abren `index.html` (antes
  `entrena.html#rodilla` y el botón del modo); las que importaban el `dom-shim` de PhysiQ importan el propio
  (`tests/dom-shim.mjs`).
- **Pruebas**: de `tests/unit/entrena-3d.mjs` se trajo lo del modelo y el motor (`tests/unit/modelo3d.mjs`). Se
  quedan en Entrena: «Relacionado», los `lugar` y su alcance tocando, los tests de la 4b con `mov3d`, las banderas
  rojas en 3D, el catálogo y los enlaces fijos, que la lesión no llegue a la app, el despliegue y lo que comprobaba
  `entrena.html`. Las pruebas de la hoja y de la frontera se reescribieron para este repositorio.

**Comprobación de que se ve igual** (`node tests/comparar-entrena.mjs <physiq-assessment>`): la página mínima contra
«Explorar en 3D» de `entrena.html#rodilla` en main de physiq-assessment (4209bcc), servidas en local, Chromium sin
pantalla, escala 1, móvil (390 × 780, táctil) y ancho (1280 × 800, con el panel). 33 estados en cada uno: entrada,
las 9 capas, la flexión a 0/30/90/140° y los 11 tests sanos (al final de su recorrido) y los 9 con lesión.
**Resultado: 66 de 66 idénticos** en `caja.estado()` y `caja.estadoTest()`, en la captura del modelo (el lienzo) y en
la del visor entero, botones y pie incluidos. Diferencias encontradas por el camino y su causa: (1) el lienzo empezaba
en y = 56,19 px (la altura del título de la página), y la captura salía un píxel más alta: el título tiene ahora
24 px de alto; (2) la línea de gestos 24 px más arriba: las reglas generales de Entrena de arriba; (3) un anillo de
foco en «<ligamento> roto» solo en kinatomia: el `:focus-visible` de Chromium tras un clic desde el script, en una
página que aún no había recibido ningún clic (Entrena sí, el de entrar en el modo); con un clic de verdad, igual. Las
tres eran del entorno de la comparación o de la página, ninguna del modelo.

## Hombro, paso 2: el visor abre más de un modelo (kinatomia, 2026-12-12)

Tres cambios en `entrena-3d.js` para que la página mínima abra el hombro (`index.html?region=hombro`) en modo explorar,
sin movimiento. En la rodilla no cambia nada (el smoke de la rodilla pasa igual; los cambios solo actúan con un modelo
que no tenga lo de la rodilla):

- **Capas del modelo**: el menú y el texto «Capa n de m» salen de `M.capas` (si el modelo trae las suyas; si no,
  `CAPAS_3D`, las de la rodilla) y solo enseñan las capas con alguna pieza. El hombro tiene sus nueve capas (opción A
  del inventario) y aún no tiene piel ni tejido subcutáneo: enseña de la 3 a la 9 («Capa 3 de 9»).
- **JSON derivados del movimiento**: `-pliegue`, `-cruzados`, `-colateral` y `-meniscos.json` solo se piden si el
  modelo tiene `inserciones` (la rodilla); el hombro no los tiene y no da 404.
- **Nombre del lienzo**: `M.deNombre` («del hombro derecho»); sin él, como antes («de la rodilla derecha»).

`index.html` lee `?region=` (solo una región de `MODELOS_3D`; sin ella, la rodilla, igual que antes) y cambia el título
de la página. **Para el paso (b):** nada que hacer en Entrena por estos cambios; si Entrena abre el hombro, que pase
`movimientos: []` hasta que tenga movimiento.

El exportador se generalizó por región (`exportar.py <blend> <repo> [región]`; lo común en `exportar_comun.py`, el
hombro en `exportar_hombro.py`). Detalle del hombro, el recorte, lo pendiente y el peso: `docs/hombro/inventario.md`,
«Paso 2: exportación».

### Hombro, paso 2b: lo dibujado (kinatomia, 2026-12-12; pendiente de revisión del usuario)

Sin cambios en el visor ni en el motor. `tools/modelo-3d/hombro-dibujadas.mjs` dibuja la piel y el tejido subcutáneo
(método nuevo: envolvente por vóxeles, porque el tubo de la rodilla no sirve para hombro, cuello y tórax), el cartílago
de la cabeza humeral y de la glenoides (el enfoque de `cartilago.mjs`, con el grosor de Schleich 2017) y los cordones
lateral y medial del plexo, y marca las cuatro zonas sin rótulo. `cartilago.mjs` exporta más funciones de geometría en
`GEO` para reutilizarlas (la rodilla no cambia). Detalle, cifras y límites: `docs/hombro/inventario.md`, «Paso 2b».

### Hombro, paso 2c: los músculos bajo la fascia (kinatomia, 2026-12-12)

El paso 5c de la rodilla, aplicado al hombro. El bucle sale de `exportar.py` a `exportar_comun.py` (`bajo_fascia()`),
con lo que cambia por región como parámetros: la rodilla le pasa su «fuera» (desde el eje del miembro) y nada más, y
sale byte a byte igual; el hombro usa la normal de la fascia de Z-Anatomy, mete también lo que asoma por fuera, no toca
lo que queda más allá del borde de la fascia ni mete nada en un hueso. Sin cambios en el visor. Detalle, cifras y la
comprobación de la rodilla: `docs/hombro/inventario.md`, «Paso 2c».

### Hombro, paso 3: el movimiento (kinatomia, 2026-12-13; pendiente de revisión del usuario)

El hombro se mueve: la elevación en el plano de la escápula (14–120°) con el ritmo de la escápula de Kai 2016. El motor
gana una rama (`girosHombro()` en `lib/movimiento3d.js`; `poseHuesos()` y `problemasMovimiento()` la llaman si el
movimiento lleva `hombro`), así que la rodilla sigue por el mismo camino de antes. El visor, cuatro cambios pequeños:
añade los puntos de `M.esqueleto` a los de las zonas (solo para el motor), no pide inserciones si el modelo no las tiene,
enfoca la cabeza humeral al entrar y dice «arrastra el húmero». Los huesos `seg_*` del hombro se posan con el mismo
`matrizGiros()` de siempre (los intermedios los calcula el motor, no `fraccionTibia`). Criterio, herramienta de medir,
pesos, fuentes y límites: `docs/hombro/inventario.md`, «Paso 3».

### Hombro, paso 3b: formas por ángulo en el visor (kinatomia, 2026-12-13; pendiente de revisión del usuario)

El visor mezcla las formas por ángulo del hombro (`tools/modelo-3d/hombro-formas.mjs`, «<movimiento>_<ángulo>»): al posar
un movimiento del hombro, en cada malla con piel que las lleva pone las dos formas más cercanas al ángulo
(`pesosFormasHombro()` de `lib/modelo3d.js`, de la referencia a la primera de 0 a 1) en la malla y en su cara de dentro; al
salir del movimiento, a cero. Las mallas de la rodilla no entran (sus formas se llaman `flexion_*` y `aislado_*` y siguen con
`ponerFormas`). La herramienta de medir las aplica igual y lo comprueba contra el visor real (0 mm). El resto (deslizamiento
escapulotorácico, rotación axial de Kolz 2021, criterio antes y después): `docs/hombro/inventario.md`, «Paso 3b».

### Hombro, paso 3c: flexión y abducción coronal (kinatomia, 2026-12-13; pendiente de revisión del usuario)

Sin cambios en el visor: los dos movimientos nuevos (`elevacion_flexion` y `elevacion_abduccion`, de 14 a 130°) entran en la
lista de `MOVIMIENTOS_3D.hombro` y el visor los mezcla con sus formas como la elevación en el plano de la escápula. En el motor,
`rotacionAxial.secuencia` admite `'YXY'` (la de la ISB para el húmero; `axialHumero()`), porque X-Z'-Y'' es singular hacia los
90° de flexión; sin `secuencia`, X-Z'-Y'' como antes. Fuente (los datos crudos de Henninger 2025 en Zenodo), deslizamiento,
formas, criterio y peso: `docs/hombro/inventario.md`, «Paso 3c».

### Hombro, paso 3d: las formas del hombro, aparte y al entrar en un movimiento (kinatomia, 2026-12-13; pendiente de revisión del usuario)

Decisión del usuario: bajar el peso inicial del hombro. Las formas por ángulo ya no van en `hombro.glb` sino en
`modelos/hombro-formas.glb` (`M.formas` en `data/modelo3d.js`; lo escribe `tools/modelo-3d/separar-formas.mjs` sobre el `.glb`
ya comprimido, sin pérdida). El visor lo pide la primera vez que se entra en un movimiento del hombro (`cargarFormasHombro`), lo
lee con el mismo GLTFLoader y pone las formas en la geometría como lo haría el cargador (relativas), también en la copia de
dentro; no espera a tenerlas (el movimiento se usa mientras llegan) y al llegar las aplica al ángulo de ese momento. three.js
rehace el programa del material al cambiar el número de formas. `caja.movimiento` las espera; `caja.formasHombro()` dice qué
piezas las tienen. Sin `M.formas` (la rodilla), nada cambia. Los movimientos (los tres con Henninger 2025 en el plano medido), el
tríceps, el criterio y los tiempos de carga: `docs/hombro/inventario.md`, «Paso 3d».

### Hombro, paso 3e: el plano escapular hasta 130° y el cierre de las elevaciones (kinatomia, 2026-12-13; pendiente de revisión del usuario)

Sin cambios en el visor ni en el motor: la elevación en el plano de la escápula llega a 130° (la fila de 130° de Henninger 2025 en
`data/movimientos3d.js`, su deslizamiento y sus formas por ángulo, en `hombro-formas.glb`). La prueba de que la fascia braquial siga
a los músculos de debajo con los pesos (`tools/modelo-3d/hombro-fascia-pesos.mjs`) se midió y se descartó: el tríceps asomaba en el
plano escapular y en la abducción. `medir-hombro.mjs` gana `--glb <ruta>` para medir un `.glb` antes de publicarlo. Decisiones,
criterio y el cierre de las elevaciones: `docs/hombro/inventario.md`, «Paso 3e» y «Cierre de las elevaciones».

### Hombro, paso 4: las rotaciones, la cápsula como bandas y formas en piezas rígidas (kinatomia, 2026-12-13; pendiente de revisión del usuario)

Dos movimientos nuevos del hombro (tanda ii), `rotacion_0` (brazo al lado, codo a 90°) y `rotacion_90` (a 82° de elevación en un
plano de 13°), con los datos de Henninger 2025 (ERaR y ERa90). En el motor, `hombro.rotacion`: el valor es la rotación «clínica»
del antebrazo (`rotacionClinica()`), la escápula se cuenta desde `ritmo.reposo` y, con el brazo separado, el húmero va a la
elevación y el plano de las tablas (`humeroRotacion()`); `problemasHombro()` lo comprueba. Las formas por ángulo admiten ángulos
negativos («m40») y una forma en la referencia (`pesosFormasHombro()` y `nombreFormaHombro()` de `lib/modelo3d.js`; en las
elevaciones da lo mismo que antes). En el visor, tres cambios pequeños: las formas del hombro también se ponen en mallas sin piel
(el rodete y las demás rígidas blandas: `cargarFormasHombro` y `hombroConFormas` ya no piden `isSkinnedMesh`), el nombre de una
forma puede llevar «m», y el valor de una rotación del hombro dice «ext.»/«int.» como el test de rotación de la rodilla. La rodilla
no cambia. Las bandas (`tools/modelo-3d/hombro-bandas.mjs`), las formas, el criterio y las fuentes: `docs/hombro/inventario.md`,
«Paso 4».

### Estado en la dirección (Kinema 3B, paso 1, primera parte; 2026-12-30; pendiente de la revisión de Codex y de Edu)

Al recargar, o al salir y volver atrás, se perdía todo: ángulo, pieza, capas y cámara. Ahora `index.html` lo guarda en la
dirección, tras `#`, y lo recupera al abrir; también sirve para compartir una postura. `?region=` no cambia.

- **Reparto.** El visor da y recibe un objeto (opción `estado` de `montarVisor`, apagada por defecto); la página lo pasa a texto y
  lo comprueba con `lib/estado3d.js`, donde está descrito el formato. Entrena ni pasa la opción ni carga ese archivo.
- **Qué se guarda.** Región, lado, capa y «Solo esta», tejidos, ocultas en su orden, aislada, elegida (y si se ve en su color),
  movimiento con su valor, lesión y «Hueso» fijado a mano, posición de la cámara y centro del giro, a la micra.
- **Qué no.** Menús, leyenda, ficha desplegada, ayuda, la capa a la que vuelve el botón «Piel» y el último movimiento del que se
  salió. Tampoco se guarda mientras se ve una tarjeta de «Relacionado», unos lugares, un test que se mueve solo o ¿Qué test es?.
- **Todo o nada.** Una dirección cortada, mal escrita, de otra versión, región o lado no se aplica: el visor abre como siempre, lo
  dice en la consola y la deja como está hasta que se toque algo. Cambiar el formato sube la versión.
- **Cuándo se escribe.** Con `history.replaceState`, sin añadir entradas al historial: cada 400 ms como mucho mientras se gira o se
  arrastra (Safari corta a los 100 cambios en 30 s) y en el acto al soltar, sin temporizador. Esperar a `pagehide` no sirve: Chromium ya no cambia la
  dirección ahí; y si se recarga nada más soltar, `beforeunload` también llega tarde. Se perdía el último giro.
- **Atrás, adelante u otro enlace en la misma pestaña.** Se pone lo que diga la dirección; sin nada tras `#`, la rodilla de
  entrada, como al recargar. Si la dirección cambia mientras se carga el modelo o el movimiento, queda la última.
- **En otra pantalla** la cámara es la misma, pero el encuadre depende de la forma del visor: puede verse más o menos a los lados.

### Pendiente: estiramiento muscular desde OpenSim (rodilla; petición del usuario, 2026-12-13; sin implementar)

Los músculos que cruzan la rodilla no tienen hoy estiramiento en el visor. Calcularlo con el modelo de OpenSim de
Rajagopal 2016 (licencia MIT, ya usado para la rótula) durante la flexión y colorear cada músculo como los ligamentos,
como longitud musculotendinosa normalizada respecto a una postura de referencia, no en mm absolutos (los huesos no son
los suyos). Lo mismo para el hombro con Seth 2016/2019 (`docs/hombro/inventario.md`, «Pendiente del paso 3»). Sin cifras
todavía.

