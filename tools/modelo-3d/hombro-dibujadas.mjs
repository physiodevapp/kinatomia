// ============================================================
// kinatomia · TOOLS/MODELO-3D/HOMBRO-DIBUJADAS.MJS
// Paso 2b del hombro (docs/hombro/inventario.md, decisión 3): dibuja las seis piezas que Z-Anatomy no trae y marca
// las cuatro zonas sin rótulo, sobre el .glb sin comprimir del hombro (después de vasos-huecos.mjs y antes de
// comprimir.mjs; lo llama exportar_hombro.py). No lo carga la app.
//
//   node tools/modelo-3d/hombro-dibujadas.mjs <entrada.glb> <salida.glb> [--puntos modelos/hombro-puntos.json]
//
// Con --puntos añade a ese JSON las cuatro zonas (las demás no se tocan). Todo lo de aquí lo dibuja PhysiQ y se rotula
// así en data/modelo3d.js; lo que es medida del modelo se dice así, y ninguna cifra clínica se inventa:
//
//   1. Cartílago articular de la cabeza humeral y de la glenoides (cartilago_humero, cartilago_glenoides). Como en la
//      rodilla (cartilago.mjs): los huesos de Z-Anatomy ya se tocan (0,8 mm), así que cada pieza es una cáscara
//      cerrada con la cara de fuera EPS_MM por fuera del hueso (menos donde el hueso de enfrente o el rodete se
//      acercan: nunca más del 40 % del hueco) y la de dentro, el grosor publicado por dentro. El hueso no cambia.
//      Qué superficie es articular sale del modelo, no de un dibujo a ojo:
//        · cabeza humeral: lo que queda, del lado de la cabeza, de un plano con la orientación del contacto de la
//          cápsula glenohumeral con el húmero (la cápsula envuelve la cabeza por fuera de la articulación) y que pasa
//          por el rótulo del cuello anatómico de Z-Anatomy; menos los relieves de más de RELIEVE_MM sobre la esfera
//          de la cabeza (los tubérculos). Medido: el casquete abarca unos ±70° alrededor de su eje;
//        · glenoides: la cara de la escápula que mira a la cabeza humeral, a menos de FRENTE_MM de ella y dentro del
//          contorno del rodete (el cartílago llega hasta su base).
//      Grosor: Schleich 2017 (Cartilage 8(2):105-111, doi 10.1177/1947603516651669, tabla 2: medias de 38 hombros
//      sanos de 21 a 29 años, RM de 3 T, DESS 3D), 3 secciones (anterior, media, posterior) × 3 zonas (superior,
//      central, inferior) en cada superficie. El artículo no da los límites de las zonas: aquí se reparten por
//      tercios de cada pieza (nuestro), interpolando entre ellos, y el grosor baja a cero en BORDE_MM desde el borde
//      (nuestro, para cerrar la pieza), como en la rodilla.
//   2. Cordones lateral y medial del plexo braquial (plexo_cordon_lateral, plexo_cordon_medial). Esquemáticos, sin
//      fuente (anatomía de atlas): Z-Anatomy trae el cordón posterior y las divisiones, pero no estos dos. Cada uno
//      sale de donde Z-Anatomy acaba sus divisiones anteriores (DIVISIONES, leído de las curvas de Startup.blend: las
//      divisiones no están en el recorte) y baja junto a la arteria axilar, por su lado (el lateral por encima y por
//      fuera, el medial por debajo y por dentro), hasta el borde inferior del pectoral menor, donde nacen sus ramas
//      terminales. Radio: el del cordón posterior del modelo (RADIO_CORDON_MM, medido). No se unen a las ramas: en
//      Z-Anatomy el mediano nace del cordón posterior y el musculocutáneo, en el coracobraquial (no se cambia).
//   3. Piel y tejido subcutáneo (piel, grasa_subcutanea), esquemáticos. El tubo de la rodilla no sirve para hombro,
//      cuello y tórax juntos: aquí la piel es una envolvente por vóxeles de todo lo exportado. Se marcan en una
//      rejilla de VOXEL_MM las superficies de todas las piezas, prolongadas más allá de los cortes (el tórax por
//      abajo, el cuello por arriba, el brazo un poco por debajo de su corte y el lado izquierdo reflejado), más un
//      núcleo (AXIALES: el modelo no tiene vísceras y la piel se metería en el tórax), se rellena el aire de fuera
//      desde los lados y se «cierra» con una bola de CIERRE_MM (rellena los surcos entre músculos y la fosa de la
//      axila como lo haría la piel). La piel va PIEL_FUERA_MM por fuera de esa envolvente («surface nets» y
//      suavizado de Taubin), es una lámina y se abre en los cortes. El subcutáneo es una cáscara cerrada bajo ella,
//      como el cartílago: cara de fuera PIEL_SOBRE_GRASA_MM por dentro de la piel; la de dentro, hasta
//      GRASA_DENTRO_MM de lo de debajo (distancia exacta a las mallas, sin contar lo que va dentro de él:
//      SUBCUTANEAS), sin salir por el otro lado de la envolvente y hasta GRASA_HONDO_MM. **Sin cifra del grosor:**
//      no se ha leído una fuente para esta región (la única hallada, Shankar 2014, mide un punto del deltoides y no
//      se ha leído); los milímetros de aquí son del dibujo, no clínicos.
//   4. Zonas sin rótulo en Z-Anatomy (ZONAS), de la geometría del modelo: espacio subacromial (punto medio entre el
//      acromion y la cabeza donde más se acercan), intervalo de los rotadores (centro del ligamento coracohumeral y
//      del glenohumeral superior, que lo ocupan), receso axilar (lo más bajo de la cápsula glenohumeral) y espacio
//      escapulotorácico (centro de los puntos medios entre la cara costal de la escápula y las costillas de enfrente).
// ============================================================
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GEO } from './cartilago.mjs';

const REPO = fileURLToPath(new URL('../../', import.meta.url));
const { sub, dot, cruz, unit, mas, pt, rejilla, dist, soldar, normales, refinar, recortar, sinIslas, aristasBorde, distanciaAlBorde, alisar, areaTri, suave, tercios } = GEO;

export const PIEZAS = ['piel', 'grasa_subcutanea', 'cartilago_humero', 'cartilago_glenoides', 'plexo_cordon_lateral', 'plexo_cordon_medial'];
export const ZONAS = ['espacio_subacromial', 'intervalo_de_los_rotadores', 'receso_axilar', 'espacio_escapulotoracico'];

// Recorte de exportar_hombro.py en el sistema del .glb (Y arriba, Z delante, medial = +X; centrado en la cabeza
// humeral, CENTRO en el de Blender, el que imprime el exportador).
const CENTRO = [-0.1703, 0.0264, 1.3830];
export const CORTES = { torax: 1.13 - CENTRO[2], brazo: 1.22 - CENTRO[2], cuello: 1.53 - CENTRO[2], medial: 0.035 - CENTRO[0], lineaMedia: -CENTRO[0] };
export const BRAZO = ['humero', 'fascia_braquial', 'triceps_largo', 'triceps_lateral', 'triceps_medial', 'biceps_largo', 'biceps_corto', 'braquial', 'coracobraquial',
  'nervio_radial', 'nervio_musculocutaneo', 'nervio_mediano', 'nervio_cubital', 'arteria_braquial', 'venas_braquiales', 'vena_cefalica', 'vena_basilica'];

// ---------- 1. cartílago ----------
// mm; medias de Schleich 2017, tabla 2 (sección anterior, media y posterior; zona superior, central e inferior)
export const GROSOR = {
  glenoides: { anterior: { superior: 1.4, central: 1.5, inferior: 1.5 }, media: { superior: 1.4, central: 1.5, inferior: 1.5 }, posterior: { superior: 1.4, central: 1.4, inferior: 1.4 } },
  humero: { anterior: { superior: 1.5, central: 1.5, inferior: 1.5 }, media: { superior: 1.5, central: 1.4, inferior: 1.3 }, posterior: { superior: 1.3, central: 1.3, inferior: 1.2 } },
};
export const EPS_MM = 0.15, EPS_MIN_MM = 0.02, HUECO_FRACCION = 0.4, DENTRO_MIN_MM = 0.2, BORDE_MM = 2.5, ARISTA_MM = 3;
export const RADIO_CABEZA_MM = 23.5;   // esfera de la cabeza (exportar_hombro.py, centro_cabeza(); medida del modelo)
export const RELIEVE_MM = 2.5, FRENTE_MM = 10, ISLA_MM2 = 20, AGUJERO_VERTICES = 40;

// ---------- 2. cordones ----------
// Final de las divisiones anteriores en Startup.blend (curvas de Z-Anatomy; no están en el recorte), en mm del .glb:
// las del tronco superior y medio acaban juntas (cordón lateral) y la del inferior, donde empieza el cubital (medial).
export const DIVISIONES = { lateral: [[60.0, 16.5, 11.9], [59.8, 16.3, 12.0]], medial: [[69.4, 16.1, 16.3]] };
export const RADIO_CORDON_MM = 1.0;    // el del cordón posterior del modelo (mediana de la distancia a su eje: 1,00 mm)
export const SEPARACION_MM = 1.5;      // entre la pared de la arteria y la del cordón

// ---------- 3. piel y subcutáneo (del dibujo, sin cifra) ----------
export const BRAZO_PROLONGAR_MM = 8;    // el brazo se prolonga esto por debajo de su corte, lo justo para que la piel lo cruce
// cada corte del núcleo lleva también los de encima, hasta NUCLEO_ARRIBA vóxeles (4 cm): por debajo de las costillas el
// tórax sigue recto en vez de estrecharse de golpe (el modelo no trae la pared del abdomen)
export const NUCLEO_ARRIBA = 16;
export const VOXEL_MM = 4.5, CIERRE_MM = 15, PIEL_FUERA_MM = 4, PIEL_SOBRE_GRASA_MM = 1, GRASA_DENTRO_MM = 1, GRASA_MIN_MM = 0.5, GRASA_HONDO_MM = 30, SUAVIZAR = 12;
export const SUBCUTANEAS = ['vena_cefalica', 'vena_basilica', 'vena_yugular_externa', 'bursa_acromial_subcutanea'];
// Núcleo: el modelo no tiene vísceras (decisión 4), así que el tórax y la parte de delante del cuello están huecos y la
// piel se metería por la abertura torácica superior. En cada corte horizontal se rellena la envolvente convexa de
// estas piezas (y de su reflejo al lado izquierdo); cuenta como «lo de debajo» para la piel y el subcutáneo.
export const AXIALES = p => /^(vertebra_|disco_[ct]\d|costilla_|cartilago_costal_|manubrio$|esternon_cuerpo$|esternocleidomastoideo$|escaleno_)/.test(p);

const med = a => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
const centroide = P => { const n = P.length / 3, c = [0, 0, 0]; for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c[k] += P[3 * i + k] / n; return c; };
function plano(Ps) {   // plano por mínimos cuadrados: { c, n } (n, autovector menor de la covarianza)
  const c = [0, 0, 0]; for (const p of Ps) for (let k = 0; k < 3; k++) c[k] += p[k] / Ps.length;
  const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (const p of Ps) { const d = sub(p, c); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) A[i][j] += d[i] * d[j]; }
  const pot = (M, v) => { for (let k = 0; k < 200; k++) v = unit([0, 1, 2].map(i => M[i][0] * v[0] + M[i][1] * v[1] + M[i][2] * v[2])); return v; };
  const e1 = pot(A, [1, 0.31, 0.17]), l1 = dot(e1, [0, 1, 2].map(i => dot(A[i], e1)));
  const e2 = pot(A.map((r, i) => r.map((x, j) => x - l1 * e1[i] * e1[j])), [0.23, 1, 0.37]);
  return { c, n: unit(cruz(e1, e2)) };
}
function vecinos(idx, n) { const v = Array.from({ length: n }, () => new Set()); for (let t = 0; t < idx.length; t += 3) for (let e = 0; e < 3; e++) { const a = idx[t + e], b = idx[t + (e + 1) % 3]; v[a].add(b); v[b].add(a); } return v; }
// Rellena los agujeros pequeños del criterio (grupos de vértices con f < 0 de menos de AGUJERO_VERTICES)
function sinAgujeros(idx, f) { const n = f.length, vec = vecinos(idx, n), visto = new Uint8Array(n); f = f.slice();
  for (let i = 0; i < n; i++) { if (visto[i] || f[i] >= 0 || !vec[i].size) continue; const g = [i]; visto[i] = 1; for (let k = 0; k < g.length; k++) for (const j of vec[g[k]]) if (!visto[j] && f[j] < 0) { visto[j] = 1; g.push(j); }
    if (g.length < AGUJERO_VERTICES) for (const j of g) f[j] = 0.3; }
  return f; }
const cortarPor = (S, f) => sinIslas(recortar(S.P, S.N, S.idx, sinAgujeros(S.idx, alisar(S.idx, f, 3))), ISLA_MM2 * 1e-6);
// Envolvente convexa 2D y distancia con signo a ella (positiva dentro)
function envolvente2(pts) { pts = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]); const g = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), h = [];
  for (const p of pts) { while (h.length >= 2 && g(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p); } const t = h.length + 1;
  for (const p of pts.reverse()) { while (h.length >= t && g(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p); } h.pop(); return h; }
function dentro2(h, x, y) { let d = Infinity; for (let i = 0; i < h.length; i++) { const a = h[i], b = h[(i + 1) % h.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); d = Math.min(d, ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / l); } return d; }

function cartilagos(G, puntos, informe) {
  const hum = G('humero'), esc = G('escapula'), rod = G('rodete_glenoideo'), cap = G('capsula_glenohumeral');
  const Rh = rejilla(hum.P, hum.idx), Rs = rejilla(esc.P, esc.idx), Rr = rejilla(rod.P, rod.idx), Rc = rejilla(cap.P, cap.idx);
  const trozo = (g, cerca) => { const idx = []; for (let t = 0; t < g.idx.length; t += 3) if ([0, 1, 2].some(e => cerca(pt(g.P, g.idx[t + e])))) idx.push(g.idx[t], g.idx[t + 1], g.idx[t + 2]);
    return refinar(g.P, normales(g.P, g.idx), idx, ARISTA_MM / 1000); };

  // Marco de la glenoides (el del rodete): g hacia la cabeza (lateral), s arriba, a delante
  const pr = plano(Array.from({ length: rod.P.length / 3 }, (_, i) => pt(rod.P, i)));
  const g = dot(pr.n, sub([0, 0, 0], pr.c)) > 0 ? pr.n : pr.n.map(x => -x);
  const s = unit(sub([0, 1, 0], g.map(x => x * g[1]))), a = unit(cruz(s, g)).map(x => x * (dot(cruz(s, g), [0, 0, 1]) >= 0 ? 1 : -1));
  const casco = envolvente2(Array.from({ length: rod.P.length / 3 }, (_, i) => { const p = sub(pt(rod.P, i), pr.c); return [dot(p, a), dot(p, s)]; }));

  // CABEZA HUMERAL: plano del cuello (orientación del contacto cápsula–húmero; pasa por el rótulo del cuello anatómico)
  const Sh0 = trozo(hum, p => Math.hypot(...p) < 0.04);
  const enCapsula = []; for (let i = 0; i < Sh0.P.length / 3; i++) { const p = pt(Sh0.P, i); if (dist(Rc, p, 0.004) < 0.0012) enCapsula.push(p); }
  const pc = plano(enCapsula), ejeCabeza = dot(pc.n, puntos.fosa_glenoidea) > dot(pc.n, puntos.tuberculo_mayor) ? pc.n : pc.n.map(x => -x);
  const dCuello = dot(ejeCabeza, puntos.cuello_anatomico);
  const fh = []; for (let i = 0; i < Sh0.P.length / 3; i++) { const p = pt(Sh0.P, i), res = Math.hypot(...p) * 1000 - RADIO_CABEZA_MM;
    fh.push(Math.min((dot(ejeCabeza, p) - dCuello) * 1000, RELIEVE_MM - res)); }
  const Sh = cortarPor(Sh0, fh);

  // GLENOIDES: lo que mira a la cabeza, cerca de ella y dentro del rodete
  const Sg0 = trozo(esc, p => Math.hypot(...sub(p, puntos.fosa_glenoidea)) < 0.035);
  const fg = []; for (let i = 0; i < Sg0.P.length / 3; i++) { const p = pt(Sg0.P, i), n = pt(Sg0.N, i), q = sub(p, pr.c);
    fg.push(Math.min((dot(n, unit(sub([0, 0, 0], p))) - 0.4) * 10, FRENTE_MM - dist(Rh, p, 0.015, n) * 1000, dentro2(casco, dot(q, a), dot(q, s)) * 1000)); }
  const Sg = cortarPor(Sg0, fg);

  // Grosor por sección (a lo largo de a) y zona (a lo largo de s), por tercios de cada pieza
  const grosor = (S, T) => { const n = S.P.length / 3, ua = [], us = []; for (let i = 0; i < n; i++) { const p = pt(S.P, i); ua.push(dot(p, a)); us.push(dot(p, s)); }
    const [a0, a1, s0, s1] = [Math.min(...ua), Math.max(...ua), Math.min(...us), Math.max(...us)];
    return Array.from({ length: n }, (_, i) => { const u = (us[i] - s0) / (s1 - s0), de = sec => tercios(u, T[sec].inferior, T[sec].central, T[sec].superior);
      return tercios((ua[i] - a0) / (a1 - a0), de('posterior'), de('media'), de('anterior')); }); };
  const hueco = (p, Rs_) => Math.min(...Rs_.map(R => dist(R, p, 0.004)));
  const cascara = (id, S, gr, enfrente) => { const n = S.P.length / 3, borde = distanciaAlBorde(S.P, S.idx), P = [], N = [], idx = [], eps = [], tt = [];
    for (let i = 0; i < n; i++) { const p = pt(S.P, i), nn = pt(S.N, i), e = Math.min(EPS_MM, Math.max(EPS_MIN_MM, HUECO_FRACCION * hueco(p, enfrente) * 1000)); eps.push(e); P.push(...mas(p, nn, e / 1000)); N.push(...nn); }
    for (let i = 0; i < n; i++) { const p = pt(S.P, i), nn = pt(S.N, i), t = Math.max(DENTRO_MIN_MM, gr[i] * suave(borde[i] * 1000 / BORDE_MM) - eps[i]); tt.push(t + eps[i]); P.push(...mas(p, nn, -t / 1000)); N.push(-nn[0], -nn[1], -nn[2]); }
    for (let t = 0; t < S.idx.length; t += 3) { const [x, y, z] = [S.idx[t], S.idx[t + 1], S.idx[t + 2]]; idx.push(x, y, z, n + x, n + z, n + y); }
    for (const [x, y] of aristasBorde(S.idx)) idx.push(y, x, n + x, y, n + x, n + y);
    let area = 0; for (let t = 0; t < S.idx.length; t += 3) area += areaTri(S.P, S.idx[t], S.idx[t + 1], S.idx[t + 2]);
    const gs = tt.slice().sort((x, y) => x - y);
    informe[id] = { triangulos: idx.length / 3, area_cm2: +(area * 1e4).toFixed(1), partes: S.componentes, bordes: aristasBorde(S.idx).length,
      grosor_mm: { min: +gs[0].toFixed(2), mediana: +med(gs).toFixed(2), max: +gs.at(-1).toFixed(2) }, eps_reducidos: eps.filter(e => e < EPS_MM - 1e-9).length };
    return { P, idx }; };
  // Casquete: ángulo máximo alrededor de su eje, y cuánto del contacto con la glenoides queda dentro
  let semi = 0; for (let i = 0; i < Sh.P.length / 3; i++) semi = Math.max(semi, Math.acos(Math.min(1, dot(unit(pt(Sh.P, i)), ejeCabeza))) * 180 / Math.PI);
  informe.casquete = { eje: ejeCabeza.map(x => +x.toFixed(3)), plano_mm: +(dCuello * 1000).toFixed(1), semiangulo: +semi.toFixed(0) };
  return {
    cartilago_humero: cascara('cartilago_humero', Sh, grosor(Sh, GROSOR.humero), [Rs, Rr]),
    cartilago_glenoides: cascara('cartilago_glenoides', Sg, grosor(Sg, GROSOR.glenoides), [Rh, Rr]),
  };
}

// ---------- 2. cordones ----------
// Eje de un tubo de Z-Anatomy: rebanadas a lo largo de su dirección principal
function eje(g, paso = 0.003) { const n = g.P.length / 3, c = centroide(g.P); let a = 0, b = 0; const d = (i, p) => Math.hypot(...sub(pt(g.P, i), p));
  for (let i = 0; i < n; i++) if (d(i, c) > d(a, c)) a = i; for (let i = 0; i < n; i++) if (d(i, pt(g.P, a)) > d(b, pt(g.P, a))) b = i;
  const t = unit(sub(pt(g.P, b), pt(g.P, a))), o = pt(g.P, a), L = dot(sub(pt(g.P, b), o), t), k = Math.ceil(L / paso), cajas = Array.from({ length: k + 1 }, () => [0, 0, 0, 0]);
  for (let i = 0; i < n; i++) { const p = pt(g.P, i), j = Math.min(k, Math.max(0, Math.round(dot(sub(p, o), t) / paso))); cajas[j][0] += p[0]; cajas[j][1] += p[1]; cajas[j][2] += p[2]; cajas[j][3]++; }
  const E = cajas.filter(x => x[3]).map(x => [x[0] / x[3], x[1] / x[3], x[2] / x[3]]);
  const r = []; for (let i = 0; i < n; i++) { const p = pt(g.P, i); let m = Infinity; for (const e of E) m = Math.min(m, Math.hypot(...sub(p, e))); r.push(m); }
  return { E, t, radio: med(r) }; }
function tubo(C, radio, lados = 12) {   // tubo cerrado a lo largo de la polilínea C
  const P = [], idx = [], n = C.length; let ref = [0, 0, 1];
  for (let i = 0; i < n; i++) { const t = unit(sub(C[Math.min(n - 1, i + 1)], C[Math.max(0, i - 1)])); let u = sub(ref, t.map(x => x * dot(ref, t))); if (Math.hypot(...u) < 1e-6) u = sub([1, 0, 0], t.map(x => x * t[0])); u = unit(u); ref = u; const v = cruz(t, u);
    for (let k = 0; k < lados; k++) { const f = 2 * Math.PI * k / lados; P.push(...mas(C[i], mas(u.map(x => x * Math.cos(f)), v, Math.sin(f)), radio)); } }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < lados; k++) { const a = i * lados + k, b = i * lados + (k + 1) % lados, c = a + lados, d = b + lados; idx.push(a, c, b, b, c, d); }
  const c0 = P.length / 3; P.push(...C[0]); const c1 = P.length / 3; P.push(...C[n - 1]);
  for (let k = 0; k < lados; k++) { idx.push(c0, k, (k + 1) % lados); idx.push(c1, (n - 1) * lados + (k + 1) % lados, (n - 1) * lados + k); }
  return { P, idx }; }
function cordones(G, informe) {
  const art = eje(G('arteria_axilar')), pm = G('pectoral_menor'), RADIO = RADIO_CORDON_MM / 1000;
  // la arteria, de arriba (medial, junto a la subclavia) abajo (hacia el brazo)
  const A = art.E[0][0] > art.E.at(-1)[0] ? art.E : art.E.slice().reverse(), t = unit(sub(A.at(-1), A[0]));
  // borde inferior del pectoral menor: último punto del eje que el músculo tapa por delante (a menos de 6 mm en planta frontal)
  let fin = 0; for (let i = 0; i < A.length; i++) { const p = A[i]; for (let j = 0; j < pm.P.length / 3; j++) { const q = pt(pm.P, j); if (q[2] > p[2] && Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.006) { fin = i; break; } } }
  const arriba = unit(sub([0, 1, 0], t.map(x => x * t[1])));
  const sale = {};
  for (const [lado, dir] of [['lateral', arriba], ['medial', arriba.map(x => -x)]]) {
    const S = DIVISIONES[lado].reduce((s, p) => mas(s, p.map(x => x / 1000 / DIVISIONES[lado].length)), [0, 0, 0]);
    let i0 = 0; for (let i = 0; i < A.length; i++) if (Math.hypot(...sub(A[i], S)) < Math.hypot(...sub(A[i0], S))) i0 = i;
    const off0 = sub(S, A[i0]), lejos = art.radio + RADIO + SEPARACION_MM / 1000, C = [S];
    for (let i = i0 + 1; i <= Math.max(fin, i0 + 3); i++) { const w = suave((i - i0) / Math.max(1, Math.max(fin, i0 + 3) - i0));
      C.push(mas(A[i], mas(off0.map(x => x * (1 - w)), dir, lejos * w))); }
    // alisado (sin mover los extremos) y paso de 1,5 mm
    for (let v = 0; v < 6; v++) for (let i = 1; i < C.length - 1; i++) C[i] = C[i].map((x, k) => 0.5 * x + 0.25 * (C[i - 1][k] + C[i + 1][k]));
    const D = [C[0]]; for (let i = 1; i < C.length; i++) { const k = Math.ceil(Math.hypot(...sub(C[i], C[i - 1])) / 0.0015); for (let j = 1; j <= k; j++) D.push(mas(C[i - 1], sub(C[i], C[i - 1]), j / k)); }
    let largo = 0; for (let i = 1; i < D.length; i++) largo += Math.hypot(...sub(D[i], D[i - 1]));
    sale[`plexo_cordon_${lado}`] = tubo(D, RADIO);
    informe[`plexo_cordon_${lado}`] = { largo_mm: +(largo * 1000).toFixed(0), desde: S.map(x => +(x * 1000).toFixed(1)), hasta: D.at(-1).map(x => +(x * 1000).toFixed(1)), radio_mm: RADIO_CORDON_MM };
  }
  informe.arteria_axilar = { radio_mm: +(art.radio * 1000).toFixed(2), borde_pectoral_menor: A[fin].map(x => +(x * 1000).toFixed(1)) };
  return sale;
}

// ---------- 3. piel y subcutáneo ----------
const INF = 1e12;
function edt1(f, n, d, v, z) { let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
  for (let q = 1; q < n; q++) { let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); while (s <= z[k]) { k--; s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]); } k++; v[k] = q; z[k] = s; z[k + 1] = INF; }
  k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + f[v[k]]; } }
// Distancia euclídea (en vóxeles) a las celdas marcadas (Felzenszwalb y Huttenlocher)
function edt(marca, [nx, ny, nz]) { const D = new Float64Array(nx * ny * nz); for (let i = 0; i < D.length; i++) D[i] = marca[i] ? 0 : INF;
  const m = Math.max(nx, ny, nz), f = new Float64Array(m), d = new Float64Array(m), v = new Int32Array(m), z = new Float64Array(m + 1);
  const pasada = (n, base, paso) => { for (let q = 0; q < n; q++) f[q] = D[base + q * paso]; edt1(f, n, d, v, z); for (let q = 0; q < n; q++) D[base + q * paso] = d[q]; };
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) pasada(nx, (k * ny + j) * nx, 1);
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) pasada(ny, k * ny * nx + i, nx);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) pasada(nz, j * nx + i, nx * ny);
  for (let i = 0; i < D.length; i++) D[i] = Math.sqrt(D[i]); return D; }
// Surface nets: superficie F = 0 (dentro F > 0), con las normales hacia fuera
function superficie(F, [nx, ny, nz], o, h) {
  const at = (i, j, k) => F[(k * ny + j) * nx + i], celda = new Int32Array(nx * ny * nz).fill(-1), P = [], idx = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], esq = Array.from({ length: 8 }, (_, c) => [c & 1, (c >> 1) & 1, (c >> 2) & 1]);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const val = esq.map(([a, b, c]) => at(i + a, j + b, k + c)); let dentro = 0; for (const x of val) if (x > 0) dentro++; if (!dentro || dentro === 8) continue;
    const s = [0, 0, 0]; let m = 0; for (const [a, b] of E) { if ((val[a] > 0) === (val[b] > 0)) continue; const w = val[a] / (val[a] - val[b]); for (let q = 0; q < 3; q++) s[q] += esq[a][q] + (esq[b][q] - esq[a][q]) * w; m++; }
    celda[(k * ny + j) * nx + i] = P.length / 3; P.push(o[0] + (i + s[0] / m) * h, o[1] + (j + s[1] / m) * h, o[2] + (k + s[2] / m) * h); }
  const C = (i, j, k) => celda[(k * ny + j) * nx + i];
  const quad = (a, b, c, d, fuera) => { if ([a, b, c, d].some(x => x < 0)) return; if (!fuera) [b, d] = [d, b];
    const l1 = Math.hypot(...sub(pt(P, a), pt(P, c))), l2 = Math.hypot(...sub(pt(P, b), pt(P, d)));
    if (l1 < l2) idx.push(a, b, c, a, c, d); else idx.push(a, b, d, b, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = at(i, j, k) > 0; if (a !== (at(i + 1, j, k) > 0)) quad(C(i, j - 1, k - 1), C(i, j, k - 1), C(i, j, k), C(i, j - 1, k), a); }
  for (let k = 1; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = at(i, j, k) > 0; if (a !== (at(i, j + 1, k) > 0)) quad(C(i - 1, j, k - 1), C(i - 1, j, k), C(i, j, k), C(i, j, k - 1), a); }
  for (let k = 0; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = at(i, j, k) > 0; if (a !== (at(i, j, k + 1) > 0)) quad(C(i - 1, j - 1, k), C(i, j - 1, k), C(i, j, k), C(i - 1, j, k), a); }
  return compactar(P, idx);
}
function compactar(P, idx) { const nuevo = new Map(), Q = []; const I = idx.map(i => { if (!nuevo.has(i)) { nuevo.set(i, Q.length / 3); Q.push(...pt(P, i)); } return nuevo.get(i); }); return { P: Q, idx: I }; }
function taubin(S, veces, fijo = () => false) { const n = S.P.length / 3, vec = vecinos(S.idx, n).map(s => [...s]); let P = S.P.slice();
  const paso = l => { const Q = P.slice(); for (let i = 0; i < n; i++) { if (!vec[i].length || fijo(i)) continue; const m = [0, 0, 0]; for (const j of vec[i]) for (let q = 0; q < 3; q++) m[q] += P[3 * j + q] / vec[i].length; for (let q = 0; q < 3; q++) Q[3 * i + q] = P[3 * i + q] + l * (m[q] - P[3 * i + q]); } P = Q; };
  for (let v = 0; v < veces; v++) { paso(0.5); paso(-0.53); } return { P, idx: S.idx }; }
function mayorParte(S) { const n = S.P.length / 3, padre = Int32Array.from({ length: n }, (_, i) => i), raiz = i => { while (padre[i] !== i) { padre[i] = padre[padre[i]]; i = padre[i]; } return i; };
  for (let t = 0; t < S.idx.length; t += 3) { padre[raiz(S.idx[t])] = raiz(S.idx[t + 1]); padre[raiz(S.idx[t + 1])] = raiz(S.idx[t + 2]); }
  const cuenta = new Map(); for (let t = 0; t < S.idx.length; t += 3) { const r = raiz(S.idx[t]); cuenta.set(r, (cuenta.get(r) || 0) + 1); }
  const r0 = [...cuenta.entries()].sort((a, b) => b[1] - a[1])[0][0], idx = []; for (let t = 0; t < S.idx.length; t += 3) if (raiz(S.idx[t]) === r0) idx.push(S.idx[t], S.idx[t + 1], S.idx[t + 2]);
  return { ...compactar(S.P, idx), partes: cuenta.size }; }

function pielYGrasa(mallas, informe) {
  const h = VOXEL_MM / 1000, M = 0.03, todo = []; for (const g of Object.values(mallas)) todo.push(g.P);
  const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity]; for (const P of todo) for (let i = 0; i < P.length; i++) { mn[i % 3] = Math.min(mn[i % 3], P[i]); mx[i % 3] = Math.max(mx[i % 3], P[i]); }
  const o = [mn[0] - M, CORTES.torax - M, mn[2] - M], fin = [CORTES.medial + M, CORTES.cuello + M, mx[2] + M];
  const dims = [0, 1, 2].map(q => Math.ceil((fin[q] - o[q]) / h) + 1), [nx, ny, nz] = dims, N = nx * ny * nz, id = (i, j, k) => (k * ny + j) * nx + i;
  const vox = (p, q) => Math.round((p - o[q]) / h);
  // marcas: todo, lo de debajo del subcutáneo (sin SUBCUTANEAS) y el brazo
  const todoM = new Uint8Array(N), debajo = new Uint8Array(N), brazo = new Uint8Array(N), axial = new Uint8Array(N);
  for (const [nombre, g] of Object.entries(mallas)) { const sb = SUBCUTANEAS.includes(nombre), br = BRAZO.includes(nombre), ax = AXIALES(nombre);
    for (let t = 0; t < g.idx.length; t += 3) { const a = pt(g.P, g.idx[t]), b = pt(g.P, g.idx[t + 1]), c = pt(g.P, g.idx[t + 2]);
      const l = Math.max(Math.hypot(...sub(a, b)), Math.hypot(...sub(b, c)), Math.hypot(...sub(c, a))), k = Math.max(1, Math.ceil(l / (h / 2)));
      for (let u = 0; u <= k; u++) for (let v = 0; v <= k - u; v++) { const p = [0, 1, 2].map(q => a[q] + (b[q] - a[q]) * u / k + (c[q] - a[q]) * v / k), i = vox(p[0], 0), j = vox(p[1], 1), kk = vox(p[2], 2);
        if (i < 0 || j < 0 || kk < 0 || i >= nx || j >= ny || kk >= nz) continue; const x = id(i, j, kk); todoM[x] = 1; if (!sb) debajo[x] = 1; if (br) brazo[x] = 1; if (ax) axial[x] = 1; } } }
  // prolongar más allá de los cortes: el brazo hacia abajo, el tórax hacia abajo, el cuello hacia arriba y el lado izquierdo reflejado
  const jBrazo = vox(CORTES.brazo, 1) + 1, jTorax = vox(CORTES.torax, 1) + 1, jCuello = vox(CORTES.cuello, 1) - 1;
  const jBrazoFin = Math.max(0, jBrazo - Math.round(BRAZO_PROLONGAR_MM / VOXEL_MM));
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) if (brazo[id(i, jBrazo, k)]) for (let j = jBrazoFin; j < jBrazo; j++) { const x = id(i, j, k); todoM[x] = debajo[x] = brazo[x] = 1; }
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { for (let j = 0; j < jTorax; j++) { const x = id(i, j, k), y = id(i, jTorax, k); todoM[x] |= todoM[y]; debajo[x] |= debajo[y]; brazo[x] |= brazo[y]; axial[x] |= axial[y]; }
    for (let j = jCuello + 1; j < ny; j++) { const x = id(i, j, k), y = id(i, jCuello, k); todoM[x] = todoM[y]; debajo[x] = debajo[y]; axial[x] = axial[y]; } }
  // reflejo desde la línea media (no desde el plano medial: ahí quedaba un escalón), sumado a lo que ya cruza la línea media
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const xi = o[0] + i * h; if (xi <= CORTES.lineaMedia) continue; const ir = vox(2 * CORTES.lineaMedia - xi, 0); if (ir < 0) continue;
    const x = id(i, j, k), y = id(ir, j, k); todoM[x] |= todoM[y]; debajo[x] |= debajo[y]; axial[x] |= axial[y]; }
  // núcleo: envolvente convexa de lo axial en cada corte horizontal (con su reflejo, aunque caiga fuera de la rejilla)
  let nucleo = 0;
  const espejo = 2 * (CORTES.lineaMedia - o[0]) / h, cortes = Array.from({ length: ny }, () => []);
  for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) if (axial[id(i, j, k)]) cortes[j].push([i, k], [espejo - i, k]);
  for (let j = 0; j < ny; j++) { const pts = []; for (let q = Math.max(0, j - 2); q <= Math.min(ny - 1, j + NUCLEO_ARRIBA); q++) pts.push(...cortes[q]);   // con los de encima: sin escalones
    if (pts.length < 3) continue; const env = envolvente2(pts);
    for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) if (dentro2(env, i, k) >= 0) { const x = id(i, j, k); if (!todoM[x]) nucleo++; todoM[x] = debajo[x] = 1; } }
  const D = edt(todoM, dims), Dd = edt(debajo, dims), Db = edt(brazo, dims);
  // resto (sin el brazo), para saber de qué lado del corte del brazo queda cada punto
  const resto = new Uint8Array(N); for (let x = 0; x < N; x++) resto[x] = todoM[x] && !brazo[x] ? 1 : 0; const Dr = edt(resto, dims);
  // aire de fuera: desde los lados (no desde abajo ni desde el plano medial, que dan al interior del tórax), por donde no cabe la bola de cierre
  const R = CIERRE_MM / VOXEL_MM, fuera = new Uint8Array(N), cola = new Int32Array(N); let n = 0;
  const sembrar = x => { if (!fuera[x] && D[x] > R) { fuera[x] = 1; cola[n++] = x; } };
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) sembrar(id(0, j, k));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { sembrar(id(i, j, 0)); sembrar(id(i, j, nz - 1)); }
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) sembrar(id(i, ny - 1, k));
  for (let q = 0; q < n; q++) { const x = cola[q], i = x % nx, j = Math.floor(x / nx) % ny, k = Math.floor(x / (nx * ny));
    if (i > 0) sembrar(x - 1); if (i < nx - 1) sembrar(x + 1); if (j > 0) sembrar(x - nx); if (j < ny - 1) sembrar(x + nx); if (k > 0) sembrar(x - nx * ny); if (k < nz - 1) sembrar(x + nx * ny); }
  const H = edt(fuera, dims);   // distancia al aire de fuera (vóxeles); la envolvente cerrada está en H = R
  // dentro del recorte (> 0): los planos, y en el brazo (más cerca de él que de lo demás) el corte del brazo; continuo
  const corte = (x, y, z, brazoMenosResto) => Math.min(y - CORTES.torax, CORTES.cuello - y, CORTES.medial - x, Math.max(y - CORTES.brazo, brazoMenosResto * h)) / h;
  const sPiel = R - PIEL_FUERA_MM / VOXEL_MM, Fp = new Float64Array(N);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = id(i, j, k), borde = i === 0 || j === 0 || k === 0 || i === nx - 1 || j === ny - 1 || k === nz - 1;
    Fp[x] = borde ? -1 : H[x] - sPiel; }
  // valor de un campo en un punto, interpolado entre los ocho vóxeles de alrededor
  const muestra = (F, p) => { const u = [0, 1, 2].map(q => Math.min(dims[q] - 1.001, Math.max(0, (p[q] - o[q]) / h))), b0 = u.map(Math.floor), w = u.map((x, q) => x - b0[q]); let s = 0;
    for (let c = 0; c < 8; c++) { const d = [c & 1, (c >> 1) & 1, (c >> 2) & 1]; s += F(id(b0[0] + d[0], b0[1] + d[1], b0[2] + d[2])) * d.reduce((m, e, q) => m * (e ? w[q] : 1 - w[q]), 1); } return s; };
  const enBrazo = p => muestra(x => Db[x] - Dr[x], p);
  // piel: la superficie, suavizada, cortada por los planos y con su parte mayor
  let piel = taubin(superficie(Fp, dims, o, h), SUAVIZAR);
  // cortada por los planos del tórax, el cuello y el medial; luego por el del brazo, quitando de lo de debajo solo lo
  // que es del brazo (las partes más cerca de él que de lo demás); el costado del tórax bajo el brazo se queda
  const Np = normales(piel.P, piel.idx), porVertice = (S, fn) => Array.from({ length: S.P.length / 3 }, (_, i) => fn(pt(S.P, i)));
  const A = recortar(piel.P, Np, piel.idx, porVertice(piel, p => corte(p[0], p[1], p[2], Infinity)));
  // muñón del brazo: lo que queda por debajo de su corte, en la franja de la prolongación y más cerca del brazo que de lo demás
  const franja = CORTES.brazo - (BRAZO_PROLONGAR_MM + PIEL_FUERA_MM + 2 * VOXEL_MM) / 1000;
  const B = recortar(A.P, A.N, A.idx, porVertice(A, p => Math.max((p[1] - CORTES.brazo) / h, (franja - p[1]) / h, enBrazo(p))));
  piel = mayorParte({ P: B.P, idx: B.idx });
  // subcutáneo: cáscara cerrada bajo la piel (como el cartílago): cara de fuera PIEL_SOBRE_GRASA_MM por dentro de la piel;
  // la de dentro, hasta GRASA_DENTRO_MM por fuera de lo de debajo (alisado, sin pasar de ahí), entre GRASA_MIN_MM y
  // GRASA_HONDO_MM; paredes en los bordes de la piel (los cortes)
  const nv = piel.P.length / 3, Npiel = normales(piel.P, piel.idx), vec = vecinos(piel.idx, nv);
  // distancia exacta de cada vértice de la piel a lo de debajo (las mallas, no los vóxeles): la cara de dentro, a lo
  // largo de la normal, nunca llega a menos de GRASA_DENTRO_MM de nada
  const bajo = { P: [], idx: [] }; for (const [nombre, g] of Object.entries(mallas)) { if (SUBCUTANEAS.includes(nombre)) continue; const o0 = bajo.P.length / 3; bajo.P.push(...g.P); for (const i of g.idx) bajo.idx.push(i + o0); }
  const Rb = rejilla(bajo.P, bajo.idx, 0.008), topeMm = GRASA_HONDO_MM + PIEL_SOBRE_GRASA_MM + GRASA_DENTRO_MM;
  const hasta = Array.from({ length: nv }, (_, i) => dist(Rb, pt(piel.P, i), topeMm / 1000) * 1000 - PIEL_SOBRE_GRASA_MM - GRASA_DENTRO_MM);
  // normales de la cara de dentro: en los bordes (los cortes), dentro del plano de su corte, para que la pared quede en él
  const plana = Array.from({ length: nv }, (_, i) => { const p = pt(piel.P, i), n = pt(Npiel, i).slice(), e = 5e-4;
    if (Math.abs(p[1] - CORTES.torax) < e || Math.abs(p[1] - CORTES.cuello) < e || Math.abs(p[1] - CORTES.brazo) < e) n[1] = 0;
    if (Math.abs(p[0] - CORTES.medial) < e) n[0] = 0; return unit(n); });
  // y sin salir de la envolvente por el otro lado (zonas finas): se avanza por la normal mientras se siga dentro
  const salida = Array.from({ length: nv }, (_, i) => { const p = pt(piel.P, i), n = plana[i]; let t = 0;
    while (t < GRASA_HONDO_MM && muestra(x => H[x], mas(p, n, -(PIEL_SOBRE_GRASA_MM + t + 1) / 1000)) > sPiel + 0.1) t += 0.5; return t; });
  for (let i = 0; i < nv; i++) hasta[i] = Math.min(hasta[i], salida[i]);
  let gr = hasta.map(t => Math.min(GRASA_HONDO_MM, Math.max(GRASA_MIN_MM, t)));
  for (let v = 0; v < 6; v++) gr = gr.map((t, i) => { let m = 0; for (const j of vec[i]) m += gr[j] / vec[i].size; return Math.max(GRASA_MIN_MM, Math.min(hasta[i], 0.5 * t + 0.5 * m)); });
  const Pg = [], Ig = [];
  for (let i = 0; i < nv; i++) Pg.push(...mas(pt(piel.P, i), plana[i], -PIEL_SOBRE_GRASA_MM / 1000));
  for (let i = 0; i < nv; i++) Pg.push(...mas(pt(piel.P, i), plana[i], -(PIEL_SOBRE_GRASA_MM + gr[i]) / 1000));
  for (let t = 0; t < piel.idx.length; t += 3) { const [a, b, c] = [piel.idx[t], piel.idx[t + 1], piel.idx[t + 2]]; Ig.push(a, b, c, nv + a, nv + c, nv + b); }
  for (const [a, b] of aristasBorde(piel.idx)) Ig.push(b, a, nv + a, b, nv + a, nv + b);
  const grasa = { P: Pg, idx: Ig };
  const gs = gr.slice().sort((x, y) => x - y);
  informe.nucleo = { voxeles: nucleo };
  informe.piel = { triangulos: piel.idx.length / 3, partes_antes: piel.partes, bordes: aristasBorde(piel.idx).length, rejilla: dims };
  informe.grasa_subcutanea = { triangulos: grasa.idx.length / 3, bordes: aristasBorde(grasa.idx).length, grosor_mm: { min: +gs[0].toFixed(1), mediana: +med(gs).toFixed(1), p90: +gs[Math.floor(gs.length * 0.9)].toFixed(1), max: +gs.at(-1).toFixed(1) } };
  return { piel: { P: piel.P, idx: piel.idx }, grasa_subcutanea: { P: grasa.P, idx: grasa.idx } };
}

// ---------- 4. zonas ----------
function zonas(G, puntos) {
  const esc = G('escapula'), hum = G('humero'), Rh = rejilla(hum.P, hum.idx), z = {};
  const cerca = (R, p, tope) => { const { P, idx, m, celda, f, k } = R; let mejor = null, dm = tope; const r = Math.ceil(tope / celda), c = p.map(f);
    for (let x = c[0] - r; x <= c[0] + r; x++) for (let y = c[1] - r; y <= c[1] + r; y++) for (let w = c[2] - r; w <= c[2] + r; w++) for (const t of m.get(k(x, y, w)) || []) { const q = GEO.cercaTri(p, pt(P, idx[t]), pt(P, idx[t + 1]), pt(P, idx[t + 2])), d = Math.hypot(...sub(q, p)); if (d < dm) { dm = d; mejor = q; } }
    return mejor && { q: mejor, d: dm }; };
  // espacio subacromial: el par acromion–cabeza más cercano (la parte de la escápula por encima de la cabeza y por fuera de la glenoides)
  let par = null; for (let i = 0; i < esc.P.length / 3; i++) { const p = pt(esc.P, i); if (p[1] < 0.015 || Math.hypot(...sub(p, puntos.acromion)) > 0.025) continue; const c = cerca(Rh, p, 0.02); if (c && (!par || c.d < par.d)) par = { p, ...c }; }
  z.espacio_subacromial = mas(par.p, sub(par.q, par.p), 0.5);
  // intervalo de los rotadores: centro del coracohumeral y del glenohumeral superior
  const ch = G('coracohumeral'), gs = G('glenohumeral_superior'); z.intervalo_de_los_rotadores = centroide([...ch.P, ...gs.P]);
  // receso axilar: lo más bajo de la cápsula (3 mm)
  const cap = G('capsula_glenohumeral'); let y0 = Infinity; for (let i = 1; i < cap.P.length; i += 3) y0 = Math.min(y0, cap.P[i]);
  const bajo = []; for (let i = 0; i < cap.P.length / 3; i++) if (cap.P[3 * i + 1] < y0 + 0.003) bajo.push(...pt(cap.P, i)); z.receso_axilar = centroide(bajo);
  // espacio escapulotorácico: puntos medios entre la cara costal de la escápula y la costilla de enfrente (a menos de 25 mm)
  const cost = { P: [], idx: [] }; for (let c = 2; c <= 8; c++) { const g = G(`costilla_${c}`), o = cost.P.length / 3; cost.P.push(...g.P); cost.idx.push(...g.idx.map(i => i + o)); }
  const Rc = rejilla(cost.P, cost.idx, 0.01), Ns = normales(esc.P, esc.idx), medios = [];
  for (let i = 0; i < esc.P.length / 3; i++) { const p = pt(esc.P, i), c = cerca(Rc, p, 0.025); if (c && dot(pt(Ns, i), sub(c.q, p)) > 0.5 * c.d) medios.push(...mas(p, sub(c.q, p), 0.5)); }
  z.espacio_escapulotoracico = centroide(medios);
  return Object.fromEntries(Object.entries(z).map(([k, v]) => [k, v.map(x => +x.toFixed(5))]));
}

// ---------- escritura ----------
export async function dibujar(glbBuffer, puntos) {
  await import(REPO + 'tests/dom-shim.mjs');
  const THREE = await import(REPO + 'lib/vendor/three/three.module.js');
  const { GLTFLoader } = await import(REPO + 'lib/vendor/three/addons/loaders/GLTFLoader.js');
  const b = Buffer.from(glbBuffer), lj = b.readUInt32LE(12), J = JSON.parse(b.subarray(20, 20 + lj)), bin0 = 20 + lj + 8, binLen = b.readUInt32LE(20 + lj);
  if ((J.extensionsUsed || []).includes('EXT_meshopt_compression')) throw new Error('el .glb está comprimido: pásalo antes por descomprimir.mjs');
  // Si ya trae lo dibujado (el .glb publicado, descomprimido), se quita y se rehace: sus nodos salen de la escena y
  // sus mallas se quedan sin usar (gltfpack las descarta al comprimir). El hombro no tiene jerarquía de nodos.
  const viejos = new Set(J.nodes.map((x, i) => PIEZAS.includes(x.name) ? i : -1).filter(i => i >= 0));
  if (viejos.size) { if (J.nodes.some(x => x.children?.length)) throw new Error('nodos con hijos: no se pueden quitar las piezas dibujadas');
    const nuevo = new Map(); J.nodes = J.nodes.filter((x, i) => { if (viejos.has(i)) return false; nuevo.set(i, nuevo.size); return true; });
    for (const e of J.scenes) e.nodes = e.nodes.filter(i => !viejos.has(i)).map(i => nuevo.get(i)); }
  const gltf = await new Promise((ok, ko) => new GLTFLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', ok, ko));
  gltf.scene.updateMatrixWorld(true);
  const mallas = {}; const v = new THREE.Vector3();
  gltf.scene.traverse(o => { if (!o.isMesh || PIEZAS.includes(o.name)) return; const p = o.geometry.attributes.position, P = []; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); P.push(v.x, v.y, v.z); }
    mallas[o.name] = { P, idx: Array.from(o.geometry.index.array) }; });
  const soldadas = {}, G = id => { if (!mallas[id]) throw new Error(`${id}: no está en el .glb`); return (soldadas[id] ??= soldar(mallas[id].P, mallas[id].idx)); };
  const informe = {};
  const piezas = { ...pielYGrasa(mallas, informe), ...cartilagos(G, puntos, informe), ...cordones(G, informe) };
  const zz = zonas(G, puntos);

  const partes = [b.subarray(bin0, bin0 + binLen)]; let largo = binLen;
  const anadir = (datos, acc, target) => { while (largo % 4) { partes.push(Buffer.alloc(1)); largo++; } const buf = Buffer.from(datos.buffer, datos.byteOffset, datos.byteLength); partes.push(buf);
    J.bufferViews.push({ buffer: 0, byteOffset: largo, byteLength: buf.length, target }); largo += buf.length; J.accessors.push({ ...acc, bufferView: J.bufferViews.length - 1 }); return J.accessors.length - 1; };
  for (const id of PIEZAS) { const S = piezas[id], n = S.P.length / 3, Nn = normales(S.P, S.idx);
    const pos = Float32Array.from(S.P), nor = Float32Array.from(Nn), mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < pos.length; i++) { mn[i % 3] = Math.min(mn[i % 3], pos[i]); mx[i % 3] = Math.max(mx[i % 3], pos[i]); }
    const pr = { attributes: { POSITION: anadir(pos, { componentType: 5126, count: n, type: 'VEC3', min: mn, max: mx }, 34962), NORMAL: anadir(nor, { componentType: 5126, count: n, type: 'VEC3' }, 34962) },
      indices: anadir(n > 65535 ? Uint32Array.from(S.idx) : Uint16Array.from(S.idx), { componentType: n > 65535 ? 5125 : 5123, count: S.idx.length, type: 'SCALAR' }, 34963) };
    J.meshes.push({ name: id, primitives: [pr] }); J.nodes.push({ name: id, mesh: J.meshes.length - 1 }); J.scenes[J.scene || 0].nodes.push(J.nodes.length - 1);
    informe[id] = { ...(informe[id] || {}), triangulos: S.idx.length / 3 }; }
  while (largo % 4) { partes.push(Buffer.alloc(1)); largo++; }
  J.buffers = [{ byteLength: largo }];
  let js = Buffer.from(JSON.stringify(J)); if (js.length % 4) js = Buffer.concat([js, Buffer.alloc(4 - js.length % 4, 0x20)]);
  const cab = Buffer.alloc(12), cj = Buffer.alloc(8), cb = Buffer.alloc(8);
  cab.writeUInt32LE(0x46546C67, 0); cab.writeUInt32LE(2, 4); cab.writeUInt32LE(12 + 8 + js.length + 8 + largo, 8);
  cj.writeUInt32LE(js.length, 0); cj.writeUInt32LE(0x4E4F534A, 4); cb.writeUInt32LE(largo, 0); cb.writeUInt32LE(0x004E4942, 4);
  return { glb: Buffer.concat([cab, cj, js, cb, ...partes]), zonas: zz, informe };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2), ip = args.indexOf('--puntos'), rutaPuntos = ip >= 0 ? args.splice(ip, 2)[1] : null, [entrada, salida] = args;
  if (!entrada || !salida) { console.error('Uso: node tools/modelo-3d/hombro-dibujadas.mjs <entrada.glb> <salida.glb> [--puntos modelos/hombro-puntos.json]'); process.exit(1); }
  const puntos = JSON.parse(readFileSync(rutaPuntos || REPO + 'modelos/hombro-puntos.json', 'utf8'));
  const { glb, zonas: zz, informe } = await dibujar(readFileSync(entrada), puntos);
  writeFileSync(salida, glb);
  for (const [id, r] of Object.entries(informe)) console.log(id, JSON.stringify(r));
  console.log('zonas', JSON.stringify(zz));
  if (rutaPuntos) { for (const k of ZONAS) delete puntos[k]; writeFileSync(rutaPuntos, JSON.stringify({ ...puntos, ...zz }, null, 1)); console.log(`${rutaPuntos}: + ${ZONAS.length} zonas`); }
}
