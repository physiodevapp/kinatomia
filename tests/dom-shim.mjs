// ── DOM mínimo para Node ─────────────────────────────────────────────────────
// Lo importan las herramientas de tools/modelo-3d/ (ajustes, envolventes, cartílago, meniscos, separar-tests) antes
// de cargar three.js y su GLTFLoader, que miran `window`, `document` o `self` al cargarse o al leer el .glb, y las
// pruebas unitarias (tests/unit/comun.mjs). Sin red: ningún fetch sale de aquí.
// Trasladado de physiq-assessment@4209bcc (tests/dom-shim.mjs), sin lo de la app (licencia de la IA, el hub).
function makeEl() {
  return {
    className: '', textContent: '', innerHTML: '', id: '',
    style: { cssText: '' },
    classList: { contains: () => false, add() {}, remove() {}, toggle() {} },
    querySelectorAll: () => [],
    querySelector:    () => null,
    closest:          () => null,
    addEventListener: () => {},
    getAttribute:     () => null,
    setAttribute:     () => {},
    remove:           () => {},
    appendChild:      () => {},
  };
}

// `window` ES `globalThis`, como en el navegador.
globalThis.window = globalThis;
globalThis.self ??= globalThis;
globalThis.innerWidth = 1024;
globalThis.addEventListener = () => {};
globalThis.location = { search: '', href: '' };
globalThis.document = {
  addEventListener:  () => {},
  getElementById:    () => makeEl(),
  querySelector:     () => makeEl(),
  querySelectorAll:  () => [],
  createElement:     () => makeEl(),
  createElementNS:   () => makeEl(),
  body:              { appendChild: () => {}, style: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false } },
};
globalThis.fetch = () => Promise.reject(new Error('sin red en las pruebas ni en las herramientas'));
