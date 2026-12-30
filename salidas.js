// kinatomia · SALIDAS.JS
// Las dos salidas de la rodilla hacia otras escalas (Kinema, fase 3B, paso 1; diseño de Codex en kinema-workspace,
// iteraciones/3B/botones): «Dentro del músculo» incrusta BioKinema y «En el organismo» abre Radiostasis en otra pestaña.
// Lo carga index.html, y solo en la rodilla. No es del visor: Entrena no lo usa. El visor sigue montado y con su tamaño
// debajo de la ventana, así que al volver no hay nada que recuperar.
//
// Arriba, lo puro (cuándo salen y qué dicen), que las pruebas leen sin navegador; abajo, la página.

const ORIGEN_BIO = 'https://biokinema.edu-gamboa-rodriguez.workers.dev';
const PROCESO = 'contraccion-sarcomero', PASO = 3, PASOS = 6;
export const DESTINOS = {
  // El contrato de BioKinema: su docs/visor.md. El paso cuenta desde 1.
  musculo: `${ORIGEN_BIO}/?visor#${PROCESO}/${PASO}`,
  // El caso es fijo: a Radiostasis no se le pasa nada de la rodilla.
  organismo: 'https://radiostasis.edu-gamboa-rodriguez.workers.dev/#e=sesionFuerza:0.5&m=durante',
};
const ESPERA_MS = 10000;   // sin noticias de BioKinema en este tiempo, se da por fallido
const ALTO_MAX = 4000;

export const VIENTRES = ['recto_femoral', 'vasto_lateral', 'vasto_medial', 'vasto_intermedio'];
// ¿Salen los botones con este estado (lib/estado3d.js, o null)? Con un vientre del cuádriceps elegido y la rodilla doblada.
export const haySalidas = e => e?.region === 'rodilla' && e.movimiento?.id === 'flexion' && e.movimiento.valor > 0 && VIENTRES.includes(e.elegida);

// Arrastrando un hueso el ángulo lleva decimales; aquí se dice en grados enteros, como en el visor.
export const grados = v => Math.max(1, Math.round(v));

// Qué hace el músculo elegido en la sentadilla. El recto femoral va aparte porque cruza también la cadera: estirar la
// rodilla lo acorta y estirar la cadera lo alarga (Visser 1990, doi 10.1007/BF00236067), y en la sentadilla los que
// empujan son los vastos y él hace sobre todo de estabilizador (Robertson 2008, doi 10.1123/jab.24.4.333).
const gesto = id => id === 'recto_femoral'
  ? 'El recto femoral cruza la rodilla y la cadera. Al subir, estirar la rodilla lo acorta y estirar la cadera lo alarga. Por eso no se acorta como los vastos. En la pausa mantiene su longitud.'
  : 'Al subir, este vasto se acorta. Al bajar, trabaja mientras se alarga. En la pausa mantiene su longitud.';
const CORAZON = '<p class="sal-nota"><strong>Esta animación es del corazón.</strong> Los pasos 3 y 4 valen también para el cuádriceps.</p>';

export const TEXTOS = {
  musculo: id => ({ sobre: 'BioKinema · Sarcómero', titulo: 'Dentro del músculo', accion: 'Ver el paso 3',
    html: `${CORAZON}<p>${gesto(id)}</p><p>En el paso 3 verás cómo el calcio deja libres los puntos de unión de la actina. Avanza al 4 para ver cómo tira la miosina.</p>` }),
  organismo: () => ({ sobre: 'Radiostasis · Circulación', titulo: 'En el organismo', accion: 'Abrir en otra pestaña ↗',
    html: '<p><strong>Ejemplo: serie de fuerza moderada, persona sana.</strong> El ángulo de la rodilla no cambia estos valores.</p><p class="sal-nota">Respiración y metabolismo de la serie, aún no disponibles.</p><p>Se abrirá otra pestaña. Ciérrala o vuelve a Kinatomía para seguir con la misma rodilla.</p>' }),
  // Con BioKinema abierto, según el paso en el que esté. `largo`, solo donde cabe (ordenador).
  paso: (n, id) => {
    const comun = n === 3 || n === 4;
    return { comun, sobre: `BioKinema · Corazón · Paso ${n} de ${PASOS}`, titulo: comun ? 'También en el cuádriceps' : 'Músculo cardíaco',
      html: `<p>${n === 3 ? 'El calcio deja libres los puntos de unión de la actina.'
        : n === 4 ? `La miosina tira de la actina. ${id === 'recto_femoral' ? 'Al subir, el recto femoral no se acorta como los vastos.' : 'El acortamiento corresponde a la subida.'}`
        : 'Este paso describe el corazón. Para el cuádriceps, consulta los pasos 3 y 4.'}</p><div class="sal-largo">${CORAZON}<p>${gesto(id)}</p></div>` };
  },
  fallo: tipo => {
    const quien = tipo === 'musculo' ? 'BioKinema' : 'Radiostasis', pestana = tipo === 'pestana';
    return { sobre: quien, titulo: pestana ? 'No se abrió la pestaña' : `No se pudo abrir ${quien}`, accion: 'Reintentar',
      html: `<p role="alert">${pestana ? 'Permite abrir otra pestaña y vuelve a intentarlo.' : 'Comprueba la conexión y vuelve a intentarlo.'} La rodilla sigue en la misma posición.</p>` };
  },
  enlaceAlAbrir: 'No se pudo recuperar la postura del enlace. Se muestra la rodilla en su posición inicial.',
  enlaceEnUso: 'No se pudo recuperar la postura del enlace. Conservas la vista actual.',
  sinMovimiento: 'No se pudo cargar el movimiento de la rodilla. Comprueba la conexión y recarga la página.',
};

const trazo = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const FIBRAS = '<svg class="sal-icono" viewBox="0 0 54 54" aria-hidden="true"><g transform="rotate(-36 27 27)" stroke-width="2"><path fill="#f3a5b3" d="M4 23C13 23 14 14 26 14S42 23 50 23V31C42 31 39 40 26 40S13 31 4 31Z"/><path d="M4 25C16 26 16 19 27 19S40 26 50 25M4 29C16 28 16 35 27 35S40 28 50 29M14 27Q27 21 40 27Q27 33 14 27Z" fill="#ffdae2"/></g></svg>';
const LATIDO = '<svg class="sal-icono" viewBox="0 0 54 54" aria-hidden="true"><path d="M27 46 9 28C-4 12 16 1 27 15 38 1 58 12 45 28Z" fill="#8bd6cc" stroke-width="2"/><path d="M3 27H17L22 19 28 34 33 24 36 27H51" stroke-width="5" stroke="#dcf6ef"/><path d="M3 27H17L22 19 28 34 33 24 36 27H51" stroke-width="2.6"/></svg>';
const PESTANA = 'Circulación · Otra pestaña';

// Monta los botones dentro de `raiz` (la del visor), entre el visor y su crédito, y la ventana al final de la página.
// Devuelve mostrar(estado), que se llama con cada cambio, y avisar(texto), la línea de aviso de encima del visor.
export function montarSalidas({ raiz, visor, nombre }) {
  const alerta = document.createElement('div'), botones = document.createElement('section'), panel = document.createElement('dialog');
  alerta.id = 'salAlerta'; alerta.hidden = true;
  alerta.innerHTML = '<span role="alert"></span><button type="button">Entendido</button>';
  raiz.before(alerta);
  botones.id = 'salidas'; botones.setAttribute('aria-label', 'Explorar otras escalas');
  botones.innerHTML = `<p id="salPista">Con la rodilla doblada, elige un vientre del cuádriceps para verlo por dentro y en el organismo.</p>
    <div id="salRutas" hidden>
      <button type="button" class="sal-ruta" id="salMusculo">${FIBRAS}<span>Dentro del músculo<small>Contracción del sarcómero</small></span>${trazo('M4 12h16m-7-7 7 7-7 7')}</button>
      <button type="button" class="sal-ruta" id="salOrganismo">${LATIDO}<span>En el organismo<small>${PESTANA}</small></span>${trazo('M6 18 18 6M8 6h10v10')}</button>
      <p id="salPostura"><strong></strong> <span>No es el gesto completo.</span></p>
    </div>`;
  raiz.insertBefore(botones, raiz.querySelector('.v3-credito'));
  panel.id = 'salPanel'; panel.setAttribute('aria-labelledby', 'salTitulo');
  panel.innerHTML = `<header><button type="button" id="salVolver">${trazo('M20 12H4m7-7-7 7 7 7')}Volver a la rodilla</button><span id="salOrigen"></span></header>
    <div id="salContenido"><section id="salTexto"><p id="salSobre"></p><h2 id="salTitulo"></h2><div id="salDetalle"></div><div id="salAccion"></div></section><div id="salMarco" hidden></div></div>`;
  document.body.append(panel);
  const $ = id => document.getElementById(id), segundo = botones.querySelector('#salOrganismo small'), marco = $('salMarco');
  let elegida = null, valor = null, abierta = false, volviendo = false, disparador = null, frame = null, espera = 0;

  const avisar = texto => { alerta.querySelector('span').textContent = texto; alerta.hidden = false; };
  alerta.querySelector('button').onclick = () => { alerta.hidden = true; };

  function mostrar(e) {
    const hay = haySalidas(e), v = e?.movimiento?.valor;
    if (e?.elegida !== elegida || v !== valor) segundo.textContent = PESTANA;
    elegida = e?.elegida ?? null; valor = v ?? null;
    $('salRutas').hidden = !hay; $('salPista').hidden = hay;
    if (!hay) return false;
    botones.querySelector('#salPostura strong').textContent = `Rodilla a ${grados(v)}°, como en una sentadilla.`;
    $('salOrigen').textContent = `${nombre(elegida)} · ${grados(v)}°`;
    return true;
  }

  // ---- La ventana. Ocupa una entrada del historial: Atrás (o el gesto del borde) vuelve a la rodilla. ----
  function limpiar() {
    clearTimeout(espera); espera = 0; frame = null;
    marco.replaceChildren(); marco.hidden = true; panel.classList.remove('sal-escena'); $('salAccion').replaceChildren();
  }
  function cerrar() {
    if (!abierta) return;
    abierta = false; limpiar(); panel.close(); disparador?.focus({ preventScroll: true });
  }
  function volver() {
    cerrar();
    if (history.state?.salida) { volviendo = true; history.back(); }
  }
  $('salVolver').onclick = volver;
  panel.addEventListener('cancel', e => { e.preventDefault(); volver(); });
  panel.addEventListener('close', () => { if (abierta) volver(); });   // el navegador puede cerrarla sin preguntar
  addEventListener('popstate', () => {
    volviendo = false; cerrar();
    if (history.state?.salida) history.replaceState(null, '', location.href);   // Adelante, tras volver: ya no hay ventana
  });
  if (history.state?.salida) history.replaceState(null, '', location.href);     // recargada con la ventana abierta

  function pantalla({ sobre, titulo, html, accion }, fn) {
    limpiar();
    $('salSobre').textContent = sobre; $('salTitulo').textContent = titulo; $('salDetalle').innerHTML = html;
    if (accion) boton(accion, fn);
    $('salContenido').scrollTop = $('salTexto').scrollTop = 0; $('salVolver').focus({ preventScroll: true });
  }
  function boton(texto, fn) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = texto; b.onclick = fn; $('salAccion').append(b);
  }
  const fallo = tipo => pantalla(TEXTOS.fallo(tipo), tipo === 'musculo' ? verMusculo : verOrganismo);
  // Sin red no se intenta. Con ella no se sabe hasta probar: `onLine` solo dice que hay alguna conexión.
  const sinRed = () => navigator.onLine === false;

  function abrir(b, textos, fn) {
    // El estado, del visor y no de la última vez que avisó; null mientras recupera otro.
    if (abierta || volviendo || !mostrar(visor.estadoActual())) return;
    visor.avisarEstado();   // la dirección, al día antes de añadir la entrada
    disparador = b; abierta = true;
    history.pushState({ salida: true }, '', location.href);
    panel.showModal(); pantalla(textos(elegida), fn);
  }
  $('salMusculo').onclick = e => abrir(e.currentTarget, TEXTOS.musculo, verMusculo);
  $('salOrganismo').onclick = e => abrir(e.currentTarget, TEXTOS.organismo, verOrganismo);

  // ---- Dentro del músculo: BioKinema en un marco ----
  function verMusculo() {
    if (sinRed()) return fallo('musculo');
    pantalla({ sobre: 'BioKinema', titulo: 'Dentro del músculo', html: '<p role="status">Cargando el paso 3…</p>' });
    panel.classList.add('sal-escena'); marco.hidden = false;
    frame = document.createElement('iframe');
    frame.title = 'BioKinema · Contracción del sarcómero cardíaco'; frame.height = '950'; frame.src = DESTINOS.musculo;
    espera = setTimeout(() => fallo('musculo'), ESPERA_MS);
    marco.append(frame);
  }
  // Que el marco cargue no dice nada (también «carga» una página de error): vale su primer mensaje de paso, y ha de ser el 3.
  addEventListener('message', e => {
    if (!frame || e.source !== frame.contentWindow || e.origin !== ORIGEN_BIO) return;
    const m = e.data;
    if (m?.tipo === 'biokinema:altura' && m.altura > 0) frame.height = String(Math.min(Math.ceil(m.altura), ALTO_MAX));
    if (m?.tipo !== 'biokinema:paso' || m.proceso !== PROCESO || !Number.isInteger(m.paso) || m.paso < 1 || m.paso > PASOS) return;
    if (espera && m.paso !== PASO) return fallo('musculo');
    clearTimeout(espera); espera = 0;
    const t = TEXTOS.paso(m.paso, elegida);
    $('salSobre').textContent = t.sobre; $('salTitulo').textContent = t.titulo; $('salDetalle').innerHTML = t.html;
    $('salAccion').replaceChildren();
    if (!t.comun) boton('Volver al paso 3', () => frame?.contentWindow.postMessage({ tipo: 'biokinema:ir', paso: PASO }, ORIGEN_BIO));
  });

  // ---- En el organismo: Radiostasis en otra pestaña ----
  function verOrganismo() {
    if (sinRed()) return fallo('organismo');
    // Vacía y en el mismo toque, para saber si el navegador la bloquea; se le quita el acceso a esta página antes de
    // mandarla a su destino. Con «noopener» no se sabría.
    const otra = window.open('about:blank', '_blank');
    if (!otra) return fallo('pestana');
    otra.opener = null; otra.location.replace(DESTINOS.organismo);
    segundo.textContent = '¿No se abrió? Reintentar';   // si cargó o no, desde aquí no se puede saber
    volver();
  }
  return { mostrar, avisar };
}
