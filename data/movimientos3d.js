// ============================================================
// PhysiQ-Assessment · DATA/MOVIMIENTOS3D.JS
// Movimientos del modo 3D de Entrena (bloques 0.3 y 0.4 de docs/entrena-3d.md, Fase R). El motor es
// lib/movimiento3d.js; aquí solo van los datos, por región. Dos tipos:
//   plano (todos): 'sagital' | 'frontal' | 'transversal' (PLANOS de lib/movimiento3d.js): el plano del
//     movimiento que hace o prueba; agrupa los tests en el menú Movimiento.
//   Giro: { id, nombre, articulacion,
//     mueve: ['tibia', 'perone'],           // huesos del modelo que giran (el resto queda quieto)
//     eje: ['<punto>', '<punto>'],           // dos puntos de modelos/<región>-puntos.json: el eje pasa
//                                            // por su punto medio y va del primero al segundo
//     rango: [min, max], referencia,         // grados
//     ligamentos?: { <pieza>: { puntos: [[ángulo, (L − L₀)/L₀], …], fuente, nota? } },
//                                            // cuánto se alarga cada uno, medido en la fuente (el color)
//     ocultar?: [<pieza>], notaOcultar?,     // lo que el movimiento no dibuja
//     acoplamientos?: [{ eje, mueve?, tramo: [desde, hasta], factor, fuente } | { acercar: [[ángulo, mm]], eje, mueve, punto, fuente }],
//     fuente: '<clave de data/referencias.js>', fuenteTexto, nota?, limite?: { corto, texto } }
//   Test (traslación): { id, nombre, tipo: 'traslacion', articulacion, mueve, direccion: 'anterior',
//     unidad: 'mm', rango, referencia, base: { movimiento, angulo }, carga: [<ligamento que carga>],
//     separa?: { direccion, tabla: [[valor, mm]…] },   // contacto: lo que se aparta para no entrar en el otro hueso
//     marcas?: [{ valor, texto }], freno?: '<freno sin pieza en el modelo, con carga: []>',
//     resaltar?: [<pieza sin tubo que se pinta en magenta>],
//     secundaria?: { piezas: [<ligamento>], fuente },  // freno secundario: carga, pero menos (violeta, no magenta)
//     lesion?: { pieza | piezas, corto, valor?, fuente?, texto? } | { pieza | piezas, corto, sinCifra }  // «Patología
//                                            // en 3D», niveles 1 y 2: `pieza` (una de `carga`) o `piezas` (de `carga`
//                                            // o `resaltar`, una estructura entera como la esquina posterolateral) se
//                                            // pintan rotas (discontinuas); `valor`, si lo hay, es una de las marcas
//                                            // (nunca una cifra nueva) y el deslizador acaba ahí; `texto`, de dónde
//                                            // sale. Sin cifra leída, `sinCifra` dice por qué.
//   Test (apertura): como la traslación, con `lado` (el que se abre) y `unidad`: 'mm' (lo que se separa ese lado) o
//     '°' (los grados que bascula la tibia, como el varo de Nau 2005).
//     flechaEn?: '<punto de la flecha; por defecto, la tuberosidad tibial>', fuente, fuenteTexto, nota }
//   alias (todos): nombres en inglés para buscar la escena (palabras clave de docs/catalogo-3d-rodilla.md);
//     solo nombres, sin contenido clínico (pendientes de revisión del usuario).
// Cada movimiento, su rango, su eje y cada «se tensa en…» salen de una fuente leída y pasan por la
// revisión del usuario (decisiones 2, 3 y 7 del plan).
// ============================================================

// Límite del modelo a la vista en el visor (`limite`, opcional; decisión del usuario, 2026-12-24): la tuberosidad mayor se
// solapa con el acromion porque la cabeza no se traslada. `corto` va siempre en el pie del movimiento y `texto`, en la leyenda.
const limiteTroquiter = (desde, hasta, cm2) => ({
  corto: 'Límite del modelo: el troquíter se solapa con el acromion. No indica pinzamiento.',
  texto: `De ${desde} a ${hasta}°, el troquíter y el acromion del modelo se solapan (hasta ${cm2} cm²), porque la cabeza del húmero no se traslada en él. Es un defecto del modelo: no indica pinzamiento ni a qué ángulo se produce.`,
});

export const MOVIMIENTOS_3D = {
  rodilla: [
    {
      id: 'flexion', alias: ['knee flexion'], plano: 'sagital', nombre: 'Flexión de rodilla', articulacion: 'rodilla',
      mueve: ['tibia', 'perone'],
      // Eje transepicondíleo: una aproximación. Kono 2018 lo da por más cercano al de flexión; Hancock
      // 2013 (cadáver) prefiere el cilíndrico, del que el transepicondíleo se separa una media de 5°.
      eje: ['epicondilo_femoral_lateral', 'epicondilo_femoral_medial'],
      rango: [0, 140], referencia: 0,
      fuente: 'Kono 2018',
      fuenteTexto: 'Kono 2018 (rango, en carga) · Kono 2020 (cambio de longitud de los ligamentos) · eje: Hancock 2013 · rótula: Nha 2008 (basculación) y Rajagopal 2016 (se mete en la escotadura)',
      nota: 'Bisagra alrededor del eje transepicondíleo, una aproximación (Hancock 2013); sin la rotación automática de la tibia, en la que las fuentes no coinciden. La rótula bascula alrededor del mismo eje lo que mide Nha 2008 y se mete en la escotadura como la del modelo de OpenSim de Rajagopal 2016, hasta tocar el fémur (nuestros huesos no son los suyos: a 90°, 11 mm en vez de 17,5), sin su desplazamiento lateral ni su inclinación; la basculación se queda quieta pasados los 135° y el acercamiento pasados los 120°.',
      // La rótula (bloque 0.4b): flexión respecto al fémur alrededor del eje transepicondíleo, Nha 2008
      // (in vivo, en carga): 8,1° a 0°, 21,7° a 30°, 66,1° a 90° y 94,8° a 135°. Se cuenta desde la posición
      // del modelo a 0° (los 8,1° de partida ya son su sitio), por tramos en línea recta.
      acoplamientos: [
        { eje: ['epicondilo_femoral_lateral', 'epicondilo_femoral_medial'], mueve: ['rotula'], tramo: [0, 30], factor: 0.4533, fuente: 'Nha 2008' },
        { eje: ['epicondilo_femoral_lateral', 'epicondilo_femoral_medial'], mueve: ['rotula'], tramo: [30, 90], factor: 0.74, fuente: 'Nha 2008' },
        { eje: ['epicondilo_femoral_lateral', 'epicondilo_femoral_medial'], mueve: ['rotula'], tramo: [90, 135], factor: 0.6378, fuente: 'Nha 2008' },
        // Y se mete en la escotadura (usuario, 2026-12): se acerca al eje como el origen de la rótula al centro de
        // la rodilla en el modelo de OpenSim de Rajagopal 2016 (licencia MIT, © 2015 Stanford University;
        // patellofemoral_r, translation1/2 a cada 10°: 53,5 mm a 0°, 36 a 90°, 29,4 a 120°, o sea 1,1 · 2,5 ·
        // 4,4 · 6,4 · 8,5 · 10,5 · 12,7 · 15,1 · 17,5 · 20 · 22,1 · 24,1 mm más cerca de 10° a 120°), pero
        // nuestros huesos no son los suyos y con esas cifras la rótula se metía hasta 7 mm en el fémur. Así que
        // cada valor es el menor de dos: el de Rajagopal y el que deja la rótula a la misma distancia del fémur
        // que a 0° (3,6 mm, el hueco del cartílago), medido con el .glb a cada 10°. Desde 20° manda el contacto.
        // Medido en el polo inferior de nuestra rótula; fijo pasados los 120°, donde termina su tabla.
        { acercar: [[0, 0], [10, 1.1], [20, 1.2], [30, 2.3], [40, 3.3], [50, 5.2], [60, 7.2], [70, 7.8], [80, 8.7], [90, 11.1], [100, 12.8], [110, 13], [120, 12.7]],
          eje: ['epicondilo_femoral_lateral', 'epicondilo_femoral_medial'], mueve: ['rotula'], punto: 'polo_inferior_rotula', fuente: 'Rajagopal 2016' },
      ],
      ligamentos: {
        // Kono 2020, en cuclillas: −30,15 % de 0° a 120° y −12,85 % a 150°.
        lca: { puntos: [[0, 0], [120, -0.3015], [150, -0.1285]], fuente: 'Kono 2020' },
        // Kono 2020: se alarga hasta un 37,6 % en cuclillas (que llegan a 145,5°, Kono 2018).
        lcp: { puntos: [[0, 0], [145, 0.376]], fuente: 'Kono 2020' },
        lcm_superficial: { puntos: [[0, 0], [140, 0]], fuente: 'Kono 2020', nota: 'Solo su porción anterior se alarga (un 10 % hasta 100°); la media y la posterior, sin cambios significativos.' },
        lle: { puntos: [[0, 0], [140, 0]], fuente: 'Kono 2020', nota: 'Solo su porción anterior se alarga; la media y la posterior, sin cambios significativos.' },
      },
    },
    {
      id: 'lachman', alias: ['Lachman test'], plano: 'sagital', nombre: 'Test de Lachman', tipo: 'traslacion', articulacion: 'rodilla',
      mueve: ['tibia', 'perone'], direccion: 'anterior', unidad: 'mm',
      rango: [0, 13], referencia: 0,
      base: { movimiento: 'flexion', angulo: 20 },
      carga: ['lca'],
      marcas: [{ valor: 5.8, texto: 'media en rodillas sanas' }, { valor: 13, texto: 'media sin LCA' }],
      lesion: { pieza: 'lca', corto: 'LCA roto', valor: 13, fuente: 'Rohman 2016', texto: '13 mm: media sin LCA con el KT-1000 (Daniel, citado en Rohman 2016)' },
      fuente: 'Tanaka 2022',
      fuenteTexto: 'Tanaka 2022 (técnica) · Rohman 2016 (unos 20° y mm, KT-1000)',
      nota: 'Rodilla a unos 20° (15° en Tanaka 2022): una mano fija el fémur y la otra lleva la tibia hacia delante. Positivo: se desplaza más que en el lado sano; una diferencia de 2–3 mm según el aparato (Rohman 2016).',
    },
    // Cajones a 90° (bloque 0.4b, paso 3; pendientes de revisión del usuario). Tipo 'traslacion' sobre la flexión
    // de 90°. El anterior en mm absolutos desde la posición neutra (cadáver, 134 N, Nhan 2021, tabla 1; in vivo
    // con Rolimeter, Lorenz 2015). El posterior, como el valgo, en mm DE MÁS que la rodilla intacta (cadáver con
    // Telos a 147 N, Briese 2025, LCP, tabla 1), con los umbrales de la radiografía de estrés de Wilebski 2026.
    {
      id: 'cajon_anterior', alias: ['anterior drawer test'], plano: 'sagital', nombre: 'Cajón anterior a 90°', tipo: 'traslacion', articulacion: 'rodilla',
      mueve: ['tibia', 'perone'], direccion: 'anterior', unidad: 'mm',
      rango: [0, 16], referencia: 0,
      base: { movimiento: 'flexion', angulo: 90 },
      carga: ['lca'],
      marcas: [{ valor: 4.2, texto: 'rodillas sanas in vivo (Rolimeter)' }, { valor: 8.4, texto: 'rodilla intacta en cadáver (134 N)' }, { valor: 16, texto: 'sin LCA en cadáver' }],
      lesion: { pieza: 'lca', corto: 'LCA roto', valor: 16, fuente: 'Nhan 2021', texto: '16 mm: sin LCA en cadáver, 134 N a 90° (Nhan 2021, tabla 1)' },
      fuente: 'Nhan 2021',
      fuenteTexto: 'Nhan 2021 (cadáver, 134 N, tabla 1) · Lorenz 2015 (rodillas sanas in vivo, Rolimeter) · Seon 2009 (menisco medial)',
      nota: 'A 90° el LCA es el freno principal de la traslación anterior; sin él la tibia avanza unos 16 mm en cadáver, el doble que intacta (Nhan 2021). El menisco medial frena de forma secundaria, más en flexión alta: quitarle el cuerpo y el cuerno posterior a una rodilla sin LCA la deja avanzar unos 6 mm más a 90° (Seon 2009); no va como tubo. Las cifras de cadáver son mayores que las de una rodilla viva medida con Rolimeter (unos 4 mm, Lorenz 2015). Compara siempre con el lado sano.',
    },
    {
      id: 'cajon_posterior', alias: ['posterior drawer test'], plano: 'sagital', nombre: 'Cajón posterior a 90°', tipo: 'traslacion', articulacion: 'rodilla',
      mueve: ['tibia', 'perone'], direccion: 'posterior', unidad: 'mm',
      rango: [0, 16], referencia: 0,
      // `separa` (H18, 2026-12-07; pendiente de revisión del usuario): lo que el hueso se aparta para no entrar en el de
      // enfrente. Del modelo, no de una fuente: tools/modelo-3d/separar-tests.mjs. No cambia la cifra del test.
      separa: { direccion: 'distal', tabla: [[0, 0], [1, 0.1], [2, 0.3], [3, 0.4], [4, 0.8], [5, 1.1], [6, 1.2], [7, 1.5], [8, 1.7], [9, 1.8], [10, 2], [11, 2], [12, 2.2], [13, 2.2], [14, 2.2], [15, 2.2], [16, 2.1]] },
      base: { movimiento: 'flexion', angulo: 90 },
      carga: ['lcp'],
      marcas: [{ valor: 8, texto: 'radiografía de estrés: rotura completa del LCP' }, { valor: 9.8, texto: 'LCP cortado en cadáver' }, { valor: 12, texto: 'radiografía: más, lesión combinada' }, { valor: 15.4, texto: 'LCP y complejo posteromedial cortados' }],
      lesion: { pieza: 'lcp', corto: 'LCP roto', valor: 9.8, fuente: 'Briese 2025 (LCP)', texto: '9,8 mm de más que la rodilla intacta: LCP cortado en cadáver, Telos a 147 N (Briese 2025, LCP, tabla 1)' },
      fuente: 'Briese 2025 (LCP)',
      fuenteTexto: 'Briese 2025, LCP (cadáver, Telos a 147 N; de más que la rodilla intacta, tabla 1) · Wilebski 2026 (técnica, grados y umbrales)',
      nota: 'Paciente boca arriba, cadera a 45° y rodilla a 80–90°; antes de empujar se mira el escalón normal del platillo tibial medial por delante del cóndilo femoral, comparado con el otro lado, y luego se empuja la tibia proximal hacia atrás (Wilebski 2026). El LCP es el freno principal. En la radiografía de estrés en rodillas, 8–12 mm de más que el lado sano es una rotura completa del LCP y más de 12 mm, una lesión combinada (Wilebski 2026). En cadáver, cortar el LCP dejó 9,8 mm de más y añadir la esquina posterolateral, 12,2 mm (Briese 2025, LCP).',
    },
    // Deslizamiento lateral de la rótula (bloque 0.4b, paso 3; pendiente de revisión del usuario). Tipo
    // 'traslacion' de la rótula sobre la flexión de 30°. El freno principal, el ligamento patelofemoral medial, no
    // es una pieza del modelo: va en `freno` (sin tubo); el retináculo medial, que se estira con la piel, va en
    // magenta (`resaltar`, a petición del usuario, 2026-11-29).
    {
      id: 'glide_rotula', alias: ['lateral patellar glide test', 'patellar glide'], plano: 'frontal', nombre: 'Deslizamiento lateral de la rótula a 30°', tipo: 'traslacion', articulacion: 'rodilla',
      mueve: ['rotula'], direccion: 'lateral', unidad: 'mm', flechaEn: 'polo_inferior_rotula',
      rango: [0, 15], referencia: 0,
      separa: { direccion: 'anterior', tabla: [[0, 0], [4.69, 0], [5.63, 0.3], [6.56, 0.6], [7.5, 0.9], [8.44, 1.1], [9.38, 1.3], [10.31, 1.6], [11.25, 1.8], [12.19, 2.1], [13.13, 2.3], [14.06, 2.6], [15, 2.7]] },
      base: { movimiento: 'flexion', angulo: 30 },
      carga: [], freno: 'Ligamento patelofemoral medial (no está en el modelo)', resaltar: ['retinaculo_medial'],
      marcas: [{ valor: 9.3, texto: 'rodilla intacta en cadáver (22 N)' }, { valor: 13.8, texto: 'ligamento patelofemoral medial cortado' }],
      fuente: 'Bhimani 2022',
      fuenteTexto: 'Hautamaa, citado en Bhimani 2022 (cadáver, 22 N a 30°) · Bhimani 2022 (cuadrantes) · Zheng 2008 (in vivo en extensión)',
      nota: 'Se empuja la rótula hacia fuera. El ligamento patelofemoral medial es el freno principal del deslizamiento lateral; más de 2 cuadrantes de la anchura de la rótula sugiere que el complejo patelofemoral medial no frena (Bhimani 2022). En cadáver a 30° con 22 N la rótula se desplazó 9,3 mm intacta y 13,8 mm con el ligamento cortado (Hautamaa, citado en Bhimani 2022). En rodillas sanas vivas, en extensión y con unos 18 N, unos 11 mm (Zheng 2008). Compara siempre con el lado sano.',
    },
    // Estrés en valgo y en varo (bloque 0.4b, paso 3; pendientes de revisión del usuario). Tipo 'apertura': la
    // tibia bascula sobre el cóndilo del otro lado. El valgo, en mm: hasta que el lado medial se separa los mm del
    // deslizador, y sus marcas son lo que se abre DE MÁS que la rodilla intacta, en cadáver con 10 Nm (Briese 2025,
    // valgo, tabla 1). El varo, en grados de varo (usuario, 2026-12-11): sus marcas son las de Nau 2005, en cadáver
    // con 5 N·m, intacta y con la esquina posterolateral seccionada. No son las cifras de un test hecho a mano.
    {
      id: 'valgo_0', alias: ['valgus stress test at 0°', 'MCL stress test'], plano: 'frontal', nombre: 'Estrés en valgo a 0°', tipo: 'apertura', articulacion: 'rodilla',
      mueve: ['tibia', 'perone'], lado: 'medial', direccion: 'lateral', unidad: 'mm',
      rango: [0, 13], referencia: 0,
      base: { movimiento: 'flexion', angulo: 0 },
      carga: ['lcm_superficial'],
      // El LCA, freno secundario del valgo (usuario, 2026-12-11; Briese 2025, valgo, introducción, p. 2439).
      secundaria: { piezas: ['lca'], fuente: 'Briese 2025 (valgo)' },
      marcas: [{ valor: 3.2, texto: 'LCM superficial cortado' }, { valor: 6.4, texto: 'y el ligamento oblicuo posterior' }, { valor: 12, texto: 'y el LCA' }],
      lesion: { pieza: 'lcm_superficial', corto: 'LCM roto', valor: 3.2, fuente: 'Briese 2025 (valgo)', texto: '3,2 mm de más que la rodilla intacta: LCM profundo y superficial cortados en cadáver, 10 Nm (Briese 2025, valgo, tabla 1)' },
      fuente: 'Briese 2025 (valgo)',
      fuenteTexto: 'Briese 2025, valgo (cadáver, 10 Nm; apertura medial de más que la rodilla intacta, tabla 1)',
      nota: 'En extensión el LCM superficial no frena solo el valgo: también el ligamento oblicuo posterior, que no va como tubo, y el LCA, un freno secundario (en violeta). Una apertura grande a 0° hace pensar en una lesión de varios ligamentos; la del LCM profundo aislado no abre la rodilla (Briese 2025, valgo). En cadáver con 10 Nm, la apertura medial a 0° y a 30° fue de 5,0 y 6,0 mm intacta; 5,3 y 6,3 tras cortar el LCM profundo; 8,2 y 12,0 tras el superficial; 11,4 y 16,7 tras el oblicuo posterior, y 16,9 y 25,5 tras el LCA. El LCA se cortó el último, en un orden fijo, así que lo que añade va sumado a lo anterior. Más de 10 mm en extensión hace pensar en una lesión añadida del oblicuo posterior (Briese 2025, valgo, tabla 1). Del LCP y de la cápsula posterior no da cifras. Compara siempre con el lado sano.',
    },
    {
      id: 'valgo_30', alias: ['valgus stress test at 30°', 'MCL stress test'], plano: 'frontal', nombre: 'Estrés en valgo a 30°', tipo: 'apertura', articulacion: 'rodilla',
      mueve: ['tibia', 'perone'], lado: 'medial', direccion: 'lateral', unidad: 'mm',
      rango: [0, 20], referencia: 0,
      base: { movimiento: 'flexion', angulo: 30 },
      carga: ['lcm_superficial'],
      marcas: [{ valor: 6, texto: 'LCM superficial cortado' }, { valor: 10.7, texto: 'y el ligamento oblicuo posterior' }, { valor: 19.6, texto: 'y el LCA' }],
      lesion: { pieza: 'lcm_superficial', corto: 'LCM roto', valor: 6, fuente: 'Briese 2025 (valgo)', texto: '6 mm de más que la rodilla intacta: LCM profundo y superficial cortados en cadáver, 10 Nm (Briese 2025, valgo, tabla 1)' },
      fuente: 'Briese 2025 (valgo)',
      fuenteTexto: 'Briese 2025, valgo (cadáver, 10 Nm; apertura medial de más que la rodilla intacta, tabla 1)',
      nota: 'Hacia 20–30° el LCM superficial es el que frena el valgo: si abre aquí y poco a 0°, se piensa en un LCM superficial aislado (Briese 2025, valgo). Hughston gradúa por milímetros de apertura: menos de 5, 5–10 y más de 10 (citado en Briese 2025, valgo, que avisa de que la rodilla intacta ya llega a sus grados I–II). Compara siempre con el lado sano.',
    },
    {
      id: 'varo_0', alias: ['varus stress test at 0°', 'LCL stress test'], plano: 'frontal', nombre: 'Estrés en varo a 0°', tipo: 'apertura', articulacion: 'rodilla',
      mueve: ['tibia', 'perone'], lado: 'lateral', direccion: 'medial', unidad: '°',
      rango: [0, 8], referencia: 0,
      base: { movimiento: 'flexion', angulo: 0 },
      // La esquina posterolateral entera (usuario, 2026-12-11): Nau 2005 la secciona en bloque y no da cifras por estructura.
      carga: ['lle'], resaltar: ['popliteofibular', 'popliteo'],
      marcas: [{ valor: 2.59, texto: 'rodilla intacta en cadáver (5 N·m)' }, { valor: 5.18, texto: 'esquina posterolateral seccionada' }],
      lesion: { piezas: ['lle', 'popliteofibular', 'popliteo'], corto: 'Esquina posterolateral rota', valor: 5.18, fuente: 'Nau 2005', texto: '5,18° de varo: poplíteo, ligamento popliteoperoneo y LLE seccionados en cadáver, 5 N·m a 0° (Nau 2005, fig. 6)' },
      fuente: 'Nau 2005',
      fuenteTexto: 'Nau 2005 (cadáver, 5 N·m; grados de varo, intacta y con la esquina posterolateral seccionada en bloque) · Figueroa 2021 (lectura)',
      nota: 'En extensión el varo lo frenan el LLE y el resto de la esquina posterolateral (el tendón del poplíteo y el ligamento popliteoperoneo, en magenta; del poplíteo solo se marca su tendón proximal, hasta la interlínea, con un límite tendón–músculo esquemático, sin fuente). Según Nau 2005, citando a Nielsen y Helmig, el LLE es el freno principal; y citando a Gollehon y cols., solo la sección combinada del LLE y del complejo poplíteo-arqueado aumenta el varo. En cadáver con 5 N·m, la rodilla intacta bascula 2,59° en varo y 5,18° con poplíteo, ligamento popliteoperoneo y LLE seccionados (Nau 2005, sin cifras por estructura). Si abre también en extensión, se piensa en la esquina posterolateral y uno o más cruzados (Figueroa 2021). Compara siempre con el lado sano.',
    },
    {
      id: 'varo_30', alias: ['varus stress test at 30°', 'LCL stress test'], plano: 'frontal', nombre: 'Estrés en varo a 30°', tipo: 'apertura', articulacion: 'rodilla',
      mueve: ['tibia', 'perone'], lado: 'lateral', direccion: 'medial', unidad: '°',
      rango: [0, 8], referencia: 0,
      base: { movimiento: 'flexion', angulo: 30 },
      carga: ['lle'], resaltar: ['popliteofibular', 'popliteo'],
      // En grados (usuario, 2026-12-11). Las marcas antiguas, en mm (los 4 mm de LaPrade, citado en Figueroa 2021, y los
      // 5,4 de Henningsen 2023), no se convierten a grados con medidas del modelo: quedan en la nota.
      marcas: [{ valor: 3.23, texto: 'rodilla intacta en cadáver (5 N·m)' }, { valor: 6.12, texto: 'esquina posterolateral seccionada' }],
      lesion: { piezas: ['lle', 'popliteofibular', 'popliteo'], corto: 'Esquina posterolateral rota', valor: 6.12, fuente: 'Nau 2005', texto: '6,12° de varo: poplíteo, ligamento popliteoperoneo y LLE seccionados en cadáver, 5 N·m a 30° (Nau 2005, fig. 7)' },
      fuente: 'Nau 2005',
      fuenteTexto: 'Nau 2005 (cadáver, 5 N·m; grados de varo, intacta y con la esquina posterolateral seccionada en bloque) · Figueroa 2021 (técnica y lectura; los 4 mm, de LaPrade a 20°) · Henningsen 2023 (cadáver, mediana de lo que se abre de más)',
      nota: 'A 30° el ligamento colateral lateral es el freno principal del varo; si abre también en extensión, se piensa en la esquina posterolateral y uno o más cruzados (Figueroa 2021). El tendón del poplíteo (solo su porción proximal, hasta la interlínea: el límite tendón–músculo es esquemático, sin fuente) y el ligamento popliteoperoneo, que también frenan el varo, van en magenta. En cadáver con 5 N·m, la rodilla intacta bascula 3,23° en varo y 6,12° con poplíteo, ligamento popliteoperoneo y LLE seccionados en bloque (Nau 2005, sin cifras por estructura). En milímetros, sin pasar a grados: una apertura de 4 mm en la radiografía de estrés a 20° es una lesión de grado III de la esquina posterolateral (LaPrade, citado en Figueroa 2021), y en cadáver la mediana tras romperla fue de 5,4 mm de más; romper solo la cápsula lateral ya abrió 5,9 mm (Henningsen 2023). Compara siempre con el lado sano.',
    },
    // Rotación de la tibia (bloque 0.4b, paso 3; pendiente de revisión del usuario). Tipo 'rotacion': alrededor
    // del eje largo de la tibia (aproximado como la vertical del modelo por el centro de sus cóndilos), en la
    // pose de la flexión base. Positivo = externa. Rango y marcas de Moewis 2016: in vivo, con fluoroscopia, par
    // de 2,5 Nm; las rodillas sanas son las contralaterales de 9 pacientes sin LCA.
    {
      id: 'rotacion_90', alias: ['tibial rotation at 90°', 'dial test'], plano: 'transversal', nombre: 'Rotación de la tibia a 90°', tipo: 'rotacion', articulacion: 'rodilla',
      mueve: ['tibia', 'perone'], unidad: '°',
      rango: [-10, 22], referencia: 0,
      separa: { direccion: 'distal', tabla: [[-10, 0.8], [-8, 0.7], [-6, 0.4], [-4, 0], [-2, 0], [0, 0], [2, 0.1], [4, 0.2], [6, 0.2], [8, 0.4], [10, 0.4], [12, 0.4], [14, 0.4], [16, 0.4], [18, 0.3], [20, 0.3], [22, 0.3]] },
      base: { movimiento: 'flexion', angulo: 90 },
      carga: ['lcm_superficial', 'lca', 'lle'], resaltar: ['popliteofibular', 'popliteo'],
      marcas: [{ valor: -9.3, texto: 'interna sin LCA' }, { valor: -4, texto: 'interna, rodilla sana' }, { valor: 10, texto: 'externa, rodilla sana' }, { valor: 10.97, texto: 'externa intacta en cadáver (5 N·m)' }, { valor: 16.8, texto: 'externa sin LCA' }, { valor: 21.87, texto: 'externa, esquina posterolateral seccionada (cadáver)' }],
      lesion: { piezas: ['lle', 'popliteofibular', 'popliteo'], corto: 'Esquina posterolateral rota', valor: 21.87, fuente: 'Nau 2005', texto: '21,87° de rotación externa: poplíteo, ligamento popliteoperoneo y LLE seccionados en cadáver, 5 N·m a 90°, con el LCP intacto (Nau 2005, fig. 5)' },
      fuente: 'Moewis 2016',
      fuenteTexto: 'Moewis 2016 (in vivo, 2,5 Nm; media de cada rotación) · Willinger 2020 (qué fibras del LCM se alargan) · Nau 2005 (cadáver, 5 N·m; esquina posterolateral, rotación externa)',
      nota: 'A 90° la tibia gira más que a 30°, hacia fuera más que hacia dentro (Moewis 2016). Sin LCA gira más en los dos sentidos. La rotación externa alarga las fibras anteriores del LCM superficial y del profundo; la interna, sus fibras posteriores (Willinger 2020, cadáver con 5 Nm). La esquina posterolateral (tendón del poplíteo, ligamento popliteoperoneo y LLE, en magenta) frena la rotación externa: en cadáver con 5 N·m, 10,97° intacta y 21,87° con las tres seccionadas en bloque, con el LCP intacto (Nau 2005, sin repartir por estructura). Las cifras de Moewis 2016 son in vivo con 2,5 Nm y las de Nau, en cadáver con 5 N·m: no se comparan entre sí. Eje: la vertical del modelo por el centro de los cóndilos tibiales, una aproximación (el recorte no trae la tibia distal).',
    },
    {
      id: 'rotacion_30', alias: ['tibial rotation at 30°', 'dial test'], plano: 'transversal', nombre: 'Rotación de la tibia a 30°', tipo: 'rotacion', articulacion: 'rodilla',
      mueve: ['tibia', 'perone'], unidad: '°',
      rango: [-10, 23], referencia: 0,
      base: { movimiento: 'flexion', angulo: 30 },
      carga: ['lcm_superficial', 'lca', 'lle'], resaltar: ['popliteofibular', 'popliteo'],
      marcas: [{ valor: -8.7, texto: 'interna sin LCA' }, { valor: -3.7, texto: 'interna, rodilla sana' }, { valor: 7.6, texto: 'externa, rodilla sana' }, { valor: 11.01, texto: 'externa intacta en cadáver (5 N·m)' }, { valor: 11.6, texto: 'externa sin LCA' }, { valor: 22.63, texto: 'externa, esquina posterolateral seccionada (cadáver)' }],
      lesion: { piezas: ['lle', 'popliteofibular', 'popliteo'], corto: 'Esquina posterolateral rota', valor: 22.63, fuente: 'Nau 2005', texto: '22,63° de rotación externa: poplíteo, ligamento popliteoperoneo y LLE seccionados en cadáver, 5 N·m a 30°, con el LCP intacto (Nau 2005, fig. 4)' },
      fuente: 'Moewis 2016',
      fuenteTexto: 'Moewis 2016 (in vivo, 2,5 Nm; media de cada rotación) · Willinger 2020 (qué fibras del LCM se alargan) · Nau 2005 (cadáver, 5 N·m; esquina posterolateral, rotación externa)',
      nota: 'A 30° la tibia gira menos que a 90° (Moewis 2016); en extensión casi no gira, por el bloqueo de la rodilla, y por eso no se mide a 0°. La rotación externa alarga las fibras anteriores del LCM superficial y del profundo; la interna, sus fibras posteriores (Willinger 2020, cadáver con 5 Nm). La esquina posterolateral (tendón del poplíteo, ligamento popliteoperoneo y LLE, en magenta) frena la rotación externa: en cadáver con 5 N·m, 11,01° intacta y 22,63° con las tres seccionadas en bloque, con el LCP intacto (Nau 2005, sin repartir por estructura). Con el LCP intacto da cifras parecidas a 30° y a 90°; qué añade a 90° romper también el LCP está pendiente de leer las fuentes originales. Las cifras de Moewis 2016 son in vivo con 2,5 Nm y las de Nau, en cadáver con 5 N·m: no se comparan entre sí. Mismo eje aproximado que a 90°.',
    },
  ],
  // ── Hombro (pasos 3, 3b, 3c y 3d, tanda i; docs/hombro/inventario.md, «Paso 3» a «Paso 3d») ── Motor: girosHombro() de
  // lib/movimiento3d.js. Desde el paso 3d (decisiones del usuario, 2026-12-13) los tres movimientos salen de la misma fuente,
  // los datos crudos in vivo de Henninger 2025 (Zenodo, CC BY 4.0), con la misma cuenta (henninger-ritmo.py): escápula en
  // Y-X'-Z'', rotación axial del húmero en Y-X'-Y'' y, como plano de elevación, el MEDIDO en los sujetos (media de los 20 en el
  // rango que cubren todos), que va en el nombre. Kai 2016 (la escápula del plano escapular de los pasos 3–3c) y Kolz 2021 (su
  // rotación axial) quedan para comparar, en la nota. Las cifras por ángulo de Ludewig 2009 y Lawrence 2014 están solo en figuras.
  hombro: [
    {
      id: 'elevacion_plano_escapular', alias: ['scaption', 'scapular plane elevation', 'elevación en el plano de la escápula'], plano: 'frontal', nombre: 'Elevación (plano escapular, 34°)', articulacion: 'hombro',
      mueve: ['humero', 'escapula', 'clavicula'],
      // El valor es la elevación humerotorácica (ISB). 14° es el reposo del modelo (brazo al lado; medido en
      // modelos/hombro-esqueleto.json); 130°, lo último que cubren los 20 sujetos de la fuente (paso 3e, decisión 3 del usuario:
      // ampliado de 120 a 130° con la escápula de Henninger 2025, como la flexión y la abducción).
      rango: [14, 130], referencia: 14,
      hombro: {
        // Plano de elevación medido en los datos (Henninger 2025, SA: 34,2° de media de 30 a 130°, los 20 sujetos; instruido a
        // 30°, el de Kai 2016 y Kolz 2021). De 14 a 30° el plano del húmero pasa en línea recta del de reposo del modelo (−45°)
        // a este (planoDesde; del modelo, sin cifra propia), como en la flexión y la abducción.
        planoElevacion: 34, planoDesde: 30,
        ritmo: {
          fuente: 'Henninger 2025',
          // Henninger 2025 (Zenodo 10.5281/zenodo.17632996, v1.2, CC BY 4.0), SA (abducción en el plano de la escápula):
          // escápula respecto al tórax (marcos de la ISB hechos con sus puntos; secuencia Y-X'-Z''), fase de subida, media de 20
          // hombros a cada 10° de elevación humerotorácica de 30 a 130° (lo que cubren los 20; hasta el paso 3d se usaba hasta
          // 120°). Calculado con tools/modelo-3d/henninger-ritmo.py. Se usa el cambio, no la postura.
          angulos: [30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130],
          escapula: {
            rotacionInterna: [31.8, 31.61, 31.34, 31.2, 31.18, 31.11, 31.05, 30.96, 30.83, 30.67, 29.99],
            rotacionSuperior: [7.52, 11.02, 14.5, 17.99, 21.34, 24.65, 27.93, 31.29, 34.8, 38.32, 41.97],
            basculacionPosterior: [-8.04, -6.7, -5.26, -3.96, -2.66, -1.28, 0.1, 1.65, 3.49, 5.48, 7.87],
          },
        },
        // Rotación axial humerotorácica (Henninger 2025, SA): tercer ángulo de Y-X'-Y'' (la de la ISB para el húmero, la de los
        // otros dos movimientos), externa +, media de los 20; solo se usa su cambio desde 30° (de 14 a 30°, sin rotación añadida).
        // Hasta el paso 3c era la de Kolz 2021 en X-Z'-Y'' (+40,5° de 30 a 120°; con estos datos y esa secuencia, +58,6°): la
        // rotación axial de Euler cambia mucho con la secuencia, y Y-X'-Y'' da casi lo mismo que la «verdadera» (inventario, «Paso 3c»).
        rotacionAxial: {
          fuente: 'Henninger 2025', secuencia: 'YXY',
          angulos: [30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130],
          externa: [-137.63, -136.78, -135.44, -134.18, -133.63, -133.55, -133.25, -133.09, -132.25, -131.03, -129.61],
        },
        // El deslizamiento escapulotorácico (pasos 3b y 3d; tools/modelo-3d/hombro-contacto.mjs --comprobar). Con el ritmo de la fuente
        // sobre los huesos de este sujeto la escápula entra en las costillas; esto es lo que se aparta la postura, lo menos
        // posible, para que no entre: [elevación, clavícula (retracción, elevación, rotación posterior), desvío de la escápula
        // respecto a la fuente (rotación interna, rotación superior, basculación posterior), separación de la acromioclavicular
        // (mm)]. Del modelo, no de una fuente.
        deslizamiento: {
          tabla: [[14,0,0,0,0,0,0,0], [30,1.5,0,0,0,0,0,0.3], [40,1,0,0,0,0,0,0], [50,2,1.5,1.25,0,0,0,0], [60,2,3,0.75,0,0,-1.5,0.3], [70,4,4.75,7,0,0.5,-0.25,0.5], [80,2.75,3.25,4.75,0,0,-6.75,0], [90,5,4.75,8,0,0,-4,0.6], [100,5,4,6.5,0,0,-4,1.5], [110,5,3.5,12.5,0,0,-4.5,1], [120,4,2.75,12.25,0,0,-4,1.7], [130,3.75,3.75,12,0,-1,-3.75,2.6]],
          nota: 'Deslizamiento escapulotorácico calculado con los huesos del modelo (sin cifra de fuente): la postura más cercana a la de Henninger 2025 con la que la escápula queda a 2 mm o más del tórax, la clavícula no se acerca a las costillas ni se mete en el esternón más que en reposo, y la acromioclavicular no se mete una en otra. Para ello gira la clavícula (hasta 5° de retracción, 4,75° de elevación y 12,5° de rotación posterior), la escápula se aparta de la fuente hasta 1° de rotación superior (0,5° hacia arriba a 70°, 1° hacia abajo a 130°) y 6,75° de basculación anterior (como mucho 6,75° del todo; con Kai 2016, en los pasos 3b y 3c, hasta 11,5°), y la acromioclavicular se separa hasta 2,6 mm (a 130°; hasta 120°, 1,7 mm).',
        },
      },
      fuente: 'Henninger 2025',
      fuenteTexto: 'Henninger 2025 (datos crudos in vivo de Kolz 2021 y de Aliaj y cols., Gait Posture 88:28–36: fluoroscopia biplana, 20 hombros sanos, Zenodo, CC BY 4.0) · para comparar: Kai 2016 (sensores electromagnéticos, 27 hombros) y Kolz 2021',
      limite: limiteTroquiter(90, 118, '0,32'),
      nota: 'Elevación en el plano de la escápula, en el plano en que la hicieron los sujetos: 34° por delante del coronal (0° = abducción coronal, 90° = flexión; instruido a 30°). La escápula gira lo que miden los datos de Henninger 2025 (20 hombros sanos, fluoroscopia biplana; media calculada aquí con los marcos de la ISB) desde la postura de reposo del modelo, alrededor de la acromioclavicular; el húmero gira alrededor del centro de su cabeza hasta la elevación humerotorácica pedida, en ese plano, con la rotación axial de los mismos datos (unos 8° hacia externa de 30 a 130°). Hasta 130°, lo que cubren los 20 sujetos (hasta el paso 3d, 120°). Sin cifra propia (no se inventa): de 14 a 30° la escápula no se mueve, el húmero no añade rotación axial y su plano pasa en línea recta del de reposo del modelo (−45°) al de 34°; la clavícula solo gira lo que pide el deslizamiento (los datos no la traen) y la cabeza no se traslada sobre la glenoides (fase iv). Lo que la piel lineal no sabe hacer (la cápsula, las bursas y el deltoides junto al acromion; los músculos bajo su fascia) lo corrigen formas por ángulo calculadas fuera del visor (tools/modelo-3d/hombro-formas.mjs). Para comparar (pasos 3 a 3c): Kai 2016 (sensores electromagnéticos, 27 hombros, de 20 a 120°) da una rotación superior de 7,4 → 35,3° de 30 a 120° (estos datos, 7,5 → 38,3°), más basculación posterior (−2,4 → 22,6°, frente a −8,0 → 5,5°) y menos rotación interna (22,1 → 13,8°, frente a 31,8 → 30,7°); la rotación axial de Kolz 2021 era X-Z\'-Y\'\' (+40,5° de 30 a 120°).',
    },
    {
      id: 'elevacion_flexion', alias: ['flexion', 'forward elevation', 'flexión de hombro'], plano: 'sagital', nombre: 'Flexión (plano de 75°)', articulacion: 'hombro',
      mueve: ['humero', 'escapula', 'clavicula'],
      // El valor es la elevación humerotorácica (ISB). 14° es el reposo del modelo; 130°, lo último que miden los 20 sujetos.
      rango: [14, 130], referencia: 14,
      hombro: {
        // Plano de elevación medido en los datos (paso 3d): 74,9° de media de 40 a 130° (los 20 sujetos; DE 7–10); el instruido
        // («FE – forward elevation», README del depósito) es 90°, el que se usaba hasta el paso 3c.
        planoElevacion: 75,
        // El brazo del modelo reposa en un plano de −45°: de 14 a 40° el plano pasa en línea recta de ese al de la flexión (del
        // modelo, sin cifra propia; en los datos, el plano medido es de 70° a 30°, con 18 sujetos, y de 73° a 40°, con los 20).
        planoDesde: 40,
        ritmo: {
          fuente: 'Henninger 2025',
          // Henninger 2025 (Zenodo 10.5281/zenodo.17632996, v1.2, CC BY 4.0), FE: escápula respecto al tórax (marcos de la ISB
          // hechos con sus puntos; secuencia Y-X'-Z''), fase de subida, media de 20 hombros a cada 10° de elevación
          // humerotorácica de 40 a 130° (lo que cubren los 20). Calculado con tools/modelo-3d/henninger-ritmo.py. Se usa el cambio.
          angulos: [40, 50, 60, 70, 80, 90, 100, 110, 120, 130],
          escapula: {
            rotacionInterna: [35.1, 35.47, 35.74, 35.91, 35.93, 35.79, 35.42, 35.23, 34.48, 33.15],
            rotacionSuperior: [10.59, 13.78, 17.11, 20.47, 23.77, 27.09, 30.32, 33.43, 36.74, 40.25],
            basculacionPosterior: [-7.31, -5.59, -3.89, -2.3, -0.73, 1.0, 2.92, 4.8, 6.92, 9.43],
          },
        },
        // Rotación axial humerotorácica (Henninger 2025, FE): tercer ángulo de Y-X'-Y'' (la de la ISB para el húmero; X-Z'-Y''
        // es singular hacia los 90° de flexión), externa +, media de los 20; solo se usa su cambio desde 40° (de 14 a 40°, sin
        // rotación añadida).
        rotacionAxial: {
          fuente: 'Henninger 2025', secuencia: 'YXY',
          angulos: [40, 50, 60, 70, 80, 90, 100, 110, 120, 130],
          externa: [220.78, 221.75, 221.67, 221.03, 220.26, 219.43, 218.64, 217.55, 215.63, 215.01],
        },
        // El deslizamiento escapulotorácico (paso 3c; tools/modelo-3d/hombro-contacto.mjs --comprobar), como el del plano de la
        // escápula: [elevación, clavícula (retracción, elevación, rotación posterior), desvío de la escápula respecto a la fuente
        // (rotación interna, rotación superior, basculación posterior), separación de la acromioclavicular (mm)]. Del modelo.
        deslizamiento: {
          tabla: [[14,0,0,0,0,0,0,0], [40,1.5,0,0,0,0,0,0.3], [50,1,0,0,0,0,0,0], [60,1.25,0.75,1.25,0,0,0,0], [70,2,2.5,3.25,0,0,0,0.5], [80,2.5,1.5,3,0,-1,-2,0.6], [90,5,3.5,8.25,-1,-0.25,-2,0.7], [100,5,7,14.25,0,0,-2,0.8], [110,5,7,14,0,0,-4.5,1], [120,4.75,8,15,0,0,-5.5,1.2], [130,6,9,17.75,0,0,-5.5,1.5]],
          nota: 'Deslizamiento escapulotorácico calculado con los huesos del modelo (sin cifra de fuente): la postura más cercana a la de Henninger 2025 con la que la escápula queda a 2 mm o más del tórax, la clavícula no se acerca a las costillas ni se mete en el esternón más que en reposo, y la acromioclavicular no se mete una en otra. Para ello gira la clavícula (hasta 6° de retracción, 9° de elevación y 17,75° de rotación posterior), la escápula se aparta de la fuente hasta 1° de rotación externa, 1° de rotación inferior y 5,5° de basculación anterior (como mucho 5,5° del todo), y la acromioclavicular se separa hasta 1,5 mm.',
        },
      },
      fuente: 'Henninger 2025',
      fuenteTexto: 'Henninger 2025 (datos crudos in vivo de Kolz 2021 y de Aliaj y cols., Gait Posture 88:28–36: fluoroscopia biplana, 20 hombros sanos, Zenodo, CC BY 4.0)',
      nota: 'Flexión (elevación hacia delante), en el plano en que la hicieron los sujetos: 75° por delante del coronal (0° = abducción coronal, 90° = sagital; instruido a 90°). La escápula gira lo que miden los datos de Henninger 2025 (20 hombros sanos, fluoroscopia biplana; media calculada aquí con los marcos de la ISB) desde la postura de reposo del modelo, alrededor de la acromioclavicular; el húmero gira alrededor del centro de su cabeza hasta la elevación humerotorácica pedida, en ese plano, con la rotación axial de los mismos datos. Sin cifra propia (no se inventa): de 14 a 40° la escápula no se mueve, el húmero no añade rotación axial (los 20 sujetos cubren desde 40°) y su plano pasa en línea recta del de reposo del modelo (−45°) al de 75°; la clavícula solo gira lo que pide el deslizamiento (los datos no la traen) y la cabeza no se traslada (fase iv).',
    },
    {
      id: 'elevacion_abduccion', alias: ['abduccion', 'abducción', 'coronal plane abduction'], plano: 'frontal', nombre: 'Abducción (plano de 21°)', articulacion: 'hombro',
      mueve: ['humero', 'escapula', 'clavicula'],
      rango: [14, 130], referencia: 14,
      hombro: {
        // Plano de elevación medido en los datos (paso 3d): 20,8° de media de 30 a 130° (los 20 sujetos; DE 12–15); el instruido
        // («CA – coronal plane ab/adduction») es 0°, el que se usaba hasta el paso 3c. De 14 a 30° el plano del húmero pasa en
        // línea recta del de reposo del modelo (−45°) a este (planoDesde; del modelo, sin cifra propia).
        planoElevacion: 21, planoDesde: 30,
        ritmo: {
          fuente: 'Henninger 2025',
          // Henninger 2025, CA: como en la flexión, de 30 a 130° (lo que cubren los 20).
          angulos: [30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130],
          escapula: {
            rotacionInterna: [27.7, 27.68, 27.67, 27.73, 27.74, 27.84, 28.02, 28.22, 28.24, 27.91, 27.59],
            rotacionSuperior: [9.62, 13.09, 16.58, 20.03, 23.37, 26.75, 30.16, 33.6, 37.23, 40.93, 44.48],
            basculacionPosterior: [-7.91, -6.32, -4.93, -3.59, -2.39, -1.23, 0.07, 1.59, 3.39, 5.59, 8.05],
          },
        },
        rotacionAxial: {
          fuente: 'Henninger 2025', secuencia: 'YXY',
          angulos: [30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130],
          externa: [-140.03, -135.61, -132.87, -130.76, -129.0, -127.92, -127.33, -126.7, -125.59, -124.27, -122.95],
        },
        // El deslizamiento escapulotorácico (paso 3c; tools/modelo-3d/hombro-contacto.mjs --comprobar), como el del plano de la
        // escápula: [elevación, clavícula (retracción, elevación, rotación posterior), desvío de la escápula respecto a la fuente
        // (rotación interna, rotación superior, basculación posterior), separación de la acromioclavicular (mm)]. Del modelo.
        deslizamiento: {
          tabla: [[14,0,0,0,0,0,0,0], [30,1.5,0,0,0,0,0,0.3], [40,1,0,0,0,0,0,0], [50,2,0,0.5,0,0,0,0], [60,2,4,3.5,0,0,0,0.4], [70,3,3,4.5,0,0,-1,0.5], [80,2,3,3,0,0,-7,0], [90,1.5,6.5,5.25,0,-1.25,-4,0.9], [100,1,3.5,9.25,2,-0.75,-4,0.8], [110,0.5,4,12.75,2,-0.75,-4,0.8], [120,0.5,3.5,13,2,-0.75,-3.5,1.6], [130,0.5,3.25,16.5,1.5,-0.25,-3.5,1.8]],
          nota: 'Deslizamiento escapulotorácico calculado con los huesos del modelo (sin cifra de fuente): la postura más cercana a la de Henninger 2025 con la que la escápula queda a 2 mm o más del tórax, la clavícula no se acerca a las costillas ni se mete en el esternón más que en reposo, y la acromioclavicular no se mete una en otra. Para ello gira la clavícula (hasta 3° de retracción, 6,5° de elevación y 16,5° de rotación posterior), la escápula se aparta de la fuente hasta 2° de rotación interna, 1,25° de rotación inferior y 7° de basculación anterior (como mucho 7° del todo), y la acromioclavicular se separa hasta 1,8 mm.',
        },
      },
      fuente: 'Henninger 2025',
      fuenteTexto: 'Henninger 2025 (datos crudos in vivo de Kolz 2021 y de Aliaj y cols., Gait Posture 88:28–36: fluoroscopia biplana, 20 hombros sanos, Zenodo, CC BY 4.0)',
      limite: limiteTroquiter(65, 130, '1,67'),
      nota: 'Abducción, en el plano en que la hicieron los sujetos: 21° por delante del coronal (0° = abducción coronal, 90° = flexión; instruida en el coronal, 0°). La escápula gira lo que miden los datos de Henninger 2025 (20 hombros sanos, fluoroscopia biplana; media calculada aquí con los marcos de la ISB) desde la postura de reposo del modelo, alrededor de la acromioclavicular; el húmero gira alrededor del centro de su cabeza hasta la elevación humerotorácica pedida, en ese plano, con la rotación axial de los mismos datos (unos 17° de rotación externa de 30 a 130°). Sin cifra propia (no se inventa): de 14 a 30° la escápula no se mueve, el húmero no añade rotación axial y su plano pasa en línea recta del de reposo del modelo (−45°) al de 21°; la clavícula solo gira lo que pide el deslizamiento (los datos no la traen) y la cabeza no se traslada (fase iv).',
    },
    // ── Rotaciones (paso 4, tanda ii; docs/hombro/inventario.md, «Paso 4») ── Henninger 2025, ERaR y ERa90 (los mismos datos y la
    // misma cuenta de marcos de la ISB que las elevaciones; tools/modelo-3d/henninger-rotaciones.py). El valor es la rotación
    // «clínica» (externa +): el antebrazo, con el codo a 90°, desde «hacia delante» (lib/movimiento3d.js, rotacionClinica). Rango:
    // hasta donde llegan 15 sujetos o más (decisión del usuario, 2026-12-24); fuera de lo que cubren todos, el visor dice cuántos (`hombro.sujetos`).
    {
      id: 'rotacion_0', alias: ['rotación con el brazo al lado', 'external rotation in adduction', 'ER1', 'rotación externa', 'rotación interna'], plano: 'transversal', nombre: 'Rotación, brazo al lado', articulacion: 'hombro',
      mueve: ['humero', 'escapula', 'clavicula'],
      rango: [-60, 40], referencia: 0,
      hombro: {
        // Cuántos de los 19 llegan a cada ángulo: fuera de −40…30° el visor lo dice (decisión del usuario, 2026-12-24: hasta donde quedan 15)
        sujetos: { total: 19, angulos: [-60, -50, -40, -30, -20, -10, 0, 10, 20, 30, 40], n: [15, 18, 19, 19, 19, 19, 19, 19, 19, 19, 15] },
        // El húmero se queda en el reposo del modelo (elevación humerotorácica 14°; los sujetos, 14,1–15,5° de media) y gira
        // alrededor de su eje largo lo que pide el valor.
        rotacion: { fuente: 'Henninger 2025', brazo: 'reposo' },
        ritmo: {
          fuente: 'Henninger 2025',
          // Henninger 2025, ERaR («internal to max external rotation and back, with the arm hanging at the side, elbow flexed 90
          // degrees, thumb up»; 19 sujetos, uno no la tiene): escápula respecto al tórax en Y-X'-Z'', de la rotación interna máxima a
          // la externa máxima, media a cada 10° de rotación de −40 a 30° (lo que cubren los 19); a −60, −50 y 40°, por el cambio
          // medio de los mismos sujetos desde el ángulo anterior (henninger-rotaciones.py, `extender`). Se usa el cambio desde 0°
          // (`reposo`: los mismos sujetos a 0°, elevación 14,1°, la del reposo del modelo).
          angulos: [-60, -50, -40, -30, -20, -10, 0, 10, 20, 30, 40],
          escapula: {
            rotacionInterna: [34.42, 34.2, 33.9, 33.51, 33.11, 32.72, 32.25, 31.68, 30.94, 29.81, 28.2],
            rotacionSuperior: [5.15, 4.48, 4.22, 4.08, 4.05, 4.04, 4.02, 4.01, 4.03, 4.1, 4.12],
            basculacionPosterior: [-11.65, -11.8, -11.77, -11.77, -11.78, -11.75, -11.73, -11.75, -11.81, -12.06, -12.13],
          },
          reposo: { escapula: { rotacionInterna: 32.25, rotacionSuperior: 4.02, basculacionPosterior: -11.73 } },
        },
        // El deslizamiento (tools/modelo-3d/hombro-contacto.mjs --comprobar; del modelo, no de una fuente), como en las elevaciones:
        // [rotación, clavícula (retracción, elevación, rotación posterior), desvío de la escápula (rotación interna, superior,
        // basculación posterior), separación de la acromioclavicular (mm)]. De −60 a 30° la escápula no llega al tórax (a 40°, 2 mm): lo que pide es que
        // la acromioclavicular no se meta una en otra al girar la escápula respecto a la clavícula.
        deslizamiento: {
          tabla: [[-60,1.25,0,0,0,0,0,0.1],[-50,0.75,0,0,0,0,0,0.2],[-40,1,0,0,0,0,0,0.2],[-30,1.5,0,0,0,0,0,0.2],[-20,1.75,0,0,0,0,0,0.2],[-10,1.25,0,0,0,0,0,0.3],[0,0,0,0,0,0,0,0],[10,1,0,0,0,0,0,0.4],[20,1.75,0,0,0,0,0,0.4],[30,1.75,0,0,0,0,0,0.5],[40,2.25,0.25,0,0,0,0,0.6]],
          nota: 'Calculado con los huesos del modelo (sin cifra de fuente): la escápula de la fuente no llega al tórax hasta 30° (a 40° entraría 2 mm); para que no entre y la acromioclavicular no se meta una en otra al girar la escápula, la clavícula se retrae hasta 2,25° y la acromioclavicular se separa hasta 0,6 mm.',
        },
      },
      fuente: 'Henninger 2025',
      fuenteTexto: 'Henninger 2025 (datos crudos in vivo de Kolz 2021: fluoroscopia biplana, 19 hombros sanos, ERaR, Zenodo, CC BY 4.0)',
      nota: 'Rotación externa (+) e interna (−) con el brazo al lado y el codo a 90°: el valor es el ángulo del antebrazo desde «hacia delante», medido igual en los sujetos y en el modelo. De −40 a 30° llegan los 19 sujetos de Henninger 2025 (ERaR); en los extremos, menos: 18 a −50°, 15 a −60° y 15 a 40° (los que más, a 88° de interna y 83° de externa). Ahí la media se calcula con el cambio de los mismos sujetos desde el ángulo anterior, para que no salte por quién falta. La escápula gira lo que miden los datos (unos 6° de retracción, la rotación interna de la escápula, de −60 a 40°; la rotación superior y la basculación cambian alrededor de 1° o menos). Sin cifra propia (no se inventa): el húmero se queda en el reposo del modelo (14°; los sujetos, 14–18°) y en reposo su rotación es 0 (el recorte no deja los epicóndilos); la clavícula solo gira lo que pide el deslizamiento y la cabeza no se traslada (fase iv). Qué banda de la cápsula se tensa en este recorrido no tiene cifra por ángulo en una fuente leída: los ligamentos van sin color (Nourissat 2024, en cadáver, ve tensa la banda anterior del glenohumeral inferior a 97° de externa y la posterior a 64° de interna, fuera de este rango, la segunda por poco).',
    },
    {
      id: 'rotacion_90', alias: ['rotación a 90° de abducción', 'external rotation at 90 abduction', 'ER2', 'ERa90'], plano: 'transversal', nombre: 'Rotación a 82° (plano de 13°)', articulacion: 'hombro',
      mueve: ['humero', 'escapula', 'clavicula'],
      rango: [0, 80], referencia: 20,
      hombro: {
        sujetos: { total: 20, angulos: [0, 10, 20, 30, 40, 50, 60, 70, 80], n: [15, 19, 20, 20, 20, 20, 20, 20, 16] },
        // El húmero va a la elevación y el plano que midieron los sujetos para cada valor (Henninger 2025, ERa90, instruida «at
        // roughly 90 degrees of humerothoracic coronal plane elevation»: 81–84° de elevación, plano de 10–14°) y gira alrededor de
        // su eje largo lo que pide el valor.
        rotacion: {
          fuente: 'Henninger 2025', brazo: 'separado',
          angulos: [0, 10, 20, 30, 40, 50, 60, 70, 80],
          elevacion: [81.2, 81.1, 81.1, 81.6, 82.3, 83.1, 83.8, 84.3, 84.4],
          plano: [10.4, 11.2, 11.8, 12.4, 12.9, 13.4, 13.9, 14.0, 14.0],
        },
        ritmo: {
          fuente: 'Henninger 2025',
          // Henninger 2025, ERa90 (20 sujetos), como ERaR: media a cada 10° de rotación de 20 a 70° (lo que cubren los 20); a 0, 10 y 80°, por el
          // cambio medio de los mismos sujetos. El cambio
          // se cuenta desde la postura de la fuente con el brazo al lado a 0° de rotación (ERaR; la del reposo del modelo).
          angulos: [0, 10, 20, 30, 40, 50, 60, 70, 80],
          escapula: {
            rotacionInterna: [32.36, 32.45, 32.53, 32.7, 32.9, 32.98, 32.86, 32.31, 30.87],
            rotacionSuperior: [22.92, 23.29, 23.9, 24.69, 25.68, 26.94, 28.61, 31.08, 33.71],
            basculacionPosterior: [-3.65, -3.37, -2.85, -2.13, -1.31, -0.26, 1.16, 3.27, 5.84],
          },
          reposo: { escapula: { rotacionInterna: 32.25, rotacionSuperior: 4.02, basculacionPosterior: -11.73 } },
        },
        // El deslizamiento (hombro-contacto.mjs --comprobar; del modelo): con la escápula de la fuente a 81–84° de elevación, el borde
        // medial entra 5–7 mm en las costillas; esto es lo que se aparta la postura, lo menos posible, para que no entre. Aquí no hay
        // cero en la referencia: el brazo ya está separado.
        deslizamiento: {
          tabla: [[0,3.5,5.75,9.5,0.25,-0.25,-2.5,0.6],[10,4,5.75,12.25,0.5,-0.25,-2.5,0.1],[20,5,8,17.25,0.5,0,-0.5,0.2],[30,5,6.75,16.5,0.5,-0.25,-1.5,0.2],[40,4.5,7.25,16,0.5,-0.25,-1.5,0.8],[50,4,7.25,12.5,0.5,-0.25,-1.5,1.7],[60,2.25,5.25,14.25,0.5,3.75,-1.5,1.6],[70,2.25,5.25,17,0.5,3.75,-1.5,1.7],[80,3,6.75,24,2,1.5,-3,0.9]],
          nota: 'Calculado con los huesos del modelo (sin cifra de fuente): la postura más cercana a la de Henninger 2025 con la que la escápula queda a 2 mm o más del tórax (con la escápula de la fuente, el borde medial entra 5–7 mm en las costillas). La clavícula gira hasta 5° de retracción, 8° de elevación y 24° de rotación posterior; la escápula se aparta de la fuente hasta 2° de rotación interna, 3,75° de rotación superior y 3° de basculación anterior; la acromioclavicular se separa hasta 1,7 mm.',
        },
      },
      fuente: 'Henninger 2025',
      fuenteTexto: 'Henninger 2025 (datos crudos in vivo de Kolz 2021: fluoroscopia biplana, 20 hombros sanos, ERa90, Zenodo, CC BY 4.0)',
      limite: limiteTroquiter(2, 68, '1,26'),
      nota: 'Rotación externa con el brazo separado y el codo a 90°, en la postura que midieron los sujetos: 81–84° de elevación humerotorácica en un plano de 10–14° por delante del coronal (instruida a «unos 90° de elevación en el plano coronal»; no en el plano de la escápula). El valor es el ángulo del antebrazo desde la horizontal hacia delante (externa: hacia arriba). De 20 a 70° llegan los 20 sujetos de Henninger 2025 (ERa90; empiezan entre 56° de interna y 14° de externa y llegan a 73–105°); en los extremos, menos: 19 a 10°, 15 a 0° y 16 a 80°. Ahí la media se calcula con el cambio de los mismos sujetos desde el ángulo anterior, para que no salte por quién falta. La escápula gira lo que miden los datos desde la postura con el brazo al lado: unos 20° de rotación superior y 9° de basculación posterior para llegar a 20°, y de 20 a 80° otros 10° de rotación superior y 9° de basculación posterior. Sin cifra propia: la clavícula solo gira lo que pide el deslizamiento y la cabeza no se traslada (fase iv). Qué banda de la cápsula se tensa no tiene cifra por ángulo en una fuente leída: los ligamentos van sin color (Massimini 2012, in vivo, da el alargamiento de cada banda solo a 90° de abducción con la rotación externa o interna máxima; Nourissat 2024, en cadáver, ve tensa la banda anterior del glenohumeral inferior a 81° de externa).',
    },
  ],
};
