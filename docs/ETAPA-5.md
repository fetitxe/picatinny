# Etapa 5 de P0 · Verificación del catálogo y los proyectos

**Picatinny 0.5.0 · Windows x64.** Se ejecutaron las pruebas del [plan de aceptación](ACEPTACION.md) con los datos del [catálogo civil](CATALOGO.md). Los informes generados se guardan en `artifacts/stage5/` fuera del control de versiones. Se mantiene la etapa 6 de publicación y telemetría por separado.

## Recorrido manual de comprobación

1. Abrir la [vista previa local](http://127.0.0.1:4186/picatinny/) y cargar el [ejemplo v4](../public/example-project.json). Inspeccionar en la Mordaza cada entrada lateral de tuerca y el taladro ciego. Descargar el ZIP completo.
2. En **Mordaza**, elegir **Duplicar** y modificar la corrección a −0,2 mm. Comprobar el paso M4 de 4,3 mm y la entrada del inserto de 5,7 mm. Con +0,4001 mm se deben bloquear los STL y ZIP. Volver a 0 y recuperar el valor predeterminado.
3. Editar el centro X de P1 en **Tuercas laterales** a 0. En **Raíl**, mover el centro Y de P1 en **Oblongos** a 0. Guardar este borrador con dos conflictos y volver al original. El original debe conservar sus parámetros y descargas.
4. Abrir el borrador. Cancelar la regeneración de las tuercas y luego confirmarla. Sigue pendiente el error del Raíl. Recuperar la Y original del oblongo, 31,3023 mm. El ZIP vuelve a coincidir con el original.
5. **Restablecer todo** conserva un Raíl y una Mordaza con valores iniciales y sin bloques de fijación. **Nuevo** inicia un Raíl solo.

## Observaciones por criterio

| Criterio | Resultado observado |
|---|---|
| AC-05 | Cada una de las nueve opciones de bloque se generó por separado en ambas superficies. Se cubrieron M3, M4 y M5, orientación de oblongos y bandas, AMPS, combinaciones y componentes vacíos. Las 56 invasiones deliberadas del perfil se rechazaron. |
| AC-06 y AC-07 | Se conservaron centros, orientación, altas, bajas y datos generales. Se recuperaron los conflictos en ambos componentes, incluidos errores de profundidad, anchura, acceso lateral y reserva del cierre. Se rechazó una entrada lateral obstruida aunque la tuerca y el obstáculo estuvieran separados. |
| AC-08 y AC-09 | Se comprobó cancelación, fracaso sin sustitución, regeneración del único bloque elegido y corrección manual por etapas. Una correa exterior que tapa el canal puede impedir el montaje. La regeneración busca una distribución que deje paso. La geometría queda bloqueada mientras haya errores, aunque el componente esté oculto. |
| AC-10 y AC-11 | Persistió el visor único. Se repitieron selección, cámara, ocultación, recuperación, exportación por pieza y ZIP en origen común. Se verificaron nombres, orden, método, CRC y coincidencia binaria de cada entrada. |
| AC-12 | Se comprobaron proyectos automáticos, personalizados y con conflictos. Copia independiente, retorno al original, restablecimiento global y cancelación. Se probaron entradas truncadas, unidades o versiones desconocidas, exceso de tamaño y campos inesperados sin sustituir el diseño. Se conservó la geometría anterior hasta actualizar el componente. |
| AC-14 | Se admitieron −0,20 y +0,40 mm y se rechazaron −0,2001 y +0,4001 mm. Cero explícito y valor por defecto produjeron archivos iguales con distinto origen del ajuste. El retorno recuperó el ZIP inicial. Se verificaron la omisión de esquinas ocupadas, los flancos, el eje transversal y los apoyos. |

Durante las pruebas de AC-13 en local solo se admitieron GET bajo la subruta prevista, sin consultas ni transmisiones de configuraciones. Tras cambiar de idioma la única clave observada en almacenamiento local fue `picatinny.language`. Quedan pendientes los escenarios del servicio de métricas y el alojamiento real.

## Muestras e instrumentos

Pasaron **76 de 76 pruebas** de Node. El [generador de casos de catálogo](../scripts/verify-catalog.mjs) produjo 59 proyectos, 93 STL y 34 ZIP. Incluyó 56 casos de bloques individuales, el ejemplo de conjunto, una variante con correcciones distintas y una referencia sin fijaciones. Cada caso se guardó, recargó y regeneró. El [lector externo](../scripts/check_catalog.py) añadió las descargas del conjunto de los cuatro navegadores. Con repeticiones se verificaron **63 proyectos, 105 STL y 38 ZIP** de esta etapa.

Trimesh leyó los STL sin reparación. Se reconstruyeron índices por igualdad exacta y se comprobaron conexión, orientación, normales, caras duplicadas, degeneraciones y Euler. Un inserto ciego no añade un túnel. Un pasante con canal lateral añade dos. Se recalculó el volumen previsto con integración independiente y se leyeron secciones de las mallas. En los canales se tomaron cinco secciones desde el centro hasta el 99 % del recorrido lateral y se contrastaron el fondo y la altura de entrada. En los avellanados se midieron tres profundidades. En los insertos se comprobó la pared de fondo.

| Control v4 | Máximo observado, redondeado hacia arriba | Presupuesto digital |
|---|---:|---:|
| Desviación en las secciones | 0,000001038 mm | 0,0001 mm |
| Error relativo del volumen | 0,000003571 % | 0,001 % o 0,001 mm³, el mayor en valor absoluto |

[Blender 2.91.0](../scripts/check_intersections.py) detectó el control positivo sintético y no indicó autointersecciones en los 93 STL generados directamente. El [lector aislado de Kiri:Moto](../scripts/verify-import.mjs) abrió los tres STL descargados en Chrome. El Raíl presentó 2 900 triángulos y dimensiones de 100,076 × 104 × 17,3218 mm. Las mitades A y B midieron 50 × 23,7 × 18 mm con 2 640 y 2 152 triángulos. La comprobación sin conexión cubre la lectura de las mallas. Las cargas complementarias de workers y WASM del laminador permanecieron bloqueadas. No se realizó laminado ni impresión.

El ZIP de ejemplo tiene SHA-256 `c1fa9829a0fe87c09979670db7e00dd4bc687f001bf61fcb84ac9b1be4635665`. El STL mixto de la [etapa 3](ETAPA-3.md) y el ZIP inicial de la [etapa 4](ETAPA-4.md) conservaron sus huellas anteriores. La regresión de las etapas 2 a 4 incluyó la relectura de otros 64 STL sin fijaciones, 32 con fijaciones y 92 STL y 58 ZIP de la primera Mordaza. Se repitieron el barrido de 64 umbrales, 400 casos de Raíl, 80 de conjunto y las seis probetas de paso del M4.

## Entorno y reproducción

Entorno de referencia con Node 24.22.1, npm 10.8.2, Vite 8.4.4, Manifold 4.0.0, Three.js 0.187.0, Ajv 8.20.0 y Playwright 1.66.1. Se superaron 27 grupos de pruebas por navegador en Chrome 158.0.8127.108, Edge 159.0.4402.55, Firefox 162.0.1 y WebKit 27.2. Se comprobaron ventanas de escritorio y anchos simulados de 390 y 320 píxeles. La interrupción intencionada de WASM produjo los errores de red previstos y se comprobó la recuperación. Se corrigieron la indicación de carga anterior durante una nueva apertura y la publicación de validadores al ejecutar compilaciones concurrentes.

En una copia limpia se empleó la caché local de npm con `--offline`. Se repitieron las 76 pruebas y los 19 archivos de salida coincidieron por SHA-256. Vite mantiene los avisos sobre la rama de Node del cargador WASM y el tamaño del archivo JavaScript principal, de 757,64 kB minificado y 178,78 kB comprimido. No se observaron errores de página en las cuatro ejecuciones finales.

Para repetir en PowerShell desde la raíz con Chrome y Edge instalados, ejecutar lo siguiente. Omitir la descarga de Firefox y WebKit si ya están en la ruta indicada.

```powershell
npm ci --ignore-scripts --no-fund --no-audit
npm test
npm run build
npm run verify:rail
npm run verify:fixings
npm run verify:assembly
npm run verify:catalog
$env:PLAYWRIGHT_BROWSERS_PATH = "$PWD/artifacts/stage2/tmp/browsers"
npx playwright install firefox webkit
foreach ($engine in 'chrome','msedge','firefox','webkit') {
  $env:RAIL_BROWSER = $engine
  npm run verify:browser
  if ($LASTEXITCODE) { throw $engine }
}
```

El ensayo de navegador usa el puerto local 4197 y la vista previa manual usa 4186. Para la lectura externa se emplearon Python 3.11, Trimesh 5.2.5 y NumPy 1.25.2. Si Blender no está en la ruta del sistema, usar la ubicación completa de su ejecutable.

```powershell
python -m venv artifacts/check-env
./artifacts/check-env/Scripts/python.exe -m pip install -r scripts/requirements-check.txt numpy==1.25.2
foreach ($script in 'rail','fixings','assembly','catalog') {
  ./artifacts/check-env/Scripts/python.exe "scripts/check_$script.py" chrome msedge firefox webkit
  if ($LASTEXITCODE) { throw $script }
}
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/check_intersections.py -- catalog
```

El control de importación opcional se repite con `node scripts/verify-import.mjs catalog` usando el módulo y la huella documentados en la [etapa 2](ETAPA-2.md). En `artifacts/stage5/` se generan `report.json`, `trimesh.json`, `intersections.json`, `import.json`, modelos en `models/` y las descargas, capturas e informe `browser.json` de cada navegador.

**Pendiente de comprobación física.** Medir herrajes y contrapartes civiles, comprobar entrada y extracción de la tuerca real, acceso con herramienta, instalación de insertos y ajuste con material y proceso registrados. No se han ensayado roturas, resistencia, cargas ni idoneidad para uso concreto. La geometría comprobada se limita a las referencias y modelos indicados.
