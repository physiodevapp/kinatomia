#!/usr/bin/env python3
# kinatomia · el ritmo de la escápula y la rotación axial del húmero en la flexión y la abducción coronal, de los datos
# crudos in vivo del laboratorio de Henninger (paso 3c del hombro; docs/hombro/inventario.md, «Paso 3c»). No lo carga la
# app; no es dependencia (numpy y openpyxl, solo para rehacer las cifras).
#
#   python3 -I tools/modelo-3d/henninger-ritmo.py <carpeta «Kinematic_output_database_(BF_coordinate_system)»> [--t8 t10|t5t10]
#
# Datos: Henninger HB, «Shoulder kinematics derived from radiographic and optical motion analysis» (v1.2), Zenodo
# 10.5281/zenodo.17632996 (2025-11-17), licencia CC BY 4.0 (campo `license` del registro: cc-by-4.0). Los mismos 20 sujetos
# sanos de Kolz 2021 (10 de 22–33 años y 10 de 47–66, hombro derecho, sentados), fluoroscopia biplana a 100 Hz con modelos
# óseos de TC; marcadores de piel del tórax (Vicon) llevados al mismo marco y sincronizados. Un ensayo por sujeto y actividad:
# CA (abducción en el plano coronal), FE (elevación hacia delante: flexión) y SA (plano de la escápula), codo extendido y
# pulgar arriba. Por fotograma, la posición (mm) de los puntos de la escápula (GC, TS, IA, PLA, AC), del húmero (HHC, LE, ME…)
# y de los marcadores del tórax (Sternal Notch, Xyphoid, C7, T5, T10…), todo en el marco de la fluoroscopia.
#
# Qué calcula, con los marcos de la ISB (Wu 2005) hechos con esos puntos:
#   · tórax: Y del punto medio PX–T8 al punto medio IJ–C7; Z normal al plano IJ–C7–(punto medio PX–T8), a la derecha; X = Y × Z
#     (delante). IJ = Sternal Notch, PX = Xyphoid. Los datos no tienen T8: por defecto se usa T10 en su lugar, como el código
#     del propio depósito (torso de la ISB con T10; code/torso_cs_v3d.py del depósito 10.5281/zenodo.7542486); con --t8 t5t10,
#     el punto medio T5–T10 (para ver cuánto cambia).
#   · escápula: Z de TS a AA (PLA, el ángulo acromial), X normal al plano AI–AA–TS (delante), Y = Z × X. La de la ISB, no la
#     del depósito (que usa el centro de la glenoides).
#   · húmero: Y del punto medio de los epicóndilos (LE, ME) al centro de la cabeza (HHC), X normal al plano HHC–LE–ME (delante),
#     Z = X × Y.
#   · escápula respecto al tórax, secuencia Y-X'-Z'' (la de Kai 2016 y la del motor): rotación interna (+), rotación superior
#     (+) y basculación posterior (+), los signos de SIGNOS_HOMBRO en lib/movimiento3d.js.
#   · elevación humerotorácica: ángulo entre el eje del húmero y el vertical del tórax.
#   · rotación axial humerotorácica: −(tercer ángulo de X-Z'-Y''), externa + (la de Kolz 2021 y la de kolz2021-axial.py).
# Fase de subida: del primer fotograma al de mayor elevación (elevación hecha monótona con su máximo acumulado); en cada
# sujeto se interpola a cada 10° de elevación y se da la media y la DE de los sujetos que cubren ese ángulo. Comprobaciones:
# el tórax es rígido (la distancia IJ–C7 y PX–C7 no cambia más de 3 mm en el ensayo) y ningún marcador del tórax vale 0.
import glob, os, sys
import numpy as np
import openpyxl

ACT = ['SA', 'FE', 'CA']

def leer(f):
    wb, d = openpyxl.load_workbook(f, read_only=True, data_only=True), {}
    for hoja in ('scapula', 'humerus', 'vicon'):
        filas = list(wb[hoja].iter_rows(values_only=True)); cab = filas[0]; nombres = []
        for i in range(0, len(cab), 3): nombres.append(cab[i][:-2])
        A = np.array([[float(x) if x is not None else np.nan for x in r[:len(cab)]] for r in filas[1:] if r and r[0] is not None])
        for i, n in enumerate(nombres): d[n] = A[:, 3 * i:3 * i + 3]
    return d

u = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True)
def marcos(d, t8='t10', torax='isb'):
    IJ, PX, C7 = d['Sternal Notch'], d['Xyphoid'], d['C7']; T8 = d['T10'] if t8 == 't10' else (d['T5'] + d['T10']) / 2
    for n, x in (('Sternal Notch', IJ), ('Xyphoid', PX), ('C7', C7), ('T10', d['T10']), ('T5', d['T5'])):
        assert not np.any(np.all(x == 0, axis=1)), f'marcador del tórax a 0: {n}'
    inf = (PX + T8) / 2
    Y = u((IJ + C7) / 2 - inf); Z = u(np.cross(IJ - C7, inf - C7))
    if np.mean(np.sum(Z * (d['PLA'] - IJ), 1)) < 0: Z = -Z          # a la derecha del sujeto (hacia el acromion derecho)
    X = u(np.cross(Y, Z)); T = np.stack([X, Y, Z], -1)
    assert np.mean(np.sum(X * (IJ - C7), 1)) > 0, 'X del tórax hacia atrás'
    if torax == 'cumulo':   # el marco de la ISB del primer fotograma, llevado por el giro rígido que mejor lleva los 5 marcadores
        P = np.stack([IJ, PX, C7, d['T5'], d['T10']], 1); P0 = P[0] - P[0].mean(0); T0 = T[0]
        for i in range(len(P)):
            Q = P[i] - P[i].mean(0); U, _, Vt = np.linalg.svd(Q.T @ P0); D = np.diag([1, 1, np.sign(np.linalg.det(U @ Vt))]); T[i] = (U @ D @ Vt) @ T0
    AA, TS, AI = d['PLA'], d['TS'], d['IA']
    # signos sin depender del tórax (lo que gira mucho respecto a él se daría la vuelta): X = (aproximadamente Y) × Z
    Zs = u(AA - TS); Xs = u(np.cross(TS - AI, Zs)); Ys = np.cross(Zs, Xs); S = np.stack([Xs, Ys, Zs], -1)
    E = (d['LE'] + d['ME']) / 2; Yh = u(d['HHC'] - E); Zh = d['LE'] - d['ME']; Zh = u(Zh - Yh * np.sum(Zh * Yh, 1, keepdims=True)); Xh = np.cross(Yh, Zh)
    Hh = np.stack([Xh, Yh, Zh], -1)
    assert np.mean(np.sum(Xs * X, 1)) > 0 and np.sum(Xh[0] * X[0]) > 0, 'X de la escápula o del húmero hacia atrás'
    rig = max(np.ptp(np.linalg.norm(IJ - C7, axis=1)), np.ptp(np.linalg.norm(PX - C7, axis=1)))
    return T, S, Hh, rig

def yxz(R):    # R = Ry(a) Rx(b) Rz(c) → interna (a), superior (−b), basculación posterior (c)
    a = np.arctan2(R[:, 0, 2], R[:, 2, 2]); b = np.arcsin(np.clip(-R[:, 1, 2], -1, 1)); c = np.arctan2(R[:, 1, 0], R[:, 1, 1])
    return np.degrees(np.stack([a, -b, c], 1))
def axial(R, sec='YXY'):
    if sec == 'XZY': return -np.degrees(np.arctan2(R[:, 0, 2], R[:, 0, 0]))   # R = Rx(a) Rz(b) Ry(c) → externa = −c
    return -np.degrees(np.arctan2(R[:, 1, 0], -R[:, 1, 2]))                   # R = Ry(a) Rx(b) Ry(c) (ISB) → externa = −c

def sujeto(f, t8, rejilla, torax='isb', sec='YXY'):
    d = leer(f); T, S, Hh, rig = marcos(d, t8, torax)
    Tt = np.transpose(T, (0, 2, 1)); esc = yxz(Tt @ S); A = Tt @ Hh
    el = np.degrees(np.arccos(np.clip(A[:, 1, 1], -1, 1))); ax = np.degrees(np.unwrap(np.radians(axial(A, sec))))
    k = int(np.nanargmax(el)); e = np.maximum.accumulate(el[:k + 1]); bien = np.concatenate([[True], np.diff(e) > 1e-9]); idx = np.arange(k + 1)[bien]; e = e[bien]
    dentro = (rejilla >= e[0]) & (rejilla <= e[-1])
    col = lambda v: np.where(dentro, np.interp(rejilla, e, v[idx]), np.nan)
    return {'esc': np.stack([col(esc[:, i]) for i in range(3)], 1), 'axial': col(ax), 'plano': col(np.degrees(np.unwrap(np.radians(plano(A))))), 'rango': (float(e[0]), float(e[-1])), 'rigidez': float(rig), 'reposo': float(el[0])}

def plano(R):  # YXY: primer ángulo, con el eje del húmero hacia distal (−Y): plano de elevación, 0 = abducción, 90 = flexión
    return np.degrees(np.arctan2(-R[:, 0, 1], -R[:, 2, 1]))

if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    opc = lambda n, d: sys.argv[sys.argv.index(n) + 1] if n in sys.argv else d
    t8, torax, sec = opc('--t8', 't10'), opc('--torax', 'isb'), opc('--secuencia', 'YXY')
    args = [a for a in args if a not in (t8, torax, sec)]
    D = args[0] if args else None
    if not D or not os.path.isdir(D): print('Uso: python3 -I tools/modelo-3d/henninger-ritmo.py <carpeta> [--t8 t10|t5t10] [--torax isb|cumulo] [--secuencia YXY|XZY]'); sys.exit(1)
    rejilla = np.arange(10, 181, 10.0)
    for act in ACT:
        fs = sorted(f for f in glob.glob(f'{D}/*/*_{act}_t0*_output.xlsx'))
        R = [sujeto(f, t8, rejilla, torax, sec) for f in fs]
        E = np.array([r['esc'] for r in R]); X = np.array([r['axial'] for r in R]); P = np.array([r['plano'] for r in R]); n = (~np.isnan(X)).sum(0)
        X = X - 360 * np.round((X - np.nanmedian(X[:, 5])) / 360)[:, [5]]      # el mismo giro completo para todos (con su valor a 60°)
        P = P - 360 * np.round((P - np.nanmedian(P[:, 5])) / 360)[:, [5]]
        print(f'\n== {act} ({len(fs)} sujetos; tórax {torax}, T8 = {t8}; axial {sec}) · subida de {min(r["rango"][0] for r in R):.1f}–{max(r["rango"][0] for r in R):.1f}° a {min(r["rango"][1] for r in R):.1f}–{max(r["rango"][1] for r in R):.1f}° · marcadores del tórax entre sí (peor variación IJ–C7 / PX–C7): {max(r["rigidez"] for r in R):.1f} mm')
        print(' elev |  n | rot. interna | rot. superior | basc. posterior | rot. axial HT (ext +) | plano de elevación')
        with np.errstate(all='ignore'):
            m, s = np.nanmean(E, 0), np.nanstd(E, 0, ddof=1); mx, sx = np.nanmean(X, 0), np.nanstd(X, 0, ddof=1); mp, sp = np.nanmean(P, 0), np.nanstd(P, 0, ddof=1)
        for i, g in enumerate(rejilla):
            if n[i]: print(f' {g:4.0f} | {n[i]:2d} | {m[i,0]:6.2f} ({s[i,0]:5.2f}) | {m[i,1]:6.2f} ({s[i,1]:5.2f}) | {m[i,2]:6.2f} ({s[i,2]:5.2f}) | {mx[i]:7.2f} ({sx[i]:5.2f}) | {mp[i]:6.1f} ({sp[i]:4.1f})')
        completos = [i for i in range(len(rejilla)) if n[i] == len(fs)]
        a, b = completos[0], completos[-1] + 1
        print(f' con los {len(fs)} sujetos: {rejilla[a]:.0f}–{rejilla[b-1]:.0f}°; plano de elevación medio {np.mean(mp[a:b]):.1f}°')
        print(' angulos:', [int(x) for x in rejilla[a:b]])
        for j, k in enumerate(['rotacionInterna', 'rotacionSuperior', 'basculacionPosterior']): print(f' {k}:', [round(float(x), 2) for x in m[a:b, j]])
        print(' externa:', [round(float(x), 2) for x in mx[a:b]])
