# kinatomia

Visor 3D de anatomía con movimiento articular, en el navegador (three.js, sin compilación). Empieza por la
rodilla derecha: capas de tejidos, flexión de 0 a 140° y tests clínicos (Lachman, cajones, valgo, varo,
rotaciones…) en los que cada ligamento toma el color de su alargamiento, con fuente para cada cifra.

Nació dentro de [physiq-assessment](https://github.com/physiodevapp/physiq-assessment) como «Entrena 3D»: trasladado de
physiq-assessment@4209bcc2997fff3cb1d18844936ba0c23ddb38db (copia sin historial). Los archivos conservan su nombre
(`entrena-3d.js`, `entrena-3d.css`) mientras Entrena pasa a usarlo desde aquí.

## Uso

Sirve la carpeta con cualquier servidor estático y abre `index.html` (no hace falta compilar ni instalar nada). Para
montarlo en otra página: enlaza `entrena-3d.css` e `import { montarVisor } from './entrena-3d.js'` (opciones en
`CLAUDE.md`).

## Pruebas

`node tests/unit.js` (Node puro) y `node tests/smoke.mjs` y `node tests/estado.mjs` (necesitan Playwright). Detalle en `CLAUDE.md`.

## Licencias

- **Código** (JavaScript, CSS, HTML, herramientas): MIT, en `LICENSE`.
- **Modelos y sus datos** (`modelos/`: el `.glb` y los JSON derivados): CC BY-SA 4.0, obra derivada de
  [Z-Anatomy](https://github.com/Z-Anatomy/Models-of-human-anatomy) (CC BY-SA 4.0) y
  [BodyParts3D](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html) (CC BY-SA 2.1 Japón).
  Atribución y cambios en `modelos/LICENCIA.txt`.
- **three.js**: MIT, copia sin cambios en `lib/vendor/three/` con su `LICENSE` (y el decodificador
  meshopt, MIT).
- **Cifras del modelo de OpenSim de Rajagopal 2016** (acercamiento de la rótula en la flexión,
  `data/movimientos3d.js`): MIT, © 2015 Stanford University; el aviso completo está en
  `modelos/LICENCIA.txt`.
