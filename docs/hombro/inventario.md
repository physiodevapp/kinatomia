# Hombro: inventario de piezas (paso 1)

Estado: **decisiones aceptadas por el usuario** (las 11 de la sección 6, tal cual, 2026-12-12) · paso 2 (exportación)
hecho, ver «Paso 2: exportación» · paso 2b (lo que Z-Anatomy no trae) hecho, pendiente de revisión del usuario, ver
«Paso 2b» · paso 2c (los músculos bajo la fascia) hecho, ver «Paso 2c» · paso 3 (el movimiento: criterio, herramienta,
esqueleto, pesos y la elevación en el plano de la escápula) hecho en parte, ver «Paso 3» · paso 3b (decisiones del usuario
del 2026-12-13: deslizamiento escapulotorácico, rotación axial de Kolz 2021, formas por ángulo, nueva regla «pieza honda»)
hecho, pendiente de revisión del usuario, ver «Paso 3b» · paso 3c (decisiones del usuario del 2026-12-13 sobre los
pendientes del 3b; la flexión y la abducción coronal con los datos de Henninger 2025) hecho, pendiente de revisión del usuario, ver
«Paso 3c» · paso 3d (decisiones del usuario del 2026-12-13 sobre los pendientes del 3c: formas aparte, los tres movimientos con
Henninger 2025 en el plano medido, el tríceps) hecho, pendiente de revisión del usuario, ver «Paso 3d» · paso 3e (decisiones del
usuario del 2026-12-13 sobre los pendientes del 3d: el plano escapular hasta 130°, la fascia braquial con pesos, probada y
descartada) y el cierre de las elevaciones, ver «Paso 3e» y «Cierre de las elevaciones» · paso 4 (decisiones del usuario del 2026-12-13: elevaciones
cerradas con sus límites; las rotaciones con Henninger 2025 y la cápsula, el rodete y los ligamentos fuera del hueso) hecho, pendiente de
revisión del usuario, ver «Paso 4» al final · 2026-12-13

Es el paso 1 de «Paso a paso por región» (`docs/modelo-y-visor.md`): solo inventario y propuesta. No se ha exportado
nada, no se ha tocado el visor ni el motor y no se ha cambiado physiq-assessment.

**Qué se leyó y cómo se comprobó**

- `CLAUDE.md` y `docs/modelo-y-visor.md` de este repositorio («Paso a paso por región», «Capas», «Inventario de
  Z-Anatomy», «Lecciones para las siguientes articulaciones», y la lista `PIEZAS` de `tools/modelo-3d/exportar.py`).
- `data/hombro.js` de `physiodevapp/physiq-assessment` (clon en solo lectura, 4209bcc): las 11 hipótesis, sus 49 tests
  de la 4b, las preguntas de cribado propias del hombro y sus `anatomia`. Los datos de los cruces de la sección 4 se
  sacaron importando el módulo, no a mano.
- **Z-Anatomy, alcanzable**: `Z-Anatomy/Models-of-human-anatomy` (clon en solo lectura, commit bed2eb0). Se abrió su
  `Startup.blend` (el del 2023-05-02, el mismo que usa la rodilla) con `bpy` 5.2.5 y se volcó cada objeto: 7 184
  (4 569 mallas, 951 curvas, 1 660 rótulos). **Cada nombre de malla de las tablas de la sección 2 se comprobó contra
  ese volcado: los 173 existen, tal cual escritos.** Las cifras de la sección 1.2 se midieron sobre las mallas del
  `.blend` (con sus modificadores aplicados).
- Lo que **no** se hizo: leer fuentes de la literatura. Ninguna cifra clínica o cinemática de este documento sale de una
  fuente; las medidas son del modelo de Z-Anatomy (un solo sujeto, de BodyParts3D) y están rotuladas así. Los nombres de
  autores que aparecen en la sección 5 son candidatos «de memoria, sin leer».

**En una frase:** el hombro cabe en Z-Anatomy casi entero (145 piezas en el recorte recomendado: 144 mallas de
Z-Anatomy y el tendón del bíceps, que sale de cortar una de ellas; más 6 que habría que dibujar), pero faltan el cartílago articular, la piel, el nervio frénico y los cordones
lateral y medial del plexo, y, sobre todo, el motor actual (un eje por hueso) no sirve: el hombro pide una cadena
tórax–clavícula–escápula–húmero con rotaciones de tres ejes y un ritmo escapulohumeral.

## 1. Recorte propuesto

### 1.1 Qué abarca y por qué

Coordenadas en el sistema de Z-Anatomy (metros, Z arriba), lado **derecho** (como la rodilla). Centro de la cabeza
humeral medido sobre la malla: (−0,176; 0,024; 1,394).

| Límite | Propuesta | Por qué |
|---|---|---|
| Distal (húmero) | plano horizontal en **z = 1,22 m**: 18,5 cm bajo lo más alto de la cabeza humeral (1,405) y 17 cm bajo su centro; el 58 % proximal del húmero (largo 31,8 cm) | Deja entera la inserción del deltoides (huella entre 1,27 y 1,31; tuberosidad deltoidea en 1,287) con 5 cm de margen, y el surco del radial (1,256). Es el mismo orden que la rodilla (15 cm a cada lado de la articulación). Corta por el vientre del bíceps, el tríceps y el braquial: el exportador ya sabe cortar músculos y poner tapas (paso 5b) |
| Proximal (cuello) | plano horizontal en **z = 1,53 m** | Incluye C3–C7 enteras (C3 va de 1,493 a 1,520) y las raíces del plexo (entre 1,43 y 1,50); la cintilla superior del trapecio, el esternocleidomastoideo y los escalenos quedan cortados con tapa. C2 (1,509–1,551) cae a caballo del plano y se deja fuera |
| Inferior (tórax) | plano horizontal en **z = 1,13 m** | Deja las costillas 1–8 enteras (la 8.ª va de 1,14 a 1,29) y el serrato anterior entero (llega a 1,15). El ángulo inferior de la escápula está en 1,234, a la altura de T7–T8 |
| Medial | plano vertical en **x = +0,035 m** | Deja entero lo que está en la línea media (manubrio y cuerpo del esternón, x de −0,029 a +0,028; columna, ±0,04) sin entrar en el lado izquierdo. Corta el pulmón, el diafragma y el corazón si se aceptan las vísceras (decisión 4) |
| Lateral | sin plano | La parte más lateral del húmero (x = −0,26) y del deltoides (−0,23) ya cae dentro |

Qué huesos van **enteros** (nada a medias): escápula, clavícula, manubrio, cuerpo del esternón, costillas 1–8 (con los
cartílagos costales 1–7), vértebras C3–C7 y T1–T8. Solo el húmero se corta, y los músculos que lo cruzan (con tapas,
como en la rodilla).

**Por qué este recorte** (de las preguntas que el modelo tiene que poder responder):

- **Glenohumeral, acromioclavicular y esternoclavicular** (hipótesis h1, h2, h4, h5, h7, h10, h11): las tres
  articulaciones con sus cápsulas y ligamentos, y el acromion con la bursa y el arco coracoacromial.
- **Escapulotorácica** (h8, serrato, trapecio, discinesia): la escápula necesita el tórax debajo. Con las costillas 1–8 se
  ve por dónde se desliza y por qué el serrato la mantiene pegada. En el modelo, la escápula queda a 21,5 mm de la
  2.ª costilla, 9,1 de la 3.ª, 4,4 de la 5.ª y 5,8 de la 7.ª: no hay contacto, así que el plano de deslizamiento es un
  hueco que el motor tendrá que respetar sin que el modelo lo ponga.
- **Primera costilla y escalenos** (h9): la 1.ª costilla (a 3,2 mm de la clavícula en el modelo), su cartílago, T1,
  C7 y los tres escalenos.
- **Cervical** (h6, Spurling, y banderas del plexo): C3–C7 con sus discos y las raíces del plexo braquial, pero **rígida**
  (el paso 8 no la mueve; ver 5.2).
- **Plexo braquial distal, axilar, supraescapular, torácico largo, accesorio y arteria axilar** (banderas rojas y 4b):
  todo está en Z-Anatomy menos los cordones lateral y medial (sección 3).

**Variantes** (decisión 2). Las cifras son de la sección 2: «núcleo» (N) es solo el hombro; «contexto» (C) es el cuello y
el tórax que lo rodean:

| Variante | Piezas de Z-Anatomy | Triángulos estimados* |
|---|---|---|
| **Núcleo**: sin C3–T8, discos, costillas 2–8 ni cartílagos costales | 96 | ≈ 217 000 |
| **Recomendada**: núcleo + contexto (C) | 145 | ≈ 380 000 |
| Con las 19 piezas opcionales (O) | 164 | ≈ 416 000 |
| Con las 9 vísceras (V) | 173 | ≈ 469 000 |

\* Triángulos de cada pieza con sus modificadores aplicados, limitados a los topes del exportador (6 000 por pieza;
9 000 en huesos y fascias). Es antes de recortar y de comprimir, así que es una cota, no la cifra final. Para
compararla: la rodilla, con 87 piezas, tiene 156 767 triángulos y 0,83 MB comprimidos. **La recomendada es ≈ 2,4 veces
la rodilla**, y la carga en móviles modestos hay que medirla (medida 0.6 del plan): ver decisión 10.

### 1.2 Lo que mide el modelo de origen (lección 3 de la rodilla)

Medidas sobre las mallas de Z-Anatomy, sin cifras de la literatura. Se hicieron ahora, antes de diseñar, porque en la
rodilla el cartílago no cabía «encima» del hueso.

| Medida | Valor | Qué implica |
|---|---|---|
| Húmero ↔ escápula (distancia mínima) | 0,8 mm | Los huesos **ya se tocan**: no hay hueco de cartílago, igual que en la rodilla. El cartílago hay que dibujarlo hacia dentro del hueso (`cartilago.mjs`) |
| Clavícula ↔ escápula | 0,1 mm · Clavícula ↔ manubrio: 0,0 mm | Igual en la acromioclavicular y la esternoclavicular; sus discos de Z-Anatomy ocupan el hueco |
| Rodete glenoideo ↔ húmero / ↔ escápula | 0,0 mm / 0,0 mm | El rodete está pegado a los dos huesos |
| Acromion ↔ cabeza humeral | 5,1 mm | El espacio subacromial del modelo (el de un sujeto, en reposo). No es una cifra clínica |
| Bursa subacromial | 24 × 23 × 9 mm; a 0,4 mm del húmero, tocando al supraespinoso y al deltoides | Cierra el espacio, pero a 15,9 mm de la subdeltoidea: son **dos piezas separadas**, no un solo saco continuo |
| Tendón de la porción larga del bíceps | no es pieza: va dentro de la malla de la cabeza larga. El vientre llega a 41 mm de ancho y el tramo entre z = 1,319 y 1,363 m mide solo 10 × 7 mm: **ahí está el tendón** | Se puede separar con un corte plano (como el tendón del cuádriceps en la rodilla) |
| Cápsula glenohumeral | una pieza: 47 × 47 × 58 mm, 219 vértices | No separa banda anterior, posterior ni receso axilar. El ligamento glenohumeral inferior es otra pieza de solo 25 vértices |
| Ligamentos | 4 a 25 vértices, con «subdivisión» y «grosor» de 0,5 mm | Como los de la rodilla: el exportador aplica los modificadores |
| Huellas de origen e inserción | Z-Anatomy trae mallas `.or` (origen) y `.er` (inserción) del supraespinoso, el infraespinoso, el redondo menor, el subescapular, el deltoides, el serrato, los romboides, el pectoral menor y otros | Son la base de los **puntos de inserción** del paso 7 |
| Rótulos de accidentes óseos (`.j`) | 29 existen en la zona y sirven de zonas (sección 2.11) | Como las 15 zonas de la rodilla |

### 1.3 Lo que se deja fuera, y por qué

Cabeza (C1, C2, cráneo y músculos de la cara y del cuello alto), el lado izquierdo, la columna por debajo de T8 y las
costillas 9–12, el antebrazo y el codo (el húmero se corta antes), la mano, los músculos profundos de la espalda
(erectores, multífidos, esplenios), los intercostales, los músculos del abdomen, las demás vísceras y los ligamentos de
la columna. Ninguno interviene en una hipótesis, un test ni una pregunta del hombro. **Cuestión abierta**: el
olécranon queda fuera, y con él el «signo de percusión olécranon–manubrio» de h11 (sección 4.3).

## 2. Piezas candidatas de Z-Anatomy

Las 173 piezas de las tablas de abajo, con el nombre **exacto** de su malla en `Startup.blend` (todas existen).
Columnas:

- **`id` propuesto**: el que tendría la pieza en `data/modelo3d.js` (el contrato de ids, ahora versión 1.0.0 para la
  rodilla; el hombro tendría el suyo, aparte).
- **Tipo**: uno de `TIPOS_PIEZA` (`hueso`, `cartilago`, `ligamento`, `menisco`, `capsula`, `sinovial`, `bursa`, `fascia`,
  `musculo`, `tendon`, `nervio`, `arteria`, `vena`). El rodete y los discos no tienen tipo propio: se proponen como
  `menisco` y `cartilago` (decisión 6). `visceral` solo existiría si se aceptan las vísceras (decisión 4).
- **Capa** (1–9) y **sistema** (`hueso`, `articular`, `musculo`, `neurovascular`, `piel`; `visceral` solo con la decisión 4).
- **Alcance**: N = núcleo del hombro · C = contexto cervicotorácico · O = opcional · V = visceral (decisión 4).
- Las mallas de Z-Anatomy llevan el sufijo `.r` en el lado derecho y ninguno en la línea media.

### 2.0 Las nueve capas del hombro (propuesta, decisión 5)

La rodilla tiene nueve capas, de fuera a dentro. El hombro necesita separar dos cosas que la rodilla no separaba: los
músculos que tapan al manguito (deltoides, trapecio, pectoral mayor, dorsal ancho) y el manguito mismo, con la bursa
subacromial entre los dos. Para no pasar de nueve:

| Capa | Contenido (recomendación) | Piezas de Z-Anatomy (N+C+O) | Dibujadas |
|---|---|---|---|
| 1 | Piel (esquemática) | 0 | `piel` |
| 2 | Tejido subcutáneo (esquemático) | 0 | `grasa_subcutanea` |
| 3 | Fascias (deltoidea, pectoral, braquial, cervical), bursa subcutánea acromial, venas superficiales (cefálica, basílica, yugular externa) | 8 | |
| 4 | Músculos superficiales: deltoides (3), trapecio (3), pectoral mayor (3), dorsal ancho, esternocleidomastoideo, bíceps (2), tríceps (3), braquial | 17 | |
| 5 | Bursas bajo el deltoides y el trapecio: subacromial, subdeltoidea y la del trapecio | 3 | |
| 6 | Músculos profundos y manguito (supraespinoso, infraespinoso, redondo menor, subescapular, redondo mayor, coracobraquial, pectoral menor, subclavio, serrato anterior, romboides, elevador, omohioideo, escalenos), fascia clavipectoral y tendón de la porción larga | 18 | |
| 7 | Nervios y vasos | 48 | cordones lateral y medial |
| 8 | Cápsulas, ligamentos, rodete, bursas profundas y discos intervertebrales | 37 | |
| 9 | Huesos, cartílagos costales y cartílago articular | 33 | cartílago glenoideo y de la cabeza humeral |

**Alternativa B**: las capas de la rodilla tal cual (músculos todos en la 4, bursas y manguito en la 5, cápsula en la 7,
interior en la 8). Ventaja: es el mismo esquema y no hay que pensar un segundo. Inconveniente: con «Quitar capa» no se
puede quitar el deltoides sin quitar el manguito, que es lo que se hace en la exploración del hombro. Recomendación: A.
El resultado de A es una simplificación (los nervios y vasos de la axila van bajo los músculos profundos aunque en la
realidad van entre ellos), igual que en la rodilla.


#### 2.1 Huesos y cartílagos costales (capa 9)

| `id` propuesto | Nombre en español | Malla en Z-Anatomy (nombre exacto) | Tipo | Capa | Sistema | Alcance | Notas |
|---|---|---|---|---|---|---|---|
| `escapula` | Escápula | `Scapula.r` | hueso | 9 | hueso | N | 12690 vértices en origen |
| `clavicula` | Clavícula | `Clavicle.r` | hueso | 9 | hueso | N | 789 vértices en origen |
| `humero` | Húmero (proximal) | `Humerus.r` | hueso | 9 | hueso | N | 2143 vértices en origen |
| `manubrio` | Manubrio del esternón | `Manubrium of sternum` | hueso | 9 | hueso | N | 1336 vértices en origen |
| `esternon_cuerpo` | Cuerpo del esternón | `Body of sternum` | hueso | 9 | hueso | C | 2240 vértices en origen |
| `costilla_1` | 1.ª costilla | `First rib.r` | hueso | 9 | hueso | N | 1607 vértices en origen |
| `costilla_2` | 2.ª costilla | `Second rib.r` | hueso | 9 | hueso | C | 2684 vértices en origen |
| `costilla_3` | 3.ª costilla | `Third rib.r` | hueso | 9 | hueso | C | 3492 vértices en origen |
| `costilla_4` | 4.ª costilla | `Fourth rib.r` | hueso | 9 | hueso | C | 4325 vértices en origen |
| `costilla_5` | 5.ª costilla | `Fifth rib.r` | hueso | 9 | hueso | C | 4690 vértices en origen |
| `costilla_6` | 6.ª costilla | `Sixth rib.r` | hueso | 9 | hueso | C | 5078 vértices en origen |
| `costilla_7` | 7.ª costilla | `Seventh rib.r` | hueso | 9 | hueso | C | 4890 vértices en origen |
| `costilla_8` | 8.ª costilla | `Eighth rib.r` | hueso | 9 | hueso | C | 4137 vértices en origen |
| `cartilago_costal_1` | Cartílago costal de la 1.ª costilla | `Costal cartilage of first rib.r` | cartilago | 9 | hueso | C | 233 vértices en origen |
| `cartilago_costal_2` | Cartílago costal de la 2.ª costilla | `Costal cartilage of second rib.r` | cartilago | 9 | hueso | C | 286 vértices en origen |
| `cartilago_costal_3` | Cartílago costal de la 3.ª costilla | `Costal cartilage of third rib.r` | cartilago | 9 | hueso | C | 302 vértices en origen |
| `cartilago_costal_4` | Cartílago costal de la 4.ª costilla | `Costal cartilage of fourth rib.r` | cartilago | 9 | hueso | C | 375 vértices en origen |
| `cartilago_costal_5` | Cartílago costal de la 5.ª costilla | `Costal cartilage of fifth rib.r` | cartilago | 9 | hueso | C | 543 vértices en origen |
| `cartilago_costal_6` | Cartílago costal de la 6.ª costilla | `Costal cartilage of sixth rib.r` | cartilago | 9 | hueso | C | 679 vértices en origen |
| `cartilago_costal_7` | Cartílago costal de la 7.ª costilla | `Costal cartilage of seventh rib.r` | cartilago | 9 | hueso | C | 1149 vértices en origen |
| `vertebra_c3` | Vértebra C3 | `Vertebra C3` | hueso | 9 | hueso | C | 1216 vértices en origen |
| `vertebra_c4` | Vértebra C4 | `Vertebra C4` | hueso | 9 | hueso | C | 972 vértices en origen |
| `vertebra_c5` | Vértebra C5 | `Vertebra C5` | hueso | 9 | hueso | C | 1164 vértices en origen |
| `vertebra_c6` | Vértebra C6 | `Vertebra C6` | hueso | 9 | hueso | C | 1148 vértices en origen |
| `vertebra_c7` | Vértebra C7 | `Vertebra C7` | hueso | 9 | hueso | C | 1078 vértices en origen |
| `vertebra_t1` | Vértebra T1 | `Vertebra T1` | hueso | 9 | hueso | C | 973 vértices en origen |
| `vertebra_t2` | Vértebra T2 | `Vertebra T2` | hueso | 9 | hueso | C | 1071 vértices en origen |
| `vertebra_t3` | Vértebra T3 | `Vertebra T3` | hueso | 9 | hueso | C | 1172 vértices en origen |
| `vertebra_t4` | Vértebra T4 | `Vertebra T4` | hueso | 9 | hueso | C | 1108 vértices en origen |
| `vertebra_t5` | Vértebra T5 | `Vertebra T5` | hueso | 9 | hueso | C | 1076 vértices en origen |
| `vertebra_t6` | Vértebra T6 | `Vertebra T6` | hueso | 9 | hueso | C | 890 vértices en origen |
| `vertebra_t7` | Vértebra T7 | `Vertebra T7` | hueso | 9 | hueso | C | 1397 vértices en origen |
| `vertebra_t8` | Vértebra T8 | `Vertebra T8` | hueso | 9 | hueso | C | 868 vértices en origen |

#### 2.2 Discos intervertebrales (capa 8)

| `id` propuesto | Nombre en español | Malla en Z-Anatomy (nombre exacto) | Tipo | Capa | Sistema | Alcance | Notas |
|---|---|---|---|---|---|---|---|
| `disco_c3_c4` | Disco intervertebral C3-C4 | `Intervertebral disc C3-C4` | cartilago | 8 | articular | C | fibrocartílago: tipo «cartilago» (ver decisión 6); 346 vértices en origen |
| `disco_c4_c5` | Disco intervertebral C4-C5 | `Intervertebral disc C4-C5` | cartilago | 8 | articular | C | fibrocartílago: tipo «cartilago» (ver decisión 6); 430 vértices en origen |
| `disco_c5_c6` | Disco intervertebral C5-C6 | `Intervertebral disc C5-C6` | cartilago | 8 | articular | C | fibrocartílago: tipo «cartilago» (ver decisión 6); 486 vértices en origen |
| `disco_c6_c7` | Disco intervertebral C6-C7 | `Intervertebral disc C6-C7` | cartilago | 8 | articular | C | fibrocartílago: tipo «cartilago» (ver decisión 6); 415 vértices en origen |
| `disco_c7_t1` | Disco intervertebral C7-T1 | `Intervertebral disc C7-T1` | cartilago | 8 | articular | C | fibrocartílago: tipo «cartilago» (ver decisión 6); 586 vértices en origen |
| `disco_t1_t2` | Disco intervertebral T1-T2 | `Intervertebral disc T1-T2` | cartilago | 8 | articular | C | fibrocartílago: tipo «cartilago» (ver decisión 6); 628 vértices en origen |
| `disco_t2_t3` | Disco intervertebral T2-T3 | `Intervertebral disc T2-T3` | cartilago | 8 | articular | C | fibrocartílago: tipo «cartilago» (ver decisión 6); 664 vértices en origen |
| `disco_t3_t4` | Disco intervertebral T3-T4 | `Intervertebral disc T3-T4` | cartilago | 8 | articular | C | fibrocartílago: tipo «cartilago» (ver decisión 6); 682 vértices en origen |
| `disco_t4_t5` | Disco intervertebral T4-T5 | `Intervertebral disc T4-T5` | cartilago | 8 | articular | C | fibrocartílago: tipo «cartilago» (ver decisión 6); 817 vértices en origen |
| `disco_t5_t6` | Disco intervertebral T5-T6 | `Intervertebral disc T5-T6` | cartilago | 8 | articular | C | fibrocartílago: tipo «cartilago» (ver decisión 6); 871 vértices en origen |
| `disco_t6_t7` | Disco intervertebral T6-T7 | `Intervertebral disc T6-T7` | cartilago | 8 | articular | C | fibrocartílago: tipo «cartilago» (ver decisión 6); 1196 vértices en origen |
| `disco_t7_t8` | Disco intervertebral T7-T8 | `Intervertebral disc T7-T8` | cartilago | 8 | articular | C | fibrocartílago: tipo «cartilago» (ver decisión 6); 1331 vértices en origen |

#### 2.3 Cápsulas, ligamentos, rodete y vaina (capa 8)

| `id` propuesto | Nombre en español | Malla en Z-Anatomy (nombre exacto) | Tipo | Capa | Sistema | Alcance | Notas |
|---|---|---|---|---|---|---|---|
| `capsula_glenohumeral` | Cápsula de la articulación glenohumeral | `Articular capsule of glenohumeral joint.r` | capsula | 8 | articular | N | 219 vértices en origen |
| `glenohumeral_superior` | Ligamento glenohumeral superior | `Superior glenohumeral ligament.r` | ligamento | 8 | articular | N | 17 vértices en origen |
| `glenohumeral_medio` | Ligamento glenohumeral medio | `Middle glenohumeral ligament.r` | ligamento | 8 | articular | N | 24 vértices en origen |
| `glenohumeral_inferior` | Ligamento glenohumeral inferior | `Inferior glenohumeral ligament.r` | ligamento | 8 | articular | N | una sola pieza: no separa banda anterior, posterior ni receso axilar; 25 vértices en origen |
| `coracohumeral` | Ligamento coracohumeral | `Coracohumeral ligament.r` | ligamento | 8 | articular | N | 18 vértices en origen |
| `lig_humeral_transverso` | Ligamento humeral transverso | `Transverse humeral ligament.r` | ligamento | 8 | articular | N | 12 vértices en origen |
| `rodete_glenoideo` | Rodete (labrum) glenoideo | `Glenoid labrum.r` | menisco | 8 | articular | N | fibrocartílago: tipo «menisco» (ver decisión 6); 107 vértices en origen |
| `vaina_intertubercular` | Vaina sinovial intertubercular (porción larga del bíceps) | `Intertubercular tendon sheath.r` | sinovial | 8 | articular | N | 6 vértices en origen |
| `coracoacromial` | Ligamento coracoacromial | `Coraco-acromial ligament.r` | ligamento | 8 | articular | N | 4 vértices en origen |
| `capsula_ac` | Cápsula de la articulación acromioclavicular | `Articular capsule of acromioclavicular joint.r` | capsula | 8 | articular | N | 24 vértices en origen |
| `lig_acromioclavicular` | Ligamento acromioclavicular | `Acromioclavicular ligament.r` | ligamento | 8 | articular | N | 9 vértices en origen |
| `disco_ac` | Disco de la articulación acromioclavicular | `Articular disc of acromioclavicular joint.r` | menisco | 8 | articular | N | 6 vértices en origen |
| `conoide` | Ligamento conoide | `Conoid ligament.r` | ligamento | 8 | articular | N | 6 vértices en origen |
| `trapezoide` | Ligamento trapezoide | `Trapezoid ligament.r` | ligamento | 8 | articular | N | 6 vértices en origen |
| `escapular_transverso_sup` | Ligamento transverso superior de la escápula | `Superior transverse scapular ligament.r` | ligamento | 8 | articular | N | 4 vértices en origen |
| `escapular_transverso_inf` | Ligamento transverso inferior de la escápula | `Inferior transverse scapular ligament.r` | ligamento | 8 | articular | O | 4 vértices en origen |
| `capsula_ec` | Cápsula de la articulación esternoclavicular | `Articular capsule of sternoclavicular joint.r` | capsula | 8 | articular | N | 21 vértices en origen |
| `esternoclavicular_ant` | Ligamento esternoclavicular anterior | `Anterior sternoclavicular ligament.r` | ligamento | 8 | articular | N | 9 vértices en origen |
| `esternoclavicular_post` | Ligamento esternoclavicular posterior | `Posterior sternoclavicular ligament.r` | ligamento | 8 | articular | N | 12 vértices en origen |
| `interclavicular` | Ligamento interclavicular | `Interclavicular ligament.r` | ligamento | 8 | articular | N | 8 vértices en origen |
| `costoclavicular` | Ligamento costoclavicular | `Costoclavicular ligament.r` | ligamento | 8 | articular | N | 4 vértices en origen |
| `disco_ec` | Disco de la articulación esternoclavicular | `Articular disc of sternoclavicular joint.r` | menisco | 8 | articular | N | 6 vértices en origen |

#### 2.4 Bursas (capas 3, 5 y 8)

| `id` propuesto | Nombre en español | Malla en Z-Anatomy (nombre exacto) | Tipo | Capa | Sistema | Alcance | Notas |
|---|---|---|---|---|---|---|---|
| `bursa_acromial_subcutanea` | Bursa subcutánea acromial | `Subcutaneous acromial bursa.r` | bursa | 3 | articular | N | 178 vértices en origen |
| `bursa_subacromial` | Bursa subacromial | `Subacromial bursa.r` | bursa | 5 | articular | N | en Z-Anatomy, subacromial y subdeltoidea son dos piezas (a 16 mm una de otra); 178 vértices en origen |
| `bursa_subdeltoidea` | Bursa subdeltoidea | `Subdeltoid bursa.r` | bursa | 5 | articular | N | 178 vértices en origen |
| `bursa_trapecio` | Bursa subtendinosa del trapecio | `Subtendinous bursa of trapezius muscle.r` | bursa | 5 | articular | O | 178 vértices en origen |
| `bursa_coracobraquial` | Bursa coracobraquial | `Coracobrachial bursa.r` | bursa | 8 | articular | N | 178 vértices en origen |
| `bursa_infraespinoso` | Bursa subtendinosa del infraespinoso | `Subtendinous bursa of infraspinatus muscle.r` | bursa | 8 | articular | O | 178 vértices en origen |
| `bursa_redondo_mayor` | Bursa subtendinosa del redondo mayor | `Subtendinous bursa of teres major muscle.r` | bursa | 8 | articular | O | 178 vértices en origen |

#### 2.5 Fascias (capas 3 y 6)

| `id` propuesto | Nombre en español | Malla en Z-Anatomy (nombre exacto) | Tipo | Capa | Sistema | Alcance | Notas |
|---|---|---|---|---|---|---|---|
| `fascia_deltoidea` | Fascia deltoidea | `Deltoid fascia.r` | fascia | 3 | musculo | N | 1848 vértices en origen |
| `fascia_pectoral` | Fascia pectoral | `Pectoral fascia.r` | fascia | 3 | musculo | N | 1424 vértices en origen |
| `fascia_braquial` | Fascia braquial | `Brachial fascia.r` | fascia | 3 | musculo | N | 1575 vértices en origen |
| `fascia_cervical_superficial` | Fascia cervical superficial (de revestimiento) | `Superficial investing cervical fascia.r` | fascia | 3 | musculo | C | 1770 vértices en origen |
| `fascia_clavipectoral` | Fascia clavipectoral | `Clavipectoral fascia.r` | fascia | 6 | musculo | N | 677 vértices en origen |

#### 2.6 Músculos superficiales (capa 4)

| `id` propuesto | Nombre en español | Malla en Z-Anatomy (nombre exacto) | Tipo | Capa | Sistema | Alcance | Notas |
|---|---|---|---|---|---|---|---|
| `deltoides_clavicular` | Deltoides, parte clavicular | `Clavicular part of deltoid muscle.r` | musculo | 4 | musculo | N | 1453 vértices en origen |
| `deltoides_acromial` | Deltoides, parte acromial | `Acromial part of deltoid muscle.r` | musculo | 4 | musculo | N | 1482 vértices en origen |
| `deltoides_espinal` | Deltoides, parte espinal (escapular) | `Scapular spinal part of deltoid muscle.r` | musculo | 4 | musculo | N | 2189 vértices en origen |
| `trapecio_descendente` | Trapecio, parte descendente | `Descending part of trapezius muscle.r` | musculo | 4 | musculo | N | 3376 vértices en origen. **Nombres cruzados en Z-Anatomy:** lleva la malla `Ascending part…` (Paso 2, hallazgo 1; confirmado por el usuario) |
| `trapecio_transverso` | Trapecio, parte transversa | `Transverse part of trapezius muscle.r` | musculo | 4 | musculo | N | 1494 vértices en origen |
| `trapecio_ascendente` | Trapecio, parte ascendente | `Ascending part of trapezius muscle.r` | musculo | 4 | musculo | N | 2298 vértices en origen. Lleva la malla `Descending part…` (ídem) |
| `pectoral_mayor_clavicular` | Pectoral mayor, cabeza clavicular | `Clavicular head of pectoralis major muscle.r` | musculo | 4 | musculo | N | 425 vértices en origen |
| `pectoral_mayor_esternocostal` | Pectoral mayor, cabeza esternocostal | `Sternocostal head of pectoralis major muscle.r` | musculo | 4 | musculo | N | 1611 vértices en origen |
| `pectoral_mayor_abdominal` | Pectoral mayor, parte abdominal | `(Abdominal part of pectoralis major muscle).r` | musculo | 4 | musculo | N | 756 vértices en origen |
| `dorsal_ancho` | Dorsal ancho | `Latissimus dorsi muscle.r` | musculo | 4 | musculo | C | 10796 vértices en origen |
| `esternocleidomastoideo` | Esternocleidomastoideo | `Sternocleidomastoid muscle.r` | musculo | 4 | musculo | C | 2472 vértices en origen |
| `triceps_largo` | Tríceps braquial, cabeza larga | `Long head of triceps brachii.r` | musculo | 4 | musculo | N | 1977 vértices en origen |
| `triceps_lateral` | Tríceps braquial, cabeza lateral | `Lateral head of triceps brachii.r` | musculo | 4 | musculo | N | 1816 vértices en origen |
| `triceps_medial` | Tríceps braquial, cabeza medial | `Medial head of triceps brachii.r` | musculo | 4 | musculo | N | 1345 vértices en origen |
| `biceps_largo` | Bíceps braquial, cabeza larga (con su tendón) | `Long head of biceps brachii.r` | musculo | 4 | musculo | N | 1611 vértices en origen |
| `biceps_corto` | Bíceps braquial, cabeza corta | `Short head of biceps brachii.r` | musculo | 4 | musculo | N | 1344 vértices en origen |
| `braquial` | Braquial | `Brachialis muscle.r` | musculo | 4 | musculo | N | 1741 vértices en origen |

#### 2.7 Músculos profundos y tendón de la porción larga (capa 6)

| `id` propuesto | Nombre en español | Malla en Z-Anatomy (nombre exacto) | Tipo | Capa | Sistema | Alcance | Notas |
|---|---|---|---|---|---|---|---|
| `supraespinoso` | Supraespinoso | `Supraspinatus muscle.r` | musculo | 6 | musculo | N | 717 vértices en origen |
| `infraespinoso` | Infraespinoso | `Infraspinatus muscle.r` | musculo | 6 | musculo | N | 1585 vértices en origen |
| `redondo_menor` | Redondo menor | `Teres minor muscle.r` | musculo | 6 | musculo | N | 763 vértices en origen |
| `subescapular` | Subescapular | `Subscapularis muscle.r` | musculo | 6 | musculo | N | 1471 vértices en origen |
| `redondo_mayor` | Redondo mayor | `Teres major muscle.r` | musculo | 6 | musculo | N | 577 vértices en origen |
| `coracobraquial` | Coracobraquial | `Coracobrachialis muscle.r` | musculo | 6 | musculo | N | 582 vértices en origen |
| `pectoral_menor` | Pectoral menor | `Pectoralis minor muscle.r` | musculo | 6 | musculo | N | 2067 vértices en origen |
| `subclavio` | Subclavio | `Subclavius muscle.r` | musculo | 6 | musculo | N | 397 vértices en origen |
| `serrato_anterior` | Serrato anterior | `Serratus anterior muscle.r` | musculo | 6 | musculo | N | 12618 vértices en origen |
| `romboides_mayor` | Romboides mayor | `Rhomboid major muscle.r` | musculo | 6 | musculo | N | 2402 vértices en origen |
| `romboides_menor` | Romboides menor | `Rhomboid minor muscle.r` | musculo | 6 | musculo | N | 747 vértices en origen |
| `elevador_escapula` | Elevador de la escápula | `Levator scapulae.r` | musculo | 6 | musculo | N | 1543 vértices en origen |
| `omohioideo` | Omohioideo | `Omohyoid muscle.r` | musculo | 6 | musculo | O | 1355 vértices en origen |
| `escaleno_anterior` | Escaleno anterior | `Scalenus anterior muscle.r` | musculo | 6 | musculo | C | 700 vértices en origen |
| `escaleno_medio` | Escaleno medio | `Scalenus medius muscle.r` | musculo | 6 | musculo | C | 1037 vértices en origen |
| `escaleno_posterior` | Escaleno posterior | `Scalenus posterior muscle.r` | musculo | 6 | musculo | C | 665 vértices en origen |
| `tendon_biceps_largo` | Tendón de la porción larga del bíceps (separado del vientre) | `Long head of biceps brachii.r` | tendon | 6 | musculo | N | DERIVADA: se corta de la malla del bíceps por un plano (el vientre acaba hacia z 1,32 m; ver §3); 1611 vértices en origen |

#### 2.8 Nervios (capa 7)

| `id` propuesto | Nombre en español | Malla en Z-Anatomy (nombre exacto) | Tipo | Capa | Sistema | Alcance | Notas |
|---|---|---|---|---|---|---|---|
| `plexo_raices` | Raíces del plexo braquial (C5–T1) | `Roots of brachial plexus.r` | nervio | 7 | neurovascular | N | 26 vértices en origen |
| `plexo_tronco_sup` | Plexo braquial, tronco superior | `Superior trunk of brachial plexus.r` | nervio | 7 | neurovascular | N | 2 vértices en origen |
| `plexo_tronco_medio` | Plexo braquial, tronco medio | `Middle trunk of brachial plexus.r` | nervio | 7 | neurovascular | N | 2 vértices en origen |
| `plexo_tronco_inf` | Plexo braquial, tronco inferior | `Inferior trunk of brachial plexus.r` | nervio | 7 | neurovascular | N | 3 vértices en origen |
| `plexo_cordon_post` | Plexo braquial, cordón posterior | `Posterior cord of brachial plexus.r` | nervio | 7 | neurovascular | N | 3 vértices en origen |
| `divis_ant_sup` | Plexo braquial, división anterior del tronco superior | `Anterior division of superior trunk of brachial plexus.r` | nervio | 7 | neurovascular | O | 2 vértices en origen |
| `divis_ant_medio` | Plexo braquial, división anterior del tronco medio | `Anterior division of middle trunk of brachial plexus.r` | nervio | 7 | neurovascular | O | 2 vértices en origen |
| `divis_ant_inf` | Plexo braquial, división anterior del tronco inferior | `Anterior division of inferior trunk of brachial plexus.r` | nervio | 7 | neurovascular | O | 3 vértices en origen |
| `divis_post_sup` | Plexo braquial, división posterior del tronco superior | `Posterior division of superior trunk of brachial plexus.r` | nervio | 7 | neurovascular | O | 2 vértices en origen |
| `divis_post_medio` | Plexo braquial, división posterior del tronco medio | `Posterior division of middle trunk of brachial plexus.r` | nervio | 7 | neurovascular | O | 2 vértices en origen |
| `divis_post_inf` | Plexo braquial, división posterior del tronco inferior | `Posterior division of inferior trunk of brachial plexus.r` | nervio | 7 | neurovascular | O | 2 vértices en origen |
| `nervio_axilar` | Nervio axilar | `Axillary nerve.r` | nervio | 7 | neurovascular | N | 5 vértices en origen |
| `nervio_radial` | Nervio radial | `Radial nerve.r` | nervio | 7 | neurovascular | N | 9 vértices en origen |
| `nervio_musculocutaneo` | Nervio musculocutáneo | `Musculocutaneous nerve.r` | nervio | 7 | neurovascular | N | 6 vértices en origen |
| `nervio_mediano` | Nervio mediano | `Median nerve.r` | nervio | 7 | neurovascular | N | 20 vértices en origen |
| `nervio_cubital` | Nervio cubital | `Ulnar nerve.r` | nervio | 7 | neurovascular | N | 13 vértices en origen |
| `nervio_supraescapular` | Nervio supraescapular | `Suprascapular nerve.r` | nervio | 7 | neurovascular | N | 22 vértices en origen |
| `nervio_toracico_largo` | Nervio torácico largo | `Long thoracic nerve.r` | nervio | 7 | neurovascular | N | 16 vértices en origen |
| `nervio_escapular_dorsal` | Nervio escapular dorsal | `Dorsal scapular nerve.r` | nervio | 7 | neurovascular | N | 10 vértices en origen |
| `nervio_accesorio` | Nervio accesorio (XI) | `Accessory nerve (XI).r` | nervio | 7 | neurovascular | N | 59 vértices en origen |
| `nervio_toracodorsal` | Nervio toracodorsal | `Thoracodorsal nerve.r` | nervio | 7 | neurovascular | N | 19 vértices en origen |
| `nervio_subescapular_sup` | Nervio subescapular superior | `Superior subscapular nerve.r` | nervio | 7 | neurovascular | N | 5 vértices en origen |
| `nervio_subescapular_inf` | Nervio subescapular inferior | `Inferior subscapular nerve.r` | nervio | 7 | neurovascular | N | 9 vértices en origen |
| `nervio_pectoral_lateral` | Nervio pectoral lateral | `Lateral pectoral nerve.r` | nervio | 7 | neurovascular | N | 30 vértices en origen |
| `nervio_pectoral_medial` | Nervio pectoral medial | `Medial pectoral nerve.r` | nervio | 7 | neurovascular | N | 9 vértices en origen |

#### 2.9 Arterias y venas (capas 7 y 3)

| `id` propuesto | Nombre en español | Malla en Z-Anatomy (nombre exacto) | Tipo | Capa | Sistema | Alcance | Notas |
|---|---|---|---|---|---|---|---|
| `arteria_subclavia` | Arteria subclavia | `Right subclavian artery` | arteria | 7 | neurovascular | N | 4 vértices en origen |
| `arteria_axilar` | Arteria axilar | `Axillary artery.r` | arteria | 7 | neurovascular | N | 5 vértices en origen |
| `arteria_braquial` | Arteria braquial | `Brachial artery.r` | arteria | 7 | neurovascular | N | 11 vértices en origen |
| `arteria_supraescapular` | Arteria supraescapular | `Suprascapular artery.r` | arteria | 7 | neurovascular | N | 13 vértices en origen |
| `arteria_subescapular` | Arteria subescapular | `Subscapular artery.r` | arteria | 7 | neurovascular | N | 2 vértices en origen |
| `arteria_circunfleja_escapular` | Arteria circunfleja escapular | `Circumflex scapular artery.r` | arteria | 7 | neurovascular | N | 5 vértices en origen |
| `arteria_circunfleja_humeral_ant` | Arteria circunfleja humeral anterior | `Anterior circumflex humeral artery.r` | arteria | 7 | neurovascular | N | 11 vértices en origen |
| `arteria_circunfleja_humeral_post` | Arteria circunfleja humeral posterior | `Posterior circumflex humeral artery.r` | arteria | 7 | neurovascular | N | 5 vértices en origen |
| `arteria_toracica_lateral` | Arteria torácica lateral | `Lateral thoracic artery.r` | arteria | 7 | neurovascular | N | 13 vértices en origen |
| `arteria_cervical_transversa` | Arteria cervical transversa | `Transverse cervical artery.r` | arteria | 7 | neurovascular | C | 14 vértices en origen |
| `arteria_vertebral` | Arteria vertebral | `Vertebral artery.r` | arteria | 7 | neurovascular | O | 18 vértices en origen |
| `arteria_toracica_interna` | Arteria torácica interna | `Internal thoracic artery.r` | arteria | 7 | neurovascular | O | 10 vértices en origen |
| `vena_subclavia` | Vena subclavia | `Right subclavian vein` | vena | 7 | neurovascular | N | 4 vértices en origen |
| `vena_axilar` | Vena axilar | `Axillary vein.r` | vena | 7 | neurovascular | N | 7 vértices en origen |
| `venas_braquiales` | Venas braquiales | `Brachial veins.r` | vena | 7 | neurovascular | N | 9 vértices en origen |
| `vena_subescapular` | Vena subescapular | `Subscapular vein.r` | vena | 7 | neurovascular | N | 8 vértices en origen |
| `vena_circunfleja_escapular` | Vena circunfleja escapular | `Circumflex scapular vein.r` | vena | 7 | neurovascular | O | 6 vértices en origen |
| `vena_circunfleja_humeral_ant` | Vena circunfleja humeral anterior | `Anterior circumflex humeral vein.r` | vena | 7 | neurovascular | O | 15 vértices en origen |
| `vena_circunfleja_humeral_post` | Vena circunfleja humeral posterior | `Posterior circumflex humeral vein.r` | vena | 7 | neurovascular | O | 8 vértices en origen |
| `vena_supraescapular` | Vena supraescapular | `Suprascapular vein.r` | vena | 7 | neurovascular | O | 10 vértices en origen |
| `vena_toracica_lateral` | Vena torácica lateral | `Lateral thoracic vein.r` | vena | 7 | neurovascular | O | 40 vértices en origen |
| `vena_braquiocefalica` | Vena braquiocefálica derecha | `Right brachiocephalic vein` | vena | 7 | neurovascular | C | 3 vértices en origen |
| `vena_yugular_interna` | Vena yugular interna | `Internal jugular vein.r` | vena | 7 | neurovascular | O | 13 vértices en origen |
| `vena_cefalica` | Vena cefálica | `Cephalic vein.r` | vena | 3 | neurovascular | N | 25 vértices en origen |
| `vena_basilica` | Vena basílica | `Basilic vein.r` | vena | 3 | neurovascular | N | 16 vértices en origen |
| `vena_yugular_externa` | Vena yugular externa | `External jugular vein.r` | vena | 3 | neurovascular | C | 8 vértices en origen |

#### 2.10 Vísceras torácicas (opcional, decisión 4; capa 8, sistema «visceral» nuevo)

| `id` propuesto | Nombre en español | Malla en Z-Anatomy (nombre exacto) | Tipo | Capa | Sistema | Alcance | Notas |
|---|---|---|---|---|---|---|---|
| `pleura` | Pleura | `Pleura` | visceral | 8 | visceral | V | sistema «visceral» nuevo (decisión 4); 3442 vértices en origen |
| `pulmon_lobulo_sup` | Pulmón derecho, lóbulo superior | `Superior lobe of right lung` | visceral | 8 | visceral | V | tipo/sistema «visceral» nuevos si se aceptan (decisión 4); 968 vértices en origen |
| `pulmon_lobulo_medio` | Pulmón derecho, lóbulo medio | `Middle lobe of right lung` | visceral | 8 | visceral | V | tipo/sistema «visceral» nuevos si se aceptan (decisión 4); 914 vértices en origen |
| `pulmon_lobulo_inf` | Pulmón derecho, lóbulo inferior | `Inferior lobe of right lung` | visceral | 8 | visceral | V | tipo/sistema «visceral» nuevos si se aceptan (decisión 4); 1040 vértices en origen |
| `diafragma` | Diafragma | `Diaphragm` | musculo | 8 | visceral | V | sistema «visceral» nuevo (decisión 4); 4796 vértices en origen |
| `corazon_auricula_dcha` | Corazón, aurícula derecha | `Right atrium` | visceral | 8 | visceral | V | tipo/sistema «visceral» nuevos si se aceptan (decisión 4); 2878 vértices en origen |
| `corazon_ventriculo_dcho` | Corazón, ventrículo derecho | `Right ventricle` | visceral | 8 | visceral | V | tipo/sistema «visceral» nuevos si se aceptan (decisión 4); 2850 vértices en origen |
| `corazon_auricula_izda` | Corazón, aurícula izquierda | `Left atrium` | visceral | 8 | visceral | V | tipo/sistema «visceral» nuevos si se aceptan (decisión 4); 2609 vértices en origen |
| `corazon_ventriculo_izdo` | Corazón, ventrículo izquierdo | `Left ventricle` | visceral | 8 | visceral | V | tipo/sistema «visceral» nuevos si se aceptan (decisión 4); 2856 vértices en origen |

#### 2.11 Zonas (rótulos `.j` de Z-Anatomy)

Como en la rodilla, **las zonas salen del modelo** (la posición de cada rótulo `.j`, que el exportador guarda en
`modelos/hombro-puntos.json`), no se marcan a mano. Los 29 rótulos de la zona del hombro existen; se proponen 21 con
uso clínico en `hombro.js` (los demás, como la cresta del tubérculo mayor o el cuello de la escápula, no se usan):

| `id` propuesto | Rótulo en Z-Anatomy (nombre exacto) | Para qué (hipótesis o test de `hombro.js`) |
|---|---|---|
| `acromion` | `Acromion.j` | h2 (arco subacromial), h7 |
| `apofisis_coracoides` | `Coracoid process.j` | h1 (test del dolor en la coracoides), h2 |
| `fosa_glenoidea` | `Glenoid fossa.j` | h4, h5, h10 |
| `tuberculo_mayor` | `Greater tubercle.j` | h3 (inserción del manguito), h11 (fractura del troquíter) |
| `tuberculo_menor` | `Lesser tubercle.j` | h3 (subescapular) |
| `surco_intertubercular` | `Intertubercular sulcus.j` | h5 (porción larga del bíceps) |
| `cuello_anatomico` | `Anatomical neck of humerus.j` | h11 |
| `cuello_quirurgico` | `Surgical neck of humerus.j` | h11 |
| `cabeza_humeral` | `Head of humerus.j` | h4, h10 |
| `tuberosidad_deltoidea` | `Deltoid tuberosity.j` | zona `hombro_lat` (deltoides) |
| `espina_escapular` | `Spine of scapula.j` | h8 |
| `angulo_superior_escapula` | `Superior angle of scapula.j` | h8 |
| `angulo_inferior_escapula` | `Inferior angle of scapula.j` | h8 (winging, test de asistencia) |
| `borde_medial_escapula` | `Medial border of scapula.j` | h8 (winging) |
| `tuberculo_supraglenoideo` | `Supraglenoid tubercle.j` | h5 (SLAP: origen del tendón del bíceps y del rodete superior) |
| `tuberculo_infraglenoideo` | `Infraglenoid tubercle.j` | origen de la cabeza larga del tríceps |
| `escotadura_espinoglenoidea` | `Spinoglenoid notch.j` | nervio supraescapular y su paso al infraespinoso |
| `extremo_acromial_clavicula` | `Acromial end.j` | h7 |
| `faceta_clavicular_acromion` | `Clavicular facet.j` | h7 (cara articular acromioclavicular) |
| `faceta_acromial_clavicula` | `Acromial facet.j` | h7 |
| `abertura_toracica_superior` | `Superior thoracic aperture.j` | h9 (1.ª costilla, escalenos) |

**Zonas sin rótulo en Z-Anatomy**, que haría falta marcar con la herramienta de marcar puntos de Blender (como la
plica de la rodilla): `espacio_subacromial` (entre acromion y cabeza humeral; h2), `intervalo_de_los_rotadores`
(entre supraespinoso y subescapular, donde van el ligamento coracohumeral y el glenohumeral superior; h1),
`receso_axilar` (el pliegue inferior de la cápsula; h1, h4), `espacio_escapulotoracico` (el hueco entre escápula y
costillas; h8). Z-Anatomy trae además regiones de superficie (`Deltoid region.r`, `Scapular region.r`,
`Deltopectoral triangle.r`, `Greater supraclavicular fossa.r`) que podrían servir para unir las seis zonas del mapa
corporal de PhysiQ (`hombro_ant`, `hombro_lat`, `hombro_post`, `brazo`, `bajo_codo`, `cuello`) con el modelo, pero no
hay nada que lo pida hoy.

#### 2.12 Mallas de origen e inserción (para el paso 7)

Z-Anatomy trae, para los músculos del hombro, mallas de la **huella** de cada origen (`.or`) e inserción (`.er`; en la
rodilla, `Patellar ligament.or` y `.er` dieron las inserciones del ligamento rotuliano). Para el manguito: 
`Supraspinatus muscle.or` (351 vértices) y `.er` (63), `Infraspinatus muscle.or` (585) y `.er` (59),
`Teres minor muscle.or` (252) y `.er` (83), `Subscapularis muscle.or` (735) y `.er` (25), además de
`Long head of biceps brachii.or` (57), `Long head of triceps brachii.or`, `Pectoralis minor muscle.e1r/.e2r/.er` y
`.or`, `Serratus anterior muscle.or/.er/.e2r`, `Rhomboid major muscle.er`, `Rhomboid minor muscle.er` y
`Levator scapulae.er`, entre otras. Son la base natural de los puntos de inserción del paso 7, y del dibujo de la
huella del manguito en el húmero (el «footprint») sin inventar su forma. Solo son geometría de Z-Anatomy: ninguna lleva
cifra de fuente.

### 2.13 Cuentas

| | Piezas |
|---|---|
| Núcleo del hombro (N) | 96 |
| Contexto cervicotorácico (C) | 49 |
| **Recomendada (N + C)** | **145** (144 mallas de Z-Anatomy y el tendón del bíceps derivado) |
| Opcionales (O): omohioideo, ligamento transverso inferior de la escápula, tres bursas (trapecio, infraespinoso, redondo mayor), seis divisiones del plexo, arterias vertebral y torácica interna y seis venas pequeñas | 19 |
| Vísceras (V) | 9 |
| Todas | 173 |
| Dibujadas (sección 3), recomendadas | 6 (piel, subcutáneo, 2 cartílagos articulares, 2 cordones) → **151 en total** |


## 3. Lo que falta en Z-Anatomy y habría que dibujar, derivar o marcar

Medido en el `.blend`: no existe ninguna malla con estos nombres (se buscó por nombre y por palabras clave).

| Pieza | Para qué hace falta | Cómo | Fuente propuesta |
|---|---|---|---|
| `piel` (esquemática) | Capa 1, como en la rodilla | Tubo que envuelve todo lo exportado (exportador, paso 5e) | **Sin fuente** de forma: se rotula «esquemática, dibujada por PhysiQ» |
| `grasa_subcutanea` (esquemática) | Capa 2 | Como la rodilla | **Sin fuente leída para el hombro.** Las de la rodilla (Kızılgöz 2023, Rust 2026) no valen para esta región. Se busca y se lee; si no hay, «sin cifra propia», como la grasa poplítea |
| `cartilago_humero`, `cartilago_glenoides` | h10 (artrosis), h4 y h1 (la cápsula se inserta en el borde), y el contacto cartílago con cartílago como primera prueba (lección 5). Z-Anatomy solo trae rótulos de las superficies | Hacia dentro del hueso, rígido con él (`cartilago.mjs`, como en la rodilla; los huesos ya se tocan a 0,8 mm, sección 1.2) | **Por buscar y leer** (grosor por RM en hombros sanos). Hasta leerla, sin cifra: la pieza no se publica sin su fuente |
| Cartílago de la acromioclavicular y la esternoclavicular | Cierra las dos articulaciones | Z-Anatomy trae sus discos; el cartílago de las caras, no | **Sin fuente.** No se propone para v1 (decisión 3) |
| `plexo_cordon_lateral`, `plexo_cordon_medial` | Z-Anatomy trae el tronco, las seis divisiones y el cordón posterior, pero no los otros dos cordones: las divisiones anteriores no llevan a ningún sitio, y el musculocutáneo, el mediano, el cubital y los pectorales nacen de la nada | Dibujados por su recorrido (de las divisiones anteriores al origen de esos nervios), esquemáticos | **Sin fuente** (anatomía de atlas). Rotulados «esquemáticos» |
| `nervio_frenico` | `nervio_frenico` es una clave de 3 preguntas de cribado (h5, h_g1, h_gi1) | Solo con las vísceras: C3–C5, por delante del escaleno anterior, hacia el diafragma | **Sin fuente.** Z-Anatomy no lo trae (ni malla ni curva) |
| Pericardio | Contexto del corazón (h1, h2, h_c3, h_c4, h_p2) | Solo con las vísceras; dibujado | Sin fuente. No es una clave de PhysiQ: no es imprescindible |
| `tendon_biceps_largo` | h5, test de O'Brien, `biceps_braquial` | **Derivada**: corte plano de la malla de la cabeza larga hacia z = 1,32 m (sección 1.2). No se dibuja nada | No necesita fuente: es geometría de Z-Anatomy. Hay que comprobar el corte con la herramienta de medir |
| Tendones del manguito como piezas aparte | `supraespinoso` etc. son músculos en `hombro.js` | **No se propone.** Z-Anatomy los trae dentro de cada vientre, sin límite. Las huellas `.er` (sección 2.12) sirven para marcar la inserción | — |
| Bandas del ligamento glenohumeral inferior, receso axilar | h1 (el receso axilar es el pliegue que se retrae en la capsulitis), h4 | Z-Anatomy tiene una cápsula y un ligamento sin bandas. Se marca como zona (`receso_axilar`) | Sin fuente |
| Bursa subescapular | Cierra el espacio bajo el tendón del subescapular | **No se propone** (ninguna hipótesis la nombra) | — |
| Arteria toracoacromial | Rama de la axilar | **No se propone** (ninguna clave la nombra) | — |
| Zonas sin rótulo | `espacio_subacromial`, `intervalo_de_los_rotadores`, `receso_axilar`, `espacio_escapulotoracico` (sección 2.11) | Marcar con la herramienta de Blender (como la plica) | Sin fuente de posición |
| Olécranon y antebrazo | h11: «signo de percusión olécranon–manubrio» | Fuera del recorte (el cúbito va de z 0,86 a 1,11) | Se queda sin pieza (decisión 2) |
| Ganglios axilares | La bandera roja de `h_cancer` dice «ganglios linfáticos duros, fijos e indoloros en axila o cuello»; no tiene clave `anatomia` | Z-Anatomy trae `Anterior axillary nodes.r`, `Apical axillary nodes.r`, `Central axillary nodes.r`, `Lateral axillary nodes.r`, `Interpectoral nodes.r`, `Brachial nodes.r` e `Infraclavicular nodes.r`, que no están en la lista (sistema nuevo) | Decisión 4 |

## 4. Cruce con PhysiQ

Todo sale de `data/hombro.js` (physiq-assessment@4209bcc), importado como módulo. El hombro **no tiene `lugar`
todavía** (el paso 4 es posterior), así que la sección 4.2 es la propuesta de ese `lugar`, con `piezas` y `zonas` como
en `data/rodilla.js` (`lugar: { piezas: [...], zonas: [...] }`). En `data/anatomia3d.js` (lado Entrena) cada clave de
`anatomia` tendría o una pieza (`piezas`) o un motivo (`claves`), y un test unitario lo exige: la sección 4.1 es ese
mapa propuesto.

### 4.1 Claves `anatomia` → piezas

Las 30 claves distintas que usan los tests de la 4b y las preguntas de cribado propias del hombro. Con el recorte
recomendado, **21 tienen pieza**, **4 la tienen solo si se aceptan las vísceras** (`corazon`, `diafragma`, `pleura`,
`pulmones`; decisión 4) y **5 se quedan sin ella**: `higado`, `vesicula_biliar`, `estomago` y `rinon` (fuera del recorte;
Z-Anatomy los trae) y `nervio_frenico` (Z-Anatomy no lo trae).

| Clave `anatomia` (PhysiQ) | Piezas del modelo (`id` propuesto) | Qué falta |
|---|---|---|
| `art_acromioclavicular` | `capsula_ac`, `lig_acromioclavicular`, `disco_ac`, `conoide`, `trapezoide` | — |
| `art_glenohumeral` | `capsula_glenohumeral`, `glenohumeral_superior`, `glenohumeral_medio`, `glenohumeral_inferior`, `rodete_glenoideo` | cartílago glenoideo y de la cabeza humeral (dibujar) |
| `biceps_braquial` | `biceps_largo`, `biceps_corto`, `tendon_biceps_largo` | — |
| `bursa_subacromial` | `bursa_subacromial`, `bursa_subdeltoidea` | — |
| `clavicula` | `clavicula` | — |
| `columna_cervical` | `vertebra_c3`, `vertebra_c4`, `vertebra_c5`, `vertebra_c6`, `vertebra_c7`, `disco_c3_c4`, `disco_c4_c5`, `disco_c5_c6`, `disco_c6_c7`, `disco_c7_t1` | Contexto cervicotorácico |
| `corazon` | `corazon_auricula_dcha`, `corazon_ventriculo_dcho`, `corazon_auricula_izda`, `corazon_ventriculo_izdo` | Solo con las vísceras (decisión 4) |
| `costillas` | `costilla_1`, `cartilago_costal_1` | — |
| `diafragma` | `diafragma` | Solo con las vísceras (decisión 4) |
| `escalenos` | `escaleno_anterior`, `escaleno_medio`, `escaleno_posterior` | — |
| `escapula` | `escapula` | — |
| `estomago` | — | **Sin pieza.** Fuera del recorte. Z-Anatomy trae `Stomach`. |
| `higado` | — | **Sin pieza.** Fuera del recorte. Z-Anatomy trae `Liver` y sus segmentos. |
| `humero` | `humero` | — |
| `infraespinoso` | `infraespinoso` | — |
| `labrum_glenoideo` | `rodete_glenoideo` | — |
| `ligamento_coracoacromial` | `coracoacromial` | — |
| `ligamento_coracohumeral` | `coracohumeral` | — |
| `manguito_rotador` | `supraespinoso`, `infraespinoso`, `redondo_menor`, `subescapular` | — |
| `nervio_frenico` | — | **Sin pieza.** No está en Z-Anatomy (ni como malla ni como curva): habría que dibujarlo, sin fuente. |
| `pleura` | `pleura` | Solo con las vísceras (decisión 4) |
| `plexo_braquial` | `plexo_raices`, `plexo_tronco_sup`, `plexo_tronco_medio`, `plexo_tronco_inf`, `plexo_cordon_post` | cordones lateral y medial (no están en Z-Anatomy; dibujar) |
| `pulmones` | `pulmon_lobulo_sup`, `pulmon_lobulo_medio`, `pulmon_lobulo_inf` | Solo con las vísceras (decisión 4) |
| `redondo_menor` | `redondo_menor` | — |
| `rinon` | — | **Sin pieza.** Fuera del recorte. Z-Anatomy trae `Kidney.r`. |
| `serrato_anterior` | `serrato_anterior` | — |
| `subescapular` | `subescapular` | — |
| `supraespinoso` | `supraespinoso` | — |
| `trapecio` | `trapecio_descendente`, `trapecio_transverso`, `trapecio_ascendente` | — |
| `vesicula_biliar` | — | **Sin pieza.** Fuera del recorte. Z-Anatomy trae `Gallbladder`. |

Sin las vísceras, esas cuatro claves se quedan con un motivo («fuera del recorte») en `claves`, como `art_cadera` o
`nervio_obturador` en la rodilla.

### 4.2 Hipótesis → `lugar` propuesto

`*` = zona sin rótulo en Z-Anatomy (sección 2.11), hay que marcarla. «Falta» = lo que el `lugar` necesitaría y no existe.

| Hip. | Nombre | `piezas` | `zonas` | Falta |
|---|---|---|---|---|
| h1 | Capsulitis adhesiva | `capsula_glenohumeral`, `coracohumeral`, `glenohumeral_superior`, `glenohumeral_inferior` | `apofisis_coracoides`, `intervalo_de_los_rotadores`*, `receso_axilar`* | Dos zonas por marcar |
| h2 | Síndrome de pinzamiento subacromial | `bursa_subacromial`, `bursa_subdeltoidea`, `coracoacromial`, `supraespinoso`, `escapula` | `acromion`, `espacio_subacromial`* | Una zona por marcar |
| h3 | Rotura del manguito rotador | `supraespinoso`, `infraespinoso`, `redondo_menor`, `subescapular` | `tuberculo_mayor`, `tuberculo_menor` | — |
| h4 | Inestabilidad glenohumeral | `capsula_glenohumeral`, `glenohumeral_superior`, `glenohumeral_medio`, `glenohumeral_inferior`, `rodete_glenoideo` | `fosa_glenoidea`, `cabeza_humeral`, `receso_axilar`* | Una zona por marcar |
| h5 | Lesión labral superior (SLAP) | `rodete_glenoideo`, `tendon_biceps_largo`, `biceps_largo` | `tuberculo_supraglenoideo`, `surco_intertubercular` | El tendón es una pieza derivada (sección 3) |
| h6 | Disfunción cervical con dolor referido | `vertebra_c3`…`vertebra_c7`, `disco_c3_c4`…`disco_c7_t1`, `plexo_raices` | — | Sin zona; la columna es rígida (5.2) |
| h7 | Artropatía acromioclavicular | `capsula_ac`, `lig_acromioclavicular`, `disco_ac`, `conoide`, `trapezoide`, `clavicula` | `extremo_acromial_clavicula`, `faceta_clavicular_acromion`, `faceta_acromial_clavicula`, `acromion` | — |
| h8 | Discinesia escapular | `escapula`, `serrato_anterior`, `trapecio_descendente`, `trapecio_transverso`, `trapecio_ascendente`, `romboides_mayor`, `romboides_menor`, `elevador_escapula`, `pectoral_menor`, `nervio_toracico_largo`, `nervio_accesorio`, `nervio_escapular_dorsal` | `angulo_inferior_escapula`, `borde_medial_escapula`, `espina_escapular`, `espacio_escapulotoracico`* | Una zona por marcar |
| h9 | Disfunción de la primera costilla | `costilla_1`, `cartilago_costal_1`, `escaleno_anterior`, `escaleno_medio`, `escaleno_posterior`, `vertebra_t1`, `vertebra_c7` | `abertura_toracica_superior` | — |
| h10 | Artrosis glenohumeral | `humero`, `escapula`, `capsula_glenohumeral`, `rodete_glenoideo`, `cartilago_humero`, `cartilago_glenoides` | `cabeza_humeral`, `fosa_glenoidea` | **Sin los dos cartílagos (dibujados) no tiene su lugar principal** (sección 3) |
| h11 | Luxación bloqueada o fractura (→ Rx) | `humero`, `clavicula`, `escapula`, `capsula_glenohumeral`, `manubrio` | `cuello_anatomico`, `cuello_quirurgico`, `tuberculo_mayor` | El olécranon del signo de percusión no está (fuera del recorte) |

Resumen de las 11 hipótesis: **5 quedan completas** con piezas y rótulos de Z-Anatomy (h3, h5, h6, h7, h9); **4 quedan
completas salvo por zonas sin rótulo** que se marcan a mano (h1, h2, h4, h8; son 4 zonas distintas: `espacio_subacromial`,
`intervalo_de_los_rotadores`, `receso_axilar` y `espacio_escapulotoracico`); y **2 quedan incompletas**: h10 (faltan los
cartílagos, que se dibujan) y h11 (falta el olécranon, que está fuera del recorte).

### 4.3 Tests de la 4b con `anatomia` → piezas

49 tests en total: **42 llevan `anatomia` y todos tienen pieza con el recorte recomendado**; 7 no llevan (los «Gesto
testigo y medida objetiva» de h1, h2, h3, h4, h5 y h7, y «Identificadores clínicos de fase precoz» de h1), que son
medidas clínicas sin estructura.

| Hip. | Test (4b) | Claves `anatomia` | Piezas | Sin pieza / falta |
|---|---|---|---|---|
| h1 | Abducción pasiva glenohumeral <80° | `art_glenohumeral` | `capsula_glenohumeral`, `glenohumeral_superior`, `glenohumeral_medio`, `glenohumeral_inferior`, `rodete_glenoideo` | cartílago glenoideo y de la cabeza humeral (dibujar) |
| h1 | Test de Rotación Externa (brazo neutro al lado, codo 90°) | `art_glenohumeral`, `ligamento_coracohumeral` | `capsula_glenohumeral`, `glenohumeral_superior`, `glenohumeral_medio`, `glenohumeral_inferior`, `rodete_glenoideo`, `coracohumeral` | cartílago glenoideo y de la cabeza humeral (dibujar) |
| h1 | Restricción equivalente activa y pasiva (criterio de Bunker) | `art_glenohumeral` | `capsula_glenohumeral`, `glenohumeral_superior`, `glenohumeral_medio`, `glenohumeral_inferior`, `rodete_glenoideo` | cartílago glenoideo y de la cabeza humeral (dibujar) |
| h1 | Test del dolor en la coracoides | `escapula`, `ligamento_coracohumeral` | `escapula`, `coracohumeral` | — |
| h2 | Arco doloroso | `manguito_rotador`, `bursa_subacromial` | `supraespinoso`, `infraespinoso`, `redondo_menor`, `subescapular`, `bursa_subacromial`, `bursa_subdeltoidea` | — |
| h2 | Test de Hawkins-Kennedy | `supraespinoso`, `bursa_subacromial`, `ligamento_coracoacromial` | `supraespinoso`, `bursa_subacromial`, `bursa_subdeltoidea`, `coracoacromial` | — |
| h2 | Test de Neer | `supraespinoso`, `bursa_subacromial`, `escapula` | `supraespinoso`, `bursa_subacromial`, `bursa_subdeltoidea`, `escapula` | — |
| h2 | Test de Resistencia a Rotación Externa | `infraespinoso`, `redondo_menor` | `infraespinoso`, `redondo_menor` | — |
| h2 | Regla clínica de SAPS | `manguito_rotador`, `bursa_subacromial` | `supraespinoso`, `infraespinoso`, `redondo_menor`, `subescapular`, `bursa_subacromial`, `bursa_subdeltoidea` | — |
| h3 | Test de Lata Vacía (Empty Can) | `supraespinoso` | `supraespinoso` | — |
| h3 | Test de Lata Llena (Full Can) | `supraespinoso` | `supraespinoso` | — |
| h3 | External Rotation Lag Sign | `infraespinoso`, `redondo_menor` | `infraespinoso`, `redondo_menor` | — |
| h3 | Internal Rotation Lag Sign | `subescapular` | `subescapular` | — |
| h3 | Drop Arm Test | `supraespinoso` | `supraespinoso` | — |
| h3 | Inspección | `manguito_rotador` | `supraespinoso`, `infraespinoso`, `redondo_menor`, `subescapular` | — |
| h3 | Cluster A, confirmar: arco doloroso + drop arm + debilidad en RE,  | `manguito_rotador` | `supraespinoso`, `infraespinoso`, `redondo_menor`, `subescapular` | — |
| h3 | Cluster A, descartar: arco doloroso, drop arm y debilidad en RE, l | `manguito_rotador` | `supraespinoso`, `infraespinoso`, `redondo_menor`, `subescapular` | — |
| h3 | Cluster B: debilidad en RE + edad ≥65 (puntuación de Litaker ≥4) | `infraespinoso` | `infraespinoso` | — |
| h3 | Signo de Hornblower | `redondo_menor` | `redondo_menor` | — |
| h4 | Test de Aprehensión | `art_glenohumeral` | `capsula_glenohumeral`, `glenohumeral_superior`, `glenohumeral_medio`, `glenohumeral_inferior`, `rodete_glenoideo` | cartílago glenoideo y de la cabeza humeral (dibujar) |
| h4 | Test de Recolocación (Jobe) | `art_glenohumeral` | `capsula_glenohumeral`, `glenohumeral_superior`, `glenohumeral_medio`, `glenohumeral_inferior`, `rodete_glenoideo` | cartílago glenoideo y de la cabeza humeral (dibujar) |
| h4 | Test de Liberación/Release/Surprise | `art_glenohumeral` | `capsula_glenohumeral`, `glenohumeral_superior`, `glenohumeral_medio`, `glenohumeral_inferior`, `rodete_glenoideo` | cartílago glenoideo y de la cabeza humeral (dibujar) |
| h4 | Anterior: aprensión, recolocación y sorpresa en conjunto | `art_glenohumeral` | `capsula_glenohumeral`, `glenohumeral_superior`, `glenohumeral_medio`, `glenohumeral_inferior`, `rodete_glenoideo` | cartílago glenoideo y de la cabeza humeral (dibujar) |
| h4 | Posterior: Jerk, Kim y signo de pinzamiento posterior agrupados | `art_glenohumeral` | `capsula_glenohumeral`, `glenohumeral_superior`, `glenohumeral_medio`, `glenohumeral_inferior`, `rodete_glenoideo` | cartílago glenoideo y de la cabeza humeral (dibujar) |
| h4 | Inestabilidad multidireccional: surco + tests en una dirección | `art_glenohumeral` | `capsula_glenohumeral`, `glenohumeral_superior`, `glenohumeral_medio`, `glenohumeral_inferior`, `rodete_glenoideo` | cartílago glenoideo y de la cabeza humeral (dibujar) |
| h5 | Test de O'Brien (Active Compression) | `labrum_glenoideo`, `biceps_braquial` | `rodete_glenoideo`, `biceps_largo`, `biceps_corto`, `tendon_biceps_largo` | — |
| h5 | Biceps Load Test II | `labrum_glenoideo`, `biceps_braquial` | `rodete_glenoideo`, `biceps_largo`, `biceps_corto`, `tendon_biceps_largo` | — |
| h5 | Test de Resistencia a Rotación Interna | `labrum_glenoideo` | `rodete_glenoideo` | — |
| h6 | Test de Spurling (Compresión Foraminal) | `columna_cervical` | `vertebra_c3`, `vertebra_c4`, `vertebra_c5`, `vertebra_c6`, `vertebra_c7`, `disco_c3_c4`, `disco_c4_c5`, `disco_c5_c6`, `disco_c6_c7`, `disco_c7_t1` | — |
| h6 | Movilidad Glenohumeral Pasiva (PROM) | `art_glenohumeral` | `capsula_glenohumeral`, `glenohumeral_superior`, `glenohumeral_medio`, `glenohumeral_inferior`, `rodete_glenoideo` | cartílago glenoideo y de la cabeza humeral (dibujar) |
| h7 | Test de Aducción Cruzada (Cross-body Adduction) | `art_acromioclavicular` | `capsula_ac`, `lig_acromioclavicular`, `disco_ac`, `conoide`, `trapezoide` | — |
| h7 | Palpación directa de la articulación AC | `art_acromioclavicular` | `capsula_ac`, `lig_acromioclavicular`, `disco_ac`, `conoide`, `trapezoide` | — |
| h7 | Paxinos + gammagrafía ósea combinados | `art_acromioclavicular` | `capsula_ac`, `lig_acromioclavicular`, `disco_ac`, `conoide`, `trapezoide` | — |
| h7 | Movilidad pasiva sin restricción; posible escalón | `art_acromioclavicular` | `capsula_ac`, `lig_acromioclavicular`, `disco_ac`, `conoide`, `trapezoide` | — |
| h7 | Compresión activa (O’Brien) para la AC | `art_acromioclavicular` | `capsula_ac`, `lig_acromioclavicular`, `disco_ac`, `conoide`, `trapezoide` | — |
| h7 | Test de Paxinos | `art_acromioclavicular` | `capsula_ac`, `lig_acromioclavicular`, `disco_ac`, `conoide`, `trapezoide` | — |
| h8 | Observación visual de asimetría escapular (winging, tilting) | `escapula`, `serrato_anterior`, `trapecio` | `escapula`, `serrato_anterior`, `trapecio_descendente`, `trapecio_transverso`, `trapecio_ascendente` | — |
| h8 | Test de Asistencia Escapular | `escapula`, `serrato_anterior`, `trapecio` | `escapula`, `serrato_anterior`, `trapecio_descendente`, `trapecio_transverso`, `trapecio_ascendente` | — |
| h9 | Palpación posteroanterior de 1ª costilla | `costillas`, `escalenos` | `costilla_1`, `cartilago_costal_1`, `escaleno_anterior`, `escaleno_medio`, `escaleno_posterior` | — |
| h9 | Test de elevación del brazo post-movilización | `costillas` | `costilla_1`, `cartilago_costal_1` | — |
| h10 | Mayor edad + crepitación con rigidez activa = pasiva | `art_glenohumeral` | `capsula_glenohumeral`, `glenohumeral_superior`, `glenohumeral_medio`, `glenohumeral_inferior`, `rodete_glenoideo` | cartílago glenoideo y de la cabeza humeral (dibujar) |
| h11 | Test de aprensión ósea y percusión olécranon-manubrio | `humero`, `art_glenohumeral` | `humero`, `capsula_glenohumeral`, `glenohumeral_superior`, `glenohumeral_medio`, `glenohumeral_inferior`, `rodete_glenoideo` | cartílago glenoideo y de la cabeza humeral (dibujar) |

### 4.4 Preguntas de cribado de las banderas rojas del hombro

Las 17 preguntas `h_*` con `anatomia` (los sistemas transversales de `comun.js`, como el posquirúrgico o el lupus, no
llevan `anatomia`: 0 de ellas). Cuatro llevan `urgencia` (h_c4, h_g1, h_gi4, h_t1). Ninguna pregunta `h_*` lleva `derivacion`:
la derivación está en cada hipótesis (`pronostico.derivacion`): h1 (derivar a psicología si no se ve con competencia: sin
estructura), h2 (sin mejora a las 12 semanas: `supraespinoso`, `bursa_subacromial`) y h11 (radiografía antes de seguir:
`humero`, `clavicula`, `art_glenohumeral`).

| Id | Pregunta (inicio) | `urgencia` / `derivacion` | Claves | Piezas | Sin pieza / falta |
|---|---|---|---|---|---|
| h3 (cancer) | ¿Tiene antecedentes de cáncer de cualquier tipo, o ha reci… | alerta (sin urgencia ni derivacion) | `humero`, `plexo_braquial` | `humero`, `plexo_raices`, `plexo_tronco_sup`, `plexo_tronco_medio`, `plexo_tronco_inf`, `plexo_cordon_post` | cordones lateral y medial (no están en Z-Anatomy; dibujar) |
| h1 (cardio) | ¿El dolor de hombro aumenta con el esfuerzo físico general… | alerta (sin urgencia ni derivacion) | `corazon` | `corazon_auricula_dcha`, `corazon_ventriculo_dcho`, `corazon_auricula_izda`, `corazon_ventriculo_izdo` | — |
| h2 (cardio) | ¿El dolor se acompaña de sudores repentinos, náuseas o sen… | alerta (sin urgencia ni derivacion) | `corazon` | `corazon_auricula_dcha`, `corazon_ventriculo_dcho`, `corazon_auricula_izda`, `corazon_ventriculo_izdo` | — |
| h_c3 (cardio) | ¿El dolor cambia o empeora al acostarse, o siente falta de… | alerta (sin urgencia ni derivacion) | `corazon`, `diafragma` | `corazon_auricula_dcha`, `corazon_ventriculo_dcho`, `corazon_auricula_izda`, `corazon_ventriculo_izdo`, `diafragma` | — |
| h_c4 (cardio) | ¿Tiene ahora mismo dolor u opresión en el pecho, el hombro… | **urgencia**: Posible infarto o angina que no cede: llamar al 112.… | `corazon` | `corazon_auricula_dcha`, `corazon_ventriculo_dcho`, `corazon_auricula_izda`, `corazon_ventriculo_izdo` | — |
| h5 (pulmonar) | ¿El dolor de hombro o espalda empeora al toser, reír, esto… | alerta (sin urgencia ni derivacion) | `pleura`, `diafragma`, `nervio_frenico` | `pleura`, `diafragma` | sin pieza (nervio_frenico) |
| h_p2 (pulmonar) | ¿Siente falta de aire en reposo, al acostarse, o con mínim… | alerta (sin urgencia ni derivacion) | `pulmones`, `corazon` | `pulmon_lobulo_sup`, `pulmon_lobulo_medio`, `pulmon_lobulo_inf`, `corazon_auricula_dcha`, `corazon_ventriculo_dcho`, `corazon_auricula_izda`, `corazon_ventriculo_izdo` | — |
| h_p3 (pulmonar) | ¿Ha notado sangre o mucosidad de color inusual (verde/oxid… | alerta (sin urgencia ni derivacion) | `pulmones`, `pleura` | `pulmon_lobulo_sup`, `pulmon_lobulo_medio`, `pulmon_lobulo_inf`, `pleura` | — |
| h_r1 (renal) | ¿Ha notado cambios en la orina (color rojo, marrón, turbio… | alerta (sin urgencia ni derivacion) | `rinon`, `diafragma` | `diafragma` | sin pieza (rinon) |
| h_g1 (gine) | ¿El dolor de hombro apareció de forma súbita y se acompaña… | **urgencia**: Sospecha de embarazo ectópico roto: derivación a urgencias h… | `diafragma`, `nervio_frenico` | `diafragma` | sin pieza (nervio_frenico) |
| h_g2 (gine) | ¿El dolor de hombro tiene alguna relación con su ciclo men… | alerta (sin urgencia ni derivacion) | `diafragma`, `higado` | `diafragma` | sin pieza (higado) |
| h_gi1 (gi) | ¿El dolor de hombro aumenta o aparece 1-2 horas después de… | alerta (sin urgencia ni derivacion) | `vesicula_biliar`, `nervio_frenico` | — | sin pieza (vesicula_biliar); sin pieza (nervio_frenico) |
| h_gi2 (gi) | ¿Ha notado cambios en el color de la orina (más oscura, co… | alerta (sin urgencia ni derivacion) | `higado`, `vesicula_biliar` | — | sin pieza (higado); sin pieza (vesicula_biliar) |
| h_gi3 (gi) | Si toma antiinflamatorios (AINEs), ¿el dolor de hombro aum… | alerta (sin urgencia ni derivacion) | `estomago` | — | sin pieza (estomago) |
| h_gi4 (gi) | ¿Ha empezado el dolor de hombro izquierdo después de un go… | **urgencia**: Posible rotura de bazo o sangrado dentro del abdomen: a urge… | `diafragma` | `diafragma` | — |
| h_t1 (trauma) | ¿Tras una caída sobre el hombro o el codo, perdió de golpe… | **urgencia**: Sospecha de fractura o luxación sin reducir tras una caída: … | `humero`, `clavicula`, `art_glenohumeral` | `humero`, `clavicula`, `capsula_glenohumeral`, `glenohumeral_superior`, `glenohumeral_medio`, `glenohumeral_inferior`, `rodete_glenoideo` | cartílago glenoideo y de la cabeza humeral (dibujar) |
| h_n1 (neuro) | ¿Ha perdido fuerza o sensibilidad de forma importante en e… | alerta (sin urgencia ni derivacion) | `plexo_braquial`, `columna_cervical` | `plexo_raices`, `plexo_tronco_sup`, `plexo_tronco_medio`, `plexo_tronco_inf`, `plexo_cordon_post`, `vertebra_c3`, `vertebra_c4`, `vertebra_c5`, `vertebra_c6`, `vertebra_c7`, `disco_c3_c4`, `disco_c4_c5`, `disco_c5_c6`, `disco_c6_c7`, `disco_c7_t1` | cordones lateral y medial (no están en Z-Anatomy; dibujar) |

Cómo queda, según lo que se decida en la 4 (vísceras):

- **Sin vísceras** (recorte recomendado): solo h3, h_t1 y h_n1 tienen pieza. **Las otras 14 se quedan sin pieza**; en la
  rodilla esas preguntas (`art_cadera`, `nervio_obturador`) llevan un motivo en `claves`. Aquí serían 14 de 17.
- **Con las 9 vísceras**: 14 de 17 tienen alguna pieza. Tres siguen sin ninguna (h_gi1, h_gi2, h_gi3: vesícula, hígado,
  estómago) y cuatro quedan a medias (h5 y h_g1, por el nervio frénico; h_r1, por el riñón; h_g2, por el hígado).
- Las **cuatro con `urgencia`** quedan así: h_t1 completa; h_c4 (corazón) solo con vísceras; h_g1 (diafragma + nervio frénico)
  y h_gi4 (diafragma) solo con vísceras. h_gi4 habla de un hombro **izquierdo** (bazo), y el modelo es el derecho: la
  pieza que se resalta (el diafragma) está en los dos lados, pero el bazo no, y no se propone dibujarlo.

## 5. Movimientos y tests que el hombro necesitará

Solo la lista y lo que falta en el motor. Las cifras (rangos, ritmo escapulohumeral, ejes) irán después, **con fuente
leída** y revisión del usuario; aquí no se propone ninguna.

### 5.1 Movimientos

La rodilla tiene dos (flexión, y los tests de traslación, apertura y rotación sobre ella). El hombro necesita, como
mínimo, estos (plano de `MOVIMIENTOS_3D`: sagital, frontal o transversal):

| Id propuesto | Movimiento | Plano | Lo piden (tests de `hombro.js`) |
|---|---|---|---|
| `elevacion_flexion` | Elevación en flexión | sagital | Hawkins-Kennedy (a 90°), PROM glenohumeral, elevación tras movilizar la 1.ª costilla |
| `elevacion_abduccion` | Elevación en abducción | frontal | Abducción pasiva <80° (h1), Drop arm |
| `elevacion_plano_escapular` | Elevación en el plano de la escápula | frontal oblicuo | Neer, arco doloroso, lata vacía y llena (a 90°), Hornblower |
| `rotacion_0` | Rotación externa e interna con el brazo al lado, codo a 90° | transversal | RE pasiva de la capsulitis, lag sign de RE |
| `rotacion_90` | Rotación externa e interna a 90° de abducción | transversal | Aprehensión, recolocación, Biceps Load II, resistencia a RI |
| `aduccion_horizontal` | Aducción y abducción horizontal con el brazo a 90° de flexión | transversal | Aducción cruzada (h7), O'Brien (h5 y h7), Jerk y Kim |
| `mano_espalda` | Extensión con rotación interna | transversal | Lag sign de RI |
| `ritmo_escapulohumeral` | **No es un movimiento aparte**: lo que hacen la escápula y la clavícula durante los tres de elevación | los tres | Discinesia (h8): observación de winging y asistencia escapular |
| `traslacion_cabeza` | Traslación anterior, posterior o inferior de la cabeza en la glenoides (un test, no un movimiento) | transversal | Recolocación, liberación, signo del surco, cajones |

### 5.2 Tests de la 4b: cuáles se animan

Criterio del paso 9 del plan: solo los que son un movimiento o una carga reconocible; los de palpación, fuerza o gesto
testigo no se animan. Con tres clases: **A** (animable: movimiento con deslizador), **P** (posición fija con la
estructura que carga resaltada, sin deslizador: carga isométrica o posición sostenida) y **N** (no se anima).
De los 49 tests: **18 A, 7 P y 24 N**.

| Hip. | Test | Clase | Movimiento y posición de partida | Carga / resalta |
|---|---|---|---|---|
| h1 | Abducción pasiva glenohumeral <80° | A | `elevacion_abduccion`, tope en 80° | cápsula, ligamentos glenohumerales |
| h1 | Rotación externa, brazo al lado, codo a 90° | A | `rotacion_0` | coracohumeral, cápsula (intervalo) |
| h1 | Restricción activa = pasiva (Bunker) · Gesto testigo · Dolor en la coracoides · Identificadores de Walmsley | N | Criterio clínico, medida o palpación | — |
| h2 | Arco doloroso | A | `elevacion_plano_escapular`, marca 60–120° | espacio subacromial |
| h2 | Hawkins-Kennedy | A | `elevacion_flexion` a 90° + rotación interna forzada | coracoacromial, bursa, supraespinoso |
| h2 | Neer | A | `elevacion_plano_escapular` pasiva con rotación interna | supraespinoso, bursa, acromion |
| h2 | Resistencia a la rotación externa | P | Brazo al lado, codo a 90° | infraespinoso, redondo menor |
| h2 | Regla de SAPS · Gesto testigo | N | Regla clínica y medida | — |
| h3 | Lata vacía · Lata llena | P | `elevacion_plano_escapular` a 90°, rotación interna / externa | supraespinoso |
| h3 | Lag sign de rotación externa | A | `rotacion_0` hasta el máximo y soltar | infraespinoso, redondo menor |
| h3 | Lag sign de rotación interna | A | `mano_espalda` | subescapular |
| h3 | Drop arm | A | `elevacion_abduccion` a 90° y descenso | supraespinoso |
| h3 | Signo de Hornblower | P | 90° en el plano escapular, codo a 90°, rotación externa | redondo menor |
| h3 | Inspección · Clústeres A (dos) y B · Gesto testigo | N | Observación, regla compuesta y medida | — |
| h4 | Aprehensión | A | `rotacion_90`, RE progresiva | cápsula anteroinferior, glenohumeral inferior y medio |
| h4 | Recolocación (Jobe) · Liberación (Release/Surprise) | A | `traslacion_cabeza` posterior, sobre `rotacion_90` en RE | cabeza humeral, cápsula anterior |
| h4 | Inestabilidad multidireccional: surco + tests en una dirección | A | `traslacion_cabeza` inferior (el surco) | glenohumeral superior, coracohumeral |
| h4 | Posterior: Jerk, Kim y pinzamiento posterior | P | `aduccion_horizontal` a 90° con carga axial | cápsula posterior, rodete posterior |
| h4 | Anterior: aprensión, recolocación y sorpresa · Gesto testigo | N | Agrupaciones y medida | — |
| h5 | O'Brien (compresión activa) | A | `aduccion_horizontal` a 90° con 10° de aducción, rotación interna y externa | rodete, tendón del bíceps |
| h5 | Biceps Load Test II | P | 120° de elevación, RE máxima, codo a 90° (el antebrazo no se dibuja) | tendón del bíceps, rodete superior |
| h5 | Resistencia a la rotación interna | P | `rotacion_90` | rodete, subescapular |
| h5 | Gesto testigo | N | Medida | — |
| h6 | Movilidad glenohumeral pasiva (PROM) | A | los tres de elevación, sin límite | — (descarta lo capsular) |
| h6 | Spurling | N | Pide mover el cuello (extensión, inclinación, compresión): **la columna es rígida en v1** | `columna_cervical` |
| h7 | Aducción cruzada · Compresión activa (O'Brien) para la AC | A | `aduccion_horizontal` | capsula_ac, lig_acromioclavicular |
| h7 | Palpación AC · Paxinos (test y con gammagrafía) · Movilidad pasiva y escalón · Gesto testigo | N | Palpación, empuje manual, imagen y medida | — |
| h8 | Observación del winging y del tilting | A | `ritmo_escapulohumeral` con una parálisis del torácico largo como «lesión» (como la rotura del LCA en la rodilla; pide fuente) | serrato anterior, escápula |
| h8 | Asistencia escapular | A | `ritmo_escapulohumeral` con la escápula guiada al ritmo normal | trapecio, serrato |
| h9 | Palpación posteroanterior de la 1.ª costilla · Elevación tras movilizarla | N | Palpación y comparación antes/después | — |
| h10 | Edad, crepitación, rigidez activa = pasiva | N | Hallazgo clínico | — |
| h11 | Aprensión ósea y percusión olécranon–manubrio | N | Signo con radiografía hecha; el olécranon está fuera del recorte | — |

Los que añaden más trabajo al motor: los de h4 (`traslacion_cabeza`) y los de h8 (`ritmo_escapulohumeral` con lesión). Se
pueden dejar para el final sin que el resto dependa de ellos (decisión 8).

### 5.3 Lo que le falta al motor

Hoy (`lib/movimiento3d.js`, `poseHuesos()`): cada movimiento gira unos huesos alrededor de **un eje** (dos puntos del
modelo) en un rango, con `acoplamientos` (giros extra por grado dentro de un tramo, o `acercar`: un desplazamiento
tabulado) y tres tipos de test (`traslacion`, `apertura`, `rotacion`) que se montan sobre un movimiento base **en un solo
ángulo**. Los ligamentos son tubos entre dos inserciones, con una tabla de alargamiento por ángulo. El esqueleto del
visor tiene una cadena de segmentos (`seg_femur`, `seg_tibia`, intermedios, `seg_rotula`) y pesos por vértice, y los
tendones que se doblan llevan formas intermedias (`envolventes.mjs`, piloto con el semimembranoso). Todo eso funciona
con una bisagra. Lo que el hombro necesita y no existe (la «Lección 4» de la rodilla ya decía que hace falta un motor
no bisagra):

1. **Tres grados de libertad en la glenohumeral** (plano de elevación, elevación, rotación axial) con un orden de giros
   definido y sin la singularidad de los 0° de elevación. Hoy un movimiento es un giro; aquí es una pose con tres números.
2. **Una cadena de segmentos con jerarquía**: tórax (fijo) → clavícula (esternoclavicular) → escápula (acromioclavicular)
   → húmero (glenohumeral). Hoy cada hueso recibe sus giros por separado, sin que el de un hueso arrastre al siguiente
   (salvo la base de un test). Hace falta componer.
3. **El ritmo escapulohumeral**: la escápula y la clavícula giran según la elevación y el plano del húmero. Hoy un
   acoplamiento es «factor por grado dentro de un tramo» de un solo ángulo; esto depende de dos variables (elevación y
   plano) y de tres ángulos escapulares y dos claviculares.
4. **El deslizamiento escapulotorácico**: la escápula se mueve sobre el tórax sin que el modelo traiga un plano. El motor
   necesita una restricción (o un contacto con hueco) escápula–costillas. La prueba unitaria «nada se mete en el hueso»
   de la rodilla pasa a ser: cabeza humeral contra acromion, coracoides y glenoides; escápula contra costillas;
   clavícula contra costilla y esternón.
5. **Traslación y rotación acopladas de la cabeza humeral** (su centro no es fijo): `acercar` es hoy un desplazamiento en
   milímetros hacia el eje, tabulado por ángulo; aquí es un vector en tres ejes. La lección 4 pide fuentes de resonancia en
   articulaciones vivas y no modelos musculoesqueléticos.
6. **Una cápsula, no un tubo**: la glenohumeral es una superficie con bandas; las inserciones de los ligamentos
   glenohumerales vienen de las huellas de Z-Anatomy, pero la «tensión» por ángulo (`ESCALA_ALARGAMIENTO`) pasa de una
   variable a tres. Se pueden dejar para los pocos tests elegidos, no para todo el espacio de poses.
7. **Blandos con cuatro segmentos**: músculos, fascias, piel y subcutáneo con el mismo campo de pesos (lección 6), la
   axila (un pliegue que la técnica lineal no hace) y formas por ángulo horneadas: la lección final de la rodilla ya decía
   «elegir pocos movimientos con fuente y hornear solo esos».
8. **Tendones envolviendo hueso**: el de la porción larga sobre la cabeza y por el surco intertubercular, y el
   supraespinoso sobre la cabeza. `envolventes.mjs` lo hace hoy con el semimembranoso, solo.
9. **Tests con una pose base de varios valores**: `base: { movimiento, angulo }` es un solo número; la aprehensión parte
   de «90° de abducción en el plano escapular con la rotación neutra». Hace falta que la base sea una pose.
10. **La herramienta de medir** (`medir-flexion.mjs`) con poses de tres grados de libertad, y el **criterio de cierre
    escrito antes del primer arreglo** (lección 1).
11. **Los JSON derivados** (cruzados, colateral, meniscos): sus equivalentes (cápsula, glenohumerales, coracohumeral) y su
    huella del modelo, con el orden de regeneración escrito (lección 8).

Fuentes **candidatas** de la cinemática, **de memoria y sin leer**: las definiciones de ejes de la ISB (Wu 2005), el
modelo de OpenSim de hombro toracoescapular que `docs/modelo-y-visor.md` cita como candidato (Seth 2016) y estudios de
la escápula in vivo (McClure 2001, Ludewig 2009). Cada uno hay que leerlo, con su licencia, antes de usar una cifra
(decisión 9).

## 6. Decisiones que necesitan al usuario

Numeradas, cada una con mi recomendación. **Aceptadas las 11 tal cual (usuario, 2026-12-12)**, con las
recomendaciones de cada una: lado derecho; recorte recomendado (145 piezas) con la columna C3–T8 y sus discos rígida,
húmero en z = 1,22, plano medial en x = +0,035, olécranon y antebrazo fuera; dibujar piel, subcutáneo, cartílago de la
cabeza humeral y de la glenoides y los cordones lateral y medial, no el cartílago de la AC ni de la EC, y sin fuente
leída del grosor, publicarlo rotulado sin cifra; sin vísceras ni nervio frénico en v1; capas opción A; sin tipos
nuevos; separar el tendón de la porción larga del bíceps, no los del manguito, y las bursas subacromial y subdeltoidea
como dos piezas. Las 8 a 11 se aplican después (movimientos; fuentes in vivo primero; el peso, tras el paso 2, con la
cifra de abajo; criterio de cierre y herramienta de medir con 3 GDL como primer entregable del paso 8).

1. **Lado y sujeto.** ¿Hombro **derecho**, como la rodilla (todas las mallas de Z-Anatomy llevan `.r`)?
   *Recomendación: derecho.* Consecuencia: h_gi4 habla de un hombro izquierdo (bazo) y el modelo no lo tiene; resalta el
   diafragma, que está en los dos lados.
2. **Recorte.** ¿Núcleo (96 piezas), **recomendado (145: núcleo + cuello y tórax)** o con las opcionales? ¿Y la
   columna C3–T8 con discos, que sería rígida? ¿Se acepta el plano del húmero en **z = 1,22 m** (18,5 cm bajo la cabeza, el
   58 % proximal) y el plano medial en **x = +0,035** (sección 1.1)? ¿Se acepta que el olécranon y el antebrazo queden
   fuera, y con ellos el signo de percusión de h11? *Recomendación: la recomendada, con la columna rígida; el olécranon
   fuera.*
3. **Lo que se dibuja, y qué hacer sin fuente.** Recomendaría dibujar: la piel y el subcutáneo (como la rodilla), el
   **cartílago de la cabeza humeral y de la glenoides** (los huesos ya se tocan, h10 no tiene lugar sin él) y los
   **cordones lateral y medial** del plexo, y no dibujar el cartílago de la AC ni de la EC. Los cartílagos solo se
   publican con el grosor de una fuente leída; los cordones, rotulados «esquemáticos, sin fuente». *¿De acuerdo? ¿Y si
   no se encuentra la fuente del grosor del cartílago: se publica sin cifra (rotulado) o no se publica?* Recomendación:
   rotulado, sin cifra, como la grasa poplítea.
4. **Vísceras (y nervio frénico).** Las 17 preguntas de cribado `h_*` con `anatomia` son casi todas viscerales; sin
   vísceras solo 3 de 17 tienen pieza. Opciones: (a) **ninguna** (se quedan con un motivo en `claves`, como `art_cadera` en
   la rodilla); (b) pulmón derecho, pleura, diafragma y corazón (las 9 de la sección 2.10, que además piden un
   sistema `visceral` y un tipo nuevo) más el nervio frénico dibujado sin fuente; (c) (b) más los ganglios axilares, por
   la bandera de ganglios duros en la axila. *Recomendación: (a) en v1.* Pesa 53 000 triángulos más y cambia el aspecto
   de «anatomía del hombro» a «tórax», y las abdominales (hígado, vesícula, estómago, riñón) no caben igualmente.
5. **Capas.** ¿La propuesta **A** (músculos en dos capas con la bursa subacromial entre ellas) o la **B** (las nueve de la
   rodilla tal cual)? *Recomendación: A* (sección 2.0).
6. **Tipos.** El rodete glenoideo y los discos AC/EC como `menisco`, los discos intervertebrales como `cartilago`: sin
   tipos nuevos (no se toca el visor). ¿O se añade un tipo `rodete` o `disco` cuando se llegue al paso 2? *Recomendación:
   sin tipos nuevos ahora.*
7. **Qué se separa de qué.** Separar el **tendón de la porción larga del bíceps** de su vientre con un corte plano (hacia
   z = 1,32 m), como el tendón del cuádriceps. **No** separar los tendones del manguito, y mantener la bursa
   **subacromial y la subdeltoidea como dos piezas** (como en Z-Anatomy; la clave `bursa_subacromial` enseña las dos).
   *Recomendación: sí a las tres.*
8. **Movimientos y tests de arranque** (sección 5). Orden propuesto: (i) `elevacion_plano_escapular`, `elevacion_flexion`,
   `elevacion_abduccion` con `ritmo_escapulohumeral`; (ii) las rotaciones `rotacion_0` y `rotacion_90`; (iii)
   `aduccion_horizontal` y `mano_espalda`; (iv) `traslacion_cabeza` y la lesión de h8. ¿Se animan solo los 18 tests A, o
   también los 7 P (posición fija con carga resaltada)? *Recomendación: A en (i)–(iii), P después, y (iv) al final.*
9. **Fuentes de la cinemática.** La lección 4 pide fuentes de resonancia en articulaciones vivas y no modelos
   musculoesqueléticos, y el plan cita OpenSim (Seth 2016). ¿Se parte de los estudios in vivo y se usa OpenSim solo para
   comparar, o al revés? Ninguna se ha leído todavía. *Recomendación: in vivo primero; OpenSim para comprobar.*
10. **Peso.** La recomendada pesa ≈ 2,4 veces la rodilla antes de recortar (sección 1.1). ¿Un solo `hombro.glb` o un
    `hombro.glb` del núcleo y un fichero de contexto (cuello y tórax) que se cargue al encenderlo? *Recomendación: uno solo
    si la medida 0.6 en un móvil modesto sale bien; dos si no.* Decidirlo tras el paso 2, con la cifra real.
11. **Criterio de cierre y medición antes del primer arreglo** (lecciones 1 y 2). Escribir el «suficientemente bueno» del
    hombro, con sus dos mitades (qué tiene que estar bien y qué se acepta como límite) y la herramienta de medir con
    poses de tres grados de libertad, antes de tocar un peso. *Recomendación: sí, y que sea el primer entregable del
    paso 8.*

**Siguiente paso, si se aprueba:** paso 2 del plan (exportación): `tools/modelo-3d/exportar.py` con la lista cerrada de
las piezas que se decidan, `modelos/hombro.glb`, `modelos/hombro-puntos.json` (las 21 zonas), el crédito en
`modelos/LICENCIA.txt` y `data/modelo3d.js` con nombre, tipo, capa y sistema de cada pieza; el contrato de ids del hombro,
aparte del de la rodilla.

## Paso 2: exportación (2026-12-12)

Hecho con las decisiones 1–7. `modelos/hombro.glb` y `modelos/hombro-puntos.json`, de
`venv/bin/python tools/modelo-3d/exportar.py <Startup.blend> . hombro` (el mismo `Startup.blend` de la rodilla,
Z-Anatomy bed2eb0; `bpy` 5.2.5). El exportador ahora es por región: `exportar.py` hace la rodilla como antes y pasa
las demás a `exportar_<región>.py`; lo común (`malla_mundo`, `tapar`, `bordes`, `pesos_8bits`) está en
`exportar_comun.py`.

### Qué sale

| | Hombro | Rodilla (para comparar) |
|---|---|---|
| Piezas | 145 (144 mallas de Z-Anatomy y el tendón del bíceps) | 93 |
| Triángulos | 345 465 | 174 247 |
| `.glb` sin comprimir | 6,9 MB | 18,2 MB (con piel virtual y formas) |
| **`.glb` publicado (meshopt)** | **1,53 MB** (1 533 756 bytes) | 1,49 MB |
| Zonas | 21 | 15 |

**Peso (decisión 10, para el usuario):** 1,53 MB comprimido, casi lo mismo que la rodilla publicada (1,49 MB; la cifra
de 0,83 MB de la sección 1.1 era la de antes de la piel virtual y las formas), con el doble de triángulos y aún sin
esqueleto, pesos, piel ni formas, que en la rodilla añadieron más de la mitad de su tamaño sin comprimir. En Chromium sin
pantalla (WebGL por software, en el ordenador de pruebas) el visor está listo en 0,8–1,5 s; **no es la medida 0.6** (un
móvil modesto de verdad), que sigue pendiente. Una prueba unitaria avisa si pasa de 1,7 MB.

Lo que hace el exportador (`tools/modelo-3d/exportar_hombro.py`, cabecera):

- **Lista cerrada** de las 144 mallas del recorte recomendado (N + C de la sección 2), con el nombre exacto de Z-Anatomy.
  Sin vísceras ni nada con licencia no comercial (lo comprueba una prueba).
- **Recorte** por planos: z = 1,53 arriba; z = 1,13 abajo en el tórax y z = 1,22 en las 17 piezas del brazo (`BRAZO`:
  húmero, sus músculos, la fascia braquial y los nervios y vasos que bajan por él); x = +0,035 medial. 24 piezas quedan
  cortadas: el húmero, la fascia braquial y la cervical superficial, las dos porciones del trapecio que salen del
  recorte, el dorsal ancho, el esternocleidomastoideo, las tres cabezas del tríceps, las dos del bíceps, el braquial, el
  elevador de la escápula, los nervios radial, musculocutáneo, mediano, cubital y accesorio, la arteria braquial, las
  venas braquiales, la cefálica, la basílica y la yugular externa. El plano medial no corta nada en la práctica (lo más
  medial que no es línea media llega a x = +0,005), y las vértebras, los discos, el manubrio y el cuerpo del esternón
  van enteros como decía la sección 1.1 (`ENTEROS`; las vértebras llegan a x = ±0,039, más allá del plano).
- **Tendón de la porción larga del bíceps**: lo que queda de la cabeza larga por encima de z = 1,32 (medido sobre la
  malla: el vientre tiene 31 mm de ancho a 1,25 m, 12 mm a 1,31 y 9 mm a 1,319; desde ahí es el tendón). Sale con 636
  triángulos; el vientre, con 1 250.
- **Tapas**: cada pieza se cierra antes de reducir triángulos y otra vez después (reducida abierta, el dorsal ancho
  quedaba con 31 aristas de borde que no se cerraban). Salvo las cápsulas y las fascias (membranas). Quedan abiertas
  tres piezas, y la prueba lo vigila: el húmero (4 aristas) y T8 (55) ya vienen abiertas en Z-Anatomy (T8 trae 30 aristas
  con más de dos caras), y el escaleno anterior (2), por un triángulo degenerado que quita el exportador de glTF, como el
  gemelo medial de la rodilla.
- **Vasos huecos** en sus cortes (`vasos-huecos.mjs`, ahora con los tipos de todos los modelos): 48 tapas en 18 vasos.
- **Centro**: el de la cabeza humeral, una esfera ajustada a su malla por encima del cuello quirúrgico (quitando los
  tubérculos): (−0,1703; 0,0264; 1,3830) m, radio 23,5 mm (medida del modelo, un sujeto; la cifra de la sección 1.1 era
  una estimación anterior). En el `.glb`, Y arriba, Z delante y medial = +X.
- **Compresión** meshopt con `comprimir.mjs`, como la rodilla. Sin esqueleto ni pesos (no hay movimiento).

### Hallazgos al exportar

1. **Las porciones del trapecio están cruzadas en Z-Anatomy.** `Descending part of trapezius muscle.r` va de z = 1,12 a
   1,41 (hasta T12: son las fibras de abajo) y `Ascending part…`, de 1,42 a 1,58 (del cuello a la clavícula: las de
   arriba). Cada id lleva la malla de su sitio: `trapecio_descendente` = `Ascending part…` y al revés. La tabla de la
   sección 2.6 copia los nombres de Z-Anatomy al pie de la letra; la asignación buena es la de aquí y del exportador
   (con su prueba). **Confirmado por el usuario (2026-12-12):** la asignación por posición se queda
   (`trapecio_descendente` = la malla que Z-Anatomy llama «Ascending part…»).
2. **El rótulo de la abertura torácica superior** (`Superior thoracic aperture.j`, sin lado) acaba en el lado izquierdo
   (x = +0,05), fuera del recorte: se refleja al derecho (`ESPEJO`). Los otros 20 están en el lado derecho.
3. El centro de la cabeza humeral sale 11 mm más abajo que el de la sección 1.1, que no era un ajuste de esfera.

### Pendiente (decidido en este paso)

*(Hecho en el paso 2b, abajo; los músculos bajo la fascia, en el paso 2c.)* Las seis piezas que hay que dibujar (decisión 3) **se dejan para un paso 2b**, porque cada una necesita un método
nuevo y la revisión del usuario, y alargaban este paso más de lo razonable:

- **Piel y tejido subcutáneo** (capas 1 y 2, hoy vacías: el visor enseña de la 3 a la 9). El método de la rodilla (un
  tubo alrededor del eje del miembro) no sirve para hombro, cuello y tórax juntos: hace falta otro (por ejemplo, una
  envolvente por vóxeles de todo lo exportado). Sin cifra del grosor del subcutáneo: se rotulará «sin cifra propia».
- **Cartílago de la cabeza humeral y de la glenoides**: `cartilago.mjs` decide qué superficie es articular con el
  movimiento de la rodilla; el hombro aún no se mueve. Sin fuente leída del grosor, se publicará rotulado sin cifra
  (decisión 3).
- **Cordones lateral y medial del plexo**: dibujados por su recorrido, de las divisiones anteriores (que no están en el
  recorte: son opcionales) al origen del musculocutáneo, el mediano, el cubital y los pectorales. Esquemáticos, sin
  fuente.

Y, de lo que la rodilla tiene: meter los músculos bajo la fascia (paso 5c de la rodilla: a través de la fascia
translúcida se verán manchas donde Z-Anatomy los dibuja por fuera), marcar las cuatro zonas sin rótulo
(`espacio_subacromial`, `intervalo_de_los_rotadores`, `receso_axilar`, `espacio_escapulotoracico`) y, con el movimiento
(paso 8), el esqueleto, los pesos y las inserciones.

### Datos, visor y pruebas

- `data/modelo3d.js`: `MODELOS_3D.hombro` con las 145 piezas (id = nombre de malla, nombre en español, tipo, capa y
  sistema de la sección 2, con el tendón del bíceps como `tendon` en la capa 6), sus nueve capas (`capas`, opción A), las
  21 zonas con su hueso, cuatro vistas (anterior, lateral, posterior, superior) y el crédito CC BY-SA. Contrato de ids:
  versión 1.1.0 (un modelo nuevo: versión menor), fijado en `tests/fixtures/ids-modelo3d.json`.
- `index.html?region=hombro` abre el hombro en modo explorar. El visor, tres cambios pequeños (ver
  `docs/modelo-y-visor.md`, «Hombro, paso 2»).
- `tests/unit/hombro.mjs`: mallas ↔ datos, lista cerrada y sin vísceras, el recorte, capas y tipos, volúmenes cerrados,
  vasos huecos, el tendón, las zonas en su sitio, la licencia y el peso. `tests/smoke.mjs`: una pasada del hombro en
  móvil y en ancho.
- `modelos/LICENCIA.txt`: qué se cambió en el hombro.

**Rodilla sin cambios.** El `.glb` publicado de la rodilla no se ha tocado. Para comprobar que el exportador
generalizado no cambia su salida, se exportó la rodilla en este entorno con el código de antes (main, 1cd483e) y con el
de ahora: **`rodilla.glb`, `rodilla-puntos.json` y `rodilla-inserciones.json` salen byte a byte iguales** entre las
dos (SHA-256 del `.glb`: c4144845…; 11,5 min cada una). El `.glb` publicado no se reproduce byte a byte en este entorno ni
con el código de antes (mismas 93 mallas, 100 nodos y 623 accesores; posiciones distintas en unas milésimas de
milímetro, del entorno y no del código), por eso la comparación es entre las dos exportaciones de aquí y no contra el
publicado. Los demás JSON de la rodilla (pliegue, cruzados, colateral, meniscos) no dependen del exportador y no se
regeneraron.

## Paso 2b: lo que Z-Anatomy no trae (2026-12-12; pendiente de revisión del usuario)

Hecho con la decisión 3: las seis piezas dibujadas y las cuatro zonas sin rótulo. Todo lo hace
`tools/modelo-3d/hombro-dibujadas.mjs` sobre el `.glb` sin comprimir (lo llama `exportar_hombro.py` después de
`vasos-huecos.mjs` y antes de `comprimir.mjs`; detalle en su cabecera). El modelo publicado se hizo sin volver a pasar
por Blender: `descomprimir.mjs` → `hombro-dibujadas.mjs` → `comprimir.mjs` sobre el `.glb` del paso 2, así que las 145
piezas de antes no cambian. Además se exportó entero con Blender en una copia del repositorio para comprobar que el
exportador llama bien al paso nuevo (ver «Comprobaciones»).

**Política sin fuente (decisión 3).** Cada pieza dibujada lleva «(esquemático, dibujado por PhysiQ)» en el nombre. El
cartílago tiene fuente leída (abajo); el tejido subcutáneo no, y se publica **sin cifra**; los cordones son de atlas,
**sin fuente**. Lo que es medida del modelo se dice así.

### Qué se dibujó

| Pieza | Capa · tipo | Cómo (resumen) | Fuente | Triángulos |
|---|---|---|---|---|
| `piel` | 1 · piel | Envolvente por vóxeles (rejilla de 4,5 mm) de todas las piezas, «cerrada» con una bola de 15 mm y 4 mm por fuera; lámina abierta en los cortes | Sin fuente de forma (esquemática, como la de la rodilla) | 34 254 |
| `grasa_subcutanea` | 2 · grasa | Cáscara cerrada bajo la piel: de 1 mm por dentro de ella a 1 mm por fuera de lo de debajo (como mucho 30 mm) | **Sin cifra propia.** No se leyó ninguna fuente para hombro, cuello y tórax; la única hallada (Shankar 2014, ecografía en un punto del deltoides) no cubre la región y no se leyó | 70 672 |
| `cartilago_humero` | 9 · cartílago (`de: humero`) | Capa de fuera del hueso, hacia dentro (como `cartilago.mjs` de la rodilla) | **Schleich 2017** (abajo) | 3 792 |
| `cartilago_glenoides` | 9 · cartílago (`de: escapula`) | Ídem | **Schleich 2017** | 1 988 |
| `plexo_cordon_lateral` | 7 · nervio | Tubo junto a la arteria axilar | Sin fuente (atlas) | 888 |
| `plexo_cordon_medial` | 7 · nervio | Ídem | Sin fuente (atlas) | 1 128 |

**Cartílago articular.** Como en la rodilla, los huesos ya se tocan (0,8 mm), así que cada pieza es una cáscara cerrada:
la cara de fuera va 0,15 mm por fuera del hueso (menos donde el hueso de enfrente o el rodete se acercan: nunca más del
40 % del hueco) y la de dentro, el grosor por dentro. El hueso no cambia. Qué superficie es articular sale del modelo:

- *Cabeza humeral:* lo que queda del lado de la cabeza de un plano con la orientación del contacto de la cápsula
  glenohumeral de Z-Anatomy con el húmero (la cápsula envuelve la cabeza por fuera de la articulación), que pasa por el
  rótulo del cuello anatómico de Z-Anatomy; sin los relieves de más de 2,5 mm sobre la esfera de la cabeza (los
  tubérculos). Medido: un casquete de unos ±70° alrededor de su eje, con el eje hacia medial, arriba y atrás; 20,6 cm².
  Se probaron antes, y se descartaron, la esfera sola (con su tolerancia se colaban los tubérculos) y el mayor cono
  libre de relieves (dejaba fuera la zona que mira a la glenoides).
- *Glenoides:* la cara de la escápula que mira a la cabeza, a menos de 10 mm de ella y dentro del contorno del rodete
  (hasta su base); 7,8 cm².
- *Grosor:* **Schleich 2017** (Schleich C, Bittersohl B, Antoch G, Krauspe R, Zilkens C, Kircher J. *Thickness
  distribution of glenohumeral joint cartilage.* Cartilage 2017;8(2):105-111. doi:10.1177/1947603516651669; PMC5358826,
  leído entero). 38 voluntarios sanos de 21 a 29 años, RM de 3 T (DESS 3D). Tabla 2, medias en mm:

  | | Sección anterior | Media | Posterior |
  |---|---|---|---|
  | Glenoides, superior / central / inferior | 1,4 / 1,5 / 1,5 | 1,4 / 1,5 / 1,5 | 1,4 / 1,4 / 1,4 |
  | Cabeza humeral, superior / central / inferior | 1,5 / 1,5 / 1,5 | 1,5 / 1,4 / 1,3 | 1,3 / 1,3 / 1,2 |

  Lo que **no** da el artículo y es nuestro: los límites de las secciones y zonas (aquí, tercios de cada pieza en el
  marco de la glenoides: delante–detrás y arriba–abajo, interpolando entre ellos) y cómo adelgaza hacia el borde (de 0
  al grosor en 2,5 mm), como en la rodilla.
- *Contacto (prueba unitaria):* ningún vértice de un cartílago dentro del hueso de enfrente ni del otro cartílago; la
  cara de fuera, como mucho 0,15 mm fuera de su hueso; la de dentro, como mucho 1,6 mm dentro. Solo en reposo: el hombro
  aún no se mueve, así que el contacto en movimiento queda para el paso 8 (lección 5 de la rodilla).

**Cordones lateral y medial.** Z-Anatomy trae los troncos, las seis divisiones (fuera del recorte: opcionales) y el
cordón posterior, pero no estos dos. Cada uno sale de donde Z-Anatomy acaba sus divisiones anteriores (leído de las
curvas de `Startup.blend`: el lateral, donde acaban juntas las de los troncos superior y medio; el medial, donde acaba
la del inferior y empieza el nervio cubital), baja junto a la arteria axilar por su lado (el lateral por encima y por
fuera, el medial por debajo y por dentro, a 1,5 mm de su pared) y acaba en el borde inferior del pectoral menor
(medido en el modelo: el último punto del eje de la arteria que el músculo tapa por delante). Radio 1,0 mm, el del
cordón posterior del modelo. Largo: 42 y 50 mm. **Límites (del modelo, no se cambian):** entre los troncos y los
cordones queda el hueco de las divisiones (que no están en el recorte; ya le pasaba al cordón posterior), y los
cordones no se unen a sus ramas, porque en Z-Anatomy el mediano nace del cordón posterior y el musculocutáneo, en el
coracobraquial.

**Piel y tejido subcutáneo.** El tubo de la rodilla no sirve para hombro, cuello y tórax juntos; el método nuevo es una
envolvente por vóxeles:

1. Se marcan, en una rejilla de 4,5 mm, las superficies de todas las piezas, prolongadas más allá de los cortes (el
   tórax hacia abajo, el cuello hacia arriba, el brazo 8 mm bajo su corte y el lado izquierdo, reflejado desde la línea
   media), para que la piel cruce cada plano de corte sin cerrarse.
2. **Núcleo:** el modelo no tiene vísceras (decisión 4), así que el tórax y la parte de delante del cuello están huecos
   y la piel se metía por la abertura torácica superior. En cada corte horizontal se rellena la envolvente convexa de
   las vértebras, los discos, las costillas, los cartílagos costales, el esternón, los escalenos y el
   esternocleidomastoideo (y de su reflejo), con los cortes de hasta 4 cm por encima (si no, por debajo de las
   costillas quedaba un escalón).
3. Se rellena el aire de fuera desde los lados, por donde no cabe una bola de 15 mm, y la piel es la superficie a 4 mm
   por fuera de lo que queda («surface nets» y suavizado). Se corta por los planos del recorte; bajo el corte del brazo
   se quita solo su muñón (la franja de la prolongación, del lado del brazo): el costado del tórax bajo la axila se queda.
4. El subcutáneo es una cáscara cerrada bajo la piel, como el cartílago: cara de fuera a 1 mm por dentro de la piel;
   la de dentro, hasta 1 mm de lo de debajo (distancia exacta a las mallas, sin contar las venas superficiales ni la
   bursa subcutánea acromial, que van dentro de él), sin salir por el otro lado y hasta 30 mm. Paredes en los cortes.

Lo que sale (medida del dibujo, **no una cifra clínica**): el subcutáneo mide unos 5–6 mm sobre lo convexo (los 4 mm de
la piel más el suavizado) y llega a 20–30 mm donde rellena concavidades (la fosa supraclavicular, la axila). Los
milímetros de 4, 1, 15 y 30 son del dibujo. Rasgos que vienen del modelo y no se tocan: en lo alto del cuello la fascia
cervical se abre hacia la mandíbula y la piel la sigue (una «oreja» delante); y por debajo de las costillas el tórax
sigue recto (el modelo no trae la pared del abdomen).

### Zonas sin rótulo (marcadas con la geometría del modelo)

Las cuatro de la sección 2.11, al final de `hombro-puntos.json` y de las zonas de `data/modelo3d.js`. Posición del
modelo, no de una fuente:

| Zona | Cómo | `hueso` |
|---|---|---|
| `espacio_subacromial` | Punto medio entre el acromion (la escápula a menos de 25 mm de su rótulo) y la cabeza humeral, donde más se acercan | `escapula` |
| `intervalo_de_los_rotadores` | Centro del ligamento coracohumeral y del glenohumeral superior, que lo ocupan | `humero` |
| `receso_axilar` | Lo más bajo de la cápsula glenohumeral (3 mm) | `humero` |
| `espacio_escapulotoracico` | Centro de los puntos medios entre la cara costal de la escápula y la costilla de enfrente (2.ª a 8.ª, a menos de 25 mm) | `escapula` |

### Datos, contrato, visor y peso

- `data/modelo3d.js`: las seis piezas, **al final** de la lista (el contrato de ids solo añade), con su nombre rotulado,
  tipo, capa, sistema y nota; el cartílago con `de` (su hueso) y `fuentes: ['Schleich 2017']`; las cuatro zonas al
  final. La capa 9 pasa a «Huesos, cartílagos costales y cartílago articular». `capaEntrada` sigue en 3 (piel y
  subcutáneo apagados al entrar, como en la rodilla); «Poner capa» llega a la 2 y a la 1. Crédito y `modelos/LICENCIA.txt`
  lo nombran. `Schleich 2017`, en `data/referencias.js`.
- **Contrato de ids: 1.2.0** (versión menor): hombro con 151 piezas y 25 zonas; la rodilla, igual. Fijado en
  `tests/fixtures/ids-modelo3d.json`. **Aviso a Entrena:** nada que cambiar (solo se añade); el `lugar` de h10 ya puede
  citar `cartilago_humero` y `cartilago_glenoides`, el de h1/h2/h4/h8 sus zonas, y `plexo_braquial` los dos cordones.
- Visor: sin cambios de código. `index.html?region=hombro` abre en la capa 3 con 149 piezas; Capas llega a la 2
  (subcutáneo) y a la 1 (piel, las 151); la capa 9 enseña 35 (huesos y cartílagos).
- **Peso (decisión 10, para el usuario): 1,97 MB** comprimido (1 971 KB; antes 1,53 MB; la rodilla, 1,49). Lo que más
  pesa es el subcutáneo (sus dos caras), luego la piel. Se probó la rejilla de 5 mm (1,91 MB): la piel dejaba asomar el
  tríceps en el hueco entre el brazo y la espalda; con 4 mm (2,10 MB) no ganaba nada a la vista. La prueba avisa si pasa
  de 2,05 MB. Sigue pendiente la medida 0.6 en un móvil modesto.

### Pruebas

`tests/unit/hombro.mjs` (además de las del paso 2, actualizadas a 151 piezas y 25 zonas): el cartílago, cerrado, con la
cara de fuera fuera de su hueso, sin entrar en el hueso ni en el cartílago de enfrente y con el grosor de la tabla de
Schleich 2017; los cordones, cerrados, desde las divisiones de Z-Anatomy, fuera de huesos, arteria y vena axilares,
cordón posterior, pectoral menor y subescapular; la piel, abierta solo en los cortes y sin ningún vértice de otra pieza
por fuera (salvo en los propios planos de corte); nada dentro del subcutáneo (comprobado con rayos, como el contacto
del cartílago de la rodilla) y el subcutáneo sin asomar por la piel; las cuatro zonas en su sitio; el peso.
`tests/smoke.mjs`: entrada en la capa 3 sin piel ni subcutáneo, capa 1 con todo, capa 9.

### Comprobaciones

- **Exportación completa con Blender** (`exportar.py <Startup.blend> <copia del repo> hombro`, 57 s): llama al paso
  nuevo y sale lo mismo que lo publicado (1,97 MB; las mismas piezas y zonas, con diferencias de unos pocos triángulos y
  de décimas de milímetro en una zona, del entorno: lección 16 de la rodilla).
- **Rehacer desde lo publicado** (`descomprimir.mjs` → `hombro-dibujadas.mjs`, que quita lo dibujado que ya hubiera y
  lo rehace): mismas 151 piezas y mismo `hombro-puntos.json`.
- **La rodilla no cambia:** ni `rodilla.glb` ni sus JSON ni sus ids; de `cartilago.mjs` solo se exportan más funciones
  de geometría (para reutilizarlas aquí), sin tocar lo que hacen.

### Pendiente

- ~~**Músculos bajo la fascia** (paso 5c de la rodilla)~~: hecho en el paso 2c (abajo).
- **Revisión del usuario** de lo dibujado (sobre todo el borde del casquete humeral y el recorrido de los cordones).
- Cartílago de la acromioclavicular y la esternoclavicular: no, por la decisión 3.
- Movimiento (paso 8): el contacto del cartílago en movimiento, y piel y subcutáneo con pesos.

## Paso 2c: los músculos bajo la fascia (2026-12-12)

El paso 5c de la rodilla, aplicado al hombro. Z-Anatomy dibuja los músculos pegados a la fascia y, en muchos sitios,
asomando por fuera de ella (hasta 8 mm el deltoides): a través de la fascia translúcida de la capa 3 se veían manchas
rojas, sobre todo en el deltoides y el brazo. Ahora la cara de fuera de cada músculo va **1,5 mm por dentro** de la
fascia (la cifra de la rodilla, del dibujo: no es una cifra clínica) y ningún músculo la atraviesa. Las fascias no
cambian. Lo hace `exportar_hombro.py` (paso 5c, después de tapar y antes de centrar), así que lo de después (vasos
huecos, lo dibujado del paso 2b y la compresión) se rehízo encima: el `.glb` publicado sale de la exportación completa
con Blender (`exportar.py <Startup.blend> . hombro`, 57 s).

### El criterio, y en qué cambia respecto a la rodilla

El bucle de la rodilla pasa a `exportar_comun.py` (`bajo_fascia()`), con lo que cambia por región como parámetros:

| | Rodilla (sin cambios) | Hombro |
|---|---|---|
| Fascias | lata, crural, poplítea, cintilla iliotibial y los dos retináculos | las cuatro de la capa 3: deltoidea, pectoral, braquial y cervical superficial |
| Piezas que se meten | 19 músculos y el ligamento rotuliano | los 32 músculos y el tendón del bíceps (`BAJO`; ninguno va por fuera de la fascia de la capa 3) |
| «Fuera» | la normal de la fascia orientada desde el eje del fémur y la tibia | la normal de la fascia tal como la trae Z-Anatomy (abajo) |
| Qué se mueve | la cara de fuera del músculo (su normal a menos de 60° de la de la fascia) que queda por fuera o a menos de 1,5 mm por dentro | lo mismo y, además, **todo lo que ya asoma por fuera**, mire adonde mire |
| Excepciones | — | lo que queda más allá del borde de la fascia (`LATERAL`, 0,5 mm), y lo que caería dentro de un hueso |
| Vueltas | 1 | 3 (al moverse, el punto más cercano de la fascia puede ser otro) |

Por qué, medido en el modelo (no en la literatura):

- **El eje de un miembro no sirve** para hombro, cuello y tórax. Las normales de las cuatro fascias en Z-Anatomy ya
  miran hacia fuera: con un rayo desde cada cara hacia los dos lados, de las caras en que da con un hueso, el más
  cercano queda detrás en el 100 % de la pectoral, el 99 % de la deltoidea, el 98 % de la cervical y el 88 % de la
  braquial. En las demás no está dada la vuelta: el rayo de fuera da antes con otro hueso al otro lado de la axila o
  del cuello, o la fascia pasa bajo el borde del acromion, donde se inserta.
- **La clavipectoral (capa 6) no entra.** Envuelve al pectoral menor y al subclavio (sus normales miran a un lado y a
  otro: 531 y 389 caras); no los tapa, y el pectoral mayor y el dorsal ancho van legítimamente por fuera de ella.
- **Lo que asoma, aunque no sea la cara de fuera.** En el hombro el músculo envuelve el borde de la fascia en varios
  sitios (deltoides, supraespinoso, redondo menor, dorsal ancho junto a la axila): con solo la cara de fuera, como en
  la rodilla, el deltoides seguía con más de 200 vértices por fuera de la fascia, hasta 8 mm.
- **Nada en un hueso.** Si el punto de destino cae dentro de un hueso (la fascia pasa a menos de 1,5 mm de él, donde
  se inserta), el vértice se queda: 45 vértices en 6 músculos (deltoides, esternocleidomastoideo, porción clavicular
  del pectoral mayor y supraespinoso). Los músculos de Z-Anatomy ya entraban en el hueso en sus inserciones (de 3 a 199
  vértices por músculo); ahora ninguno tiene más que antes, y cinco tienen menos.

### Piezas tocadas

19 de las 33 (las demás no llegan a 8 mm de la fascia), 4 955 vértices. «Por fuera»: con el criterio de la prueba
(abajo), en el `.glb` publicado antes y después.

| Pieza | Vértices movidos | Mayor desplazamiento | Por fuera antes → después |
|---|---|---|---|
| `deltoides_acromial` | 891 de 1 482 | 9,5 mm | 233 → 0 |
| `deltoides_espinal` | 625 de 2 189 | 9,4 mm | 183 → 0 |
| `deltoides_clavicular` | 502 de 1 453 | 4,4 mm | 85 → 0 |
| `esternocleidomastoideo` | 593 de 1 931 | 4,6 mm | 4 → 0 |
| `pectoral_mayor_esternocostal` | 481 de 1 611 | 1,5 mm | 1 → 0 |
| `trapecio_descendente` | 447 de 1 934 | 1,5 mm | 0 |
| `trapecio_transverso` | 437 de 1 494 | 1,4 mm | 0 |
| `triceps_lateral` | 193 de 1 136 | 1,6 mm | 5 → 0 |
| `triceps_largo` | 164 de 1 287 | 1,5 mm | 1 → 0 |
| `biceps_largo` | 151 de 721 | 1,4 mm | 0 |
| `biceps_corto` | 150 de 957 | 1,5 mm | 0 |
| `trapecio_ascendente` | 79 de 2 996 | 1,4 mm | 0 |
| `pectoral_mayor_clavicular` | 66 de 425 | 1,5 mm | 0 |
| `supraespinoso` | 44 de 717 | 9,1 mm | 42 → 0 |
| `pectoral_mayor_abdominal` | 39 de 756 | 1,2 mm | 0 |
| `dorsal_ancho` | 35 de 3 006 | 9,4 mm | 33 → 0 |
| `redondo_menor` | 24 de 763 | 9,5 mm | 20 → 0 |
| `braquial` | 23 de 516 | 1,4 mm | 0 |
| `infraespinoso` | 11 de 1 585 | 7,9 mm | 10 → 0 |

Por fuera, en total: **617 vértices antes, 0 después**, salvo 12 donde la fascia se inserta en un hueso (meterlos los
llevaría dentro de él). Los desplazamientos grandes (7–9,5 mm) son los de los bordes envueltos. Donde el músculo
envolvía el borde de la fascia, 245 triángulos (en 14 piezas, de unos 80 000) cambian de orientación al aplastarse;
en las capturas de la capa 3 (anterior, lateral, posterior y superior, antes y después) no se ven, y las manchas
rojas del deltoides y del brazo desaparecen.

### Pruebas

`tests/unit/hombro.mjs`, «bajo la fascia»: las fascias son las de la capa 3 y `BAJO`, todos los músculos y el
tendón; ningún vértice de músculo por fuera de la fascia (punto más cercano, hasta 8 mm, sin contar lo que queda más
allá de su borde ni los planos de corte) salvo, como mucho 20, donde meterlo lo llevaría dentro de un hueso (hoy 12);
más de 3 000 vértices a 1,5 mm bajo ella; y ningún músculo con más vértices dentro de un hueso que antes de este paso
(cifras medidas en el `.glb` del paso 2b, fijadas en la prueba). Con el `.glb` de antes falla (617 vértices por
fuera, y solo 959 a 1,5 mm bajo ella). Que nada atraviese la piel ni el tejido subcutáneo dibujados lo vigila la prueba del paso 2b, rehecho encima
del modelo nuevo; pasa sin cambios.

### Peso y lo demás

- **`hombro.glb`: 1,97 MB** (1 973 012 bytes; antes 1 974 340): no cambia en la práctica. Las mismas 151 piezas y
  25 zonas; el contrato de ids, igual (1.2.0).
- `hombro-puntos.json`: solo `espacio_escapulotoracico` se mueve 0,3 mm (del entorno, no de este paso: sale de la
  escápula y las costillas, que no cambian; ya pasaba en la comprobación del paso 2b).
- La vena cefálica va en Z-Anatomy casi entera bajo la fascia (1 148 vértices por dentro, 192 por fuera), en el surco
  deltopectoral; no se toca (la rodilla tampoco toca venas ni nervios).
- **La rodilla no cambia.** Se exportó en este entorno con el código de `main` (8a98f8b) y con el nuevo:
  **`rodilla.glb`, `rodilla-puntos.json` y `rodilla-inserciones.json` salen byte a byte iguales** (SHA-256 del `.glb`:
  c4144845…, el mismo que en la comprobación del paso 2; «Bajo la fascia: 4779 vértices movidos» en las dos). El
  `.glb` publicado de la rodilla no se ha tocado.

## Paso 3: el movimiento, primera tanda (2026-12-13; pendiente de revisión del usuario)

Hecho con las decisiones 8, 9 y 11, en este orden: el criterio y la herramienta de medir (decisión 11, antes de ningún
arreglo), las fuentes (decisión 9), el esqueleto y los pesos, el motor de la cadena y la primera elevación de la tanda (i)
(decisión 8), medido; un arreglo (el contacto escapulotorácico), medido otra vez. **Solo la elevación en el plano de la
escápula**: la flexión y la abducción coronal quedan pendientes, porque ninguna fuente leída da sus cifras por ángulo en
una tabla (abajo, «Pendiente»). La rodilla no cambia (abajo).

### Fuentes (decisión 9: in vivo primero, OpenSim solo para comparar)

La búsqueda y la lectura las hicieron dos subagentes; las dos tablas que se usan las volví a leer yo en el XML de PMC
(`eutils.ncbi.nlm.nih.gov`, texto completo). Europe PMC, SimTK y las webs de los editores no están permitidos en la red de
la sesión.

| Fuente | Qué es | Leído | Para qué |
|---|---|---|---|
| **Kai 2016** (J Phys Ther Sci 28(6):1876–1882, doi 10.1589/jpts.28.1876, PMC4932079) | 27 varones sanos, sensores electromagnéticos de superficie, puntos de la ISB palpados; escápula respecto al tórax (YXZ) cada 10° de elevación humerotorácica de 20 a 120°, en el plano de la escápula (30° por delante del coronal) | Entero (XML); tabla 1 transcrita y comprobada | **El ritmo de la escápula del movimiento** (en `data/referencias.js`). Licencia del artículo CC BY-NC-ND 4.0: se usan sus cifras, citadas |
| **Kolz 2021** (J Biomech 117:110266, doi 10.1016/j.jbiomech.2021.110266, PMC7924070) | Fluoroscopia biplana, hombro derecho, plano escapular de 30° | Entero (XML); tabla 1 comprobada | Comparar (en el registro): escápula de principio a fin del movimiento, rotación lateral −14 → 32°, basculación −8 → −3°; por ángulo solo en figuras. Sus datos por sujeto están en Zenodo (CC BY 4.0), sin descargar |
| Ludewig 2009 (JBJS 91(2):378–389, doi 10.2106/JBJS.G.01483, PMC2657311) | Pins óseos, 12 sujetos, tres planos | Parcial (PMC no da el XML; resumen por WebFetch): tabla I de reposo y cifras sueltas del texto | **No da tablas por ángulo** (figura 5). Sería la fuente de la flexión, la abducción y la clavícula |
| Lawrence 2014, partes 1 y 2 (JOSPT 44(9), doi 10.2519/jospt.2014.5339 y .5556) | Los mismos sujetos que Ludewig 2009 | Parte 1 entera (XML), parte 2 por WebFetch | Confirma método y reposo; las cifras por ángulo están en figuras y en un suplemento que no se pudo descargar |
| Massimini 2012 (J Orthop Surg Res 7:29, doi 10.1186/1749-799X-7-29) | Traslación de la cabeza, RM + fluoroscopia doble, 5 hombros, abducción coronal a 0, 45 y 90° | Entero (subagente) | Para la fase iv: solo tres ángulos y en el texto (la curva, en figuras) |
| Seth 2016 (PLoS One 11(1):e0141028, doi 10.1371/journal.pone.0141028) | Modelo de OpenSim escapulotorácico (elipsoide, 4 GDL) | Entero (subagente) | Solo para comparar: no trae tablas ni ecuaciones del ritmo; su único número es un pico de 27° de rotación superior en la flexión máxima. La licencia del modelo (SimTK) no se pudo leer |
| McClure 2001, Kozono 2017/2018, Kwon 2021, Graichen 2000, Sahara 2007 | — | Resúmenes o texto sin tablas | Nada se usa |

### El criterio de «suficientemente bueno» (decisión 11; escrito antes del primer arreglo)

`tools/modelo-3d/criterio-hombro.mjs`; una prueba unitaria fija sus topes (no se suben para que pase: se arregla, o se
documenta el límite y lo aprueba el usuario). Dos mitades:

- **Tiene que estar bien:** cada movimiento del hombro en todo su rango con fuente (hoy, 14–120° en el plano de la
  escápula), en la vista de entrada (capa 3) y con piel, desde 12 direcciones.
- **Se acepta como límite** (se mide y se informa, sin tope): lo que no se ve en esas vistas (cruces de músculos por
  dentro, triángulos vueltos de los músculos), piezas aisladas, y lo que la fuente no da (rotación axial, traslación de
  la cabeza, el giro de la clavícula).

Los topes son los del cierre de la rodilla, la articulación que el usuario dio por buena, en la banda de ángulo
equivalente: cero en «hueso o cartílago dentro de otro» y en «la escápula en el tórax»; la cabeza a no más de 1 mm más
de la glenoides que en reposo; cápsula, ligamentos, rodete y discos dentro de un hueso, 6 vértices y 2 mm; una pieza
por delante de su fascia 90 mm² hasta 90° y 280 hasta 120°; todo lo que asoma por la fascia 130/690/850/1270 mm² (hasta
30/60/90/120°); pieza honda a la vista 85 mm²; cara de dentro 5/30 mm²; otra cosa por delante de la piel 2/10/35 mm²;
triángulos vueltos de la piel 5/35/180/290; «pegado al hueso» 8 %; la pose de la herramienta igual a la del visor
(0,05 mm).

### La herramienta de medir (`tools/modelo-3d/medir-hombro.mjs`)

Poses de tres grados de libertad (`movimiento@elevación/plano/rotación`; el plano y la rotación axial, solo para medir).
La pose sale del motor del visor (`girosHombro`) y la piel lineal se aplica en Node con los pesos del `.glb` publicado;
`--visor` lee vértices ya posados del visor real y compara (a 120°: 803 vértices de 8 piezas, **0,000 mm** de
diferencia). Mide contra el reposo (lo que ya trae el modelo no cuenta): hueso o cartílago dentro de otro (cm², rejillas
de 1 mm; 0,5 mm en los cartílagos articulares), hueco cabeza–glenoides, cada blando dentro de un hueso (vértices nuevos y
mm), triángulos vueltos, y en 12 vistas con rayos paralelos de 1,5 mm lo que asoma por la fascia (a menos de 15 mm de
ella), lo hondo a la vista, la cara de dentro y lo que asoma por la piel (a menos de 30 mm), **sin contar lo que se ve por
las tapas de los cortes del recorte** (el brazo apunta a la cámara en muchas vistas y se le ve la sección); «pegado al
hueso». 30 s las cinco poses.

### Esqueleto y pesos (`tools/modelo-3d/hombro-esqueleto.mjs`)

- **Puntos** (`modelos/hombro-esqueleto.json`, con el SHA-256 del `.glb`; no son zonas ni entran en el contrato de ids):
  centro de la cabeza (esfera ajustada a su cartílago: radio 21,8 mm), eje del húmero, centros de la esternoclavicular y
  la acromioclavicular (sus discos), y los puntos de la ISB: AA, TS, AI, IJ, PX (lo más bajo del cuerpo del esternón),
  C7 y T8. Medidos en las mallas, no de una fuente.
- **Reposo del modelo** en los ángulos de la ISB (del modelo, un sujeto): elevación humerotorácica 14,0°; escápula,
  rotación interna 14,4°, rotación superior 16,5°, basculación anterior 9,6°; clavícula, retracción 33,9°, elevación
  6,5°. Por eso se usa el **cambio** que da la fuente, no su postura (Kai 2016 a 20°: 21,9 / 3,7 / 3,7 anterior).
- **Esqueleto:** `seg_torax` (raíz, quieto), `seg_clavicula`, `seg_escapula`, `seg_humero` y 12 intermedios (`a_b_pct`:
  tórax–clavícula, tórax–escápula y clavícula–escápula al 50 %; tórax–húmero, clavícula–húmero y escápula–húmero al 25,
  50 y 75 %), todos en el origen. Los huesos y lo que va entero con ellos (cartílagos, rodete, coracoacromial…) cuelgan
  de su hueso sin piel; el tórax no se mueve.
- **Pesos:** el método de la rodilla (paso 6c de `exportar.py`) en Node: por distancia a los cuatro segmentos (potencia 3,
  banda 40 mm), suavizado en el espacio (gaussiana de 22 mm en una rejilla de 3 mm) salvo lo pegado al hueso (2–10 mm),
  **un solo campo** para músculos, fascias, piel y subcutáneo (lección 6); cada vértice, en sus dos segmentos de más peso,
  pasados a su cadena de intermedios. «Pegado al hueso»: 0,82 % (147 de 18 011 vértices).

### El movimiento (`data/movimientos3d.js`, `hombro`)

`elevacion_plano_escapular`, de 14° (el reposo del modelo) a 120° (lo último que mide la fuente; no se extrapola). El
valor es la elevación humerotorácica. La escápula gira lo que dice Kai 2016 (tabla 1, elevación activa sin carga)
alrededor de la acromioclavicular; el húmero, alrededor del centro de su cabeza, que sigue a la glenoides; la clavícula,
alrededor de la esternoclavicular. **Sin cifra propia** (rotulado en la nota): de 14 a 20° la escápula no se mueve (la
tabla empieza en 20°); el húmero no añade rotación axial y su cabeza no se traslada (fase iv).

**Arreglo 1: el contacto escapulotorácico.** Ninguna fuente leída da el giro de la clavícula por ángulo en una tabla, y con
la clavícula quieta la escápula se metía en las costillas: 13,4 cm² a 60° y 23,7 a 90°. `hombro-contacto.mjs` calcula, en
cada ángulo de la tabla, el menor giro de la clavícula (retracción y elevación, mismo peso) con el que la escápula queda a
2 mm o más del tórax y la clavícula no baja de 2 mm de la 1.ª costilla (en reposo, 3,7 y 3,0 mm). Es una cifra del
modelo, como `separa` de los tests de la rodilla, rotulada en `hombro.contacto`. Sale: 0 hasta 30°, 5° y 4,75° a 60°,
11,5° y 12,25° a 80°. **Desde 90° no hay giro de hasta 40° que la saque**: se queda el de 80° y la escápula entra en el
tórax (límite). Para comparar, el texto de Ludewig 2009 (sin verificar) habla de unos 16° de retracción y 6° de elevación
de la esternoclavicular en todo el recorrido. Lo que empeora: la acromioclavicular (0,5–1,9 cm² de clavícula y escápula
una dentro de otra, por girar las dos), la cara de dentro a 120° (430 → 554 mm²), lo que asoma por la fascia a 90° y los triángulos vueltos de la piel a 60°.

### Resultados del criterio (medición completa, antes → después del arreglo 1)

| Regla (tope) | 30° | 60° | 90° | 120° |
|---|---|---|---|---|
| Hueso o cartílago en otro, cm² (0) | 0 | 13,4 → **0,5** ✗ | 23,7 → **3,9** ✗ | 19,8 → **22,3** ✗ |
| Cabeza separada de la glenoides, mm (1) | 0,5 | 0,3 | 0,05 | 0 |
| Cápsula/ligamento en hueso, vértices (6) · mm (2) | 17 · 4 ✗ | 45 · 4 ✗ | 97 · 5 ✗ | 144 · 6 ✗ |
| Una pieza por delante de su fascia, mm² (90; 280 a 120°) | 95 ✗ | 259 → 236 ✗ | 367 → 594 ✗ | 529 → 785 ✗ |
| Todo lo que asoma por la fascia, mm² (130 / 690 / 850 / 1270) | 568 ✗ | 2578 → 2218 ✗ | 4916 → 5249 ✗ | 7683 → 7563 ✗ |
| Pieza honda a la vista, mm² (85) | 983 ✗ | 2324 → 2185 ✗ | 3357 → 3215 ✗ | 4091 → 4140 ✗ |
| Cara de dentro a la vista, mm² (5; 30 a 120°) | 18 ✗ | 74 → 43 ✗ | 263 → 119 ✗ | 430 → 554 ✗ |
| Otra cosa por delante de la piel, mm² (2 / 10 / 35) | 515 ✗ | 1523 → 848 ✗ | 2189 → 1836 ✗ | 2457 → 2313 ✗ |
| Piel: triángulos vueltos (5 / 35 / 180 / 290) | 19 ✗ | 48 → 95 ✗ | 89 → 145 | 374 → 182 |
| «Pegado al hueso», % (8) | 0,82 | 0,82 | 0,82 | 0,82 |
| Pose de la herramienta = visor, mm (0,05) | 0 | 0 | 0 | 0 |

**El criterio no se cumple**, y no se ha subido ningún tope. Dónde está lo peor (detalle en el informe de la medición):

- **La escápula en el tórax desde 90°** (3,9 cm² a 90°, 22,3 a 120°): con el ritmo de Kai 2016 sobre los huesos de este
  sujeto, el borde medial entra en las costillas 5–7, y ningún giro de la clavícula de hasta 40° lo evita.
- **Cápsula glenohumeral en la escápula** (hasta 144 vértices y 6 mm a 120°), deltoides y supraespinoso en el húmero, bursas
  subacromial y subdeltoidea en el acromion: la piel lineal no sirve para lo que envuelve la cabeza (lección 7 de la rodilla:
  formas por ángulo calculadas fuera del visor).
- **Asoma por la fascia** sobre todo el pectoral mayor (porción clavicular) y el deltoides clavicular; **por la piel**, el dorsal
  ancho en la axila y el subcutáneo: el pliegue de la axila, que la técnica lineal no hace.
- **«Pieza honda a la vista»** no mide bien en el hombro: al separar el brazo se destapa de verdad la pared del tórax
  (serrato, fascia clavipectoral, capa 6). Contando solo las capas 7–9 (fila sin tope, que solo informa): 70–330 mm².
  Cambiar la regla es una decisión del usuario.

### Datos, visor, pruebas y peso

- `data/movimientos3d.js`: `MOVIMIENTOS_3D.hombro`; `data/referencias.js`: Kai 2016 y Kolz 2021; `data/modelo3d.js`:
  `esqueleto` del hombro. El contrato de ids no cambia (1.2.0).
- Motor (`lib/movimiento3d.js`): `girosHombro()`, `transformacionesHombro()` (con `plano`, `rotacion` y `clavicula` solo
  para medir), los marcos de la ISB, `contactoClavicula()` y `problemasHombro()`; `poseHuesos()` y `problemasMovimiento()`
  llaman a la rama del hombro si el movimiento lleva `hombro`. Visor: cuatro cambios pequeños (`docs/modelo-y-visor.md`,
  «Hombro, paso 3»).
- Pruebas: `tests/unit/hombro-movimiento.mjs` (puntos y su SHA; esqueleto y pesos; el movimiento frente a la tabla de Kai
  2016: cadena unida, elevación pedida a 0,05°, escápula a 0,01°; el contacto hasta 80° y el límite a 120°; los topes del
  criterio); el smoke entra en el movimiento del hombro, llega a 120° y sale.
- **`hombro.glb`: 2,25 MB** (antes 1,97): los pesos de la piel virtual. La prueba avisa desde 2,3 MB. Decisión 10 (un
  `.glb` o dos) sigue siendo del usuario, y la medida en un móvil modesto (0.6), pendiente.

**La rodilla no cambia:** `rodilla.glb` y sus JSON no se han tocado (`git diff` vacío en ellos); el motor de la rodilla va
por el mismo camino (la rama nueva solo se toma con `hombro`), y las unitarias y el smoke de la rodilla pasan igual.

### Pendiente del paso 3 (explícito)

1. **Flexión y abducción coronal** (tanda i): faltan cifras por ángulo. Opciones para el usuario: permitir Europe PMC
   (`ebi.ac.uk`) para leer Ludewig 2009 entero o el suplemento de Lawrence 2014; descargar los datos de Kolz 2021 de
   Zenodo (solo plano escapular); o digitalizar las figuras de Ludewig 2009 (cifra leída de una figura, rotulada así).
2. **La escápula en el tórax desde 90°** y la cápsula, el deltoides y las bursas en el hueso: formas por ángulo calculadas
   fuera del visor (como cruzados, colateral y meniscos de la rodilla) y, para la escápula, el deslizamiento sobre el tórax
   (un contacto que también mueva la escápula, no solo la clavícula).
3. La axila (dorsal ancho y piel): pesos o formas por ángulo.
4. Regla «pieza honda a la vista» para el hombro (decisión del usuario).
5. Tandas ii (rotaciones), iii (aducción horizontal, mano a la espalda) y iv (traslación de la cabeza, con Massimini
   2012 como única cifra leída, y la lesión de h8); los tests; los ligamentos con inserciones; los tendones que envuelven
   la cabeza; el contacto del cartílago en movimiento por encima de 120°.
6. La rodilla con el motor no bisagra (rodadura): sigue aparcada.
7. **Pendiente: estiramiento muscular desde OpenSim** (petición del usuario, 2026-12-13; sin implementar). Calcular el
   estiramiento de cada músculo durante el movimiento con un modelo musculoesquelético de OpenSim (en el hombro, el
   toracoescapular de Seth 2016/2019) y colorearlo en el visor como los ligamentos. Como longitud musculotendinosa
   normalizada respecto a una postura de referencia, no en mm absolutos (los huesos no son los suyos). Antes de usarlo,
   comprobar la licencia del modelo (SimTK; en el paso 3 no se pudo leer: la red de la sesión no llega a simtk.org) y, con
   la decisión 9, que su cinemática no sustituya a la in vivo. Sin cifras todavía.

## Paso 3b: la elevación arreglada (2026-12-13; pendiente de revisión del usuario)

### Decisiones del usuario (2026-12-13), sobre los pendientes del paso 3

1. **Cifras de la flexión y la abducción:** los datos crudos in vivo de Kolz 2021 desde Zenodo (la red de la sesión ya
   permite zenodo.org), comprobando antes la licencia del depósito y citándolo.
2. **La escápula en el tórax desde 90°:** atacarla ya, con un deslizamiento escapulotorácico (la restricción
   escapulotorácica, punto 4 de la sección 5.3).
3. **«Pieza honda a la vista»:** contar solo las capas 7–9 (la capa 6 se destapa de verdad al elevar). Cambia la regla, no
   se suben umbrales.
4. **Peso (decisión 10):** un solo `.glb` por ahora; medir en un móvil modesto cuando el movimiento esté cerrado.
5. **Orden:** primero arreglar la elevación (escápula en el tórax, cápsula en la escápula, axila y dorsal ancho asomando
   por la fascia y la piel) y luego, si da, flexión y abducción con Kolz. Las rotaciones, después, en otro paso.

Reglas que siguen valiendo: el criterio se mide antes y después de cada arreglo; ningún tope se sube; ninguna cifra clínica
o cinemática sin fuente leída (lo que calcula el modelo va rotulado así); la rodilla no cambia.

### Kolz 2021 en Zenodo: lo que hay (y lo que no)

La búsqueda, la descarga y la lectura las hizo un subagente; el cálculo que se usa lo rehíce yo con
`tools/modelo-3d/kolz2021-axial.py` (da las mismas cifras).

- **Depósito:** Kolz CW, Sulkar HS, Aliaj K, Tashjian RZ, Chalmers PN, Qiu Y, Zhang Y, Foreman KB, Anderson AE, Henninger HB,
  «Age-related humerothoracic, scapulothoracic, and glenohumeral kinematics during elevation and rotation motions», Zenodo,
  doi 10.5281/zenodo.4289456 (2020-11-25), citado en la declaración de datos del artículo (PMC7924070). **Licencia: CC BY
  4.0** (campo `license` del registro: `cc-by-4.0`). Atribución en `modelos/LICENCIA.txt`; los datos no se copian al repo.
- **Contenido:** 20 sujetos sanos, hombro derecho (10 de 22–33 años y 10 de 47–66), un ensayo por actividad; por fotograma,
  posición y cuaternión de la escápula y el húmero, y sus puntos óseos. Actividades: **abducción en el plano de la escápula**
  (SA), reposo y rotaciones con el brazo abajo. **No hay flexión, ni abducción coronal, ni clavícula.**
- **Consecuencia para la decisión 1:** con Kolz no se pueden hacer la flexión ni la abducción coronal. Siguen pendientes
  (abajo, decisión para el usuario).
- **Lo que sí se usa:** la **rotación axial humerotorácica** en SA, que faltaba en el paso 3 («sin cifra propia»): tercer
  ángulo de X-Z'-Y'' (la secuencia del artículo, Fig. 2), externa +, media de los 20 sujetos en la fase de subida a cada 10°
  de elevación (ISB) de 30 a 120° (los 20 cubren de 30 a 140°): 18,4 · 22,4 · 26,6 · 31,7 · 36,9 · 41,4 · 45,5 · 49,4 ·
  53,9 · 58,9° (DE 11–14°).
- **Lo que no dicen ni el artículo ni el README** (inferido y comprobado con los datos): el marco de los cuaterniones (x
  medial, y arriba, z delante). Con él, el húmero en reposo queda alineado con el tórax, la elevación de reposo sale 14° y la
  rotación externa crece al elevar, como dice el texto. Su escápula usa el centro de la glenoides, no el ángulo acromial: no
  es la de la ISB, y por eso **no** se usa en lugar de Kai 2016 (solo se compara).

### Arreglo 1: el deslizamiento escapulotorácico (`tools/modelo-3d/hombro-contacto.mjs`)

**Por qué no bastaba la clavícula** (medido con la holgura de `hombro-contacto.mjs`, barriendo giros): con el ritmo de Kai 2016 sobre los
huesos de este sujeto, el borde medial de la escápula entra en las costillas 5–7. Ningún giro de la clavícula hacia atrás y
arriba de hasta 60° la saca desde 90°; solo una **protracción** de 35–50°, contraria a lo que se describe in vivo. Hay que
tocar también la escápula.

**Qué es:** una cinemática inversa con contacto (como la de OpenSim con su elipsoide, pero contra las costillas del modelo).
En cada ángulo de la tabla de Kai 2016 se busca la postura **más cercana a la de la fuente** con la que la escápula queda a 2
mm o más de los huesos del tórax, la clavícula no se acerca a ellos más que en reposo (ni a menos de 2 mm) y la
acromioclavicular no se mete una en otra. Variables: el giro de la clavícula (retracción, elevación y **rotación posterior**,
solo en su sentido, ≥ 0), el desvío de la escápula respecto a Kai 2016 (rotación interna, superior y basculación) y la
separación de la acromioclavicular a lo largo de la clavícula (la menor que basta). Coste: cuadrados del desvío de la
escápula + 0,1 × los de la clavícula + 10 × los de la separación (mm) + 0,2 × el cambio respecto al ángulo anterior (para que
no salte). Es decir: la fuente manda y lo que no tiene fuente (la clavícula) se mueve antes. Búsqueda por patrones (de 8 a
0,25°) desde varios arranques. Todo es **cifra del modelo**, rotulada en `hombro.deslizamiento` (data/movimientos3d.js).

| Elevación (°) | 40 | 50 | 60 | 70 | 80 | 90 | 100 | 110 | 120 |
|---|---|---|---|---|---|---|---|---|---|
| Clavícula: retracción · elevación · rotación posterior | 1 · 0 · 0,5 | 0,25 · 0,5 · 4,5 | 3,5 · 3,25 · 5,75 | 6,5 · 5,5 · 13,5 | 7,5 · 7,75 · 15,25 | 0 · 6,75 · 10,25 | 0 · 7,75 · 22 | 0 · 4,75 · 24 | 0 · 3,25 · 29,75 |
| Escápula, desvío de Kai 2016: rot. interna · rot. superior · basc. posterior | 0,75 · 0 · 0 | 4 · 0 · 0 | 0,75 · 0 · −1,75 | 0 · −0,5 · −2 | 0 · 0 · −4 | 5 · 4,75 · −5,25 | 5 · 10,25 · −3,25 | 5 · 10,25 · −3,25 | 4,5 · 10,25 · −3 |
| Separación de la acromioclavicular (mm) | 0 | 0,1 | 0,6 | 0,2 | 0,8 | 1,9 | 1,5 | 2 | 1,5 |

(De 14 a 30°, casi nada: 1,5° de retracción y 0,3 mm a 20°.) **Lo que cuesta:** desde 90° la escápula se aparta de Kai 2016
hasta 12° del todo (sobre todo +10° de rotación superior y 5° de rotación interna, y 3–5° menos de basculación posterior); la
retracción de la clavícula vuelve a 0 desde 90° (sube la elevación y la rotación posterior). La separación de la
acromioclavicular (hasta 2 mm) no se ve. Es un arreglo del modelo, no del ritmo: con otro sujeto (otros huesos) saldría otro.

**Medido:** escápula–tórax 22,3 → **0 cm²** a 120° (3,9 → 0 a 90°) y clavícula–escápula 1,9 → **0**; entre dos ángulos de la
tabla (interpolado) nada entra (holgura ≥ 0 cada 5°, la prueba lo vigila). `--comprobar` verifica que la tabla de los datos es
la calculada.

### La rotación axial del húmero (Kolz 2021)

El motor ya giraba el húmero alrededor de un eje fijo; ese giro plano produce por sí solo casi la misma rotación axial
X-Z'-Y'' que mide Kolz 2021 (≈ 40° de 30 a 120°). Ahora el motor (`axialHumero()` en `lib/movimiento3d.js`) añade lo justo para
que el cambio desde 30° sea el de la tabla: −1,8 a +2,2°. **No despeja el troquíter**, que roza el acromion desde ~75° (abajo):
haría falta 30–40° más de rotación externa, que la fuente no da. Queda como límite medido (la traslación de la cabeza, fase
iv, es la otra explicación posible; sin fuente).

### Arreglo 2: formas por ángulo (`tools/modelo-3d/hombro-formas.mjs`; la lección 7 de la rodilla)

Cada 10° de 20 a 120°, con la pose del motor y la piel lineal del `.glb`, se calcula un desplazamiento por vértice que se
suma en reposo (antes de la piel lineal, como las formas de `envolventes.mjs`); el visor mezcla las dos más cercanas:

1. **Fuera del hueso:** cada vértice de una pieza con piel que entra en un hueso (y en reposo no estaba dentro) sale a su
   superficie + 0,5 mm. Es lo que arregla la cápsula glenohumeral junto a la glenoides, las bursas subacromial y
   subdeltoidea y el deltoides y el supraespinoso en el acromion.
2. **Bajo la fascia:** las cuatro fascias de la capa 3 salen por encima de los músculos y tendones que asoman (rayo por su
   normal hasta 15 mm, 1,5 mm de margen, la cifra del paso 2c); lo que ya asomaba en reposo no cuenta.
3. Cada desplazamiento se reparte a los vecinos (6 vueltas, sin bajar de lo pedido) para que no haya picos.

47 piezas llevan formas (11 cada una, «elevacion_plano_escapular_<ángulo>»). Lo que **no** funcionó, probado y medido:
empujar la piel y el subcutáneo hacia fuera por su normal (en la axila sus triángulos se dan la vuelta y la normal apunta
hacia dentro: el doble de triángulos vueltos y lo de la piel igual) y meter lo de dentro bajo la piel (en el pliegue, el
vértice de piel más cercano es el del otro lado: devolvía la cápsula al hueso). Pesos de «puente» para la cápsula (por
distancia relativa a escápula y húmero) tampoco: el fallo era geométrico, no de pesos.

**La axila sigue igual** (el dorsal ancho por la piel, 2 290 mm² a 120°, y el subcutáneo): es un pliegue piel con piel que ni
la piel lineal ni estas formas hacen. Pide simular el contacto de los blandos (Blender) o esculpir la forma a mano; lo dejo
como límite y decisión.

### Criterio: antes (paso 3, PR #7) → después (paso 3b)

Medido con `medir-hombro.mjs --visor` (pose de la herramienta = visor real: 0 mm en 803 vértices a 120°, con las formas). La
regla «pieza honda» ya es la nueva (capas 7–9); la de antes (5–9) sigue en la tabla, sin tope, para comparar.

| Regla (tope) | 30° | 60° | 90° | 120° |
|---|---|---|---|---|
| Hueso o cartílago en otro, cm² (0) | 0 → 0 | 0,51 → **0** | 3,94 → **1,14** ✗ | 22,26 → **2,18** ✗ |
| … de ello, escápula–tórax · clavícula–escápula | 0 | 0 · 0,51 → 0 · 0 | 3,94 · 1,61 → **0 · 0** | 22,26 · 1,87 → **0 · 0** |
| … de ello, húmero–escápula (troquíter–acromion; ya estaba) | 0 | 0 | 1,43 → 1,14 | 2,11 → 2,18 |
| Cabeza separada de la glenoides, mm (1) | 0,54 | 0,33 → 0,29 | 0,05 | 0 |
| Cápsula/ligamento en hueso, vértices (6) | 17 ✗ | 45 → **15** ✗ | 97 → **11** ✗ | 144 → **17** ✗ |
| … mm (2) | 4 → **2** | 4 → 3 ✗ | 5 → 3 ✗ | 6 → 4 ✗ |
| Una pieza por delante de su fascia, mm² (90; 280) | 94,5 → **83,3** | 236 → 241 ✗ | 594 → **317** ✗ | 785 → **347** ✗ |
| Todo lo que asoma por la fascia, mm² (130/690/850/1270) | 568 → **383** ✗ | 2 218 → **1 028** ✗ | 5 249 → **1 559** ✗ | 7 563 → **2 488** ✗ |
| Pieza honda (capas 7–9) a la vista, mm² (85) | 74 → 74 | 158 → 169 ✗ | 232 → 218 ✗ | 329 → 288 ✗ |
| … la regla de antes (capas 5–9), sin tope | 983 → 961 | 2 185 → 2 250 | 3 215 → 3 629 | 4 140 → 4 358 |
| Cara de dentro a la vista, mm² (5; 30) | 18 ✗ | 43 ✗ | 119 → 162 ✗ | 554 → 529 ✗ |
| Otra cosa por delante de la piel, mm² (2/10/35) | 515 → **194** ✗ | 848 → 810 ✗ | 1 836 → 1 944 ✗ | 2 313 → 2 291 ✗ |
| Piel: triángulos vueltos (5/35/180/290) | 19 ✗ | 95 → **66** ✗ | 145 → **88** | 182 → **423** ✗ |
| «Pegado al hueso», % (8) | 0,82 | 0,82 | 0,82 | 0,82 |
| Pose de la herramienta = visor, mm (0,05) | 0 | 0 | 0 | 0 |

Entre ángulos (45, 75, 105 y 115°, con las formas interpoladas): lo mismo, sin picos (escápula–tórax 0; troquíter 0,13 cm² a
75°, 1,7 a 105° y 2,1 a 115°).

**El criterio sigue sin cumplirse** y no se ha subido ningún tope. Lo que queda, por orden:

- **Troquíter bajo el acromion** desde ~75° (hasta 2,2 cm²): ni la rotación axial de Kolz ni el deslizamiento lo quitan.
- **La axila:** el dorsal ancho por la piel y el subcutáneo; y los triángulos vueltos de la piel a 120° (182 → 423: suben por
  las formas de «fuera del hueso» de la piel, que la sacan del húmero donde se metía hasta 9 mm).
- **Lo que asoma por la fascia** baja a un tercio, pero sigue por encima: sobre todo el dorsal ancho por la fascia braquial en
  la axila y el pectoral mayor clavicular.
- **Cápsula y ligamentos en el hueso:** 11–17 vértices, 3–4 mm; el peor ya es el **rodete** contra la cabeza (rígido con la
  escápula: las formas no lo tocan) y el disco acromioclavicular.
- **Cara de dentro:** el dorsal ancho, retorcido en la axila (la misma causa que la piel).

### Datos, visor, pruebas, peso y la rodilla

- `data/movimientos3d.js`: `hombro.deslizamiento` (sustituye a `contacto`) y `hombro.rotacionAxial` (Kolz 2021);
  `data/referencias.js`: Kolz 2021 da ahora una cifra al motor; `modelos/LICENCIA.txt`: atribución de los datos (CC BY 4.0).
- Motor: `deslizamientoHombro()`, `COLUMNAS_DESLIZAMIENTO`, `axialHumero()` y la separación de la acromioclavicular en
  `transformacionesHombro()` (la opción para medir `clavicula` pasa a ser `deslizamiento`). Visor: mezcla las formas del
  hombro al mover (`docs/modelo-y-visor.md`, «Hombro, paso 3b»). `lib/modelo3d.js`: `pesosFormasHombro()`.
- Criterio: `hondoPieza` cuenta las capas 7–9 (decisión 3); la de antes, `hondo59Pieza`, sin tope. Ningún tope cambia.
- Herramientas nuevas: `hombro-formas.mjs` (en el exportador, tras el esqueleto; con `--json` escribe su huella en
  `modelos/hombro-esqueleto.json`), `kolz2021-axial.py`, `capturas-hombro.mjs` (capturas del visor real para la revisión).
  `medir-hombro.mjs` aplica las formas (`--sin-formas` para el antes) y `--sin-contacto` quita el deslizamiento.
- Pruebas (`tests/unit/hombro-movimiento.mjs`): el deslizamiento (holgura en cada ángulo de la tabla y nada dentro cada 5°,
  acromioclavicular, desvío acotado), la rotación axial frente a la tabla, la acromioclavicular separada lo que dice la
  tabla, la escápula = Kai 2016 + desvío, y las formas hechas con el movimiento de ahora (huella).
- **`hombro.glb`: 2,85 MB** (antes 2,25): las formas. Un solo `.glb` (decisión 4); la medida en un móvil modesto, al cerrar el
  movimiento. La prueba avisa desde 2,9 MB.
- **La rodilla no cambia:** `rodilla.glb` y sus JSON sin tocar (`git diff` vacío); el motor de la rodilla va por el mismo
  camino; el visor solo mezcla formas de hombro en mallas cuyos nombres de forma no son los de la rodilla; las unitarias (90)
  y el smoke de la rodilla pasan.

### Pendiente y decisiones para el usuario

1. **Flexión y abducción coronal:** Kolz 2021 en Zenodo no las trae. Opciones: permitir Europe PMC (`ebi.ac.uk`) para leer
   Ludewig 2009 entero o el suplemento de Lawrence 2014; otro depósito de datos crudos (por buscar); o leer las figuras de
   Ludewig 2009 (cifra leída de una figura, rotulada así).
2. **¿Se acepta el desvío de Kai 2016 del deslizamiento** (hasta 12° desde 90°, sobre todo rotación superior) como precio de
   que la escápula no entre en el tórax de este sujeto? Alternativa: limitar el rango con fuente a 80° (lección 11: no se
   recorta para tapar; lo decides tú).
3. **El troquíter bajo el acromion:** ¿límite aceptado hasta tener fuente de la traslación de la cabeza (fase iv)?
4. **La axila:** ¿simular el contacto piel con piel en Blender (horneado en formas por ángulo) o aceptar el límite por ahora?
5. **Kolz 2021 para ampliar el plano de la escápula hasta 140°** (sus 20 sujetos llegan): la escápula seguiría siendo de Kai
   2016 hasta 120°; más allá haría falta otra fuente de la escápula o usar la de Kolz (que no es ISB).

## Paso 3c: flexión y abducción coronal (2026-12-13; pendiente de revisión del usuario)

### Decisiones del usuario (2026-12-13), sobre los pendientes del paso 3b

1. **Flexión y abducción coronal:** leer Ludewig 2009 y el suplemento de Lawrence 2014 desde Europe PMC. Si las cifras por
   ángulo solo están en figuras y no hay tabla ni suplemento numérico, no se leen de las figuras: se para y se pregunta.
2. **El desvío respecto a Kai 2016 del deslizamiento** (hasta 12° desde 90°) **se acepta**, rotulado como cifra del modelo; el
   rango no se recorta.
3. **El troquíter bajo el acromion desde ~75°** queda como **límite aceptado** hasta tener fuente de la traslación de la cabeza
   (fase iv).
4. **La axila** queda como **límite** por ahora; se retoma al cerrar el movimiento.
5. **El plano de la escápula no se amplía** más allá de 120° sin fuente de la escápula.
6. **Peso:** 2,85 MB aceptado por ahora; medir en un móvil modesto al cerrar las elevaciones; si pesa demasiado, cargar las
   formas aparte.

### Ludewig 2009 y Lawrence 2014: lo que se pudo leer (decisión 1)

La búsqueda la hicieron dos subagentes; lo de Lawrence 2014 lo comprobé yo en el XML de PMC (eutils).

- **Ludewig 2009** (JBJS 91(2):378–389, PMC2657311): no se pudo leer. Europe PMC no lo tiene en acceso abierto
  (`fullTextXML` da 500 y los suplementos, «not open access»); europepmc.org da 403; pmc.ncbi.nlm.nih.gov (HTML y PDF)
  devuelve una verificación reCAPTCHA; el XML de eutils dice que el editor no permite el texto completo. Solo el resumen (12
  sujetos con pines; rotación posterior de la clavícula de 31° y basculación posterior de la acromioclavicular de 19°, de media).
  PMC marca que tiene suplemento, sin poder verlo. © JBJS, no CC.
- **Lawrence 2014, partes 1 y 2** (JOSPT 44(9); PMC4684907 y PMC4684908, manuscritos NIH, «fair use», no CC): texto completo
  leído. Sus tablas son de datos demográficos y de la postura de reposo; **las cifras por ángulo (30–120°, cada 5°) solo están
  en figuras** (figuras 1–3 y Appendix Figures 2–7). El suplemento (un PDF, NIHMS742969-supplement-supplement_1.pdf) está tras
  la misma verificación; según el texto, sus tablas son de fiabilidad (ICC) y de patrones por sujeto («descriptive
  classifications of trends»), no medias por ángulo. La parte 2 no tiene suplemento en PMC.
- **No se ha leído ninguna cifra de una figura.** Se paró y se preguntó; el usuario eligió buscar otra fuente in vivo en acceso
  abierto con tabla o datos crudos por ángulo (abajo).

### La fuente: los datos crudos de Henninger 2025 (Zenodo)

La búsqueda la hicieron dos subagentes (uno en Europe PMC, unos 640 candidatos; otro en Zenodo); el registro, la licencia, el
README y los datos los comprobé yo, y el cálculo es mío (`tools/modelo-3d/henninger-ritmo.py`).

- **Depósito:** Henninger HB, «Shoulder kinematics derived from radiographic and optical motion analysis» (v1.2), Zenodo,
  doi 10.5281/zenodo.17632996 (2025-11-17). **Licencia CC BY 4.0** (campo `license` del registro: `cc-by-4.0`); atribución en
  `modelos/LICENCIA.txt`; los datos no se copian al repo. Es la versión corregida (sincronía de la fluoroscopia con el Vicon y
  colisiones cerca de 90°) del depósito de Aliaj y cols. (10.5281/zenodo.7542486), del mismo laboratorio que Kolz 2021.
- **Qué trae:** los mismos 20 sujetos sanos de Kolz 2021 (10 de 22–33 años y 10 de 47–66), hombro derecho, sentados;
  fluoroscopia biplana a 100 Hz con modelos de TC. Por sujeto y actividad, un ensayo con la posición por fotograma (mm) de los
  puntos de la escápula (GC, TS, IA, PLA, AC), del húmero (HHC, LE, ME y otros) y de los marcadores de piel del tórax (Sternal
  Notch, Xyphoid, C7, T5, T10), todo en el marco de la fluoroscopia. Actividades: **FE** (elevación hacia delante: flexión),
  **CA** (abducción en el plano coronal), SA (plano de la escápula), codo extendido y pulgar arriba. **No trae la clavícula.**
- **Cálculo:** marcos de la ISB (Wu 2005) hechos con esos puntos: tórax con IJ, PX, C7 y **T10 en lugar de T8** (los datos no
  tienen T8; el código del depósito hace lo mismo); escápula con AA (PLA), TS y AI, **la de la ISB** (no la del depósito, que usa
  el centro de la glenoides: por eso en el paso 3b no se usó la de Kolz); húmero con HHC y los epicóndilos. Escápula respecto al
  tórax en Y-X'-Z'' (la de Kai 2016 y del motor); rotación axial humerotorácica en **Y-X'-Y''** (abajo); fase de subida; cada
  sujeto interpolado a cada 10° de elevación; media de los 20 donde llegan todos: **FE de 40 a 130°, CA de 30 a 130°**.
- **Comprobaciones:**
  - En SA, el mismo cálculo da un plano de elevación medio de **34°** (instruido a 30°) y una rotación superior de 7,5 → 38,3°
    de 30 a 120° (Kai 2016: 7,4 → 35,3°). La basculación posterior sube menos (−8,0 → 5,5°; Kai 2016, −2,4 → 22,6°; Kolz 2021,
    −8 → −3° de principio a fin) y la rotación interna apenas cambia (31,8 → 30,7°; Kai 2016, 22,1 → 13,8°): fluoroscopia
    frente a sensores de piel. Solo se compara; el plano escapular sigue con Kai 2016.
  - El tórax: los cinco marcadores de piel se mueven entre sí hasta 40 mm (el xifoides, sobre todo). Con un tórax de «cúmulo
    rígido» (el giro que mejor lleva los cinco marcadores) o con T8 = punto medio de T5 y T10, los cambios de la escápula de 30 a
    120° varían menos de 1° (`--torax cumulo`, `--t8 t5t10`).
  - Planos medidos: FE **75°** de media (DE 7–10), CA **21°** (DE 12–15). El movimiento usa el **instruido** (90° y 0°), como el
    plano escapular usa los 30° de Kai 2016.
- **La rotación axial:** X-Z'-Y'' (la de Kolz 2021 en el paso 3b) es singular hacia los 90° de flexión (el segundo ángulo llega
  a 90°): con ella, la DE entre sujetos en la flexión pasa de 15° (a 60°) a 40° (a 90°) y a 66–70° desde 100°. Y-X'-Y'' (la que recomienda la ISB para el húmero) es
  estable en los tres planos y da casi lo mismo que la «rotación axial verdadera» de Aliaj 2021 (la integral de la velocidad
  angular sobre el eje del húmero, que no depende de la secuencia): de 60 a 120°, con los 20, SA +3,9 / +3,1°, FE −7,1 / −6,0°,
  CA +7,1 / +6,5° (verdadera / YXY). El cambio en Y-X'-Y'': **FE −5,8° de 40 a 130° (hacia interna), CA +17,1° de 30 a 130° (externa)**.
  Ojo: en SA, X-Z'-Y'' con estos datos da +58,6° de 30 a 120° y los de Kolz 2021 (otro depósito, otro tórax), +40,5°: la rotación
  axial de Euler cambia mucho con la secuencia y con el tórax. El plano escapular no se ha tocado (decisión para el usuario).
- **Lo que no se usó:** Yabata 2022 (J Phys Ther Sci 34(7):478, PMC9246406, CC BY-NC-ND): tablas en flexión y abducción a 0, 30,
  60, 90 y 120°, pero en ángulos respecto al laboratorio, no al tórax («absolute angles concerning the laboratory space»), con
  marcadores de piel, solo varones, sin secuencia de Euler y con erratas en las tablas. Lee 2013 (PMC3654462): su tabla es una
  imagen. Roldán-Jiménez 2015, Lang 2025, Herbst 2026, Hunter 2026: tablas que no son por ángulo. De la clavícula no hay tabla
  abierta por ángulo en estos planos. No se ha leído ninguna figura.

### El movimiento (`data/movimientos3d.js`, `hombro`)

`elevacion_flexion` (plano 90°) y `elevacion_abduccion` (plano 0°), de **14° (el reposo del modelo) a 130°**, con el mismo motor:
la escápula gira el **cambio** de los datos desde el reposo, alrededor de la acromioclavicular; el húmero, alrededor del centro
de su cabeza; la rotación axial, el cambio de la tabla en Y-X'-Y'' (`rotacionAxial.secuencia: 'YXY'`; el giro sobre el eje largo
cambia el tercer ángulo lo mismo que gira, así que se calcula directo). **Sin cifra propia** (rotulado en las notas): por debajo
del primer ángulo de la tabla (40° en la flexión, 30° en la abducción) la escápula no se mueve y el húmero no añade rotación
axial; la clavícula solo gira lo que pide el deslizamiento; la cabeza no se traslada (fase iv).

**El plano del húmero en la flexión** (`planoDesde: 40`, del modelo): el brazo del modelo reposa en un plano de −45° (algo por
detrás del coronal). El motor sube el húmero girando alrededor de un eje fijo perpendicular al plano del movimiento, y en la
flexión el reposo no está en la rama que sube: a 14° el brazo saltaba 20°. Ahora, en la flexión, el húmero va con el giro más
corto a la dirección pedida, en un plano que pasa en línea recta de −45° (a 14°) a 90° (a 40°). En los datos el plano también
cambia abajo (70° a 30°, con 18 sujetos; 73° a 40°). En la abducción y el plano escapular, el eje fijo de siempre: a 90°, el plano
real del húmero en la abducción es de −10° (por el reposo del modelo; no se ha tocado).

### Arreglo 1: el deslizamiento de cada movimiento (`hombro-contacto.mjs`)

El mismo método del paso 3b, para cada movimiento (`--comprobar` sin `--movimiento` comprueba los tres). **Restricción nueva: la
esternoclavicular.** La holgura de la clavícula deja fuera sus 20 mm mediales (articulan con el esternón), y en la flexión a 120°
la clavícula entraba 0,15 cm² en el manubrio. Ahora la búsqueda pide además que la clavícula y los huesos del tórax (a menos de
40 mm de la esternoclavicular) no se metan uno en otro más que en reposo: la misma regla que «hueso en hueso» de
`medir-hombro.mjs` (superficie de los centroides de los triángulos), con 1 mm² de tolerancia (contando centroides sin su área, el
recuento sube y baja aunque no entre nada: los huesos ya se tocan en reposo). **Cambia también la tabla del plano escapular**
(es la misma herramienta): el desvío de Kai 2016 desde 90° pasa de 12° a 11,5° del todo (ahora 7,5° de rotación interna, 8° de
rotación superior y 8° de basculación anterior a 90–120°) y la clavícula sube hasta 9,5° de elevación y 32,75° de rotación posterior.

| | Flexión | Abducción coronal | Plano escapular (paso 3b → 3c) |
|---|---|---|---|
| Clavícula: retracción · elevación · rotación posterior (máx.) | 6 · 9 · 17,75° | 3 · 6,5 · 16,5° | 7,5 · 7,75 · 29,75 → 7,5 · 9,5 · 32,75° |
| Desvío de la escápula respecto a la fuente (máx., del todo) | 5,5° (basculación anterior) | 7° (basculación anterior) | 12 → 11,5° |
| Separación de la acromioclavicular (máx.) | 1,5 mm | 1,8 mm | 2 → 1,9 mm |

Todo, cifra del modelo, rotulada en `hombro.deslizamiento` (decisión 2: el desvío se acepta así).

### Arreglo 2: formas por ángulo de los tres movimientos (`hombro-formas.mjs`)

Las mismas reglas del paso 3b, cada 10° de cada movimiento (`angulosFormas()`: de 20 al final del rango, 130° en los nuevos),
sobre el `.glb` del paso 3 (sin formas). **61 piezas** con formas (antes 47), 35 formas cada una (11 + 12 + 12).

### Criterio: antes → solo deslizamiento → después (flexión y abducción)

`medir-hombro.mjs`; «antes» = sin deslizamiento ni formas; la pose de la herramienta = visor real (0 mm en 803 vértices a 130°).
El criterio vale hasta 130°: **lo que pasa de la última banda de un tope se compara con la última** (el mismo tope, no uno
nuevo; antes no tenía tope). Ningún tope se ha subido.

| Regla (tope) | F 30° | F 60° | F 90° | F 120° | F 130° |
|---|---|---|---|---|---|
| Hueso o cartílago en otro, cm² (0) | 0 | 0,79 → 0 → **0** | 9,33 → 0 → **0** | 13,48 → 0 → **0** | 12,15 → 0 → **0** |
| Cápsula/ligamento en hueso, vértices (6) | 19 → 19 → 19 ✗ | 8 → 8 → **6** | 19 → 17 → **10** ✗ | 46 → 47 → **15** ✗ | 67 → 66 → **10** ✗ |
| … mm (2) | 3 ✗ | 4 → 4 → 3 ✗ | 4 → 4 → 3 ✗ | 5 → 4 → 3 ✗ | 5 → 5 → 3 ✗ |
| Una pieza por delante de su fascia, mm² (90; 280) | 110 → 108 → 162 ✗ | 551 → 554 → 385 ✗ | 734 → 729 → 383 ✗ | 720 → 1 280 → **1 877** ✗ | 677 → 1 744 → **2 354** ✗ |
| Todo lo que asoma por la fascia, mm² (130/690/850/1270) | 1 007 → 1 066 → 498 ✗ | 3 244 → 3 264 → 2 733 ✗ | 4 945 → 5 433 → 3 118 ✗ | 7 503 → 11 495 → 8 518 ✗ | 8 473 → 13 712 → 10 991 ✗ |
| Pieza honda (capas 7–9), mm² (85) | 108 → 124 → 124 ✗ | 122 → 135 → 135 ✗ | 95 → 135 → 140 ✗ | 410 → 185 → 97 ✗ | 500 → 200 → 187 ✗ |
| Cara de dentro, mm² (5; 30) | 54 → 59 → 59 ✗ | 158 → 128 → 128 ✗ | 668 → 590 → 590 ✗ | 1 125 → 1 235 → 1 202 ✗ | 1 260 → 1 559 → 1 521 ✗ |
| Otra cosa por delante de la piel, mm² (2/10/35) | 376 → 369 → 369 ✗ | 880 → 1 033 → 1 031 ✗ | 1 625 → 1 440 → 1 357 ✗ | 2 216 → 1 643 → 1 638 ✗ | 2 291 → 1 854 → 1 847 ✗ |
| Piel: triángulos vueltos (5/35/180/290) | 56 → 54 → 54 ✗ | 738 → 740 → 740 ✗ | 885 → 905 → 905 ✗ | 988 → 1 037 → 1 038 ✗ | 1 041 → 1 083 → 1 081 ✗ |

| Regla (tope) | AC 30° | AC 60° | AC 90° | AC 120° | AC 130° |
|---|---|---|---|---|---|
| Hueso o cartílago en otro, cm² (0) | 0 | 8,02 → 0 → **0** | 10,78 → 0 → **0** | 4,34 → 0 → **0** | 2,75 → 0 → **0** |
| Cápsula/ligamento en hueso, vértices (6) | 20 → 20 → 20 ✗ | 39 → 39 → **14** ✗ | 72 → 78 → **7** ✗ | 97 → 99 → **9** ✗ | 106 → 108 → **7** ✗ |
| … mm (2) | 3 ✗ | 4 → 4 → 3 ✗ | 5 → 5 → 3 ✗ | 5 → 5 → 4 ✗ | 5 → 6 → 6 ✗ |
| Una pieza por delante de su fascia, mm² (90; 280) | 70 → 83 → 83 | 263 → 232 → 160 ✗ | 455 → 443 → 266 ✗ | 619 → 646 → 351 ✗ | 662 → 695 → 410 ✗ |
| Todo lo que asoma por la fascia, mm² (130/690/850/1270) | 471 → 634 → 379 ✗ | 1 898 → 1 527 → 820 ✗ | 3 883 → 3 222 → 1 324 ✗ | 6 183 → 5 837 → 2 034 ✗ | 7 268 → 7 021 → 2 365 ✗ |
| Pieza honda (capas 7–9), mm² (85) | 65 → 70 → 70 | 137 → 131 → 131 ✗ | 171 → 216 → 191 ✗ | 279 → 284 → 284 ✗ | 308 → 313 → 313 ✗ |
| Cara de dentro, mm² (5; 30) | 18 → 20 → 20 ✗ | 72 → 52 → 52 ✗ | 133 → 122 → 122 ✗ | 513 → 430 → 423 ✗ | 729 → 682 → 655 ✗ |
| Otra cosa por delante de la piel, mm² (2/10/35) | 142 → 153 → 153 ✗ | 1 022 → 887 → 887 ✗ | 1 721 → 1 526 → 1 521 ✗ | 2 185 → 1 926 → 1 926 ✗ | 2 268 → 2 138 → 2 138 ✗ |
| Piel: triángulos vueltos (5/35/180/290) | 21 → 20 → 20 ✗ | 54 → 59 → 59 ✗ | 68 → 71 → 71 | 106 → 81 → 84 | 236 → 108 → 111 |

Cabeza separada de la glenoides (tope 1 mm): 0–0,63 mm en todas. «Pegado al hueso»: 0,82 %. Entre ángulos (flexión a 20, 45,
75, 105, 115 y 125°; abducción a 45, 75, 105, 115 y 125°), lo mismo y **nada de hueso en hueso**.

**El plano escapular, paso 3b → 3c** (tabla del deslizamiento nueva y formas rehechas): hueso en hueso 0 / 0 / 1,14 → 1,29 /
2,18 → 2,11 cm² (a 30/60/90/120°; el troquíter bajo el acromion, decisión 3); cápsula 17 / 15 → 14 / 11 → 13 / 17 → 15 vértices;
asoma por la fascia (total) 383 / 1 028 → 935 / 1 559 → 1 383 / 2 488 → 2 603 mm²; cara de dentro 18 / 43 / 162 → 110 / 529 → 495;
por delante de la piel 194 / 810 → 790 / 1 944 → 1 379 / 2 291 → 2 273; piel, triángulos vueltos 19 / 66 → 68 / 88 → 93 / 423 → 368.

**El criterio no se cumple** y no se ha subido ningún tope. Lo que queda:

- **Hueso en hueso: 0 en la flexión y la abducción** en todos los ángulos medidos (la escápula en el tórax, de hasta 13,5 cm², la
  quita el deslizamiento). Curiosamente, sin troquíter bajo el acromion en estos planos (en la abducción, por la rotación
  externa de los datos; en la flexión, el troquíter va por delante).
- **La porción larga del tríceps por la fascia braquial en la flexión desde ~115°** (826 → 1 877 mm² a 120° en una vista): las
  formas la sacan del hueso (la regla 1) y queda fuera del borde de la fascia, donde la regla 2 no actúa. **Es lo único que las
  formas empeoran**; pendiente.
- **La piel en la flexión:** 740–1 080 triángulos vueltos desde 60° (la abducción, 59–111): el pliegue de delante de la axila al
  llevar el brazo hacia delante y arriba. Es la axila (decisión 4: límite hasta cerrar el movimiento).
- **La cara de dentro del dorsal ancho** en la flexión (hasta 1 521 mm²): retorcido en la axila, la misma causa.
- Cápsula y ligamentos: 6–20 vértices y 3–6 mm (rodete y cápsula junto a la glenoides), como en el plano escapular.

### Peso (decisión 6) y medida en un móvil modesto

**`hombro.glb`: 4,26 MB** (antes 2,85): las formas de los dos movimientos nuevos y 14 piezas más con formas. Medido con
`tools/modelo-3d/medir-carga.mjs` (nueva; no va en la CI), en Chromium con el perfil de «móvil de gama media» de Lighthouse (CPU 4×
más lenta, 1,6 Mbit/s y 150 ms de latencia), sin caché, mediana de 3:

| | `.glb` | Hasta el visor listo |
|---|---|---|
| Rodilla | 1,49 MB | 26,5 s |
| Hombro de `main` (paso 3b) | 2,85 MB | 32,4 s |
| Hombro, paso 3c | 4,26 MB | **40,1 s** |

Los tiempos por pose (0,6–0,8 s emulado; 0,4 s sin emular) no sirven: Chromium sin pantalla dibuja por software. **No he separado
las formas**: con la decisión 6, si pesa demasiado se cargan aparte; lo decides tú con estas cifras (las formas solo hacen falta al
entrar en un movimiento: se podrían pedir entonces, unos 2,4 MB del total).

### Datos, motor, pruebas y la rodilla

- `data/movimientos3d.js`: `elevacion_flexion` y `elevacion_abduccion`; el deslizamiento del plano escapular, rehecho.
  `data/referencias.js`: Henninger 2025. `modelos/LICENCIA.txt`: atribución CC BY 4.0.
- Motor: `axialHumero(R, u0, T, secuencia)` con `'YXY'`; `rotacionAxial.secuencia`; `planoDesde`; `problemasHombro()` comprueba
  la rotación axial y `planoDesde`. Visor: sin cambios.
- Herramientas: `henninger-ritmo.py` (nueva), `medir-carga.mjs` (nueva), `hombro-contacto.mjs` (la esternoclavicular; los tres
  movimientos), `hombro-formas.mjs` (ángulos por movimiento), `criterio-hombro.mjs` (última banda hasta 130°; la tabla dice el
  movimiento), `capturas-hombro.mjs` (claves `f` y `a`).
- Pruebas: los tres movimientos sin problemas, el motor (cadena unida, elevación pedida, escápula = fuente + desvío) en los
  tres, el deslizamiento (holgura, acromioclavicular y esternoclavicular) en los tres, la rotación axial de los dos nuevos frente
  a su tabla (YXY), las formas con los nombres de los tres; el smoke entra en la flexión y la abducción hasta 130°. El aviso de
  peso pasa de 2,9 a 4,3 MB con la cifra anotada (no es un tope del criterio; ver decisión abajo).
- **La rodilla no cambia:** `rodilla.glb` y sus JSON sin tocar (`git diff` vacío); unitarias y smoke de la rodilla pasan.

### Pendiente y decisiones para el usuario

1. **Peso:** 4,26 MB, 40 s hasta listo en el móvil emulado (32 s con 2,85 MB). ¿Se cargan las formas aparte, al entrar en un
   movimiento? (decisión 6)
2. **El tríceps por la fascia braquial en la flexión desde ~115°**, que empeoran las formas: ¿lo ataco (que la regla «bajo la
   fascia» alcance al tríceps más allá del borde, o que la de «fuera del hueso» lo saque hacia dentro) o lo dejo como límite?
3. **Planos instruidos o medidos:** la flexión y la abducción van en 90° y 0° (los instruidos); los sujetos elevaron en 75° y 21° de
   media. ¿Se queda así? Y en la abducción el húmero del modelo va, por su reposo, a −10° del coronal.
4. **La rotación axial del plano escapular:** con los datos de Henninger, X-Z'-Y'' da +58,6° de 30 a 120° y la de Kolz 2021 (otro
   depósito), +40,5°; en Y-X'-Y'' y en «verdadera», +3–4°. ¿Se pasa el plano escapular a Y-X'-Y'' (Henninger) por coherencia con los
   otros dos, o se queda con Kolz?
5. **El cambio de la tabla del plano escapular** por la restricción de la esternoclavicular (12 → 11,5° de desvío, con capturas
   antes y después en la revisión): ¿de acuerdo?
6. Siguen: la axila (decisión 4), el troquíter en el plano escapular (decisión 3), las rotaciones (tanda ii).

## Paso 3d: formas aparte, los tres movimientos con Henninger 2025 y el plano medido (2026-12-13; pendiente de revisión del usuario)

### Decisiones del usuario (2026-12-13), sobre los pendientes del paso 3c

1. **Peso:** cargar las formas por ángulo aparte, solo al entrar en un movimiento, para bajar el peso inicial del hombro. La
   rodilla no cambia. Medir antes y después con `medir-carga.mjs` y que el visor siga coincidiendo con la herramienta.
2. **El tríceps** que asoma por la fascia braquial en la flexión desde ~115° (lo introdujeron las formas): arreglarlo.
3. **Planos medidos:** usar los planos de elevación medidos en los datos (flexión ~75°, abducción ~21°) y rotular el nombre de
   cada movimiento con su plano real.
4. **Plano escapular también con Henninger 2025** y rotación axial en Y-X'-Y'', por coherencia entre los tres movimientos; Kai
   2016 y Kolz 2021 quedan como comparación (documentado).
5. **Aceptado** el cambio del deslizamiento que vigila la esternoclavicular (paso 3c).

Reglas que siguen valiendo: criterio medido antes y después de cada arreglo; ningún tope se sube; ninguna cifra sin fuente
leída (lo del modelo, rotulado así); la rodilla no cambia.

### Decisión 1: las formas en su propio archivo (`tools/modelo-3d/separar-formas.mjs`)

- **Qué es:** `modelos/hombro-formas.glb`, un glTF sin mallas ni escena con los accesores de las formas y, en `extras.formas`,
  por pieza, los nombres de sus formas y el accesor de cada una; `extras.glb` es el SHA-256 del `.glb` con el que casan (una
  prueba lo vigila). `hombro.glb` ya no lleva formas.
- **Cómo se hace:** sobre el `.glb` ya comprimido, al final de la cadena (`exportar_hombro.py` lo llama tras `comprimir.mjs`).
  gltfpack reordena los vértices de cada malla, así que las formas solo casan si salen de la misma compresión; por eso no se vuelve a
  pasar nada por gltfpack: los bloques comprimidos sin formas se copian tal cual, y el bloque de las posiciones (gltfpack mete en
  él las posiciones y las formas de todas las mallas) se decodifica **sin deshacer su filtro** y se codifica otra vez en dos, con el
  mismo modo y filtro: sin pérdida. Al final se decodifica todo y se compara con la entrada, byte a byte. El codificador es el de
  meshoptimizer 1.1.1 (MIT, el mismo autor y versión que el decodificador de `lib/vendor/three`); no es dependencia: se instala en
  una caché con npm la primera vez, como gltfpack con npx.
- **El visor** (`entrena-3d.js`, `cargarFormasHombro`): la primera vez que se entra en un movimiento del hombro pide el archivo, lo
  lee con el mismo GLTFLoader (con el decodificador meshopt) y pone las formas en la geometría como las pondría el cargador
  (relativas), también en la copia de dentro, que comparte geometría. No se espera: el movimiento se puede usar mientras llegan, y
  al llegar se aplican al ángulo de ese momento. `caja.movimiento` sí las espera (herramientas y smoke); `caja.formasHombro()`
  dice qué piezas las tienen. La rodilla no cambia (no tiene `formas` en `data/modelo3d.js`).
- **Herramientas:** `medir-hombro.mjs` (y con ella `hombro-contacto.mjs`) junta las dos (`juntarFormas`) y lee lo mismo que
  antes. Para rehacer las formas ya no hace falta partir del `.glb` de antes de ellas: `hombro.glb` no las lleva.
- **Comprobado:** con el mismo movimiento (antes de las decisiones 3 y 4), el criterio sale **idéntico** al de `main` en las 16
  poses medidas y la pose de la herramienta = visor real (0 mm en 803 vértices a 130°, con piezas que llevan formas: cápsula,
  deltoides, supraespinoso).

**Peso y carga** (`medir-carga.mjs`, Chromium con el perfil de «móvil de gama media» de Lighthouse: CPU 4× más lenta, 1,6 Mbit/s
y 150 ms; sin caché, mediana de 3; es una emulación en esta máquina, no un móvil de verdad):

| | Lo que se descarga al abrir | Hasta el visor listo | Entrar en el primer movimiento | Entrar en los demás · posar |
|---|---|---|---|---|
| Rodilla (`main` → paso 3d) | 1,49 MB | 27,2 → 26,5 s | — | — |
| Hombro, `main` (paso 3c) | 4,26 MB | **41,3 s** | 0,7 s | 0,6 s · 0,65 s |
| Hombro, formas aparte (decisión 1, mismo movimiento) | 2,26 MB (+ 1,97 MB al entrar) | 28,3 s | 11,9 s | 0,6 s · 0,6 s |
| **Hombro, paso 3d** (con los movimientos nuevos) | **2,25 MB** (+ 1,72 MB al entrar) | **28,6 s** | **11,0 s** | 0,57 s · 0,6 s |

El modelo abre **13 s antes** (31 % menos); a cambio, la primera vez que se entra en un movimiento las formas tardan unos 11 s en
llegar con esa red (8,8 s la descarga); mientras, el movimiento ya se puede usar, sin formas (se ve lo de antes del paso 3b: la
cápsula en la glenoides y más músculo por la fascia), y al llegar se ponen solas. Con las formas nuevas (46 piezas en vez de 61)
el archivo de formas baja de 1,97 a 1,72 MB. Los tiempos por pose no sirven para comparar (Chromium sin pantalla dibuja por
software). La rodilla, igual (lo que cambia es ruido de la máquina).

### Decisiones 3 y 4: los tres movimientos con Henninger 2025, en el plano medido

- **Fuente única:** los tres salen de los datos de Henninger 2025 con la misma cuenta (`henninger-ritmo.py`, rehecho ahora con
  los 20 sujetos: da para FE y CA las mismas cifras que en el paso 3c). **Plano escapular (SA):** los 20 cubren de 30 a 130°; se
  usa de 30 a 120° (el rango no se amplía, decisión 5 del paso 3c). Escápula (Y-X'-Z''): rotación interna 31,8 → 30,7°, rotación
  superior 7,5 → 38,3°, basculación posterior −8,0 → 5,5° de 30 a 120°; rotación axial humerotorácica (Y-X'-Y''): +6,6° de 30 a 120°
  (hacia externa).
- **Kai 2016 y Kolz 2021, para comparar** (en la nota del movimiento y en el registro): Kai 2016 da de 30 a 120° una rotación
  superior de 7,4 → 35,3° (estos datos, 7,5 → 38,3°), más basculación posterior (−2,4 → 22,6°, frente a −8,0 → 5,5°: sensores de
  piel frente a fluoroscopia) y menos rotación interna (22,1 → 13,8°, frente a 31,8 → 30,7°). La rotación axial de Kolz 2021 era
  X-Z'-Y'' (+40,5° de 30 a 120°; con estos datos y esa secuencia, +58,6°); en Y-X'-Y'' y en la rotación «verdadera» de Aliaj 2021,
  +3–4° de 60 a 120° (paso 3c). `kolz2021-axial.py` y su atribución se quedan.
- **Planos medidos** (media de los 20 en el rango que cubren todos): **SA 34,2°, FE 74,9°, CA 20,8°** (0° = abducción coronal,
  90° = flexión; instruidos: 30, 90 y 0°). El motor usa 34, 75 y 21°. Para que el nombre diga el plano real, el húmero va **en ese
  plano** desde el primer ángulo de la tabla (`planoDesde`, como la flexión del paso 3c): de 14° a ese ángulo el plano pasa en línea
  recta del de reposo del modelo (−45°) al del movimiento (del modelo, sin cifra propia). Antes, en el plano escapular y la
  abducción el húmero subía alrededor de un eje fijo y no iba exactamente en su plano (en la abducción, a −10° a 90°). Comprobado
  en el modelo: el plano del húmero es el del nombre, a 0,05° (una prueba lo vigila cada 10°).
- **Nombres:** «Elevación (plano escapular, 34°)», «Flexión (plano de 75°)» y «Abducción (plano de 21°)» (ya no «en el plano
  coronal»: no lo es). Cortos para que el plano se vea en el móvil (a 390 px, «Elevación en el plano de la escápula (plano de 34°)»
  se cortaba antes del plano; una prueba lo vigila: 32 caracteres como mucho). Los ids no cambian.
- **Deslizamiento** (`hombro-contacto.mjs`): el de la flexión y la abducción sale igual que en el 3c (solo depende de la escápula,
  y su tabla no cambia). El del plano escapular se rehace con la escápula de Henninger: **se aparta mucho menos de la fuente**,
  como mucho 6,75° (basculación anterior a 80°; con Kai 2016, 11,5°), con la clavícula hasta 5° de retracción, 4,75° de elevación
  y 12,5° de rotación posterior (con Kai, 7,5 · 9,5 · 32,75°) y la acromioclavicular separada hasta 1,7 mm. `--comprobar` pasa en
  los tres.
- **Formas** rehechas con los tres movimientos nuevos: 46 piezas (antes 61), 35 formas cada una.

### Criterio: `main` (paso 3c) → movimientos nuevos sin arreglos → solo deslizamiento → después

`medir-hombro.mjs --visor` (pose de la herramienta = visor real: 0 mm en 803 vértices a 130°, con las formas cargadas aparte).
«main» es el paso 3c (otros planos y, en el plano escapular, otra fuente): la comparación que importa es la de la última columna
con la de `main`. Ningún tope se ha subido.

| Regla (tope) | PE 30° | PE 60° | PE 90° | PE 120° |
|---|---|---|---|---|
| Hueso o cartílago en otro, cm² (0) | 0 | 0 → 12,56 → 0 → 0 | 1,29 → 14,32 → 0,21 → 0,21 ✗ | 2,11 → 8,07 → 0,16 → 0,16 ✗ |
| Cabeza separada de la glenoides, mm (1) | 0,54 → 0,61 → 0,61 → 0,57 | 0,32 → 0,31 → 0,3 → 0,26 | 0 → 0 → 0 → 0,1 | 0 → 0,06 → 0,08 → 0,1 |
| Cápsula/ligamento en hueso, vértices (6) | 17 → 14 → 14 → 14 ✗ | 14 → 67 → 67 → 12 ✗ | 13 → 118 → 124 → 13 ✗ | 15 → 163 → 167 → 15 ✗ |
| … mm (2) | 2 | 3 → 4 → 4 → 3 ✗ | 3 → 5 → 5 → 3 ✗ | 4 → 6 → 6 → 3 ✗ |
| Una pieza por delante de su fascia, mm² (90; 280) | 83,3 → 114,8 → 123,8 → 130,5 ✗ | 238,5 → 274,5 → 270 → 306 ✗ | 299,3 → 384,8 → 357,8 → 319,5 ✗ | 339,8 → 454,5 → 420,8 → 447,8 ✗ |
| Todo lo que asoma por la fascia, mm² (130/690/850/1270) | 383,2 → 977,9 → 1054,2 → 480,2 ✗ | 934,7 → 2737,2 → 2642,8 → 937,3 ✗ | 1382,9 → 4249,7 → 4090,3 → 1374 ✗ | 2603,2 → 5831,6 → 5510,3 → 2047,3 ✗ |
| Pieza honda (capas 7–9), mm² (85) | 74,3 → 108 → 126 → 126 ✗ | 162 → 132,8 → 139,5 → 139,5 ✗ | 222,8 → 171 → 211,5 → 198 ✗ | 292,5 → 249,8 → 330,8 → 258,8 ✗ |
| Cara de dentro, mm² (5; 30) | 18 → 27 → 20,3 → 20,3 ✗ | 42,8 → 36 → 33,8 → 33,8 ✗ | 110,3 → 114,8 → 126 → 126 ✗ | 495 → 319,5 → 321,8 → 913,5 ✗ |
| Otra cosa por delante de la piel, mm² (2/10/35) | 193,5 → 339,8 → 299,3 → 299,3 ✗ | 789,8 → 1062 → 909 → 906,8 ✗ | 1379,3 → 1802,3 → 1271,3 → 1271,3 ✗ | 2272,5 → 2142 → 1640,3 → 1640,3 ✗ |
| Piel: triángulos vueltos (5/35/180/290) | 19 → 55 → 55 → 54 ✗ | 68 → 94 → 94 → 96 ✗ | 93 → 129 → 143 → 143 | 368 → 208 → 176 → 177 |

| Regla (tope) | F 30° | F 60° | F 90° | F 115° | F 120° | F 130° |
|---|---|---|---|---|---|---|
| Hueso o cartílago en otro, cm² (0) | 0 | 0 → 0,79 → 0 → 0 | 0 → 9,33 → 0 → 0 | 0 → 13,09 → 0 → 0 | 0 → 13,48 → 0 → 0 | 0 → 12,15 → 0 → 0 |
| Cabeza separada de la glenoides, mm (1) | 0,63 → 0,6 → 0,6 → 0,56 | 0,32 → 0,53 → 0,53 → 0,48 | 0,29 → 0,38 → 0,39 → 0,35 | 0,44 → 0,32 → 0,34 → 0,39 | 0,45 → 0,46 → 0,46 → 0,42 | 0,47 → 0,45 → 0,52 → 0,53 |
| Cápsula/ligamento en hueso, vértices (6) | 19 → 17 → 17 → 17 ✗ | 6 → 33 → 33 → 9 ✗ | 10 → 59 → 54 → 16 ✗ | 17 → 98 → 98 → 14 ✗ | 15 → 109 → 107 → 10 ✗ | 10 → 132 → 131 → 13 ✗ |
| … mm (2) | 3 → 2 → 2 → 2 | 3 → 4 → 4 → 3 ✗ | 3 → 4 → 4 → 3 ✗ | 3 → 4 → 4 → 3 ✗ | 3 → 5 → 5 → 3 ✗ | 3 → 5 → 5 → 3 ✗ |
| Una pieza por delante de su fascia, mm² (90; 280) | 162 → 114,8 → 117 → 126 ✗ | 384,8 → 274,5 → 283,5 → 189 ✗ | 382,5 → 364,5 → 380,3 → 202,5 ✗ | 1147,5 → 488,3 → 499,5 → 218,3 | 1876,5 → 522 → 526,5 → 218,3 | 2353,5 → 558 → 585 → 225 |
| Todo lo que asoma por la fascia, mm² (130/690/850/1270) | 498,3 → 932,4 → 969,1 → 480,2 ✗ | 2732,9 → 2406,9 → 2478,7 → 1231,9 ✗ | 3118 → 3599,7 → 3731,9 → 1497,4 ✗ | 5845,1 → 4987,1 → 5516,6 → 2069,7 ✗ | 8517,9 → 5307,3 → 5838,3 → 2209,2 ✗ | 10 991,2 → 6045,4 → 6761,3 → 2744,6 ✗ |
| Pieza honda (capas 7–9), mm² (85) | 123,8 → 105,8 → 121,5 → 121,5 ✗ | 135 → 103,5 → 101,3 → 101,3 ✗ | 139,5 → 234 → 135 → 139,5 ✗ | 101,3 → 321,8 → 195,8 → 195,8 ✗ | 96,8 → 366,8 → 202,5 → 202,5 ✗ | 186,8 → 411,8 → 213,8 → 213,8 ✗ |
| Cara de dentro, mm² (5; 30) | 58,5 → 22,5 → 24,8 → 24,8 ✗ | 128,3 → 492,8 → 452,3 → 452,3 ✗ | 589,5 → 771,8 → 1136,3 → 1136,3 ✗ | 1028,3 → 625,5 → 1336,5 → 1336,5 ✗ | 1201,5 → 396 → 1478,3 → 1478,3 ✗ | 1521 → 382,5 → 1145,3 → 1140,8 ✗ |
| Otra cosa por delante de la piel, mm² (2/10/35) | 369 → 310,5 → 294,8 → 294,8 ✗ | 1030,5 → 1424,3 → 1392,8 → 1260 ✗ | 1356,8 → 2065,5 → 1914,8 → 1770,8 ✗ | 1725,8 → 2837,3 → 2785,5 → 2549,3 ✗ | 1638 → 2997 → 2981,3 → 2751,8 ✗ | 1847,3 → 3456 → 3332,3 → 3075,8 ✗ |
| Piel: triángulos vueltos (5/35/180/290) | 54 → 51 → 52 → 53 ✗ | 740 → 508 → 511 → 510 ✗ | 905 → 622 → 635 → 634 ✗ | 1027 → 681 → 685 → 686 ✗ | 1038 → 688 → 699 → 700 ✗ | 1081 → 744 → 731 → 734 ✗ |

| Regla (tope) | AC 30° | AC 60° | AC 90° | AC 120° | AC 130° |
|---|---|---|---|---|---|
| Hueso o cartílago en otro, cm² (0) | 0 | 0 → 8,02 → 0 → 0 | 0 → 10,78 → 1,67 → 1,67 ✗ | 0 → 4,34 → 1,28 → 1,28 ✗ | 0 → 2,75 → 0,44 → 0,44 ✗ |
| Cabeza separada de la glenoides, mm (1) | 0,3 → 0,6 → 0,6 → 0,54 | 0,3 → 0,33 → 0,33 → 0,24 | 0,15 → 0 → 0 → 0 | 0 | 0 → 0,01 → 0 → 0 |
| Cápsula/ligamento en hueso, vértices (6) | 20 → 18 → 18 → 18 ✗ | 14 → 55 → 55 → 13 ✗ | 7 → 110 → 115 → 16 ✗ | 9 → 161 → 157 → 16 ✗ | 7 → 182 → 189 → 28 ✗ |
| … mm (2) | 3 → 2 → 2 → 2 | 3 → 4 → 4 → 3 ✗ | 3 → 5 → 5 → 3 ✗ | 4 → 6 → 6 → 4 ✗ | 6 → 5 → 6 → 6 ✗ |
| Una pieza por delante de su fascia, mm² (90; 280) | 83,3 → 114,8 → 123,8 → 99 ✗ | 159,8 → 270 → 249,8 → 263,3 ✗ | 265,5 → 371,3 → 373,5 → 321,8 ✗ | 351 → 459 → 470,3 → 380,3 ✗ | 409,5 → 524,3 → 528,8 → 445,5 ✗ |
| Todo lo que asoma por la fascia, mm² (130/690/850/1270) | 378,8 → 792,8 → 937,1 → 437,2 ✗ | 820,2 → 2649,7 → 2597,7 → 932,8 ✗ | 1324,1 → 4450,3 → 4486,2 → 1295,5 ✗ | 2033,8 → 6434,8 → 6468,7 → 2088,2 ✗ | 2365 → 7431,2 → 7465,6 → 2436,6 ✗ |
| Pieza honda (capas 7–9), mm² (85) | 69,8 → 105,8 → 119,3 → 119,3 ✗ | 130,5 → 139,5 → 153 → 153 ✗ | 191,3 → 218,3 → 234 → 234 ✗ | 283,5 → 247,5 → 256,5 → 258,8 ✗ | 312,8 → 267,8 → 276,8 → 276,8 ✗ |
| Cara de dentro, mm² (5; 30) | 20,3 → 18 → 20,3 → 20,3 ✗ | 51,8 → 38,3 → 40,5 → 40,5 ✗ | 121,5 → 99 → 105,8 → 105,8 ✗ | 423 → 324 → 310,5 → 310,5 ✗ | 654,8 → 650,3 → 360 → 353,3 ✗ |
| Otra cosa por delante de la piel, mm² (2/10/35) | 153 → 247,5 → 261 → 261 ✗ | 886,5 → 1012,5 → 938,3 → 936 ✗ | 1521 → 1685,3 → 1415,3 → 1415,3 ✗ | 1926 → 2142 → 1885,5 → 1885,5 ✗ | 2137,5 → 2225,3 → 2094,8 → 2094,8 ✗ |
| Piel: triángulos vueltos (5/35/180/290) | 20 → 49 → 50 → 49 ✗ | 59 → 53 → 64 → 65 ✗ | 71 → 98 → 89 → 95 | 84 → 172 → 134 → 139 | 111 → 318 → 181 → 182 |

Cabeza separada de la glenoides: 0–0,6 mm en todas (tope 1). «Pegado al hueso»: 0,82 %.

**Lo que mejora** respecto a `main`: el plano escapular, en todo (hueso en hueso 2,11 → 0,16 cm² a 120°: el troquíter casi
desaparece; lo que asoma por la fascia 2 603 → 2 047 mm²; por delante de la piel 2 273 → 1 640; piel vuelta 368 → 177); la flexión
en la fascia (8 518 → 2 209 mm² a 120°, y una pieza, 1 877 → 218: pasa su tope desde 115°) y la piel vuelta (1 038 → 700); la
abducción, casi igual (asoma por la fascia 2 034 → 2 088 mm² a 120°).
**Lo que empeora:**
- **El troquíter bajo el acromion aparece en la abducción** (0 → 1,67 cm² a 90°, 1,28 a 120°, 0,44 a 130°): a 21° del coronal el
  húmero va casi como en el plano escapular, donde ya pasaba (decisión 3 del paso 3c: límite aceptado hasta tener fuente de la
  traslación de la cabeza). Medido: lo que entra está a ~29 mm del centro de la cabeza y a ~16 mm de la acromioclavicular. En el
  coronal (0°) no tocaba por la rotación externa de los datos.
- **La cara de dentro del dorsal ancho** (la axila): en la flexión, 590 → 1 136 mm² a 90° (1 202 → 1 478 a 120°), y en el plano escapular a 120°, 322 →
  914 por las formas (la regla «fuera del hueso» lo saca del húmero en el pliegue). Es la axila (decisión 4 del paso 3c: límite).
- **Pieza honda (capas 7–9) en la flexión a 115–130°** (97 → 203 mm² a 120°) y algo más de cápsula en el hueso en la abducción a
  130° (7 → 28 vértices).

### Decisión 2: el tríceps por la fascia braquial

- **Antes** (`main`, flexión en el plano de 90°): la porción larga del tríceps asomaba por la fascia braquial hasta 1 877 mm² a
  120° y 2 354 a 130° en una vista; las formas la sacaban del hueso (regla 1) y la dejaban más allá del borde de la fascia.
- **Con el plano medido (75°)** la porción larga ya no entra en el hueso y las formas **no la mueven** (ya no está entre las piezas
  con formas). Sin formas asoma 167–311 mm² (de 90 a 130°: es la piel lineal); con ellas, **95–200 mm²** (la fascia sale por encima
  de él con la regla 2). Por pieza y vista, la flexión pasa su tope desde 115° (218 mm², tope 280; el peor ya es el bíceps corto); a
  90° no (203 mm², tope 90: el dorsal ancho en la axila, y luego el bíceps corto, 151, y el tríceps, 95).
- **Probado y descartado:** repetir la regla «bajo la fascia» en pasadas (hasta 4) con la fascia ya movida, porque el reparto a los
  vecinos lleva vértices de la fascia braquial por dentro del tríceps (rayos que lo cortan a 5–15 mm). Medido: **mucho peor**
  (lo que asoma por la fascia en la flexión 2 209 → 6 885 mm² a 120°; tríceps 610 → 3 816 y dorsal ancho 374 → 1 733, sumadas
  las vistas): la segunda pasada lleva la fascia fuera de su sitio. Se ha vuelto a las formas de una pasada.
- **Queda:** el tríceps a 95–200 mm² (bajo el tope desde 115°). Arreglarlo del todo pediría que la fascia braquial siga al tríceps
  en la piel (pesos) o formas de la fascia por contacto, no por rayos.

### Datos, visor, pruebas y la rodilla

- `data/movimientos3d.js`: los tres movimientos con `fuente: 'Henninger 2025'`, `planoElevacion` medido, `planoDesde` en los
  tres, nombres con el plano; el deslizamiento del plano escapular, rehecho. `data/modelo3d.js`: `hombro.formas`.
  `data/referencias.js`: Kai 2016 y Kolz 2021, «para comparar»; Henninger 2025 da los tres. `modelos/LICENCIA.txt`:
  `hombro-formas.glb` y la atribución de los datos (Kolz 2021, ya no usado en el modelo).
- Motor: sin cambios (`planoDesde` ya existía). Visor: `cargarFormasHombro` (arriba). Herramientas: `separar-formas.mjs` (nueva),
  `medir-hombro.mjs` (`juntarFormas`), `medir-carga.mjs` (mide también el archivo de las formas), `exportar_hombro.py` (la
  separa), `artefacto-visor.py` (las formas también como texto).
- Pruebas: los tres movimientos con Henninger 2025 en el plano medido, con el plano en el nombre y el húmero en ese plano; la
  rotación axial de los tres en Y-X'-Y''; las formas en su archivo (sin formas en `hombro.glb`, SHA del `.glb`, vértices por pieza
  y nombres); el peso: `hombro.glb` < 2,3 MB y `hombro-formas.glb` < 2,5 MB.
- **La rodilla no cambia:** `rodilla.glb` y sus JSON sin tocar (`git diff` vacío respecto a `main`), `lib/` sin cambios, en
  `data/movimientos3d.js` solo cambia la sección del hombro; unitarias y smoke de la rodilla pasan; carga de la rodilla: 27,2 → 26,5 s hasta listo (mediana de 3, ruido de la máquina).

### Pendiente y decisiones para el usuario

1. **El troquíter en la abducción a 21°** (hasta 1,67 cm² a 90°), que en el coronal no salía: ¿límite, como en el plano escapular
   (decisión 3 del paso 3c)?
2. **El tríceps que queda** (95–200 mm², bajo el tope desde 115°) y el dorsal ancho por dentro en la axila: ¿límite por ahora, o
   probar que la fascia braquial siga a los músculos de debajo con los pesos?
3. **El plano escapular hasta 130°:** con Henninger 2025 hay fuente de la escápula hasta 130° (los 20 sujetos), como en los otros
   dos. ¿Se amplía? (decisión 5 del paso 3c: no sin fuente de la escápula; ahora la hay).
4. **De 14° al primer ángulo de la tabla** el plano del húmero gira de −45° al del movimiento (del modelo): ¿bien así?
5. Siguen: la axila (decisión 4 del 3c), las rotaciones (tanda ii).

## Paso 3e: el plano escapular hasta 130°, la fascia braquial con pesos (descartada) y el cierre de las elevaciones (2026-12-13; pendiente de revisión del usuario)

### Decisiones del usuario (2026-12-13), sobre los pendientes del paso 3d

1. **El troquíter bajo el acromion en la abducción** (plano de 21°) queda como **límite**, igual que en el plano escapular, hasta
   tener fuente de la traslación de la cabeza (tanda iv).
2. **El tríceps que queda y el dorsal ancho por dentro en la axila:** probar **una vez** que la fascia braquial (y la piel y el
   subcutáneo de la axila, si procede) siga a los músculos de debajo con los pesos. Si el criterio no mejora sin empeorar otra
   cosa, se descarta y queda como límite.
3. **Ampliar el plano escapular hasta 130°** con Henninger 2025 (ya hay fuente de la escápula).
4. **Aceptado** el paso de 14° al primer ángulo de la tabla (el plano del húmero, de −45° al del movimiento; cifra del modelo,
   rotulada).

Reglas que siguen valiendo: criterio medido antes y después; ningún tope se sube; ninguna cifra sin fuente leída; la rodilla no
cambia; las formas, en su archivo aparte (peso y carga medidos como en el 3d).

### Decisiones 1 y 4: anotadas

Nada que hacer en el código: el troquíter en la abducción entra en la lista de límites aceptados (abajo, «Cierre») y las notas de los
tres movimientos ya rotulan el plano de 14° al primer ángulo como «del modelo, sin cifra propia».

### Decisión 3: el plano escapular hasta 130°

- **La fuente:** `henninger-ritmo.py` con los datos de Zenodo (v1.2, descargados otra vez el 2026-12-13, CC BY 4.0) da para SA las
  mismas cifras que en el paso 3d de 30 a 120° y, a **130° con los 20 sujetos**: rotación interna 29,99°, rotación superior 41,97°,
  basculación posterior 7,87° (Y-X'-Z'') y rotación axial humerotorácica −129,61° (Y-X'-Y''; +8,0° hacia externa de 30 a 130°). A
  140° ya solo llegan 19: no se pasa de 130°. El plano medio de 30 a 130° sigue siendo 34,2° (el del nombre).
- **El movimiento:** `rango: [14, 130]`, la fila de 130° en `ritmo` y `rotacionAxial`; la nota del movimiento, reescrita (aún
  describía la fuente del paso 3c, Kai 2016).
- **Deslizamiento** (`hombro-contacto.mjs`): de 14 a 120° sale idéntico; a 130°, la clavícula 3,75° de retracción, 3,75° de elevación
  y 12° de rotación posterior, la escápula 1° menos de rotación superior y 3,75° de basculación anterior respecto a la fuente (3,9° del
  todo; el máximo sigue siendo 6,75° a 80°) y la acromioclavicular separada **2,6 mm** (hasta 120°, 1,7). `--comprobar` pasa en los
  tres movimientos.
- **Formas:** rehechas (`hombro-formas.mjs`, 3 min): las mismas 46 piezas, ahora 36 formas cada una (12 + 12 + 12). Con
  `separar-formas.mjs` (sin pérdida, comprobado byte a byte). `hombro.glb` se recomprime (2 252 288 → 2 252 096 bytes) aunque sus
  mallas no cambian: diferencias de ruido en el criterio de la flexión y la abducción (la cabeza, ≤ 0,2 mm; la piel, ±6 triángulos).

Criterio del plano escapular, `main` (paso 3d, hasta 120°) → paso 3e (`medir-hombro.mjs --visor`; la pose de la herramienta = visor
real, 0 mm en 803 vértices a 130°). A 125 y 130° no había nada antes. Ningún tope se ha subido.

| Regla (tope) | PE 30° | PE 60° | PE 90° | PE 120° | PE 125° | PE 130° |
|---|---|---|---|---|---|---|
| Hueso o cartílago en otro, cm² (0) | 0 | 0 | 0,21 ✗ | 0,16 ✗ | **0** | **0** |
| Cabeza separada de la glenoides, mm (1) | 0,57 → 0,38 | 0,26 | 0,1 → 0 | 0,1 → 0,04 | 0 | 0 |
| Cápsula/ligamento en hueso, vértices (6) | 14 ✗ | 12 ✗ | 13 ✗ | 15 ✗ | 25 ✗ | 23 ✗ |
| … mm (2) | 2 | 3 ✗ | 3 ✗ | 3 ✗ | 4 ✗ | 4 ✗ |
| Una pieza por delante de su fascia, mm² (90; 280) | 130,5 ✗ | 306 ✗ | 319,5 ✗ | 447,8 ✗ | 486 ✗ | 492,8 ✗ |
| Todo lo que asoma por la fascia, mm² (130/690/850/1270) | 480,2 ✗ | 937,3 ✗ | 1 374 ✗ | 2 047,3 ✗ | 2 193,3 ✗ | 2 357,6 ✗ |
| Pieza honda (capas 7–9), mm² (85) | 126 ✗ | 139,5 ✗ | 198 ✗ | 258,8 ✗ | 288 ✗ | 312,8 ✗ |
| Cara de dentro, mm² (5; 30) | 20,3 ✗ | 33,8 ✗ | 126 ✗ | 913,5 ✗ | 839,3 ✗ | 650,3 ✗ |
| Otra cosa por delante de la piel, mm² (2/10/35) | 299,3 ✗ | 906,8 ✗ | 1 271,3 ✗ | 1 640,3 ✗ | 1 770,8 ✗ | 1 876,5 ✗ |
| Piel: triángulos vueltos (5/35/180/290) | 54 ✗ | 96 → 94 ✗ | 143 | 177 → 169 | 177 | 192 |

Entre ángulos (20, 45, 75, 105, 115 y 125°, con las formas interpoladas), lo mismo, sin picos; el troquíter, 0,32 cm² a 105° y 0,07 a
115°, y **desaparece desde 125°** (el húmero, con la rotación externa de los datos, lo saca de debajo del acromion). De 120 a 130° crece
lo que ya fallaba a 120° (la axila: el dorsal ancho por la fascia y la piel; la cápsula y el coracohumeral, 23–25 vértices y 4 mm) y la
cara de dentro baja (914 → 650 mm²).

### Decisión 2: la fascia braquial con los pesos de los músculos de debajo (probada una vez y descartada)

- **Qué se probó** (`tools/modelo-3d/hombro-fascia-pesos.mjs`, sobre el `.glb` publicado sin comprimir, antes de las formas): cada vértice
  de la fascia braquial toma los pesos de piel virtual del vértice más cercano de un músculo o tendón (del todo hasta 5 mm, mezclados
  con los suyos hasta 15 mm; los 780 vértices tienen uno a menos de 15 mm: bíceps 310, tríceps 343, braquial 40, deltoides 60, dorsal
  ancho 26). Variante B: además, la piel y el subcutáneo que tienen debajo, a menos de 30 mm, el dorsal ancho, el redondo mayor, la
  porción larga del tríceps, el coracobraquial o la porción corta del bíceps (2 294 vértices de piel y 4 753 de subcutáneo; el pectoral
  no, para no arrastrar la piel del pecho). Formas rehechas encima de cada una y medidas con `medir-hombro.mjs --glb` (opción nueva).
- **Medido** (paso 3e → solo la fascia → fascia, piel y subcutáneo; mm², 12 vistas):

| | PE 90° | PE 120° | PE 130° | F 90° | F 120° | F 130° | AC 90° | AC 120° | AC 130° |
|---|---|---|---|---|---|---|---|---|---|
| Todo lo que asoma por la fascia | 1 374 → **1 883** | 2 047 → **3 013** | 2 358 → **3 085** | 1 497 → 1 246 | 2 209 → 1 966 | 2 745 → 2 286 | 1 296 → **1 588** | 2 088 → **2 689** | 2 437 → **3 319** |
| … de ello, la porción larga del tríceps | 48 → 594 | 77 → 1 053 | 99 → 696 | 272 → 270 | 610 → 475 | 849 → 599 | 45 → 304 | 61 → 639 | 61 → 835 |
| Una pieza por delante de su fascia | 320 → 317 | 448 → 446 | 493 → 533 | 203 → 158 | 218 → 171 | 225 → 182 | 322 → 333 | 380 → 410 | 446 → 486 |
| Otra cosa por delante de la piel | 1 271 → 1 370 → **2 828** | 1 640 → 1 697 → **4 516** | 1 877 → 1 877 → **5 024** | 1 771 → 1 793 → **2 970** | 2 752 → 2 747 → **5 776** | 3 076 → 3 101 → **6 822** | 1 415 → 1 528 → **2 556** | 1 886 → 1 924 → **3 965** | 2 095 → 2 095 → **4 538** |
| Piel: triángulos vueltos | 143 → 143 → 229 | 169 → 169 → 423 | 192 → 192 → 488 | 632 → 632 → 655 | 706 → 706 → 840 | 736 → 736 → 891 | 92 → 92 → 173 | 134 → 134 → 414 | 182 → 182 → 499 |

  La cara de dentro del dorsal ancho, casi igual (≤ 4 %: es su propia malla la que se retuerce en la axila, no la fascia). Hueso en hueso,
  cabeza, cápsula y «pieza honda», sin cambios.
- **Por qué:** en la flexión la fascia sigue mejor a la porción larga del tríceps (lo que asoma baja un 11–17 %), pero en el plano
  escapular y la abducción los vértices de la fascia sobre el tríceps toman los pesos del bíceps o de la cabeza lateral (los más
  cercanos), se despegan de la porción larga y esta asoma 6–14 veces más. Con la piel y el subcutáneo, la piel sigue al dorsal ancho y
  deja ver el subcutáneo y los músculos de alrededor: lo de por delante de la piel crece de 1,7 a 2,8 veces y la piel vuelta, hasta el
  triple en el plano escapular y la abducción.
- **Descartada** (la regla de la decisión: mejora la flexión pero empeora los otros dos). El `.glb` publicado no lleva nada de esta prueba;
  la herramienta se queda (fuera de la cadena del exportador) para poder repetirla. **El tríceps que queda (95–200 mm² en una vista en la
  flexión, bajo el tope desde 115°) y el dorsal ancho en la axila quedan como límite**, con la axila (decisión 4 del paso 3c).

### Peso y carga (formas aparte, como en el 3d)

`medir-carga.mjs`, el mismo perfil de «móvil de gama media» de Lighthouse emulado (CPU 4×, 1,6 Mbit/s, 150 ms), sin caché, mediana de 3:

| | Lo que se descarga al abrir | Hasta el visor listo | Entrar en el primer movimiento | Entrar en los demás · posar |
|---|---|---|---|---|
| Hombro, `main` (paso 3d) | 2,25 MB (+ 1,72 MB al entrar) | 28,8 s | 10,8 s | 0,69–0,75 s · 0,72–0,73 s |
| **Hombro, paso 3e** | **2,25 MB** (+ **1,79 MB** al entrar) | **29,0 s** | **11,1 s** | 0,66–0,71 s · 0,69–0,74 s |

Las formas de 130° del plano escapular suman 69 kB (la prueba vigila `hombro-formas.glb` < 2,5 MB). Las diferencias de tiempo son del
orden del ruido de la máquina.

### Datos, herramientas, pruebas y la rodilla

- `data/movimientos3d.js`: el plano escapular hasta 130° (fila de 130° de la escápula, la rotación axial y el deslizamiento; la nota,
  al día). `data/referencias.js`: Henninger 2025 dice que el plano escapular se usa hasta 130°. `modelos/hombro.glb` (recomprimido),
  `modelos/hombro-formas.glb` y `modelos/hombro-esqueleto.json` (huella de las formas y SHA del `.glb`).
- Herramientas: `medir-hombro.mjs --glb <ruta>` (mide un `.glb` antes de publicarlo); `hombro-fascia-pesos.mjs` (la prueba
  descartada, fuera de la cadena); `criterio-hombro.mjs`, solo el comentario (los topes no cambian); `artefacto-visor.py`, la lista.
- Pruebas: el plano escapular, de 14 a 130° con su tabla hasta 130° (y no más allá); el plano medido y el húmero en él, cada 10° hasta
  130°; el smoke lleva el plano escapular a 130°. Unitarias (91) y smoke, en verde.
- **La rodilla no cambia:** `rodilla.glb` y sus JSON sin tocar, `lib/` y el visor sin cambios; en `data/movimientos3d.js` solo cambia el
  hombro.

## Cierre de las elevaciones (2026-12-13; pendiente de revisión del usuario)

Las tres elevaciones de la tanda (i), en su estado final: la elevación en el plano de la escápula (34°), la flexión (75°) y la
abducción (21°), de 14 a 130° con los datos in vivo de Henninger 2025 (20 hombros; la escápula, la rotación axial y el plano medidos en
los sujetos), el deslizamiento escapulotorácico (del modelo) y las formas por ángulo (aparte, al entrar en un movimiento). Medido con
`medir-hombro.mjs --visor` sobre el `.glb` publicado (la pose de la herramienta = visor real, 0 mm). Los topes son los del criterio del
paso 3 (tomados del cierre de la rodilla); **ninguno se ha subido** en los pasos 3 a 3e. «Pegado al hueso»: 0,82 % (tope 8) y pose =
visor: 0 mm (tope 0,05), en todas.

### La tabla del criterio

✓ = dentro del tope; ✗ = por encima. Entre paréntesis, lo peor y dónde.

| Regla (tope) | PE 30° | PE 60° | PE 90° | PE 120° | PE 130° |
|---|---|---|---|---|---|
| Hueso o cartílago en otro, cm² (0) | 0 ✓ | 0 ✓ | 0,21 ✗ (troquíter) | 0,16 ✗ (troquíter) | 0 ✓ |
| Cabeza separada de la glenoides, mm (1) | 0,38 ✓ | 0,26 ✓ | 0 ✓ | 0,04 ✓ | 0 ✓ |
| Cápsula/ligamento en hueso, vértices (6) | 14 ✗ (rodete) | 12 ✗ (rodete) | 13 ✗ (rodete) | 15 ✗ (rodete) | 23 ✗ (cápsula en el húmero) |
| … mm (2) | 2 ✓ | 3 ✗ | 3 ✗ | 3 ✗ (cápsula EC) | 4 ✗ (coracohumeral) |
| Una pieza por delante de su fascia, mm² (90; 280) | 131 ✗ | 306 ✗ | 320 ✗ | 448 ✗ | 493 ✗ (dorsal ancho, todas) |
| Todo lo que asoma por la fascia, mm² (130/690/850/1270) | 480 ✗ | 937 ✗ | 1 374 ✗ | 2 047 ✗ | 2 358 ✗ |
| Pieza honda (capas 7–9), mm² (85) | 126 ✗ | 140 ✗ | 198 ✗ | 259 ✗ | 313 ✗ (la escápula, de lado) |
| Cara de dentro, mm² (5; 30) | 20 ✗ | 34 ✗ | 126 ✗ | 914 ✗ | 650 ✗ (dorsal ancho) |
| Otra cosa por delante de la piel, mm² (2/10/35) | 299 ✗ | 907 ✗ | 1 271 ✗ | 1 640 ✗ | 1 877 ✗ (subcutáneo, luego dorsal ancho) |
| Piel: triángulos vueltos (5/35/180/290) | 54 ✗ | 94 ✗ | 143 ✓ | 169 ✓ | 192 ✓ |

| Regla (tope) | F 30° | F 60° | F 90° | F 120° | F 130° |
|---|---|---|---|---|---|
| Hueso o cartílago en otro, cm² (0) | 0 ✓ | 0 ✓ | 0 ✓ | 0 ✓ | 0 ✓ |
| Cabeza separada de la glenoides, mm (1) | 0,37 ✓ | 0,48 ✓ | 0,39 ✓ | 0,33 ✓ | 0,45 ✓ |
| Cápsula/ligamento en hueso, vértices (6) | 17 ✗ (rodete) | 9 ✗ | 16 ✗ (cápsula) | 10 ✗ | 13 ✗ (rodete) |
| … mm (2) | 2 ✓ | 3 ✗ | 3 ✗ | 3 ✗ | 3 ✗ (cápsula EC) |
| Una pieza por delante de su fascia, mm² (90; 280) | 126 ✗ | 189 ✗ | 203 ✗ (dorsal ancho) | 218 ✓ | 225 ✓ |
| Todo lo que asoma por la fascia, mm² (130/690/850/1270) | 480 ✗ | 1 232 ✗ | 1 497 ✗ | 2 209 ✗ | 2 745 ✗ (tríceps, dorsal ancho, bíceps) |
| Pieza honda (capas 7–9), mm² (85) | 122 ✗ | 101 ✗ | 140 ✗ | 203 ✗ | 214 ✗ (escápula; desde 115°, la cápsula por debajo) |
| Cara de dentro, mm² (5; 30) | 25 ✗ | 452 ✗ | 1 136 ✗ | 1 478 ✗ | 1 141 ✗ (dorsal ancho) |
| Otra cosa por delante de la piel, mm² (2/10/35) | 295 ✗ | 1 260 ✗ | 1 771 ✗ | 2 752 ✗ | 3 076 ✗ (subcutáneo) |
| Piel: triángulos vueltos (5/35/180/290) | 52 ✗ | 508 ✗ | 632 ✗ | 706 ✗ | 736 ✗ |

| Regla (tope) | AC 30° | AC 60° | AC 90° | AC 120° | AC 130° |
|---|---|---|---|---|---|
| Hueso o cartílago en otro, cm² (0) | 0 ✓ | 0 ✓ | 1,67 ✗ (troquíter) | 1,28 ✗ (troquíter) | 0,44 ✗ (troquíter) |
| Cabeza separada de la glenoides, mm (1) | 0,45 ✓ | 0,23 ✓ | 0 ✓ | 0 ✓ | 0 ✓ |
| Cápsula/ligamento en hueso, vértices (6) | 18 ✗ | 13 ✗ | 16 ✗ | 16 ✗ | 28 ✗ (rodete) |
| … mm (2) | 2 ✓ | 3 ✗ | 3 ✗ | 4 ✗ | 6 ✗ (disco EC en la clavícula) |
| Una pieza por delante de su fascia, mm² (90; 280) | 99 ✗ | 263 ✗ | 322 ✗ | 380 ✗ | 446 ✗ (dorsal ancho, todas) |
| Todo lo que asoma por la fascia, mm² (130/690/850/1270) | 437 ✗ | 933 ✗ | 1 296 ✗ | 2 088 ✗ | 2 437 ✗ |
| Pieza honda (capas 7–9), mm² (85) | 119 ✗ | 153 ✗ | 234 ✗ | 259 ✗ | 277 ✗ (arteria braquial en la axila; a 30°, la escápula) |
| Cara de dentro, mm² (5; 30) | 20 ✗ | 41 ✗ | 106 ✗ | 311 ✗ | 353 ✗ (dorsal ancho; abajo, la vena basílica) |
| Otra cosa por delante de la piel, mm² (2/10/35) | 261 ✗ | 936 ✗ | 1 415 ✗ | 1 886 ✗ | 2 095 ✗ (subcutáneo, luego dorsal ancho) |
| Piel: triángulos vueltos (5/35/180/290) | 50 ✗ | 64 ✗ | 92 ✓ | 134 ✓ | 182 ✓ |

### Qué pasa

- **Hueso en hueso:** 0 en la flexión en todo el rango; en el plano escapular, 0 salvo el troquíter de 90 a 115° (0,07–0,32 cm²); en
  la abducción, 0 hasta 60°. **La escápula ya no entra en el tórax** en ningún movimiento ni ángulo (era hasta 23,7 cm² en el paso 3):
  lo quita el deslizamiento escapulotorácico, que se aparta de la fuente como mucho 6,75° (plano escapular) y 5,5–7° (flexión y
  abducción).
- **La cabeza en la glenoides:** a menos de 0,6 mm más que en reposo en todas (tope 1 mm).
- **La piel lineal es la de la herramienta:** la pose del visor real = la de la herramienta (0 mm); «pegado al hueso» 0,82 %.
- **El ritmo de la escápula, la rotación axial y el plano** son los medidos en los sujetos (Henninger 2025), los tres con la misma
  cuenta; ninguna cifra cinemática sin fuente (lo del modelo, rotulado: el deslizamiento, el plano de 14° al primer ángulo, las formas).
- **La piel vuelta** en el plano escapular y la abducción desde 90°, y **una pieza por fascia** en la flexión desde 115°.

### Qué no pasa, y por qué

| Lo que falla | Dónde | Es | Estado |
|---|---|---|---|
| Troquíter bajo el acromion | PE 90–115° (≤ 0,32 cm²), AC 90–130° (≤ 1,67 cm²) | la cabeza no se traslada (fase iv, sin fuente) | **Límite aceptado** (decisión 3 del 3c y 1 del 3e) |
| Dorsal ancho por la fascia, cara de dentro del dorsal ancho, lo de por delante de la piel y la piel vuelta en la flexión | la axila, en los tres | el pliegue piel con piel y el dorsal ancho retorcido: ni la piel lineal ni las formas por rayos lo hacen | **Límite aceptado** (decisión 4 del 3c; decisión 2 del 3e: la prueba con pesos, descartada) |
| Porción larga del tríceps por la fascia braquial | flexión, 95–200 mm² en una vista (600–850 sumadas las vistas, de 115 a 130°) | la fascia con el campo suave de pesos | **Límite aceptado** (decisión 2 del 3e) |
| Cápsula, rodete y ligamentos en el hueso | todos, 9–28 vértices y 2–6 mm | el rodete va rígido con la escápula y roza la cabeza; la cápsula y el disco esternoclaviculares en el manubrio y la 1.ª costilla al girar la clavícula (deslizamiento); el coracohumeral a 125–130° | **Sin decidir** (no es límite aceptado) |
| Pieza honda (capas 7–9) a la vista | todos, 100–313 mm² | sobre todo la escápula vista de lado entre el deltoides y el trapecio; en la abducción, la arteria braquial en la axila; en la flexión desde 115°, la cápsula por debajo | **Sin decidir**: lo de la axila es la axila; la escápula de lado, sin estudiar |
| Lo que asoma por la fascia fuera de la axila | pectoral mayor (clavicular y esternocostal) y trapecio, 60–300 mm² sumadas | la fascia pectoral y la cervical con el campo suave | **Sin decidir** |
| Lo de por delante de la piel a 30–60° | 260–1 260 mm² (tope 2–10) | el subcutáneo por la piel ya a 30°, en la axila | parte de la axila; **sin decidir** si se acepta desde 30° |
| Piel vuelta a 30–60° | PE y AC, 50–94 (tope 5/35) | la axila | parte de la axila |

**El criterio no se cumple.** Con los límites aceptados fuera, lo que queda sin decidir es la cápsula, el rodete y los ligamentos en el
hueso (en todas las poses), la escápula a la vista de lado y lo que asoma por la fascia pectoral y la cervical. Las elevaciones quedan
**cerradas como tanda (i) con estos límites**, pendiente de que el usuario decida qué hacer con lo «sin decidir».

### Pendiente y decisiones para el usuario

1. **La cápsula, el rodete y los ligamentos en el hueso** (9–28 vértices, 2–6 mm, tope 6 y 2): ¿límite, o atacarlo? Opciones: que el
   rodete deje de ir rígido con la escápula (con piel y formas, como la cápsula), y que el deslizamiento vigile también la cápsula y el
   disco esternoclaviculares.
2. **La escápula vista de lado** entre el deltoides y el trapecio (la «pieza honda», 100–313 mm²): ¿lo estudio o es límite?
3. **Lo que asoma por la fascia pectoral y la cervical** (pectoral mayor y trapecio, fuera de la axila): ¿límite o arreglo?
4. **Lo que se ve a través de la piel ya a 30°** (el subcutáneo en la axila): ¿se cuenta como la axila?
5. Siguen: la axila (contacto piel con piel), las rotaciones (tanda ii), la traslación de la cabeza (tanda iv: el troquíter).

## Paso 4: las rotaciones (tanda ii) y la cápsula, el rodete y los ligamentos fuera del hueso (2026-12-13; pendiente de revisión del usuario)

### Decisiones del usuario (2026-12-13), sobre los pendientes del cierre de las elevaciones

1. **Elevaciones (tanda i) cerradas con sus límites:** el troquíter bajo el acromion, la axila (incluida la piel destapada desde
   30°), el tríceps en la flexión, la escápula vista de lado y lo que asoma por la fascia pectoral y la cervical fuera de la axila.
   Pasan a la lista de límites aceptados (las cuatro «sin decidir» del cierre, salvo la primera, que es la de abajo).
2. **Cápsula, rodete y ligamentos dentro del hueso:** se atacan ahora, al empezar las rotaciones.

Y la tarea: la cápsula y los ligamentos glenohumerales (superior, medio e inferior) y el coracohumeral como bandas con las inserciones
de las huellas de Z-Anatomy, que no entren en el hueso en ninguna pose; su alargamiento por pose con la escala de colores de la
rodilla **solo si hay fuente leída** de qué banda se tensa en qué posición (si no, sin colores y rotulado); las rotaciones externa e
interna con el brazo al lado (codo a 90°) y a 90° de abducción, con cinemática in vivo leída. Reglas de siempre: criterio antes y
después, ningún tope se sube, ninguna cifra sin fuente, la rodilla no cambia, las formas aparte (peso y carga medidos).

### Las rotaciones: la fuente (Henninger 2025, ERaR y ERa90)

El mismo depósito de los pasos 3c–3e (Zenodo 10.5281/zenodo.17632996, v1.2, CC BY 4.0; descargado otra vez el 2026-12-13) trae dos
rotaciones dinámicas, según su README: **ERaR**, «internal to max external rotation and back, with the arm hanging at the side, elbow
flexed 90 degrees, thumb up» (19 sujetos: uno no la tiene), y **ERa90**, lo mismo «with the arm at roughly 90 degrees of humerothoracic
coronal plane elevation, elbow flexed 90 degrees» (20). No hace falta otra fuente ni subagentes para la cinemática. Cálculo mío,
`tools/modelo-3d/henninger-rotaciones.py` (usa los marcos de la ISB de `henninger-ritmo.py`):

- **El valor de la rotación** (externa +) es el ángulo del antebrazo (con el codo a 90°, el X del húmero de la ISB, normal al plano
  cabeza–epicóndilos) en el plano perpendicular al eje del húmero, desde «hacia delante»: con el brazo al lado, el X del tórax; con el
  brazo separado, Y del tórax × eje del húmero (la externa sube el antebrazo). Es geometría de los puntos, sin secuencia de Euler: la
  Y-X'-Y'' es singular con el brazo al lado. El motor lo mide igual (`rotacionClinica()`).
- **Fase:** de la interna máxima a la externa máxima; cada sujeto interpolado a cada 10° de rotación; el rango, **lo que cubren todos**
  (como en las elevaciones): ERaR de **−40 a 30°** (empiezan entre 88 y 49° de interna y llegan a 31–83° de externa); ERa90 de **20 a
  70°** (empiezan entre 56° de interna y 14° de externa y llegan a 73–105°).
- **ERaR** (19): la escápula casi no se mueve: rotación interna 33,9 → 29,8° (unos 4° de retracción de −40 a 30°), rotación superior
  4,2 → 4,1°, basculación posterior −11,8 → −12,1°. Elevación humerotorácica 14,1–15,5° (el reposo del modelo, 14°), plano 13–17° (DE
  31°: con el brazo al lado el plano no está definido).
- **ERa90** (20): elevación 81,1 → 84,3°, **plano 11,8 → 14,0°** (instruido en el coronal); la escápula, rotación interna 32,5 → 32,3°,
  rotación superior 23,9 → 31,1°, basculación posterior −2,9 → 3,3° de 20 a 70°.
- **El reposo de la fuente:** ERaR a 0° (32,25 / 4,02 / −11,73°, a 14,1° de elevación, la del reposo del modelo). Las dos rotaciones
  usan el **cambio** desde ahí, como las elevaciones usan el cambio desde su reposo.
- **Lo que no se usó:** la pose estática y la rotación interna a la espalda (IRaM, IRaB: tanda iii). Kolz 2021 (otro depósito, los
  mismos sujetos) trae también la rotación con el brazo al lado, pero con su escápula, que no es la de la ISB: no se usa.

### Las rotaciones: el movimiento (`data/movimientos3d.js`, `rotacion_0` y `rotacion_90`; motor: `hombro.rotacion`)

- **«Rotación, brazo al lado»** (`rotacion_0`, de −40 a 30°, referencia 0): el húmero se queda en el reposo del modelo y gira alrededor
  de su eje largo lo que pide el valor; la escápula gira el cambio de la tabla. **Sin cifra propia:** en el reposo del modelo la
  rotación es 0 (el recorte no deja los epicóndilos: el X del húmero se toma como el X del tórax perpendicular a la diáfisis, como
  desde el paso 3b).
- **«Rotación a 82° (plano de 13°)»** (`rotacion_90`, de 20 a 70°, referencia 20): el húmero va, para cada valor, a la elevación y el
  plano que midieron los sujetos (tablas `rotacion.elevacion` y `rotacion.plano`) y gira lo que pide el valor. Como en el paso 3d, **el
  plano medido va en el nombre**: no es «a 90° en el plano de la escápula» (lo que pedía la tarea), sino lo que hicieron los sujetos
  (decisión abajo). Al entrar, el brazo pasa del reposo a la postura de 20° (como la base de un test de la rodilla).
- **Base de los tests como pose de varios valores (punto 9 de la sección 5.3):** no hace falta todavía: la postura de la rotación a 90°
  sale de la propia fuente (elevación y plano por valor). Queda para los tests de la tanda (aprehensión, etc.).
- **Deslizamiento** (`hombro-contacto.mjs`, el mismo de las elevaciones; `--comprobar` pasa en los cinco movimientos): con el brazo al
  lado la escápula no llega al tórax; la clavícula se retrae hasta 1,75° y la acromioclavicular se separa hasta 0,5 mm para que no se
  metan una en otra. A 82°, con la escápula de la fuente, el borde medial entra 5–6 mm en las costillas; se aparta de la fuente como
  mucho 3,75° (rotación superior a 60–70°), con la clavícula hasta 5° de retracción, 8° de elevación y 17,25° de rotación posterior y la
  acromioclavicular separada hasta 1,7 mm. Sin cero en la referencia (el brazo ya está separado). Cifras del modelo, rotuladas.
- **El motor** (`lib/movimiento3d.js`): `rotacionClinica()`, `deltaRotacion()` y `humeroRotacion()`; `problemasHombro()` comprueba la
  rotación (brazo, tablas, `ritmo.reposo`, rango dentro de lo que mide la fuente). Las elevaciones van por el mismo camino de antes.
- **El visor:** el valor dice «30° ext.» / «40° int.», como el test de rotación de la rodilla.

### Cápsula y ligamentos: ¿qué banda se tensa? (fuentes leídas; sin colores)

La búsqueda la hizo un subagente; las cifras que cito las comprobé yo en el XML de PMC (eutils).

- **Massimini 2012** (J Orthop Surg Res 7:29, PMC3403937, CC BY 2.0; leído entero): 5 hombros sanos, RM + fluoroscopia doble, abducción
  **coronal** a 0, 45 y 90° y, a 90°, rotación externa de 90°, externa máxima e interna máxima. Alargamiento (%, respecto a 0° de
  abducción; longitud = curva que envuelve la cabeza entre los centroides de las inserciones) **solo en el texto** (las longitudes, en
  figuras): AB-IGHL +105,9 % a 45° y +174,6 ± 80,5 % a 90° con la externa máxima; PB-IGHL +100,9 ± 70,0 % a 90° con la interna máxima;
  MGHL +82,2 % con la externa máxima; SGHL +22,5 % a 45° y −12,1 % a 90°. **No da el brazo al lado, ni el coracohumeral, ni cifras entre
  esas posiciones** (DE muy grandes, n = 5).
- **Nourissat 2024** (J Exp Orthop 11(1):e12014, PMC10924754, CC BY 4.0; cadáver, 12 hombros de 64–78 años, a ojo con goniómetro): el
  ángulo al que cada banda del glenohumeral inferior se tensa primero: con el brazo al lado, la anterior a **97 ± 9° de externa** y la
  posterior a **64 ± 9° de interna**; a 90° de abducción, la anterior a **81 ± 19° de externa**. Sin cifras del superior, el medio ni el
  coracohumeral.
- **El coracohumeral:** ninguna fuente abierta leída da su longitud ni su tensión por ángulo (solo elastografía cualitativa, sin abrir).
- **Consecuencia:** ninguna fuente da el alargamiento de cada banda a lo largo de los rangos de las rotaciones (−40 a 30° y 20 a 70°):
  lo que dicen cae fuera (Nourissat) o solo en posiciones sueltas de otro plano (Massimini). Con la regla de la tarea, **los ligamentos
  van sin colores** y la nota de cada rotación lo dice, con las dos fuentes (las dos en `data/referencias.js`). El alargamiento
  geométrico del modelo no se pinta (como en la rodilla sin curva de fuente).

### Arreglo: las bandas y las formas (`hombro-bandas.mjs`, `hombro-formas.mjs`)

Lo que fallaba en el cierre (9–28 vértices, 2–6 mm): el **rodete**, rígido con la escápula, contra la cabeza; la **cápsula** atrapada
entre la cabeza y la glenoides; los discos y la cápsula de las dos articulaciones de la clavícula; el coracohumeral arriba. Tres cambios:

1. **Bandas entre sus inserciones** (`tools/modelo-3d/hombro-bandas.mjs`, nuevo; en el exportador después del esqueleto): la cápsula
   glenohumeral, los tres glenohumerales y el coracohumeral reparten su peso solo entre la escápula y el húmero (la cadena de
   intermedios escápula–húmero) según dónde está cada vértice entre sus dos huellas, f = dE / (dE + dH); a menos de 1,5 mm de un hueso
   (su huella en Z-Anatomy), del todo con él. Huellas medidas (escápula / húmero): cápsula 195 / 1 445 mm² (la cápsula de Z-Anatomy va
   pegada a la cabeza), superior 10 / 58, medio 11 / 69, inferior 8 / 56, coracohumeral 1 / 21 mm². Antes, con el campo suave de 22 mm,
   los extremos no iban del todo con su hueso.
2. **Formas también en las rígidas blandas:** el rodete, el coracoacromial, el transverso superior de la escápula, el humeral transverso y
   la vaina intertubercular (`FORMAS_RIGIDAS`). El visor las pone igual en una malla sin piel.
3. **«Fuera del hueso» en tres pasadas y lo atrapado:** si al sacar un vértice de un hueso cae en otro (la cápsula entre la cabeza y la
   glenoides), sale por la suma de las dos salidas, a pasos de 0,5 mm, hasta quedar fuera de los dos (como mucho 8 mm).

**Medido por separado (lección 14, copias fuera del repo):** con solo las bandas y las pasadas, la cápsula a 120–130° en el plano escapular
**empeoraba** (15–23 → 38–42 vértices): quedaba atrapada entre la cabeza y la glenoides; sin las bandas, igual (38–48). Con lo atrapado
(3), baja a 1–9 en todos. Se queda la combinación de los tres.

### Criterio: antes → después

`medir-hombro.mjs --visor` (la pose de la herramienta = visor real: **0 mm** en 820 vértices de 10 piezas, con el rodete y el
glenohumeral inferior, que llevan formas, a 70° de la rotación a 82°, a 130° del plano escapular y a −40° con el brazo al lado). **Para
las rotaciones el tope es el de la banda de su elevación** (14° con el brazo al lado, 81–84° a 82°): el valor no es la elevación. Es la
misma tabla de topes; **ningún tope se ha subido**.

**Elevaciones**, `main` (cierre) → paso 4:

| Regla (tope) | PE 30° | PE 60° | PE 90° | PE 120° | PE 130° | F 30° | F 60° | F 90° | F 120° | F 130° | AC 30° | AC 60° | AC 90° | AC 120° | AC 130° |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Hueso o cartílago en otro, cm² (0) | 0 → 0 | 0 → 0 | 0,21 → 0,21 ✗ | 0,16 → 0,16 ✗ | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 1,67 → 1,67 ✗ | 1,28 → 1,28 ✗ | 0,44 → 0,44 ✗ |
| Cabeza separada de la glenoides, mm (1) | 0,38 → **0,54** | 0,26 → 0,26 | 0 → **0,1** | 0,04 → 0,04 | 0 → 0 | 0,37 → **0,51** | 0,48 → **0,53** | 0,39 → **0,35** | 0,33 → 0,33 | 0,45 → 0,45 | 0,45 → **0,48** | 0,23 → **0,1** | 0 → 0 | 0 → 0 | 0 → 0 |
| Cápsula/ligamento en hueso, vértices (6) | 14 → **2** | 12 → **4** | 13 → **5** | 15 → **4** | 23 → **7** ✗ | 17 → **2** | 9 → **2** | 16 → **3** | 10 → **5** | 13 → **5** | 18 → **1** | 13 → **7** ✗ | 16 → **9** ✗ | 16 → **9** ✗ | 28 → **9** ✗ |
| … mm (2) | 2 → **3** ✗ | 3 → 3 ✗ | 3 → 3 ✗ | 3 → 3 ✗ | 4 → **3** ✗ | 2 → **3** ✗ | 3 → 3 ✗ | 3 → 3 ✗ | 3 → 3 ✗ | 3 → 3 ✗ | 2 → **3** ✗ | 3 → 3 ✗ | 3 → 3 ✗ | 4 → **3** ✗ | 6 → **3** ✗ |
| Una pieza por delante de su fascia, mm² (90; 280) | 130,5 → 130,5 ✗ | 306 → 306 ✗ | 319,5 → 319,5 ✗ | 447,8 → 447,8 ✗ | 492,8 → 492,8 ✗ | 126 → 126 ✗ | 189 → 189 ✗ | 202,5 → 202,5 ✗ | 218,3 → 218,3 | 225 → 225 | 99 → 99 ✗ | 263,3 → 263,3 ✗ | 321,8 → 321,8 ✗ | 380,3 → 380,3 ✗ | 445,5 → 445,5 ✗ |
| Todo lo que asoma por la fascia, mm² (130/690/850/1270) | 480,2 → 480,2 ✗ | 937,3 → 937,3 ✗ | 1374 → **1347** ✗ | 2047,3 → **2049,5** ✗ | 2357,6 → **2362,1** ✗ | 480,2 → 480,2 ✗ | 1231,9 → **1231,8** ✗ | 1497,4 → **1501,9** ✗ | 2209,2 → 2209,2 ✗ | 2744,6 → **2742,4** ✗ | 437,2 → 437,2 ✗ | 932,8 → **946,4** ✗ | 1295,5 → **1291** ✗ | 2088,2 → **2095** ✗ | 2436,6 → **2423** ✗ |
| Pieza honda (capas 7–9), mm² (85) | 126 → 126 ✗ | 139,5 → 139,5 ✗ | 198 → 198 ✗ | 258,8 → **261** ✗ | 312,8 → **308,3** ✗ | 121,5 → 121,5 ✗ | 101,3 → 101,3 ✗ | 139,5 → 139,5 ✗ | 202,5 → 202,5 ✗ | 213,8 → 213,8 ✗ | 119,3 → 119,3 ✗ | 153 → 153 ✗ | 234 → 234 ✗ | 258,8 → 258,8 ✗ | 276,8 → 276,8 ✗ |
| Cara de dentro, mm² (5; 30) | 20,3 → 20,3 ✗ | 33,8 → 33,8 ✗ | 126 → 126 ✗ | 913,5 → 913,5 ✗ | 650,3 → **729** ✗ | 24,8 → 24,8 ✗ | 452,3 → 452,3 ✗ | 1136,3 → 1136,3 ✗ | 1478,3 → 1478,3 ✗ | 1140,8 → 1140,8 ✗ | 20,3 → 20,3 ✗ | 40,5 → 40,5 ✗ | 105,8 → 105,8 ✗ | 310,5 → 310,5 ✗ | 353,3 → 353,3 ✗ |
| Otra cosa por delante de la piel, mm² (2/10/35) | 299,3 → 299,3 ✗ | 906,8 → 906,8 ✗ | 1271,3 → 1271,3 ✗ | 1640,3 → 1640,3 ✗ | 1876,5 → 1876,5 ✗ | 294,8 → 294,8 ✗ | 1260 → **1262,3** ✗ | 1770,8 → 1770,8 ✗ | 2751,8 → 2751,8 ✗ | 3075,8 → 3075,8 ✗ | 261 → 261 ✗ | 936 → 936 ✗ | 1415,3 → 1415,3 ✗ | 1885,5 → 1885,5 ✗ | 2094,8 → 2094,8 ✗ |
| Piel: triángulos vueltos (5/35/180/290) | 54 → **55** ✗ | 94 → **95** ✗ | 143 → **146** | 169 → **175** | 192 → **201** | 52 → **53** ✗ | 508 → **510** ✗ | 632 → **633** ✗ | 706 → **705** ✗ | 736 → **738** ✗ | 50 → **49** ✗ | 64 → **63** ✗ | 92 → **93** | 134 → **139** | 182 → **181** |

**Rotaciones**, sin arreglo (el movimiento nuevo con el `.glb` de `main`: sin bandas ni formas de rotación) → paso 4:

| Regla (tope) | R0 -40° | R0 -20° | R0 20° | R0 30° | R90 20° | R90 40° | R90 60° | R90 70° |
|---|---|---|---|---|---|---|---|---|
| Hueso o cartílago en otro, cm² (0) | 0,05 → 0,05 ✗ | 0,03 → 0,03 ✗ | 0 → 0 | 0 → 0 | 1,04 → 1,04 ✗ | 1,26 → 1,26 ✗ | 0,25 → 0,25 ✗ | 0 → 0 |
| Cabeza separada de la glenoides, mm (1) | 0,14 → **0,2** | 0,17 → **0,16** | 0,51 → **0,4** | 0,58 → 0,58 | 0 → **0,1** | 0,01 → **0** | 0 → 0 | 0 → 0 |
| Cápsula/ligamento en hueso, vértices (6) | 47 → **4** | 17 → **7** ✗ | 6 → **2** | 15 → **1** | 84 → **2** | 103 → **6** | 116 → **5** | 127 → **5** |
| … mm (2) | 4 → **3** ✗ | 3 → 3 ✗ | 3 → 3 ✗ | 3 → 3 ✗ | 5 → **3** ✗ | 5 → **3** ✗ | 5 → **3** ✗ | 5 → **4** ✗ |
| Una pieza por delante de su fascia, mm² (90; 280) | 339,8 → **270** ✗ | 148,5 → **144** ✗ | 112,5 → **148,5** ✗ | 216 → **180** ✗ | 283,5 → **290,3** ✗ | 524,3 → **276,8** ✗ | 686,3 → **308,3** ✗ | 785,3 → **326,3** ✗ |
| Todo lo que asoma por la fascia, mm² (130/690/850/1270) | 3484,3 → **1299,3** ✗ | 907,9 → **728,1** ✗ | 596,8 → **632,8** ✗ | 1141,4 → **851,1** ✗ | 3450,8 → **1335,9** ✗ | 4882,3 → **1423,9** ✗ | 6590,7 → **1831,5** ✗ | 7717,8 → **2288,6** ✗ |
| Pieza honda (capas 7–9), mm² (85) | 81 → 81 | 78,8 → 78,8 | 29,3 → 29,3 | 42,8 → 42,8 | 198 → 198 ✗ | 225 → 225 ✗ | 222,8 → 222,8 ✗ | 290,3 → **254,3** ✗ |
| Cara de dentro, mm² (5; 30) | 81 → **6,8** ✗ | 6,8 → **4,5** | 20,3 → 20,3 ✗ | 67,5 → **60,8** ✗ | 72 → 72 ✗ | 182,3 → 182,3 ✗ | 137,3 → **184,5** ✗ | 171 → **220,5** ✗ |
| Otra cosa por delante de la piel, mm² (2/10/35) | 573,8 → **582,8** ✗ | 297 → **245,3** ✗ | 112,5 → 112,5 ✗ | 150,8 → 150,8 ✗ | 1122,8 → 1122,8 ✗ | 1210,5 → **1208,3** ✗ | 1838,3 → 1838,3 ✗ | 1998 → 1998 ✗ |
| Piel: triángulos vueltos (5/35/180/290) | 59 → **57** ✗ | 27 → **28** ✗ | 33 → 33 ✗ | 53 → 53 ✗ | 97 → **98** | 107 → **112** | 152 → **160** | 221 → **233** ✗ |

- **Cápsula, rodete y ligamentos en el hueso:** de 9–28 vértices (cierre) a **1–9** en los ángulos de las formas (cada 10°): dentro del
  tope (6) en todas menos el plano escapular a 130° (7) y la abducción de 60 a 130° (7–9, el rodete y la cápsula); en las rotaciones,
  de 47–127 a **1–7** (por encima del tope solo a −20°, el rodete, 7). **Entre dos formas** (75, 105, 115, 125°; −35, 25, 45, 65°), la
  interpolación deja más: 11–18 vértices (la cápsula). Formas cada 5° lo bajarían, con el doble de peso del archivo de formas.
- **«… mm»** sigue en 3 (4 en algunas): la regla toma la profundidad de **todos** los vértices de la pieza que están dentro, también los
  que ya lo estaban en reposo (la huella de Z-Anatomy metida en el hueso), en cuanto hay uno nuevo. La de los vértices **nuevos**
  (`mmNuevos`, que la herramienta ahora informa sin cambiar la regla): 1–2 mm en casi todas; 3 mm en el plano escapular a 105°, el rodete
  a −40/−35° y la cápsula a 45° de la rotación a 82°; 4 mm a 25° con el brazo al lado.
- **Lo demás de las elevaciones no cambia** (fascia, piel, «pieza honda»: diferencias de ruido), salvo la cara de dentro del plano
  escapular a 130° (650 → 729 mm², el dorsal ancho en la axila: las tres pasadas lo sacan más del húmero) y 1–9 triángulos vueltos más de
  la piel. La cabeza en la glenoides, hasta 0,54 mm (tope 1).
- **Rotaciones, lo que queda:** el **troquíter bajo el acromion** a 82° (1,04–1,26 cm² de 20 a 40°, 0,25 a 60°, 0 a 70°): el mismo de la
  abducción, a 8 mm del espacio subacromial (límite aceptado allí); 3–5 mm² del húmero en la escápula en la rotación interna con el brazo
  al lado (sin estudiar dónde); **la axila** a 82° (el dorsal ancho por la fascia, la piel y su cara de dentro), como en las elevaciones;
  y con el brazo al lado, el **pectoral mayor clavicular por la fascia** (144–270 mm² en una vista, tope 90) y lo de por delante de la
  piel (110–580 mm², tope 2: el subcutáneo en la axila; con la decisión 1, límite de la axila).

### Peso y carga (formas aparte)

- `hombro.glb`: 2 252 096 → **2 254 580 bytes** (los pesos de las bandas). `hombro-formas.glb`: 1,79 → **2,49 MB** (52 piezas en vez de
  46 y 49 formas por pieza en vez de 36: las 13 de las rotaciones). La prueba avisa desde 2,5 MB: queda justo por debajo.
- `medir-carga.mjs`, móvil de gama media emulado (CPU 4×, 1,6 Mbit/s, 150 ms), sin caché, mediana de 3: **hasta el visor listo 28,1 s**
  (paso 3e: 29,0); **entrar en el primer movimiento, 14,6 s** (paso 3e: 11,1; llegan 2,43 MB de formas en vez de 1,79); los demás
  movimientos, 0,5 s; posar, 0,5 s. La rodilla no cambia.

### Datos, herramientas, pruebas y la rodilla

- `data/movimientos3d.js`: `rotacion_0` y `rotacion_90`. `data/referencias.js`: Massimini 2012 y Nourissat 2024 (las citan las notas).
- `lib/movimiento3d.js`: `hombro.rotacion` (arriba). `lib/modelo3d.js`: `pesosFormasHombro()` admite ángulos negativos («m40») y una forma
  en la referencia (en las elevaciones da lo mismo que antes; una prueba lo vigila); `nombreFormaHombro()`.
- Visor (`entrena-3d.js`): formas del hombro también en mallas sin piel; «ext.»/«int.» en las rotaciones del hombro.
- Herramientas: `henninger-rotaciones.py` y `hombro-bandas.mjs` (nuevas); `hombro-formas.mjs` (rígidas, pasadas, lo atrapado, las
  rotaciones); `hombro-contacto.mjs` (el brazo separado no tiene cero en la referencia); `medir-hombro.mjs` (elevación de la pose en las
  rotaciones, `mmNuevos`, el visor comprueba también las rígidas con formas); `criterio-hombro.mjs` (las rotaciones, con el tope de la banda
  de su elevación); `capturas-hombro.mjs` (claves `i`/`e`, «z» de cerca); `exportar_hombro.py` (llama a `hombro-bandas.mjs`).
- Pruebas: las dos rotaciones (fuente, rango = tabla, sin extrapolar, el valor es la rotación clínica a 0,01°, la elevación de la tabla,
  la escápula = reposo + cambio + desvío, la cabeza en la glenoides), las formas con ángulos negativos y en la referencia, el rodete con
  formas sin piel, el deslizamiento de los cinco movimientos; el smoke entra en las dos rotaciones, las lleva de un extremo al otro y mira
  que el rodete y la cápsula tengan formas. Unitarias (93) y smoke, en verde.
- **La rodilla no cambia:** `rodilla.glb` y sus JSON sin tocar; en `lib/` solo la rama del hombro y las formas del hombro; las pruebas de la
  rodilla pasan igual.

### Revisión y decisiones del usuario (2026-12-24)

Aceptadas las cinco propuestas sobre las cuestiones de abajo:

1. La rotación se queda «a 82° (plano de 13°)», la postura medida.
2. Rangos con n ≥ 15, rotulando que en los extremos hay menos sujetos: **en otro PR**.
3. Ligamentos sin color; más adelante, solo en las posturas con cifra y cuando haya tests en ellas.
4. Sin formas cada 5°, por peso.
5. El troquíter es un límite aceptado, y **el visor lo dice**: campo `limite` en `data/movimientos3d.js`, una línea en el pie y la
   explicación en la leyenda. Medido con `medir-hombro.mjs`: abducción de 65 a 130° (0 a 60°), plano escapular de 90 a 118° (0 a 85 y
   a 125°) y rotación a 82° de 20 a 68° (0 a 70°; con el rango ampliado, desde 2°).

También se corrige la leyenda de los movimientos sin cifras de ligamentos: decía que el color indicaba cuánto se alargan y
enseñaba la escala, aunque van sin color. La rodilla no cambia.

### Los extremos de las rotaciones, con 15 sujetos o más (2026-12-24, decisión 2)

`rotacion_0`: de −40…30° a **−60…40°**. `rotacion_90`: de 20…70° a **0…80°**. Lo ya publicado no cambia: las filas antiguas de las tablas
(fuente y deslizamiento) son las mismas.

| | −60 | −50 | 40 | | 0 | 10 | 80 |
|---|---|---|---|---|---|---|---|
| Sujetos (de 19 · de 20) | 15 | 18 | 15 | | 15 | 19 | 16 |
| Rotación interna de la escápula: media directa → la usada | 35,06 → 34,42 | 34,16 → 34,2 | 28,09 → 28,2 | | 33,11 → 32,36 | 32,7 → 32,45 | 30,08 → 30,87 |
| Rotación superior | 5,31 → 5,15 | 4,66 → 4,48 | 3,76 → 4,12 | | 23,66 → 22,92 | 23,29 → 23,29 | 33,24 → 33,71 |
| Basculación posterior | −12,47 → −11,65 | −12,29 → −11,8 | −10,85 → −12,13 | | −4,34 → −3,65 | −3,91 → −3,37 | 5,92 → 5,84 |
| Troquíter bajo el acromion, cm² | 0 | 0 | 0 | | 0 | 0,45 | 0 |
| Cápsula, ligamento o rodete en hueso, vértices nuevos (6) | 4 | 2 | 5 | | 6 | 3 | 8 ✗ |
| Todo lo que asoma por la fascia, mm² (130 · 850) | 1628 ✗ | 1331 ✗ | 1414 ✗ | | 1442 ✗ | 1194 ✗ | 3098 ✗ |
| Otra cosa por delante de la piel, mm² (2 · 10) | 1188 ✗ | 983 ✗ | 176 ✗ | | 1080 ✗ | 952 ✗ | 2039 ✗ |

- **La media usada.** Donde faltan sujetos, la media directa salta solo porque cambia quién queda. Se suma, desde el último ángulo con
  todos, el cambio medio de los mismos sujetos entre un ángulo y el siguiente (`extender` en `henninger-rotaciones.py`). La diferencia con
  la directa es de 1,3° como mucho, muy por debajo de la DE entre sujetos (4–8°).
- **El visor lo dice:** `hombro.sujetos` y una línea en el pie («Extremo: medido en 15 de 19 sujetos» · «Medido en los 19 sujetos»). Entre
  dos ángulos cuenta el menor.
- **Deslizamiento.** A 80° la búsqueda se quedaba en un mínimo local a 9,5° de la fuente. Con más puntos de partida, solo en los extremos,
  la escápula queda a 2° de rotación interna, 1,5° de superior y 3° de basculación anterior.
- **Aspecto.** Los mismos defectos que en el resto del recorrido, y mayores en los extremos: la axila (dorsal ancho por la fascia y la
  piel) y, a 80°, la cápsula con 8 vértices en el hueso (tope 6).
- **Peso.** `hombro-formas.glb`: 2,49 → **2,84 MB** (seis ángulos más). El aviso de la prueba sube de 2,5 a 3 MB. `hombro.glb` es la misma
  malla (posiciones, normales y pesos iguales).

### Pendiente y decisiones para el usuario

1. **La rotación «a 90°» es la de los sujetos: 82° de elevación en un plano de 13°** (instruida en el coronal), no a 90° en el plano de la
   escápula. ¿Se queda así (como los planos medidos del paso 3d), o se monta en el plano escapular (sin fuente de la escápula en esa
   postura)?
2. **Los rangos son los que cubren todos los sujetos:** −40 a 30° con el brazo al lado y 20 a 70° a 82°. Los tests de la tanda (lag sign,
   aprehensión) necesitan la rotación máxima. ¿Ampliar con los que llegan (p. ej., n ≥ 15: −60 a 40° y 0 a 80°), rotulado?
3. **Colores de los ligamentos:** sin fuente por ángulo, van sin color. ¿Se quedan así, o se pintan solo en las posiciones con cifra
   (Massimini 2012 a 90° con la externa e interna máximas) cuando haya tests en esas posiciones?
4. **Lo que queda de la cápsula entre dos formas** (11–18 vértices a 5° de una forma): ¿formas cada 5° (el archivo de formas, ~5 MB) o
   límite?
5. **El troquíter a 82°** (hasta 1,26 cm²), el mismo de la abducción: ¿límite, como allí?
6. Siguen: la tanda iii (aducción horizontal, mano a la espalda: IRaM e IRaB de los mismos datos), la tanda iv (traslación de la cabeza) y
   los tests.
