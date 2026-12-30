// kinatomia · LIB/ESTADO3D.JS
// Lo que se ve en el visor, escrito en una dirección y leído de ella (Kinema, fase 3B, paso 1). Lógica pura, sin DOM ni
// three.js. El visor (entrena-3d.js, opción `estado`) da y recibe el objeto; la página lo pasa a texto con esto, así que
// quien no use la opción (Entrena) no carga este archivo.
//
// Formato, versión 1 (tras «#»; el orden no importa, `v` va al final para que una dirección cortada no valga):
//   region=rodilla & lado=derecha      el modelo con el que casan los ids (contrato de ids, CLAUDE.md)
//   capa=3 [& solo=1]                  desde qué capa se ve; `solo`, «Solo esta»
//   tejidos=hueso,musculo              los encendidos en Tejidos (vacío: ninguno)
//   [ocultas=a,b]                      piezas ocultas a mano, en el orden en que se ocultaron
//   [aislada=a] [elegida=a]            pieza aislada y pieza elegida
//   [natural=1]                        la elegida, en su color y no en magenta (tras tocar fuera)
//   [mov=flexion & valor=90]           movimiento o test y su valor, en su unidad (grados o mm)
//   [lesion=1] [hueso=0|1]             el test con su lesión; «Hueso» translúcido u opaco, si se fijó a mano
//   camara=x,y,z & objetivo=x,y,z      posición de la cámara y centro del giro, en metros, en los ejes del modelo
//   v=1
// Todo o nada: con un campo que falta, sobra, se repite o no casa con el modelo, no se lee nada y el visor abre como
// siempre. Cualquier cambio del formato sube la versión, y las anteriores se siguen leyendo.
import { rangoTest } from './movimiento3d.js';

export const VERSION_ESTADO = 1;
const OBLIGADAS = ['region', 'lado', 'capa', 'tejidos', 'camara', 'objetivo', 'v'];
const CAMPOS = new Set([...OBLIGADAS, 'solo', 'ocultas', 'aislada', 'elegida', 'natural', 'mov', 'valor', 'lesion', 'hueso']);
const LARGO_MAX = 8000;   // con las 151 piezas del hombro ocultas no llega a la mitad
const METROS_MAX = 10;    // más lejos no hay nada: el visor, además, acota la distancia y el centro del giro

// El objeto → texto, sin «#».
export function escribirEstado(e) {
  const p = [['region', e.region], ['lado', e.lado], ['capa', e.capa]], m = e.movimiento;
  if (e.soloCapa) p.push(['solo', 1]);
  p.push(['tejidos', e.tejidos.join()]);
  if (e.ocultas.length) p.push(['ocultas', e.ocultas.join()]);
  if (e.aislada) p.push(['aislada', e.aislada]);
  if (e.elegida) p.push(['elegida', e.elegida]);
  if (e.natural) p.push(['natural', 1]);
  if (m) {
    p.push(['mov', m.id], ['valor', m.valor]);
    if (m.lesion) p.push(['lesion', 1]);
    if (m.hueso != null) p.push(['hueso', m.hueso ? 1 : 0]);
  }
  p.push(['camara', e.camara.posicion.join()], ['objetivo', e.camara.objetivo.join()], ['v', e.version]);
  return p.map(([k, x]) => `${k}=${x}`).join('&');
}

// Texto (con o sin «#») → { estado, motivo }. `estado` es null si no se puede usar y `motivo` dice por qué; los dos null
// si el texto no es un estado (sin `v`). `modelo` y `movimientos`, los de la región abierta; `sistemas`, SISTEMAS_3D.
export function leerEstado(texto, { region, modelo, movimientos = [], sistemas }) {
  const no = motivo => ({ estado: null, motivo });
  const t = String(texto ?? '').replace(/^#/, '');
  if (!t) return no(null);
  if (t.length > LARGO_MAX) return no('demasiado larga');
  const q = new URLSearchParams(t);
  if (!q.has('v')) return no(q.has('region') || q.has('camara') ? 'incompleta' : null);
  if (q.get('v') !== String(VERSION_ESTADO)) return no('de otra versión del formato');
  const claves = [...q.keys()];
  if (new Set(claves).size !== claves.length) return no('un campo repetido');
  const raro = claves.find(k => !CAMPOS.has(k)), falta = OBLIGADAS.find(k => !q.has(k));
  if (raro) return no(`campo desconocido: ${raro}`);
  if (falta) return no(`falta ${falta}`);
  if (q.get('region') !== region) return no('de otra región');
  if (q.get('lado') !== modelo.lado) return no('del otro lado');

  const lista = k => q.get(k) ? q.get(k).split(',') : [];
  const sinRepetir = l => new Set(l).size === l.length;
  const numero = x => /^-?\d{1,6}(\.\d{1,20})?$/.test(x ?? '') ? +x : NaN;
  const marca = k => !q.has(k) ? false : q.get(k) === '1' ? true : null;   // null: ni ausente ni «1»
  const punto = k => { const p = lista(k).map(numero); return p.length === 3 && p.every(x => Math.abs(x) <= METROS_MAX) ? p : null; };

  const capa = numero(q.get('capa'));
  if (!modelo.piezas.some(p => p.capa === capa)) return no('capa');
  const tejidos = lista('tejidos');
  if (!sinRepetir(tejidos) || !tejidos.every(s => sistemas.some(x => x.id === s && !x.fijo))) return no('tejidos');
  const ids = new Set(modelo.piezas.map(p => p.id)), ocultas = lista('ocultas');
  if (!sinRepetir(ocultas) || !ocultas.every(id => ids.has(id))) return no('ocultas');
  for (const k of ['aislada', 'elegida']) if (q.has(k) && !ids.has(q.get(k))) return no(k);
  for (const k of ['solo', 'natural', 'lesion']) if (marca(k) === null) return no(k);

  let movimiento = null;
  if (q.has('mov')) {
    const m = movimientos.find(x => x.id === q.get('mov')); if (!m) return no('mov');
    const lesion = marca('lesion'); if (lesion && !m.lesion) return no('lesion');
    const [lo, hi] = rangoTest(m, lesion), valor = numero(q.get('valor'));
    if (!(valor >= lo && valor <= hi)) return no('valor');
    if (q.has('hueso') && !/^[01]$/.test(q.get('hueso'))) return no('hueso');
    movimiento = { id: m.id, valor, lesion, hueso: q.has('hueso') ? q.get('hueso') === '1' : null };
  } else if (['valor', 'lesion', 'hueso'].some(k => q.has(k))) return no('mov');

  const posicion = punto('camara'), objetivo = punto('objetivo');
  if (!posicion || !objetivo || Math.hypot(...posicion.map((x, i) => x - objetivo[i])) < 1e-3) return no('camara');
  return { motivo: null, estado: { version: VERSION_ESTADO, region, lado: modelo.lado, capa, soloCapa: marca('solo'), tejidos, ocultas,
    aislada: q.get('aislada'), elegida: q.get('elegida'), natural: marca('natural'), movimiento, camara: { posicion, objetivo } } };
}
