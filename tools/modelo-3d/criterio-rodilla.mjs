// Criterio de «suficientemente bueno» de la flexión de rodilla (cierre, 2026-12-07; docs/entrena-3d.md, «Criterio de
// cierre de la rodilla»). Puro: lee el `medicion.json` de tools/modelo-3d/medir-flexion.mjs y dice qué reglas se
// cumplen. No la carga la app ni se despliega. Los topes son lo medido al cerrar la rodilla con un margen pequeño:
// están para que nada vuelva atrás, no para decir que por debajo de ellos no se ve nada (lo que queda está en
// «Límites conocidos de la rodilla»). No subir un tope para que pase: arreglar, o documentar el límite nuevo.
//
// Bandas: «hasta» es el ángulo mayor al que vale el tope (lo medido entre dos se compara con el de la banda
// siguiente). De 0 a 120° es lo que tiene que estar bien; por encima se mide y se informa, sin tope, salvo lo que
// lo lleva a 140° (hueso con hueso, saltos).
const HUESOS = /^(femur|tibia|perone|rotula)$/;
export const LIGAMENTOS_DIBUJADOS = ['lca', 'lcp', 'lcm_superficial', 'lle'];
export const CRITERIO = {
  // mm² de una sola pieza de las capas 4–9 por delante de la fascia, en una vista (12 vistas, sin piel: la vista de entrada)
  fasciaPieza: { que: 'Vista de entrada: una pieza por delante de su fascia, en una vista (mm²)', topes: [[92, 90], [120, 280]] },
  // lo mismo, sumadas todas las piezas y las 12 vistas
  fasciaTotal: { que: 'Vista de entrada: todo lo que asoma por la fascia, sumadas las 12 vistas (mm²)', topes: [[30, 130], [46, 350], [60, 690], [92, 850], [120, 1270]] },
  hondoPieza: { que: 'Vista de entrada: una pieza de las capas 5–9 como lo primero que se ve, en una vista (mm²)', topes: [[120, 85]] },
  caraDentro: { que: 'Vista de entrada: cara de dentro de una pieza cerrada a la vista, en una vista (mm²)', topes: [[92, 5], [120, 30]] },
  pielDestapada: { que: 'Con piel: se ve otra cosa a través de la piel, en una vista (mm² del lienzo)', topes: [[60, 2], [92, 10], [120, 35]] },
  pielVueltos: { que: 'Piel: triángulos dados la vuelta, con el pliegue', topes: [[46, 5], [60, 35], [92, 180], [120, 290]] },
  huesoEnHueso: { que: 'Hueso o cartílago dentro del de enfrente (cm²)', topes: [[140, 0]] },
  condiloEnMenisco: { que: 'Fémur o su cartílago dentro de un menisco (cm²)', topes: [[140, 0.05]] },
  ligamentoEnHuesoVertices: { que: 'LCA, LCP, LCM superficial o LLE dentro de un hueso (vértices nuevos, el peor par)', topes: [[120, 6]] },
  ligamentoEnHuesoMm: { que: 'LCA, LCP, LCM superficial o LLE dentro de un hueso (mm, el peor par)', topes: [[120, 2]] },
  saltoLigamento: { que: 'Mayor movimiento de un vértice de esos ligamentos en un grado (mm), y ningún salto', topes: [[140, 1.3]] },
  pegadoAlHueso: { que: '«Pegado al hueso»: % de vértices con piel junto a un hueso con menos de 0,8 de peso en él', topes: [[140, 8]] },
};
const tope = (regla, angulo) => CRITERIO[regla].topes.find(([hasta]) => angulo <= hasta)?.[1] ?? null;

// Lo que mide cada regla en cada ángulo: { regla: { ángulo: { valor, donde } } }
export function indicadores(m) {
  const A = m.angulos, p2 = m.paso ** 2, vistas = [...m.vistas, ...m.vistasExtra].map(v => v.id ?? v), r = Object.fromEntries(Object.keys(CRITERIO).map(k => [k, {}]));
  const peor = (regla, a, valor, donde) => { const x = (r[regla][a] ??= { valor: 0, donde: '' }); if (valor > x.valor) { x.valor = valor; x.donde = donde; } };
  for (const a of A) {
    let total = 0;
    for (const v of vistas) {
      const s = m.visible?.sinPiel?.[`${a}|${v}`] || {};
      for (const [campo, regla] of [['asomaFascia', 'fasciaPieza'], ['hondo', 'hondoPieza'], ['caraDentro', 'caraDentro']]) for (const [id, x] of Object.entries(s[campo] || {})) { peor(regla, a, x.nuevos * p2, `${id}, ${v}`); if (campo === 'asomaFascia') total += x.nuevos * p2; }
      const px = m.pixelesPiel?.[`${a}|${v}`]; if (px) peor('pielDestapada', a, px.sinPiel * px.mmPorPx ** 2, v);
    }
    peor('fasciaTotal', a, total, '');
    peor('pielVueltos', a, m.vueltos?.piel?.[a]?.conPliegue || 0, '');
    for (const [par, fila] of Object.entries(m.huesos || {})) { if (/^cartilago_tibia en menisco/.test(par)) continue;   // en reposo ya es así: el menisco descansa sobre el hueso
      peor(/menisco/.test(par) ? 'condiloEnMenisco' : 'huesoEnHueso', a, fila[a]?.cm2 || 0, par); }
    for (const p of m.pares || []) if (LIGAMENTOS_DIBUJADOS.includes(p.a) && HUESOS.test(p.b)) { const x = p.porAngulo?.[a]; if (!x?.nuevos) continue;
      peor('ligamentoEnHuesoVertices', a, x.nuevos, `${p.a} en ${p.b}`); peor('ligamentoEnHuesoMm', a, x.profMax, `${p.a} en ${p.b}`); }
  }
  const ultimo = A.at(-1);
  for (const [id, c] of Object.entries(m.continuidad || {})) { peor('saltoLigamento', ultimo, Math.max(c.p90, ...(c.porGrado || [])), id); if (c.saltos?.length) peor('saltoLigamento', ultimo, Infinity, `${id}: salto al llegar a ${c.saltos.join(', ')}`); }
  if (m.pegado) peor('pegadoAlHueso', ultimo, m.pegado.pctBajo08, '');
  return r;
}

// → [{ regla, que, angulo, valor, tope, ok, donde }] (una fila por regla y ángulo con tope) y `ok` global
export function evaluar(m) {
  const filas = [];
  for (const [regla, porAngulo] of Object.entries(indicadores(m))) for (const [a, x] of Object.entries(porAngulo)) { const t = tope(regla, +a);
    filas.push({ regla, que: CRITERIO[regla].que, angulo: +a, valor: +(+x.valor).toFixed(2), tope: t, ok: t === null || x.valor <= t + 1e-9, donde: x.donde }); }
  return { ok: filas.every(f => f.ok), filas };
}

export function tablaCriterio(m) {
  const { ok, filas } = evaluar(m), A = m.angulos, L = ['## Criterio de cierre de la rodilla (tools/modelo-3d/criterio-rodilla.mjs)', '',
    ok ? '**Se cumple.**' : '**NO se cumple:** ' + filas.filter(f => !f.ok).map(f => `${f.regla} a ${f.angulo}° (${f.valor} > ${f.tope}${f.donde ? '; ' + f.donde : ''})`).join(' · '), '',
    'Medido (tope); «—» = sin tope a ese ángulo; ✗ = por encima.', '', `| Regla | ${A.map(a => a + '°').join(' | ')} |`, `|---|${A.map(() => '---').join('|')}|`];
  for (const regla of Object.keys(CRITERIO)) { const fs = Object.fromEntries(filas.filter(f => f.regla === regla).map(f => [f.angulo, f]));
    L.push(`| ${CRITERIO[regla].que} | ${A.map(a => fs[a] ? `${fs[a].valor === Infinity ? 'salto' : Math.round(fs[a].valor * 100) / 100} (${fs[a].tope ?? '—'})${fs[a].ok ? '' : ' ✗'}` : '').join(' | ')} |`); }
  return L.join('\n') + '\n';
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const fs = await import('node:fs'); if (!process.argv[2]) { console.error('Uso: node tools/modelo-3d/criterio-rodilla.mjs <medicion.json>'); process.exit(1); }
  const m = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')); console.log(tablaCriterio(m)); process.exit(evaluar(m).ok ? 0 : 2);
}
