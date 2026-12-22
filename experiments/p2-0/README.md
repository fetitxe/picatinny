# P2-A · Experimentos de referencia

[Acta y lectura de resultados](../../docs/ETAPA-P2-0.md) · [Pruebas de P1](../../docs/ETAPA-P1-12.md) · [Comprobación de STEP](../../docs/ETAPA-P1-11.md)

Para reproducir el ensayo de contratos de P2.0, utiliza la revisión 1928a2f con sus ejemplos originales. Desde P2.1a las mismas entradas y las huellas de P1 se contrastan en [la prueba de migración](../../tests/migration.test.js).

Son experimentos locales. No se importan en los módulos de producción. Escriben sus resultados en `artifacts/p2-0/` dentro de la copia en que se ejecutan. La prueba de transporte escribe también cinco copias desechables de un ejemplo con marcas temporales distintas. No usar archivos personales para esa prueba.

| Script | Qué comprueba | Informe y SHA-256 en Node 24.22.1, Windows x64, revisión base e9c34af |
|---|---|---|
| [contracts.mjs](contracts.mjs) | Ejemplos compilados y portables, colección mixta, simulación de conversión de datos en memoria, errores y recuperación, huellas de exportación, disponibilidad de P1 por base y cara central. | `contracts.json` · `512ff05dc2a268f576210607e82d1b3536bb34b41908089246c741a166a87c0c` |
| [plates.mjs](plates.mjs) | Apoyo y canal lateral en placas de espesor unitario, intersecciones, umbrales, comparación de cuatro soluciones. | `plates.json` · `830d3590bc664db27aad15d5f12e0a1483f9970aaf46ad557c065a678f88de52` |
| [geometry.mjs](geometry.mjs) | Cortes sobre mallas en memoria, asiento y reservas, siluetas de remate, ubicación de cierres, alojamientos centrales y vaciados de control. | `geometry.json` · `1da960caebe2b191346dbcc2c3569526f20c7f7a0eb30d60c9f762949932e642` |
| [photo-review.mjs](photo-review.mjs) | Revisión de ambas fotos. Compara rampa y estrechamiento con el perfil original en 144 posiciones estáticas. Dos fijaciones verticales y paso transversal en 12 montajes de prueba. | `photo-review.json` · `962a5d8e56971761476bd95cda360de6624904fe6d1800e8a7ca73fd9a2a7b7e` |
| [file-transport.mjs](file-transport.mjs) | Compara una ruta entregada por Playwright, la misma al vaciar el campo y un archivo de los mismos bytes entregado en memoria. Página en blanco, sin editor. | `webkit.json` · Fallo intermitente con ruta. La tasa depende del entorno y se registra sin fijarla como expectativa. Se exige igualdad de todas las lecturas exitosas y que los bytes se lean siempre. |

En Windows, generar una copia con finales de línea de producción antes de comparar SHA-256 de la distribución. Si se parte de `e9c34af`, añadir dentro de la copia el directorio de estos experimentos y la revisión de `scripts/verify-inspection.mjs` para comprobar el ajuste. En la primera ejecución las pruebas heredadas se realizaron también con el verificador original.

## Secuencia de comprobación

Ejecutar en una copia limpia con Chrome, Edge y WebKit de Playwright disponibles. Usar un entorno Python con las dependencias de [malla](../../scripts/requirements-check.txt) y [CAD](../step/requirements.txt). Puede usarse `--offline` para ambas instalaciones npm si se dispone de caché. Las pruebas del modelo son específicas de la revisión de P1 indicada, incluida su forma de escribir proyectos. Al cambiar al lector de P2, mantener esta referencia para comparar con la salida convertida.

```powershell
$ErrorActionPreference = 'Stop'
$env:VITE_PICATINNY_UMAMI_ID = ''
function Confirm-ExperimentResult {
  if ($LASTEXITCODE -ne 0) { throw "Código de salida $LASTEXITCODE" }
}
npm ci --ignore-scripts --no-audit --no-fund
Confirm-ExperimentResult
npm test
Confirm-ExperimentResult
npm run build
Confirm-ExperimentResult
foreach ($suite in 'privacy','inventory','rail','fixings','assembly','catalog','plate','step-matrix') {
  npm run "verify:$suite"
  Confirm-ExperimentResult
}
foreach ($study in 'lugs/verify-extended','p2-0/contracts','p2-0/plates','p2-0/geometry','p2-0/photo-review','p2-0/file-transport') {
  node "experiments/$study.mjs"
  Confirm-ExperimentResult
}
$families = 'auxiliary','lugs','faces','tube','tripart','zones','controls'
foreach ($browser in 'chrome','msedge','webkit') {
  $env:RAIL_BROWSER = $browser
  foreach ($suite in (@('browser','library','inspection','step') + $families)) {
    npm run "verify:$suite"
    Confirm-ExperimentResult
  }
}
$env:RAIL_BROWSER = 'chrome'
foreach ($mode in 'limited','oom') {
  $env:STEP_MEMORY = $mode
  npm run verify:step
  Confirm-ExperimentResult
}
Remove-Item Env:STEP_MEMORY
python scripts/check_stl.py
Confirm-ExperimentResult
python scripts/check_inventory.py
Confirm-ExperimentResult
foreach ($suite in (@('rail','fixings','assembly','catalog') + $families)) {
  python "scripts/check_$suite.py" chrome msedge webkit
  Confirm-ExperimentResult
}
npm ci --prefix experiments/step/reader --ignore-scripts --no-audit --no-fund
Confirm-ExperimentResult
python scripts/check_step.py chrome msedge webkit limited
Confirm-ExperimentResult
node experiments/step/reader/p1-11.cjs chrome msedge webkit limited
Confirm-ExperimentResult
python scripts/distribute-cad.py
Confirm-ExperimentResult
```

Para el último paso se reutilizaron los archivos de origen conservados en la caché local de distribución. El script comprueba sus huellas. Para repetir la comprobación de sesiones locales, servir `dist` con `npm run preview` y ejecutar en otra terminal `npm run verify:live -- --local`. El ensayo P2-A empleó un puerto local alternativo en su copia del verificador, sin modificar la URL del producto. No se ha ejecutado el modo de comprobación remota.

En el equipo de desarrollo, las salidas completas de P2-A están bajo `artifacts/p2-0/`. El directorio `baseline` conserva la primera copia y `lf` la reconstrucción con LF. Los informes de los cinco experimentos se encuentran en `artifacts/p2-0/` de cada copia. La revisión de las fotos se ejecutó después del barrido inicial y dio el mismo informe en las dos copias. `summary.txt` recoge el código de salida y los segundos de cada ejecución, incluidos errores y repeticiones. `independent.txt` registra los lectores. `lf-experiments.log`, `inspections.txt`, `lf-compare.log` y `lf-live.log` permiten distinguir comprobaciones originales, ajustes y reconstrucción. Las evidencias locales quedan fuera de Git y de la web.
