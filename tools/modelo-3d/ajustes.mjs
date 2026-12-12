// ============================================================
// PhysiQ-Assessment · TOOLS/MODELO-3D/AJUSTES.MJS
// Paso 7a de exportar.py: dos arreglos de la geometría de Z-Anatomy sobre el .glb sin comprimir, después de los
// pesos en 8 bits (7b) y antes de las formas intermedias (7b2). No lo carga la app. docs/entrena-3d.md,
// «Cuádriceps cortado en la rótula» y «Músculos fuera del hueso».
//
//   node tools/modelo-3d/ajustes.mjs <entrada.glb> <salida.glb>
//
//   1. Cuádriceps cortado en la base de la rótula (CORTES). En Z-Anatomy las cuatro cabezas rodean y atraviesan la
//      rótula, y el vasto medial, el lateral y el intermedio bajan por el ligamento rotuliano hasta la tibia: aislados
//      parecía que se insertaban en la tibia, y en flexión su tramo con la tibia se plegaba (usuario, 2026-12-04).
//      Se quitan los triángulos por debajo del plano horizontal de cada una, el borde se lleva al plano y se tapa
//      con una tapa plana (la pieza sigue siendo un volumen cerrado). Lo que hay por debajo ya lo dibujan la rótula,
//      el ligamento rotuliano (separado del recto femoral en el paso 4) y los retináculos.
//      Su tramo final (TENDON) pasa a una pieza nueva, el tendón del cuádriceps (TENDON_ID), que Z-Anatomy no separa,
//      con una lámina por delante de la rótula hasta el ligamento rotuliano (1a, LAMINA).
//   1b. Ligamento rotuliano: su borde de arriba, un corte plano y más ancho que el vértice de la rótula (paso 4 de
//      exportar.py), se estira hasta la cara de abajo de la rótula (usuario, 2026-12-04).
//   3. Vasos y nervios: pesos suavizados a lo largo del tubo (VASOS_SIGMA), para que cada corte gire entero.
//   2. Músculos fuera del hueso (MUSCULOS_FUERA). Z-Anatomy dibuja el origen y la inserción de algunos músculos un
//      poco metidos en el hueso; aislado el músculo, el hueso de fondo (translúcido) se pintaba encima, como manchas
//      claras (gemelo lateral, usuario, 2026-12-04). Cada vértice dentro de un hueso, o a menos de FUERA_MM por fuera,
//      se lleva a FUERA_MM por fuera, a lo largo de la normal del triángulo de hueso más cercano. En reposo.
//   4e. Nada atraviesa la tibia en la flexión: vasos y nervios por su tubo, lo demás como campo (antes de 4d).
//   4. Gemelos fuera del menisco (GEMELOS): más peso de la tibia donde el menisco los atravesaría en la flexión,
//      repartido como un campo (GEMELOS_SIGMA) por lo que tienen alrededor, frenado (otro campo, GEMELOS_SIGMA_FRENO)
//      donde metería el fémur en lo que nace en él (plantar, origen de los gemelos). Este paso sí cambia pesos.
//   4d. El tejido subcutáneo toma, nudo a nudo, la fracción de tibia de la piel (el campo los separaba).
//
// Solo toca mallas con piel (sin transformación de nodo); salvo en 3 y 4, los pesos de cada vértice no cambian
// (los de la tapa son los de su vértice del borde).
import { readFileSync, writeFileSync } from 'node:fs';
const REPO = new URL('../../', import.meta.url).pathname;

export const FUERA_MM = 0.5;
// Altura del corte, en mm por encima del borde superior de la rótula (negativo: por debajo). La base de la rótula es
// donde se insertan las cuatro cabezas (el tendón del cuádriceps); 2 mm por debajo, el extremo queda tocándola.
export const CORTES = { recto_femoral: -12, vasto_intermedio: -2, vasto_medial: -38, vasto_lateral: -38 };
// Tendón del cuádriceps (pieza nueva, TENDON_ID): lo de cada cabeza por debajo de esta altura, en mm por encima del
// borde superior de la rótula. Aproximado sobre el modelo: el recto se estrecha a 21 × 10 mm entre 15 y 40 mm; los
// vastos llegan con carne casi a la rótula (el medial, más) y siguen por sus bordes como expansiones.
export const TENDON = { recto_femoral: 45, vasto_intermedio: 30, vasto_lateral: 20, vasto_medial: 5 };
export const TENDON_ID = 'tendon_cuadricipital';
// Unión músculo–tendón ondulada: ± mm alrededor de TENDON y lenguas por vuelta
export const ZIGZAG = { mm: 8, dientes: 3 };
// Lámina prerrotuliana (1a): mm por fuera de la cara anterior de la rótula y qué caras cuentan como anteriores
export const LAMINA = { dentro: 0.6, fuera: 2, nz: 0.45 };
// Tramo de arriba del ligamento rotuliano que se estira hasta la rótula (1b)
export const LIGAMENTO_MM = 10;
// Vasos y nervios (3): sigma, en mm, de la media de pesos a lo largo del tubo
export const VASOS_SIGMA = 8;
export const HUESOS = ['femur', 'tibia', 'perone', 'rotula'];
// Gemelos fuera del menisco (paso 4): cada gemelo, con el menisco de su lado; ángulos de flexión que se comprueban;
// radio (mm, sigma de la caída gaussiana) en que el aumento de peso de la tibia se reparte por lo de alrededor.
export const GEMELOS = { gemelo_medial: 'menisco_medial', gemelo_lateral: 'menisco_lateral' };
export const GEMELOS_ANGULOS = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140];
export const GEMELOS_SIGMA = 20;
export const GEMELOS_MARGEN = 1;
export const GEMELOS_SIGMA_FRENO = 13;
export const TUBO_SIGMA = 5;
// Músculos con formas de flexión a los que también llega el campo del paso 4e (además de su reparto propio): los
// que tapa una fascia que sí va con el campo. Sin él giraban distinto que ella y asomaban en rojo por la cara
// posterior del muslo de 30 a 120° (H4 de docs/entrena-3d-medicion-flexion.md, 2026-12-06).
// Y el bíceps corto (H5, 2026-12-06): asomaba por la fascia lata a 92–140° (509 mm² a 120° desde posterolateral).
export const CAMPO_4E_TAMBIEN = ['semimembranoso', 'semitendinoso', 'biceps_corto'];
// Y el semitendinoso, además, no gira menos que la fascia que lo tapa: cada vértice sube, como mínimo, a la fracción
// de tibia de las fascias de alrededor (media gaussiana, sigma en mm). Por debajo del eje (5–7 cm, hacia la pata de
// ganso) la fascia va pegada a la tibia y el músculo se quedaba atrás aun con el campo (0,41 frente a 0,49 a −50 mm;
// 0,57 frente a 0,70 a −60) y seguía asomando a 46–60°. Al semimembranoso no: con el campo ya no asoma, y con este
// suelo volvía a hacer el codo (72 triángulos vueltos a 60° con la piel lineal, frente a 49).
// Los dos bíceps (H5): también, pero solo en lo que va pegado a la fascia (`cerca`: entero hasta `lleno` mm de un
// vértice de fascia, nada desde `nada`). El bíceps largo no tiene reparto propio (ya recibía el campo) y aun así
// llevaba 0,03–0,04 menos de tibia que la fascia entre 10 y 30 mm por debajo del eje; sin `cerca`, su cara honda
// subía con la fascia y se metía hasta 6 mm en la grasa poplítea. Bajar además lo que gira más que la fascia
// («igualar») se probó y asomaba el doble: descartado.
export const SIGUE_FASCIA = { sigma: 10, piezas: ['semitendinoso', 'biceps_corto', 'biceps_largo'], fascias: ['fascia_lata', 'fascia_poplitea', 'fascia_crural'],
  cerca: { piezas: ['biceps_corto', 'biceps_largo'], lleno: 8, nada: 20 } };
// Tejido subcutáneo (exportar.py, 5e'): sigue a la piel nudo a nudo (4d)
export const GRASA_ID = 'grasa_subcutanea';

export async function ajustar(glbBuffer, { cortes = CORTES, tendon = TENDON, lamina = true, ligamento = true, fuera = true, vasos = true, gemelos = GEMELOS, vasosFuera = true, campo4e = CAMPO_4E_TAMBIEN, sigueFascia = SIGUE_FASCIA } = {}) {
  await import(REPO + 'tests/dom-shim.mjs');
  const THREE = await import(REPO + 'lib/vendor/three/three.module.js');
  const { GLTFLoader } = await import(REPO + 'lib/vendor/three/addons/loaders/GLTFLoader.js');
  const { MODELOS_3D } = await import(REPO + 'data/modelo3d.js');
  const b = Buffer.from(glbBuffer);
  const lj = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + lj)), bin0 = 20 + lj + 8, binLen = b.readUInt32LE(20 + lj);
  if ((J.extensionsUsed || []).includes('EXT_meshopt_compression')) throw new Error('el .glb ya está comprimido: los ajustes van antes de comprimir.mjs');
  const gltf = await new Promise((ok, ko) => new GLTFLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', ok, ko));
  gltf.scene.updateMatrixWorld(true);
  const mallas = {}; gltf.scene.traverse(o => { if (o.isMesh) mallas[o.name] = o; });

  // Lectura y escritura de accesores (sin compresión, sin entrelazar)
  const TAM = { 5126: 4, 5125: 4, 5123: 2, 5121: 1 }, NC = { SCALAR: 1, VEC3: 3, VEC4: 4 };
  const leer = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], n = a.count * NC[a.type], off = bin0 + (v.byteOffset || 0) + (a.byteOffset || 0);
    if (v.byteStride && v.byteStride !== TAM[a.componentType] * NC[a.type]) throw new Error('accesor entrelazado');
    const C = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }[a.componentType];
    return C.from(new C(b.buffer.slice(b.byteOffset + off, b.byteOffset + off + n * TAM[a.componentType]))); };
  const partes = [b.subarray(bin0, bin0 + binLen)]; let largo = binLen;
  const anadir = (datos, plantilla, count) => {
    while (largo % 4) { partes.push(Buffer.alloc(1)); largo++; }
    const buf = Buffer.from(datos.buffer, datos.byteOffset, datos.byteLength); partes.push(buf);
    J.bufferViews.push({ buffer: 0, byteOffset: largo, byteLength: buf.length, ...(plantilla.type === 'SCALAR' ? { target: 34963 } : { target: 34962 }) }); largo += buf.length;
    const acc = { ...plantilla, bufferView: J.bufferViews.length - 1, count }; delete acc.byteOffset; delete acc.min; delete acc.max;
    if (plantilla.type === 'VEC3' && plantilla.min) { const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < datos.length; i++) { mn[i % 3] = Math.min(mn[i % 3], datos[i]); mx[i % 3] = Math.max(mx[i % 3], datos[i]); } acc.min = mn; acc.max = mx; }
    J.accessors.push(acc); return J.accessors.length - 1; };
  const nodoMalla = id => { const n = J.nodes.find(x => x.name === id && x.mesh !== undefined); if (!n) throw new Error(`${id}: no está`);
    if (n.translation || n.rotation || n.scale || n.matrix || n.skin === undefined) throw new Error(`${id}: se esperaba una malla con piel y sin transformación`);
    const m = J.meshes[n.mesh]; if (m.primitives.length !== 1 || m.primitives[0].targets) throw new Error(`${id}: una primitiva y sin formas`); return m.primitives[0]; };
  const hechos = new Map();   // lo ya cambiado en este paso (leer() solo ve el bloque binario de entrada)
  const cargar = id => { if (hechos.has(id)) return hechos.get(id); const pr = nodoMalla(id), at = Object.fromEntries(Object.entries(pr.attributes).map(([k, i]) => [k, leer(i)])); return { pr, at, idx: leer(pr.indices) }; };
  const guardar = (id, M) => {
    const { pr, at, idx } = M, n = at.POSITION.length / 3; hechos.set(id, M);
    for (const [k, i] of Object.entries(pr.attributes)) pr.attributes[k] = anadir(at[k], J.accessors[i], n);
    pr.indices = anadir(n > 65535 ? Uint32Array.from(idx) : Uint16Array.from(idx), { ...J.accessors[pr.indices], componentType: n > 65535 ? 5125 : 5123 }, idx.length);
  };
  const informe = {}, informeTapas = { orejas: 0, abanico: 0 };

  // Rótula en la escena (su borde superior, en Y de glTF)
  const rot = mallas.rotula; rot.updateMatrixWorld(true);
  const pR = rot.geometry.attributes.position; let yTop = -Infinity;
  for (let i = 0; i < pR.count; i++) yTop = Math.max(yTop, new THREE.Vector3().fromBufferAttribute(pR, i).applyMatrix4(rot.matrixWorld).y);

  // Corta una malla por la superficie y = h: quedan las partes de un lado (`conservar`: 'arriba' o 'abajo') y el
  // borde se tapa (volumen cerrado). `h` es una altura o una función (x, z) → altura: el corte entre músculo y
  // tendón no es plano (zigzag). Cada triángulo que cruza el corte se parte justo en él (punto de cada arista
  // buscado por bisección), así que los dos lados comparten el borde y ninguno guarda el trozo del otro. Antes
  // se guardaba el triángulo entero en los dos lados, con sus vértices llevados al corte: músculo y tendón
  // pintaban los mismos triángulos y se veían dientes blancos y rojos entremezclados (usuario, 2026-12-04).
  const cortar = (M0, h, conservar, id, tapar = true) => {
    const n0 = M0.at.POSITION.length / 3, arriba = conservar === 'arriba', claves = Object.keys(M0.at);
    const comp = Object.fromEntries(claves.map(k => [k, M0.at[k].length / n0])), X = Object.fromEntries(claves.map(k => [k, Array.from(M0.at[k])]));
    const Hxz = typeof h === 'function' ? h : () => h, PX = X.POSITION;
    const g = i => (PX[3 * i + 1] - Hxz(PX[3 * i], PX[3 * i + 2])) * (arriba ? 1 : -1);   // ≥ 0: se queda
    const posClave = i => `${PX[3 * i].toFixed(6)},${PX[3 * i + 1].toFixed(6)},${PX[3 * i + 2].toFixed(6)}`;
    const enArista = new Map(); let subidos = 0;
    const puntoCorte = (a0, b0) => {
      const [a, b] = posClave(a0) < posClave(b0) ? [a0, b0] : [b0, a0], k = `${posClave(a)}|${posClave(b)}`;
      if (enArista.has(k)) return enArista.get(k);
      const en = (s, c) => PX[3 * a + c] + (PX[3 * b + c] - PX[3 * a + c]) * s, f = s => en(s, 1) - Hxz(en(s, 0), en(s, 2));
      let lo = 0, hi = 1; const fa = f(0);
      for (let it = 0; it < 40; it++) { const m = (lo + hi) / 2; if ((f(m) >= 0) === (fa >= 0)) lo = m; else hi = m; }
      const s = (lo + hi) / 2, nuevo = X.POSITION.length / 3;
      for (const k2 of claves) { const c = comp[k2];
        if (k2 === 'JOINTS_0' || k2 === 'WEIGHTS_0') { const de = s < 0.5 ? a : b; for (let j = 0; j < c; j++) X[k2].push(X[k2][c * de + j]); continue; }
        const v = []; for (let j = 0; j < c; j++) v.push(X[k2][c * a + j] + (X[k2][c * b + j] - X[k2][c * a + j]) * s);
        if (k2 === 'POSITION') v[1] = Hxz(v[0], v[2]);
        if (k2 === 'NORMAL') { const l = Math.hypot(...v) || 1; for (let j = 0; j < 3; j++) v[j] /= l; }
        X[k2].push(...v); }
      subidos++; enArista.set(k, nuevo); return nuevo;
    };
    const nuevos = [];
    for (let t = 0; t < M0.idx.length; t += 3) {
      const tri = [M0.idx[t], M0.idx[t + 1], M0.idx[t + 2]], dentro = tri.map(i => g(i) >= 0);
      if (dentro.every(Boolean)) { nuevos.push(...tri); continue; }
      if (!dentro.some(Boolean)) continue;
      const poli = [];   // Sutherland–Hodgman sobre un triángulo: 3 o 4 vértices, en el mismo sentido
      for (let k = 0; k < 3; k++) { const u = tri[k], w = tri[(k + 1) % 3];
        if (dentro[k]) poli.push(u);
        if (dentro[k] !== dentro[(k + 1) % 3]) poli.push(puntoCorte(u, w)); }
      for (let k = 1; k + 1 < poli.length; k++) nuevos.push(poli[0], poli[k], poli[k + 1]);
    }
    const n = X.POSITION.length / 3, P = Float32Array.from(X.POSITION);
    const A = Object.fromEntries(claves.map(k => [k, new M0.at[k].constructor(X[k])])); A.POSITION = P;
    // Borde (aristas de un solo triángulo, uniendo vértices por posición) → lazos → tapa
    const clave = i => `${P[3 * i].toFixed(6)},${P[3 * i + 1].toFixed(6)},${P[3 * i + 2].toFixed(6)}`, rep = new Map(), canon = i => { const k = clave(i); if (!rep.has(k)) rep.set(k, i); return rep.get(k); };
    const aristas = new Map();
    for (let t = 0; t < nuevos.length; t += 3) for (const [u, v] of [[nuevos[t], nuevos[t + 1]], [nuevos[t + 1], nuevos[t + 2]], [nuevos[t + 2], nuevos[t]]]) {
      const a = canon(u), c = canon(v); if (a === c) continue; const k = a < c ? `${a},${c}` : `${c},${a}`; const e = aristas.get(k); if (e) e.n++; else aristas.set(k, { n: 1, de: a, a: c }); }
    // Lazos del borde, sin fiarse del sentido de cada arista (se recorren por vecinos)
    const vec = new Map(); for (const e of aristas.values()) if (e.n === 1) for (const [u, w] of [[e.de, e.a], [e.a, e.de]]) { if (!vec.has(u)) vec.set(u, []); vec.get(u).push(w); }
    // Por aristas sin usar (un vértice del borde puede tener cuatro vecinas, donde la sección se estrecha)
    const usadas = new Set(), ar = (u, w) => u < w ? `${u},${w}` : `${w},${u}`, lazos = [];
    for (const ini of vec.keys()) for (const pri of vec.get(ini)) {
      if (usadas.has(ar(ini, pri))) continue;
      const l = [ini]; usadas.add(ar(ini, pri)); let v = pri;
      while (v !== ini) { l.push(v); const nx = vec.get(v).find(w => !usadas.has(ar(v, w))); if (nx === undefined) throw new Error(`${id}: un borde del corte no se cierra`); usadas.add(ar(v, nx)); v = nx; }
      if (l.length >= 3) lazos.push(l);
    }
    // Tapa: vértices nuevos (copia del borde, normal hacia fuera de la pieza), en abanico desde su centro
    const ny = arriba ? -1 : 1, extra = { POSITION: [], NORMAL: [], JOINTS_0: [], WEIGHTS_0: [] }; let base = n, tris = 0;
    for (const l of (tapar ? lazos : [])) {
      const pts = l.map(i => [P[3 * i], P[3 * i + 2]]);
      for (const i of l) { extra.POSITION.push(P[3 * i], P[3 * i + 1], P[3 * i + 2]); extra.NORMAL.push(0, ny, 0);
        for (const k of ['JOINTS_0', 'WEIGHTS_0']) extra[k].push(...A[k].slice(4 * i, 4 * i + 4)); }
      const idsL = l.map((_, k) => base + k); base += l.length;
      // Tapa con los propios vértices del borde (triangulación por orejas en el plano XZ): un abanico desde el
      // centro del lazo, en las expansiones finas que rodean la rótula, caía fuera de la lámina y dejaba solapas
      // planas al aire (dientes blancos sobre el músculo; usuario, 2026-12-04). Si el lazo no se puede
      // triangular así (se cruza en planta), abanico desde su centro, como antes.
      const sig = (a, c, d) => (pts[c][0] - pts[a][0]) * (pts[d][1] - pts[a][1]) - (pts[c][1] - pts[a][1]) * (pts[d][0] - pts[a][0]);
      let caras = THREE.ShapeUtils.triangulateShape(pts.map(q => new THREE.Vector2(q[0], q[1])), []);
      if (caras.length !== l.length - 2) caras = null;
      if (caras) { for (const [a, c, d] of caras) { nuevos.push(...((sig(a, c, d) > 0) === arriba ? [idsL[a], idsL[c], idsL[d]] : [idsL[a], idsL[d], idsL[c]])); tris++; } informeTapas.orejas++; continue; }
      informeTapas.abanico++; (informeTapas.conAbanico ??= []).push(id);
      const cx = pts.reduce((a, q) => a + q[0], 0) / pts.length, cz = pts.reduce((a, q) => a + q[1], 0) / pts.length;
      let cerca = 0; pts.forEach((q, k) => { if (Math.hypot(q[0] - cx, q[1] - cz) < Math.hypot(pts[cerca][0] - cx, pts[cerca][1] - cz)) cerca = k; });
      const cy = l.reduce((a, i) => a + P[3 * i + 1], 0) / l.length;
      extra.POSITION.push(cx, cy, cz); extra.NORMAL.push(0, ny, 0);
      for (const k of ['JOINTS_0', 'WEIGHTS_0']) extra[k].push(...A[k].slice(4 * l[cerca], 4 * l[cerca] + 4));
      const centro = base; base++;
      for (let k = 0; k < l.length; k++) { const a = k, c = (k + 1) % l.length;
        const cr = (pts[a][0] - cx) * (pts[c][1] - cz) - (pts[a][1] - cz) * (pts[c][0] - cx);
        nuevos.push(...((cr > 0) === arriba ? [centro, idsL[a], idsL[c]] : [centro, idsL[c], idsL[a]])); tris++; }
    }
    // Compacta: solo los vértices usados
    const fuente = A, mapa = new Int32Array(base).fill(-1), at = {}; let k2 = 0;
    for (const i of nuevos) if (mapa[i] < 0) mapa[i] = k2++;
    for (const [k, arr] of Object.entries(fuente)) { const nc = k === 'POSITION' || k === 'NORMAL' ? 3 : 4, todo = [...arr, ...(extra[k] || [])], out = new arr.constructor(k2 * nc);
      for (let i = 0; i < base; i++) if (mapa[i] >= 0) for (let c = 0; c < nc; c++) out[mapa[i] * nc + c] = todo[i * nc + c];
      at[k] = out; }
    return { M: { pr: M0.pr, at, idx: nuevos.map(i => mapa[i]) }, info: { quitados: n0 - new Set(nuevos.filter(i => i < n0)).size, subidos, lazos: lazos.length, tapa: tris } };
  };

  // 1. Cortes: el cuádriceps, en la base de la rótula; y su tramo final, aparte, como tendón del cuádriceps
  const trozos = [];
  for (const [id, mm] of Object.entries(cortes)) {
    const M = cargar(id), h = yTop + mm / 1000;
    const { M: M1, info } = cortar(M, h, 'arriba', id);
    informe[id] = { corte: +((h - yTop) * 1000).toFixed(1), ...info };
    const mmT = tendon?.[id];
    if (mmT === undefined) { guardar(id, M1); continue; }
    // Unión músculo–tendón en zigzag (usuario, 2026-12-04: «que no sea una línea cortante recta»): la altura del
    // corte sube y baja ZIGZAG.mm alrededor del centro de la sección en una onda suave, con ZIGZAG.dientes lenguas por
    // vuelta (un zigzag de picos salía dentado con esta malla).
    const h0 = yTop + mmT / 1000, P1 = M1.at.POSITION;
    let cx = 0, cz = 0, nc = 0; for (let i = 0; i < P1.length / 3; i++) if (Math.abs(P1[3 * i + 1] - h0) < 0.003) { cx += P1[3 * i]; cz += P1[3 * i + 2]; nc++; }
    cx /= nc || 1; cz /= nc || 1;
    const hT = (x, z) => h0 + ZIGZAG.mm / 1000 * Math.cos(Math.atan2(z - cz, x - cx) * ZIGZAG.dientes);
    const { M: musculo } = cortar(M1, hT, 'arriba', id, false), { M: trozo } = cortar(M1, hT, 'abajo', id, false);
    guardar(id, musculo); trozos.push(trozo);
    informe[id].tendonDesde = mmT;
  }
  // 1a. Lámina prerrotuliana: el tendón del cuádriceps sigue por delante de la rótula hasta el ligamento rotuliano
  // (usuario, 2026-12-04, con un dibujo anatómico de referencia). Z-Anatomy no la dibuja (su recto femoral pasa por
  // dentro de la rótula), así que se hace de la cara anterior de la rótula: sus triángulos que miran hacia delante
  // (normal z > LAMINA.nz), copiados a LAMINA.dentro y LAMINA.fuera mm por fuera y cerrados por el borde (volumen
  // cerrado). Cuelga entera del hueso de la rótula, así que se mueve con ella.
  if (trozos.length && lamina) {
    const g = rot.geometry, pos = g.attributes.position, ix = g.index, V = [];
    for (let i = 0; i < pos.count; i++) V.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(rot.matrixWorld));
    const clave = v => `${v.x.toFixed(6)},${v.y.toFixed(6)},${v.z.toFixed(6)}`, rep = new Map(), canon = i => { const k = clave(V[i]); if (!rep.has(k)) rep.set(k, i); return rep.get(k); };
    const caras = [];
    for (let f = 0; f < ix.count; f += 3) { const t = [canon(ix.getX(f)), canon(ix.getX(f + 1)), canon(ix.getX(f + 2))]; if (new Set(t).size < 3) continue;
      const n = new THREE.Triangle(V[t[0]], V[t[1]], V[t[2]]).getNormal(new THREE.Vector3()); if (n.z > LAMINA.nz) caras.push(t); }
    const normal = new Map();
    for (const t of caras) { const n = new THREE.Triangle(V[t[0]], V[t[1]], V[t[2]]).getNormal(new THREE.Vector3()).multiplyScalar(new THREE.Triangle(V[t[0]], V[t[1]], V[t[2]]).getArea());
      for (const i of t) normal.set(i, (normal.get(i) || new THREE.Vector3()).add(n)); }
    const verts = [...normal.keys()], id = new Map(verts.map((v, k) => [v, k])), nV = verts.length;
    const skin = J.skins[J.nodes.find(x => x.name === Object.keys(cortes)[0] && x.mesh !== undefined).skin], jr = skin.joints.findIndex(j => J.nodes[j].name === 'seg_rotula');
    if (jr < 0) throw new Error('lámina: no hay hueso seg_rotula en la piel');
    const C = trozos[0].at;
    const pos2 = [], nor = [], idx2 = [];
    for (const capa of [LAMINA.fuera, LAMINA.dentro]) for (const v of verts) { const n = normal.get(v).clone().normalize(); const p = V[v].clone().addScaledVector(n, capa / 1000);
      pos2.push(p.x, p.y, p.z); const s = capa === LAMINA.fuera ? 1 : -1; nor.push(n.x * s, n.y * s, n.z * s); }
    for (const [a, b, c] of caras) { idx2.push(id.get(a), id.get(b), id.get(c)); idx2.push(nV + id.get(a), nV + id.get(c), nV + id.get(b)); }
    // Borde: aristas de una sola cara elegida → una pared entre las dos copias
    const usos = new Map(); for (const t of caras) for (const [u, w] of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]) { const k = u < w ? `${u},${w}` : `${w},${u}`; const e = usos.get(k); if (e) e.n++; else usos.set(k, { n: 1, u, w }); }
    let paredes = 0;
    for (const { n, u, w } of usos.values()) { if (n !== 1) continue;
      const q = [id.get(w), id.get(u), nV + id.get(u), nV + id.get(w)].map(k => [pos2[3 * k], pos2[3 * k + 1], pos2[3 * k + 2]]);
      const nn = new THREE.Triangle(new THREE.Vector3(...q[0]), new THREE.Vector3(...q[1]), new THREE.Vector3(...q[2])).getNormal(new THREE.Vector3());
      const base = pos2.length / 3; for (const p of q) { pos2.push(...p); nor.push(nn.x, nn.y, nn.z); }
      idx2.push(base, base + 1, base + 2, base, base + 2, base + 3); paredes++; }
    const nT = pos2.length / 3, J0 = new C.JOINTS_0.constructor(nT * 4), W0 = new C.WEIGHTS_0.constructor(nT * 4), uno = C.WEIGHTS_0 instanceof Float32Array ? 1 : C.WEIGHTS_0 instanceof Uint16Array ? 65535 : 255;
    for (let i = 0; i < nT; i++) { J0[4 * i] = jr; W0[4 * i] = uno; }
    trozos.push({ at: { POSITION: Float32Array.from(pos2), NORMAL: Float32Array.from(nor), JOINTS_0: J0, WEIGHTS_0: W0 }, idx: idx2 });
    informe.lamina = { caras: caras.length, paredes };
  }
  if (trozos.length) {
    // Una pieza nueva con los cuatro trozos (cada uno, un volumen cerrado), con piel como los músculos
    const at = {}, idx = []; let base = 0;
    for (const k of Object.keys(trozos[0].at)) { const C = trozos[0].at[k].constructor, todo = new C(trozos.reduce((a, t) => a + t.at[k].length, 0)); let o = 0; for (const t of trozos) { todo.set(t.at[k], o); o += t.at[k].length; } at[k] = todo; }
    for (const t of trozos) { for (const i of t.idx) idx.push(i + base); base += t.at.POSITION.length / 3; }
    const molde = nodoMalla(Object.keys(cortes)[0]), nodoMolde = J.nodes.find(x => x.name === Object.keys(cortes)[0] && x.mesh !== undefined);
    const pr = { attributes: { ...molde.attributes }, indices: molde.indices, ...(molde.material !== undefined ? { material: molde.material } : {}), ...(molde.mode !== undefined ? { mode: molde.mode } : {}) };
    J.meshes.push({ name: TENDON_ID, primitives: [pr] });
    J.nodes.push({ name: TENDON_ID, mesh: J.meshes.length - 1, skin: nodoMolde.skin });
    const padre = J.nodes.find(x => (x.children || []).includes(J.nodes.indexOf(nodoMolde)));
    if (padre) padre.children.push(J.nodes.length - 1); else J.scenes[J.scene || 0].nodes.push(J.nodes.length - 1);
    guardar(TENDON_ID, { pr, at, idx });
    informe[TENDON_ID] = { vertices: base, triangulos: idx.length / 3 };
  }

  // 1b. Ligamento rotuliano: Z-Anatomy lo trae unido al recto femoral y el paso 4 de exportar.py lo separa con un
  // corte plano en el vértice de la rótula, más ancho que ese vértice: arriba parecía cortado, con las esquinas al
  // aire (usuario, 2026-12-04). Su tramo de arriba (LIGAMENTO_MM) se estira hacia arriba hasta la cara de abajo de la
  // rótula, del todo arriba y nada al final del tramo; lo que entre en el hueso lo saca el paso 2.
  if (ligamento) {
    const id = 'ligamento_rotuliano', M = cargar(id), P = M.at.POSITION, n = P.length / 3;
    let lTop = -Infinity; for (let i = 0; i < n; i++) lTop = Math.max(lTop, P[3 * i + 1]);
    const B = LIGAMENTO_MM / 1000, arriba_ = [];
    for (let i = 0; i < n; i++) if (lTop - P[3 * i + 1] < 0.001) arriba_.push(i);
    const cx = arriba_.reduce((a, i) => a + P[3 * i], 0) / arriba_.length, cz = arriba_.reduce((a, i) => a + P[3 * i + 2], 0) / arriba_.length;
    rot.material.side = THREE.DoubleSide;
    const rc = new THREE.Raycaster(), sube = new THREE.Vector3(0, 1, 0), cache = new Map();
    // Hueco entre el corte y la rótula encima de (x, z); sin rótula encima, el del punto más cercano hacia el centro
    const hueco = (x, z) => { const k = `${Math.round(x * 2000)},${Math.round(z * 2000)}`; if (cache.has(k)) return cache.get(k); let g = 0;
      for (let paso = 0; paso <= 25; paso++) { const f = Math.min(1, paso / 25), px = x + (cx - x) * f, pz = z + (cz - z) * f;
        rc.set(new THREE.Vector3(px, lTop, pz), sube); const hit = rc.intersectObject(rot)[0];
        // Si el primer corte es de salida (normal hacia arriba), el punto ya está dentro de la rótula: no se sube
        if (hit) { const nUp = hit.face.normal.clone().transformDirection(rot.matrixWorld).y; g = nUp > 0 ? 0 : Math.min(B, hit.point.y - lTop); break; } }
      cache.set(k, g); return g; };
    let movidos = 0, max = 0;
    for (let i = 0; i < n; i++) { const d = lTop - P[3 * i + 1]; if (d >= B) continue;
      const g = hueco(P[3 * i], P[3 * i + 2]) * (1 - d / B); if (g <= 0) continue;
      P[3 * i + 1] += g; movidos++; max = Math.max(max, g * 1000); }
    guardar(id, M);
    informe[id] = { estirados: movidos, estiradoMm: +max.toFixed(1) };
  }

  // 2. Músculos fuera del hueso (en reposo; los huesos, con su transformación de la escena)
  if (fuera) {
    const tris = []; const rej = new Map();
    for (const hid of HUESOS) { const m = mallas[hid]; m.updateMatrixWorld(true); const p = m.geometry.attributes.position, ix = m.geometry.index;
      const V = Array.from({ length: p.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld));
      for (let f = 0; f < ix.count; f += 3) { const t = new THREE.Triangle(V[ix.getX(f)], V[ix.getX(f + 1)], V[ix.getX(f + 2)]); if (t.getArea() < 1e-12) continue;
        const e = { t, n: t.getNormal(new THREE.Vector3()), h: hid }; tris.push(e);
        const bb = new THREE.Box3().setFromPoints([t.a, t.b, t.c]);
        for (let x = Math.floor(bb.min.x / 0.005); x <= Math.floor(bb.max.x / 0.005); x++) for (let y = Math.floor(bb.min.y / 0.005); y <= Math.floor(bb.max.y / 0.005); y++) for (let z = Math.floor(bb.min.z / 0.005); z <= Math.floor(bb.max.z / 0.005); z++) { const k = `${x},${y},${z}`; if (!rej.has(k)) rej.set(k, []); rej.get(k).push(e); } } }
    // Dentro: paridad de cortes de un rayo +X con los triángulos de ese hueso
    const ray = new THREE.Ray(), q = new THREE.Vector3(), DIRS = [[1, 0.0001, 0.0002], [-0.0003, 1, 0.0001], [0.0002, -0.0001, 1]].map(d => new THREE.Vector3(...d).normalize()), SALIDAS = [...DIRS, ...DIRS.map(d => d.clone().negate())];
    const porHueso = Object.fromEntries(HUESOS.map(h => [h, tris.filter(e => e.h === h)]));
    const cajas = Object.fromEntries(HUESOS.map(h => [h, new THREE.Box3().setFromObject(mallas[h])]));
    // Los cortes del recorte (paso 3: arriba del fémur, abajo de tibia y peroné) cortan músculo y hueso en el mismo
    // plano: en él no hay «dentro» que valga, y sacar el vértice lo llevaría fuera del recorte.
    const enCorte = (v, h) => (h === 'femur' && v.y > cajas[h].max.y - 0.002) || ((h === 'tibia' || h === 'perone') && v.y < cajas[h].min.y + 0.002);
    const dentroDe = (v, h) => { if (!cajas[h].containsPoint(v) || enCorte(v, h)) return false; let votos = 0;   // tres rayos y mayoría: uno solo se equivoca al rozar una arista
      for (const d of DIRS) { ray.set(v, d); let c = 0; for (const e of porHueso[h]) if (ray.intersectTriangle(e.t.a, e.t.b, e.t.c, false, q)) c++; votos += c % 2; }
      return votos >= 2; };
    const cercano = (v, solo) => { let mejor = null, d0 = 0.02; const c = [v.x, v.y, v.z].map(x => Math.floor(x / 0.005));
      for (let dx = -4; dx <= 4; dx++) for (let dy = -4; dy <= 4; dy++) for (let dz = -4; dz <= 4; dz++) for (const e of rej.get(`${c[0] + dx},${c[1] + dy},${c[2] + dz}`) || []) { if (solo && e.h !== solo) continue; e.t.closestPointToPoint(v, q); const d = q.distanceTo(v); if (d < d0) { d0 = d; mejor = { p: q.clone(), n: e.n, h: e.h }; } }
      return mejor; };
    const musculos = MODELOS_3D.rodilla.piezas.filter(p => p.tipo === 'musculo' || p.tipo === 'tendon').map(p => p.id);
    for (const id of musculos) {
      const M = cargar(id), P = M.at.POSITION, n = P.length / 3, v = new THREE.Vector3(); let movidos = 0, dentro = 0, maxmm = 0, rescatados = 0;
      for (let i = 0; i < n; i++) {
        v.set(P[3 * i], P[3 * i + 1], P[3 * i + 2]);
        for (let vuelta = 0; vuelta < 6; vuelta++) {
          const en = HUESOS.find(h => dentroDe(v, h)), c = cercano(v, en); if (!c) break;
          const d = v.clone().sub(c.p).dot(c.n), metido = !!en;
          if (!metido && d >= FUERA_MM / 1000 - 1e-6) break;
          if (!metido && v.distanceTo(c.p) >= FUERA_MM / 1000 - 1e-6) break;
          if (vuelta === 0 && metido) dentro++;
          // La normal del triángulo debería mirar fuera; si alguno de Z-Anatomy mira dentro, al otro lado.
          let destino = c.p.clone().addScaledVector(c.n, FUERA_MM / 1000);
          if (dentroDe(destino, c.h)) destino = c.p.clone().addScaledVector(c.n, -FUERA_MM / 1000);
          maxmm = Math.max(maxmm, destino.distanceTo(v) * 1000); v.copy(destino);
        }
        // Si aún queda dentro (normales raras, partes finas del hueso), sale por el camino más corto de seis rayos.
        const resto = HUESOS.find(h => dentroDe(v, h));
        if (resto) { let mejor = null;
          for (const d of SALIDAS) { ray.set(v, d); let t = Infinity; for (const e of porHueso[resto]) if (ray.intersectTriangle(e.t.a, e.t.b, e.t.c, false, q)) t = Math.min(t, q.distanceTo(v)); if (t < (mejor?.t ?? Infinity)) mejor = { d, t }; }
          if (mejor) { v.addScaledVector(mejor.d, mejor.t + FUERA_MM / 1000); maxmm = Math.max(maxmm, (mejor.t + FUERA_MM / 1000) * 1000); rescatados++; } }
        if (v.x !== P[3 * i] || v.y !== P[3 * i + 1] || v.z !== P[3 * i + 2]) { P[3 * i] = v.x; P[3 * i + 1] = v.y; P[3 * i + 2] = v.z; movidos++; }
      }
      if (movidos) guardar(id, M);
      informe[id] = { ...(informe[id] || {}), dentroHueso: dentro, movidos, rescatados, maxMm: +maxmm.toFixed(1) };
    }
  }

  // 3. Vasos y nervios con los pesos suavizados a lo largo del tubo (usuario, 2026-12-04: la arteria geniculada
  // inferior lateral, a 122°, se abría como una cinta ancha). Donde un tubo fino cruza el eje de la flexión, sus
  // pesos cambian en pocos milímetros, y los vértices de un mismo corte del tubo giraban ángulos distintos: el
  // tubo se abría en abanico. Cada vértice toma la media gaussiana (VASOS_SIGMA) de los pesos de su pieza, así
  // cada corte gira entero y el giro se reparte a lo largo de unos centímetros. Las piezas rígidas no se tocan.
  if (vasos) {
    const ids = MODELOS_3D.rodilla.piezas.filter(p => ['arteria', 'vena', 'nervio'].includes(p.tipo)).map(p => p.id);
    const sg = VASOS_SIGMA / 1000, corte = 3 * sg;
    for (const id of ids) {
      const n0 = J.nodes.find(x => x.name === id && x.mesh !== undefined);
      if (!n0 || n0.skin === undefined || n0.translation || n0.rotation || n0.scale || n0.matrix) continue;
      const M = cargar(id), P = M.at.POSITION, Jt = M.at.JOINTS_0, Wt = M.at.WEIGHTS_0, n = P.length / 3;
      const uno = Wt instanceof Float32Array ? 1 : Wt instanceof Uint16Array ? 65535 : 255;
      // En la cadena fémur → intermedios → tibia (exportar.py, en_cadena): se promedian la fracción de tibia (s) y
      // el peso de la rótula (r), no los pesos sueltos, que mezclarían fémur y tibia y hundirían el tubo hacia el eje.
      const nombres = J.skins[n0.skin].joints.map(j => J.nodes[j].name.replace(/^seg_/, ''));
      const FR = { femur: 0, medio_25: 0.25, medio_50: 0.5, medio_75: 0.75, tibia: 1 }, CAD = ['femur', 'medio_25', 'medio_50', 'medio_75', 'tibia'];
      if (!CAD.every(c => nombres.includes(c)) || !nombres.includes('rotula')) throw new Error('vasos: la piel no tiene la cadena de huesos');
      const sV = new Float64Array(n), rV = new Float64Array(n);
      for (let i = 0; i < n; i++) { let r = 0, ft = 0, st = 0;
        for (let c = 0; c < 4; c++) { const w = Wt[4 * i + c] / uno, nm = nombres[Jt[4 * i + c]]; if (nm === 'rotula') r += w; else if (nm in FR) { ft += w; st += w * FR[nm]; } }
        rV[i] = r; sV[i] = ft > 0 ? st / ft : 0; }
      const rej = new Map(), celda = i => [0, 1, 2].map(c => Math.floor(P[3 * i + c] / corte));
      for (let i = 0; i < n; i++) { const k = celda(i).join(); if (!rej.has(k)) rej.set(k, []); rej.get(k).push(i); }
      const J2 = new Jt.constructor(n * 4), W2 = new Wt.constructor(n * 4); let cambio = 0;
      for (let i = 0; i < n; i++) {
        let tot = 0, ss = 0, rr = 0; const c = celda(i);
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (const k of rej.get(`${c[0] + dx},${c[1] + dy},${c[2] + dz}`) || []) {
          const d2 = (P[3 * i] - P[3 * k]) ** 2 + (P[3 * i + 1] - P[3 * k + 1]) ** 2 + (P[3 * i + 2] - P[3 * k + 2]) ** 2; if (d2 > corte * corte) continue;
          const g = Math.exp(-d2 / (2 * sg * sg)); tot += g; ss += g * sV[k]; rr += g * rV[k]; }
        const sN = ss / tot, rN = rr / tot; cambio = Math.max(cambio, Math.abs(sN - sV[i]));
        const x = sN * 4, k = Math.min(Math.floor(x), 3), f = x - k, pesos = [[CAD[k], (1 - rN) * (1 - f)], [CAD[k + 1], (1 - rN) * f], ['rotula', rN]].filter(([, w]) => w > 1e-4);
        let resto = uno;
        pesos.forEach(([nm, w], q) => { const v = q === pesos.length - 1 ? resto : Math.round(w * uno); J2[4 * i + q] = nombres.indexOf(nm); W2[4 * i + q] = v; resto -= v; });
      }
      M.at.JOINTS_0 = J2; M.at.WEIGHTS_0 = W2; guardar(id, M);
      informe[id] = { ...(informe[id] || {}), pesosSuavizados: n, cambioTibiaMax: +cambio.toFixed(2) };
    }
  }

  // 4. Gemelos fuera del menisco (usuario, 2026-12-04: el gemelo medial «se incrusta con el menisco» a partir de
  // cierta flexión). El menisco va rígido con la tibia; el gemelo, junto a la interlínea, con pesos que mezclan fémur
  // y tibia: al flexionar gira menos que ella y el cuerno posterior del menisco lo atraviesa. Cada vértice del gemelo
  // que el menisco atravesaría a algún ángulo de GEMELOS_ANGULOS (y no ya en reposo, como lo deja Z-Anatomy) toma la
  // menor fracción de tibia que lo deja fuera a todos; el aumento se reparte por el músculo con una caída gaussiana
  // (GEMELOS_SIGMA) que nunca rebaja el del vértice que lo necesita. Poses como el visor (lib/movimiento3d.js).
  if (gemelos && Object.keys(gemelos).length) {
    const { poseHuesos } = await import(REPO + 'lib/movimiento3d.js');
    const { MOVIMIENTOS_3D } = await import(REPO + 'data/movimientos3d.js');
    const PUNTOS = JSON.parse(readFileSync(REPO + 'modelos/rodilla-puntos.json', 'utf8'));
    const LISTA = MOVIMIENTOS_3D.rodilla, FLEX = LISTA.find(m => m.id === 'flexion');
    const ea = PUNTOS.epicondilo_femoral_lateral, eb = PUNTOS.epicondilo_femoral_medial, PIV = new THREE.Vector3((ea[0] + eb[0]) / 2, (ea[1] + eb[1]) / 2, (ea[2] + eb[2]) / 2);
    const matrizGiros = giros => { const m = new THREE.Matrix4();
      for (const g of giros || []) { if (g.desplazar) { m.premultiply(new THREE.Matrix4().makeTranslation(...g.desplazar)); continue; }
        const t = new THREE.Matrix4().makeTranslation(...g.pivote), r = new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(...g.eje).normalize(), THREE.MathUtils.degToRad(g.grados));
        m.premultiply(t.multiply(r).multiply(new THREE.Matrix4().makeTranslation(-g.pivote[0], -g.pivote[1], -g.pivote[2]))); }
      return m; };
    const fraccion = (g, f) => { const q = new THREE.Quaternion().setFromRotationMatrix(g), d = PIV.clone().applyMatrix4(g).sub(PIV), qf = new THREE.Quaternion().slerp(q, f);
      return new THREE.Matrix4().makeTranslation(PIV.x + f * d.x, PIV.y + f * d.y, PIV.z + f * d.z).multiply(new THREE.Matrix4().makeRotationFromQuaternion(qf)).multiply(new THREE.Matrix4().makeTranslation(-PIV.x, -PIV.y, -PIV.z)); };
    const CAD = ['femur', 'medio_25', 'medio_50', 'medio_75', 'tibia'];
    const poses = GEMELOS_ANGULOS.map(a => { const g = poseHuesos(FLEX, a, PUNTOS, LISTA), gT = matrizGiros(g.tibia), M = { femur: new THREE.Matrix4(), tibia: gT, rotula: matrizGiros(g.rotula), medio_25: fraccion(gT, .25), medio_50: fraccion(gT, .5), medio_75: fraccion(gT, .75) };
      return { M, invT: gT.clone().invert() }; });
    const mezcla = (M, s, r) => { const x = Math.min(s, 1) * 4, k = Math.min(Math.floor(x), 3), f = x - k, B = new THREE.Matrix4().set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
      for (const [nm, w] of [[CAD[k], (1 - r) * (1 - f)], [CAD[k + 1], (1 - r) * f], ['rotula', r]]) if (w) for (let e = 0; e < 16; e++) B.elements[e] += w * M[nm].elements[e];
      return B; };
    const ray = new THREE.Raycaster(), dir = new THREE.Vector3(0.31, 0.93, 0.19).normalize();
    // Pesos en la cadena (s: fracción de tibia; r: peso de la rótula) de una pieza con piel, y su reescritura
    const leerCadena = id => { const n0 = J.nodes.find(x => x.name === id && x.mesh !== undefined), M0 = cargar(id), Jt = M0.at.JOINTS_0, Wt = M0.at.WEIGHTS_0, n = M0.at.POSITION.length / 3;
      const uno = Wt instanceof Float32Array ? 1 : Wt instanceof Uint16Array ? 65535 : 255, FR = { femur: 0, medio_25: 0.25, medio_50: 0.5, medio_75: 0.75, tibia: 1 };
      const nombres = J.skins[n0.skin].joints.map(j => J.nodes[j].name.replace(/^seg_/, ''));
      const sV = new Float64Array(n), rV = new Float64Array(n), libre = new Uint8Array(n);
      for (let i = 0; i < n; i++) { let r = 0, ft = 0, st = 0, otro = 0;
        for (let c = 0; c < 4; c++) { const w = Wt[4 * i + c] / uno, nm = nombres[Jt[4 * i + c]]; if (!w) continue; if (nm === 'rotula') r += w; else if (nm in FR) { ft += w; st += w * FR[nm]; } else otro += w; }
        rV[i] = r; sV[i] = ft > 0 ? st / ft : 0; libre[i] = otro > 0 ? 0 : 1; }
      return { M0, P: M0.at.POSITION, n, uno, nombres, sV, rV, libre }; };
    const escribirCadena = (id, C, sN) => { const { M0, n, uno, nombres, sV, rV } = C, Jt = M0.at.JOINTS_0, Wt = M0.at.WEIGHTS_0, J2 = new Jt.constructor(n * 4), W2 = new Wt.constructor(n * 4);
      for (let i = 0; i < n; i++) {
        if (sN[i] === sV[i]) { for (let c = 0; c < 4; c++) { J2[4 * i + c] = Jt[4 * i + c]; W2[4 * i + c] = Wt[4 * i + c]; } continue; }
        const x = sN[i] * 4, k = Math.min(Math.floor(x), 3), f = x - k, pesos = [[CAD[k], (1 - rV[i]) * (1 - f)], [CAD[k + 1], (1 - rV[i]) * f], ['rotula', rV[i]]].filter(([, w]) => w > 1e-4);
        let resto = uno;
        pesos.forEach(([nm, w], q) => { const val = q === pesos.length - 1 ? resto : Math.round(w * uno); J2[4 * i + q] = nombres.indexOf(nm); W2[4 * i + q] = val; resto -= val; });
      }
      M0.at.JOINTS_0 = J2; M0.at.WEIGHTS_0 = W2; guardar(id, M0); };
    // 4a. Cuánto más de tibia necesita cada vértice de cada gemelo
    const fuentes = [], necesita = {}, atraviesaMenisco = {};   // [x, y, z, subida]; por gemelo, la subida que necesita cada vértice
    for (const [id, idMen] of Object.entries(gemelos)) {
      const men = mallas[idMen]; if (!men) throw new Error(`gemelos: no está ${idMen}`);
      if (men.isSkinnedMesh || men.parent?.name !== 'seg_tibia') throw new Error(`gemelos: ${idMen} tenía que ir rígido con la tibia`);
      const mg = men.geometry.clone().applyMatrix4(men.matrixWorld); mg.computeBoundingBox();
      const menM = new THREE.Mesh(mg, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); menM.updateMatrixWorld();
      const dentro0 = v => { if (!mg.boundingBox.containsPoint(v)) return false; ray.set(v, dir); return ray.intersectObject(menM).length % 2 === 1; };
      // Con GEMELOS_MARGEN mm de holgura (el punto y seis más a esa distancia), para que la compresión del .glb no lo devuelva al borde
      const caja = mg.boundingBox.clone().expandByScalar(GEMELOS_MARGEN / 1000), OFS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(d => new THREE.Vector3(...d).multiplyScalar(GEMELOS_MARGEN / 1000)), w0 = new THREE.Vector3();
      const dentro = v => caja.containsPoint(v) && (dentro0(v) || OFS.some(d => dentro0(w0.copy(v).add(d))));
      const C = leerCadena(id), { P, n, sV, rV } = C;
      const cerca = mg.boundingBox.clone().expandByScalar(0.03), v = new THREE.Vector3(); let necesitan = 0, sinArreglo = 0;
      const atraviesa = (i, s) => poses.some(({ M, invT }) => dentro(v.set(P[3 * i], P[3 * i + 1], P[3 * i + 2]).applyMatrix4(mezcla(M, s, rV[i])).applyMatrix4(invT)));
      for (let i = 0; i < n; i++) {
        const v0 = new THREE.Vector3(P[3 * i], P[3 * i + 1], P[3 * i + 2]);
        if (!cerca.containsPoint(v0) || dentro(v0) || !atraviesa(i, sV[i])) continue;   // lo que ya toca el menisco en reposo no se arregla con pesos
        necesitan++; let s = sV[i];
        while (s < 1 && atraviesa(i, s)) s = Math.min(1, s + 0.025);
        if (atraviesa(i, s)) { sinArreglo++; continue; }
        fuentes.push([P[3 * i], P[3 * i + 1], P[3 * i + 2], s - sV[i]]); (necesita[id] ||= new Float64Array(n))[i] = s - sV[i];
      }
      atraviesaMenisco[id] = atraviesa;
      informe[id] = { ...(informe[id] || {}), fueraDelMenisco: { necesitan, sinArreglo } };
    }
    // 4b. El aumento, como un campo en el espacio (la mayor subida de las fuentes con caída gaussiana, GEMELOS_SIGMA), a
    // todo lo que tiene piel por ahí: el gemelo, los músculos de al lado (también los tendones con formas intermedias,
    // que envolventes.mjs recalcula con los pesos nuevos) y las capas de encima (fascias, piel, cápsula, vasos), para
    // que no se separen; los huesos y lo rígido no tienen piel y no cambian, y los ligamentos (tubos en el movimiento)
    // y la geniculada media (dentro de la cápsula) se quedan. Opción B del usuario (2026-12-04; docs/entrena-3d.md,
    // «Gemelo y menisco»): sin los isquiotibiales, la fascia se iba con el campo y el semimembranoso, el
    // semitendinoso y el grácil asomaban por ella en la cara medial del muslo; con sigma 10 mm el campo cambiaba
    // de golpe y el semimembranoso hacía el codo; con 20 mm la piel lineal ya reparte el doblez (a 60°, 31 triángulos
    // vueltos frente a 62 sin el campo), aunque sus formas de «flexion» dejan de mejorarla y quedan vacías.
    const sg = GEMELOS_SIGMA / 1000, campo = (x, y, z) => { let d = 0; for (const [a, b, c, u] of fuentes) { const d2 = (x - a) ** 2 + (y - b) ** 2 + (z - c) ** 2; if (d2 < 9 * sg * sg) d = Math.max(d, u * Math.exp(-d2 / (2 * sg * sg))); } return d; };
    // 4c. El campo nunca mete en el fémur lo que no estaba dentro (usuario, 2026-12-04: el fémur atravesaba el
    // plantar y el origen del gemelo lateral, que nacen en él y con más tibia se iban con la pierna). Cada vértice
    // tocado baja su subida hasta la mayor que no lo deja dentro del fémur a ningún ángulo al
    // que antes estaba fuera.
    const fem = mallas.femur; if (!fem || fem.isSkinnedMesh) throw new Error('gemelos: el fémur tenía que ir rígido');
    const fg = fem.geometry.clone().applyMatrix4(fem.matrixWorld); fg.computeBoundingBox();
    const femM = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); femM.updateMatrixWorld();
    // Sin margen: el paso 3 deja lo que tocaba el hueso a FUERA_MM de él, y con holgura todo eso contaría como ya dentro
    const fv = new THREE.Vector3();
    const enFemur = q => { if (!fg.boundingBox.containsPoint(q)) return false; ray.set(q, dir); return ray.intersectObject(femM).length % 2 === 1; };
    // Ángulos (bits) a los que el vértice queda dentro del fémur con fracción de tibia s
    const cruzaFemur = (P, i, s, r) => poses.reduce((b, { M }, k) => b | (enFemur(fv.set(P[3 * i], P[3 * i + 1], P[3 * i + 2]).applyMatrix4(mezcla(M, s, r))) ? 1 << k : 0), 0);
    const fCerca = fg.boundingBox.clone().expandByScalar(0.06);
    // Lo que hay que frenar se reparte también como campo (GEMELOS_SIGMA_FRENO, el mayor freno de las fuentes con
    // caída gaussiana, de todas las piezas): frenar vértice a vértice dejaba saltos de peso dentro del grosor de
    // nervios y vasos y devolvía el codo al semimembranoso. En el vértice que lo necesita, el freno es al menos el suyo,
    // y nunca deja a un vértice del gemelo por debajo de lo que necesita para librar el menisco (4a) ni lo devuelve a él.
    // Desde 2026-12-04 (usuario: «parte del plantar queda por dentro del hueso»), el freno también quita peso de
    // tibia que ya traía el vértice: se busca, de la fracción de tibia que tendría (la suya más el campo) hacia el
    // fémur puro, la mayor con la que no entra en el fémur a ningún ángulo de GEMELOS_ANGULOS (en reposo, con
    // fémur puro, está donde lo deja el paso 3); así el plantar, el gemelo lateral y el semimembranoso dejan de
    // colarse en el cóndilo al final de la flexión, con o sin el campo.
    const piezasCampo = [], frenos = [];
    if (fuentes.length) for (const p of MODELOS_3D.rodilla.piezas) {
      const n0 = J.nodes.find(x => x.name === p.id && x.mesh !== undefined);
      if (!n0 || n0.skin === undefined || n0.translation || n0.rotation || n0.scale || n0.matrix || ['hueso', 'ligamento'].includes(p.tipo) || p.id === 'geniculada_media') continue;   // los ligamentos (tubos en el movimiento) y lo de dentro de la cápsula
      const C = leerCadena(p.id), { P, n, sV, rV, libre } = C, d0V = new Float64Array(n); let frenados = 0;
      for (let i = 0; i < n; i++) { if (!libre[i]) continue; const d0 = campo(P[3 * i], P[3 * i + 1], P[3 * i + 2]); d0V[i] = d0 > 1e-3 ? d0 : 0;
        const meta = Math.min(1, sV[i] + d0V[i]);
        if (meta <= 1e-3 || !fCerca.containsPoint(fv.set(P[3 * i], P[3 * i + 1], P[3 * i + 2]))) continue;
        const antes = cruzaFemur(P, i, 0, rV[i]); if (!(cruzaFemur(P, i, meta, rV[i]) & ~antes)) continue;   // ningún ángulo nuevo dentro del fémur
        let t = meta; while (t > 1e-3 && (cruzaFemur(P, i, t, rV[i]) & ~antes)) t = Math.max(0, t - 0.025);
        frenados++; frenos.push([P[3 * i], P[3 * i + 1], P[3 * i + 2], meta - t]); }
      piezasCampo.push({ p, C, d0V, frenados });
    }
    const sf = GEMELOS_SIGMA_FRENO / 1000, freno = (x, y, z) => { let d = 0; for (const [a, b, c, u] of frenos) { const d2 = (x - a) ** 2 + (y - b) ** 2 + (z - c) ** 2; if (d2 < 9 * sf * sf) d = Math.max(d, u * Math.exp(-d2 / (2 * sf * sf))); } return d; };
    for (const { p, C, d0V, frenados } of piezasCampo) {
      const { P, n, sV, libre } = C, sN = Float64Array.from(sV); let tocados = 0, maxSubida = 0, maxBajada = 0;
      const nec = necesita[p.id], atr = atraviesaMenisco[p.id]; const dV = new Float64Array(n);
      for (let i = 0; i < n; i++) { if (!libre[i]) continue; const f = freno(P[3 * i], P[3 * i + 1], P[3 * i + 2]); if (!d0V[i] && f <= 1e-3) continue;
        let d = Math.max(d0V[i] - f, nec?.[i] || 0, -sV[i]);
        if (atr) while (d < d0V[i] && atr(i, Math.min(1, Math.max(0, sV[i] + d)))) d = Math.min(d0V[i], d + 0.025);
        dV[i] = d; }
      // En vasos y nervios, el cambio se promedia en su grosor (TUBO_SIGMA), para que el tubo gire entero como en el paso 3
      if (['arteria', 'vena', 'nervio'].includes(p.tipo)) { const st = TUBO_SIGMA / 1000, dS = new Float64Array(n);
        for (let i = 0; i < n; i++) { if (!libre[i]) continue; let sw = 0, sd = 0;
          for (let j = 0; j < n; j++) { if (!libre[j]) continue; const d2 = (P[3 * i] - P[3 * j]) ** 2 + (P[3 * i + 1] - P[3 * j + 1]) ** 2 + (P[3 * i + 2] - P[3 * j + 2]) ** 2; if (d2 > 9 * st * st) continue; const w = Math.exp(-d2 / (2 * st * st)); sw += w; sd += w * dV[j]; }
          dS[i] = sw ? sd / sw : 0; }
        dV.set(dS); }
      for (let i = 0; i < n; i++) { const d = dV[i]; if (Math.abs(d) <= 1e-3) continue;
        sN[i] = Math.min(1, Math.max(0, sV[i] + d)); tocados++; maxSubida = Math.max(maxSubida, d); maxBajada = Math.max(maxBajada, -d); }
      // Comprobación final (fuera de vasos y nervios, que giran enteros): el cruce con el fémur no crece de forma
      // ordenada con el peso, y repartir la bajada metía en el cóndilo a vecinos que no entraban; a esos se les
      // busca la fracción más cercana a la que les tocaba con la que no entran (ni en el menisco, en los gemelos).
      let corregidos = 0;
      if (!['arteria', 'vena', 'nervio'].includes(p.tipo)) for (let i = 0; i < n; i++) {
        if (!libre[i] || sN[i] <= 1e-3 || !fCerca.containsPoint(fv.set(P[3 * i], P[3 * i + 1], P[3 * i + 2]))) continue;
        const rr = C.rV[i], antes = cruzaFemur(P, i, 0, rr), mal = t => (cruzaFemur(P, i, t, rr) & ~antes) || (atr && atr(i, t));
        if (!mal(sN[i])) continue;
        let mejor = null;
        for (let k = 1; k <= 40 && mejor === null; k++) for (const t of [sN[i] - 0.025 * k, sN[i] + 0.025 * k]) if (t >= 0 && t <= 1 && !mal(t)) { mejor = t; break; }
        if (mejor !== null) { sN[i] = mejor; corregidos++; if (Math.abs(sN[i] - sV[i]) > 1e-3 && !dV[i]) tocados++; }
      }
      if (!tocados && !corregidos) continue;
      escribirCadena(p.id, C, sN);
      informe[p.id] = { ...(informe[p.id] || {}), campoGemelos: { tocados, frenados, corregidos, subidaMax: +maxSubida.toFixed(2), bajadaMax: +maxBajada.toFixed(2) } };
    }
    // 4e. Nada atraviesa la tibia al flexionar (usuario, 2026-12-05: la arteria y la vena poplíteas desde unos 90°,
    // los gemelos hacia 125°; medido también en el plantar, la grasa poplítea, los isquiotibiales mediales, el nervio
    // tibial y la safena menor). Con pesos a medio camino entre fémur y tibia, la meseta tibial les pasa por encima.
    // Cada vértice que la tibia atravesaría a algún ángulo de GEMELOS_ANGULOS (y no ya en reposo) toma la menor
    // fracción de tibia que lo deja fuera de ella sin meterlo en el fémur a un ángulo nuevo. En vasos y nervios el
    // aumento se reparte por su pieza (VASOS_SIGMA) y se promedia en su grosor (TUBO_SIGMA); en lo demás (músculos,
    // fascias, grasas) es un campo en el espacio (GEMELOS_SIGMA) que también lleva lo de encima, la piel incluida,
    // para que no asome por fuera; donde el campo metería un vértice en el fémur, se queda en la mayor subida que no
    // lo mete. Nunca baja de lo que el vértice necesita. Antes de 4d, para que la grasa siga copiando la piel.
    if (vasosFuera) {
      const tib = mallas.tibia; if (!tib || tib.isSkinnedMesh) throw new Error('fuera de la tibia: la tibia tenía que ir rígida');
      const tg = tib.geometry.clone().applyMatrix4(tib.matrixWorld); tg.computeBoundingBox();
      const tibM = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); tibM.updateMatrixWorld();
      const tv = new THREE.Vector3();
      const enTibia = q => { if (!tg.boundingBox.containsPoint(q)) return false; ray.set(q, dir); return ray.intersectObject(tibM).length % 2 === 1; };
      const cruzaTibia = (P, i, s, r) => poses.reduce((b, { M, invT }, k) => b | (enTibia(tv.set(P[3 * i], P[3 * i + 1], P[3 * i + 2]).applyMatrix4(mezcla(M, s, r)).applyMatrix4(invT)) ? 1 << k : 0), 0);
      // Cerca de la tibia en alguna pose: la caja de la tibia llevada a cada ángulo, con margen
      const cajasT = poses.map(({ M }) => tg.boundingBox.clone().applyMatrix4(M.tibia).expandByScalar(0.01)), cajaT = cajasT.reduce((a, b) => a.union(b), tg.boundingBox.clone());
      const sgv = VASOS_SIGMA / 1000, st = TUBO_SIGMA / 1000, sgc = GEMELOS_SIGMA / 1000;
      const nbits = b => { let c = 0; while (b) { c += b & 1; b >>= 1; } return c; };
      const esTubo = p => ['arteria', 'vena', 'nervio'].includes(p.tipo);
      // Los músculos con formas de flexión (envolventes.mjs) se reparten solo dentro de su pieza y con radio corto: con
      // el campo, el semimembranoso volvía a hacer el codo a 60°.
      const propio = p => esTubo(p) || (MODELOS_3D.rodilla.envolventes?.[p.id] && !MODELOS_3D.rodilla.envolventes[p.id].soloAislado);
      const piezas = MODELOS_3D.rodilla.piezas.filter(p => { const n0 = J.nodes.find(x => x.name === p.id && x.mesh !== undefined);
        return n0 && n0.skin !== undefined && !n0.translation && !n0.rotation && !n0.scale && !n0.matrix && !['hueso', 'ligamento'].includes(p.tipo) && !['capsula', 'nervio_safeno'].includes(p.id); });   // el safeno ya iba fuera de la tibia (un vértice) y el freno del fémur le rompía el grosor
      // 1. Lo que necesita cada vértice
      const datos = new Map(), fuentesC = [];
      for (const p of piezas) {
        const C = leerCadena(p.id), { P, n, sV, rV, libre } = C, nec = new Float64Array(n); let necesitan = 0, sinArreglo = 0;
        if (p.id !== 'piel') for (let i = 0; i < n; i++) {
          if (!libre[i] || !cajaT.containsPoint(tv.set(P[3 * i], P[3 * i + 1], P[3 * i + 2])) || enTibia(tv)) continue;   // lo que ya toca la tibia en reposo no se arregla con pesos
          if (!cruzaTibia(P, i, sV[i], rV[i])) continue;
          necesitan++;
          const fAntes = cruzaFemur(P, i, sV[i], rV[i]), coste = s => nbits(cruzaTibia(P, i, s, rV[i])) + 5 * nbits(cruzaFemur(P, i, s, rV[i]) & ~fAntes);   // meterse en el fémur cuenta cinco veces más
          let mejor = sV[i], mc = coste(sV[i]);
          for (let s = sV[i] + 0.025; mc && s <= 1.0001; s += 0.025) { const c = coste(Math.min(1, s)); if (c < mc) { mc = c; mejor = Math.min(1, s); } }
          if (mc) sinArreglo++;
          if (mejor > sV[i]) { nec[i] = mejor - sV[i]; if (!propio(p)) fuentesC.push([P[3 * i], P[3 * i + 1], P[3 * i + 2], nec[i]]); }
        }
        datos.set(p.id, { p, C, nec, necesitan, sinArreglo });
      }
      const campoC = (x, y, z) => { let d = 0; for (const [a, b, c, u] of fuentesC) { const d2 = (x - a) ** 2 + (y - b) ** 2 + (z - c) ** 2; if (d2 < 9 * sgc * sgc) d = Math.max(d, u * Math.exp(-d2 / (2 * sgc * sgc))); } return d; };
      // 2. Repartir y escribir
      // Los músculos de CAMPO_4E_TAMBIEN van al final: leen la fascia ya escrita (SIGUE_FASCIA)
      const alFinal = id => campo4e.includes(id) || !!sigueFascia?.piezas.includes(id);
      const orden = [...datos.values()].sort((a, b) => alFinal(a.p.id) - alFinal(b.p.id));
      let fasciaS = null;
      const sFascia = () => fasciaS ||= sigueFascia.fascias.flatMap(id => { if (!J.nodes.some(x => x.name === id && x.mesh !== undefined)) return []; const F = leerCadena(id); return Array.from({ length: F.n }, (_, i) => [F.P[3 * i], F.P[3 * i + 1], F.P[3 * i + 2], F.sV[i]]); });
      // Fracción de tibia de las fascias de alrededor (media gaussiana) y distancia al vértice de fascia más cercano
      const fasciaCerca = (P, i) => { const sf = sigueFascia.sigma / 1000; let sw = 0, ss = 0, dm = Infinity;
        for (const [a, b, c, u] of sFascia()) { const d2 = (P[3 * i] - a) ** 2 + (P[3 * i + 1] - b) ** 2 + (P[3 * i + 2] - c) ** 2; if (d2 > 9 * sf * sf) continue; const w = Math.exp(-d2 / (2 * sf * sf)); sw += w; ss += w * u; if (d2 < dm) dm = d2; }
        return sw > 1e-6 ? { media: ss / sw, dmin: Math.sqrt(dm) * 1000 } : null; };
      // Cuánto cuenta la fascia para un vértice de una pieza de sigueFascia.cerca: entera hasta `lleno` mm de ella y
      // nada desde `nada` (sin esto, la cara honda del bíceps largo subía con la fascia y se metía en la grasa poplítea)
      const pesoFascia = (id, dmin) => { const c = sigueFascia.cerca; if (!c?.piezas.includes(id)) return 1; return Math.max(0, Math.min(1, (c.nada - dmin) / (c.nada - c.lleno))); };
      // Lo que sube un vértice para no girar menos que su fascia (−Infinity si no hay fascia cerca)
      const sueloFascia = (id, P, i, s) => { const f = fasciaCerca(P, i); if (!f) return -Infinity; return pesoFascia(id, f.dmin) < 1 ? Math.max(0, f.media - s) * pesoFascia(id, f.dmin) : f.media - s; };
      for (const { p, C, nec, necesitan, sinArreglo } of orden) {
        const { P, n, sV, rV, libre } = C, dV = new Float64Array(n);
        if (propio(p)) {
          const fu = []; for (let i = 0; i < n; i++) if (nec[i]) fu.push([P[3 * i], P[3 * i + 1], P[3 * i + 2], nec[i]]);
          // conCampo: además recibe el campo de lo demás (no aporta fuentes: lo de alrededor no cambia)
          const conCampo = campo4e.includes(p.id) && fuentesC.length > 0;
          if (!fu.length && !conCampo) { if (necesitan) informe[p.id] = { ...(informe[p.id] || {}), fueraDeLaTibia: { necesitan, sinArreglo, tocados: 0 } }; continue; }
          const dC = new Float64Array(n);
          for (let i = 0; i < n; i++) { if (!libre[i]) continue; let d = 0;
            for (const [a, b, c, u] of fu) { const d2 = (P[3 * i] - a) ** 2 + (P[3 * i + 1] - b) ** 2 + (P[3 * i + 2] - c) ** 2; if (d2 < 9 * sgv * sgv) d = Math.max(d, u * Math.exp(-d2 / (2 * sgv * sgv))); }
            if (conCampo) { d = Math.max(d, campoC(P[3 * i], P[3 * i + 1], P[3 * i + 2]));
              if (sigueFascia?.piezas.includes(p.id)) d = Math.max(d, sueloFascia(p.id, P, i, sV[i])); }
            dC[i] = Math.max(d, nec[i]); }
          // En los tubos, lo que necesita un vértice pasa a todo su corte (el máximo a menos de 3·TUBO_SIGMA) antes de
          // promediar en el grosor, para que el tubo gire entero sin quedar por debajo de lo que necesita
          if (esTubo(p)) { const dM = Float64Array.from(dC);
            for (let i = 0; i < n; i++) { if (!libre[i]) continue; for (let j = 0; j < n; j++) { if (!libre[j] || dC[j] <= dM[i]) continue; const d2 = (P[3 * i] - P[3 * j]) ** 2 + (P[3 * i + 1] - P[3 * j + 1]) ** 2 + (P[3 * i + 2] - P[3 * j + 2]) ** 2; if (d2 < 9 * st * st) dM[i] = dC[j]; } }
            for (let i = 0; i < n; i++) { if (!libre[i]) continue; let sw = 0, sd = 0;
              for (let j = 0; j < n; j++) { if (!libre[j]) continue; const d2 = (P[3 * i] - P[3 * j]) ** 2 + (P[3 * i + 1] - P[3 * j + 1]) ** 2 + (P[3 * i + 2] - P[3 * j + 2]) ** 2; if (d2 > 9 * st * st) continue; const w = Math.exp(-d2 / (2 * st * st)); sw += w; sd += w * dM[j]; }
              dV[i] = sw ? sd / sw : 0; }
          } else dV.set(dC);
          // Lo que el reparto subió de más no puede meter el vértice en el fémur a un ángulo nuevo
          for (let i = 0; i < n; i++) { if (!libre[i] || dV[i] <= nec[i] + 1e-6 || !fCerca.containsPoint(tv.set(P[3 * i], P[3 * i + 1], P[3 * i + 2]))) continue;
            const antes = cruzaFemur(P, i, sV[i], rV[i]); let t = dV[i];
            while (t > nec[i] + 1e-6 && (cruzaFemur(P, i, Math.min(1, sV[i] + t), rV[i]) & ~antes)) t = Math.max(nec[i], t - 0.025);
            dV[i] = t; }
        } else {
          if (!fuentesC.length) continue;
          const sigue = !!sigueFascia?.piezas.includes(p.id);
          for (let i = 0; i < n; i++) { if (!libre[i]) continue; let d = campoC(P[3 * i], P[3 * i + 1], P[3 * i + 2]); if (sigue) d = Math.max(d, sueloFascia(p.id, P, i, sV[i])); if (d <= 1e-3 && !nec[i]) continue;
            let t = Math.max(d, nec[i]);
            if (t > nec[i] && fCerca.containsPoint(tv.set(P[3 * i], P[3 * i + 1], P[3 * i + 2]))) {   // el campo no mete en el fémur lo que no estaba
              const antes = cruzaFemur(P, i, sV[i], rV[i]);
              while (t > nec[i] + 1e-6 && (cruzaFemur(P, i, Math.min(1, sV[i] + t), rV[i]) & ~antes)) t = Math.max(nec[i], t - 0.025); }
            dV[i] = t; }
        }
        const sN = Float64Array.from(sV); let tocados = 0, subidaMax = 0;
        for (let i = 0; i < n; i++) if (dV[i] > 1e-3) { sN[i] = Math.min(1, sV[i] + dV[i]); tocados++; subidaMax = Math.max(subidaMax, dV[i]); }
        if (!tocados) continue;
        escribirCadena(p.id, C, sN);
        informe[p.id] = { ...(informe[p.id] || {}), fueraDeLaTibia: { necesitan, sinArreglo, tocados, subidaMax: +subidaMax.toFixed(2) } };
      }
    }
    // 4d. El tejido subcutáneo (exportar.py, 5e') gira con la piel: cada vértice de la grasa, de dentro o de fuera,
    // toma la fracción de tibia del vértice de la piel de su mismo nudo de la rejilla (el campo, que va por posición,
    // los separaba: la grasa asomaba por la piel en la cara lateral a 90–140°, 2026-12-05). El nudo: mismo anillo
    // (misma altura) y la recta de la piel a la grasa de fuera (1 mm, PIEL_SOBRE_GRASA_MM) que pasa más cerca.
    if (J.nodes.some(x => x.name === GRASA_ID && x.mesh !== undefined)) {
      const Cp = leerCadena('piel'), Cg = leerCadena(GRASA_ID), Pp = Cp.P, Pg = Cg.P;
      const anillos = new Map(), clave = y => Math.round(y * 1e5);
      for (let j = 0; j < Cp.n; j++) { const k = clave(Pp[3 * j + 1]); if (!anillos.has(k)) anillos.set(k, []); anillos.get(k).push(j); }
      // Dirección de cada vértice de la piel hacia dentro: hacia el vértice de la grasa más cercano de su anillo
      const porAnilloG = new Map();
      for (let i = 0; i < Cg.n; i++) { const k = clave(Pg[3 * i + 1]); if (!porAnilloG.has(k)) porAnilloG.set(k, []); porAnilloG.get(k).push(i); }
      const dirP = new Float64Array(Cp.n * 3);
      for (const [k, js] of anillos) for (const j of js) { let best = Infinity, bi = -1;
        for (const i of porAnilloG.get(k) || []) { const d = Math.hypot(Pg[3 * i] - Pp[3 * j], Pg[3 * i + 2] - Pp[3 * j + 2]); if (d < best) { best = d; bi = i; } }
        if (bi < 0) throw new Error('grasa: un anillo de la piel sin grasa');
        const dx = Pg[3 * bi] - Pp[3 * j], dz = Pg[3 * bi + 2] - Pp[3 * j + 2], l = Math.hypot(dx, dz) || 1; dirP[3 * j] = dx / l; dirP[3 * j + 2] = dz / l; }
      const sN = Float64Array.from(Cg.sV); let cambiados = 0, maxDif = 0;
      for (let i = 0; i < Cg.n; i++) { const js = anillos.get(clave(Pg[3 * i + 1])); if (!js) throw new Error('grasa: un vértice fuera de los anillos de la piel');
        let best = Infinity, bj = -1;
        for (const j of js) { const ax = Pg[3 * i] - Pp[3 * j], az = Pg[3 * i + 2] - Pp[3 * j + 2], t = ax * dirP[3 * j] + az * dirP[3 * j + 2];
          // Hacia dentro y no más que la grasa (≤ 40 mm): la misma recta vuelve a pasar por el otro lado de la pierna
          if (t < -1e-4 || t > 0.04) continue;
          const d = Math.hypot(ax - t * dirP[3 * j], az - t * dirP[3 * j + 2]); if (d < best) { best = d; bj = j; } }
        if (bj < 0) throw new Error('grasa: un vértice sin nudo de la piel');
        maxDif = Math.max(maxDif, Math.abs(Cp.sV[bj] - Cg.sV[i]));
        if (Math.abs(Cp.sV[bj] - Cg.sV[i]) > 1e-6) { sN[i] = Cp.sV[bj]; cambiados++; } }
      if (cambiados) escribirCadena(GRASA_ID, Cg, sN);
      informe[GRASA_ID] = { comoLaPiel: { cambiados, maxDif: +maxDif.toFixed(2) } };
    }
  }

  while (largo % 4) { partes.push(Buffer.alloc(1)); largo++; }
  J.buffers[0].byteLength = largo;
  let js = Buffer.from(JSON.stringify(J)); if (js.length % 4) js = Buffer.concat([js, Buffer.alloc(4 - js.length % 4, 0x20)]);
  const cab = Buffer.alloc(12), cj = Buffer.alloc(8), cb = Buffer.alloc(8);
  cab.writeUInt32LE(0x46546C67, 0); cab.writeUInt32LE(2, 4); cab.writeUInt32LE(12 + 8 + js.length + 8 + largo, 8);
  cj.writeUInt32LE(js.length, 0); cj.writeUInt32LE(0x4E4F534A, 4); cb.writeUInt32LE(largo, 0); cb.writeUInt32LE(0x004E4942, 4);
  informe.tapas = informeTapas;
  return { glb: Buffer.concat([cab, cj, js, cb, ...partes]), informe };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [, , entrada, salida] = process.argv;
  if (!entrada || !salida) { console.error('Uso: node tools/modelo-3d/ajustes.mjs <entrada.glb> <salida.glb>'); process.exit(1); }
  const { glb, informe } = await ajustar(readFileSync(entrada));
  writeFileSync(salida, glb);
  for (const [id, r] of Object.entries(informe)) console.log(id, JSON.stringify(r));
}
