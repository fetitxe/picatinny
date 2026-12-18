# Etapa 4 de P0 · Verificación de la Mordaza y el conjunto

**Picatinny 0.4.0 · Ensayo local en Windows x64.** Se completaron los recorridos previstos para una Mordaza sola y una Mordaza montada en un Raíl. Se repitieron los del Raíl. Los [criterios de aceptación](ACEPTACION.md) y la [ficha de la Mordaza](MORDAZA.md) describen las condiciones, fuentes y convenciones dimensionales.

## Repetir el recorrido en el editor

1. Abrir la [vista previa](http://127.0.0.1:4186/picatinny/) y cargar el [ejemplo v3](../public/example-assembly.json). Comprobar que hay tres piezas. Con seis ranuras el eje cae en la tercera desde −X, en X = −5,0038 mm. Con cinco, en X = 0.
2. En **Mordaza**, desplazar la división a +6,7772 y después a −6,7772 mm. Inspeccionar en **Perfil** el cambio de reparto y aislar A y B para ver los alojamientos. Descargar las dos mitades juntas y el conjunto completo. Comprobar que solo cambia el inventario al cambiar el tipo de descarga.
3. Volver al Raíl, dejar una ranura sin extensiones y mantener los 24 mm de longitud de la Mordaza. La aplicación debe indicar que falta espacio y bloquear todos los STL y ZIP. Guardar y abrir el JSON del conflicto. Al recuperar seis ranuras debe poder descargarse otra vez el conjunto sin perder la división.
4. Quitar el Raíl y confirmar. La Mordaza queda centrada en X = 0. Guardar de nuevo, abrir el proyecto y comprobar que el ZIP contiene exactamente dos STL. Cargar cada STL en milímetros conservando su origen.

## Resultado frente a los criterios

| Criterio | Resultado observado |
|---|---|
| AC-01 | Un Raíl, dos mitades o las tres piezas en conjunto. Se rechazaron archivos vacíos, duplicados y componentes desconocidos. El tornillo y la tuerca comerciales quedan fuera del inventario exportable. |
| AC-04 | Dos mitades continuas en el centro y en ambos límites de división. Se admitieron valores a 0,0001 mm por dentro y se rechazaron a 0,0001 mm por fuera. Se probaron las dimensiones mínimas y máximas combinadas, entradas incompletas e incompatibilidades del cierre. |
| M-04 y montaje | Coincidieron las posiciones de referencia y el desempate. Se probaron los nueve pares de terminaciones, falta de longitud y reservas de cabezas y bridas. Una posición obstruida dio paso a la siguiente admisible o produjo un error. Se conservaron los puntos personalizados. |
| AC-09 | Los conflictos, una revisión en cálculo y el fallo del motor impidieron descargar geometría desactualizada. Se recuperó la edición después de corregir los bloqueos y tras interrumpir deliberadamente la carga de WASM. |
| AC-10 | Un visor en tres pestañas. Se probaron selección en escena y lista, giro, desplazamiento, zoom, centrado, ocultación, recuperación y aislamiento. Ocultar las piezas o aislar una mantuvo el contenido del ZIP. |
| AC-11 | Los STL individuales y los contenidos de los ZIP coincidieron byte por byte en la misma revisión. Se mantuvo la posición de las mallas. La lectura independiente se detalla más abajo. |
| AC-12 parcial | Se recuperaron las definiciones v3 individuales, montadas y con conflictos representables. Se conservaron v1 y v2 del Raíl. Se rechazaron formatos desconocidos sin sustituir el proyecto. Quedan la duplicación y restauración previstas para la etapa 5. |
| AC-13 parcial | Durante las pruebas locales solo se observaron solicitudes GET dentro de la subruta, sin parámetros. La única clave de almacenamiento local tras cambiar de idioma fue `picatinny.language`. Quedan los ensayos de telemetría y publicación. |

## Cierre compartido y probetas Weaver

El [ensayo de sección](../tests/assembly.test.js) contrastó la fórmula con un muestreo angular de la envolvente del M4. El [ensayo con sólidos](../scripts/verify-assembly.mjs) calculó aparte la intersección sobre probetas de 4 mm de espesor, con secciones circulares discretizadas en 512 lados. El umbral numérico para distinguir una interferencia fue 0,0001 mm³.

| Sección de prueba | Intersección en mm³ | Resultado |
|---|---:|---|
| Picatinny plana, 5,2324 × 2,9972 mm | 0 | Paso libre |
| Weaver ideal plana, 4,572 × 2 mm | 0 | Paso libre |
| Weaver ideal semicircular, radio 2,286 mm | 0 | Paso libre |
| Plana estrecha, 3,5 × 2 mm | 1,11807 | Interferencia detectada |
| Plana de poca profundidad, 4,572 × 1 mm | 3,86355 | Interferencia detectada |
| Semicircular estrecha, radio 1,75 mm | 1,50703 | Interferencia detectada |

El eje único evita exigir un paso entre ranuras. Las dos secciones Weaver favorables dejan unos 0,165 mm por lado en el borde superior bajo las hipótesis ensayadas. La forma y profundidad de las probetas son supuestos de ensayo. El contraste se limita al paso del tornillo. No se ha medido una contraparte Weaver completa ni se ha probado su acoplamiento. La referencia de generación del Raíl sigue siendo MIL-STD-1913 con la corrección de 1999.

## Geometría y archivos

Pasaron **59 de 59 pruebas** de Node. Se generaron 26 proyectos de control, seis de Mordaza sola y veinte montados, con 72 STL y 46 ZIP. Se regeneró cada proyecto tras serializarlo y se compararon los archivos. Otros 80 casos de dimensiones variables comprobaron la generación y la topología dentro del motor. También se repitieron los ensayos de Raíl y fijaciones, con relectura de 64 STL sin fijaciones y 32 con ellas.

El [lector independiente](../scripts/check_assembly.py) añadió dos proyectos descargados por cada navegador. En total examinó **34 proyectos, 92 STL y 58 ZIP**, contando las repeticiones. Las descargas de los cuatro motores coincidieron con los ejemplos de Node.

- **Mallas.** Se comprobaron normales, orientación, conectividad, caras degeneradas y duplicadas, volumen y característica de Euler. Cada mitad tiene una sola superficie cerrada con un paso y Euler 0. Se compararon secciones del pasante, asientos y accesos laterales. El lector volvió a calcular los centros de montaje y contrastó los contactos sobre las crestas y en los flancos inferiores a Z = −4,3 mm.
- **Interferencias.** El motor comprobó las mitades entre sí y con el Raíl, además de las envolventes del cierre y los accesos laterales rectos. [Blender 2.91.0](../scripts/check_intersections.py) detectó el control positivo sin señalar autointersecciones en los 72 STL de Node. Son pruebas numéricas de precisión finita.
- **Archivos.** Con `zipfile` se verificaron inventario, orden, nombres, CRC, método sin compresión y coincidencia de cada entrada con su STL. La huella SHA-256 del ZIP del conjunto inicial fue `76ae3b06c1339550c0fcdb1e130abafeba1b63d61695b5a71b1a4891eb2106e4`.
- **Importación.** El lector local de Kiri:Moto importó las tres descargas de Chrome del conjunto inicial. El Raíl presentó 180 triángulos y dimensiones de 60,0456 × 21,209 × 12,3218 mm. A y B midieron 24 × 17,7 × 18 mm cada una, con 1 068 y 580 triángulos respectivamente. El entorno de lectura bloqueó las cargas auxiliares de WASM y workers de Kiri:Moto. Solo se ensayó la lectura de malla, sin laminado ni impresión.

| Medida en las mitades | Máximo observado, redondeado hacia arriba | Presupuesto digital |
|---|---:|---:|
| Desviación de coordenadas y secciones | 0,000001526 mm | 0,0001 mm |
| Error relativo del volumen | 0,000005741 % | 0,001 % o 0,001 mm³, el mayor en valor absoluto |

Las referencias de volumen incluyen la discretización de los vaciados. Los presupuestos de regresión no prescriben tolerancias de fabricación.

## Navegadores y compilación

El [ensayo web](../scripts/verify-browser.mjs) y los [recorridos de conjunto](../scripts/verify-assembly-browser.mjs) superaron 21 grupos de comprobaciones por navegador en Chrome 158.0.8127.108, Edge 159.0.4402.55, Firefox 162.0.1 y WebKit 27.2. Se usaron ventanas de 1 440 × 1 000, 390 × 844 y 320 × 680 píxeles. Los tamaños pequeños se simularon en escritorio. La prueba de giro se repitió desde la vista isométrica tras detectar que el arrastre de prueba partía del polo de la vista superior.

Se usaron Node 24.22.1, npm 10.8.2, Vite 8.4.4, Manifold 4.0.0, Three.js 0.187.0, Ajv 8.20.0 y Playwright 1.66.1. En otra copia se instalaron las dependencias desde la caché con el archivo de bloqueo. Volvieron a pasar las 59 pruebas y los 17 archivos compilados coincidieron por SHA-256. Se mantienen los avisos de Vite sobre la rama de Node del cargador WASM y el tamaño del JavaScript principal, de 701,33 kB minificado y 170,02 kB comprimido.

## Reproducción

En PowerShell, desde la raíz de una copia limpia con Chrome y Edge instalados, ejecutar lo siguiente. Con los navegadores de Playwright ya disponibles en la ruta indicada se puede omitir su instalación.

```powershell
npm ci --ignore-scripts --no-fund --no-audit
npm test
npm run build
npm run verify:rail
npm run verify:fixings
npm run verify:assembly
$env:PLAYWRIGHT_BROWSERS_PATH = "$PWD/artifacts/stage2/tmp/browsers"
npx playwright install firefox webkit
foreach ($engine in 'chrome','msedge','firefox','webkit') {
  $env:RAIL_BROWSER = $engine
  npm run verify:browser
  if ($LASTEXITCODE) { throw $engine }
}
```

La prueba web levanta un servidor temporal en 4197. Para inspección manual usar `npm run preview` en 4186. La relectura se ejecutó con Python 3.11, Trimesh 5.2.5 y NumPy 1.25.2. Si se omiten los nombres de navegadores se leen únicamente los modelos generados con Node. Para Blender usar su ruta completa si el ejecutable no está en la ruta del sistema.

```powershell
python -m venv artifacts/check-env
./artifacts/check-env/Scripts/python.exe -m pip install -r scripts/requirements-check.txt numpy==1.25.2
./artifacts/check-env/Scripts/python.exe scripts/check_rail.py chrome msedge firefox webkit
./artifacts/check-env/Scripts/python.exe scripts/check_fixings.py chrome msedge firefox webkit
./artifacts/check-env/Scripts/python.exe scripts/check_assembly.py chrome msedge firefox webkit
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/check_intersections.py -- assembly
```

Para repetir la importación opcional, preparar el módulo local con la huella indicada en la [etapa 2](ETAPA-2.md) y ejecutar `node scripts/verify-import.mjs assembly`. En `artifacts/stage4/` quedan los modelos en `models/`, los informes `report.json`, `trimesh.json`, `intersections.json` e `import.json` y una carpeta por navegador con `browser.json`, descargas y capturas. Las evidencias generadas se excluyen del repositorio.

**Límites de esta entrega.** Las cotas del cuerpo, las separaciones y los alojamientos son convenciones provisionales del modelo digital. Quedan pendientes las mediciones de contrapartes civiles, el acceso con herramienta y la comprobación física del ajuste. La etapa no evalúa resistencia o cargas. No se han publicado cambios en GitHub Pages ni activado métricas.
