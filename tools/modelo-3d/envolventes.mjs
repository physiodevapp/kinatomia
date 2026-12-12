// ============================================================
// PhysiQ-Assessment · TOOLS/MODELO-3D/ENVOLVENTES.MJS
// Formas intermedias (morph targets) de los tendones que se doblan en la flexión (piloto: semimembranoso;
// docs/entrena-3d.md, «Tendones que se doblan: trayectoria con envolventes»). Paso 7b2 de exportar.py, sobre el
// .glb sin comprimir (antes de comprimir.mjs). No lo carga la app.
//
//   node tools/modelo-3d/envolventes.mjs <entrada.glb> <salida.glb> [--solo pieza_a,pieza_b]
//   (--solo: sobre el .glb publicado pasado por descomprimir.mjs, rehace solo las formas de esas piezas)
//
// Con la piel lineal, el peso de tibia del semimembranoso pasa de 0 a 1 en unos 10 mm (2–3,2 cm por debajo del
// eje), así que toda la flexión se concentra ahí y el tendón hace un codo y se aplasta (a 23–36°). Aquí el
// tramo libre del tendón, entre el final del vientre (con el fémur) y su apoyo en la tibia (con la tibia),
// sigue una línea media que se dobla de forma repartida: en el plano de la flexión, cada tramo de la línea de
// reposo gira θ·S(u) (u = 0 arriba, 1 abajo; S suave), y lo que falta para llegar donde la tibia lleva el
// extremo se reparte con S(u). Cada vértice guarda su nivel u (por altura) y su desplazamiento respecto a la
// línea, que gira con ella. Es el doblez de menor curvatura para ese ángulo, como el de un tendón apoyado en
// una polea (la envolvente de los modelos de OpenSim); la envolvente cilíndrica de Rajagopal 2016 no se copia
// porque sus huesos no son los nuestros (como con la rótula, bloque 0.5).
//
// Por cada ángulo de ANGULOS se guarda una forma: lo que hay que sumar al vértice en reposo para que, tras la
// piel lineal del visor (mismas matrices: lib/movimiento3d.js y las de entrena-3d.js), quede en la línea
// doblada, sin quedar más fuera de las fascias ni de la piel que con la piel lineal. Cada músculo usa formas
// solo en un tramo seguido de ángulos, el que más triángulos dados la vuelta ahorra; fuera, la piel lineal. El visor mezcla las dos formas más cercanas según la flexión. Los pesos no cambian, así que en los
// tests (Lachman, cajones, rotación) el músculo sigue a la tibia como antes, con la forma de su flexión base.
// Las formas se llaman «flexion_<ángulo>» (extras.targetNames, que gltfpack conserva). Cuánto gira cada vértice
// con la tibia (S(u)) no se guarda: lo calcula el visor con el mismo tramo (gltfpack quita los atributos propios).
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const REPO = fileURLToPath(new URL('../../', import.meta.url));
// Cada 10° y solo hasta 70°: a partir de ahí el pliegue del visor aplasta lo de detrás de la rodilla y las formas,
// ajustadas solo a las fascias y a la piel, dejaban asomar músculos por debajo de sus vecinos (medido en
// capturas, docs/entrena-3d.md). La forma de 80° se queda vacía: de 70 a 80° vuelve a la piel lineal.
export const ANGULOS = [10, 20, 30, 40, 50, 60, 70, 80];
export const HASTA = 70;
// Con el músculo aislado no hay nada encima por lo que asomar: un segundo juego de formas, «aislado_<ángulo>»,
// en todo el recorrido y sin el ajuste a las fascias y la piel (el doblez del piloto). El visor lo usa solo
// mientras ese músculo está aislado (usuario, 2026-12-04: a partir de 80° volvía el codo de la piel lineal).
export const ANGULOS_AISLADO = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140];
// Los músculos que solo tienen juego aislado, cada 20° (el modelo pesa menos; medido en docs/entrena-3d.md).
export const ANGULOS_AISLADO_SOLO = [20, 40, 60, 80, 100, 120, 140];
// Tramo libre de cada tendón: en data/modelo3d.js (envolventes), que el visor lee también para saber cuánto
// gira cada vértice con la tibia (lib/modelo3d.js, fraccionEnvolvente).
const { MODELOS_3D } = await import(REPO + 'data/modelo3d.js');
const { suave: S } = await import(REPO + 'lib/modelo3d.js');
export const TENDONES = MODELOS_3D.rodilla.envolventes;
export const AHORRO_MIN = 5;   // triángulos vueltos que tiene que ahorrar, en total, el tramo de ángulos con forma
export const PASO_LINEA = 5;   // mm entre puntos de la línea media de reposo
// Largo de las tangentes de la curva de los vasos (completo), en cuerdas: con 1,5–3 se abombaba y daba más triángulos vueltos.
const TANG = 1;

export async function calcular(glbBuffer, solo = null) {
  await import(REPO + 'tests/dom-shim.mjs');
  const THREE = await import(REPO + 'lib/vendor/three/three.module.js');
  const { GLTFLoader } = await import(REPO + 'lib/vendor/three/addons/loaders/GLTFLoader.js');
  const { poseHuesos } = await import(REPO + 'lib/movimiento3d.js');
  const { MOVIMIENTOS_3D } = await import(REPO + 'data/movimientos3d.js');
  const PUNTOS = JSON.parse(readFileSync(REPO + 'modelos/rodilla-puntos.json', 'utf8'));
  const LISTA = MOVIMIENTOS_3D.rodilla, FLEX = LISTA.find(m => m.id === 'flexion');
  const b = glbBuffer, gltf = await new Promise((ok, ko) => new GLTFLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', ok, ko));
  gltf.scene.updateMatrixWorld(true);
  const mallas = {}; gltf.scene.traverse(o => { if (o.isMesh) mallas[o.name] = o; });
  const ea = PUNTOS.epicondilo_femoral_lateral, eb = PUNTOS.epicondilo_femoral_medial;
  const PIVOTE = new THREE.Vector3((ea[0] + eb[0]) / 2, (ea[1] + eb[1]) / 2, (ea[2] + eb[2]) / 2);
  const EJE = new THREE.Vector3(eb[0] - ea[0], eb[1] - ea[1], eb[2] - ea[2]).normalize();
  const arriba = new THREE.Vector3(0, 1, 0), E1 = arriba.clone().addScaledVector(EJE, -arriba.dot(EJE)).normalize(), E2 = new THREE.Vector3().crossVectors(EJE, E1);
  // Matrices del visor (entrena-3d.js: matrizGiros, fraccionTibia, posarMovimiento)
  const matrizGiros = giros => { const m = new THREE.Matrix4();
    for (const g of giros || []) { if (g.desplazar) { m.premultiply(new THREE.Matrix4().makeTranslation(...g.desplazar)); continue; }
      const t = new THREE.Matrix4().makeTranslation(...g.pivote), r = new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(...g.eje).normalize(), THREE.MathUtils.degToRad(g.grados));
      m.premultiply(t.multiply(r).multiply(new THREE.Matrix4().makeTranslation(-g.pivote[0], -g.pivote[1], -g.pivote[2]))); }
    return m; };
  const fraccion = (g, f) => { const q = new THREE.Quaternion().setFromRotationMatrix(g), d = PIVOTE.clone().applyMatrix4(g).sub(PIVOTE), qf = new THREE.Quaternion().slerp(q, f);
    return new THREE.Matrix4().makeTranslation(PIVOTE.x + f * d.x, PIVOTE.y + f * d.y, PIVOTE.z + f * d.z).multiply(new THREE.Matrix4().makeRotationFromQuaternion(qf)).multiply(new THREE.Matrix4().makeTranslation(-PIVOTE.x, -PIVOTE.y, -PIVOTE.z)); };
  const matrices = a => { const giros = poseHuesos(FLEX, a, PUNTOS, LISTA), gT = matrizGiros(giros.tibia);
    return { seg_femur: new THREE.Matrix4(), seg_tibia: gT, seg_rotula: matrizGiros(giros.rotula), seg_medio_25: fraccion(gT, .25), seg_medio_50: fraccion(gT, .5), seg_medio_75: fraccion(gT, .75) }; };
  // Giro de la tibia en el plano (E2, E1): rot2(v, a) gira −a alrededor de EJE; la flexión gira +θ alrededor
  // de EJE (comprobado abajo), así que en el plano es −θ.
  const q90 = new THREE.Quaternion().setFromRotationMatrix(matrices(90).seg_tibia);
  if (new THREE.Vector3(q90.x, q90.y, q90.z).normalize().dot(EJE) < 0.999) throw new Error('la flexión no gira alrededor del eje transepicondíleo');
  const rot2 = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];

  // Piel lineal de un vértice, y las cubiertas (fascias y piel) posadas a cada ángulo con su normal, para buscar
  // el triángulo más cercano (rejilla de 1 cm, hasta 1,5 cm).
  const matrizPiel = (mm, i, M) => { const si = mm.geometry.attributes.skinIndex, sw = mm.geometry.attributes.skinWeight, B = new THREE.Matrix4().set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
    for (let c = 0; c < 4; c++) { const w = sw.getComponent(i, c); if (w) { const mb = M[mm.skeleton.bones[si.getComponent(i, c)].name]; for (let e = 0; e < 16; e++) B.elements[e] += w * mb.elements[e]; } }
    return B; };
  const BAJO_FASCIA = 0.0015, CUBIERTAS = ['fascia_crural', 'fascia_lata', 'fascia_poplitea', 'piel'], cacheCub = new Map();
  const cubiertas = a => {
    if (cacheCub.has(a)) return cacheCub.get(a);
    // Triángulos posados de cada cubierta (rejilla de 1 cm por su centro); el más cercano da el punto y la normal.
    const M = matrices(a), lista = CUBIERTAS.filter(id => mallas[id]?.isSkinnedMesh).map(id => {
      const mm = mallas[id], p = mm.geometry.attributes.position, ix = mm.geometry.index, rej = new Map();
      const P = Array.from({ length: p.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(mm.matrixWorld).applyMatrix4(matrizPiel(mm, i, M)));
      for (let f = 0; f < ix.count; f += 3) { const t = new THREE.Triangle(P[ix.getX(f)], P[ix.getX(f + 1)], P[ix.getX(f + 2)]); if (t.getArea() < 1e-12) continue;
        const c = t.getMidpoint(new THREE.Vector3()), k = [c.x, c.y, c.z].map(x => Math.floor(x / 0.01)).join(); if (!rej.has(k)) rej.set(k, []); rej.get(k).push(t); }
      return { cerca(v) { let mejor = null, d0 = 0.015; const c = [v.x, v.y, v.z].map(x => Math.floor(x / 0.01)), q = new THREE.Vector3();
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (const t of rej.get([c[0] + dx, c[1] + dy, c[2] + dz].join()) || []) { t.closestPointToPoint(v, q); const d = q.distanceTo(v); if (d < d0) { d0 = d; mejor = { p: q.clone(), n: t.getNormal(new THREE.Vector3()) }; } }
        return mejor; } };
    });
    cacheCub.set(a, lista); return lista;
  };
  // Triángulos dados la vuelta a un ángulo: la normal posada contra la de reposo girada lo que gira ese sitio con la
  // tibia (de los pesos con la piel lineal; del tramo con la forma). Es la medida de docs/entrena-3d.md.
  const vueltos = (mm, M, deltas, a, fraccion) => {
    const p = mm.geometry.attributes.position, ix = mm.geometry.index, fr = fraccion || (() => { const si = mm.geometry.attributes.skinIndex, sw = mm.geometry.attributes.skinWeight, f = mm.skeleton.bones.map(b => b.name === 'seg_tibia' ? 1 : /^seg_medio_\d+$/.test(b.name) ? +b.name.slice(10) / 100 : 0), t = new Float32Array(p.count); for (let i = 0; i < p.count; i++) for (let c = 0; c < 4; c++) t[i] += sw.getComponent(i, c) * f[si.getComponent(i, c)]; return t; })();
    const P = Array.from({ length: p.count }, (_, i) => { const v = new THREE.Vector3().fromBufferAttribute(p, i); if (deltas) v.add(new THREE.Vector3(deltas[3 * i], deltas[3 * i + 1], deltas[3 * i + 2])); return v.applyMatrix4(mm.matrixWorld).applyMatrix4(matrizPiel(mm, i, M)); });
    let n = 0; const th = THREE.MathUtils.degToRad(a);
    for (let f = 0; f < ix.count; f += 3) { const k = [ix.getX(f), ix.getX(f + 1), ix.getX(f + 2)], R = k.map(i => new THREE.Vector3().fromBufferAttribute(p, i));
      const n0 = new THREE.Vector3().crossVectors(R[1].clone().sub(R[0]), R[2].clone().sub(R[0])); if (n0.lengthSq() < 1e-20) continue;
      const n1 = new THREE.Vector3().crossVectors(P[k[1]].clone().sub(P[k[0]]), P[k[2]].clone().sub(P[k[0]]));
      if (n1.dot(n0.normalize().applyAxisAngle(EJE, th * (fr[k[0]] + fr[k[1]] + fr[k[2]]) / 3)) < 0) n++; }
    return n; };
  // Fuera del hueso (usuario, 2026-12-05: «la tibia atraviesa el semimembranoso», aislado a 140°). Ninguna forma deja
  // un vértice dentro del fémur ni de la tibia posados a su ángulo: si cae dentro, va al punto más cercano de la
  // superficie del hueso y FUERA_HUESO por fuera, como el paso 7a de ajustes.mjs en reposo. El tendón queda apoyado
  // en el hueso en vez de atravesarlo. Dentro = número impar de cortes de un rayo (los huesos son volúmenes cerrados).
  const FUERA_HUESO = 0.0005, rayo = new THREE.Raycaster(), DIR = new THREE.Vector3(0.31, 0.93, 0.19).normalize();
  const huesos = ['femur', 'tibia'].map(id => {
    const h = mallas[id], g = h.geometry.clone().applyMatrix4(h.matrixWorld); g.computeBoundingBox();
    const mm = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); mm.updateMatrixWorld();
    const p = g.attributes.position, ix = g.index, rej = new Map(), clave = (x, y, z) => `${x},${y},${z}`;
    for (let f = 0; f < ix.count; f += 3) { const t = new THREE.Triangle(...[0, 1, 2].map(k => new THREE.Vector3().fromBufferAttribute(p, ix.getX(f + k)))); if (t.getArea() < 1e-12) continue;
      const c = t.getMidpoint(new THREE.Vector3()), k = clave(...[c.x, c.y, c.z].map(x => Math.floor(x / 0.01))); if (!rej.has(k)) rej.set(k, []); rej.get(k).push(t); }
    const dentro = v => { if (!g.boundingBox.containsPoint(v)) return false; rayo.set(v, DIR); return rayo.intersectObject(mm).length % 2 === 1; };
    const fuera = v => {   // el punto de la superficie más cercano, FUERA_HUESO por fuera
      const c = [v.x, v.y, v.z].map(x => Math.floor(x / 0.01)), q = new THREE.Vector3(); let mejor = null, d0 = Infinity;
      for (let r = 1; r <= 4 && !mejor; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++) for (let dz = -r; dz <= r; dz++)
        for (const t of rej.get(clave(c[0] + dx, c[1] + dy, c[2] + dz)) || []) { t.closestPointToPoint(v, q); const d = q.distanceTo(v); if (d < d0) { d0 = d; mejor = q.clone(); } }
      if (!mejor) return null;
      return mejor.clone().add(mejor.clone().sub(v).normalize().multiplyScalar(FUERA_HUESO));
    };
    return { id, dentro, fuera };
  });
  // Saca el punto (en la escena, a la pose M) del fémur (quieto) y de la tibia (con seg_tibia); devuelve si lo movió.
  const sacarDelHueso = (v, M) => {
    const gT = M.seg_tibia, inv = gT.clone().invert(); let movido = false;
    for (let vuelta = 0; vuelta < 4; vuelta++) { let algo = false;
      for (const h of huesos) { const local = h.id === 'tibia' ? v.clone().applyMatrix4(inv) : v.clone();
        if (!h.dentro(local)) continue; const f = h.fuera(local); if (!f) continue;
        v.copy(h.id === 'tibia' ? f.applyMatrix4(gT) : f); algo = movido = true; }
      if (!algo) break; }
    return movido;
  };
  const resultado = {};
  for (const [id, cfg] of Object.entries(TENDONES)) {
    if (solo && !solo.includes(id)) continue;   // --solo a,b: rehace solo esas piezas; las demás conservan sus formas
    const m = mallas[id]; if (!m || !m.isSkinnedMesh) throw new Error(`${id}: no está o no lleva piel`);
    const pos = m.geometry.attributes.position, nor = m.geometry.attributes.normal, n = pos.count;
    const loc = i => { const d = new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).sub(PIVOTE); return [d.dot(E2), d.dot(E1), d.dot(EJE)]; };
    // Línea media de reposo: centroides por tramos de PASO_LINEA mm de altura, de `desde` a `hasta`
    const yB = cfg.desde / 1000, yI = cfg.hasta / 1000, tramos = Math.round((cfg.desde - cfg.hasta) / PASO_LINEA);
    const acc = Array.from({ length: tramos + 1 }, () => [0, 0, 0]);
    for (let i = 0; i < n; i++) { const [z, y] = loc(i), k = Math.round((yB - y) * 1000 / PASO_LINEA); if (k >= 0 && k <= tramos) { acc[k][0] += z; acc[k][1]++; } }
    if (acc.some(a => !a[1])) throw new Error(`${id}: algún tramo de la línea media sin vértices`);
    const linea = acc.map((a, k) => [a[0] / a[1], yB - k * PASO_LINEA / 1000]);
    const enU = (L, u) => { const x = Math.max(0, Math.min(1, u)) * tramos, k = Math.min(tramos - 1, Math.floor(x)), f = x - k; return [L[k][0] + f * (L[k + 1][0] - L[k][0]), L[k][1] + f * (L[k + 1][1] - L[k][1])]; };
    const doblada = th => { const P = [linea[0]];
      for (let k = 0; k < tramos; k++) { const seg = [linea[k + 1][0] - linea[k][0], linea[k + 1][1] - linea[k][1]], r = rot2(seg, th * S((k + 0.5) / tramos)); P.push([P[k][0] + r[0], P[k][1] + r[1]]); }
      const fin = rot2(linea[tramos], th), res = [fin[0] - P[tramos][0], fin[1] - P[tramos][1]];
      return P.map((p, k) => [p[0] + res[0] * S(k / tramos), p[1] + res[1] * S(k / tramos)]); };
    // completo (vasos poplíteos): una curva suave (Hermite) del final de lo que va con el fémur al principio de lo que
    // va con la tibia, con sus direcciones de reposo. Puede acortar el tramo: detrás de la rodilla, a mucha flexión,
    // los dos extremos quedan muy juntos y una línea que guarda su largo solo puede hacer un lazo sobre sí misma.
    const curva = th => { const P0 = linea[0], P1 = rot2(linea[tramos], th), d0 = [linea[1][0] - linea[0][0], linea[1][1] - linea[0][1]], d1 = rot2([linea[tramos][0] - linea[tramos - 1][0], linea[tramos][1] - linea[tramos - 1][1]], th);
      const nrm = v => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; }, c = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]), T0 = nrm(d0).map(x => x * c * TANG), T1 = nrm(d1).map(x => x * c * TANG);
      return Array.from({ length: tramos + 1 }, (_, k) => { const t = k / tramos, h00 = 2 * t ** 3 - 3 * t ** 2 + 1, h10 = t ** 3 - 2 * t ** 2 + t, h01 = -2 * t ** 3 + 3 * t ** 2, h11 = t ** 3 - t ** 2;
        return [0, 1].map(e => h00 * P0[e] + h10 * T0[e] + h01 * P1[e] + h11 * T1[e]); }); };
    const formas = [];
    const fraccionTramo = new Float32Array(n); for (let i = 0; i < n; i++) fraccionTramo[i] = S((yB - loc(i)[1]) / (yB - yI));
    const inv = new THREE.Matrix4().copy(m.matrixWorld).invert(), lineal = new THREE.Vector3();
    // soloHueso: la piel lineal tal cual, solo sacada del hueso (las formas que no doblan, ver abajo).
    const calcularForma = (a, cubrir, soloHueso = false) => {
      const M = matrices(a), th = -THREE.MathUtils.degToRad(a), L = cfg.completo ? curva(th) : doblada(th), dP = new Float32Array(3 * n), dN = new Float32Array(3 * n);
      for (let i = 0; i < n; i++) {
        const [z, y, k] = loc(i), u = (yB - y) / (yB - yI);
        // Matriz de piel lineal de este vértice (bindMatrix = identidad y la malla en el origen: comprobado)
        const B = matrizPiel(m, i, M);
        // Vientre (con el fémur), apoyo (con la tibia) o forma que no dobla: la piel lineal, solo fuera del hueso
        if (soloHueso || u <= 0 || u >= 1) {
          const v = new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).applyMatrix4(B);
          if (!sacarDelHueso(v, M)) continue;
          const d = v.applyMatrix4(inv).applyMatrix4(B.clone().invert()).sub(new THREE.Vector3().fromBufferAttribute(pos, i));
          dP.set([d.x, d.y, d.z], 3 * i); continue;
        }
        const g = th * S(u), C0 = enU(linea, u), C1 = enU(L, u), o = rot2([z - C0[0], y - C0[1]], g);
        const dest = PIVOTE.clone().addScaledVector(E2, C1[0] + o[0]).addScaledVector(E1, C1[1] + o[1]).addScaledVector(EJE, k);   // en la escena
        // Bajo las fascias y la piel: nunca más fuera de cada una que con la piel lineal, ni a menos de
        // BAJO_FASCIA por dentro (como el paso 5c del exportador). Sin esto, el músculo doblado de otra forma
        // que la fascia de encima asomaba a través de ella (manchas rojas: hasta 165 vértices a 23–36°).
        if (cubrir) {
          lineal.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).applyMatrix4(B);
          const limites = cubiertas(a).map(c => { const qL = c.cerca(lineal); return Math.max(qL ? lineal.clone().sub(qL.p).dot(qL.n) : -BAJO_FASCIA, -BAJO_FASCIA); });
          for (let vuelta = 0; vuelta < 6; vuelta++) {   // al empujar, el triángulo más cercano puede cambiar: se repite
            let movido = false;
            cubiertas(a).forEach((c, k) => { const qD = c.cerca(dest); if (!qD) return; const dD = dest.clone().sub(qD.p).dot(qD.n); if (dD > limites[k] + 1e-5) { dest.addScaledVector(qD.n, limites[k] - dD - 1e-5); movido = true; } });
            if (!movido) break;
          }
        }
        sacarDelHueso(dest, M);
        const Bi = B.clone().invert(), x = new THREE.Vector3().fromBufferAttribute(pos, i), d = dest.applyMatrix4(inv).applyMatrix4(Bi).sub(x);
        dP.set([d.x, d.y, d.z], 3 * i);
        // Normal: la de reposo girada g (−g alrededor de EJE), llevada atrás por la rotación de la mezcla
        const nr = new THREE.Vector3().fromBufferAttribute(nor, i), nn = nr.clone().applyAxisAngle(EJE, -g);
        const R = new THREE.Matrix3().setFromMatrix4(Bi), nb = nn.applyMatrix3(R).normalize().sub(nr);
        dN.set([nb.x, nb.y, nb.z], 3 * i);
      }
      // Por ángulo, solo si mejora: si la forma deja más triángulos dados la vuelta que la piel lineal, ese ángulo se
      // queda sin forma (todo ceros, como la piel lineal) y el visor pasa de una a otra interpolando.
      return { angulo: a, dP, dN, vueltos: { lineal: vueltos(m, M, null, a), forma: vueltos(m, M, dP, a, fraccionTramo) } };
    };
    // completo: los vasos poplíteos, que el pliegue del visor no aplasta (entrena-3d.js, TUBOS_SIN_PLIEGUE): el juego
    // «flexion» llega a 140°, porque detrás de la rodilla les sobra largo y con la piel lineal se doblaban sobre sí
    // mismos como una cinta (usuario, 2026-12-05).
    if (!cfg.soloAislado) for (const a of cfg.completo ? ANGULOS_AISLADO_SOLO : ANGULOS) formas.push(calcularForma(a, !cfg.completo));   // soloAislado: sin juego «flexion»
    // completo: sin juego «aislado» (sería el mismo que «flexion», que ya no se ajusta a las fascias); el visor usa «flexion».
    const aislado = cfg.completo ? [] : (cfg.soloAislado ? ANGULOS_AISLADO_SOLO : ANGULOS_AISLADO).map(a => ({ ...calcularForma(a, false), usa: true }));
    // Los que solo tienen juego aislado (más gruesos o más largos que los isquiotibiales internos): formas desde
    // 10° mientras no dejen más triángulos dados la vuelta que la piel lineal; desde el primer ángulo que empeora,
    // vacías (el visor vuelve a la piel lineal interpolando en esos 10°).
    // Con 2 triángulos de margen: con la piel lineal ya casi sin vueltos a 20° (gemelo medial tras el paso 4 de
    // ajustes.mjs, 0 → 2), un solo triángulo de más dejaba vacías todas sus formas.
    // Desde ahí, en vez de vacías, la piel lineal sacada del hueso («aislado_<ángulo>_hueso»: el pliegue del visor
    // sigue usando los pesos de la piel, no el tramo).
    if (cfg.soloAislado) { const k = aislado.findIndex(f => f.vueltos.forma > f.vueltos.lineal + 2);
      if (k >= 0) aislado.slice(k).forEach((f, j) => { aislado[k + j] = { ...calcularForma(f.angulo, false, true), usa: false, soloHueso: true }; }); }
    // Un solo tramo de ángulos con forma, seguido (para que al mover no se ponga y se quite varias veces): el que
    // más triángulos dados la vuelta ahorra en total frente a la piel lineal. Fuera de él, la forma se queda vacía
    // (como la piel lineal) y el visor pasa de una a otra en los 10° de al lado.
    // Y solo si ahorra al menos AHORRO_MIN en total: la forma dobla el tramo de otra manera que la fascia de encima, y
    // por 2 triángulos (semitendinoso a 60°, 23 → 21) asomaba por ella 180 mm² desde atrás (2026-12-06).
    let mejor = { suma: AHORRO_MIN - 1, i: 0, j: -1 };
    for (let i = 0; i < formas.length; i++) { let suma = 0; for (let j = i; j < formas.length && formas[j].angulo <= (cfg.completo ? 140 : HASTA); j++) { suma += formas[j].vueltos.lineal - formas[j].vueltos.forma; if (suma > mejor.suma) mejor = { suma, i, j }; } }
    // completo: todas las formas (sin ellas, de 130° a 140° el visor volvía a la piel lineal, que se dobla en cinta)
    formas.forEach((f, k) => { f.usa = cfg.completo || (k >= mejor.i && k <= mejor.j); if (!f.usa) { f.dP.fill(0); f.dN.fill(0); } });
    resultado[id] = { formas, aislado, linea: linea.map(p => p.map(x => +(x * 1000).toFixed(1))) };
  }
  return resultado;
}

// Escribe el .glb con las formas: accesores nuevos al final del bloque binario.
export function escribir(glbBuffer, resultado) {
  const b = Buffer.from(glbBuffer), lj = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + lj));
  const lb = b.readUInt32LE(20 + lj), bin0 = 20 + lj + 8, partes = [b.subarray(bin0, bin0 + lb)];
  if (j.extensionsUsed && j.extensionsUsed.includes('EXT_meshopt_compression')) throw new Error('el .glb ya está comprimido: las formas van antes de comprimir.mjs');
  let largo = lb;
  const anadir = (datos, tipo, extra = {}) => {
    while (largo % 4) { partes.push(Buffer.alloc(1)); largo++; }
    const buf = Buffer.from(datos.buffer, datos.byteOffset, datos.byteLength); partes.push(buf);
    j.bufferViews.push({ buffer: 0, byteOffset: largo, byteLength: buf.length }); largo += buf.length;
    const acc = { bufferView: j.bufferViews.length - 1, componentType: 5126, count: datos.length / (tipo === 'VEC3' ? 3 : 1), type: tipo, ...extra };
    if (tipo === 'VEC3') { const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < datos.length; i++) { mn[i % 3] = Math.min(mn[i % 3], datos[i]); mx[i % 3] = Math.max(mx[i % 3], datos[i]); } acc.min = mn; acc.max = mx; }
    j.accessors.push(acc); return j.accessors.length - 1; };
  for (const [id, r] of Object.entries(resultado)) {
    const nodo = j.nodes.find(x => x.name === id), malla = j.meshes[nodo.mesh];
    if (malla.primitives.length !== 1) throw new Error(`${id}: más de una primitiva`);
    const pr = malla.primitives[0];
    // Las formas que solo sacan del hueso la piel lineal (sin doblar el tramo) llevan «_hueso» en el nombre: el pliegue
    // del visor sigue entonces los pesos de la piel, no el tramo (gltfpack solo conserva targetNames de los extras).
    const todas = [...r.formas.map(f => [`flexion_${f.angulo}`, f]), ...(r.aislado || []).map(f => [`aislado_${f.angulo}${f.soloHueso ? '_hueso' : ''}`, f])];
    pr.targets = todas.map(([, f]) => ({ POSITION: anadir(f.dP, 'VEC3'), NORMAL: anadir(f.dN, 'VEC3') }));
    malla.weights = todas.map(() => 0);
    malla.extras = { ...(malla.extras || {}), targetNames: todas.map(([nombre]) => nombre) };
  }
  while (largo % 4) { partes.push(Buffer.alloc(1)); largo++; }
  j.buffers[0].byteLength = largo;
  let js = Buffer.from(JSON.stringify(j)); if (js.length % 4) js = Buffer.concat([js, Buffer.alloc(4 - js.length % 4, 0x20)]);
  const cab = Buffer.alloc(12), cj = Buffer.alloc(8), cb = Buffer.alloc(8);
  cab.writeUInt32LE(0x46546C67, 0); cab.writeUInt32LE(2, 4); cab.writeUInt32LE(12 + 8 + js.length + 8 + largo, 8);
  cj.writeUInt32LE(js.length, 0); cj.writeUInt32LE(0x4E4F534A, 4); cb.writeUInt32LE(largo, 0); cb.writeUInt32LE(0x004E4942, 4);
  return Buffer.concat([cab, cj, js, cb, ...partes]);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [, , entrada, salida, opcion, lista] = process.argv, solo = opcion === '--solo' && lista ? lista.split(',') : null;
  if (!entrada || !salida) { console.error('Uso: node tools/modelo-3d/envolventes.mjs <entrada.glb> <salida.glb> [--solo pieza_a,pieza_b]'); process.exit(1); }
  const b = readFileSync(entrada), r = await calcular(new Uint8Array(b), solo);
  writeFileSync(salida, escribir(b, r));
  for (const [id, x] of Object.entries(r)) {
    console.log(`${id}: ${x.formas.map(f => `${f.angulo}° ${f.vueltos.lineal}→${f.usa ? f.vueltos.forma : '(lineal)'}`).join(' · ')}`);
    console.log(`  aislado: ${x.aislado.map(f => `${f.angulo}° ${f.vueltos.lineal}→${f.usa ? f.vueltos.forma : '(lineal)'}`).join(' · ')}`);
  }
}
