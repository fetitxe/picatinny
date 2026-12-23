# P2.4 · Tapa rígida para el gancho de la Mordaza

23 de diciembre de 2026 · P2-E · F-02, F-03 y F-04 · 0.26.0 local

El [ejemplo v19](ejemplo-p2-4.json) contiene seis piezas. Abre la pestaña **Mordaza** y mueve el control de elevación. En la primera mitad del recorrido la tapa se separa del gancho. En la segunda, el cable sale de la guía. Los archivos representan la tapa en su asiento. La [revisión de propiedad industrial e intelectual](REVISION-PI.md) documenta los cambios de distribución y sus límites.

## Elección aprobada

El caso de uso es guiar el tramo recto de un cable de cámara y rodearlo en servicio sin tener que pasar los conectores. El [cable de referencia 2200000620](https://docs.baslerweb.com/basler-cable-usb3-microb-sl-a-s) y el acceso superior son los de [P2.3](ETAPA-P2-3.md).

| Alternativa | Decisión |
| --- | --- |
| Clip comercial reemplazable | El [RA6 151-13401](https://www.hellermanntyton.com/products/clips-clamps-and-plugs/ra6/151-13401) requiere una base adhesiva de 19 × 19 mm. El apoyo inicial de A mide 17,7 mm de ancho. Faltan cotas de apertura. Descartado para esta variante. |
| Clip elástico impreso | Una boca libre menor que el diámetro que debe atravesarla exige deformación. Faltan el ensayo del material y la comprobación de apertura, recuperación y ciclos. Se aplaza. |
| Tapa rígida guiada | Se coloca verticalmente desde arriba, después de cerrar la Mordaza y colocar el cable. Para desmontar se levanta primero la tapa 15 mm y se aparta. No hay enclavamiento, flexión prevista ni retención garantizada frente a inversión, vibraciones o esfuerzos. |

## Geometría y archivo

La [sección YZ](../src/lid.js) se extruye con la misma longitud y posición X del gancho. Todas las alturas parten de la cara superior de A. La cara inferior del puente está a 11,3 mm y la superior a 14,3 mm. Los apoyos se sitúan a 8 y 10 mm. Los faldones de 2 mm bajan 4 mm desde cada apoyo, con 0,3 mm de juego lateral por lado. El cable de Ø8 mm sobre el fondo de 3 mm deja 0,3 mm bajo el puente. Al elevar la tapa 15 mm, la cota inferior del faldón más bajo pasa a 19 mm, 0,7 mm por encima del cable máximo en la posición alta de referencia.

La sección barrida se obtiene prolongando el techo 15 mm porque cada vertical intercepta un único intervalo de material. Se comprueba frente a la Mordaza, el Raíl, el cable colocado y las reservas de montaje. Con la tapa arriba se comprueba la salida del cable. El [control independiente de mallas](../scripts/lid-models.mjs) reconstruye el barrido mediante cinco prismas y la trayectoria del cable mediante la envolvente convexa de dos cilindros. Se incluyen topes y reservas de herrajes. El movimiento del visor no interviene en la validación.

La opción **Añadir tapa rígida guiada** está desactivada inicialmente. El [esquema v19](../public/project-v19.schema.json) añade el booleano opcional `clamp.hook.lid`. La ausencia equivale a gancho abierto. Se leen v1–v19 y se escribe v19, también en biblioteca. Desactivar el gancho conserva la opción y retira la tapa del inventario. Se mantienen los conflictos con la escuadra, la tripartida, la segmentación, la leva y el pomo. Las reservas laterales tienen en cuenta los faldones. Una interferencia activa bloquea la exportación del modelo y conserva los datos. Centrar de nuevo solo sustituye X.

La pieza `hook_lid` pertenece a la Mordaza. Se descarga por separado y en los ZIP de grupo y conjunto. Los planos de sección y la vista separada se aplican al modelo nominal. La vista montada permite elevar la tapa y mostrar el cable temporal. Ni cable ni herrajes se exportan.

## Verificación ejecutada

| Control | Resultado |
| --- | --- |
| Pruebas automáticas | 267 de 267, sin omisiones. Incluyen márgenes de 0,0001 mm, posiciones simétricas, conflictos exclusivos de la tapa con pasante y cinta, conservación, regeneración, v18, rechazo de v20 y licencias. |
| Serie P2-E | 13 configuraciones, 44 STL, 13 tapas y 31 piezas restantes idénticas a sus equivalentes de gancho abierto en la compilación actual. 170 comprobaciones de separación y 26 obstáculos intermedios detectados. Se forzaron también contactos por desplazamiento vertical y lateral. |
| Lectura externa | El [lector de secciones](../scripts/check_lid.py) contrastó apoyos, juego, espesores, volumen, posición y topología. Blender 2.91 revisó las 44 mallas con control positivo, sin autointersecciones. Kiri:Moto reimportó la tapa de 12 × 16,9 × 10,3 mm. |
| Interfaz y descargas | [Pruebas de tapa](../scripts/verify-lid.mjs) en Chrome 159.0.8154.113, Edge 159.0.4402.78 y WebKit 27.2. ES/EN a 320, 390 y 1440 px, teclado, ocultación, restauración y conflictos. Las seis descargas individuales con la tapa elevada coincidieron con los archivos de los ZIP en posición nominal. Se cotejaron 12 ZIP específicos de tres y seis piezas. |
| STEP | OCP 7.9.3.1.1 y Brepkit 4.12.11 reabrieron 819 archivos de matriz y otros 100 de cuatro perfiles. OCP examinó 528 pares de matriz y 84 adicionales. Error de volumen máximo en matriz de 0,00002206 mm³ y diferencia relativa entre lectores inferior a 1,71 × 10⁻¹⁰. Los 775 STEP de P2.3 coincidieron tras normalizar fecha y contador de sesión. |
| Regresión | 20 recorridos por navegador, 60 en total, incluidas las seis actualizaciones y reversiones desde P0 y P1. En conjunto, 562 archivos en 18 lotes de Blender y 72 reimportaciones de Kiri:Moto. Pasaron 19 series Python, 13 controles de generación, inventario y privacidad y 17 experimentos de regresión. Raíl con 64 longitudes y 400 muestras de semilla 8121, 114 cortes, 80 montajes y catálogo de 73 proyectos con 56 rechazos previstos. |
| Distribución | Dos compilaciones con 63 archivos idénticos. Se verificaron los diez recursos CAD, las 132 entradas del ZIP de la aplicación y las 18 de avisos. Dos sesiones locales de Chrome sin métricas. El encabezado de los STL ha cambiado por la revisión de identidad. Las huellas antiguas se comprueban reconstruyéndolo solo en los ensayos. |
| Recursos | Seis exportaciones sucesivas del ZIP de siete STEP en ensayo aislado. Primera y mediana de las cinco siguientes de 2,27 y 2,29 s en escritorio, 4,35 y 4,07 s con un procesador lógico y 1.600 páginas WASM. Picos de memoria privada de 638 y 602 MiB. Se verificó el fallo a 1.599 páginas y la recuperación de las demás descargas. |

Hubo colisiones de puertos entre pruebas simultáneas. Se asignó un puerto por motor al recorrido general y se repitieron los otros arranques afectados. Un ensayo de mandos cruzó el cambio de cabecera STL al recargar la página. Pasó completo con la compilación final estable. El ensayo inicial bajo carga concurrente tardó hasta 49,8 s en el perfil limitado. Se repitió aislado para que los tiempos de la tabla no mezclen cargas. Vite mantiene los avisos de externalización de `node:module` y de tamaño de módulo superior a 500 kB.

## Reproducción

Usar Node 24.22.1, Python 3.11 y el [entorno de lectores, navegadores y referencias de P1](ETAPA-P1-12.md). La instalación sin red requiere caché. Seguir el [flujo de regresión](../.github/workflows/check.yml) y ejecutar las series de navegador en orden antes de leer las descargas. La secuencia específica es la siguiente.

```powershell
npm ci --offline --ignore-scripts --no-audit --no-fund
npm test
npm run build
python scripts/distribute-cad.py
npm run verify:lid-models
npm run verify:step-matrix
foreach ($engine in 'chrome','msedge','webkit') {
  $env:RAIL_BROWSER=$engine
  npm run verify:lid
  if ($LASTEXITCODE) { throw $engine }
  npm run verify:step
  if ($LASTEXITCODE) { throw $engine }
}
$env:RAIL_BROWSER='chrome'
foreach ($profile in 'limited','oom') {
  $env:STEP_MEMORY=$profile
  node scripts/verify-step.mjs
  if ($LASTEXITCODE) { throw $profile }
}
Remove-Item Env:STEP_MEMORY
python scripts/check_lid.py chrome msedge webkit
python scripts/check_step.py chrome msedge webkit limited
node experiments/step/reader/p1-11.cjs chrome msedge webkit limited
node scripts/verify-import.mjs lid
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/check_intersections.py -- lid
node experiments/step/measure-export.mjs
```

Evidencias locales en `artifacts/p2-4/`. La copia limpia y sus resultados están bajo `check/artifacts/`, con las descargas de tapa en `p2-4/` y la matriz en `p1-11/`. Las vistas móviles fueron simuladas. Quedan pendientes fabricación, ajuste, acceso en el dispositivo real y comportamiento del cable. No se ha publicado ni se ha activado Umami.
