#!/usr/bin/env python3
# kinatomia · las rotaciones del hombro (tanda ii, paso 4; docs/hombro/inventario.md, «Paso 4»), de los datos crudos in vivo
# de Henninger 2025 (los mismos de henninger-ritmo.py). No lo carga la app; no es dependencia (numpy y openpyxl).
#
#   python3 -I tools/modelo-3d/henninger-rotaciones.py <carpeta «Kinematic_output_database_(BF_coordinate_system)»> [--t8 t10|t5t10]
#
# Actividades (README_1.2 del depósito): ERaR, «internal to max external rotation and back, with the arm hanging at the side,
# elbow flexed 90 degrees, thumb up» (19 sujetos: uno no la tiene); ERa90, lo mismo «with the arm at roughly 90 degrees of
# humerothoracic coronal plane elevation, elbow flexed 90 degrees» (20).
#
# Marcos de la ISB como en henninger-ritmo.py (tórax con T10 en lugar de T8; escápula con AA, TS y AI; húmero con HHC y los
# epicóndilos). Qué calcula, por fotograma:
#   · la rotación «clínica» (externa +): el ángulo del antebrazo (con el codo a 90°, la dirección X del húmero de la ISB, normal al
#     plano cabeza–epicóndilos, hacia delante) en el plano perpendicular al eje largo del húmero, medido desde «hacia delante»
#     (0°). Con el brazo al lado, «delante» es el X del tórax perpendicular al húmero y la externa lleva el antebrazo hacia fuera;
#     con el brazo separado, «delante» es Y_tórax × eje del húmero (horizontal) y la externa lleva el antebrazo hacia arriba. Es
#     geometría de los puntos de la fuente, sin secuencia de Euler (la Y-X'-Y'' es singular con el brazo al lado).
#   · la elevación humerotorácica y el plano de elevación (primer ángulo de Y-X'-Y'', 0 = abducción coronal, 90 = flexión);
#   · la escápula respecto al tórax en Y-X'-Z'' (rotación interna, superior y basculación posterior, como en el motor).
# Fase: del fotograma de más rotación interna antes del máximo de externa hasta ese máximo (la rotación hecha monótona con su
# máximo acumulado); cada sujeto se interpola a cada 10° de rotación y se da la media y la DE de los que cubren ese valor.
# Extremos (decisión 2 del usuario, 2026-12-24): más allá de lo que cubren todos los sujetos, hasta donde quedan MIN_SUJETOS. Ahí
# la media directa salta solo porque cambia quién queda en la muestra; por eso se suma, desde el último valor con todos, el
# cambio medio de los mismos sujetos entre un ángulo y el siguiente (`extender`).
import importlib.util, glob, os, sys
import numpy as np

_spec = importlib.util.spec_from_file_location('ritmo', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'henninger-ritmo.py'))
R = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(R)
u = R.u

MIN_SUJETOS = 15

def extender(V, n):
    # V: sujetos × ángulos × columnas (NaN fuera de lo que cubre cada uno). Devuelve (índices, valores) con n ≥ MIN_SUJETOS
    todos = [i for i in range(V.shape[1]) if n[i] == V.shape[0]]
    val = {i: V[:, i].mean(0) for i in todos}
    for paso, i in ((-1, todos[0]), (1, todos[-1])):
        while 0 <= i + paso < V.shape[1] and n[i + paso] >= MIN_SUJETOS:
            val[i + paso] = val[i] + np.nanmean(V[:, i + paso] - V[:, i], 0); i += paso
    k = sorted(val); return k, np.array([val[i] for i in k])

def rotacion_clinica(T, Hh, lado):
    Xt, Yt = T[:, :, 0], T[:, :, 1]
    eje = -Hh[:, :, 1]                                  # eje largo del húmero, hacia distal
    xh = Hh[:, :, 0]                                    # el antebrazo con el codo a 90° (delante del húmero)
    if lado == 'al_lado':
        f0 = u(Xt - eje * np.sum(Xt * eje, 1, keepdims=True))
    else:
        f0 = u(np.cross(Yt, eje))
    g = np.cross(eje, f0)                               # externa: al lado, hacia fuera (Z del tórax); a 90°, hacia arriba (Y)
    return np.degrees(np.arctan2(np.sum(xh * g, 1), np.sum(xh * f0, 1)))

def sujeto(f, rejilla, lado, t8='t10'):
    d = R.leer(f); T, S, Hh, rig = R.marcos(d, t8)
    Tt = np.transpose(T, (0, 2, 1)); esc = R.yxz(Tt @ S); A = Tt @ Hh
    el = np.degrees(np.arccos(np.clip(A[:, 1, 1], -1, 1))); pl = R.plano(A)
    r = np.degrees(np.unwrap(np.radians(rotacion_clinica(T, Hh, lado))))
    k = int(np.nanargmax(r)); i0 = int(np.nanargmin(r[:k + 1]))
    rr = np.maximum.accumulate(r[i0:k + 1]); bien = np.concatenate([[True], np.diff(rr) > 1e-9]); idx = np.arange(i0, k + 1)[bien]; rr = rr[bien]
    dentro = (rejilla >= rr[0]) & (rejilla <= rr[-1])
    col = lambda v: np.where(dentro, np.interp(rejilla, rr, v[idx]), np.nan)
    return {'esc': np.stack([col(esc[:, i]) for i in range(3)], 1), 'elev': col(el), 'plano': col(pl), 'rango': (float(rr[0]), float(rr[-1])), 'rigidez': float(rig)}

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    t8 = sys.argv[sys.argv.index('--t8') + 1] if '--t8' in sys.argv else 't10'
    args = [a for a in args if a != t8]
    D = args[0] if args else None
    if not D or not os.path.isdir(D): print(__doc__ or 'Uso: python3 -I tools/modelo-3d/henninger-rotaciones.py <carpeta> [--t8 t10|t5t10]'); sys.exit(1)
    rejilla = np.arange(-120, 151, 10.0)
    for act, lado in (('ERaR', 'al_lado'), ('ERa90', 'a90')):
        fs = sorted(glob.glob(f'{D}/*/*_{act}_t0*_output.xlsx'))
        Rs = [sujeto(f, rejilla, lado, t8) for f in fs]
        E = np.array([r['esc'] for r in Rs]); EL = np.array([r['elev'] for r in Rs]); P = np.array([r['plano'] for r in Rs]); n = (~np.isnan(EL)).sum(0)
        print(f'\n== {act} ({len(fs)} sujetos; T8 = {t8}) · rotación de {min(r["rango"][0] for r in Rs):.0f}…{max(r["rango"][0] for r in Rs):.0f}° a {min(r["rango"][1] for r in Rs):.0f}…{max(r["rango"][1] for r in Rs):.0f}° · tórax (peor variación): {max(r["rigidez"] for r in Rs):.1f} mm')
        print(' rot |  n | rot. interna | rot. superior | basc. posterior | elevación HT | plano')
        with np.errstate(all='ignore'):
            m, s = np.nanmean(E, 0), np.nanstd(E, 0, ddof=1); me, se = np.nanmean(EL, 0), np.nanstd(EL, 0, ddof=1); mp, sp = np.nanmean(P, 0), np.nanstd(P, 0, ddof=1)
        for i, g in enumerate(rejilla):
            if n[i]: print(f' {g:4.0f} | {n[i]:2d} | {m[i,0]:6.2f} ({s[i,0]:5.2f}) | {m[i,1]:6.2f} ({s[i,1]:5.2f}) | {m[i,2]:6.2f} ({s[i,2]:5.2f}) | {me[i]:6.1f} ({se[i]:4.1f}) | {mp[i]:6.1f} ({sp[i]:4.1f})')
        todos = [i for i in range(len(rejilla)) if n[i] == len(fs)]
        a, b = todos[0], todos[-1] + 1
        print(f' con los {len(fs)} sujetos: {rejilla[a]:.0f}…{rejilla[b-1]:.0f}°; elevación media {np.mean(me[a:b]):.1f}°, plano medio {np.mean(mp[a:b]):.1f}°')
        print(' angulos:', [int(x) for x in rejilla[a:b]])
        for j, k in enumerate(['rotacionInterna', 'rotacionSuperior', 'basculacionPosterior']): print(f' {k}:', [round(float(x), 2) for x in m[a:b, j]])
        print(' elevacion:', [round(float(x), 1) for x in me[a:b]]); print(' plano:', [round(float(x), 1) for x in mp[a:b]])
        k, V = extender(np.concatenate([E, EL[:, :, None], P[:, :, None]], 2), n)
        print(f' con {MIN_SUJETOS} sujetos o más (los extremos, por el cambio medio de los mismos sujetos): {rejilla[k[0]]:.0f}…{rejilla[k[-1]]:.0f}°')
        print(' angulos:', [int(rejilla[i]) for i in k]); print(' sujetos:', [int(n[i]) for i in k])
        for j, (c, dec) in enumerate((('rotacionInterna', 2), ('rotacionSuperior', 2), ('basculacionPosterior', 2), ('elevacion', 1), ('plano', 1))): print(f' {c}:', [round(float(x), dec) for x in V[:, j]])
