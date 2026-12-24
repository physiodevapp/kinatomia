// Criterio de «suficientemente bueno» del movimiento del hombro (kinatomia, paso 3; decisión 11 de
// docs/hombro/inventario.md: escrito ANTES del primer arreglo). Puro: lee el `medicion.json` de
// tools/modelo-3d/medir-hombro.mjs y dice qué reglas se cumplen. No la carga la app.
//
// Las dos mitades (inventario, «Paso 3», «Criterio»):
//   · Tiene que estar bien: cada movimiento del hombro en todo su rango con fuente (hoy, los tres, de 14 a 130°:
//     la elevación en el plano de la escápula, hasta 120° hasta el paso 3d), en la vista de entrada (desde la fascia, capa 3) y con piel, desde 12 direcciones.
//   · Se acepta como límite (se mide y se informa, sin tope): lo que no se ve en esas dos vistas (cruces entre músculos
//     por dentro, triángulos vueltos de los músculos), piezas aisladas, y lo que la fuente no da (rotación axial, la
//     traslación de la cabeza, la clavícula quieta).
// Los topes vienen de la rodilla, la articulación que el usuario dio por buena (docs/modelo-y-visor.md, «Criterio de
// cierre de la rodilla»), por bandas de ángulo: los de «dentro de» (hueso en hueso, la cabeza fuera de la glenoides,
// ligamentos en el hueso) son cero o casi; los de superficie, las cifras de cierre de la rodilla en la banda de ángulo
// equivalente. **No se sube un tope para que pase**: se arregla, o se documenta el límite y lo aprueba el usuario.
// «hasta» es el mayor ángulo al que vale el tope (lo de entre dos bandas se compara con la siguiente).
export const CRITERIO = {
  huesoEnHueso: { que: 'Hueso o cartílago dentro de otro hueso o cartílago, nuevo respecto al reposo, el peor par (cm²)', topes: [[180, 0]] },
  cabezaFuera: { que: 'Cabeza humeral separada de la glenoides: hueco mínimo entre los dos cartílagos menos el de reposo (mm)', topes: [[180, 1]] },
  ligamentoEnHuesoVertices: { que: 'Cápsula, ligamento, rodete o disco dentro de un hueso: vértices nuevos, la peor pieza', topes: [[120, 6]] },
  ligamentoEnHuesoMm: { que: 'Cápsula, ligamento, rodete o disco dentro de un hueso: mm, la peor pieza', topes: [[120, 2]] },
  fasciaPieza: { que: 'Vista de entrada: una pieza por delante de su fascia, en una vista (mm²)', topes: [[90, 90], [120, 280]] },
  fasciaTotal: { que: 'Vista de entrada: todo lo que asoma por la fascia, sumadas las 12 vistas (mm²)', topes: [[30, 130], [60, 690], [90, 850], [120, 1270]] },
  // Decisión del usuario (2026-12-13): en el hombro cuentan solo las capas 7–9. Al separar el brazo se destapa de verdad la
  // pared del tórax (serrato, fascia clavipectoral, capa 6) y las bursas de la capa 5: eso no es un fallo. Cambia la regla,
  // no el tope.
  hondoPieza: { que: 'Vista de entrada: una pieza de las capas 7–9 como lo primero que se ve, nueva, en una vista (mm²)', topes: [[120, 85]] },
  caraDentro: { que: 'Vista de entrada: cara de dentro de una pieza cerrada a la vista, nueva, en una vista (mm²)', topes: [[90, 5], [120, 30]] },
  pielDestapada: { que: 'Con piel: se ve otra cosa a través de la piel, nueva, en una vista (mm²)', topes: [[60, 2], [90, 10], [120, 35]] },
  pielVueltos: { que: 'Piel: triángulos dados la vuelta', topes: [[45, 5], [60, 35], [90, 180], [120, 290]] },
  // Sin tope (solo informa): la regla de antes, con las capas 5–9 (la de la rodilla)
  hondo59Pieza: { que: 'Vista de entrada: una pieza de las capas 5–9 como lo primero que se ve, nueva, en una vista (mm²; sin tope, solo informa; la regla de la rodilla)', topes: [] },
  pegadoAlHueso: { que: '«Pegado al hueso»: % de vértices con piel a menos de 2 mm de un hueso con menos de 0,8 de peso en él', topes: [[180, 8]] },
  poseVisor: { que: 'La pose de la herramienta y la del visor real: mayor diferencia de un vértice (mm)', topes: [[180, 0.05]] },
};
// Más allá de la última banda (los tres movimientos llegan a 130°: la flexión y la abducción desde el paso 3c, el plano de la
// escápula desde el 3e), vale la última: el mismo tope, no uno nuevo.
const tope = (regla, a) => { const t = CRITERIO[regla].topes; return t.find(([hasta]) => a <= hasta)?.[1] ?? t.at(-1)?.[1] ?? null; };

// Lo que mide cada regla en cada pose: { regla: { 'mov@ángulo': { valor, donde, angulo } } }
export function indicadores(m) {
  const r = Object.fromEntries(Object.keys(CRITERIO).map(k => [k, {}]));
  const peor = (regla, clave, angulo, valor, donde) => { const x = (r[regla][clave] ??= { valor: 0, donde: '', angulo }); if (valor > x.valor) { x.valor = valor; x.donde = donde; } };
  for (const p of m.poses) {
    // las rotaciones (paso 4): el valor no es la elevación; el tope es el de la banda de su elevación humerotorácica (la medida en
    // la pose: 14° con el brazo al lado, 81–84° a 90°). Es la misma tabla de topes, sin subir ninguno.
    const k = `${p.mov}@${p.angulo}`, a = p.elevacion ?? p.angulo;
    for (const [par, x] of Object.entries(p.huesos)) peor('huesoEnHueso', k, a, x.nuevoCm2, par);
    peor('cabezaFuera', k, a, Math.max(0, p.cabeza.huecoMm - m.reposo.cabeza.huecoMm), `hueco ${p.cabeza.huecoMm} mm`);
    for (const [id, x] of Object.entries(p.blandos)) if (x.ligamento) { peor('ligamentoEnHuesoVertices', k, a, x.nuevos, `${id} en ${x.hueso}`); peor('ligamentoEnHuesoMm', k, a, x.mm, `${id} en ${x.hueso}`); }
    let total = 0;
    for (const [vista, v] of Object.entries(p.vistas)) {
      for (const [id, mm2] of Object.entries(v.asomaFascia)) { peor('fasciaPieza', k, a, mm2, `${id}, ${vista}`); total += mm2; }
      for (const [id, mm2] of Object.entries(v.hondo)) { peor('hondo59Pieza', k, a, mm2, `${id}, ${vista}`); if ((m.capas?.[id] ?? 9) >= 7) peor('hondoPieza', k, a, mm2, `${id}, ${vista}`); }
      for (const [id, mm2] of Object.entries(v.caraDentro)) peor('caraDentro', k, a, mm2, `${id}, ${vista}`);
      for (const [id, mm2] of Object.entries(v.piel)) peor('pielDestapada', k, a, mm2, `${id}, ${vista}`);
    }
    peor('fasciaTotal', k, a, total, '');
    peor('pielVueltos', k, a, p.vueltos.piel || 0, '');
    peor('pegadoAlHueso', k, a, m.pegado.pct, '');
    if (m.visor) peor('poseVisor', k, a, m.visor.maxMm, `a ${m.visor.angulo}°`);
  }
  return r;
}

// → { ok, filas: [{ regla, que, pose, angulo, valor, tope, ok, donde }] }
export function evaluar(m) {
  const filas = [];
  for (const [regla, porPose] of Object.entries(indicadores(m))) for (const [pose, x] of Object.entries(porPose)) { const t = tope(regla, x.angulo);
    filas.push({ regla, que: CRITERIO[regla].que, pose, angulo: x.angulo, valor: +(+x.valor).toFixed(2), tope: t, ok: t === null || x.valor <= t + 1e-9, donde: x.donde }); }
  return { ok: filas.every(f => f.ok), filas };
}

// Nombre corto de una pose en la tabla: el ángulo, y delante el movimiento si hay más de uno
const CORTO = { elevacion_plano_escapular: 'PE', elevacion_flexion: 'F', elevacion_abduccion: 'AC', rotacion_0: 'R0', rotacion_90: 'R90' };
const etiqueta = (p, poses) => { const [mov, a] = p.split('@'); return new Set(poses.map(x => x.split('@')[0])).size > 1 ? `${CORTO[mov] || mov} ${a}°` : `${a}°`; };
export function tablaCriterio(m) {
  const { ok, filas } = evaluar(m), poses = [...new Set(filas.map(f => f.pose))];
  const L = ['## Criterio del hombro (tools/modelo-3d/criterio-hombro.mjs)', '',
    ok ? '**Se cumple.**' : '**NO se cumple:** ' + filas.filter(f => !f.ok).map(f => `${f.regla} en ${f.pose} (${f.valor} > ${f.tope}${f.donde ? '; ' + f.donde : ''})`).join(' · '), '',
    'Medido (tope); «—» = sin tope; ✗ = por encima. PE = plano de la escápula, F = flexión, AC = abducción coronal, R0 = rotación con el brazo al lado, R90 = rotación a 82°.', '', `| Regla | ${poses.map(p => etiqueta(p, poses)).join(' | ')} |`, `|---|${poses.map(() => '---').join('|')}|`];
  for (const regla of Object.keys(CRITERIO)) { const fs = Object.fromEntries(filas.filter(f => f.regla === regla).map(f => [f.pose, f]));
    L.push(`| ${CRITERIO[regla].que} | ${poses.map(p => fs[p] ? `${Math.round(fs[p].valor * 100) / 100} (${fs[p].tope ?? '—'})${fs[p].ok ? '' : ' ✗'}` : '').join(' | ')} |`); }
  return L.join('\n') + '\n';
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const fs = await import('node:fs'); if (!process.argv[2]) { console.error('Uso: node tools/modelo-3d/criterio-hombro.mjs <medicion.json>'); process.exit(1); }
  const m = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')); console.log(tablaCriterio(m)); process.exit(evaluar(m).ok ? 0 : 2);
}
