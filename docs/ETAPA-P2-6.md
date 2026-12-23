# P2.6 · Unión en V e insertos del cuerpo central

Picatinny 0.29.0 · 23 de diciembre de 2026 · Revisión local P2-G · Uso civil

La unión en V es opcional en las cuatro variantes de la Mordaza. La tripartida admite insertos ciegos en el cuerpo central C. [Abrir el ejemplo v22](ejemplo-p2-6.json) desde el editor para inspeccionar las tres piezas y el Raíl. P2.6 cerrada. Por decisión del usuario se mantienen desactivados los aligeramientos en las cuatro variantes. No se ha publicado esta versión.

## Unión entre piezas · M-01 a M-03

Se aplaza P2.5c. Una sección constante en X sería compatible con partir de un perfil extruido y mecanizar después los alojamientos y huecos. La foto de referencia no permite determinar el proceso, el material, las caras ocultas ni sus cotas. La sección de prueba procede de las medidas acordadas.

| Interfaz en seis probetas de 44 mm | Desplazamiento de la junta arriba | Sentidos de Z con interferencia |
| --- | ---: | ---: |
| Recta, inicial | 0 mm | 0 de 2 |
| Plano único a 45° | 1,2 mm | 1 de 2 |
| V de dos caras a 45° | 0 mm | 2 de 2 |

Se comparó cada forma con las dos separaciones horizontales, manteniendo Y fija al desplazar en Z el valor del juego horizontal más 0,1 mm en cada sentido. La [probeta](../experiments/p2-6/joints.mjs) admite separación lateral y acercamiento hasta agotar el juego. Al exceder ese cierre 0,01 mm detecta interpenetración. La V limita ambos desplazamientos ensayados y conserva la anchura de las caras superiores.

- A entra en B en la bipartida. La separación horizontal de 0,6 mm equivale a unos 0,424 mm en la normal a cada bisel.
- En la tripartida C entra en A y B. Los juegos son 0,3 mm en horizontal y unos 0,212 mm en la normal por junta.
- La [sección común](../src/joint.js) de malla y STEP va de Z = 9 a 11,4 mm. En Z = 10,2 mm alcanza 1,2 mm de salida. Cada junta redistribuye 1,44 mm² de sección entre piezas y deja intactos los apoyos, la posición, el Raíl y los auxiliares.
- Se exigen 17,8 mm de altura total y 1 mm sobre la V. Se controla la invasión de la cara receptora, incluidos los rebajes superiores. Una altura de 17,7999 mm y los cortes incompatibles conservan el borrador y bloquean el CAD.

En posición nominal hay holgura. No se deducen contacto bajo carga, autocentrado, precarga ni retención. Quedan por ensayar radios interiores, tolerancias de proceso, acabado, inserción lateral, desgaste y acceso con las herramientas reales.

## P2.6a · Fijación sobre una sola cara

En **Fijaciones del objeto → Tornillería → Insertos**, elegir **Cuerpo central** en una tripartida continua o segmentada. Se proponen de uno a ocho puntos alineados en Y = 0 dentro de la longitud útil. Se pueden editar X e Y. El [control de reservas](../src/central.js) comprueba el cuello de C, los otros cortes y un fondo mínimo de 1 mm sobre el canal, el hueco entre zonas y el segundo eje, si está presente. Se conservan las paredes del catálogo y 0,01 mm de margen geométrico al borde.

| Inserto | Ø y profundidad del alojamiento (mm) | Pared de catálogo (mm) | Máximo desplazamiento lateral absoluto (mm) |
| --- | ---: | ---: | ---: |
| M3 | 4 × 4 | 1,6 | 2,69 |
| M4 | 5,7 × 5 | 2,1 | 1,34 |
| M5 | 6,5 × 6,8 | 2,6 | 0,44 |

El [esquema v22](../public/project-v22.schema.json) usa `project-11` y `civil-9`. Guarda la opción `clamp.vJoint` y el destino `target: "center"` del bloque de insertos. La lectura v1–v22 mantiene recta la junta histórica. Los proyectos se guardan en v22, incluidos los de las colecciones v1. Si desaparece C, se conservan el destino y las coordenadas con un conflicto. Se puede recuperar la tripartida o reasignar expresamente a los laterales y corregir o regenerar solo ese bloque. Se probaron la recarga del conflicto, la vuelta a la división previa y la conservación de las zonas.

### Placa de instrumentación y desmontaje

El ejemplo usa una Mordaza de 44 × 36 × 18 mm con V y cierre M4, dos zonas de 10 mm en X = ±16 mm y un Raíl de seis ranuras. Dos insertos M3 en X = ±10 mm e Y = 0 dejan el patrón en C. La placa de prueba de 32 × 12 × 3 mm con dos pasos de Ø3,4 mm cabe sobre los 12,6 mm de cara superior. La placa, los insertos y la tornillería son referencias de ensayo y quedan fuera del STL y STEP.

1. Situar C, aproximar los laterales, instalar el cierre y fijar la placa desde arriba.
2. Para retirar un lateral, retirar primero el cierre transversal. Mantener la placa sobre C y separar A hacia −Y o B hacia +Y.
3. En las dos tripartidas se comprobó el plano de apoyo, el acceso vertical y la separación lateral con la placa presente. Se provocaron colisiones al bajar la placa, profundizar el calibre o invadir los laterales con un objeto más ancho. Una punta pasante de Ø3 mm que penetra 1 mm en una cresta intersecta el Raíl en más de 6 mm³. Los pasantes centrales quedan fuera hasta demostrar una salida libre.

La tripartida resuelve el caso civil con una sola cara de objeto. P2.6c queda condicionada a una necesidad que las opciones actuales no cubran.

## P2.6b · Comparación antes de decidir por familia

Se han comparado las cuatro variantes de 44 × 36 × 18 mm, con junta recta y un M4. Cuatro ventanas laterales de 11 × 5 mm y 3 mm de profundidad retiran 660 mm³ por Mordaza. Los intervalos X son [−18, −7] y [7, 18] y el intervalo Z es [5, 10]. Los sólidos siguen conectados y conservan el género topológico. Son probetas independientes del generador de producto.

| Variante | Volumen inicial → vaciado (mm³) | Reducción | Filamento inicial → vaciado (mm) | Ahorro de filamento | Aumento de tiempo (s) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Bipartida continua | 22 794,55 → 22 134,55 | 2,90 % | 6 180,21 → 6 173,36 | 0,11 % | 126,5 |
| Tripartida continua | 22 762,87 → 22 102,87 | 2,90 % | 6 420,20 → 6 414,07 | 0,10 % | 133,5 |
| Bipartida segmentada | 20 215,50 → 19 555,50 | 3,26 % | 5 582,37 → 5 560,18 | 0,40 % | 75,6 |
| Tripartida segmentada | 20 183,82 → 19 523,82 | 3,27 % | 5 839,59 → 5 818,04 | 0,37 % | 95,9 |

El [control de material](../experiments/p2-6/relief.mjs) exige 1 mm alrededor y detrás de las ventanas. En ambas continuas se conserva. En ambas segmentadas la ventana de X negativo deja **0,55 mm junto a la cabeza y 0,65 mm junto a la tuerca**. Se midió por búsqueda binaria de la franja maciza en la malla. La prueba exige detectar y rechazar esos dos casos. El segundo eje elevado invade la ventana opuesta. Un taladro vertical en la ventana también da interferencia en las cuatro variantes.

Se laminaron localmente 20 STL por separado en la orientación exportada, con Kiri:Moto 4.7.4, boquilla de 0,4 mm, filamento de 1,75 mm, capas de 0,2 mm, tres perímetros, cuatro capas superiores e inferiores, relleno al 20 %, soportes al 20 % y sin borde adicional. La repetición dio los mismos ocho totales de longitud y tiempo. Son estimaciones de ese perfil, pendientes de impresión.

**Decisión por familia.** Mantener desactivadas las dos continuas por el escaso ahorro frente al tiempo añadido. Descartar estas ventanas en las dos segmentadas por espesor insuficiente y conflicto con el segundo cierre. No se habilita ningún vaciado sin decisión posterior.

## Verificación digital ejecutada

- Node 24.22.1, 288 pruebas superadas sin omisiones, 15 series auxiliares, 17 barridos y 22 series Python, además de 28 raíles de panel revisados en STL y STEP. Dos compilaciones con 66 archivos idénticos por SHA-256. Se verificaron diez recursos CAD, el ZIP de fuentes con 139 archivos y 18 avisos.
- [Serie P2-G](../scripts/center-models.mjs) de 57 configuraciones con 179 piezas. Se comprobaron los cierres convencionales M3 y M4, pomo, leva, doble eje y límites de división y altura. Se comparó la retirada de material en C y la identidad de las demás mallas. En 1 140 posiciones se hicieron 2 574 comprobaciones de separación. Desplazamientos de cada lateral en mm de 0, 0,01, 0,3, 0,6, 1,2, 2, 6, 12, 24 y 45. Es un muestreo de recorrido.
- [Lectura externa](../scripts/check_center.py) de 179 STL y 179 STEP, con seis alturas por V, radios y fondos de los insertos. En 24 ZIP de navegador se compararon 42 STL byte a byte, se reabrieron 42 STEP y se comprobaron 54 pares.
- Matriz de 1 335 STEP leída con OCP 7.9.3.1.1 y Brepkit 4.12.11. OCP examinó 1 161 pares y la desviación máxima de volumen fue 0,0000221 mm³. En Brepkit el máximo relativo fue 1,71 × 10⁻¹⁰ o menor. Se reabrieron además 100 STEP de navegador con 84 pares. Los 1 156 STEP anteriores se conservaron al normalizar fecha y contador. Blender 2.91 revisó 1 078 mallas en 21 lotes y Kiri:Moto importó 80 STL.
- 23 recorridos por navegador, 69 en total, en Chrome 159.0.8154.113, Edge 159.0.4402.78 y WebKit 27.2. Se revisaron español e inglés, anchos de 320, 390 y 1 440 px, sección del visor, descargas, conflictos y relectura. Dos visitas locales en Chrome con analítica desactivada.
- Seis ZIP STEP sucesivos de siete piezas en Chrome. Escritorio con primera descarga en 2,27 s, mediana posterior de 1,93 s y pico privado de 646 MiB. Con un núcleo y 1 600 páginas WASM, 4,72 s, 4,47 s y 607 MiB. Con 1 599 páginas se provocó el fallo de STEP y se conservaron STL y JSON.

Se corrigió la referencia de la cresta del ensayo continuo, la espera de etiquetas y la captura de la sección en WebKit. Se separaron los recorridos con puertos ocupados y se repitieron las lecturas iniciadas antes de completar las descargas. Los resultados corresponden a las repeticiones completas. Vite mantiene los avisos sobre `node:module` y paquetes de más de 500 kB.

## Reproducción de la serie específica

Partir de una instalación limpia, con los [prerrequisitos de lectura externa](ETAPA-P2-4.md) y recursos de distribución disponibles. Para el [laminado](../experiments/p2-6/slice.mjs) se necesitan el [motor](https://grid.space/lib/kiri/run/engine.js) en `artifacts/stage2/tmp/kiri-engine.js` y el [worker](https://grid.space/lib/kiri/run/worker.js) en `artifacts/p2-6/kiri-worker.js`. El script valida ambas huellas SHA-256 antes de ejecutarlos. Se sirven localmente, se bloquean las demás peticiones y se excluyen ambos ficheros de la distribución. Si cambia la versión habrá que verificarla antes de repetir la comparación.

Ejecutar en PowerShell desde la raíz y comprobar la salida de cada paso. Completar la matriz y las descargas antes de abrirlas en los lectores.

```powershell
npm test
npm run build
python scripts/distribute-cad.py
npm run verify:center-models
npm run verify:step-matrix
foreach ($engine in 'chrome','msedge','webkit') {
  $env:RAIL_BROWSER=$engine
  npm run verify:center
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
node experiments/p2-6/joints.mjs
node experiments/p2-6/relief.mjs
node experiments/p2-6/slice.mjs
python scripts/check_center.py chrome msedge webkit
python scripts/check_step.py chrome msedge webkit limited
node experiments/step/reader/p1-11.cjs chrome msedge webkit limited
node scripts/verify-import.mjs center
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/check_intersections.py -- center
node experiments/step/measure-export.mjs
```

Evidencias locales en `artifacts/p2-6/`. En esta ejecución las descargas y modelos están en `check/artifacts/p2-6/` y la matriz en `check/artifacts/p1-11/`. La verificación digital no acredita fabricación, ajuste físico, resistencia ni compatibilidad universal.
