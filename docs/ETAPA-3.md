# Etapa 3 · Primera distribución en el Raíl

**18 de diciembre de 2026 · versión 0.3.0 · ejecución local en Windows x64.** Se ensayó la combinación aceptada de pasantes M3 a M5, patrón de cuatro puntos de RAM-B-347U y pasos independientes para cinta T50R. Las [condiciones de aceptación](ACEPTACION.md) y la [ficha de fijaciones](FIJACIONES.md) detallan las referencias y el alcance.

## Recorrido reproducible

1. Abre [el editor local](http://127.0.0.1:4186/picatinny/) y prueba el [ejemplo de 50 mm](../public/example-fixings.json). En **Planta** se ven cuatro agujeros y dos pasos rectangulares. En **Editar centros**, cambia X de AMPS P1 a −26 e Y de Bridas P2 a −23.
2. Cambia la anchura de la base a 42 mm y la longitud del cuerpo a 55 mm. Aparecen dos conflictos. El visor no conserva un resultado exportable. Guarda el JSON, pulsa **Regenerar** en AMPS y cancela. Los dos centros y el resto de parámetros siguen en el archivo.
3. Pulsa **Nuevo** y abre el borrador. Corrige el primer punto con X = −22. Sigue bloqueado el STL. Corrige el segundo con Y = −20. El aviso de proximidad al borde y el de personalización del patrón permiten descargar la pieza.
4. Para probar una regeneración imposible, parte otra vez del ejemplo. Pon Bridas P1 en X = 18,9992 e Y = 19,2. El hueco respeta el diámetro del pasante pero invade el espacio de la cabeza de AMPS P2. Al intentar regenerar AMPS se conserva el proyecto y se indica el fallo en el bloque.

## Resultados

| Criterio y alcance | Evidencia observada |
|---|---|
| AC-05 parcial · F-01 a F-05 | Cada combinación de tres métricas y dos orientaciones del patrón produjo el mismo STL que sus cuatro pasantes individuales equivalentes. Se probaron grupos mixtos, laterales independientes, patrón sin sitio, colisiones y catálogos incompletos. |
| AC-06 · V-01 y V-02 | Dos grupos personalizados conservaron identidades, posiciones, giros de brida, altas y bajas al cambiar el soporte. Un desacuerdo de cantidad mantuvo el inventario con error. Se comprobó la simetría de los centros iniciales. |
| AC-07 · V-02 | Dos errores simultáneos persistieron al guardar, cancelar, abrir un proyecto nuevo y recargar. Cada diagnóstico llevó al campo correspondiente. |
| AC-08 · V-03 | En ambos grupos se comparó la propuesta con una generación desde cero sobre las mismas reservas. La confirmación eliminó las modificaciones, altas y bajas del bloque elegido. Se comprobaron vecinos personalizados y automáticos. Un bloqueo por reserva o superficie insuficiente conservó el original. |
| AC-09 · V-04 | Dos correcciones sucesivas, un aviso aislado y los límites numéricos de borde y perfil produjeron el bloqueo o desbloqueo esperado. Hubo pruebas de respuesta tardía, fallo del worker y tiempo agotado con dobles de prueba. En cada navegador se interrumpió la carga de WASM a propósito, se recuperó y se verificó un intento de descarga en el mismo evento de edición. |
| AC-11 parcial · E-01 | Un STL binario por Raíl. Las descargas del ejemplo antes y después de abrirlo en cada navegador coincidieron byte por byte con Node. Se midieron entradas y salidas en la malla exportada. |
| AC-12 parcial · E-02 | Lectura y escritura v1 y v2. Los casos con bloques pasaron 20 ciclos de serialización y recarga por estado. Se verificaron copias independientes en memoria, archivo con las 48 entradas permitidas, coma decimal y rechazo de identidades repetidas, catálogo ajeno y patrones automáticos adulterados. No hay un botón específico de duplicación en esta etapa. |
| AC-13 parcial y ES/EN | Las solicitudes observadas por Playwright en la página quedaron dentro de la subruta local, sin parámetros ni envíos de diseños. En el almacenamiento local solo se observó la clave de idioma. Se cambió de idioma en conflicto. La comprobación de Umami en producción sigue pendiente. |

**Pruebas de código.** 46 de 46 superadas, incluidas 13 nuevas en [fixings.test.js](../tests/fixings.test.js). Se volvió a ejecutar el barrido de 1 a 64 ranuras y 400 muestras deterministas sin fijaciones, con semilla 8121. Las pruebas de navegador cubrieron 15 recorridos agrupados en cada entorno. No se contabilizaron como pruebas unitarias adicionales.

**Navegadores.** Chrome 158.0.8127.108, Edge 159.0.4402.55, Firefox 162.0.1 y WebKit 27.2 completaron el recorrido. Edge y Firefox necesitaron perfiles temporales fuera del entorno restringido de ejecución. Se simularon ventanas de escritorio y de 390 × 844. La simulación no acredita el rendimiento en un móvil físico. La comprobación de idioma y la prueba de fallo intencionado no enviaron datos a servicios externos.

## Relectura geométrica

El [generador de casos](../scripts/verify-fixings.mjs) produjo 20 modelos con 114 pasos. Incluyen un caso de 20 pasos, espesores extremos, ampliación de un solo lado, dos orientaciones, tres métricas y centros personalizados. Las 12 descargas de los cuatro navegadores elevan la muestra a 32 archivos con 186 pasos, contando repeticiones. La regresión sin fijaciones añade 48 modelos y 16 descargas.

[Trimesh](../scripts/check_fixings.py) leyó los registros sin reparar las mallas. Se reconstruyeron índices por igualdad exacta de vértices. Se contrastaron orientación, normales, caras degeneradas y duplicadas, conectividad, volumen, característica de Euler, perfil, ranuras y contornos de cada apertura en las dos caras. Una línea por cada centro verificó el paso libre. Las dimensiones de referencia de esta comprobación se calculan en Python sin llamar al generador.

| Magnitud | Máximo observado con fijaciones | Condición |
|---|---:|---:|
| Desviación en los contornos de pasos | 0,00000747 mm | ≤ 0,0001 mm |
| Desviación de coordenadas del Raíl | 0,00000918 mm | ≤ 0,0001 mm |
| Error relativo del volumen | 0,00000955 % | ≤ 0,001 % o 0,001 mm³, el mayor en valor absoluto |

Valores redondeados hacia arriba. La desviación se compara con el polígono previsto. La flecha de discretización frente a la circunferencia ideal se comprobó aparte, inferior a 0,001 mm. En los 64 archivos sin fijaciones la desviación máxima de coordenadas fue inferior a 0,00001524 mm.

**Ejemplo mixto.** Una superficie cerrada y conectada, seis pasos, Euler −10, 2 300 triángulos y volumen leído de 16 831,1541 mm³. Dimensiones de referencia de 60,0456 × 50 × 12,3218 mm. SHA-256 del STL `725a205d80c070fd9675de397be02a1718d106c67bcd0bf9ab3329125c4a5cb2`.

[Blender 2.91.0](../scripts/check_intersections.py) detectó el control positivo sintético y no indicó autointersecciones en los 20 modelos nuevos. Es una comprobación complementaria con precisión finita. El lector de Kiri:Moto importó sin conexión las descargas de Chrome del ejemplo y de la corrección manual. Coincidieron los registros de vértices y los recuentos de 2 300 y 2 276 triángulos. La segunda envolvente midió 55 × 42 × 12,3218 mm dentro del presupuesto digital. Este recorrido no incluyó impresión ni laminado de producción.

## Repetición

Entorno de referencia con Node 24.22.1, npm 10.8.2, Vite 8.4.4, Manifold 4.0.0, Three.js 0.187.0, Ajv 8.20.0 y Playwright 1.66.1. En una segunda copia con dependencias instaladas desde el archivo de bloqueo volvieron a pasar las 46 pruebas y coincidieron por SHA-256 los 14 archivos de la compilación. Se mantienen los avisos de Vite sobre la rama de Node del cargador WASM y el tamaño del JavaScript principal, de 648,75 kB minificado y 161,36 kB comprimido.

En una copia limpia con Chrome y Edge instalados, desde PowerShell en la raíz del proyecto, ejecutar lo siguiente.

```powershell
npm ci --ignore-scripts --no-fund --no-audit
npm test
npm run build
npm run verify:rail
npm run verify:fixings
$env:PLAYWRIGHT_BROWSERS_PATH = "$PWD/artifacts/stage2/tmp/browsers"
npx playwright install firefox webkit
foreach ($engine in 'chrome','msedge','firefox','webkit') {
  $env:RAIL_BROWSER = $engine
  npm run verify:browser
  if ($LASTEXITCODE) { throw $engine }
}
```

La prueba web levanta temporalmente la subruta `/picatinny/` en el puerto local 4197. La vista previa del usuario usa 4186. Para la lectura externa se emplearon Python 3.11, Trimesh 5.2.5 y NumPy 1.25.2. Omitir los nombres de navegador para comprobar solo los modelos de Node. Blender debe estar en la ruta de ejecutables o invocarse mediante su ubicación completa.

```powershell
python -m venv artifacts/check-env
./artifacts/check-env/Scripts/python.exe -m pip install -r scripts/requirements-check.txt numpy==1.25.2
./artifacts/check-env/Scripts/python.exe scripts/check_rail.py chrome msedge firefox webkit
./artifacts/check-env/Scripts/python.exe scripts/check_fixings.py chrome msedge firefox webkit
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/check_intersections.py -- fixings
```

Para el control opcional de importación se reutilizó el módulo local con la huella comprobada en [la etapa 2](ETAPA-2.md). Una vez disponible en la ruta indicada allí, ejecutar `node scripts/verify-import.mjs fixings`. Los resultados de la etapa están en `artifacts/stage3/`, con archivos en `models/`, informes de lectura, intersecciones e importación y una carpeta de descargas, capturas e informe por navegador. Se excluyen del repositorio las evidencias generadas y las dependencias de ensayo.

**Pendiente.** Faltan las mediciones de contrapartes, la verificación física de ajuste y el resto de familias de P0. El ejemplo y los márgenes de diagnóstico no prescriben tolerancias de fabricación. La Mordaza, el cierre y los conjuntos ZIP corresponden a otras etapas. No se ha publicado el sitio ni activado telemetría.
