// Entrena · «Anatomía 3D» (docs/entrena-3d.md): visor del modelo de una región
// con three.js (lib/vendor/three, MIT). Entrena lo carga con import() solo al
// entrar en el modo. Paso 2 del documento: «Explorar» (girar, vistas, quitar
// capas, tejidos, tocar para elegir, aislar y los enlaces que le dé quien lo usa), sin puntos. Nunca pide
// ni guarda datos del paciente.
//
// Interfaz al estilo de los atlas 3D (decisión del usuario, 2026-11): el modelo
// ocupa casi toda la pantalla, una barra de botones dentro del visor abre menús
// (Estructuras con buscador, Vista, Capas, Tejidos) y la ficha de la estructura
// elegida va encima del modelo, abajo: todo sin salir del visor ni hacer scroll.
import * as THREE from './lib/vendor/three/three.module.js';
import { OrbitControls } from './lib/vendor/three/addons/controls/OrbitControls.js';
import { GLTFLoader } from './lib/vendor/three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from './lib/vendor/three/addons/libs/meshopt_decoder.module.js';
import { MODELOS_3D, CAPAS_3D, SISTEMAS_3D, OPACIDAD_3D as OPACIDAD } from './data/modelo3d.js';
import { esHueso, estadoInicial3d, capaEntrada, fraccionEnvolvente, pesosFormas, pesosFormasHombro, angulosFormas, juegosFormas, piezaVisible, piezaFondo, piezasVisibles, piezaOcultaVisible, ocultarPieza, mostrarPieza, mostrarUltima, quitarCapa, ponerCapa, capaConPiezas, pieza, gruposLista, RADIO_ZONA } from './lib/modelo3d.js';
// Preparado para irse a un repositorio aparte, kinatomia (docs/entrena-3d.md, «Visor preparado para kinatomia»): no
// importa nada de PhysiQ fuera de su frontera (ni data/anatomia.js ni Kenhub ni el registro de referencias); lo que
// carga (modelo, JSON, licencia, su CSS) se resuelve respecto a este módulo, no a la página que lo usa.
import { poseHuesos, ejeDesdePuntos, insercionesEnPose, alargamientos, colorAlargamiento, ESCALA_ALARGAMIENTO, DIRECCIONES, aplicarGiros, gruposMovimientos, rangoTest, valorInicialLesion, piezasLesion, sujetosEn } from './lib/movimiento3d.js';
// El .glb va comprimido con meshopt (tools/modelo-3d/comprimir.mjs): el decodificador es el de three.js,
// copiado sin cambios, sin red (wasm dentro del propio archivo).
const cargador = () => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

// Colores fijos por tipo de tejido (iguales en los dos temas: el fondo es el de la página).
// La piel (dibujada por PhysiQ, 2026-12): un tono de piel neutro, más oscuro y cálido que la fascia y el
// hueso y más apagado que la sinovial (salmón), que se lee igual sobre el fondo claro y el oscuro.
const COLOR = {
  piel: 0xc4977c, hueso: 0xe6d9bd, ligamento: 0xc8d3dc, menisco: 0xb9d2e6, capsula: 0xb3c1cc, sinovial: 0xe9b3a0, grasa: 0xeecb6a,
  cartilago: 0xdfeaf4, bursa: 0x7fb0e6, fascia: 0xd6cdc2, musculo: 0xb4544b, tendon: 0xebe6da, nervio: 0xf0c53f,
  arteria: 0xd44444, vena: 0x4b6fd4,
};
const OPACIDAD_FONDO = 0.14;
// Color de la superficie de corte (cara interior): el del tejido, un 22 % más oscuro.
const colorCorte = c => new THREE.Color(c).multiplyScalar(0.78); // huesos de fondo con «Solo esta capa»
// Arterias y venas: en cada corte, la pared en anillo y un disco del revés (tools/modelo-3d/vasos-huecos.mjs), cuya
// cara de atrás, la que se ve desde fuera, pinta esta cara de dentro: la luz del vaso, oscura (usuario, 2026-12-06).
const VASOS_HUECOS = new Set(['arteria', 'vena']);
const colorDentro = (tipo, c) => VASOS_HUECOS.has(tipo) ? new THREE.Color(c).multiplyScalar(0.22) : colorCorte(c);
// Color de la pieza elegida: magenta, que no es el de ningún tejido (azul se confundía con las venas
// y los meniscos; decisión del usuario, 2026-11). Igual en los dos temas.
const COLOR_ELEGIDA = 0xff2bd6;
// Modos con puntos: el lugar que se pregunta va en magenta (el color de lo elegido), el lugar
// correcto al corregir en verde (ningún tejido lo usa) y la marca del dedo, magenta hasta
// corregir; luego verde o roja.
const COLOR_LUGAR = { pregunta: COLOR_ELEGIDA, correcto: 0x22c55e };
const COLOR_MARCA = { puesta: COLOR_ELEGIDA, bien: 0x22c55e, mal: 0xff3b30 };
const OPACIDAD_HUESO_MOV = 0.4;     // huesos en el movimiento: se ven los ligamentos por dentro
// Con partes blandas a la vista, el hueso translúcido se veía por los huecos entre músculos como una mancha que
// confundía (usuario, 2026-12-04): entonces va opaco. El botón «Hueso» del movimiento lo cambia a mano.
const TIPOS_BLANDOS = ['piel', 'fascia', 'musculo', 'tendon', 'nervio', 'arteria', 'vena'];
const DOBLE_TOQUE_MS = 350;          // dos toques en este tiempo = centrar ahí
const TOQUE_PX = 8;                  // un toque que se mueve más es un giro, no una elección
const AVISO_ESTADO_MS = 400;         // opciones.estado: Safari corta desde 100 cambios de dirección en 30 s
const PULSACION_LARGA_MS = 550;       // mantener pulsada una pieza (dedo) = elegirla y abrir su «Relacionado»

const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONO = {
  movimiento: svg('<path d="M7 3v8l5 3"/><path d="M12 14l4 7"/><circle cx="7" cy="3" r="1"/><path d="M15 6a6 6 0 0 1 4 6"/><path d="m19 12-1.6-1.4M19 12l1.3-1.7"/>'),
  vista: svg('<path d="M21 16V8l-9-5-9 5v8l9 5z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/>'),
  // Leyenda del movimiento: dos muestras de color con su texto (usuario, 2026-12-05: un icono en vez de la palabra).
  leyenda: svg('<rect x="3" y="4" width="6" height="6" rx="1.5"/><path d="M13 7h8"/><rect x="3" y="14" width="6" height="6" rx="1.5"/><path d="M13 17h8"/>'),
  capas: svg('<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 12 10 5 10-5M2 17l10 5 10-5"/>'),
  tejidos: svg('<path d="M3 5h18l-7 8v6l-4 2v-8z"/>'),
  lista: svg('<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>'),
  encuadrar: svg('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/><circle cx="12" cy="12" r="2.5"/>'),
  restablecer: svg('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'),
  cerrar: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
  ojo: svg('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>'),
  ojoNo: svg('<path d="M2 12s3.6-7 10-7c2 0 3.8.7 5.2 1.6M22 12s-3.6 7-10 7c-2 0-3.8-.7-5.2-1.6"/><path d="M3 3l18 18"/>'),
  marca: svg('<path d="m5 12 5 5 9-10"/>'),
  info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 7.5h.01"/>'),
  // Un dedo que toca: la pista de la ficha («Toca fuera…»), aparte de la nota (usuario, 2026-12-05).
  toque: svg('<path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11"/><path d="M12 10.5V9a1.5 1.5 0 0 1 3 0v2"/><path d="M15 10.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-.5a6 6 0 0 1-4.8-2.4L4.5 15.5a1.6 1.6 0 0 1 2.5-2L9 15"/>'),
};
// Con ratón, sus gestos; con dedo, los táctiles (dos dedos ya mueven: no hace falta botón «Mover»,
// decisión del usuario, 2026-11; con ratón mueve el botón derecho).
const AYUDA_TACTIL = 'Un dedo: girar · Dos dedos: acercar y mover · Toca una estructura';
const AYUDA_RATON = 'Arrastra: girar · Mayús o botón derecho + arrastra: mover · Rueda: acercar · Clic: elegir';
// Teclado en ordenador (usuario, 2026-12-04): flechas giran, W A S D mueven, + y − acercan, 0 encuadra.
const AYUDA_TECLAS = 'Teclas: flechas, girar · W A S D, mover · + y −, acercar · 0, encuadrar · H, ocultar la elegida · Mayús + H, mostrar la última · I, aislar la elegida o mostrar todo · R, lo relacionado con la elegida';
const TECLA_GIRO = Math.PI / 24, TECLA_PAN = 24, TECLA_ZOOM = 1.15;

// Raíz del visor: los archivos de modelos/ y su hoja de estilos se piden respecto a este módulo, así que funciona igual
// desde entrena.html, el hub, la vista previa o una futura carpeta vendor/kinatomia/.
const RAIZ = new URL('./', import.meta.url);
export const ruta = p => new URL(p, RAIZ).href;
export const CSS_VISOR = ruta('entrena-3d.css');
// Su hoja de estilos: Entrena la enlaza en el <head> (sin parpadeo mientras llega el módulo); si quien lo usa no lo
// ha hecho, el visor la añade y espera a que cargue antes de pintarse.
function asegurarCSS() {
  if ([...document.querySelectorAll('link[rel="stylesheet"]')].some(l => l.href === CSS_VISOR)) return Promise.resolve();
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = CSS_VISOR;
  return new Promise(ok => { l.onload = l.onerror = () => ok(); document.head.appendChild(l); });
}
// Para las herramientas de medida (tools/modelo-3d/), que necesitan la misma instancia de three.js que el visor.
export { THREE };

export function soporta3d() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
}

// Pinta el visor en `raiz` (vacía). Devuelve { destruir }.
// opciones.ayuda: mostrar la línea de gestos (Entrena guarda si el usuario la ocultó, en sus
// preferencias: este módulo no escribe nada); opciones.alCambiarAyuda(v): avisa al ocultarla con su ✕
// (false) o al volver a abrirla con el ⓘ que queda en su lugar (true).
// opciones.juego (modos con puntos): sin «Estructuras» (sus nombres darían la respuesta), sin ficha
// ni elegir; un toque pone una marca y llama a juego.alTocar(toque) con lo que hay bajo el dedo
// (ver aciertaToque, lib/modelo3d.js). El visor devuelve además lugar(), sinLugar(), marca(),
// bloquear(), reiniciar() y puntos (las zonas del modelo).
// opciones.indice(id) → { n, html }: «Relacionado» de la pieza elegida (bloque 0.1); lo da Entrena, que
// tiene los datos de la región: el visor solo pinta el botón y abre el menú con ese HTML.
// opciones.ver(clave) → { titulo, aviso, lugares, paso? } | null: lo que enseña en el modelo una tarjeta de
// «Relacionado» (data-v3-ver); opciones.verEnlace(clave): «Abrir en Recorre el árbol» de un paso;
// opciones.enlacesPieza(id) → [{ url, texto, titulo?, idioma? }]: enlaces de la ficha de una pieza (Entrena da
// la Anatomía en Kenhub); el visor solo los pinta, en una pestaña nueva, con `idioma` como etiqueta («EN»).
// opciones.textoMas: qué añade «Más» en la ficha del movimiento, para su título (por defecto, «Relacionado» y/o
// «enlaces», según lo que se pase).
// opciones.historial = { abrir(fn), soltar(fn) }: la vista ocupa una entrada del historial de Entrena, así
// que Atrás (o el gesto del borde) vuelve como «‹ <pieza>»; fn({ desdeAtras }) la cierra.
// opciones.estado = { inicial, alCambiar(e) } (Kinema 3B, paso 1; apagada por defecto): guardar y recuperar lo que se ve.
// `inicial` es un estado ya comprobado (leerEstado, lib/estado3d.js) o null; alCambiar recibe el de ahora tras cada
// cambio, como mucho cada AVISO_ESTADO_MS. Con ella, lo devuelto trae además recuperar(e) (null: como al
// abrir sin `inicial`; si llegan varios, queda el último) y avisarEstado() (sin esperar, para antes de salir de la
// página), y estadoActual() (el de ahora, o null si no hay nada que guardar). El visor no lo escribe en ningún sitio.
// No se aplica con `juego`.
// ¿Contador de fotogramas? Solo con ?fps=1 (o &fps=1) en la dirección de la página (bloque 0.6).
export function medirFps(busqueda = typeof location !== 'undefined' ? location.search : '') {
  try { return new URLSearchParams(busqueda).get('fps') === '1'; } catch { return false; }
}

export async function montarVisor(raiz, region, { ayuda = true, alCambiarAyuda = () => {}, enlacesPieza = null, juego = null, indice = null, ver = null, verEnlace = null, historial = null, movimientos = [], panel = false, textoMas = null, estado = null } = {}) {
  // Lo que añade «Más» en la ficha del movimiento (su título): quien usa el visor puede nombrarlo (Entrena: «Relacionado y
  // Kenhub»); si no, se dice con lo que haya.
  const TEXTO_MAS = textoMas ?? [indice && 'Relacionado', enlacesPieza && 'enlaces'].filter(Boolean).join(' y ');
  let conAyuda = ayuda && !juego;
  const M = MODELOS_3D[region];
  if (!M) throw new Error('sin modelo 3D para ' + region);
  await asegurarCSS();
  const E = estadoInicial3d(M), ENTRADA = capaEntrada(M);
  // Capas del modelo (las suyas o las de la rodilla), solo las que tienen piezas: el hombro aún no tiene piel ni
  // tejido subcutáneo (kinatomia, 2026-12-12). La rodilla las tiene todas: no cambia nada.
  const CAPAS = (M.capas || CAPAS_3D).filter(c => M.piezas.some(p => p.capa === c.n));
  // Tejidos que se encienden y apagan en el menú (la piel no: va con su capa, la 1).
  const SIS_MENU = SISTEMAS_3D.filter(s => !s.fijo);
  const tactil = matchMedia('(pointer: coarse)').matches;
  const herr = (k, titulo) => `<button class="v3-herr-btn" data-v3-menu="${k}" aria-haspopup="true" aria-expanded="false" aria-label="${titulo}" title="${titulo}">${ICONO[k]}<span class="v3-insignia" data-v3-insignia="${k}"></span></button>`;
  // Panel lateral en pantalla ancha (plan del visor, punto 2; usuario, 2026-12-04): desde 1024 px en horizontal,
  // la ficha de la pieza, las ocultas y Estructuras pasan a un panel fijo a la derecha del modelo. Solo donde
  // Entrena lo pide (Explorar y el inicio en 3D), nunca en los modos con puntos. Por debajo, todo como siempre.
  const conPanel = panel && !juego;
  const mqAncho = matchMedia('(min-width: 1024px) and (orientation: landscape)');
  let ancho = conPanel && mqAncho.matches;
  // La barra se pinta ya donde va a estar: con el panel, en su cabecera, para que la página cargue con la
  // disposición ancha y no salte de la de móvil al llegar el modelo (usuario, 2026-12-05).
  const herrHTML = `
      <div class="v3-herr" role="toolbar" aria-label="Herramientas del visor" aria-orientation="${ancho ? 'horizontal' : 'vertical'}">
        ${juego ? '' : herr('lista', 'Estructuras')}${herr('vista', 'Vista')}${herr('capas', 'Capas')}${herr('tejidos', 'Tejidos')}${!juego && movimientos.length ? `<button class="v3-herr-btn v3-herr-mov" data-v3="movimiento" aria-pressed="false" aria-label="Movimiento" title="Movimiento: un toque entra, otro sale">${ICONO.movimiento}<span class="v3-insignia" data-v3-insignia="movimiento"></span></button>` : ''}
        <button class="v3-herr-btn" data-v3="encuadrar"${ancho ? '' : ' hidden'} aria-label="Encuadrar: vuelve a la vista de entrada sin tocar capas, tejidos ni selección" title="Encuadrar (tecla 0)">${ICONO.encuadrar}</button>
        <button class="v3-herr-btn" data-v3="restablecer"${ancho ? '' : ' hidden'} aria-label="Restablecer todo: vista, capas, tejidos y selección" title="Restablecer todo">${ICONO.restablecer}</button>
      </div>
`;
  raiz.innerHTML = `
    <div class="v3-marco${ancho ? ' v3-ancho' : ''}">
    <div class="visor-3d" data-listo="0">
      <canvas aria-label="Modelo 3D ${esc(M.deNombre || `de la ${region} ${M.lado}`)}. Arrastra para girar, pellizca para acercar y toca una estructura para elegirla. El botón Estructuras tiene la misma lista como botones, con buscador."></canvas>
      <p class="visor-cargando" role="status">Cargando el modelo…</p>
      ${ancho ? '' : herrHTML}
      <div class="v3-pop" id="v3Pop" hidden></div>
      <div class="v3-pie" id="v3Elegida" aria-live="polite"></div>
    </div>
    ${conPanel ? `<aside class="v3-panel" id="v3Panel" aria-label="Herramientas del visor, estructura elegida y lista de estructuras"${ancho ? '' : ' hidden'}>
      <div class="v3-panel-cab" id="v3PanelCab">${ancho ? herrHTML : ''}</div>
      <div class="v3-panel-cuerpo" id="v3PanelCuerpo">
      <div id="v3PanelMov"></div>
      <div id="v3PanelFicha" aria-live="polite"></div>
      <div id="v3PanelOcultas"></div>
      <section class="v3-panel-lista" aria-labelledby="v3PanelListaTit"><p class="v3-pop-tit" id="v3PanelListaTit">Estructuras</p>
        <input type="search" class="v3-buscar" data-v3-buscar placeholder="Buscar estructura" aria-label="Buscar estructura" autocomplete="off">
        <p class="v3-pop-nota" data-v3-lista-tit></p>
        <div data-v3-lista></div></section>
      </div>
      <div class="v3-panel-pie" id="v3PanelPie"></div>
    </aside>` : ''}
    </div>
    <details class="v3-credito"><summary>Modelo: Z-Anatomy y BodyParts3D (CC BY-SA)</summary><p>${esc(M.credito)} <a class="enlace-ext" href="${esc(ruta('modelos/LICENCIA.txt'))}" target="_blank" rel="noopener noreferrer">Licencia</a></p></details>`;

  if (ancho) { const bl = raiz.querySelector('.v3-herr [data-v3-menu="lista"]'); if (bl) bl.hidden = true; }   // con el panel, Estructuras va en él
  const caja = raiz.querySelector('.visor-3d'), canvas = caja.querySelector('canvas'), pop = raiz.querySelector('#v3Pop');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera(35, 1, 0.005, 5);
  escena.add(new THREE.HemisphereLight(0xffffff, 0x8a7f74, 1.6));
  const luz = new THREE.DirectionalLight(0xffffff, 1.6); luz.position.set(0.3, 0.6, 1); camara.add(luz); escena.add(camara);
  const controles = new OrbitControls(camara, canvas);
  controles.enableDamping = false; controles.rotateSpeed = 0.8; controles.screenSpacePanning = true;

  // El tope del pliegue (modelos/<región>-pliegue.json, lo escribe tools/modelo-3d/medir-flexion.mjs --tope): por
  // vértice, cuánto pliegue admite sin entrar en un hueso o un menisco. Si falta, el pliegue va entero.
  // Los JSON derivados del movimiento solo los tiene un modelo con inserciones (la rodilla); el hombro (kinatomia,
  // 2026-12-12) aún no se mueve y no los pide.
  const derivado = sufijo => M.inserciones ? fetch(ruta(M.archivo.replace(/\.glb$/, sufijo))).then(r => r.ok ? r.json() : null).catch(() => null) : null;
  const [gltf, puntos, topePliegue, cruzadosGuardados, colateralGuardado, meniscosGuardados] = await Promise.all([cargador().loadAsync(ruta(M.archivo)),
    fetch(ruta(M.puntos)).then(r => { if (!r.ok) throw new Error('puntos ' + r.status); return r.json(); }),
    derivado('-pliegue.json'), derivado('-cruzados.json'), derivado('-colateral.json'), derivado('-meniscos.json')]);
  // Puntos del esqueleto del hombro (kinatomia, paso 3: modelos/hombro-esqueleto.json): se añaden a los de las zonas solo
  // para el motor de movimiento (lib/movimiento3d.js, girosHombro). La rodilla no los tiene.
  if (M.esqueleto) Object.assign(puntos, (await fetch(ruta(M.esqueleto)).then(r => { if (!r.ok) throw new Error('esqueleto ' + r.status); return r.json(); })).puntos);
  const mallas = {};
  gltf.scene.traverse(o => {
    if (!o.isMesh) return;
    const p = pieza(M, o.name); if (!p) return;
    const op = OPACIDAD[p.tipo];
    // Las piezas opacas son volúmenes cerrados (tools/modelo-3d/exportar.py): se pinta su cara de fuera
    // con luz y la de dentro de un color plano, el de su tejido algo más oscuro, como una superficie de
    // corte; así nada parece hueco si se ve por dentro (y servirá para los planos de corte). Las
    // translúcidas (cápsula, fascias, bursas) siguen con las dos caras iguales (decisión del usuario, 2026-11).
    o.material = new THREE.MeshStandardMaterial({ color: COLOR[p.tipo], roughness: 0.75, metalness: 0, side: op ? THREE.DoubleSide : THREE.FrontSide, transparent: !!op, opacity: op || 1, depthWrite: !op });
    o.userData.base = { color: COLOR[p.tipo], opacidad: op || 1 };
    // Con piel (lo que cruza la rodilla, bloque 0.4b): la tarjeta gráfica la deforma con el esqueleto. Su
    // esfera de recorte sería la de reposo, así que no se recorta (el modelo cabe entero en pantalla).
    if (o.isSkinnedMesh) o.frustumCulled = false;
    if (!op) {
      const matDentro = new THREE.MeshBasicMaterial({ color: colorDentro(p.tipo, COLOR[p.tipo]), side: THREE.BackSide });
      const dentro = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, matDentro) : new THREE.Mesh(o.geometry, matDentro);
      if (o.isSkinnedMesh) { dentro.bind(o.skeleton, o.bindMatrix); dentro.frustumCulled = false; }
      dentro.raycast = () => {}; // no se elige por dentro: el toque va a la pieza
      o.add(dentro); o.userData.dentro = dentro;
    }
    mallas[p.id] = o;
  });
  escena.add(gltf.scene);
  // Esqueleto (tools/modelo-3d/exportar.py, paso 6c): un hueso por segmento (seg_femur, seg_tibia,
  // seg_rotula). Las piezas rígidas cuelgan de su hueso y las que cruzan llevan piel; mover un hueso del
  // esqueleto lo mueve todo. Se guarda su reposo para volver a él al salir del movimiento.
  const ESQ = {};
  gltf.scene.traverse(o => { if (o.isBone && o.name.startsWith('seg_')) ESQ[o.name.slice(4)] = o; });
  gltf.scene.updateMatrixWorld(true);
  for (const b of Object.values(ESQ)) { b.userData.reposo = b.matrix.clone(); b.userData.reposoMundo = b.matrixWorld.clone(); }
  const conPiel = Object.values(mallas).filter(m => m.isSkinnedMesh);
  // Pliegue del hueco poplíteo (usuario, 2026-12): al flexionar, lo de detrás del muslo y lo de detrás de la
  // pierna se atravesaban (la piel no choca) y asomaban manchas y ruido. Ahora se aplastan uno contra otro: el
  // plano que biseca el muslo y la pierna es la superficie de contacto, y cada vértice con piel, según su lado
  // (cuánto lo mueve la tibia), no lo pasa nunca: a menos de 5 mm de él se frena con una exponencial (igual a sí
  // mismo desde 5 mm, misma pendiente ahí), y lo que lo había cruzado queda pegado al plano, en el mismo orden
  // en que estaba, así que las capas de un lado no se cruzan entre sí. Solo detrás de la rodilla (se desvanece
  // en los 3 cm antes del eje) y desde 30° de flexión. Lo que mezcla muslo y pierna a partes iguales no se
  // mueve. (Antes se probó recortar las piezas con el plano, que dejaba huecos; llevarlas de golpe a él, que
  // dejaba láminas planas, y no pintar la cara de dentro, que no quitaba el ruido en una vista oblicua.)
  // Ligamentos del movimiento que se ven con su forma anatómica (coloreada por su tensión) en vez del tubo. Los
  // colaterales, casi rectos, a lo largo de la recta de su tubo (formaLigamento; usuario, 2026-12-05). Los cruzados de
  // Z-Anatomy son curvos (su línea central se aparta hasta 9 mm de la recta) y así hacían una S a 60–140°, y con la
  // piel del modelo se arrugaban desde 60°: siguen su propia línea central curva, con cada extremo unido a su hueso
  // (formaCruzado; usuario, 2026-12-06).
  const LIG_MALLA = new Set(['lcm_superficial', 'lle', 'lca', 'lcp']);
  const LIG_CURVOS = new Set(['lca', 'lcp']);
  const PLIEGUE_DESDE = 30, PLIEGUE_HASTA = 45, TUBOS_SIN_PLIEGUE = new Set(['arteria_poplitea', 'vena_poplitea', 'nervio_tibial', 'nervio_peroneo_comun']);
  // Lo articular hondo tampoco se pliega (usuario, 2026-12-06: la cápsula atravesaba los cóndilos al flexionar). Va
  // pegado al hueso, por dentro de los músculos, y el pliegue lo empujaba hacia el plano del hueco poplíteo a través
  // del fémur (cápsula: 348 vértices nuevos dentro del fémur a 46° y 439 a 140°, hasta 16 mm; sin pliegue, 0–10) y de
  // la tibia. Medido con tools/modelo-3d/medir-flexion.mjs (docs/entrena-3d-medicion-flexion.md, H9).
  const HONDAS_SIN_PLIEGUE = new Set(['capsula', 'lcm_profundo', 'popliteo_arqueado', 'popliteo_oblicuo', 'popliteofibular', 'plica_medial', 'grasa_hoffa', 'meniscopatelar', 'retinaculo_medial', 'retinaculo_lateral', 'bursa_gemelo_medial', 'bursa_gemelo_lateral', 'bursa_semimembranoso']);
  const deBase64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
  const PLIEGUE = { uPliegueActivo: { value: 0 }, uPliegue: { value: new THREE.Vector4() }, uPliegueAtras: { value: new THREE.Vector4() }, uPliegueAncho: { value: 0.005 } };
  // Cuánto lo mueve la tibia (0 muslo, 1 pierna): su peso en seg_tibia y la fracción de los huesos intermedios.
  // Un tendón con formas intermedias (tools/modelo-3d/envolventes.mjs), mientras su forma está puesta, gira lo que
  // dice su tramo libre (aTramo, fraccionEnvolvente); el pliegue mezcla las dos según cuánto pesan sus formas
  // no vacías a ese ángulo (uTramo), así que donde el exportador dejó la piel lineal usa los pesos.
  const pivoteEje = (() => { const a = puntos.epicondilo_femoral_lateral, b = puntos.epicondilo_femoral_medial; return a && b ? { p: new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), e: new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize() } : null; })();
  const nombresFormas = m => Object.entries(m.morphTargetDictionary || {}).sort((a, b) => a[1] - b[1]).map(e => e[0]);
  const conFormas = pivoteEje ? conPiel.filter(m => M.envolventes?.[m.name] && (angulosFormas(nombresFormas(m)).length || angulosFormas(nombresFormas(m), 'aislado').length)) : [];
  for (const m of conPiel) {
    const g = m.geometry, idx = g.attributes.skinIndex, pes = g.attributes.skinWeight, n = idx.count, t = new Float32Array(n);
    const f = m.skeleton.bones.map(b => b.name === 'seg_tibia' ? 1 : /^seg_medio_\d+$/.test(b.name) ? +b.name.slice(10) / 100 : 0);
    // Lo que cuelga de la rótula (aRotula, su peso en seg_rotula) no se pliega: está delante, y a mucha flexión el
    // plano del pliegue la cruza; aplastaba la lámina del tendón del cuádriceps y asomaban las bursas
    // prerrotulianas, que van rígidas con la rótula (usuario, 2026-12-04).
    const fr = m.skeleton.bones.map(b => b.name === 'seg_rotula' ? 1 : 0), ro = new Float32Array(n);
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { t[i] += pes.getComponent(i, k) * f[idx.getComponent(i, k)]; ro[i] += pes.getComponent(i, k) * fr[idx.getComponent(i, k)]; }
    // Los vasos y nervios hondos del hueco poplíteo tampoco se pliegan: sus pesos ya los dejan fuera de la tibia en
    // toda la flexión (ajustes.mjs, paso 4e), y el pliegue, que los empujaba hacia la pierna por el plano del hueco,
    // metía en la tibia la arteria poplítea desde unos 115°, la vena desde 120° y los nervios tibial y peroneo
    // común desde 120–130° (usuario, 2026-12-05). Los superficiales siguen plegándose: sin pliegue, la safena
    // menor sale de la piel desde 110° (medido con las aristas de cada tubo contra la piel plegada).
    if (TUBOS_SIN_PLIEGUE.has(m.name)) ro.fill(1);
    if (HONDAS_SIN_PLIEGUE.has(m.name)) ro.fill(1);
    // Lo demás (músculos, fascias, grasa, piel, vasos superficiales) se pliega hasta su tope: la fracción del
    // pliegue con la que ese vértice no entra en el fémur, la tibia, el peroné ni un menisco a ningún ángulo. El
    // sombreador multiplica el pliegue por 1 − aRotula, así que el tope entra ahí y no cambia el sombreador.
    const tope = topePliegue?.piezas?.[m.name] && deBase64(topePliegue.piezas[m.name]);
    if (tope && tope.length === n) for (let i = 0; i < n; i++) ro[i] = 1 - (1 - ro[i]) * tope[i] / 255;
    g.setAttribute('aTibia', new THREE.BufferAttribute(t, 1));
    g.setAttribute('aRotula', new THREE.BufferAttribute(ro, 1));
    if (!conFormas.includes(m)) continue;
    const arriba = new THREE.Vector3(0, 1, 0).addScaledVector(pivoteEje.e, -pivoteEje.e.y).normalize(), v = new THREE.Vector3(), tr = new Float32Array(n);
    for (let i = 0; i < n; i++) tr[i] = fraccionEnvolvente(v.fromBufferAttribute(g.attributes.position, i).sub(pivoteEje.p).dot(arriba) * 1000, M.envolventes[m.name]);
    g.setAttribute('aTramo', new THREE.BufferAttribute(tr, 1));
    // Qué formas doblan el tramo: las que no están vacías, menos las «_hueso», que solo sacan del hueso la piel lineal
    // (el pliegue sigue entonces los pesos de la piel; usuario, 2026-12-05).
    const nombres = nombresFormas(m);
    m.userData.formasLlenas = (g.morphAttributes.position || []).map((a, k) => !/_hueso$/.test(nombres[k] || '') && a.array.some(x => x !== 0));
  }
  // Flexión de la pose (el ángulo entre la pierna y el muslo), para el pliegue y para las formas de los tendones.
  const flexionDe = gTibia => THREE.MathUtils.radToDeg(Math.acos(THREE.MathUtils.clamp(-new THREE.Vector3(0, -1, 0).transformDirection(gTibia).y, -1, 1)));
  // Para las formas, el giro exacto alrededor del eje de flexión (la pierna proyectada en su plano).
  const giroFlexion = gTibia => { if (!pivoteEje) return flexionDe(gTibia); const e = pivoteEje.e, a = new THREE.Vector3(0, -1, 0).addScaledVector(e, e.y).normalize(), b = new THREE.Vector3(0, -1, 0).transformDirection(gTibia); b.addScaledVector(e, -b.dot(e)).normalize(); return THREE.MathUtils.radToDeg(Math.atan2(new THREE.Vector3().crossVectors(a, b).dot(e), a.dot(b))); };
  // Dos juegos de formas por músculo (envolventes.mjs): «flexion», con todo a la vista (hasta 70°, ajustado a las
  // fascias y la piel), y «aislado», en todo el recorrido, que solo se usa mientras ese músculo está aislado (con
  // nada encima no hay por dónde asomar). Cambia al aislar o al mostrar todo, nunca a mitad del movimiento.
  let giroActual = 0;
  const ponerFormas = (grados = giroActual) => { giroActual = grados; for (const m of conFormas) {
    const juegos = juegosFormas(nombresFormas(m)), juego = E.aislada === m.name && juegos.aislado.length ? juegos.aislado : juegos.flexion;
    const w = new Array(m.morphTargetInfluences.length).fill(0);
    pesosFormas(juego.map(f => f.angulo), grados).forEach((p, i) => { w[juego[i].k] = p; });
    const tramo = w.reduce((s, x, k) => s + (m.userData.formasLlenas[k] ? x : 0), 0);
    for (const x of [m, m.userData.dentro]) { if (!x) continue; w.forEach((p, k) => { if (x.morphTargetInfluences) x.morphTargetInfluences[k] = p; }); if (x.material.userData.uTramo) x.material.userData.uTramo.value = tramo; }
  } };
  // Formas por ángulo del hombro (kinatomia, paso 3b; tools/modelo-3d/hombro-formas.mjs): «<movimiento>_<ángulo>», las dos
  // más cercanas a la elevación. Sin movimiento (o con otro), a cero.
  const hombroConFormas = () => Object.values(mallas).filter(m => m?.isMesh && !conFormas.includes(m) && nombresFormas(m).some(n => /_m?\d+$/.test(n) && !/^(flexion|aislado)_/.test(n)));
  let conFormasHombro = hombroConFormas();
  // Desde el paso 3d (decisión del usuario, 2026-12-13) las formas del hombro no van en el .glb: van en su propio archivo
  // (M.formas; tools/modelo-3d/separar-formas.mjs), que se pide la primera vez que se entra en un movimiento del hombro, así
  // el modelo abre antes. Es un glTF sin mallas: sus accesores y, en extras.formas, por pieza, los nombres de sus formas y el
  // accesor de cada una. Se ponen en la geometría como las pondría GLTFLoader (relativas), y en la copia de dentro, que
  // comparte geometría. Mientras llegan, el movimiento va sin formas.
  let formasHombro = null;
  const cargarFormasHombro = () => formasHombro ??= (async () => {
    const buf = await fetch(ruta(M.formas)).then(r => { if (!r.ok) throw new Error('formas ' + r.status); return r.arrayBuffer(); });
    const f = await cargador().parseAsync(buf, ''), X = f.parser.json.extras?.formas || {};
    for (const [id, x] of Object.entries(X)) {
      const m = mallas[id]; if (!m?.isMesh) continue;   // paso 4: también el rodete y las demás rígidas blandas (sin piel)
      const g = m.geometry; g.morphAttributes.position = await Promise.all(x.accesores.map(a => f.parser.getDependency('accessor', a))); g.morphTargetsRelative = true;
      for (const o of [m, m.userData.dentro]) if (o) { o.updateMorphTargets(); o.morphTargetDictionary = Object.fromEntries(x.nombres.map((n, k) => [n, k])); }
    }
    conFormasHombro = hombroConFormas();
    if (MOV?.mov.hombro) ponerFormasHombro(MOV.mov, MOV.angulo);
  })().catch(err => { formasHombro = null; console.warn('formas del hombro', err); });
  const ponerFormasHombro = (mov, grados) => { for (const m of conFormasHombro) { const w = mov ? pesosFormasHombro(nombresFormas(m), mov.id, grados, mov.referencia) : nombresFormas(m).map(() => 0);
    for (const x of [m, m.userData.dentro]) if (x?.morphTargetInfluences) w.forEach((p, k) => { x.morphTargetInfluences[k] = p; }); } };
  const conPliegue = mat => {
    mat.userData.uTramo = { value: 0 };
    mat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, PLIEGUE, { uTramo: mat.userData.uTramo });
      sh.vertexShader = sh.vertexShader.replace('void main() {', 'attribute float aTibia;\nattribute float aRotula;\nattribute float aTramo;\nuniform float uTramo;\nuniform float uPliegueActivo;\nuniform float uPliegueAncho;\nuniform vec4 uPliegue;\nuniform vec4 uPliegueAtras;\nvoid main() {')
        .replace('#include <skinning_vertex>', `#include <skinning_vertex>
  if (uPliegueActivo > 0.0) {
    vec3 wPl = (modelMatrix * vec4(transformed, 1.0)).xyz;
    float lado = 1.0 - 2.0 * mix(aTibia, aTramo, uTramo);
    float kPl = uPliegueActivo * abs(lado) * (1.0 - aRotula) * smoothstep(-0.03, 0.0, dot(wPl, uPliegueAtras.xyz) - uPliegueAtras.w);
    if (kPl > 0.0) {
      float sPl = sign(lado), dPl = (dot(wPl, uPliegue.xyz) - uPliegue.w) * sPl, x = dPl / uPliegueAncho;
      float ePl = x >= 1.0 ? dPl : uPliegueAncho * exp(x - 1.0);
      wPl += uPliegue.xyz * sPl * (ePl - dPl) * kPl;
      transformed = (inverse(modelMatrix) * vec4(wPl, 1.0)).xyz;
    }
  }`);
    };
    mat.customProgramCacheKey = () => 'pliegue';
  };
  for (const m of conPiel) { conPliegue(m.material); if (m.userData.dentro) conPliegue(m.userData.dentro.material); }
  // Tendón sin pieza propia (usuario, 2026-12-11): en Z-Anatomy el tendón del poplíteo va con su músculo, y Nau 2005
  // secciona el tendón (p. 1840). Cuando un test lo resalta (la esquina posterolateral), solo su porción proximal va
  // en magenta (o discontinua, rota) y el vientre queda en su color: cada vértice lleva aTendon, su altura en reposo sobre
  // la interlínea (la altura del punto `condilo_tibial_lateral`; en el modelo, el poplíteo es un cordón
  // de 4–9 mm desde el cóndilo femoral lateral hasta ahí y se abre por debajo). Ese límite tendón–músculo es
  // esquemático, sin fuente. En el fragmento (`tendonParcial()`), sin regenerar el .glb; se mueve con la piel.
  const TENDON_PROXIMAL = { popliteo: 'condilo_tibial_lateral' };
  function tendonParcial(mat) {
    const u = { uTendon: { value: 0 }, uTendonColor: { value: new THREE.Color() } };
    mat.userData.tendon = u; mat.defines = { ...(mat.defines || {}), TENDON_PARCIAL: '' };
    const previo = mat.onBeforeCompile, clave = mat.customProgramCacheKey;
    mat.onBeforeCompile = (sh, r) => {
      previo.call(mat, sh, r);
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace('void main() {', 'attribute float aTendon;\nvarying float vTendon;\nvoid main() {\n  vTendon = aTendon;');
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float uTendon;\nuniform vec3 uTendonColor;\nvarying float vTendon;\nvoid main() {')
        .replace('#include <color_fragment>', '#include <color_fragment>\n  if (uTendon > 0.5 && vTendon < 0.0) diffuseColor.rgb = uTendonColor;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  if (uTendon > 0.5 && vTendon < 0.0) totalEmissiveRadiance = vec3(0.0);');
    };
    mat.customProgramCacheKey = () => clave.call(mat) + '|tendon';
    mat.needsUpdate = true;
  }
  for (const [id, punto] of Object.entries(TENDON_PROXIMAL)) {
    const m = mallas[id], y = puntos[punto]?.[1]; if (!m || y == null) continue;
    const pos = m.geometry.attributes.position, a = new Float32Array(pos.count);
    // En mm sobre (+) o bajo (−) la interlínea: interpolado por el triángulo, el corte sale recto y no en dientes.
    for (let i = 0; i < pos.count; i++) a[i] = (pos.getY(i) - y) * 1000;
    m.geometry.setAttribute('aTendon', new THREE.BufferAttribute(a, 1));
    tendonParcial(m.material); if (m.userData.dentro) tendonParcial(m.userData.dentro.material);
  }
  // Solo el tendón resaltado (o nada): el vientre, en `color`, sin brillo ni discontinuo.
  const ponerTendon = (m, activo, color, colorDentro) => {
    for (const [x, c] of [[m, color], [m.userData.dentro, colorDentro]]) { const u = x?.material.userData.tendon; if (!u) continue; u.uTendon.value = activo ? 1 : 0; if (activo) u.uTendonColor.value.set(c); }
  };
  const ejeRodilla = (() => { const a = puntos.epicondilo_femoral_lateral, b = puntos.epicondilo_femoral_medial; return a && b ? new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize() : new THREE.Vector3(1, 0, 0); })();
  function ponerPliegue(gTibia) {
    const muslo = new THREE.Vector3(0, 1, 0), pierna = new THREE.Vector3(0, -1, 0).transformDirection(gTibia);
    const flexion = flexionDe(gTibia);
    // Entra poco a poco de 30° a 45° (usuario, 2026-12-04: encendido de golpe a 30°, lo de detrás de la rodilla
    // saltaba hasta 19 mm en un grado); por debajo de 30° y desde 45°, como antes.
    PLIEGUE.uPliegueActivo.value = THREE.MathUtils.smoothstep(flexion, PLIEGUE_DESDE, PLIEGUE_HASTA);
    if (!PLIEGUE.uPliegueActivo.value) return;
    const atras = muslo.clone().add(pierna); atras.addScaledVector(ejeRodilla, -atras.dot(ejeRodilla)).normalize();
    const n = new THREE.Vector3().crossVectors(ejeRodilla, atras).normalize(); if (n.dot(muslo) < 0) n.negate();
    PLIEGUE.uPliegue.value.set(n.x, n.y, n.z, n.dot(pivoteRodilla));
    PLIEGUE.uPliegueAtras.value.set(atras.x, atras.y, atras.z, atras.dot(pivoteRodilla));
  }
  // El encuadre, sin la piel ni la grasa (capas 1 y 2, apagadas al entrar): así la vista de entrada es la de siempre.
  const cajaModelo = new THREE.Box3();
  for (const p of M.piezas) if (p.sistema !== 'piel' && mallas[p.id]) cajaModelo.expandByObject(mallas[p.id]);
  const centro = cajaModelo.getCenter(new THREE.Vector3());
  const radio = cajaModelo.getBoundingSphere(new THREE.Sphere()).radius;

  // Contador de fotogramas (bloque 0.6, solo con ?fps=1 en la URL): cuántos dibujos por segundo y cuánto tarda
  // cada uno, mientras se mueve algo (el visor solo dibuja cuando cambia), más triángulos y llamadas de dibujo.
  // Sin el parámetro no existe ni cuesta nada.
  const FPS = medirFps() ? { n: 0, ms: 0, t0: performance.now(), el: document.createElement('div') } : null;
  if (FPS) {
    FPS.el.className = 'v3-fps'; FPS.el.setAttribute('aria-hidden', 'true'); FPS.el.textContent = '— fps';
    caja.appendChild(FPS.el);
    FPS.reloj = setInterval(() => {
      const t = performance.now(), dt = (t - FPS.t0) / 1000;
      if (FPS.n) FPS.el.textContent = `${Math.round(FPS.n / dt)} fps · ${(FPS.ms / FPS.n).toFixed(1)} ms · ${Math.round(renderer.info.render.triangles / 1000)}k △ · ${renderer.info.render.calls} dib.`;
      FPS.n = 0; FPS.ms = 0; FPS.t0 = t;
    }, 1000);
  }
  // Guardar y recuperar lo que se ve (opciones.estado), más abajo: «Estado en la dirección». Todo cambio acaba en render().
  const conEstado = !!estado && !juego;
  let recuperando = false;
  let pedido = false;
  const render = () => { if (conEstado) pedirAviso(); if (pedido || recuperando) return; pedido = true; requestAnimationFrame(() => {
    pedido = false;
    if (!FPS) { renderer.render(escena, camara); return; }
    const t = performance.now(); renderer.render(escena, camara); FPS.ms += performance.now() - t; FPS.n++;
  }); };
  controles.addEventListener('change', render);
  const ajustar = () => {
    const w = caja.clientWidth, h = caja.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camara.aspect = w / h; camara.updateProjectionMatrix(); render();
  };
  const ro = new ResizeObserver(ajustar); ro.observe(caja);
  let vistaActual = 'anterior';
  const ponerVista = id => {
    const v = M.vistas.find(x => x.id === id) || M.vistas[0];
    vistaActual = v.id;
    const dist = radio / Math.sin(THREE.MathUtils.degToRad(camara.fov / 2)) * 0.95;
    camara.position.copy(centro).add(new THREE.Vector3(...v.dir).multiplyScalar(dist));
    controles.target.copy(centro); camara.up.set(0, 1, 0); controles.update(); render();
  };
  // Girar con el ratón o el dedo deja de ser una vista fija.
  controles.addEventListener('start', () => { vistaActual = null; });
  // Mientras se gira o se mueve el modelo, la barra y el pie se desvanecen (móvil, usuario 2026-12-05): solo cuando la
  // cámara de verdad cambia (un toque no), y vuelven al soltar.
  let girando = false;
  controles.addEventListener('change', () => { if (!girando && controles.state !== -1 && controles.state !== undefined) { girando = true; caja.classList.add('v3-girando'); } });
  controles.addEventListener('end', () => { girando = false; caja.classList.remove('v3-girando'); });
  // Límites (usuario, 2026-12-04: «¿la traslación tiene límites?»): el centro del giro no sale de la caja del
  // modelo (con un margen del 10 % de su radio), así que siempre queda algo del modelo en el centro de la
  // pantalla; al acercar, no se entra en las piezas, y al alejar, el modelo no se queda en un punto.
  const distEntrada = radio / Math.sin(THREE.MathUtils.degToRad(camara.fov / 2)) * 0.95;
  controles.minDistance = radio * 0.12; controles.maxDistance = distEntrada * 2.5;
  const cajaGiro = cajaModelo.clone().expandByScalar(radio * 0.1), dentroCaja = new THREE.Vector3();
  controles.addEventListener('change', () => {
    dentroCaja.copy(controles.target).clamp(cajaGiro.min, cajaGiro.max);
    if (dentroCaja.equals(controles.target)) return;
    const d = dentroCaja.clone().sub(controles.target);
    controles.target.add(d); camara.position.add(d);
  });

  // ---- Menús de la barra (Vista, Capas, Tejidos) ----
  // Vista se cierra al elegir; Capas y Tejidos se quedan abiertos mientras se ajustan. Se cierran
  // con el mismo botón, tocando fuera o con Escape (que no cierra nada más de Entrena).
  let menu = null, arrastre = null;
  const menuHTML = {
    // Sin panel (móvil), Encuadrar y Restablecer van aquí y no en la barra, para tapar menos el modelo (usuario, 2026-12-05).
    vista: () => `<p class="v3-pop-tit">Vista</p>${M.vistas.map(v => `<button class="v3-op" data-v3-vista="${v.id}" aria-pressed="${vistaActual === v.id}">${ICONO.marca}<span>${esc(v.nombre)}</span></button>`).join('')}
      ${ancho ? '' : `<div class="v3-vista-acc"><button class="v3-op" data-v3="encuadrar" title="Vuelve a la vista de entrada sin tocar capas, tejidos ni selección (tecla 0)">${ICONO.encuadrar}<span>Encuadrar</span></button><button class="v3-op" data-v3="restablecer" title="Vista, capas, tejidos y selección como al entrar">${ICONO.restablecer}<span>Restablecer todo</span></button></div>`}
      <p class="v3-pop-nota v3-gestos">${tactil ? AYUDA_TACTIL : AYUDA_RATON}. Doble toque: centrar el giro ahí.</p>${tactil ? '' : `<p class="v3-pop-nota v3-gestos" data-v3-teclas>${AYUDA_TECLAS}.</p>`}`,
    capas: () => `<p class="v3-pop-tit">Capas</p>
      <div class="v3-modo-capa" role="group" aria-label="Qué se ve">
        <button class="v3-modo-btn" data-v3="hacia-dentro" aria-pressed="${!E.soloCapa}">Hacia dentro</button>
        <button class="v3-modo-btn" data-v3="solo-capa" aria-pressed="${E.soloCapa}">Solo esta</button></div>
      <div class="v3-capa-fila"><button class="v3-paso" data-v3="poner" aria-label="${E.soloCapa ? 'Capa anterior' : 'Poner capa'}" ${ponerCapa(M, E) === E.capa ? 'disabled' : ''}>＋</button>
        <p class="v3-capa-txt"><b>${E.soloCapa ? `Solo la capa ${E.capa}` : `Capa ${E.capa} de ${CAPAS[CAPAS.length - 1].n}`}</b></p>
        <button class="v3-paso" data-v3="quitar" aria-label="${E.soloCapa ? 'Capa siguiente' : 'Quitar capa'}" ${quitarCapa(M, E) === E.capa ? 'disabled' : ''}>−</button></div>
      <div class="v3-capas">${CAPAS.map(c => `<button class="v3-op v3-op-capa" data-v3-capa="${c.n}" data-rel="${c.n === E.capa ? 'actual' : c.n > E.capa && !E.soloCapa ? 'dentro' : 'fuera'}" aria-pressed="${E.capa === c.n}" ${capaConPiezas(M, E, c.n) ? '' : 'disabled title="Todo lo de esta capa está apagado en Tejidos"'}><span class="v3-parada" aria-hidden="true"><span class="v3-num">${c.n}</span></span><span>${esc(c.nombre)}${capaConPiezas(M, E, c.n) ? '' : '<small class="v3-capa-nota">Oculta en Tejidos</small>'}</span></button>`).join('')}</div>
      <p class="v3-pop-nota">${E.soloCapa ? 'Desliza por los números o toca una capa para verla sola; los huesos quedan de fondo, en transparente.' : 'Desliza por los números o toca una capa para ver desde ella hacia dentro.'}</p>`,
    tejidos: () => `<p class="v3-pop-tit">Tejidos</p>${SIS_MENU.map(s => `<button class="v3-op" data-v3-sis="${s.id}" aria-pressed="${E.sistemas.has(s.id)}">${ICONO.marca}<span>${esc(s.nombre)}</span></button>`).join('')}
      <button class="v3-op v3-op-todos" data-v3="tejidos-todos" ${SIS_MENU.every(s => E.sistemas.has(s.id)) ? 'disabled' : ''}><span>Mostrar todos</span></button>
      <p class="v3-pop-nota">La piel y el tejido subcutáneo van con sus capas: Capas, la 1 y la 2.</p>`,
  };
  // ---- Movimiento (bloques 0.3 y 0.4 de docs/entrena-3d.md) ----
  // Un movimiento de data/movimientos3d.js (lo pasa Entrena): los huesos que mueve giran alrededor de su
  // eje y los ligamentos con inserciones (modelos/<región>-inserciones.json) se dibujan como tubos entre
  // ellas, del color de cuánto se alargan respecto a la posición de referencia (una escala, «esquema»).
  // Todo se mueve (bloque 0.4b): el visor solo gira los huesos del esqueleto y la piel hace el resto. Por
  // defecto se ven los huesos (translúcidos) y esos tubos; Capas y Tejidos añaden lo demás, en su color y sin
  // la escala (la escala es solo para lo que tiene curva con fuente). Tocar un tubo elige su ligamento y
  // «Aislar» lo deja solo con los huesos de fondo, y el deslizador sigue. Al salir, todo como estaba.
  let MOV = null, INSERCIONES = null, ANTES = null, animTest = 0;
  // El botón Movimiento enciende y apaga (usuario, 2026-12-07): al volver a entrar en la misma visita al visor,
  // vuelve el último movimiento con su valor. «Más ▾» de la ficha en el movimiento (fichaMas): la ficha completa.
  let ULTIMO_MOV = null, fichaMas = false;
  const grupoMov = new THREE.Group(); escena.add(grupoMov);
  const matrizGiros = giros => {
    const m = new THREE.Matrix4();
    for (const g of giros || []) {
      if (g.desplazar) { m.premultiply(new THREE.Matrix4().makeTranslation(g.desplazar[0], g.desplazar[1], g.desplazar[2])); continue; }
      const t = new THREE.Matrix4().makeTranslation(g.pivote[0], g.pivote[1], g.pivote[2]);
      const r = new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(...g.eje).normalize(), THREE.MathUtils.degToRad(g.grados));
      const ti = new THREE.Matrix4().makeTranslation(-g.pivote[0], -g.pivote[1], -g.pivote[2]);
      m.premultiply(t.multiply(r).multiply(ti));
    }
    return m;
  };
  // Huesos intermedios de la piel (seg_medio_25/50/75, exportar.py paso 6c): una fracción f de lo que hace la
  // tibia, girada alrededor del centro de los epicóndilos (G x = R(x − p) + p + d → R^f(x − p) + p + f·d). Así la
  // piel mezcla matrices a menos de 35° y no se hunde hacia el eje al final de la flexión.
  const pivoteRodilla = (() => { const a = puntos.epicondilo_femoral_lateral, b = puntos.epicondilo_femoral_medial; return a && b ? new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2) : new THREE.Vector3(); })();
  const fraccionTibia = (g, f) => {
    const q = new THREE.Quaternion().setFromRotationMatrix(g), d = pivoteRodilla.clone().applyMatrix4(g).sub(pivoteRodilla);
    const qf = new THREE.Quaternion().slerp(q, f);
    return new THREE.Matrix4().makeTranslation(pivoteRodilla.x + f * d.x, pivoteRodilla.y + f * d.y, pivoteRodilla.z + f * d.z)
      .multiply(new THREE.Matrix4().makeRotationFromQuaternion(qf))
      .multiply(new THREE.Matrix4().makeTranslation(-pivoteRodilla.x, -pivoteRodilla.y, -pivoteRodilla.z));
  };
  // Lo que oculta un test es lo de su movimiento base (el Lachman se ve como la flexión a 20°).
  const baseDe = mov => mov.base ? movimientos.find(m => m.id === mov.base.movimiento) : mov;
  const ocultos = mov => [...(mov.ocultar || []), ...(baseDe(mov)?.ocultar || [])];
  const conCurva = mov => baseDe(mov)?.ligamentos || null;
  const ligamentosMov = () => Object.entries(INSERCIONES || {}).filter(([lig, ins]) => (!conCurva(MOV.mov) || conCurva(MOV.mov)[lig]) && !ocultos(MOV.mov).includes(lig) && Object.keys(ins).every(h => !ocultos(MOV.mov).includes(h)));
  const COLOR_CARGA = COLOR_ELEGIDA, COLOR_SIN_CARGA = 0x9ca3af;
  // «Patología en 3D», nivel 1 (pendiente de revisión del usuario): lo roto del test, discontinuo (tramos alternos
  // transparentes a lo largo de la pieza, `discontinuo()`) y en un gris pizarra oscuro en vez del magenta de «cargado»
  // (usuario, 2026-12-11: el rojo translúcido se confundía con el «Más largo» de ESCALA_ALARGAMIENTO). Sin geometría
  // nueva. Ese gris no está en la escala ni es el magenta, ni el gris claro de «no lo carga».
  const COLOR_ROTO = 0x334155, PASO_ROTO = 0.004;   // un tramo lleno y uno vacío cada 4 mm
  // Freno secundario (`secundaria`: el LCA en el valgo a 0°): carga, pero menos. Violeta (2026-12-11): el rosa claro de
  // antes (#f9a8d4) se distinguía del magenta, pero detrás del hueso translúcido, con fondo claro, se fundía con él
  // (comparado en capturas; docs/entrena-3d.md, «Tendón del poplíteo y violeta del freno secundario»). No es de la escala ni el magenta; en un test no se pinta la escala.
  const COLOR_SECUNDARIA = 0x8b5cf6;
  const lesionActiva = () => !!(MOV && esTest() && !MOV.oculto && MOV.lesion && MOV.mov.lesion);
  const roto = lig => lesionActiva() && piezasLesion(MOV.mov.lesion).includes(lig);
  const secundaria = lig => esTest() && !MOV.oculto && (MOV.mov.secundaria?.piezas || []).includes(lig);
  // Tramos alternos transparentes a lo largo del eje A→B (en el mundo), en el fragmento: vale para el tubo, la forma del
  // ligamento y las piezas resaltadas (con piel y pliegue, así que se encadena con su onBeforeCompile). `activo` lo
  // enciende y lo apaga sin recompilar.
  function discontinuo(mat, activo, a, b) {
    if (!mat.userData.disc) {
      const u = { uDisc: { value: 0 }, uDiscA: { value: new THREE.Vector3() }, uDiscD: { value: new THREE.Vector3(0, 1, 0) }, uDiscPaso: { value: PASO_ROTO } };
      mat.userData.disc = u;
      const previo = mat.onBeforeCompile, clave = mat.customProgramCacheKey;
      mat.onBeforeCompile = (sh, r) => {
        previo.call(mat, sh, r);
        Object.assign(sh.uniforms, u);
        sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vDiscW;\nvoid main() {').replace('#include <project_vertex>', '#include <project_vertex>\n  vDiscW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform float uDisc;\nuniform vec3 uDiscA;\nuniform vec3 uDiscD;\nuniform float uDiscPaso;\nvarying vec3 vDiscW;\nvoid main() {\n#ifdef TENDON_PARCIAL\n  if (uTendon > 0.5 && vTendon < 0.0) {} else\n#endif\n  if (uDisc > 0.5 && fract(dot(vDiscW - uDiscA, uDiscD) / uDiscPaso) > 0.5) discard;');
      };
      mat.customProgramCacheKey = () => clave.call(mat) + '|disc';
      mat.needsUpdate = true;
    }
    const u = mat.userData.disc;
    u.uDisc.value = activo ? 1 : 0;
    if (activo && a && b) { u.uDiscA.value.copy(a); u.uDiscD.value.copy(b).sub(a).normalize(); }
  }
  // El eje de una pieza sin tubo (las de `resaltar`): la diagonal más larga de su caja en el mundo.
  const ejePieza = m => { const c = new THREE.Box3().setFromObject(m), t = c.getSize(new THREE.Vector3()), k = t.x >= t.y && t.x >= t.z ? 'x' : t.y >= t.z ? 'y' : 'z';
    const a = c.min.clone(), b = c.max.clone(); for (const j of ['x', 'y', 'z']) if (j !== k) a[j] = b[j] = (c.min[j] + c.max[j]) / 2; return [a, b]; };
  const rangoMov = () => esTest() ? rangoTest(MOV.mov, lesionActiva()) : MOV.mov.rango;
  const numero = v => String(Math.round(v * 10) / 10).replace('.', ',');
  // Rotación: el sentido va con el valor («10° ext.», «4° int.»); los tests en mm, con decimales.
  const textoValor = (largo = false) => MOV.mov.tipo === 'rotacion' || MOV.mov.hombro?.rotacion ? `${numero(Math.abs(MOV.angulo))}${largo ? ' grados' : '°'}${MOV.angulo > 0 ? (largo ? ' de rotación externa' : ' ext.') : MOV.angulo < 0 ? (largo ? ' de rotación interna' : ' int.') : ''}`
    : esTest() && !enGrados() ? `${numero(MOV.angulo)}${largo ? ' milímetros' : ' mm'}` : esTest() ? `${numero(MOV.angulo)}${largo ? ' grados' : '°'}` : `${Math.round(MOV.angulo)}${largo ? ' grados' : '°'}`;
  // Cuántos sujetos hay detrás del valor (rotaciones del hombro, `hombro.sujetos`): siempre a la vista, para que el pie no baile
  const textoSujetos = () => { const S = MOV.mov.hombro?.sujetos, x = sujetosEn(MOV.mov, MOV.angulo); return !S ? '' : x ? `Extremo: medido en ${x.n} de ${x.total} sujetos.` : `Medido en los ${S.total} sujetos.`; };
  const insignia = () => MOV.mov.tipo === 'rotacion' || MOV.mov.hombro?.rotacion ? numero(MOV.angulo) + '°' : esTest() ? numero(MOV.angulo) : Math.round(MOV.angulo) + '°';
  const esTest = () => ['traslacion', 'apertura', 'rotacion'].includes(MOV?.mov.tipo);
  const enGrados = () => !esTest() || MOV.mov.unidad === '°';
  const unidad = () => enGrados() ? '°' : ' mm';
  // Ligamento con su forma anatómica que sigue al tubo (usuario, 2026-12-05): cada vértice guarda dónde cae a lo largo
  // de la recta de reposo entre sus inserciones (t) y su separación de ella; en la pose va al mismo t de la recta
  // posada (se estira con ella) con la separación girada lo que gira ese tramo: del giro de un hueso al del otro,
  // repartido por t, más lo que falta para alinearse con la recta. Con la piel lineal, los colaterales y los
  // cruzados se abrían en abanico a mucha flexión. La mecánica (largo, color) sigue siendo la del tubo.
  // El colateral medial, además, rodea el hueso (usuario, 2026-12-06: la banda recta cortaba el cóndilo y la tibia,
  // y la porción profunda quedaba por delante de la superficial): cada punto de su recta se aparta hacia fuera
  // (hacia medial, perpendicular a la recta) lo que diga modelos/<región>-colateral.json para ese movimiento y ese
  // valor, calculado fuera del visor (tools/modelo-3d/colateral.mjs): lo justo para quedar por fuera del fémur, la
  // tibia, el menisco medial y la porción profunda. Sin archivo, la banda va recta, como antes.
  const colateralDatos = (() => {
    if (!colateralGuardado?.movimientos) return null;
    const N = colateralGuardado.puntos, r = {};
    for (const [lig, movs] of Object.entries(colateralGuardado.movimientos)) r[lig] = Object.fromEntries(Object.entries(movs).map(([id, m]) => { const a = new Int16Array(deBase64(m.datos).buffer);
      return [id, { desde: m.desde, paso: m.paso, filas: Array.from({ length: a.length / N }, (_, k) => Float32Array.from(a.subarray(k * N, (k + 1) * N), x => x * 1e-5)) }]; }));
    return r;
  })();
  const colateralAparta = lig => {
    if (caja.colateralPrevia) return caja.colateralPrevia[lig] || null;
    const g = colateralDatos?.[lig]?.[MOV.mov.id]; if (!g || g.filas.length < 2) return null;
    const x = Math.min(g.filas.length - 1, Math.max(0, (MOV.angulo - g.desde) / g.paso)), i = Math.min(g.filas.length - 2, Math.floor(x)), k = x - i;
    return g.filas[i].map((v, j) => v + (g.filas[i + 1][j] - v) * k);
  };
  // Meniscos que se amoldan al cóndilo (H15; paso 4 del cierre de la rodilla, 2026-12-07, pendiente de revisión del
  // usuario): con la bisagra del modelo el cóndilo se hundía hasta 4,7 mm en el menisco lateral y 2,7 en el medial.
  // Deslizarlos hacia atrás, que era el plan, lo empeora (medido: tools/modelo-3d/meniscos.mjs --deslizar); lo que
  // se calcula fuera del visor, por movimiento y valor, es cuánto baja cada vértice hacia la meseta (en vertical,
  // en el sistema de la tibia) para quedar por fuera del cóndilo: modelos/<región>-meniscos.json, un byte por
  // vértice. El contorno, los cuernos y la cara inferior no se mueven. Sin archivo, o fuera del movimiento, la malla
  // de reposo. Un test que no mueve la tibia (el deslizamiento de la rótula) usa la flexión de su ángulo de base.
  const meniscosDatos = (() => {
    if (!meniscosGuardados?.movimientos) return null;
    const r = {};
    for (const [id, m] of Object.entries(meniscosGuardados.movimientos)) r[id] = { desde: m.desde, paso: m.paso, filas: Object.fromEntries(Object.entries(m.datos).map(([p, b]) => { const a = deBase64(b), n = meniscosGuardados.piezas[p];
      return [p, Array.from({ length: a.length / n }, (_, k) => a.subarray(k * n, (k + 1) * n))]; })) };
    return r;
  })();
  const restoMenisco = new Map();
  if (meniscosDatos) for (const [p, n] of Object.entries(meniscosGuardados.piezas)) {
    const m = mallas[p], pos = m?.geometry.attributes.position; if (!pos || pos.isInterleavedBufferAttribute || pos.count !== n) continue;
    m.updateMatrixWorld(true);
    restoMenisco.set(p, { base: Float32Array.from(pos.array), abajo: new THREE.Vector3(0, -1, 0).transformDirection(m.matrixWorld.clone().invert()), puesto: false });
  }
  function amoldarMeniscos() {
    let g = null, valor = 0;
    if (MOV && meniscosDatos && !caja.meniscosSinAmoldar) { g = meniscosDatos[MOV.mov.id]; valor = MOV.angulo; if (!g && MOV.mov.base) { g = meniscosDatos[MOV.mov.base.movimiento]; valor = MOV.mov.base.angulo; } }
    for (const [p, r] of restoMenisco) {
      const f = g?.filas[p], pos = mallas[p].geometry.attributes.position;
      if (!f || f.length < 2) { if (r.puesto) { pos.array.set(r.base); pos.needsUpdate = true; r.puesto = false; } continue; }
      const x = Math.min(f.length - 1, Math.max(0, (valor - g.desde) / g.paso)), i = Math.min(f.length - 2, Math.floor(x)), k = x - i, u = meniscosGuardados.unidad / 1000;
      for (let j = 0; j < pos.count; j++) { const d = (f[i][j] + (f[i + 1][j] - f[i][j]) * k) * u; pos.array[3 * j] = r.base[3 * j] + r.abajo.x * d; pos.array[3 * j + 1] = r.base[3 * j + 1] + r.abajo.y * d; pos.array[3 * j + 2] = r.base[3 * j + 2] + r.abajo.z * d; }
      pos.needsUpdate = true; r.puesto = true; mallas[p].geometry.boundingSphere = null; mallas[p].geometry.boundingBox = null;
    }
  }
  // Extremo femoral anclado (usuario, 2026-12-07, captura a 118°: la inserción femoral del colateral medial quedaba
  // oblicua y tocaba el epicóndilo por un punto). La banda giraba entera con la recta entre inserciones (más de 100°
  // al final de la flexión), su huella con ella, y lo apartado para rodear el cóndilo la separaba del hueso hasta
  // 4 mm. Ahora, hasta `rigido` (fracción de la recta de reposo; la huella) la banda va rígida con el fémur, como
  // en reposo; desde ahí rodea, de canto, una polea de radio `radio` (m) y sale por la tangente hacia la inserción
  // tibial, repartiendo el estiramiento en lo que queda. Lo apartado no se aplica en la huella y entra con una
  // rampa en los `rampa` siguientes (tools/modelo-3d/colateral.mjs lo sabe y lo compensa).
  const ANCLA_LIG = { lcm_superficial: { rigido: 0.06, radio: 0.005, rampa: 0.12 } };
  const pesoAncla = (anc, t) => { const x = Math.min(1, Math.max(0, (t - anc.rigido) / anc.rampa)); return x * x * (3 - 2 * x); };
  const restoLig = new Map();
  function formaLigamento(lig, ins, giros, color, aparta = null) {
    const [hA, hB] = Object.keys(ins);
    if (!restoLig.has(lig)) {
      const m = mallas[lig], g = m.geometry, pos = g.attributes.position, n = pos.count;
      const A0 = new THREE.Vector3(...ins[hA].centro), B0 = new THREE.Vector3(...ins[hB].centro), D0 = B0.clone().sub(A0), L2 = D0.lengthSq();
      const t = new Float32Array(n), off = new Float32Array(3 * n), v = new THREE.Vector3();
      for (let i = 0; i < n; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).sub(A0); t[i] = v.dot(D0) / L2; v.addScaledVector(D0, -t[i]); off.set([v.x, v.y, v.z], 3 * i); }
      const geo = new THREE.BufferGeometry(); geo.setIndex(g.index); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * n), 3));
      restoLig.set(lig, { A0, D0, t, off, geo, n });
    }
    const R = restoLig.get(lig), P = insercionesEnPose(ins, giros), A = new THREE.Vector3(...P[hA]), B = new THREE.Vector3(...P[hB]), D = B.clone().sub(A), dn = D.clone().normalize();
    const qA = new THREE.Quaternion().setFromRotationMatrix(matrizGiros(giros[hA])), qB = new THREE.Quaternion().setFromRotationMatrix(matrizGiros(giros[hB]));
    const arr = R.geo.attributes.position.array, q = new THREE.Quaternion(), giro = new THREE.Quaternion(), d = new THREE.Vector3(), o = new THREE.Vector3();
    // Hacia fuera: el lado del ligamento (medial o lateral), perpendicular a la recta
    const fuera = new THREE.Vector3(Math.sign(R.A0.x) || 1, 0, 0); fuera.addScaledVector(dn, -fuera.dot(dn)).normalize();
    // Extremo anclado (ANCLA_LIG): hasta t0 la banda va rígida con su hueso; desde ahí rodea una polea de radio `radio`
    // en el plano de la recta de reposo (girada con el hueso) y el otro extremo, y sale por la tangente hacia él.
    const anc = ANCLA_LIG[lig];
    let pol = null;
    if (anc) {
      const L0 = R.D0.length(), e0 = R.D0.clone().applyQuaternion(qA).normalize(), A1 = A.clone().addScaledVector(e0, anc.rigido * L0), b = B.clone().sub(A1);
      const bx = b.dot(e0), lado = b.clone().addScaledVector(e0, -bx), by = lado.length(), e1 = by > 1e-9 ? lado.multiplyScalar(1 / by) : null;
      const Mh = Math.hypot(bx, by - anc.radio), phi = e1 ? Math.atan2(by - anc.radio, bx) + Math.asin(Math.min(1, anc.radio / Mh)) : 0;
      if (phi > 1e-4) {
        const u = e0.clone().multiplyScalar(Math.cos(phi)).addScaledVector(e1, Math.sin(phi)), nrm = new THREE.Vector3().crossVectors(e0, e1);
        const Ls = Math.sqrt(Math.max(0, Mh * Mh - anc.radio * anc.radio)), Sa = anc.radio * phi;
        pol = { e0, A1, u, nrm, O: A1.clone().addScaledVector(e1, anc.radio), E: B.clone().addScaledVector(u, -Ls), Sa, k: (Sa + Ls) / ((1 - anc.rigido) * L0), L0, giroArco: new THREE.Quaternion() };
      }
    }
    const K = aparta ? aparta.length - 1 : 0, haciaLinea = pol ? pol.u : dn;
    for (let i = 0; i < R.n; i++) {
      const ti = R.t[i], tc = Math.min(1, Math.max(0, ti));
      q.slerpQuaternions(qA, qB, anc ? Math.min(1, Math.max(0, (ti - anc.rigido) / (1 - anc.rigido))) : tc); d.copy(R.D0).applyQuaternion(q).normalize(); giro.setFromUnitVectors(d, haciaLinea).multiply(q);
      o.set(R.off[3 * i], R.off[3 * i + 1], R.off[3 * i + 2]).applyQuaternion(giro);
      if (pol) {
        const s = (ti - anc.rigido) * pol.L0 * (ti > anc.rigido ? pol.k : 1);
        if (s >= pol.Sa) o.add(pol.E).addScaledVector(pol.u, s - pol.Sa);
        else { o.add(pol.E).sub(pol.O).applyQuaternion(pol.giroArco.setFromAxisAngle(pol.nrm, -(pol.Sa - Math.max(0, s)) / anc.radio)).add(pol.O); if (s < 0) o.addScaledVector(pol.e0, s); }
      } else o.add(A).addScaledVector(D, ti);
      const w = anc ? pesoAncla(anc, ti) : 1;
      if (aparta && w > 0) { const x = tc * K, j = Math.min(K - 1, Math.floor(x)); o.addScaledVector(fuera, w * (aparta[j] + (aparta[j + 1] - aparta[j]) * (x - j))); }
      arr[3 * i] = o.x; arr[3 * i + 1] = o.y; arr[3 * i + 2] = o.z;
    }
    R.fuera = fuera;
    R.geo.attributes.position.needsUpdate = true; R.geo.computeVertexNormals(); R.geo.computeBoundingSphere();
    const f = new THREE.Mesh(R.geo, new THREE.MeshStandardMaterial({ color, roughness: 0.6 }));
    f.name = 'forma:' + lig; f.raycast = () => {}; f.renderOrder = 5; f.userData.geoGuardada = true;
    return f;
  }
  // Cruzados (LIG_CURVOS): cada vértice guarda su t sobre la recta entre los centros de inserción (femoral, t = 0;
  // tibial, t = 1) y su separación de la línea central del ligamento en reposo (C, la media de sus vértices en
  // franjas de t, suavizada). En la pose, la línea central es una curva de Hermite entre sus extremos, cada uno
  // movido con su hueso y con la tangente que tenía girada con él, más lo que la línea de reposo se apartaba de su
  // propia Hermite (así en reposo sale idéntica); la separación de cada vértice gira del giro del fémur al de la
  // tibia, repartido por t, y se alinea con la tangente de la curva. Los extremos van rígidos con su hueso, el
  // gancho femoral incluido, y el LCA se retuerce al flexionar porque la tibia gira respecto al fémur.
  const restoCruz = new Map(), curvasPose = new Map();
  function restoCruzado(lig, ins) {
    const [hA, hB] = Object.keys(ins);
    const V = (...a) => new THREE.Vector3(...a);
    if (!restoCruz.has(lig)) {
      const m = mallas[lig], g = m.geometry, pos = g.attributes.position, n = pos.count;
      const A0 = V(...ins[hA].centro), D0 = V(...ins[hB].centro).sub(A0), L2 = D0.lengthSq();
      const t = new Float32Array(n), P = [];
      for (let i = 0; i < n; i++) { const v = V().fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld); P.push(v); t[i] = v.clone().sub(A0).dot(D0) / L2; }
      // Línea central: media por franjas de t, suavizada dos veces (1-2-1)
      const NB = 14, tmin = Math.min(...t), tmax = Math.max(...t), franjas = Array.from({ length: NB }, () => ({ n: 0, c: V(), t: 0 }));
      for (let i = 0; i < n; i++) { const b = Math.min(NB - 1, Math.floor((t[i] - tmin) / (tmax - tmin) * NB)); franjas[b].n++; franjas[b].c.add(P[i]); franjas[b].t += t[i]; }
      let nodos = franjas.filter(f => f.n).map(f => ({ t: f.t / f.n, c: f.c.divideScalar(f.n) }));
      for (let k = 0; k < 2; k++) nodos = nodos.map((x, i) => i === 0 || i === nodos.length - 1 ? x : { t: x.t, c: nodos[i - 1].c.clone().add(x.c.clone().multiplyScalar(2)).add(nodos[i + 1].c).multiplyScalar(0.25) });
      const t0 = nodos[0].t, t1 = nodos[nodos.length - 1].t;
      const C = tt => { tt = Math.min(t1, Math.max(t0, tt)); let i = 1; while (i < nodos.length - 1 && nodos[i].t < tt) i++; const a = nodos[i - 1], b = nodos[i], f = (tt - a.t) / (b.t - a.t || 1); return a.c.clone().lerp(b.c, f); };
      const dC = tt => { const h = (t1 - t0) / 200; return C(Math.min(t1, tt + h)).sub(C(Math.max(t0, tt - h))).normalize(); };
      // Hermite de reposo entre los extremos de C, y lo que C se aparta de ella
      const T0 = dC(t0), T1 = dC(t1), E0 = C(t0), E1 = C(t1);
      const MUESTRAS = 40, S = Array.from({ length: MUESTRAS + 1 }, (_, k) => t0 + (t1 - t0) * k / MUESTRAS);
      const hermite = (p0, p1, m0, m1, u) => { const u2 = u * u, u3 = u2 * u; return p0.clone().multiplyScalar(2 * u3 - 3 * u2 + 1).add(m0.clone().multiplyScalar(u3 - 2 * u2 + u)).add(p1.clone().multiplyScalar(-2 * u3 + 3 * u2)).add(m1.clone().multiplyScalar(u3 - u2)); };
      const k = E1.distanceTo(E0), resid = S.map((tt, j) => C(tt).sub(hermite(E0, E1, T0.clone().multiplyScalar(k), T1.clone().multiplyScalar(k), j / MUESTRAS)));
      const tan = S.map(dC);
      const muestra = new Uint16Array(n), off = new Float32Array(3 * n);
      for (let i = 0; i < n; i++) { const j = Math.round((Math.min(t1, Math.max(t0, t[i])) - t0) / (t1 - t0) * MUESTRAS); muestra[i] = j; const o = P[i].clone().sub(C(S[j])); off.set([o.x, o.y, o.z], 3 * i); }
      // Grosor de cada sección: la mediana de la distancia de sus vértices a la línea central (sin lo que va a lo largo)
      const dist = S.map(() => []);
      for (let i = 0; i < n; i++) { const o = V(off[3 * i], off[3 * i + 1], off[3 * i + 2]), tj = tan[muestra[i]]; dist[muestra[i]].push(o.addScaledVector(tj, -o.dot(tj)).length()); }
      const med = a => { if (!a.length) return null; a.sort((x, y) => x - y); return a[a.length >> 1]; };
      let radio = dist.map(med); for (let j = 0; j < radio.length; j++) if (radio[j] == null) radio[j] = radio[j - 1] ?? radio.find(x => x != null);
      // Cada sección con lo que sus vértices se apartan de su punto de la línea central y su mayor distancia: para medir hasta dónde llega en una dirección (separarCruzados), no con un radio medio, que en
      // un ligamento plano como el LCP se quedaba corto por los bordes.
      const seccion = S.map(() => []), radioMax = S.map(() => 0);
      for (let i = 0; i < n; i++) { const j = muestra[i], o = V(off[3 * i], off[3 * i + 1], off[3 * i + 2]); seccion[j].push(o); radioMax[j] = Math.max(radioMax[j], o.length()); }
      const geo = new THREE.BufferGeometry(); geo.setIndex(g.index); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * n), 3));
      restoCruz.set(lig, { n, S, t0, t1, E0, E1, T0, T1, resid, tan, muestra, off, geo, MUESTRAS, hermite, radio, seccion, radioMax, reposo: S.map(C) });
    }
    return restoCruz.get(lig);
  }
  // Línea central de un cruzado en la pose (y el giro de cada sección, antes de alinearlo con la curva)
  function curvaCruzado(lig, ins, giros) {
    const [hA, hB] = Object.keys(ins);
    const R = restoCruzado(lig, ins);
    const MA = matrizGiros(giros[hA]), MB = matrizGiros(giros[hB]);
    const qA = new THREE.Quaternion().setFromRotationMatrix(MA), qB = new THREE.Quaternion().setFromRotationMatrix(MB);
    const P0 = R.E0.clone().applyMatrix4(MA), P1 = R.E1.clone().applyMatrix4(MB), k = P1.distanceTo(P0);
    const M0 = R.T0.clone().applyQuaternion(qA).multiplyScalar(k), M1 = R.T1.clone().applyQuaternion(qB).multiplyScalar(k);
    // Peso del giro de la tibia a lo largo del ligamento: 0 en el extremo femoral, 1 en el tibial
    const peso = j => { const u = j / R.MUESTRAS, x = Math.min(1, Math.max(0, (u - 0.1) / 0.8)); return x * x * (3 - 2 * x); };
    const q = [], curva = [];
    for (let j = 0; j <= R.MUESTRAS; j++) { const qj = new THREE.Quaternion().slerpQuaternions(qA, qB, peso(j)); q.push(qj); curva.push(R.hermite(P0, P1, M0, M1, j / R.MUESTRAS).add(R.resid[j].clone().applyQuaternion(qj))); }
    return { R, curva, q };
  }
  // Los dos cruzados no se meten el uno en el otro (usuario, 2026-12-06: se superponían de 30 a 80°). Para cada par de
  // secciones, hasta dónde llega cada una hacia la otra: el vértice de la sección más adelantado en esa dirección, con
  // la sección girada como se pinta (girosSeccion). Si entre las dos llegan más allá de la distancia entre sus puntos de
  // la línea central (más medio milímetro, MARGEN_CRUCE), se apartan, repartido a lo largo del ligamento (gaussiana de 3
  // muestras) y nada en los extremos, que van con su hueso. Unas pasadas, hasta que no queda solape. Ni en reposo se
  // meten: se tocan, como en la rodilla real.
  // La primera versión medía cada sección con un radio medio y dejaba en reposo el solape que ya traía la malla: el
  // borde ancho del LCP seguía entrando en el LCA a 45–60° (usuario, 2026-12-06, captura a 46°).
  // El LCA se aparta el doble que el LCP (REPARTO_LCA): apartando lo mismo cada uno, el LCP baja hacia la tibia a 40°
  // (24 vértices de muestra más dentro de ella que en reposo); apartando el triple, el LCA sube hacia el fémur a 60°
  // (14 más). Con el doble, 22 y 9.
  const REPARTO_LCA = 2, MARGEN_CRUCE = 0.0005;
  // Cruzados en la flexión, calculados fuera del visor (usuario, 2026-12-06; tools/modelo-3d/cruzados.mjs →
  // modelos/<región>-cruzados.json): separarCruzados() resolvía cada ángulo desde cero y entre 43 y 45° cambiaba de
  // solución (la forma saltaba 6,8 mm en un grado). El archivo guarda, cada `paso` grados, cuánto se aparta cada punto
  // de la línea central de cada cruzado de su curva sin separar (centésimas de mm), calculado de 0 a 140° partiendo
  // cada ángulo de la solución del anterior; aquí solo se mezclan los dos ángulos vecinos. En los tests (Lachman,
  // cajones, rotaciones…) se parte de lo guardado para su flexión de base y se termina de separar aquí.
  const V3 = v => v.isVector3 ? v : new THREE.Vector3(v[0], v[1], v[2]);
  const cruzadosDatos = (() => {
    if (!cruzadosGuardados?.ligamentos) return null;
    return Object.fromEntries(Object.entries(cruzadosGuardados.ligamentos).map(([l, t]) => { const a = new Int16Array(deBase64(t).buffer), n = cruzadosGuardados.puntos * 3; return [l, Array.from({ length: a.length / n }, (_, k) => Array.from({ length: cruzadosGuardados.puntos }, (_, j) => new THREE.Vector3(a[k * n + 3 * j], a[k * n + 3 * j + 1], a[k * n + 3 * j + 2]).multiplyScalar(1e-5)))]; }));
  })();
  const cruzadoGuardado = (lig, angulo) => {
    const g = cruzadosDatos?.[lig]; if (!g || g.length < 2) return null;
    const x = Math.min(g.length - 1, Math.max(0, angulo / cruzadosGuardados.paso)), i = Math.min(g.length - 2, Math.floor(x));
    return g[i].map((v, j) => v.clone().lerp(g[i + 1][j], x - i));
  };
  const alcance = (R, j, q, dir) => { const d = dir.clone().applyQuaternion(q.clone().invert()); let m = 0; for (const o of R.seccion[j]) m = Math.max(m, o.dot(d)); return m; };
  const solapeCruce = (a, b, i, j, A, B, qa, qb) => {
    const v = A.clone().sub(B), d = v.length();
    if (d < 1e-6 || d > a.radioMax[i] + b.radioMax[j] + MARGEN_CRUCE) return { pen: 0, v, d };
    v.divideScalar(d);
    return { pen: alcance(a, i, qa, v.clone().negate()) + alcance(b, j, qb, v) + MARGEN_CRUCE - d, v, d };
  };
  function separarCruzados(a, b) {
    const N = a.curva.length;
    const movil = i => { const u = i / (N - 1); return Math.min(1, Math.max(0, 4 * u * (1 - u) * 1.6 - 0.1)); };
    const suavizar = d => d.map((_, i) => { const r = new THREE.Vector3(); let w = 0; for (let k = -6; k <= 6; k++) { const j = i + k; if (j < 0 || j >= N) continue; const g = Math.exp(-(k * k) / 18); r.addScaledVector(d[j], g); w += g; } return r.divideScalar(w); });
    for (let pasada = 0; pasada < 12; pasada++) {
      const da = a.curva.map(() => new THREE.Vector3()), db = b.curva.map(() => new THREE.Vector3()); let hay = false;
      const ga = girosSeccion(a.R, a.curva, a.q), gb = girosSeccion(b.R, b.curva, b.q);
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const { pen, v, d } = solapeCruce(a.R, b.R, i, j, a.curva[i], b.curva[j], ga[i], gb[j]);
        if (pen <= 0 || d < 1e-6) continue;
        hay = true;
        const ma = movil(i) * REPARTO_LCA, mb = movil(j), tot = ma + mb || 1;
        da[i].addScaledVector(v, pen * ma / tot); db[j].addScaledVector(v, -pen * mb / tot);
      }
      if (!hay) break;
      const sa = suavizar(da), sb = suavizar(db);
      a.curva.forEach((c, i) => c.addScaledVector(sa[i], movil(i))); b.curva.forEach((c, j) => c.addScaledVector(sb[j], movil(j)));
    }
  }
  // El giro de cada sección en la pose: el de sus huesos (q) más lo que hace falta para seguir la tangente de la curva.
  const girosSeccion = (R, curva, q) => curva.map((c, j) => { const d = curva[Math.min(R.MUESTRAS, j + 1)].clone().sub(curva[Math.max(0, j - 1)]).normalize(); return new THREE.Quaternion().setFromUnitVectors(R.tan[j].clone().applyQuaternion(q[j]), d).multiply(q[j]); });
  function formaCruzado(lig, ins, giros, color) {
    const { R, curva, q } = curvasPose.get(lig) || curvaCruzado(lig, ins, giros);
    const giro = girosSeccion(R, curva, q);
    const arr = R.geo.attributes.position.array, o = new THREE.Vector3();
    for (let i = 0; i < R.n; i++) {
      const j = R.muestra[i];
      o.set(R.off[3 * i], R.off[3 * i + 1], R.off[3 * i + 2]).applyQuaternion(giro[j]).add(curva[j]);
      arr[3 * i] = o.x; arr[3 * i + 1] = o.y; arr[3 * i + 2] = o.z;
    }
    R.geo.attributes.position.needsUpdate = true; R.geo.computeVertexNormals(); R.geo.computeBoundingSphere();
    const f = new THREE.Mesh(R.geo, new THREE.MeshStandardMaterial({ color, roughness: 0.6 }));
    f.name = 'forma:' + lig; f.raycast = () => {}; f.renderOrder = 5; f.userData.geoGuardada = true;
    return f;
  }
  function posarMovimiento() {
    const giros = poseHuesos(MOV.mov, MOV.angulo, puntos, movimientos), gTibia = matrizGiros(giros.tibia);
    for (const [s, b] of Object.entries(ESQ)) {
      if (s === 'femur') continue;   // la raíz, quieta
      const medio = /^medio_(\d+)$/.exec(s);
      b.matrixAutoUpdate = false;
      b.matrix.copy(b.parent.matrixWorld).invert().multiply(medio ? fraccionTibia(gTibia, medio[1] / 100) : matrizGiros(giros[s])).multiply(b.userData.reposoMundo);
    }
    gltf.scene.updateMatrixWorld(true);
    for (const m of conPiel) { m.boundingSphere = null; m.boundingBox = null; }
    ponerFormasHombro(MOV.mov.hombro ? MOV.mov : null, MOV.angulo);
    ponerFormas(giroFlexion(gTibia));
    ponerPliegue(gTibia);
    amoldarMeniscos();
    vaciar(grupoMov);
    // El color: en un giro, cuánto se alarga cada ligamento según la fuente; en un test, la estructura que
    // carga (en magenta) y las demás en gris.
    const ligs = ligamentosMov(), e = esTest() ? {} : alargamientos(MOV.mov, MOV.angulo, puntos, Object.fromEntries(ligs), movimientos);
    MOV.alargamiento = e;
    const colorLig = lig => roto(lig) ? COLOR_ROTO : secundaria(lig) ? COLOR_SECUNDARIA : esTest() ? (!MOV.oculto && MOV.mov.carga.includes(lig) ? COLOR_CARGA : COLOR_SIN_CARGA) : colorAlargamiento(e[lig]);
    curvasPose.clear();
    for (const [lig, ins] of ligs) if (LIG_CURVOS.has(lig) && mallas[lig]) curvasPose.set(lig, curvaCruzado(lig, ins, giros));
    if (curvasPose.size === 2) {
      const base = new Map([...curvasPose].map(([l, c]) => [l, c.curva.map(v => v.clone())]));
      // De dónde parte la separación: lo que ponga el guion que calcula el archivo (cruzadosPrevia), o lo guardado
      // para este ángulo de flexión (en un test, el de su flexión de base).
      const angulo = esTest() ? MOV.mov.base?.angulo : MOV.angulo;
      const previa = caja.cruzadosPrevia || (angulo != null ? Object.fromEntries([...curvasPose.keys()].map(l => [l, cruzadoGuardado(l, angulo)])) : {});
      const hay = [...curvasPose.keys()].every(l => previa[l]?.length === base.get(l).length);
      if (hay) for (const [l, c] of curvasPose) c.curva.forEach((v, j) => v.add(V3(previa[l][j])));
      // En la flexión, lo guardado es ya la solución: no se vuelve a calcular.
      if (!hay || esTest() || caja.cruzadosPrevia) separarCruzados(...curvasPose.values());
      MOV.cruzados = Object.fromEntries([...curvasPose].map(([l, c]) => [l, c.curva.map((v, j) => v.clone().sub(base.get(l)[j]).toArray())]));
    }
    for (const [lig, ins] of ligs) {
      const [a, b] = Object.values(insercionesEnPose(ins, giros)).map(v => new THREE.Vector3(...v));
      const largo = a.distanceTo(b);
      const tubo = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 1, 12), new THREE.MeshStandardMaterial({ color: colorLig(lig), roughness: 0.6 }));
      tubo.position.copy(a).add(b).multiplyScalar(0.5); tubo.scale.set(1, largo, 1);
      tubo.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      tubo.name = 'tubo:' + lig; tubo.raycast = () => {}; tubo.renderOrder = 5; tubo.userData.color = colorLig(lig);
      // Para tocarlo con el dedo: un cilindro invisible más grueso (5 mm de radio) a lo largo del tubo.
      const toque = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 1, 8), new THREE.MeshBasicMaterial({ visible: false }));
      toque.name = 'toque:' + lig; tubo.add(toque);
      grupoMov.add(tubo);
      if (LIG_MALLA.has(lig) && mallas[lig]) grupoMov.add(LIG_CURVOS.has(lig) ? formaCruzado(lig, ins, giros, colorLig(lig)) : formaLigamento(lig, ins, giros, colorLig(lig), colateralAparta(lig)));
      // Roto: discontinuo (la forma y el tubo), para que se lea «no frena» y no «carga».
      if (roto(lig)) for (const x of [tubo, grupoMov.getObjectByName('forma:' + lig)].filter(Boolean)) discontinuo(x.material, true, a, b);
    }
    // Un test: una flecha en la tuberosidad tibial hacia donde la mano lleva la tibia (decisión 7: las
    // manos del examinador como flechas, nunca un avatar).
    // (Un test de la rótula la pone en su polo inferior: `flechaEn`.)
    const pf = puntos[MOV.mov.flechaEn || 'tuberosidad_tibial'];
    if (esTest() && pf) {
      const g = giros[MOV.mov.mueve[0]] || [], o = new THREE.Vector3(...aplicarGiros(pf, g));
      // En la rotación, la flecha sigue al sentido: la tuberosidad va hacia lateral con la externa.
      const dir = MOV.mov.tipo === 'rotacion' ? DIRECCIONES[MOV.angulo >= 0 ? 'lateral' : 'medial'] : DIRECCIONES[MOV.mov.direccion];
      const fin = new THREE.Vector3(...aplicarGiros(pf.map((c, k) => c + dir[k] * 0.03), g));
      const flecha = new THREE.ArrowHelper(fin.clone().sub(o).normalize(), o, 0.03, COLOR_CARGA, 0.009, 0.006);
      flecha.name = 'flecha'; flecha.traverse(x => { x.raycast = () => {}; if (x.material) { x.material.depthTest = false; x.renderOrder = 11; } });
      grupoMov.add(flecha);
    }
    pintarTubos();
  }
  // Color de cada tubo: el de la escala (o el del test); el elegido en magenta, salvo aislado o tras tocar
  // fuera (se ve en su color). Aislado uno, los demás no se ven.
  function pintarTubos() {
    for (const t of grupoMov.children) {
      if (!t.name.startsWith('tubo:')) continue;
      const lig = t.name.slice(5), el = E.elegida === lig, resaltado = el && !E.aislada && !E.natural;
      t.visible = E.aislada ? E.aislada === lig : !E.ocultas.includes(lig);
      // Con el ligamento con su forma (LIG_MALLA), el tubo solo mide y se toca: no se pinta, y la forma lleva su color.
      const forma = grupoMov.getObjectByName('forma:' + lig);
      t.material.visible = !forma;
      for (const x of forma ? [t, forma] : [t]) {
        x.material.color.set(resaltado ? COLOR_ELEGIDA : t.userData.color);
        x.material.emissive.set(resaltado ? COLOR_ELEGIDA : 0x000000); x.material.emissiveIntensity = resaltado ? 0.35 : 0;
      }
      if (forma) forma.visible = t.visible;
    }
  }
  const tubosIds = () => new Set(MOV ? ligamentosMov().map(([lig]) => lig) : []);
  // El estado de un ligamento en este momento (chips de la leyenda y su ficha).
  const estadoLig = lig => roto(lig) ? 'Roto' : secundaria(lig) ? 'Freno secundario' : resaltados().includes(lig) ? 'Se estira' : esTest() ? (MOV.mov.carga.includes(lig) ? 'Lo pone a prueba' : 'No lo carga') : (ESCALA_ALARGAMIENTO.find(k => (MOV.alargamiento || {})[lig] <= k.hasta)?.texto || '');
  const resaltados = () => esTest() && !MOV.oculto ? (MOV.mov.resaltar || []) : [];
  const colorChip = lig => resaltados().includes(lig) ? '#' + new THREE.Color(roto(lig) ? COLOR_ROTO : COLOR_CARGA).getHexString() : '#' + new THREE.Color(grupoMov.getObjectByName('tubo:' + lig)?.userData.color ?? COLOR_SIN_CARGA).getHexString();
  // En un test, primero lo que carga (en magenta): es lo que importa y no debe quedar fuera de la fila.
  const chipsHTML = () => [...resaltados().map(id => [id]), ...ligamentosMov()].sort(([a], [b]) => esTest() ? MOV.mov.carga.includes(b) - MOV.mov.carga.includes(a) : 0).map(([lig]) => { const pz = pieza(M, lig); return `<button class="v3-chip" data-v3-pieza="${lig}" aria-pressed="${E.elegida === lig}"><i data-chip-color="${lig}" style="background:${colorChip(lig)}"></i><b>${esc(pz?.corto || nombreMov(lig))}</b><span data-chip-txt="${lig}">${esc(estadoLig(lig))}</span></button>`; }).join('');
  // Tras los ligamentos con curva, los demás tejidos que se ven, en su color y sin estado: se mueven con la
  // piel, pero ninguna fuente leída mide cuánto se estiran, así que no llevan escala (usuario, 2026-11-29:
  // la leyenda solo enseñaba ligamentos con otras estructuras a la vista).
  const NOMBRE_TIPO = { piel: 'Piel', hueso: 'Hueso', ligamento: 'Otros ligamentos', menisco: 'Menisco', capsula: 'Cápsula', sinovial: 'Sinovial', grasa: 'Grasa', bursa: 'Bursa', fascia: 'Fascia', musculo: 'Músculo', tendon: 'Tendón', nervio: 'Nervio', arteria: 'Arteria', vena: 'Vena' };
  // El hueso que se arrastra en el movimiento (el hombro, kinatomia paso 3: el húmero)
  const huesoArrastre = m => ({ rotula: 'la rótula', humero: 'el húmero' })[m.mueve[0]] || 'la tibia';
  const tiposVisibles = () => {
    const conTubo = new Set([...ligamentosMov().map(([l]) => l), ...resaltados()]), t = new Set();
    for (const p of M.piezas) { const m = mallas[p.id]; if (m?.visible && !m.userData.fondo && !conTubo.has(p.id)) t.add(p.tipo); }
    return Object.keys(NOMBRE_TIPO).filter(k => t.has(k));
  };
  const tiposHTML = () => { const t = tiposVisibles(); return t.length ? `<span class="v3-chip-sep">Sin tensión medida:</span>${t.map(k => `<span class="v3-chip v3-chip-tipo"><i style="background:#${new THREE.Color(COLOR[k]).getHexString()}"></i><b>${esc(NOMBRE_TIPO[k])}</b></span>`).join('')}` : ''; };
  function actualizarChips() {
    for (const el of raiz.querySelectorAll('[data-chip-color]')) el.style.background = colorChip(el.dataset.chipColor);
    for (const el of raiz.querySelectorAll('[data-chip-txt]')) el.textContent = estadoLig(el.dataset.chipTxt);
    const est = raiz.querySelector('#v3EstadoLig'); if (est && E.elegida) est.textContent = (est.dataset.prefijo ?? '· ') + estadoLig(E.elegida);
  }
  async function entrarMovimiento(i = 0, { soloEsqueleto = false } = {}) {
    if (!INSERCIONES && !M.inserciones) INSERCIONES = {};   // el hombro (kinatomia, paso 3): sin ligamentos con inserciones todavía
    if (!INSERCIONES) {
      INSERCIONES = await fetch(ruta(M.inserciones)).then(r => { if (!r.ok) throw new Error('inserciones ' + r.status); return r.json(); });
    }
    if (VISTA) salirVista();
    if (LUGAR) quitarLugares();
    const mov = movimientos[i];
    // El movimiento respeta lo que se estaba viendo: capas, tejidos, ocultas y pieza aislada (usuario,
    // 2026-12-04; antes entraba siempre con solo huesos y ligamentos). Solo ¿Qué test es? entra con el esqueleto,
    // y eso vuelve al salir.
    if (!MOV && soloEsqueleto) {
      ANTES = { capa: E.capa, soloCapa: E.soloCapa, sistemas: new Set(E.sistemas), elegida: E.elegida, aislada: E.aislada, natural: E.natural };
      Object.assign(E, { capa: ENTRADA, soloCapa: false, sistemas: new Set(['hueso', 'piel']), aislada: null, natural: false });
      if (E.elegida && !esHueso(pieza(M, E.elegida))) E.elegida = null;
    }
    MOV = { i, mov, angulo: mov.referencia, leyenda: MOV ? MOV.leyenda : false, lesion: false };   // leyenda plegada al entrar (usuario, 2026-12-04)
    if (mov.hombro && M.formas) cargarFormasHombro();   // no se espera: llegan y se ponen
    pielAuto = false; pielTocada = false;
    posarMovimiento(); enfocar(new THREE.Vector3(...(mov.hombro ? puntos.centro_cabeza_humeral : ejeDesdePuntos(puntos, baseDe(mov).eje).pivote))); pintar();
  }
  function salirMovimiento() {
    if (!MOV) return;
    if (!ANTES && !MOV.oculto) ULTIMO_MOV = { i: MOV.i, angulo: MOV.angulo, lesion: MOV.lesion };
    if (menu === 'movimiento') cerrarMenu();
    MOV = null; fichaMas = false; vaciar(grupoMov); PLIEGUE.uPliegueActivo.value = 0; ponerFormasHombro(null); ponerFormas(0); amoldarMeniscos();
    for (const b of Object.values(ESQ)) { b.matrix.copy(b.userData.reposo); b.matrix.decompose(b.position, b.quaternion, b.scale); b.matrixAutoUpdate = true; }
    gltf.scene.updateMatrixWorld(true);
    for (const m of conPiel) { m.boundingSphere = null; m.boundingBox = null; }
    if (ANTES) { Object.assign(E, ANTES); ANTES = null; if (E.elegida && !pieza(M, E.elegida)) E.elegida = null; }
    pintar();
  }
  // El botón Movimiento de la barra: un toque entra (en el último movimiento y valor de esta visita), otro sale.
  function alternarMovimiento() {
    if (MOV) { cerrarMenu(); return salirMovimiento(); }
    if (menu) cerrarMenu();
    const u = ULTIMO_MOV && movimientos[ULTIMO_MOV.i] ? ULTIMO_MOV : null;
    return entrarMovimiento(u ? u.i : 0).then(() => {
      if (u && MOV) { if (u.lesion) ponerLesion(true, { valor: u.angulo }); else ponerValor(u.angulo); }
      raiz.querySelector('#v3MovRango')?.focus({ preventScroll: true });
    }).catch(err => { MOV = null; pintarPie(); console.warn('movimiento', err); });
  }
  const nombreLig = id => pieza(M, id)?.nombre || id;
  // En un test que resalta una pieza con tendón parcial, el nombre dice que es solo el tendón.
  const NOMBRE_TENDON = { popliteo: 'Tendón del poplíteo (proximal)' };
  const nombreMov = id => (esTest() && NOMBRE_TENDON[id] && mallas[id]?.material.userData.tendon) ? NOMBRE_TENDON[id] : nombreLig(id);
  const notaTendonHTML = m => [...(m.resaltar || []), ...(m.lesion ? piezasLesion(m.lesion) : [])].some(id => NOMBRE_TENDON[id] && mallas[id]?.material.userData.tendon)
    ? '<p class="v3-pop-nota v3-tendon-nota">Del poplíteo se marca solo su tendón proximal, del cóndilo femoral lateral a la interlínea; el vientre muscular queda en su color. El límite entre tendón y músculo es esquemático, sin fuente.</p>' : '';
  // Lo explicativo del menú Movimiento va plegado (usuario, 2026-12-05: en el móvil obligaba a desplazar); el menú
  // se repinta con cada grado, así que se recuerda si estaba abierto.
  let masMovAbierto = false;
  raiz.addEventListener('toggle', e => { if (e.target.matches?.('[data-v3-mas]')) masMovAbierto = e.target.open; }, true);
  menuHTML.movimiento = () => {
    if (!MOV) return '<p class="v3-pop-tit">Movimiento</p><p class="v3-pop-nota">Cargando…</p>';
    const m = MOV.mov, e = MOV.alargamiento || {};
    const chip = c => `<i style="background:#${new THREE.Color(c).getHexString()}"></i>`;
    const escala = esTest()
      ? `${lesionActiva() ? `<span class="v3-mov-ley">${chip(COLOR_ROTO)}Roto (discontinuo): ${esc(piezasLesion(m.lesion).map(nombreMov).join(', '))}</span>` : ''}${m.carga.filter(l => !roto(l)).length ? `<span class="v3-mov-ley">${chip(COLOR_CARGA)}Carga: ${esc(m.carga.filter(l => !roto(l)).map(nombreLig).join(', '))}</span>` : ''}${(m.secundaria?.piezas || []).length && !MOV.oculto ? `<span class="v3-mov-ley">${chip(COLOR_SECUNDARIA)}Freno secundario: ${esc(m.secundaria.piezas.map(nombreLig).join(', '))}</span>` : ''}${(m.resaltar || []).filter(l => !roto(l)).length ? `<span class="v3-mov-ley">${chip(COLOR_CARGA)}Se estira: ${esc(m.resaltar.filter(l => !roto(l)).map(nombreMov).join(', '))}</span>` : ''}${m.freno ? `<span class="v3-mov-ley">Freno: ${esc(m.freno)}</span>` : ''}<span class="v3-mov-ley">${chip(COLOR_SIN_CARGA)}${m.carga.length ? 'Los demás' : 'Ligamentos (no los carga)'}</span>`
      : ESCALA_ALARGAMIENTO.map(x => `<span class="v3-mov-ley">${chip(x.color)}${esc(x.texto)}</span>`).join('');
    const notas = esTest() ? '' : Object.entries(conCurva(m) || {}).filter(([, c]) => c.nota).map(([lig, c]) => `<p class="v3-pop-nota"><b>${esc(nombreLig(lig))}:</b> ${esc(c.nota)}</p>`).join('');
    // Se abre desde el nombre del panel (usuario, 2026-12-07): primero la lista agrupada (su primer grupo,
    // «Movimiento», hace de título) y, plegada al final, la explicación con la escala, cada ligamento y las fuentes.
    return `${movimientos.length > 1 ? '' : '<p class="v3-pop-tit">Movimiento</p>'}
      ${movimientos.length > 1 ? `<div class="v3-mov-lista">${gruposMovimientos(movimientos).map(g => `<p class="v3-mov-grupo">${esc(g.titulo)}</p>${g.items.map(({ m: x, i: k }) => `<button class="v3-op" data-v3-mov="${k}" aria-pressed="${k === MOV.i}">${ICONO.marca}<span>${esc(x.nombre)}</span></button>`).join('')}`).join('')}</div>` : ''}
      <details class="v3-mov-mas" data-v3-mas${masMovAbierto ? ' open' : ''}><summary>Leyenda, cómo está hecho y fuentes</summary>
      <p class="v3-mov-etq">${esc(m.nombre)} · <b>${Math.round(MOV.angulo * 10) / 10}${unidad()}</b></p>
      ${esTest()
        ? `<p class="v3-pop-nota">Con la rodilla a ${m.base.angulo}°. Esquema: en magenta, la estructura que el test pone a prueba; la flecha, hacia dónde va la mano que mueve ${m.mueve.includes('rotula') ? 'la rótula' : 'la pierna'}.</p>${lesionPopHTML(m)}`
        : !conCurva(m) ? '<p class="v3-pop-nota">Los ligamentos van sin color: este movimiento no lleva cifras de cuánto se alargan.</p>'
        : `<p class="v3-pop-nota">Esquema: el color de cada ligamento dice cuánto se alarga respecto a ${m.referencia}°, según la fuente (no es fuerza ni carga).</p>`}
      ${esTest() || conCurva(m) ? `<div class="v3-mov-escala">${escala}</div>` : ''}
      ${m.limite ? `<p class="v3-pop-nota"><b>Límite del modelo:</b> ${esc(m.limite.texto)}</p>` : ''}
      ${esTest() && !MOV.oculto ? notaTendonHTML(m) : ''}
      ${esTest() ? ((m.marcas || []).length ? `<ul class="v3-mov-marcas">${m.marcas.map(x => `<li><b>${m.tipo === 'rotacion' ? `${String(Math.abs(x.valor)).replace('.', ',')}° ${x.valor > 0 ? 'ext.' : 'int.'}` : `${String(x.valor).replace('.', ',')}${unidad()}`}</b> ${esc(x.texto)}</li>`).join('')}</ul>` : '') : `<ul class="v3-mov-ligs" id="v3MovLigs">${ligamentosMovHTML(e)}</ul>`}
      ${m.nota ? `<p class="v3-pop-nota">${esc(m.nota)}</p>` : ''}
      <p class="v3-pop-nota">Los demás tejidos se mueven con piel virtual: cada parte reparte su movimiento entre los huesos que tiene cerca. Es un esquema, no su recorrido real. Capas y Tejidos los añaden; tocar un ligamento lo elige.</p>
      ${notas}
      ${ocultos(m).length ? `<p class="v3-pop-nota">${esc(baseDe(m).notaOcultar || m.notaOcultar || 'No se dibuja: ' + ocultos(m).map(nombreLig).join(', '))}</p>` : ''}
      <p class="v3-pop-nota">Arrastra ${huesoArrastre(m)} con el dedo para moverl${m.mueve[0] === 'humero' ? 'o' : 'a'}, o usa la barra de abajo; arrastrar lo demás gira la vista.</p>
      <p class="v3-pop-nota">Fuente: ${esc(m.fuenteTexto || m.fuente)}</p></details>
      <button class="v3-op v3-op-todos" data-v3="salir-movimiento"><span>Salir del movimiento</span></button>`;
  };
  // La lesión en la leyenda: qué se ve roto y de dónde sale la cifra a la que llega el deslizador (o por qué no hay).
  const lesionPopHTML = m => !m.lesion || MOV.oculto ? '' : lesionActiva()
    ? `<p class="v3-pop-nota v3-lesion-nota"><b>${esc(m.lesion.corto)}</b> (esquema): ${piezasLesion(m.lesion).length > 1 ? 'lo roto va' : 'va'} discontinuo, en gris oscuro, sin geometría nueva. ${m.lesion.texto ? `El deslizador llega a ${esc(m.lesion.texto)}.` : esc(m.lesion.sinCifra)}</p>`
    : `<p class="v3-pop-nota">«${esc(m.lesion.corto)}», junto al deslizador, enseña la rodilla con esa lesión${m.lesion.texto ? ' y la lleva a su cifra con fuente' : ''}.</p>`;
  const ligamentosMovHTML = e => ligamentosMov().map(([lig]) => { const x = ESCALA_ALARGAMIENTO.find(k => e[lig] <= k.hasta); return `<li><i style="background:#${new THREE.Color(x.color).getHexString()}"></i><span>${esc(nombreLig(lig))}</span><small>${esc(x.texto)}</small></li>`; }).join('');
  // El deslizador va abajo, dentro del visor (pintarPie0), para mover sin tapar el modelo; Leyenda abre el
  // menú con la escala, cada ligamento y la fuente. Moverlo no repinta el pie (se perdería el arrastre).
  raiz.addEventListener('input', e => {
    if (e.target.id !== 'v3MovRango' || !MOV) return;
    ponerValor(+e.target.value);
  });
  // El valor del movimiento, desde el deslizador o arrastrando el hueso que se mueve.
  function ponerValor(v) {
    if (animTest) { cancelAnimationFrame(animTest); animTest = 0; }   // tocarlo a mano para la animación de «Ver en 3D»
    MOV.angulo = v; posarMovimiento();
    raiz.querySelector('#v3MovGrados').textContent = textoValor();
    const suj = raiz.querySelector('#v3MovSujetos'); if (suj) suj.textContent = textoSujetos();
    const rango = raiz.querySelector('#v3MovRango');
    if (rango) { if (+rango.value !== v) rango.value = v; rango.setAttribute('aria-valuetext', textoValor(true)); }
    if (menu === 'movimiento') pintarMenu();
    actualizarChips();
    const bm = raiz.querySelector('[data-v3-insignia="movimiento"]'); if (bm) bm.textContent = insignia();
    render();
  }
  // «Rodilla sana / <ligamento> roto» (Patología en 3D, niveles 1 y 2): con la lesión, el ligamento se pinta roto y,
  // si hay cifra leída, el deslizador acaba en ella y se pone ahí; de vuelta a sana, el valor se queda donde estaba.
  function ponerLesion(v, { valor } = {}) {
    if (!MOV || !MOV.mov.lesion) return;
    MOV.lesion = !!v;
    const [lo, hi] = rangoMov();
    const x = valor ?? (MOV.lesion ? valorInicialLesion(MOV.mov) : MOV.angulo);
    MOV.angulo = Math.max(lo, Math.min(hi, x));
    posarMovimiento(); pintar(); render();
  }
  // «Estructuras»: buscador y lista por sistemas. Se pinta una vez al abrirlo y luego solo la lista,
  // para no perder lo que se está escribiendo. Elegir una cierra el menú (se ve la pieza y su ficha).
  // «Relacionado»: lo que el contenido de la región dice de la pieza elegida; sigue a la selección y se
  // cierra si no queda ninguna (pintar → pintarMenu).
  // Los menús que no salen de un botón de la barra («Relacionado», «N ocultas ▾») llevan su propio ✕: en el panel
  // lateral no queda «fuera» donde tocar para cerrarlos (usuario, 2026-12-05).
  const cabPop = titulo => `<div class="v3-pop-cab"><p class="v3-pop-tit">${titulo}</p><button class="v3-pop-x" data-v3="cerrar-menu" aria-label="Cerrar" title="Cerrar (Esc)">${ICONO.cerrar}</button></div>`;
  let indiceAct = null;
  menuHTML.indice = () => {
    const pz = E.elegida && pieza(M, E.elegida);
    indiceAct = pz && indice ? indice(pz.id) : null;
    return `${cabPop(`Relacionado · ${esc(pz ? pz.nombre : '')}`)}${indiceAct?.n ? indiceAct.html : '<p class="v3-pop-nota">Nada del árbol, los tests ni el cribado de la región nombra esta estructura.</p>'}`;
  };
  // «N ocultas ▾»: las piezas ocultas a mano, la última primero, cada una con su ojo para volver a mostrarla
  // (usuario, 2026-12-04). Tocar el nombre la muestra y la elige; se cierra al quedar ninguna.
  menuHTML.ocultas = () => `${cabPop(`Ocultas (${E.ocultas.length})`)}${[...E.ocultas].reverse().map(id => {
    const pz = pieza(M, id); if (!pz) return '';
    return `<div class="v3-fila-c v3-fila-oculta"><button class="v3-fila" data-v3-pieza="${id}">${esc(pz.nombre)}</button><button class="v3-ojo" data-v3-mostrar="${id}" aria-pressed="false" aria-label="Mostrar ${esc(pz.nombre)}" title="Mostrar">${ICONO.ojoNo}</button></div>`;
  }).join('')}
    <button class="v3-op v3-op-todos" data-v3="mostrar-ocultas"><span>Mostrar todas</span></button>`;
  menuHTML.lista = () => `<p class="v3-pop-tit" id="v3ListaTit" data-v3-lista-tit></p>
    <input type="search" class="v3-buscar" id="v3Buscar" data-v3-buscar placeholder="Buscar estructura" aria-label="Buscar estructura" autocomplete="off">
    <div id="v3Lista" data-v3-lista></div>`;
  const pintarMenu = () => {
    if (!menu) return;
    if (menu === 'indice' && !E.elegida) return cerrarMenu();
    if (menu === 'ocultas' && (!E.ocultas.length || E.aislada)) return cerrarMenu();
    if (menu === 'lista' && ancho) return cerrarMenu();
    if (menu === 'lista' && pop.querySelector('#v3Lista')) return pintarLista();
    pop.innerHTML = menuHTML[menu]();
    if (menu === 'lista') pintarLista();
  };
  // Con el panel, Estructuras no es un menú: «abrirlo» lleva al buscador del panel.
  const buscarPanel = () => raiz.querySelector('#v3PanelCuerpo [data-v3-buscar]');
  // Abrir y cerrar con una animación corta que sale del propio botón (decisión del usuario, 2026-11);
  // sin ella si el sistema pide menos movimiento. Al cerrar, el menú ya no cuenta (menu = null) y no
  // recibe toques mientras se desvanece.
  const sinMovimiento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  let saliendo = null;
  const ocultarPop = () => { clearTimeout(saliendo); saliendo = null; pop.classList.remove('v3-pop-sale'); pop.hidden = true; pop.innerHTML = ''; };
  function abrirMenu(k) {
    if (k === 'lista' && ancho) { if (menu) cerrarMenu(); return buscarPanel()?.focus({ preventScroll: true }); }
    if (menu === k) return cerrarMenu();
    // La lista de movimientos sale del nombre del panel del movimiento (usuario, 2026-12-07): sin movimiento no hay menú.
    if (k === 'movimiento' && !MOV) return;
    if (saliendo) ocultarPop();
    menu = k; pop.hidden = false; pop.dataset.menu = k; pintarMenu(); pintarPie();
    const enBarra = raiz.querySelector(`.v3-herr [data-v3-menu="${k}"]`), bt = enBarra || raiz.querySelector(`[data-v3-menu="${k}"]`);
    // Desde la barra, el menú sale del botón; desde el selector del movimiento (abajo, o en el panel), de él.
    const enY = (b, pr) => Math.round(Math.max(0, Math.min(b.top + b.height / 2 - pr.top, pr.height)));
    if (bt) { const b = bt.getBoundingClientRect(), pr = pop.getBoundingClientRect(); pop.style.transformOrigin = ancho ? `${Math.round(b.left + b.width / 2 - pr.left)}px top` : enBarra ? `right ${enY(b, pr)}px` : `${Math.round(Math.max(0, b.left + b.width / 2 - pr.left))}px ${enY(b, pr)}px`; }
    pop.style.animation = 'none'; void pop.offsetWidth; pop.style.animation = '';
    raiz.querySelectorAll('[data-v3-menu]').forEach(b => b.setAttribute('aria-expanded', String(b.dataset.v3Menu === k)));
    // El buscador no se enfoca solo en pantalla táctil: abriría el teclado tapando el modelo.
    (k === 'lista' && !tactil ? pop.querySelector('#v3Buscar') : pop.querySelector('button:not([disabled])'))?.focus({ preventScroll: true });
  }
  function cerrarMenu({ foco = false } = {}) {
    if (!menu) return;
    const btn = raiz.querySelector(`[data-v3-menu="${menu}"]`);
    menu = null; arrastre = null; indiceAct = null;
    if (sinMovimiento()) ocultarPop();
    else { pop.classList.add('v3-pop-sale'); saliendo = setTimeout(ocultarPop, 130); }
    raiz.querySelectorAll('[data-v3-menu]').forEach(b => b.setAttribute('aria-expanded', 'false'));
    pintarPie();
    if (foco) btn?.focus({ preventScroll: true });
  }
  // Un toque sobre el modelo con un menú abierto solo cierra el menú: no elige ni suelta nada.
  let toqueCierra = false;
  const fuera = e => {
    // Un botón que abre menús (la barra o «Leyenda» del pie) lo trata su clic: abre, cambia o cierra.
    if (!menu || pop.contains(e.target) || e.target.closest?.('.v3-herr, [data-v3-menu]')) return;
    cerrarMenu(); toqueCierra = e.target === canvas;
  };
  const tecla = e => {
    if (e.key !== 'Escape') return;
    if (menu) { e.stopPropagation(); cerrarMenu({ foco: true }); }
    else if (VISTA) { e.stopPropagation(); volverIndice(); }
  };
  document.addEventListener('pointerdown', fuera, true);
  document.addEventListener('keydown', tecla, true);
  // Teclas para mover la cámara (usuario, 2026-12-04): solo con el visor en pantalla, sin menú abierto, y nunca
  // mientras se escribe (búsqueda de Estructuras) ni con el foco en un deslizador o un botón de opciones, donde
  // las flechas ya hacen otra cosa (el ángulo del movimiento, el carril de capas). Sin Ctrl, Cmd ni Alt, para no
  // tapar los atajos del navegador.
  const teclaCamara = e => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || menu || !raiz.isConnected || !caja.offsetParent) return;
    const t = e.target, tag = t?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t?.isContentEditable || t?.closest?.('[role="slider"], [role="menu"], dialog[open]')) return;
    if (document.querySelector('dialog[open], [aria-modal="true"]:not([hidden])') && !raiz.contains(document.activeElement)) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    // H oculta la pieza elegida y Mayús + H muestra la última oculta (usuario, 2026-12-04), como «Ocultar» y
    // «Mostrar última»; no en los juegos ni con una pieza aislada, donde esos botones tampoco están. «Mostrar
    // todas» va en el menú de ocultas: Alt + H abre el menú Ayuda del navegador en Windows y Linux.
    if (k === 'h') {
      if (juego || E.aislada || VISTA) return;
      if (e.shiftKey ? !E.ocultas.length : !E.elegida) return;
      e.preventDefault();
      if (e.shiftKey) mostrarUltima(E); else { ocultarPieza(E, E.elegida); E.elegida = null; E.natural = false; }
      return pintar();
    }
    // R abre el «Relacionado» de la pieza elegida, como su enlace en la ficha (usuario, 2026-12-05).
    if (k === 'r' && !e.shiftKey) {
      if (juego || VISTA) return;
      if (MOV && !ancho && E.elegida && !fichaMas) { fichaMas = true; pintar(); }
      const b = raiz.querySelector('[data-v3-menu="indice"]'); if (!b) return;
      e.preventDefault(); b.click(); return;
    }
    // I hace lo que el botón «Aislar» de la ficha y, con una pieza ya aislada, «Mostrar todo» (usuario, 2026-12-05).
    if (k === 'i' && !e.shiftKey) {
      if (juego || VISTA) return;
      const b = raiz.querySelector('[data-v3="aislar"]') || (E.aislada && raiz.querySelector('[data-v3="todo"]'));
      if (!b) return;
      e.preventDefault(); b.click(); return;
    }
    const acciones = {
      ArrowLeft: () => controles.rotateLeft(TECLA_GIRO), ArrowRight: () => controles.rotateLeft(-TECLA_GIRO),
      ArrowUp: () => controles.rotateUp(TECLA_GIRO), ArrowDown: () => controles.rotateUp(-TECLA_GIRO),
      a: () => controles.pan(TECLA_PAN, 0), d: () => controles.pan(-TECLA_PAN, 0),
      w: () => controles.pan(0, TECLA_PAN), s: () => controles.pan(0, -TECLA_PAN),
      // En OrbitControls, «dollyOut» acerca la cámara (reduce la distancia) y «dollyIn» la aleja.
      '+': () => controles.dollyOut(TECLA_ZOOM), '=': () => controles.dollyOut(TECLA_ZOOM),
      '-': () => controles.dollyIn(TECLA_ZOOM), '_': () => controles.dollyIn(TECLA_ZOOM),
      '0': () => ponerVista('anterior'),
    };
    const f = acciones[k]; if (!f) return;
    e.preventDefault(); f();
    if (k !== '0') { controles.update(); render(); }
  };
  if (!tactil) document.addEventListener('keydown', teclaCamara);

  // Visibilidad, resaltado y paneles: todo sale de E.
  // Lugar resaltado (modos con puntos): sus piezas se ven siempre, en su color, y lo demás queda
  // en transparente (los huesos algo más, para no perder la orientación); sus zonas, esferas del
  // radio que se acepta. Mientras se ve, Capas y Tejidos no aplican.
  let LUGAR = null;
  const grupoLugar = new THREE.Group(); grupoLugar.renderOrder = 10; escena.add(grupoLugar);
  const esfera = (r, color, opacidad) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: opacidad, depthTest: false, depthWrite: false }));
    m.renderOrder = 10; m.raycast = () => {}; return m;
  };
  const vaciar = g => { while (g.children.length) { const c = g.children.pop(); c.traverse(x => { if (!x.userData.geoGuardada) x.geometry?.dispose(); x.material?.dispose(); }); } };
  // three.js compila cada material como opaco o transparente: al cambiar de uno a otro hay que
  // recompilarlo (needsUpdate), o la opacidad se ignora y la pieza se sigue viendo entera.
  const opacidad = (m, op) => {
    const t = op < 1; m.material.opacity = op; m.material.depthWrite = !t;
    if (m.material.transparent !== t) { m.material.transparent = t; m.material.needsUpdate = true; }
  };
  function pintar() {
    if (MOV) { ajustarPiel(); ponerFormas(); }
    const tubos = tubosIds();
    if (MOV) pintarTubos();
    for (const p of M.piezas) {
      // El cartílago articular (`de`: su hueso) se pinta con él: en su lugar, translúcido en el movimiento, de fondo.
      const m = mallas[p.id], b = m.userData.base, idLugar = LUGAR && (LUGAR.color.has(p.id) ? p.id : p.de && LUGAR.color.has(p.de) ? p.de : null), enLugar = !!idLugar;
      // Fuera del movimiento no hay nada roto: la pieza vuelve a estar entera.
      if (!MOV && m.material.userData.disc?.uDisc.value) { discontinuo(m.material, false); if (m.userData.dentro) discontinuo(m.userData.dentro.material, false); }
      if (!MOV && m.material.userData.tendon) ponerTendon(m, false);
      // Movimiento: solo los huesos (menos los que el movimiento oculta) y los ligamentos como tubos.
      if (MOV) {
        // Los ligamentos con tubo no se ven como malla; los huesos, translúcidos (los cruzados van por la
        // escotadura) o de fondo si hay otra cosa aislada; lo demás, según Capas y Tejidos.
        const hueso = esHueso(p), tubo = tubos.has(p.id);
        const fondo = hueso && ((!!E.aislada && E.aislada !== p.id) || piezaFondo(p, E));
        // Lo que un test resalta sin ser un tubo (`resaltar`: el retináculo medial en el deslizamiento de la
        // rótula) se ve siempre en magenta, salvo con otra pieza aislada o con los colores reales.
        const resalte = resaltados().includes(p.id) && (!E.aislada || E.aislada === p.id);
        // Con «Hueso» pulsado, los huesos de fondo también opacos y se pueden tocar (usuario, 2026-12-04).
        const fondoOpaco = fondo && huesoFondoOpaco();
        m.visible = !tubo && !ocultos(MOV.mov).includes(p.id) && (fondo || resalte || piezaVisible(p, E)); m.userData.fondo = fondo && !fondoOpaco;
        const el = E.elegida === p.id, resaltada = (el && (!E.aislada || E.aislada !== p.id) || resalte) && !E.natural, apagada = E.elegida && !el && !E.aislada && !hueso && !resalte;
        // Una pieza resaltada que la lesión rompe (la esquina posterolateral): discontinua y en el gris de lo roto.
        const rotaP = resalte && roto(p.id) && !E.natural, colorP = rotaP ? COLOR_ROTO : resaltada ? COLOR_ELEGIDA : b.color;
        m.material.color.set(colorP); m.material.emissive.set(resaltada && !rotaP ? COLOR_ELEGIDA : 0x000000); m.material.emissiveIntensity = resaltada && !rotaP ? 0.35 : 0;
        if (rotaP || m.material.userData.disc) { const [ea, eb] = rotaP ? ejePieza(m) : []; discontinuo(m.material, rotaP, ea, eb); if (m.userData.dentro) discontinuo(m.userData.dentro.material, rotaP, ea, eb); }
        // Tocar fuera con un hueso (o su cartílago) elegido lo enseña opaco y en su color, como fuera del movimiento
        // (usuario, 2026-12-07: translúcido, la pista «en su color» engañaba); los demás huesos siguen como estaban.
        const op = fondo ? (fondoOpaco ? 1 : OPACIDAD_FONDO) : hueso ? (el && (E.aislada || E.natural) ? 1 : huesoOpaco() ? 1 : OPACIDAD_HUESO_MOV) : apagada ? Math.min(b.opacidad, 0.18) : resalte ? Math.max(b.opacidad, 0.85) : b.opacidad;
        opacidad(m, op);
        if (m.userData.dentro) { m.userData.dentro.visible = op >= 1; m.userData.dentro.material.color.set(colorDentro(p.tipo, resaltada ? COLOR_ELEGIDA : b.color)); }
        // Sin pieza de tendón propia (el poplíteo): lo resaltado o roto es solo su tendón proximal, salvo si se eligió.
        if (m.material.userData.tendon) ponerTendon(m, resalte && !E.natural && !el, b.color, colorDentro(p.tipo, b.color));
        continue;
      }
      const fondo = !LUGAR && piezaFondo(p, E), colorLugar = enLugar ? LUGAR.color.get(idLugar) : null;
      m.visible = enLugar || piezaVisible(p, E) || fondo; m.userData.fondo = fondo || (!!LUGAR && !enLugar);
      if (LUGAR) {
        const c = enLugar && !E.natural ? colorLugar : b.color, op = enLugar ? 1 : esHueso(p) ? 0.3 : Math.min(b.opacidad, 0.07);
        const brilla = enLugar && !E.natural;
        m.material.color.set(c); m.material.emissive.set(brilla ? c : 0x000000); m.material.emissiveIntensity = brilla ? 0.35 : 0;
        opacidad(m, op);
        if (m.userData.dentro) { m.userData.dentro.visible = op >= 1; m.userData.dentro.material.color.set(colorDentro(p.tipo, c)); }
        continue;
      }
      // Aislada, la pieza ya es la única a la vista: se ve con el color de su tejido, sin el magenta de la
      // selección (decisión del usuario, 2026-11); la ficha sigue abajo.
      const elegida = E.elegida === p.id, resaltada = elegida && !E.aislada && !E.natural, apagada = E.elegida && !elegida && !E.aislada;
      m.material.color.set(resaltada ? COLOR_ELEGIDA : b.color);
      m.material.emissive.set(resaltada ? COLOR_ELEGIDA : 0x000000); m.material.emissiveIntensity = resaltada ? 0.35 : 0;
      const op = fondo ? OPACIDAD_FONDO : apagada ? Math.min(b.opacidad, 0.18) : b.opacidad;
      opacidad(m, op);
      // El interior solo con la pieza opaca: translúcida (fondo, apagada) se vería a través de ella.
      if (m.userData.dentro) { m.userData.dentro.visible = op >= 1; m.userData.dentro.material.color.set(colorDentro(p.tipo, resaltada ? COLOR_ELEGIDA : b.color)); }
    }
    // Insignias: la capa desde la que se ve y si hay tejidos ocultos. Con una pieza aislada, capas y
    // tejidos no aplican: sus botones se apagan y su menú se cierra.
    raiz.querySelector('[data-v3-insignia="capas"]').textContent = E.capa !== ENTRADA || E.soloCapa ? E.capa : '';
    const enMenu = SIS_MENU.filter(s => E.sistemas.has(s.id)).length;
    raiz.querySelector('[data-v3-insignia="tejidos"]').textContent = enMenu < SIS_MENU.length ? enMenu : '';
    for (const k of ['capas', 'tejidos']) {
      const b = raiz.querySelector(`[data-v3-menu="${k}"]`);
      b.disabled = !!E.aislada || !!LUGAR; b.title = LUGAR ? 'No se aplica mientras se ve el lugar' : E.aislada ? 'Con una pieza aislada no se aplica: «Mostrar todo» para volver' : (k === 'capas' ? 'Capas' : 'Tejidos');
    }
    const bm = raiz.querySelector('[data-v3-insignia="movimiento"]'); if (bm) { bm.textContent = MOV ? insignia() : ''; bm.parentElement.setAttribute('aria-pressed', String(!!MOV)); bm.parentElement.title = MOV ? 'Salir del movimiento' : 'Movimiento: un toque entra, otro sale'; }
    if (!E.elegida) fichaMas = false;
    if ((E.aislada || LUGAR) && (menu === 'capas' || menu === 'tejidos')) cerrarMenu(); else pintarMenu();
    pintarPie();
    render();
  }
  // Abajo, dentro del visor: la ficha de la pieza elegida o, si no hay ninguna, la línea de gestos.
  // La línea se oculta con su ✕ (Entrena lo recuerda) y deja en su sitio un ⓘ que la vuelve a
  // abrir; no sale mientras hay un menú abierto (lo tapaba); los gestos siguen también al pie del
  // menú Vista (decisiones del usuario, 2026-11).
  // El menú «Relacionado» se abre con la ficha a la vista: acaba encima de ella, sin taparla.
  const medirPie = () => caja.style.setProperty('--v3-pie-alto', (raiz.querySelector('#v3Elegida')?.offsetHeight || 0) + 'px');
  function pintarPie() {
    pintarPie0(); medirPie(); pintarPanel();
    // Con un menú abierto (sin panel), el pie queda atenuado y sin responder: el menú acaba encima de él y un toque
    // fuera lo cierra (usuario, 2026-12-05: Capas y Movimiento seguían por debajo del pie, tapados).
    caja.classList.toggle('v3-con-menu', !!menu && !ancho);
  }
  // El panel: arriba la ficha (o «Viendo»), luego las ocultas y la lista de Estructuras, siempre a la vista. En el
  // movimiento la ficha y las ocultas siguen abajo como hasta ahora (pasan al panel en el punto 3 del plan).
  function pintarPanel() {
    if (!conPanel) return;
    const pn = raiz.querySelector('#v3Panel'); pn.hidden = !ancho;
    if (!ancho) return;
    pn.querySelector('#v3PanelPie').innerHTML = ayudaHTML();
    const pz = E.elegida && pieza(M, E.elegida);
    const ficha = pn.querySelector('#v3PanelFicha'), oc = pn.querySelector('#v3PanelOcultas');
    // En el movimiento, sus controles van primero y la ficha de la pieza es la completa (con el estado del ligamento).
    // No se repinta mientras se arrastra el deslizador: su valor y los chips se actualizan aparte (ponerValor).
    const mov = pn.querySelector('#v3PanelMov');
    mov.innerHTML = MOV ? movHTML() : '';
    ficha.innerHTML = VISTA ? vistaHTML() : pz ? fichaPiezaHTML(pz) : `<p class="v3-panel-vacio">${MOV ? 'Toca un ligamento o una estructura para ver qué es.' : 'Toca una estructura en el modelo o elígela en la lista.'}</p>`;
    oc.innerHTML = E.ocultas.length && !E.aislada ? `<div class="v3-panel-ocultas" role="group" aria-label="Piezas ocultas">${menuHTML.ocultas()}</div>` : '';
    pintarLista();
  }
  // La línea de gestos (o su ⓘ): abajo en el visor o, con el panel, al pie del panel.
  const ayudaHTML = () => conAyuda ? `<p class="v3-ayuda"><span>${tactil ? AYUDA_TACTIL : AYUDA_RATON}</span><button class="v3-ayuda-x" data-v3="ocultar-ayuda" aria-label="Ocultar la ayuda de gestos" title="Ocultar (queda el botón ⓘ)">${ICONO.cerrar}</button></p>`
    : `<button class="v3-info" data-v3="mostrar-ayuda" aria-label="Ver los gestos del visor" title="Ver los gestos">${ICONO.info}</button>`;
  const vistaHTML = () => {
    const o = pieza(M, VISTA.origen), av = VISTA.info.aviso;
    // «‹ <pieza>» arriba a la izquierda, delante de «Viendo»: es volver atrás (no cerrar, que va a la derecha) y así el
    // título usa todo el ancho (usuario, 2026-12-05: con el botón a la derecha, una pregunta larga quedaba en columna).
    return `<div class="v3-ficha v3-viendo"><div class="v3-ficha-txt">
        <div class="v3-viendo-cab"><button class="v3-ficha-btn v3-volver" data-v3="volver-indice" aria-label="Volver a ${esc(o ? o.nombre : '')}" title="Volver a ${esc(o ? o.nombre : '')} (Esc)">‹ ${esc(o ? o.nombre : '')}</button>
        <p class="v3-de">Viendo${av ? ` · <span class="${av === 'Urgencia' ? 'v3-ind-urg' : 'v3-ind-der'}">${esc(av)}</span>` : ''}</p></div>
        <p class="v3-nombre">${esc(VISTA.info.titulo)}</p>
        ${VISTA.info.paso && verEnlace ? '<button class="v3-rel" data-v3="ver-enlace">Abrir en Recorre el árbol →</button>' : ''}</div></div>`;
  };
  // El bloque del movimiento: nombre, la leyenda (un icono; plegable abajo, desplegada en el panel, donde hay sitio)
  // y ✕; debajo «Piel», «Hueso», el deslizador y su valor, de ancho fijo para que no baile (usuario, 2026-12-05: en
  // el móvil el nombre y el valor ocupaban dos líneas). Abajo en el visor o, con el panel, arriba en él.
  // El nombre es el selector de la lista de movimientos («Flexión de rodilla ▾», usuario 2026-12-07). Con la ficha
  // de la pieza desplegada («Más ▾», sin panel) el bloque se encoge a una línea: el deslizador y su valor.
  const rangoHTML = m => `<input type="range" class="v3-mov-rango" id="v3MovRango" min="${rangoMov()[0]}" max="${rangoMov()[1]}" step="${esTest() ? 0.5 : 1}" value="${MOV.angulo}" aria-label="${esc(m.nombre)}" aria-valuetext="${textoValor(true)}"${m.marcas ? ' list="v3MovMarcas"' : ''}><b class="v3-mov-valor" id="v3MovGrados" aria-hidden="true">${textoValor()}</b>`;
  // Dos botones del mismo ancho: «Rodilla sana» y «<ligamento> roto» (solo en los tests con `lesion`, nunca en ¿Qué
  // test es?, donde el test va sin nombre).
  const lesionHTML = m => !m.lesion || MOV.oculto ? '' : `<div class="v3-mov-lesion" role="group" aria-label="Rodilla sana o con lesión">
        <button class="v3-ficha-btn" data-v3="lesion" data-v3-lesion="0" aria-pressed="${!MOV.lesion}">Rodilla sana</button><button class="v3-ficha-btn v3-lesion-btn" data-v3="lesion" data-v3-lesion="1" aria-pressed="${!!MOV.lesion}" title="${esc(`Ver ${m.lesion.corto.toLowerCase()} (${piezasLesion(m.lesion).map(nombreMov).join(', ')})${m.lesion.texto ? ` y llegar a ${m.lesion.texto}` : ' (sin cifra con fuente)'}`)}">${esc(m.lesion.corto)}</button></div>`;
  function movHTML() {
    const m = MOV.mov, leyenda = ancho || MOV.leyenda;
    if (fichaMas && !ancho) return `<div class="v3-ficha v3-mov-pie v3-mov-corto"><div class="v3-mov-fila">${rangoHTML(m)}</div>
        ${m.marcas ? `<datalist id="v3MovMarcas">${m.marcas.map(x => `<option value="${x.valor}"></option>`).join('')}</datalist>` : ''}</div>`;
    const sel = movimientos.length > 1
      ? `<button class="v3-mov-etq v3-mov-sel" data-v3-menu="movimiento" aria-haspopup="true" aria-expanded="${menu === 'movimiento'}" title="Elegir movimiento o test; leyenda y fuentes"><span class="v3-mov-sel-txt">${esc(m.nombre)}</span><span class="v3-mov-sel-ind" aria-hidden="true">▾</span></button>`
      : `<button class="v3-mov-etq v3-mov-sel" data-v3-menu="movimiento" aria-haspopup="true" aria-expanded="${menu === 'movimiento'}" title="Leyenda y fuentes"><span class="v3-mov-sel-txt">${esc(m.nombre)}</span><span class="v3-mov-sel-ind" aria-hidden="true">▾</span></button>`;
    return `<div class="v3-ficha v3-mov-pie${ancho ? ' v3-mov-panel' : ''}"><div class="v3-mov-cab">${sel} <span class="v3-mov-esq">esquema</span> <span class="v3-mov-esq">· arrastra ${huesoArrastre(m)}</span></div>
        ${ancho ? '' : `<button class="v3-ficha-btn v3-ley-btn" data-v3="leyenda" aria-expanded="${MOV.leyenda}" aria-controls="v3MovChips" aria-label="Leyenda" title="${MOV.leyenda ? 'Ocultar la leyenda' : 'Ver la leyenda'}">${ICONO.leyenda}</button>`}
        <button class="v3-ficha-x" data-v3="salir-movimiento" aria-label="Salir del movimiento" title="Salir del movimiento">${ICONO.cerrar}</button>
        ${leyenda ? `<div class="v3-mov-chips" id="v3MovChips" role="group" aria-label="Leyenda">${chipsHTML()}${tiposHTML()}</div>` : ''}
        ${lesionHTML(m)}
        ${m.limite ? `<p class="v3-mov-limite">${esc(m.limite.corto)}</p>` : ''}
        ${m.hombro?.sujetos ? `<p class="v3-mov-limite" id="v3MovSujetos">${esc(textoSujetos())}</p>` : ''}
        <div class="v3-mov-fila"><button class="v3-ficha-btn" data-v3="piel" aria-pressed="${pielVisible()}"${E.aislada ? ' disabled' : ''} title="${E.aislada ? 'Con una pieza aislada no se aplica: «Mostrar todo» para volver' : pielVisible() ? 'Quitar la piel' : 'Ver la piel'}">Piel</button><button class="v3-ficha-btn" data-v3="hueso" aria-pressed="${huesoPulsado()}"${sinHuesos() ? ' disabled' : ''} title="${sinHuesos() ? 'Los huesos están quitados en Tejidos' : huesoPulsado() ? 'Hueso opaco: tócalo para verlo translúcido' : 'Hueso translúcido: tócalo para verlo opaco'}">Hueso</button>
        ${rangoHTML(m)}</div>
        ${m.marcas ? `<datalist id="v3MovMarcas">${m.marcas.map(x => `<option value="${x.valor}"></option>`).join('')}</datalist>` : ''}</div>`;
  }
  function pintarPie0() {
    const el = raiz.querySelector('#v3Elegida'), pz = E.elegida && pieza(M, E.elegida);
    if (juego) { el.innerHTML = ''; return; } // en los modos con puntos, abajo va la pregunta de Entrena
    if (MOV && !ancho) {
      el.classList.remove('v3-pie-info');
      // La pieza elegida (con su estado si es un ligamento con tubo) encima del deslizador; la leyenda, una
      // fila de chips plegable sobre él (un chip por ligamento: color, nombre corto y estado; tocarlo lo elige).
      el.innerHTML = `<div class="v3-mov-col">${ocultasHTML()}${pz ? fichaMovHTML(pz) : ''}${movHTML()}</div>`;
      return;
    }
    // Viendo una tarjeta de «Relacionado»: qué se ve y la vuelta a la pieza de la que se vino.
    if (VISTA && !ancho) {
      el.classList.remove('v3-pie-info');
      el.innerHTML = vistaHTML();
      return;
    }
    // Con el panel, sobre el modelo no queda nada: ficha, ocultas y gestos están en el panel.
    if (ancho) { el.classList.remove('v3-pie-info'); el.innerHTML = ''; return; }
    el.classList.toggle('v3-pie-info', !pz && !conAyuda && !menu);
    const oc = menu && menu !== 'ocultas' ? '' : ocultasHTML();
    if (oc) { el.innerHTML = `<div class="v3-pie-col">${oc}${pz ? fichaPiezaHTML(pz) : ''}</div>`; return; }
    if (!pz) el.innerHTML = menu ? ''
      : conAyuda ? `<p class="v3-ayuda"><span>${tactil ? AYUDA_TACTIL : AYUDA_RATON}</span><button class="v3-ayuda-x" data-v3="ocultar-ayuda" aria-label="Ocultar la ayuda de gestos" title="Ocultar (queda el botón ⓘ)">${ICONO.cerrar}</button></p>`
      : `<button class="v3-info" data-v3="mostrar-ayuda" aria-label="Ver los gestos del visor" title="Ver los gestos">${ICONO.info}</button>`;
    else el.innerHTML = fichaPiezaHTML(pz);
  }
  // En el movimiento, la ficha ocupa una línea (nombre corto y estado ▾, Aislar, Ocultar, ✕) para no tapar el modelo
  // en el móvil. El nombre con su ▾ («Más») la despliega entera (Relacionado, Kenhub, Aislar, Ocultar) y el bloque del movimiento se queda en el
  // deslizador (usuario, 2026-12-07); «Menos ▴», ✕ o tocar fuera la pliegan.
  function fichaMovHTML(pz) {
    const tubo = tubosIds().has(pz.id);
    // Plegada, el nombre es el botón (con su ▾): así Aislar y Ocultar siguen en la misma línea a 320 px.
    if (fichaMas) return `<div class="v3-ficha v3-ficha-mov-mas" id="v3FichaMas">${fichaPiezaHTML(pz, { mas: '<button class="v3-ficha-btn v3-mas-btn" data-v3="ficha-mas" aria-expanded="true" aria-controls="v3FichaMas" title="Plegar la ficha">Menos ▴</button>' })}</div>`;
    return `<div class="v3-ficha v3-ficha-mov"><button class="v3-ficha-linea v3-mas-nombre" data-v3="ficha-mas" aria-expanded="false" aria-controls="v3FichaMas" aria-label="${esc(pz.nombre)}: más${TEXTO_MAS ? ` (${esc(TEXTO_MAS)})` : ''}" title="Más${TEXTO_MAS ? `: ${esc(TEXTO_MAS)}` : ''}"><b>${esc(pz.corto || pz.nombre)}</b>${tubo ? ` <span id="v3EstadoLig">· ${esc(estadoLig(pz.id))}</span>` : ''} <i class="v3-mas-ind" aria-hidden="true">▾</i></button>
      ${botonesFicha(true)}
      <button class="v3-ficha-x" data-v3="soltar" aria-label="Quitar selección" title="Quitar selección">${ICONO.cerrar}</button></div>`;
  }
  // Aislar y Ocultar en una fila bajo el nombre (CSS); aislada, solo «Mostrar todo».
  // En el movimiento, en fila: su ficha es de una línea para no tapar el modelo.
  const botonesFicha = (fila = false) => E.aislada && E.elegida && E.elegida !== E.aislada
    ? '<div class="v3-ficha-acc' + (fila ? ' v3-acc-fila' : '') + '"><button class="v3-ficha-btn" data-v3="aislar" title="Ver solo esta pieza (tecla I)">Aislar</button><button class="v3-ficha-btn" data-v3="todo" title="Volver a ver todo (tecla I)">Mostrar todo</button></div>'
    : E.aislada ? '<button class="v3-ficha-btn" data-v3="todo" title="Volver a ver todo (tecla I)">Mostrar todo</button>'
    : '<div class="v3-ficha-acc' + (fila ? ' v3-acc-fila' : '') + '"><button class="v3-ficha-btn" data-v3="aislar" title="Ver solo esta pieza (tecla I)">Aislar</button><button class="v3-ficha-btn" data-v3="ocultar" title="Quitarla de la vista para ver lo de debajo (tecla H)">Ocultar</button></div>';
  // Las piezas ocultas a mano: cuántas, «Mostrar última» y «Mostrar todas» (también en la lista de Estructuras).
  const ocultasHTML = () => !E.ocultas.length || E.aislada ? '' : `<div class="v3-ocultas" role="group" aria-label="Piezas ocultas">
    <button class="v3-ficha-btn v3-ocultas-n" data-v3-menu="ocultas" aria-haspopup="true" aria-expanded="${menu === 'ocultas'}" title="Elegir cuáles volver a mostrar">${E.ocultas.length === 1 ? '1 oculta' : E.ocultas.length + ' ocultas'} ▾</button>
    <button class="v3-ficha-btn" data-v3="mostrar-ultima" title="Volver a mostrar ${esc(pieza(M, E.ocultas.at(-1))?.nombre || '')} (Mayús + H)">Mostrar última</button>
    ${E.ocultas.length > 1 ? '<button class="v3-ficha-btn" data-v3="mostrar-ocultas">Todas</button>' : ''}</div>`;
  // Qué hace tocar fuera, dicho como es (usuario, 2026-12-07). En el movimiento, un ligamento con tubo no tiene «su
  // color»: lleva el de la escala de alargamiento (o el del test), y eso es lo que se ve al soltar el magenta.
  function pistaFicha(pz) {
    const tubo = MOV && tubosIds().has(pz.id);
    if (E.natural) return tubo ? 'Toca fuera otra vez para soltarlo' : 'Toca fuera otra vez para soltarla';
    if (tubo) return esTest() ? 'Toca fuera para ver cómo lo pinta el test' : 'Toca fuera para ver su color en la escala';
    if (MOV && esHueso(pz) && !huesoOpaco()) return 'Toca fuera para verla opaca y en su color';
    return 'Toca fuera para verla en su color';
  }
  function fichaPiezaHTML(pz, { mas = '' } = {}) {
      const an = enlacesPieza ? enlacesPieza(pz.id) || [] : [];
      const rel = indice ? indice(pz.id).n : 0;
      const tubo = MOV && tubosIds().has(pz.id);
      return `${mas ? '' : '<div class="v3-ficha">'}
        <div class="v3-ficha-txt"><p class="v3-nombre">${esc(pz.nombre)}</p>
        ${pz.nota ? `<p class="v3-de v3-nota-pieza">${esc(pz.nota)}</p>` : ''}
        ${tubo ? `<p class="v3-de" id="v3EstadoLig" data-prefijo="Ahora: ">Ahora: ${esc(estadoLig(pz.id))}</p>` : ''}
        ${LUGAR?.etiquetas.get(pz.id) ? `<p class="v3-de">De: ${LUGAR.etiquetas.get(pz.id).map(esc).join(' · ')}</p>` : ''}
        ${E.aislada ? '' : `<p class="v3-pista-ficha">${ICONO.toque}<span>${pistaFicha(pz)}</span></p>`}
        ${rel ? `<button class="v3-rel" data-v3-menu="indice" title="Relacionado (tecla R; en el móvil, mantén pulsada la pieza)" aria-haspopup="true" aria-expanded="${menu === 'indice'}">Relacionado (${rel}) ›</button>` : ''}
        ${an.map(e => `<p class="anat"><a href="${esc(e.url)}" target="_blank" rel="noopener noreferrer" title="${esc(e.titulo || e.texto)}">${esc(e.texto)}${e.idioma ? ` <span class="anat-en">${esc(e.idioma)}</span>` : ''} ↗</a></p>`).join('')}</div>
        ${botonesFicha()}${mas}
        <button class="v3-ficha-x" data-v3="soltar" aria-label="Quitar selección" title="Quitar selección">${ICONO.cerrar}</button>${mas ? '' : '</div>'}`;
  }

  // Girar alrededor de lo aislado (o del centro de la rodilla), sin cambiar la distancia.
  const enfocar = punto => { const d = punto.clone().sub(controles.target); camara.position.add(d); controles.target.copy(punto); controles.update(); render(); };
  // Lista accesible: un grupo plegado por sistema, filas compactas, buscador. Abierto: el grupo de la
  // pieza elegida, los que el usuario abrió y, buscando, todos los que tienen resultados.
  const abiertos = new Set();
  function pintarLista() {
    const cont = ancho ? raiz.querySelector('#v3PanelCuerpo') : pop;
    const lista = cont?.querySelector('[data-v3-lista]'); if (!lista) return;
    cont.querySelector('[data-v3-lista-tit]').textContent = `${ancho ? 'A la vista' : 'Estructuras a la vista'} (${piezasVisibles(M, E).length})${E.ocultas.length && !E.aislada ? ` · ${E.ocultas.length} oculta${E.ocultas.length > 1 ? 's' : ''}` : ''}`;
    const q = cont.querySelector('[data-v3-buscar]').value;
    const grupos = gruposLista(M, E, SISTEMAS_3D, q);
    const el = pieza(M, E.elegida || '');
    lista.innerHTML = grupos.length ? grupos.map(g => `<details class="v3-grupo" data-v3-grupo="${g.id}" ${q.trim() || abiertos.has(g.id) || (el && el.sistema === g.id) ? 'open' : ''}>
      <summary>${esc(g.nombre)} <span class="v3-n">${g.piezas.length}</span></summary>
      <div class="v3-filas">${g.piezas.map(p => { const o = piezaOcultaVisible(p, E);
        return `<div class="v3-fila-c${o ? ' v3-fila-oculta' : ''}"><button class="v3-fila" data-v3-pieza="${p.id}" aria-pressed="${E.elegida === p.id}">${esc(p.nombre)}</button>${E.aislada ? '' : `<button class="v3-ojo" data-v3-ojo="${p.id}" aria-pressed="${!o}" aria-label="${o ? 'Mostrar' : 'Ocultar'} ${esc(p.nombre)}" title="${o ? 'Mostrar' : 'Ocultar'}">${o ? ICONO.ojoNo : ICONO.ojo}</button>`}</div>`; }).join('')}</div></details>`).join('')
      : '<p class="v3-pista">Ninguna estructura a la vista con ese nombre.</p>';
  }
  // Solo cuenta lo que abre o cierra el usuario (clic o Intro en el título): los grupos que se
  // abren solos al pintar (pieza elegida, búsqueda) también disparan «toggle» y no deben quedar abiertos.
  raiz.addEventListener('click', e => {
    const s = e.target.closest('.v3-grupo > summary'); if (!s) return;
    const g = s.parentElement, id = g.dataset.v3Grupo;
    if (g.open) abiertos.delete(id); else abiertos.add(id);
  });
  raiz.addEventListener('input', e => { if (e.target.matches?.('[data-v3-buscar]')) pintarLista(); });
  // Carril de capas: arrastrar por la columna de números pasa de capa en capa mientras se mueve el
  // dedo, y el modelo cambia en vivo; se salta las capas que no tienen nada con los tejidos encendidos.
  // Los botones de cada capa siguen siendo la vía accesible (teclado, lector de pantalla).
  const capaEnY = y => {
    const filas = [...pop.querySelectorAll('[data-v3-capa]:not([disabled])')];
    let mejor = null, d = Infinity;
    for (const f of filas) { const r = f.getBoundingClientRect(), dd = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0; if (dd < d) { d = dd; mejor = f; } }
    return mejor ? +mejor.dataset.v3Capa : null;
  };
  const moverCapa = e => {
    const n = capaEnY(e.clientY);
    if (n && n !== E.capa) { E.capa = n; sinElegidaOculta(); pintar(); }
  };
  pop.addEventListener('pointerdown', e => {
    if (menu !== 'capas' || !e.isPrimary || !e.target.closest('.v3-parada')) return;
    e.preventDefault(); arrastre = e.pointerId;
    try { pop.setPointerCapture(e.pointerId); } catch (_) {}
    moverCapa(e);
  });
  pop.addEventListener('pointermove', e => { if (arrastre === e.pointerId) moverCapa(e); });
  const soltarCapa = e => { if (arrastre === e.pointerId) arrastre = null; };
  pop.addEventListener('pointerup', soltarCapa);
  pop.addEventListener('pointercancel', soltarCapa);
  // La piel se ve con su capa (la 1), que enseña también la grasa (la 2). En el movimiento, el botón «Piel» las pone y
  // las quita: lleva a la capa 1 y, al quitarla, vuelve a la capa en que se estaba (o a la de entrada).
  const PIEL = M.piezas.find(p => p.tipo === 'piel');
  const GRASA = M.piezas.filter(p => p.sistema === 'piel' && p !== PIEL);
  const pielVisible = () => !!PIEL && piezaVisible(PIEL, E);
  let capaSinPiel = null;
  // Piel automática en el movimiento (usuario, 2026-12-03, pendiente de su revisión): sin la piel, el pliegue de
  // detrás de la rodilla se abre (la cabeza medial del gemelo cruza la fascia crural) y los tendones que tocan
  // fémur y tibia a menos de 1 cm (el semimembranoso) se doblan de golpe; `docs/entrena-3d.md`, «Pliegue del hueco
  // poplíteo». Con tejidos blandos a la vista desde las capas de fuera (2–3), la piel se pone en todo el recorrido
  // (nunca a mitad de un arrastre) y se quita si dejan de verse. Con solo huesos y ligamentos, no. Si se toca
  // «Piel», o se quita la piel desde Capas, deja de hacerlo hasta salir del movimiento.
  let pielAuto = false, pielTocada = false;
  // Desactivada (usuario, 2026-12-04): el movimiento ya respeta los tejidos que se ven, y la piel solo con su botón.
  const PIEL_AUTOMATICA = false;
  function ajustarPiel() {
    if (!PIEL || !MOV || pielTocada || !PIEL_AUTOMATICA) return false;
    const quiere = ['articular', 'musculo', 'neurovascular'].some(s => E.sistemas.has(s)) && !E.soloCapa && !E.aislada;
    if (pielAuto) {
      // Capas la ha quitado (otra capa o «Solo esta»): manda quien la quitó.
      if (E.capa !== PIEL.capa || E.soloCapa) { pielAuto = false; pielTocada = true; return false; }
      if (quiere) return false;
      E.capa = capaSinPiel && capaSinPiel > PIEL.capa ? capaSinPiel : ENTRADA; pielAuto = false;
      if (E.elegida === PIEL.id) E.elegida = null;
      return true;
    }
    if (quiere && !pielVisible() && E.capa <= 4) { capaSinPiel = E.capa; E.capa = PIEL.capa; pielAuto = true; return true; }
    return false;
  }
  // Hueso en el movimiento: opaco con partes blandas a la vista (y nada aislado), translúcido con solo huesos y
  // ligamentos; «Hueso» lo fija a mano hasta salir del movimiento.
  const blandosVisibles = () => !E.aislada && M.piezas.some(p => TIPOS_BLANDOS.includes(p.tipo) && piezaVisible(p, E));
  const huesoOpaco = () => !!MOV && (MOV.hueso ?? blandosVisibles());
  // Con algo aislado (o «Solo esta» capa) hay huesos de fondo: el botón decide entonces si se ven opacos y se
  // pueden tocar, y por defecto siguen transparentes y sin responder al toque (usuario, 2026-12-04).
  const huesoFondoOpaco = () => !!MOV && MOV.hueso === true;
  const hayHuesoFondo = () => !!MOV && M.piezas.some(p => esHueso(p) && ((!!E.aislada && E.aislada !== p.id) || piezaFondo(p, E)));
  // Sin huesos en Tejidos (y sin pieza aislada, que los pone de fondo), «Hueso» no tiene nada que cambiar (usuario, 2026-12-05).
  const sinHuesos = () => !E.aislada && !E.sistemas.has('hueso');
  const huesoPulsado = () => hayHuesoFondo() ? huesoFondoOpaco() : huesoOpaco();
  const huesoDeFondoTocable = id => !!E.aislada && id !== E.aislada && huesoFondoOpaco() && esHueso(pieza(M, id));
  // Si se vuelve a transparente con un hueso de fondo elegido, la ficha vuelve a la pieza aislada.
  function alternarHueso() { if (!MOV) return; MOV.hueso = !huesoPulsado(); if (!huesoFondoOpaco() && E.aislada && E.elegida !== E.aislada) E.elegida = E.aislada; pintar(); }
  function alternarPiel() {
    if (!PIEL || E.aislada) return;   // con una pieza aislada no se aplica, como Capas y Tejidos
    pielTocada = true; pielAuto = false;
    if (pielVisible()) { Object.assign(E, { capa: capaSinPiel && capaSinPiel > PIEL.capa ? capaSinPiel : ENTRADA, soloCapa: false }); if (E.elegida && !piezaVisible(pieza(M, E.elegida), E)) E.elegida = null; if (E.aislada === PIEL.id) E.aislada = null; }
    else { capaSinPiel = E.capa; Object.assign(E, { capa: PIEL.capa, soloCapa: false, aislada: null }); for (const p of [PIEL, ...GRASA]) mostrarPieza(E, p.id); }
    sinElegidaOculta(); pintar();
  }
  const restablecer = () => {
    Object.assign(E, { capa: ENTRADA, soloCapa: false, elegida: null, aislada: null, natural: false }); E.ocultas.length = 0;
    SISTEMAS_3D.forEach(s => E.sistemas.add(s.id));
    ponerVista('anterior'); pintar();
  };
  const sinElegidaOculta = () => { if (E.elegida && !piezaVisible(pieza(M, E.elegida), E)) E.elegida = null; };
  const elegir = id => {
    // Tocar otra pieza mientras se ve una tarjeta: un solo nivel, la vuelta desaparece y la pieza se ve
    // aunque las capas o los tejidos la ocultaran.
    if (VISTA && id) { salirVista(); asegurarVisible(id); }
    // Un hueso de fondo opaco se elige sin salir del aislamiento; al soltarlo vuelve la pieza aislada.
    if (E.aislada && !id && huesoDeFondoTocable(E.elegida)) id = E.aislada;
    E.elegida = id; E.natural = false; if (E.aislada && id !== E.aislada && !huesoDeFondoTocable(id)) E.aislada = null; pintar();
  };
  function asegurarVisible(id) {
    const p = pieza(M, id); if (!p || piezaVisible(p, E)) return;
    E.aislada = null; E.sistemas.add(p.sistema); mostrarPieza(E, id);
    if (!piezaVisible(p, E)) { E.soloCapa = false; E.capa = Math.min(E.capa, p.capa); }
  }
  // Tocar fuera del modelo (usuario, 2026-11): lo resaltado (la pieza elegida en magenta, o los lugares en
  // sus colores) se ve primero en su color real, con lo demás aún en transparente; otro toque fuera suelta
  // la pieza (o, con lugares y sin pieza, vuelve a sus colores).
  const tocarFuera = () => {
    // Con la ficha del movimiento desplegada, tocar fuera la pliega y hace lo que dice su pista (usuario, 2026-12-07).
    if (fichaMas && MOV && !ancho) fichaMas = false;
    if (E.elegida && !E.aislada && !E.natural) { E.natural = true; return pintar(); }
    if (E.elegida) return elegir(null);
    if (LUGAR) { E.natural = !E.natural; return pintar(); }
  };
  const alClic = e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.v3Menu) return abrirMenu(d.v3Menu);
    if (d.v3Vista) { ponerVista(d.v3Vista); return cerrarMenu({ foco: true }); }
    if (d.v3Sis) { E.sistemas.has(d.v3Sis) ? E.sistemas.delete(d.v3Sis) : E.sistemas.add(d.v3Sis); sinElegidaOculta(); return pintar(); }
    if (d.v3Capa) { E.capa = +d.v3Capa; sinElegidaOculta(); return pintar(); }
    // Una pieza oculta de la lista: se vuelve a mostrar al elegirla.
    if (d.v3Pieza) { cerrarMenu(); if (E.ocultas.includes(d.v3Pieza) && !E.aislada) mostrarPieza(E, d.v3Pieza); return elegir(E.elegida === d.v3Pieza ? null : d.v3Pieza); }
    if (d.v3Ojo) {
      const id = d.v3Ojo;
      if (E.ocultas.includes(id)) mostrarPieza(E, id); else { ocultarPieza(E, id); if (E.elegida === id) E.elegida = null; }
      pintar(); return (ancho ? raiz.querySelector('#v3PanelCuerpo') : pop).querySelector(`[data-v3-ojo="${id}"]`)?.focus({ preventScroll: true });
    }
    if (d.v3Mostrar) {
      const i = [...E.ocultas].reverse().indexOf(d.v3Mostrar);
      mostrarPieza(E, d.v3Mostrar); pintar();
      // El foco pasa a la fila que queda en su sitio (o a la anterior); sin ninguna, el menú ya se ha cerrado.
      const ojos = (ancho && menu !== 'ocultas' ? raiz.querySelector('#v3PanelCuerpo') : pop).querySelectorAll('[data-v3-mostrar]');
      return (ojos[Math.min(i, ojos.length - 1)] || canvas).focus({ preventScroll: true });
    }
    if (d.v3Ver) return verIndice(d.v3Ver);
    if (d.v3Mov) return entrarMovimiento(+d.v3Mov).then(pintarMenu);
    const a = d.v3; if (!a) return;
    // Encuadrar = solo la cámara como al entrar (vista anterior, modelo entero, sin zoom): capas,
    // tejidos, pieza elegida y aislada se quedan como están (decisión del usuario, 2026-11).
    if (a === 'encuadrar') { cerrarMenu(); return ponerVista('anterior'); }
    // Restablecer = todo como al entrar: vista anterior, todas las capas («Hacia dentro»), todos los
    // tejidos, sin pieza elegida ni aislada (decisión del usuario, 2026-11). Solo la vista se cambia
    // desde el menú Vista, que ya la recoloca sin tocar lo demás.
    if (a === 'restablecer') { cerrarMenu(); salirVista(); salirMovimiento(); return restablecer(); }
    if (a === 'salir-movimiento') { cerrarMenu(); salirMovimiento(); return raiz.querySelector('.v3-herr [data-v3="movimiento"]')?.focus({ preventScroll: true }); }
    if (a === 'movimiento') return alternarMovimiento();
    if (a === 'ficha-mas') {
      fichaMas = !fichaMas; pintar();
      return (fichaMas ? raiz.querySelector('#v3FichaMas a, #v3FichaMas [data-v3-menu="indice"], #v3FichaMas button') : raiz.querySelector('[data-v3="ficha-mas"]'))?.focus({ preventScroll: true });
    }
    if (a === 'lesion') { ponerLesion(d.v3Lesion === '1'); return raiz.querySelector(`[data-v3-lesion="${d.v3Lesion}"]`)?.focus({ preventScroll: true }); }
    if (a === 'piel') { alternarPiel(); return raiz.querySelector('[data-v3="piel"]')?.focus({ preventScroll: true }); }
    if (a === 'hueso') { alternarHueso(); return raiz.querySelector('[data-v3="hueso"]')?.focus({ preventScroll: true }); }
    if (a === 'leyenda') { if (!MOV) return; MOV.leyenda = !MOV.leyenda; pintarPie(); return raiz.querySelector('[data-v3="leyenda"]')?.focus({ preventScroll: true }); }
    if (a === 'volver-indice') return volverIndice();
    if (a === 'ver-enlace') { const c = VISTA?.clave; salirVista(); return c && verEnlace?.(c); }
    if (a === 'ocultar-ayuda' || a === 'mostrar-ayuda') {
      conAyuda = a === 'mostrar-ayuda'; alCambiarAyuda(conAyuda); pintarPie();
      return raiz.querySelector(conAyuda ? '[data-v3="ocultar-ayuda"]' : '[data-v3="mostrar-ayuda"]')?.focus();
    }
    if (a === 'quitar') { E.capa = quitarCapa(M, E); sinElegidaOculta(); return pintar(); }
    if (a === 'poner') { E.capa = ponerCapa(M, E); sinElegidaOculta(); return pintar(); }
    if (a === 'solo-capa' || a === 'hacia-dentro') { E.soloCapa = a === 'solo-capa'; sinElegidaOculta(); return pintar(); }
    if (a === 'tejidos-todos') { SISTEMAS_3D.forEach(s => E.sistemas.add(s.id)); return pintar(); }
    if (a === 'aislar') {
      E.aislada = E.elegida;
      const t = MOV && grupoMov.getObjectByName('tubo:' + E.aislada);
      enfocar(t ? t.position.clone() : new THREE.Box3().setFromObject(mallas[E.aislada]).getCenter(new THREE.Vector3()));
      return pintar();
    }
    if (a === 'cerrar-menu') return cerrarMenu({ foco: true });
    if (a === 'todo') { E.aislada = null; enfocar(centro); return pintar(); }
    if (a === 'ocultar') { ocultarPieza(E, E.elegida); E.elegida = null; E.natural = false; pintar(); return raiz.querySelector('[data-v3="mostrar-ultima"], #v3PanelCuerpo [data-v3-mostrar]')?.focus({ preventScroll: true }); }
    if (a === 'mostrar-ultima') { mostrarUltima(E); pintar(); return (raiz.querySelector('[data-v3="mostrar-ultima"]') || canvas).focus({ preventScroll: true }); }
    if (a === 'mostrar-ocultas') { E.ocultas.length = 0; if (menu === 'ocultas') cerrarMenu(); pintar(); return canvas.focus({ preventScroll: true }); }
    if (a === 'soltar' && E.aislada && E.elegida && E.elegida !== E.aislada) { E.elegida = E.aislada; return pintar(); }
    if (a === 'soltar') { if (E.aislada) enfocar(centro); E.elegida = null; E.aislada = null; return pintar(); }
  };
  raiz.addEventListener('click', alClic);

  // Tocar sin arrastrar = elegir lo primero que hay bajo el dedo.
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  // Las matrices de mundo (piezas, huesos del movimiento y cámara) solo se ponen al día al pintar, que va en el
  // siguiente requestAnimationFrame. Con el hilo ocupado ese fotograma se retrasa, y un toque justo después de mover el
  // deslizador o la cámara lanzaba el rayo contra la pose anterior: no daba en el ligamento y elegía el hueso de detrás
  // (CI, 2026-12-07). Antes de cada rayo o proyección, al día.
  const alDia = () => { escena.updateMatrixWorld(); camara.updateMatrixWorld(); };
  let ini = null, ultimo = null, largo = null;
  // Mantener pulsado con el dedo sobre una pieza la elige y abre su «Relacionado» (usuario, 2026-12-05); es un
  // atajo: el enlace de la ficha sigue ahí. Se cancela al mover el dedo, con un segundo dedo o al levantarlo antes.
  const cancelarLargo = () => { if (largo) { clearTimeout(largo.t); largo = null; } };
  const pulsacionLarga = () => {
    const l = largo; largo = null; if (!l || juego || VISTA) return;
    const r = canvas.getBoundingClientRect();
    ptr.set(((l.x - r.left) / r.width) * 2 - 1, -((l.y - r.top) / r.height) * 2 + 1); alDia(); ray.setFromCamera(ptr, camara);
    const vis = Object.values(mallas).filter(m => m.visible && !m.userData.fondo && m.material.opacity > 0.2);
    const hit = MOV ? toqueMovimiento(vis) : ray.intersectObjects(vis, false)[0];
    if (!hit) return;
    const id = hit.object.name.startsWith('toque:') ? hit.object.name.slice(6) : hit.object.name;
    ini = null; agarre = null; controles.enabled = true;
    elegir(id);
    const b = raiz.querySelector('[data-v3-menu="indice"]');
    if (b) { try { navigator.vibrate?.(12); } catch (_) {} b.click(); }
  };
  const abajo = e => {
    cancelarLargo();
    ini = e.isPrimary && !toqueCierra ? { x: e.clientX, y: e.clientY } : null;
    if (ini && e.pointerType !== 'mouse') largo = { x: e.clientX, y: e.clientY, t: setTimeout(pulsacionLarga, PULSACION_LARGA_MS) };
  };
  canvas.addEventListener('pointermove', e => { if (largo && (!e.isPrimary || Math.hypot(e.clientX - largo.x, e.clientY - largo.y) > TOQUE_PX)) cancelarLargo(); });
  canvas.addEventListener('pointercancel', cancelarLargo);
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  const arriba = e => {
    toqueCierra = false; cancelarLargo();
    if (!ini) return; const mov = Math.hypot(e.clientX - ini.x, e.clientY - ini.y); ini = null;
    if (mov > TOQUE_PX) return;
    const r = canvas.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    alDia(); ray.setFromCamera(ptr, camara);
    if (juego) return tocarJuego(e);
    const vis = Object.values(mallas).filter(m => m.visible && !m.userData.fondo && (!E.elegida || m.name === E.elegida || m.material.opacity > 0.2));
    const hit = MOV ? toqueMovimiento(vis) : ray.intersectObjects(vis, false)[0];
    // Doble toque: girar alrededor de ese punto (y dejarlo elegido, sin alternar). Se mide con la hora del toque
    // (e.timeStamp), no con la de proceso: con el hilo ocupado (un móvil lento pintando el modelo) dos toques
    // separados se procesaban seguidos y contaban como doble, o al revés (CI, 2026-12-07).
    const ahora = e.timeStamp || performance.now();
    const doble = ultimo && ahora - ultimo.t < DOBLE_TOQUE_MS && Math.hypot(e.clientX - ultimo.x, e.clientY - ultimo.y) < 30;
    ultimo = doble ? null : { t: ahora, x: e.clientX, y: e.clientY };
    const id = hit && (hit.object.name.startsWith('toque:') ? hit.object.name.slice(6) : hit.object.name);
    if (doble) { if (hit) { enfocar(hit.point.clone()); elegir(id); } return; }
    if (!hit) return tocarFuera();
    elegir(id === E.elegida ? null : id);
  };
  // En el movimiento: las mallas con piel ya no están donde dice su esfera de reposo, así que se recalcula
  // (solo al tocar). Un tubo gana a los huesos translúcidos que lo envuelven; cualquier otra pieza, al tubo
  // que tapa.
  function toqueMovimiento(vis) {
    for (const m of vis) if (m.isSkinnedMesh && !m.boundingSphere) { m.skeleton.update(); m.computeBoundingSphere(); }
    const prox = grupoMov.children.filter(t => t.visible && t.name.startsWith('tubo:')).map(t => t.children[0]);
    let hueso = null;
    for (const h of ray.intersectObjects([...vis, ...prox], false)) {
      if (h.object.name.startsWith('toque:')) return h;
      // Un hueso opaco delante tapa lo de detrás: se elige él (los translúcidos dejan pasar el toque).
      if (esHueso(pieza(M, h.object.name))) { if (!hueso && h.object.material.opacity >= 1) return h; hueso = hueso || h; continue; }
      return h;
    }
    return hueso;
  }
  // Modos con puntos: el toque pone la marca y avisa a Entrena con lo que hay bajo el dedo: las
  // piezas hasta la primera opaca (incluida) y el primer punto de hueso, aunque lo tapen partes
  // blandas. El doble toque, además, centra el giro ahí. Bloqueado (corrigiendo o en ¿Qué sale
  // aquí?) solo gira, y tocar fuera alterna el color real del lugar.
  let bloqueado = false, ultimoToque = null;
  const marcaMalla = esfera(0.0045, COLOR_MARCA.puesta, 1); marcaMalla.visible = false; escena.add(marcaMalla);
  const huesos = Object.values(mallas).filter(m => pieza(M, m.name)?.tipo === 'hueso');
  function tocarJuego(e) {
    const ahora = e.timeStamp || performance.now();   // la hora del toque, como en Explorar
    const doble = ultimo && ahora - ultimo.t < DOBLE_TOQUE_MS && Math.hypot(e.clientX - ultimo.x, e.clientY - ultimo.y) < 30;
    ultimo = doble ? null : { t: ahora, x: e.clientX, y: e.clientY };
    // Bloqueado con el lugar resaltado (corrigiendo, o el sitio de ¿Qué sale aquí?): tocar fuera del modelo
    // lo enseña en su color real con lo demás en transparente, y otro toque vuelve al resaltado (usuario,
    // 2026-11), como en Explorar y Recorre el árbol.
    if (bloqueado) {
      if (LUGAR && !ray.intersectObjects(Object.values(mallas).filter(m => m.visible && !m.userData.fondo && m.material.opacity > 0.2), false).length) { E.natural = !E.natural; pintar(); }
      return;
    }
    if (!juego.alTocar) return;
    const hasta = [];
    for (const h of ray.intersectObjects(Object.values(mallas).filter(m => m.visible && !m.userData.fondo), false)) { hasta.push(h); if (h.object.material.opacity >= 1) break; }
    const hueso = ray.intersectObjects(huesos, false)[0];
    const sitio = (hasta[0] || hueso)?.point;
    if (!sitio) { marcaMalla.visible = false; render(); return juego.alTocar(ultimoToque = null); }
    if (doble) enfocar(sitio.clone());
    marcaMalla.position.copy(sitio); marcaMalla.material.color.set(COLOR_MARCA.puesta); marcaMalla.visible = true; render();
    // Tocar el cartílago articular es tocar también su hueso (`de`): es su superficie.
    juego.alTocar(ultimoToque = { ids: [...new Set(hasta.flatMap(h => [h.object.name, pieza(M, h.object.name)?.de]).filter(Boolean))], puntos: hasta.map(h => h.point.toArray()), hueso: hueso ? hueso.point.toArray() : null, rayo: { o: ray.ray.origin.toArray(), d: ray.ray.direction.toArray() } });
  }
  canvas.addEventListener('pointerdown', abajo);
  canvas.addEventListener('pointerup', arriba);

  // En el movimiento, arrastrar con un dedo el hueso que se mueve (la tibia al flexionar, la rótula en su
  // deslizamiento) lo lleva como si se cogiera con la mano (usuario, 2026-12); arrastrar lo demás sigue
  // girando la vista, y el deslizador queda como alternativa (teclado, lector de pantalla). El punto cogido
  // se sigue con el dedo: en cada movimiento se mira cuánto se desplaza en pantalla ese punto al cambiar
  // el valor y se cambia lo que acerca el punto al dedo. Si casi no se mueve en pantalla (la flexión vista
  // de frente), sirve el arrastre vertical. No en los juegos ni mientras un test se reproduce solo.
  let agarre = null;
  const segmentoDe = h => {
    const o = h.object;
    if (o.isSkinnedMesh && h.face) {
      const si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight, peso = {};
      for (const v of [h.face.a, h.face.b, h.face.c]) for (let k = 0; k < 4; k++) {
        const b = o.skeleton.bones[si.getComponent(v, k)], w = sw.getComponent(v, k);
        if (b && w) peso[b.name] = (peso[b.name] || 0) + w;
      }
      return Object.entries(peso).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
    }
    for (let p = o.parent; p; p = p.parent) if (p.isBone) return p.name;
    return null;
  };
  const segmentosArrastre = m => new Set(m.mueve.flatMap(s => s === 'tibia' ? ['seg_tibia', 'seg_medio_75', 'seg_medio_50'] : ['seg_' + s]));
  const invertirGiros = g => [...g].reverse().map(x => x.desplazar ? { desplazar: x.desplazar.map(c => -c) } : { ...x, grados: -x.grados });
  const pantalla = (p, r) => { alDia(); const v = new THREE.Vector3(...p).project(camara); return [(v.x + 1) / 2 * r.width, (1 - v.y) / 2 * r.height]; };
  function cogerHueso(e) {
    if (!MOV || juego || animTest || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const r = canvas.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    alDia(); ray.setFromCamera(ptr, camara);
    // Con una pieza aislada, los huesos de fondo no se eligen al tocarlos, pero sí se arrastran: mover la tibia
    // no es elegirla (usuario, 2026-12-05: aislado el sartorio, la tibia solo se movía con el deslizador).
    const vis = Object.values(mallas).filter(m => m.visible && (m.userData.fondo || m.material.opacity > 0.2));
    for (const m of vis) if (m.isSkinnedMesh && !m.boundingSphere) { m.skeleton.update(); m.computeBoundingSphere(); }
    // El primer impacto en un hueso que se mueve, atravesando lo translúcido que haya delante (con el hueso
    // translúcido, lo que se ve a través también se coge; usuario, 2026-12-05); lo opaco lo para.
    const arrastrables = segmentosArrastre(MOV.mov);
    let h = null;
    const impactos = ray.intersectObjects(vis, false);
    for (const x of impactos) {
      if (arrastrables.has(segmentoDe(x))) { h = x; break; }
      if (x.object.material.opacity >= 1 && !x.object.material.transparent) break;
    }
    // Sin nada a la vista bajo el dedo, la pierna se coge por donde estaría: la piel (o la tibia), aunque estén
    // quitadas; por el muslo sigue girando la vista (usuario, 2026-12-05: con solo los vasos, había que acertar
    // en una vena para flexionar).
    if (!h && !impactos.length) for (const id of ['piel', 'tibia']) {
      const m = mallas[id]; if (!m || m.visible) continue;
      if (m.isSkinnedMesh) { m.skeleton.update(); m.computeBoundingSphere(); }
      m.visible = true; const x = ray.intersectObject(m, false)[0]; m.visible = false;
      if (x && arrastrables.has(segmentoDe(x))) { h = x; break; }
    }
    if (!h) return;
    const seg = MOV.mov.mueve[0];
    const giros = poseHuesos(MOV.mov, MOV.angulo, puntos, movimientos)[seg] || [];
    agarre = { id: e.pointerId, seg, punto: aplicarGiros(h.point.toArray(), invertirGiros(giros)), x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, activo: false };
    controles.enabled = false;
  }
  function moverHueso(e) {
    if (!agarre || e.pointerId !== agarre.id) return;
    if (!agarre.activo) { if (Math.hypot(e.clientX - agarre.x0, e.clientY - agarre.y0) <= TOQUE_PX) return; agarre.activo = true; }
    const m = MOV.mov, [lo, hi] = rangoMov(), r = canvas.getBoundingClientRect();
    const dx = e.clientX - agarre.x, dy = e.clientY - agarre.y;
    agarre.x = e.clientX; agarre.y = e.clientY;
    const en = v => pantalla(aplicarGiros(agarre.punto, poseHuesos(m, v, puntos, movimientos)[agarre.seg] || []), r);
    const paso = esTest() && !enGrados() ? 0.25 : 1, v0 = MOV.angulo;
    const b = v0 + paso <= hi ? v0 + paso : v0 - paso, p0 = en(v0), p1 = en(b);
    const s = [(p1[0] - p0[0]) / (b - v0), (p1[1] - p0[1]) / (b - v0)], s2 = s[0] * s[0] + s[1] * s[1];
    let dv = s2 > 0.25 ? (dx * s[0] + dy * s[1]) / s2 : -dy * (hi - lo) / 250;
    dv = Math.max(-(hi - lo) / 8, Math.min((hi - lo) / 8, dv));
    const v = Math.max(lo, Math.min(hi, v0 + dv));
    if (v !== v0) ponerValor(Math.round(v * 100) / 100);
  }
  function soltarHueso(e) {
    if (!agarre || e.pointerId !== agarre.id) return;
    agarre = null; controles.enabled = true;
  }
  // En captura, antes que los controles de la cámara, para que no giren la vista mientras se arrastra.
  caja.addEventListener('pointerdown', cogerHueso, true);
  window.addEventListener('pointermove', moverHueso);
  window.addEventListener('pointerup', soltarHueso);
  window.addEventListener('pointercancel', soltarHueso);

  // Lugares resaltados (modos con puntos, Recorre el árbol y la vista de «Relacionado»). `ultimos` guarda los
  // que puso Entrena, para devolverlos al salir de una vista.
  let ultimos = null;
  function ponerLugares(lista, { vista = false } = {}) {
    LUGAR = { color: new Map(), etiquetas: new Map() };
    vaciar(grupoLugar);
    Object.assign(E, { elegida: null, aislada: null, natural: false });
    const caja3 = new THREE.Box3();
    for (const l of lista) {
      for (const id of l.piezas) {
        if (!LUGAR.color.has(id)) LUGAR.color.set(id, l.color);
        if (l.etiqueta) LUGAR.etiquetas.set(id, [...(LUGAR.etiquetas.get(id) || []), l.etiqueta]);
        caja3.expandByObject(mallas[id]);
      }
      for (const z of l.zonas) {
        const p = new THREE.Vector3(...puntos[z]); caja3.expandByPoint(p);
        const halo = esfera(RADIO_ZONA, l.color, 0.28), punto = esfera(0.004, l.color, 1);
        halo.position.copy(p); punto.position.copy(p); grupoLugar.add(halo, punto);
      }
    }
    const c = caja3.isEmpty() ? centro.clone() : caja3.getCenter(new THREE.Vector3());
    if (vista) {
      const d = c.clone().sub(centro), v = d.length() > 0.01 ? M.vistas.reduce((a, x) => new THREE.Vector3(...x.dir).dot(d) > new THREE.Vector3(...a.dir).dot(d) ? x : a) : M.vistas[0];
      ponerVista(v.id);
    }
    cerrarMenu(); enfocar(c); pintar();
  }
  function quitarLugares() { LUGAR = null; E.natural = false; vaciar(grupoLugar); }

  // «Relacionado» → 3D (bloque 0.1 de docs/entrena-3d.md): tocar una tarjeta la enseña en el modelo como en
  // los juegos (el sitio aunque esté por dentro, sin tocar las capas ni los tejidos guardados). La vuelta deja la
  // pieza de origen elegida, el panel abierto en el mismo punto, la cámara y los lugares que hubiera.
  let VISTA = null;
  const cerrarVista = ({ desdeAtras = false } = {}) => volverIndice({ desdeAtras });
  function verIndice(clave) {
    const info = ver?.(clave); if (!info || !E.elegida) return;
    // Desde el movimiento (usuario, 2026-12-07): «Ver en el modelo» sale de él y la vuelta lo recupera en el mismo
    // ángulo (mismo movimiento, valor, leyenda y hueso; capas y tejidos no los toca la vista), con la ficha abierta.
    const enMov = MOV ? { i: MOV.i, angulo: MOV.angulo, leyenda: MOV.leyenda, hueso: MOV.hueso, soloEsqueleto: !!ANTES, mas: fichaMas } : null;
    if (MOV) salirMovimiento();
    const previa = VISTA; // desde otra vista no se apila: un solo nivel
    VISTA = { clave, info, mov: previa ? previa.mov : enMov, origen: previa ? previa.origen : E.elegida, scroll: previa ? previa.scroll : pop.scrollTop,
      cam: previa ? previa.cam : { pos: camara.position.clone(), obj: controles.target.clone() }, previo: previa ? previa.previo : ultimos };
    ponerLugares(info.lugares, { vista: true });
    if (!previa) historial?.abrir(cerrarVista);
  }
  function restaurarPrevio(v) {
    if (v.previo) ponerLugares(v.previo.lista); else { quitarLugares(); pintar(); }
  }
  function volverIndice({ desdeAtras = false } = {}) {
    if (!VISTA) return;
    const v = VISTA; VISTA = null;
    if (!desdeAtras) historial?.soltar(cerrarVista);
    restaurarPrevio(v);
    const cam = () => { camara.position.copy(v.cam.pos); controles.target.copy(v.cam.obj); controles.update(); vistaActual = null; };
    cam();
    E.elegida = v.origen; E.natural = false;
    const fin = () => { pintar(); abrirMenu('indice'); pop.scrollTop = v.scroll; };
    if (!v.mov) return fin();
    return entrarMovimiento(v.mov.i, { soloEsqueleto: v.mov.soloEsqueleto }).then(() => {
      Object.assign(MOV, { leyenda: v.mov.leyenda, hueso: v.mov.hueso }); fichaMas = true;
      E.elegida = v.origen; E.natural = false; cam(); ponerValor(v.mov.angulo); fin();
    }).catch(err => { console.warn('movimiento', err); fin(); });
  }
  function salirVista() {
    if (!VISTA) return;
    const v = VISTA; VISTA = null;
    historial?.soltar(cerrarVista);
    restaurarPrevio(v);
  }

  // ---- Estado en la dirección (opciones.estado; Kinema 3B, paso 1; formato en lib/estado3d.js) ----
  // Lo que se ve: capas, tejidos, piezas, movimiento y cámara. No los menús, la leyenda, la ficha desplegada ni la ayuda.
  // La cámara, a la micra (milésimas de píxel): así guardar lo recuperado da lo mismo y no se acumulan errores.
  // null = ahora no hay nada que guardar: una tarjeta de «Relacionado», lugares resaltados, un test que se mueve solo o
  // el de ¿Qué test es?, que no debe decir su nombre.
  const micras = v => v.toArray().map(x => Math.round(x * 1e6) / 1e6 || 0);
  const estadoActual = () => VISTA || LUGAR || animTest || recuperando || MOV?.oculto ? null : {
    version: 1, region, lado: M.lado, capa: E.capa, soloCapa: E.soloCapa, tejidos: SIS_MENU.filter(s => E.sistemas.has(s.id)).map(s => s.id),
    ocultas: [...E.ocultas], aislada: E.aislada, elegida: E.elegida, natural: !!E.natural,
    movimiento: MOV ? { id: MOV.mov.id, valor: MOV.angulo, lesion: !!MOV.lesion, hueso: MOV.hueso ?? null } : null,
    camara: { posicion: micras(camara.position), objetivo: micras(controles.target) } };
  // Avisa de lo que haya cambiado desde el último aviso. Al abrir no hay cambio: la dirección se queda como estaba,
  // también si no se pudo leer, hasta que se toque algo.
  let avisoT = 0, avisoUltimo = -Infinity, avisado = null, entrada = null;   // entrada: lo que se ve al abrir sin `inicial`
  const avisarEstado = () => {
    clearTimeout(avisoT); avisoT = 0;
    const e = estadoActual(), t = e && JSON.stringify(e); if (!t || t === avisado) return;
    avisado = t; avisoUltimo = performance.now(); estado.alCambiar(e);
  };
  function pedirAviso() { if (!avisoT && !recuperando) avisoT = setTimeout(avisarEstado, Math.max(0, avisoUltimo + AVISO_ESTADO_MS - performance.now())); }
  // La espera es para los cambios seguidos (girar, el deslizador). Al soltar, al terminar un clic o una tecla y al irse
  // se avisa en el acto, sin temporizador: con la página saliendo (pagehide), Chromium no cambia la dirección, y si se
  // recarga nada más soltar, beforeunload ya llega tarde. Se perdía el último giro.
  const avisarYa = () => { if (avisoT) avisarEstado(); };
  const OYENTES_ESTADO = !conEstado ? [] : [[window, 'pointerup', avisarYa], [window, 'click', avisarYa], [window, 'keyup', avisarYa], [window, 'beforeunload', avisarYa], [document, 'visibilitychange', avisarYa]];
  for (const [o, tipo, f] of OYENTES_ESTADO) o.addEventListener(tipo, f);
  // Pone un estado ya comprobado, o el de entrada con null. Si el movimiento no se puede cargar, queda todo lo demás. No
  // se dibuja nada a medias. Si llega otro mientras uno se carga, queda el último, y todos esperan a que esté puesto.
  let siguiente = null, turno = null;
  function recuperar(e) {
    siguiente = e || entrada;
    return turno ??= (async () => {
      let bien;
      recuperando = true; clearTimeout(avisoT); avisoT = 0;
      try {
        while (siguiente) {
          const x = siguiente; siguiente = null;
          try { bien = await ponerEstado(x); } catch (err) { if (!siguiente) throw err; }
        }
      } finally { recuperando = false; turno = null; }
      avisado = JSON.stringify(estadoActual()); render();
      return bien;
    })();
  }
  async function ponerEstado(e) {
    let bien = true;
    cerrarMenu(); if (VISTA) salirVista(); if (LUGAR) quitarLugares();
    cancelAnimationFrame(animTest); animTest = 0; salirMovimiento();
    const m = e.movimiento;
    if (m) try {
      await entrarMovimiento(movimientos.findIndex(x => x.id === m.id));
      Object.assign(MOV, { angulo: m.valor, lesion: m.lesion, hueso: m.hueso ?? undefined }); posarMovimiento();
    } catch (err) { bien = false; if (MOV) salirMovimiento(); console.warn('movimiento', err); }
    Object.assign(E, { capa: e.capa, soloCapa: e.soloCapa, sistemas: new Set([...e.tejidos, ...SISTEMAS_3D.filter(s => s.fijo).map(s => s.id)]),
      ocultas: [...e.ocultas], aislada: e.aislada, elegida: e.elegida, natural: e.natural });
    camara.position.set(...e.camara.posicion); controles.target.set(...e.camara.objetivo); controles.update();
    // Si se mira justo desde una de las vistas fijas, el menú Vista la marca.
    const d = camara.position.clone().sub(controles.target).normalize();
    vistaActual = M.vistas.find(v => d.distanceTo(new THREE.Vector3(...v.dir).normalize()) < 1e-4)?.id || null;
    pintar();
    return bien;
  }

  // Para las pruebas: dónde cae en pantalla el centro de una pieza visible.
  caja.proyectar = id => {
    const m = mallas[id]; if (!m || !m.visible) return null;
    alDia();
    const c = new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3()).project(camara), r = canvas.getBoundingClientRect();
    return { x: r.left + (c.x + 1) / 2 * r.width, y: r.top + (1 - c.y) / 2 * r.height };
  };
  // Para las pruebas: dónde está ahora un vértice de una pieza (con la piel aplicada) y el centro de un hueso
  // del esqueleto, en el sistema del modelo.
  caja.vertice = (id, i) => { const m = mallas[id]; m.updateMatrixWorld(true); m.skeleton?.update(); return m.getVertexPosition(i, new THREE.Vector3()).applyMatrix4(m.matrixWorld).toArray().map(v => +v.toFixed(5)); };
  caja.piel = () => conPiel.map(m => m.name);
  // Para las pruebas: cuántos vértices de la forma de un ligamento del movimiento quedan dentro de cada hueso
  // (rayo en +x y paridad de cortes) y la distancia mínima entre las formas de dos ligamentos, en mm.
  caja.formaDentro = (lig, huesos = ['femur', 'tibia']) => {
    const f = grupoMov.getObjectByName('forma:' + lig); if (!f) return null;
    const pos = f.geometry.attributes.position, rc = new THREE.Raycaster(), dir = new THREE.Vector3(1, 0, 0), v = new THREE.Vector3();
    for (const h of huesos) { mallas[h].skeleton?.update(); mallas[h].updateMatrixWorld(true); }
    return Object.fromEntries(huesos.map(h => { let n = 0; const m = mallas[h], lado = m.material.side; m.material.side = THREE.DoubleSide;
      for (let i = 0; i < pos.count; i += 2) { v.fromBufferAttribute(pos, i); rc.set(v, dir); if (rc.intersectObject(m, false).length % 2) n++; }
      m.material.side = lado; return [h, n]; }));
  };
  // Para las pruebas: cuántos vértices de muestra de la forma de un ligamento quedan dentro de la de otro.
  caja.formaEnForma = (a, b) => {
    const fa = grupoMov.getObjectByName('forma:' + a), fb = grupoMov.getObjectByName('forma:' + b); if (!fa || !fb) return null;
    const pos = fa.geometry.attributes.position, rc = new THREE.Raycaster(), dir = new THREE.Vector3(1, 0, 0), v = new THREE.Vector3(), lado = fb.material.side;
    fb.material.side = THREE.DoubleSide; let n = 0;
    for (let i = 0; i < pos.count; i += 2) { v.fromBufferAttribute(pos, i); rc.set(v, dir); const h = []; THREE.Mesh.prototype.raycast.call(fb, rc, h); if (h.length % 2) n++; }
    fb.material.side = lado; return n;
  };
  caja.distanciaFormas = (a, b) => {
    const fa = grupoMov.getObjectByName('forma:' + a)?.geometry.attributes.position, fb = grupoMov.getObjectByName('forma:' + b)?.geometry.attributes.position; if (!fa || !fb) return null;
    let d = Infinity; const u = new THREE.Vector3(), w = new THREE.Vector3();
    for (let i = 0; i < fa.count; i += 3) { u.fromBufferAttribute(fa, i); for (let j = 0; j < fb.count; j += 3) d = Math.min(d, u.distanceTo(w.fromBufferAttribute(fb, j))); }
    return +(d * 1000).toFixed(1);
  };
  // Para tools/modelo-3d/cruzados.mjs y las pruebas: cuánto se ha apartado cada punto de la línea central de cada
  // cruzado en la pose de ahora (m), y si la flexión usa lo guardado.
  caja.cruzados = () => MOV?.cruzados || null;
  caja.cruzadosGuardados = () => !!cruzadosDatos;
  // Para tools/modelo-3d/cruzados.mjs: por cada sección de la forma de un cruzado, cuántos de sus vértices quedan
  // dentro de un hueso y hacia dónde habría que llevarla para sacarlos (de esos vértices hacia su línea central).
  caja.cruzadoEnHueso = (lig, huesos = ['femur', 'tibia']) => {
    const f = grupoMov.getObjectByName('forma:' + lig), R = restoCruz.get(lig), C = curvasPose.get(lig); if (!f || !R || !C) return null;
    const pos = f.geometry.attributes.position, rc = new THREE.Raycaster(), dir = new THREE.Vector3(1, 0, 0), v = new THREE.Vector3();
    const sec = C.curva.map(() => ({ n: 0, v: new THREE.Vector3() })), dentro = [];
    for (const h of huesos) { const m = mallas[h], lado = m.material.side; m.skeleton?.update(); m.updateMatrixWorld(true); m.material.side = THREE.DoubleSide;
      for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); rc.set(v, dir); if (rc.intersectObject(m, false).length % 2) { dentro.push(i); const j = R.muestra[i]; sec[j].n++; sec[j].v.add(C.curva[j]).sub(v); } }
      m.material.side = lado; }
    return { dentro, muestra: Array.from(R.muestra), secciones: sec.map(x => ({ n: x.n, v: x.v.toArray() })) };
  };
  // Para tools/modelo-3d/colateral.mjs y las pruebas: poner un movimiento y su valor sin pasar por el menú; si la
  // banda del colateral usa lo guardado; y, por cada uno de `puntos` tramos de la forma de un ligamento recto,
  // cuánto le falta para quedar por fuera de cada pieza de `obstaculos` (m; negativo, la holgura): desde 30 mm por
  // fuera de cada vértice se mira hacia dentro y se toma la primera superficie.
  caja.movimiento = async (id, valor) => { const i = movimientos.findIndex(m => m.id === id); if (i < 0) return false; if (!MOV || MOV.i !== i) await entrarMovimiento(i); if (MOV.mov.hombro && M.formas) await cargarFormasHombro(); if (valor != null) ponerValor(valor); return true; };
  // Piezas del hombro con sus formas por ángulo ya puestas (0 hasta entrar en un movimiento; paso 3d)
  caja.formasHombro = () => conFormasHombro.map(m => m.name);
  caja.colateralGuardado = () => !!colateralDatos;
  // Extremo anclado: cuánto se apartan de su sitio sobre el hueso los vértices de la huella (m) y cuántos son
  caja.anclaDesvio = lig => {
    const f = grupoMov.getObjectByName('forma:' + lig), R = restoLig.get(lig), anc = ANCLA_LIG[lig]; if (!f || !R || !anc) return null;
    const [hA] = Object.keys(INSERCIONES[lig]), giros = poseHuesos(MOV.mov, MOV.angulo, puntos, movimientos), A = new THREE.Vector3(...insercionesEnPose(INSERCIONES[lig], giros)[hA]), qA = new THREE.Quaternion().setFromRotationMatrix(matrizGiros(giros[hA]));
    const pos = f.geometry.attributes.position, v = new THREE.Vector3(), o = new THREE.Vector3(); let n = 0, max = 0;
    for (let i = 0; i < R.n; i++) if (R.t[i] <= anc.rigido) { n++; o.set(R.off[3 * i], R.off[3 * i + 1], R.off[3 * i + 2]).addScaledVector(R.D0, R.t[i]).applyQuaternion(qA).add(A); max = Math.max(max, o.distanceTo(v.fromBufferAttribute(pos, i))); }
    return { n, max };
  };
  caja.colateralPeso = (lig, puntos = 25) => Array.from({ length: puntos }, (_, j) => ANCLA_LIG[lig] ? pesoAncla(ANCLA_LIG[lig], j / (puntos - 1)) : 1);
  // Meniscos amoldados: si usa lo guardado y cuántos vértices de cada uno están ahora fuera de su sitio de reposo
  caja.meniscosGuardados = () => restoMenisco.size;
  caja.meniscosMovidos = () => Object.fromEntries([...restoMenisco].map(([p, r]) => { const a = mallas[p].geometry.attributes.position.array; let n = 0; for (let j = 0; j < a.length; j += 3) if (a[j] !== r.base[j] || a[j + 1] !== r.base[j + 1] || a[j + 2] !== r.base[j + 2]) n++; return [p, n]; }));
  caja.colateralNecesita = (lig, obstaculos, puntos = 25) => {
    const f = grupoMov.getObjectByName('forma:' + lig), R = restoLig.get(lig); if (!f || !R?.fuera) return null;
    const pos = f.geometry.attributes.position, rc = new THREE.Raycaster(), v = new THREE.Vector3(), dentro = R.fuera.clone().negate(), L = 0.03; rc.far = L + 0.02;
    const r = Object.fromEntries(obstaculos.map(h => [h, new Array(puntos).fill(-0.02)]));
    for (const h of obstaculos) { const m = mallas[h]; if (!m) continue; const lado = m.material.side, vis = m.visible; m.skeleton?.update(); m.updateMatrixWorld(true); m.material.side = THREE.DoubleSide; m.visible = true;
      for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).addScaledVector(R.fuera, L); rc.set(v, dentro); const c = rc.intersectObject(m, false)[0]; if (!c) continue;
        const j = Math.round(Math.min(1, Math.max(0, R.t[i])) * (puntos - 1)); r[h][j] = Math.max(r[h][j], L - c.distance); }
      m.material.side = lado; m.visible = vis; }
    return r;
  };
  caja.formaPuntos = lig => { const f = grupoMov.getObjectByName('forma:' + lig); return f ? Array.from(f.geometry.attributes.position.array) : null; };
  caja.formas = () => Object.fromEntries(conFormas.map(m => [m.name, [...m.morphTargetInfluences]]));
  // Para las pruebas: el vértice más bajo y el más alto de una pieza en reposo (índices).
  caja.extremos = id => { const p = mallas[id].geometry.attributes.position; let lo = 0, hi = 0; for (let i = 1; i < p.count; i++) { if (p.getY(i) < p.getY(lo)) lo = i; if (p.getY(i) > p.getY(hi)) hi = i; } return [lo, hi]; };
  // ¿Qué test es?: el test en marcha, si se ve su carga y el color de cada tubo (para las pruebas).
  // Para las pruebas: el segmento del esqueleto bajo un punto de la pantalla (el que decide si arrastrar mueve el hueso).
  caja.segmentoEn = (x, y) => {
    const r = canvas.getBoundingClientRect();
    ptr.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1); alDia(); ray.setFromCamera(ptr, camara);
    const vis = Object.values(mallas).filter(m => m.visible && !m.userData.fondo && m.material.opacity > 0.2);
    for (const m of vis) if (m.isSkinnedMesh && !m.boundingSphere) { m.skeleton.update(); m.computeBoundingSphere(); }
    const h = ray.intersectObjects(vis, false)[0]; return h ? segmentoDe(h) || 'fijo' : null;
  };
  caja.estadoTest = () => MOV ? { id: MOV.mov.id, oculto: !!MOV.oculto, angulo: MOV.angulo, lesion: lesionActiva(), rango: rangoMov(), colores: grupoMov.children.filter(t => t.name.startsWith('tubo:')).map(t => '#' + t.material.color.getHexString()) } : null;
  // Para las pruebas: poner capa, «Solo esta» y una vista fija sin pasar por los menús.
  caja.preparar = ({ capa = ENTRADA, soloCapa = false, vista = 'anterior', sistemas = null } = {}) => { Object.assign(E, { capa, soloCapa }); if (sistemas) E.sistemas = new Set(sistemas); ponerVista(vista); pintar(); };
  caja.proyectarPunto = v => {
    alDia();
    const c = new THREE.Vector3(...v).project(camara), r = canvas.getBoundingClientRect();
    return { x: r.left + (c.x + 1) / 2 * r.width, y: r.top + (1 - c.y) / 2 * r.height };
  };
  // Cómo está pintada una pieza (para el humo: el cartílago articular va con su hueso)
  caja.pintada = id => { const m = mallas[id]; return m ? { visible: m.visible, opacidad: +m.material.opacity.toFixed(2), fondo: !!m.userData.fondo } : null; };
  caja.estado = () => ({ ayuda: !!raiz.querySelector('#v3Elegida .v3-ayuda, #v3PanelPie .v3-ayuda'), info: !!raiz.querySelector('#v3Elegida .v3-info, #v3PanelPie .v3-info'), objetivo: controles.target.toArray().map(v => +v.toFixed(4)), distancia: +camara.position.distanceTo(controles.target).toFixed(4), vista: vistaActual, menu, capa: E.capa, soloCapa: E.soloCapa, interiores: Object.values(mallas).filter(m => m.userData.dentro).length, elegida: E.elegida, aislada: E.aislada, natural: !!E.natural, colorElegida: E.elegida ? '#' + mallas[E.elegida].material.color.getHexString() : null, lugar: LUGAR ? [...LUGAR.color.keys()] : null, coloresLugar: LUGAR ? [...new Set([...LUGAR.color.values()].map(c => '#' + new THREE.Color(c).getHexString()).concat(grupoLugar.children.map(m => '#' + m.material.color.getHexString())))] : [], zonasLugar: grupoLugar.children.length / 2, toque: ultimoToque, deFicha: raiz.querySelector('#v3Elegida .v3-de, #v3PanelFicha .v3-de')?.textContent || null, marca: marcaMalla.visible ? '#' + marcaMalla.material.color.getHexString() : null, bloqueado, viendo: VISTA ? VISTA.clave : null, herramientas: [...raiz.querySelectorAll('.v3-herr-btn:not([hidden])')].map(b => b.dataset.v3Menu || b.dataset.v3), panel: ancho, sistemas: [...E.sistemas], movimiento: MOV ? { id: MOV.mov.id, angulo: MOV.angulo, flecha: !!grupoMov.getObjectByName('flecha'), formasLig: grupoMov.children.filter(t => t.name.startsWith('forma:')).map(t => ({ id: t.name.slice(6), visible: t.visible, color: '#' + t.material.color.getHexString(), discontinuo: !!t.material.userData.disc?.uDisc.value })), tubos: grupoMov.children.filter(t => t.name.startsWith('tubo:')).map(t => ({ id: t.name.slice(5), visible: t.visible, pintado: t.material.visible, centro: t.position.toArray(), color: '#' + t.material.color.getHexString(), largo: +t.scale.y.toFixed(5), discontinuo: !!t.material.userData.disc?.uDisc.value })), piezasRotas: Object.keys(mallas).filter(id => mallas[id].material.userData.disc?.uDisc.value), tendon: Object.keys(mallas).filter(id => mallas[id].material.userData.tendon?.uTendon.value), alargamiento: MOV.alargamiento, resaltados: resaltados().filter(id => mallas[id]?.visible).map(id => '#' + mallas[id].material.color.getHexString()), leyenda: MOV.leyenda, chips: [...raiz.querySelectorAll('button.v3-chip')].map(c => c.textContent.trim()), tipos: [...raiz.querySelectorAll('.v3-chip-tipo')].map(c => c.textContent.trim()) } : null, visibles: Object.values(mallas).filter(m => m.visible && !m.userData.fondo).length, fondo: Object.values(mallas).filter(m => m.visible && m.userData.fondo).length, camara: camara.position.toArray().map(v => +v.toFixed(4)), huesoOpaco: MOV ? huesoOpaco() : null, ocultas: [...E.ocultas], opacidadFemur: mallas.femur ? +mallas.femur.material.opacity.toFixed(2) : null });

  // Pasar de una disposición a otra (girar la tableta, cambiar el tamaño de la ventana) sin recargar.
  const marco = raiz.querySelector('.v3-marco');
  function ponerAncho() {
    ancho = conPanel && mqAncho.matches;
    marco.classList.toggle('v3-ancho', ancho);
    // Con el panel, la barra de herramientas y sus menús viven en su cabecera: sobre el modelo no queda nada.
    const herrEl = raiz.querySelector('.v3-herr'), pieEl = raiz.querySelector('#v3Elegida'), pn = raiz.querySelector('#v3Panel');
    if (ancho) { pn.querySelector('#v3PanelCab').append(herrEl); pn.append(pop); }
    else { caja.insertBefore(herrEl, pieEl); caja.insertBefore(pop, pieEl); }
    herrEl.setAttribute('aria-orientation', ancho ? 'horizontal' : 'vertical');
    const bl = raiz.querySelector('.v3-herr [data-v3-menu="lista"]'); if (bl) bl.hidden = ancho;
    for (const b of raiz.querySelectorAll('.v3-herr [data-v3="encuadrar"], .v3-herr [data-v3="restablecer"]')) b.hidden = !ancho;
    if (ancho && menu === 'lista') cerrarMenu();
  }
  const cambioAncho = () => { ponerAncho(); pintar(); };
  if (conPanel) { ponerAncho(); mqAncho.addEventListener('change', cambioAncho); }
  ajustar(); ponerVista('anterior'); pintar();
  if (conEstado) { entrada = estadoActual(); avisado = JSON.stringify(entrada); if (estado.inicial) await recuperar(estado.inicial).catch(err => { console.warn('estado', err); salirMovimiento(); restablecer(); }); }
  caja.querySelector('.visor-cargando').remove();
  caja.dataset.listo = '1';

  return {
    puntos, ...(conEstado ? { recuperar, avisarEstado, estadoActual } : {}),
    // Resalta un lugar ({ piezas, zonas }) en el color de 'pregunta' o 'correcto' y centra el giro en él.
    // Al preguntar (¿Qué sale aquí?), desde la vista fija que más de frente lo deja (lo posterior, desde
    // detrás); al corregir se queda la vista desde la que se tocó.
    lugar(l, tono = 'pregunta', { vista = tono === 'pregunta', etiqueta = '' } = {}) { this.lugares([{ ...l, color: COLOR_LUGAR[tono], etiqueta }], { vista }); },
    // Varios lugares, cada uno en su color ({ piezas, zonas, color }; Recorre el árbol): una pieza en dos
    // lugares se queda con el color del primero. Sin pieza elegida ni aislada, para no mezclar colores.
    lugares(lista, { vista = false } = {}) {
      if (VISTA) salirVista();
      if (MOV) salirMovimiento();
      ultimos = { lista }; ponerLugares(lista, { vista });
    },
    sinLugar() { if (VISTA) salirVista(); ultimos = null; quitarLugares(); pintar(); },
    // La marca del dedo: 'bien' o 'mal' al corregir; null la quita.
    marca(tono) { if (!tono) marcaMalla.visible = false; else marcaMalla.material.color.set(COLOR_MARCA[tono]); render(); },
    bloquear(v) { bloqueado = !!v; },
    // ¿Qué test es? (Entrena): el visor hace el movimiento de un test sin decir su nombre ni lo que carga
    // (todo en gris; la flecha sí, es el movimiento), de ida y vuelta mientras dura la pregunta. Con
    // movimiento reducido se queda quieto al final del recorrido. `revelar()` pinta lo que carga.
    // Con `{ oculto: false, veces: n }` (Ver en 3D, desde un test de la 4b) enseña su nombre y lo que carga, hace
    // n idas y vueltas y se queda al final del recorrido con el deslizador para seguir a mano.
    async test(id, { oculto = true, veces = 0 } = {}) {
      this.pararTest();
      const i = movimientos.findIndex(m => m.id === id); if (i < 0) return;
      await entrarMovimiento(i, { soloEsqueleto: true });
      MOV.oculto = oculto;
      // De lado se ven las traslaciones hacia delante y atrás; de frente, las aperturas, el deslizamiento y las rotaciones.
      ponerVista(['anterior', 'posterior'].includes(MOV.mov.direccion) ? 'lateral' : 'anterior');
      const m = MOV.mov, desde = m.tipo === 'rotacion' ? m.rango[0] : m.referencia, hasta = m.rango[1];
      const poner = v => { MOV.angulo = v; posarMovimiento(); render(); };
      const fin = () => { poner(hasta); if (!oculto) pintar(); };
      if (!oculto) pintar();
      if (sinMovimiento()) return fin();
      const t0 = performance.now(), PERIODO = 2400; let ultimo = 0;
      const paso = t => {
        if (!MOV || MOV.mov !== m) return;
        // Tras n idas y vueltas, al final del recorrido (en la mitad de un periodo, f = 1)
        if (veces && t - t0 >= (veces - 0.5) * PERIODO) { animTest = 0; return fin(); }
        animTest = requestAnimationFrame(paso);
        if (t - ultimo < 45) return; ultimo = t;
        const f = (1 - Math.cos(((t - t0) % PERIODO) / PERIODO * 2 * Math.PI)) / 2;
        poner(desde + (hasta - desde) * f);
      };
      animTest = requestAnimationFrame(paso);
    },
    // Enlace fijo a una escena (#rodilla/3d/<id>, docs/catalogo-3d-rodilla.md): el movimiento con su nombre y lo que
    // carga, desde el lado que mejor lo enseña (como test()), quieto en `valor` y con el deslizador. Solo huesos y
    // ligamentos, como «Ver el movimiento en 3D»; al salir del movimiento vuelve lo que se veía.
    async escena(id, valor, { lesion = false } = {}) {
      this.pararTest();
      const i = movimientos.findIndex(m => m.id === id); if (i < 0) return false;
      await entrarMovimiento(i, { soloEsqueleto: true });
      // La flexión y las traslaciones hacia delante y atrás, de lado; las aperturas, el deslizamiento y las rotaciones, de frente.
      ponerVista(!MOV.mov.tipo || ['anterior', 'posterior'].includes(MOV.mov.direccion) ? 'lateral' : 'anterior');
      // `?lesion=1` (leerEnlace3d): la escena con el ligamento roto y su cifra.
      if (lesion && MOV.mov.lesion) ponerLesion(true, { valor });
      else ponerValor(valor ?? MOV.mov.referencia);
      pintar();
      return true;
    },
    revelar() { if (!MOV) return; cancelAnimationFrame(animTest); MOV.oculto = false; posarMovimiento(); pintar(); },
    pararTest() { cancelAnimationFrame(animTest); animTest = 0; if (MOV) salirMovimiento(); },
    // Cada pregunta empieza igual: todo como al entrar (capas, tejidos, vista), sin marca ni lugar.
    reiniciar() { this.pararTest(); cerrarMenu(); ultimos = null; LUGAR = null; vaciar(grupoLugar); marcaMalla.visible = false; bloqueado = false; restablecer(); },
    destruir() {
      cancelAnimationFrame(animTest);
      clearTimeout(avisoT); for (const [o, tipo, f] of OYENTES_ESTADO) o.removeEventListener(tipo, f);
      if (VISTA) { VISTA = null; historial?.soltar(cerrarVista); }
      clearTimeout(saliendo); ro.disconnect(); if (FPS) clearInterval(FPS.reloj); if (conPanel) mqAncho.removeEventListener('change', cambioAncho); controles.dispose(); raiz.removeEventListener('click', alClic);
      document.removeEventListener('pointerdown', fuera, true); document.removeEventListener('keydown', tecla, true); document.removeEventListener('keydown', teclaCamara);
      canvas.removeEventListener('pointerdown', abajo); canvas.removeEventListener('pointerup', arriba);
      caja.removeEventListener('pointerdown', cogerHueso, true); window.removeEventListener('pointermove', moverHueso); window.removeEventListener('pointerup', soltarHueso); window.removeEventListener('pointercancel', soltarHueso);
      gltf.scene.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
      vaciar(grupoLugar); vaciar(grupoMov); marcaMalla.geometry.dispose(); marcaMalla.material.dispose();
      renderer.dispose();
    },
  };
}
