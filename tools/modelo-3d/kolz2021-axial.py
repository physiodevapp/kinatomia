#!/usr/bin/env python3
# kinatomia · la rotación axial del húmero de Kolz 2021 (paso 3b del hombro; docs/hombro/inventario.md, «Paso 3b»). No lo
# carga la app; no es dependencia (numpy, solo para rehacer la cifra).
#
#   python3 -I tools/modelo-3d/kolz2021-axial.py <carpeta con los datos de Zenodo descomprimidos>
#
# Datos: Kolz CW, Sulkar HS, Aliaj K, et al. «Age-related humerothoracic, scapulothoracic, and glenohumeral kinematics
# during elevation and rotation motions», Zenodo 10.5281/zenodo.4289456 (2020-11-25), licencia CC BY 4.0, de
# Kolz 2021 (J Biomech 117:110266). 20 sujetos, hombro derecho, fluoroscopia biplana; por sujeto y actividad, la posición
# y el cuaternión de la escápula y el húmero por fotograma, y sus puntos óseos. Solo trae la abducción en el plano de la
# escápula (SA), el reposo (Static) y rotaciones con el brazo abajo: ni flexión ni abducción coronal, ni clavícula.
#
# Qué calcula: en SA, fase de subida (del primer fotograma al de mayor elevación; elevación hecha monótona con su máximo
# acumulado), la rotación axial humerotorácica = −(tercer ángulo de X-Z'-Y'') con el signo del artículo (Fig. 2: «HT and GH
# rotations (X-Z'-Y''): Elevation (X), plane of elevation (Z'), and finally internal/external rotation (Y'')»; ER +),
# interpolada en cada sujeto a cada 10° de elevación humerotorácica (ISB: ángulo entre el eje del húmero y el vertical del
# tórax), y su media entre los sujetos que cubren ese ángulo. Marcos de los huesos, los del artículo (Fig. 2): húmero, Y del
# punto medio de los epicóndilos al centro de la cabeza, X normal al plano cabeza–epicóndilos (delante).
# INFERENCIA (no lo dicen el artículo ni el README): los cuaterniones dan la orientación del marco anatómico del hueso en
# un marco de datos del tórax con x = medial, y = arriba, z = delante (C abajo lo pasa a X delante, Y arriba, Z lateral).
# Se comprobó con los datos: el húmero en reposo queda alineado con el tórax, la elevación de reposo sale 14°, la rotación
# superior de la escápula crece al elevar y la rotación externa también (como dice el texto del artículo).
import csv, glob, os, sys
import numpy as np

def q2R(q):
    q = q / np.linalg.norm(q, axis=1, keepdims=True); w, x, y, z = q.T; R = np.empty((len(q), 3, 3))
    R[:, 0, 0] = 1 - 2 * (y * y + z * z); R[:, 0, 1] = 2 * (x * y - z * w); R[:, 0, 2] = 2 * (x * z + y * w)
    R[:, 1, 0] = 2 * (x * y + z * w); R[:, 1, 1] = 1 - 2 * (x * x + z * z); R[:, 1, 2] = 2 * (y * z - x * w)
    R[:, 2, 0] = 2 * (x * z - y * w); R[:, 2, 1] = 2 * (y * z + x * w); R[:, 2, 2] = 1 - 2 * (x * x + y * y)
    return R
C = np.array([[0, 0, 1], [0, 1, 0], [-1, 0, 0]], float)
def orientacion(D, s, act, hueso):
    f = glob.glob(f'{D}/{s}/{s}_{act}_t??_{hueso}_biplane.csv'); assert len(f) == 1, (s, act, hueso, f)
    a = np.array([[float(x) for x in r] for r in list(csv.reader(open(f[0])))[1:] if r])
    return C @ q2R(a[:, 4:8])
def eul_XZY(R):   # R = Rx(a) Rz(b) Ry(c)
    return np.arctan2(R[..., 2, 1], R[..., 1, 1]), np.arcsin(-R[..., 0, 1]), np.arctan2(R[..., 0, 2], R[..., 0, 0])

if __name__ == '__main__':
    D = sys.argv[1] if len(sys.argv) > 1 else None
    if not D or not os.path.isdir(D): print(__doc__ or 'Uso: python3 -I tools/modelo-3d/kolz2021-axial.py <carpeta>'); sys.exit(1)
    sujetos = sorted(d for d in os.listdir(D) if os.path.isdir(f'{D}/{d}'))
    rejilla = np.arange(30, 121, 10.0); filas = []
    for s in sujetos:
        Rh = orientacion(D, s, 'SA', 'humerus'); a, b, c = eul_XZY(Rh)
        assert max(np.abs(np.einsum('nij,njk,nkl->nil', *[np.array([m(x) for x in v]) for m, v in ((lambda t: np.array([[1, 0, 0], [0, np.cos(t), -np.sin(t)], [0, np.sin(t), np.cos(t)]]), a), (lambda t: np.array([[np.cos(t), -np.sin(t), 0], [np.sin(t), np.cos(t), 0], [0, 0, 1]]), b), (lambda t: np.array([[np.cos(t), 0, np.sin(t)], [0, 1, 0], [-np.sin(t), 0, np.cos(t)]]), c))]) - Rh).ravel()) < 1e-9
        el = np.degrees(np.arccos(np.clip(Rh[:, 1, 1], -1, 1))); k = int(np.argmax(el)); e = np.maximum.accumulate(el[:k + 1])
        bien = np.concatenate([[True], np.diff(e) > 1e-9]); idx = np.arange(k + 1)[bien]; e = e[bien]; ax = -np.degrees(c)[idx]
        filas.append(np.where((rejilla >= e[0]) & (rejilla <= e[-1]), np.interp(rejilla, e, ax), np.nan))
    A = np.array(filas); n = (~np.isnan(A)).sum(0)
    print('elevación HT (ISB) · rotación externa HT, media (DE) · n')
    for g, m, d, k in zip(rejilla, np.nanmean(A, 0), np.nanstd(A, 0, ddof=1), n): print(f'{g:5.0f}  {m:6.2f} ({d:5.2f})  {k}')
    print('externa:', [round(float(x), 2) for x in np.nanmean(A, 0)])
