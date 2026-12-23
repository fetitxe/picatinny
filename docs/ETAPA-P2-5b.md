# P2.5b · Segundo tornillo elevado y distribución de panel

23 de diciembre de 2026 · P2-F · 0.28.0 local

El [ejemplo editable](ejemplo-p2-5b.json) combina un Raíl de seis ranuras con tres fijaciones centrales M4 y una Mordaza tripartida segmentada de dos zonas con dos tornillos M4 × 30. Abre el JSON en la versión local. En la pestaña de la Mordaza, cambia la altura de 18 a 16 mm. El cierre elevado M4 pierde su reserva y se bloquea el CAD. Cambia a M3 para recuperar el montaje. Comprueba en la pestaña del Raíl que los tres alojamientos conservan su propia métrica M4.

## Cierre de la Mordaza

**Segundo tornillo elevado** es opcional y viene desactivado. Admite las variantes bipartida y tripartida con 2–6 zonas. Ambos tornillos usan la misma métrica y los asientos de [M3](ETAPA-P2-5a.md) o [M4](MORDAZA.md). La cantidad de piezas físicas se conserva. Los herrajes no se exportan.

| Eje | Regla | Función |
| --- | --- | --- |
| Inferior | Centro de la zona más próxima al centro del cuerpo, Z = 0,75 mm | Cierre y única referencia longitudinal. Se comprueba su paso en una ranura. |
| Elevado | Centro de la zona más alejada del inferior, Z = 6,5 mm | Cierre transversal del cuerpo superior. Su X es local a la Mordaza. |

En ambos empates se elige la X menor, incluso tras reordenar centros manuales. Las Z se miden desde la cresta del Raíl. En el cuerpo inicial de 24 mm, los centros locales están en −6 y +6 mm. El [comparador](../experiments/p2-5/locator.mjs) usa el Raíl digital de paso 10,0076 mm. Con dos ejes bajos separados 12 mm, el segundo se desvía 1,9924 mm de la ranura siguiente. Las envolventes de paso invaden 7,8641 mm³ con M3 y 24,1789 mm³ con M4. En la probeta de separación 20,0152 mm se alinean con dos pasos. El eje elevado queda libre en los ocho casos. El comparador queda fuera del editor.

Coloca primero el cuerpo central si existe y acerca los laterales. Introduce las tuercas orientadas por B y los tornillos por A, primero el inferior y después el elevado. Deja libre el acceso recto de la llave y la salida lateral de cada tuerca. Para desmontar invierte el orden. El barrido digital comprueba también el paso de un botador. El apoyo real en el canto de la tuerca depende de su acabado y estado.

Se reserva 1 mm de material sobre la caja más alta del segundo eje y bajo los rebajes que crucen su banda. Las alturas mínimas resultantes son 15,85 mm con M3 y 16,60 mm con M4. Con un rebaje de 3,2 mm en esa posición suben a 19,05 y 19,80 mm. Se probaron los cuatro límites y sus valores inferiores a 0,0001 mm de distancia. Las fijaciones pasantes respetan ambos recorridos. También se comprueban las cintas del Raíl. Al pasar a continua, pomo o leva, perder altura o encontrar interferencias, se conserva la solicitud en conflicto y se puede guardar el borrador.

## Raíl sobre un panel existente

En **Base mínima** plana, abre **Tornillería → Fijación central** y selecciona **Panel · paso de 20 mm** en Distribución. Admite 2–8 M3 o M4 con asiento cilíndrico referido al fondo o a la cresta. Se mantiene la alternativa anterior de una o dos fijaciones sin retícula. Ambas usan el mismo bloque. Fija primero el Raíl, antes de instalar topes y Mordaza.

El [reparto](../src/panel.js) busca el par extremo centrado más amplio que permita colocar todos los puntos y respetar los márgenes. En las posiciones admisibles minimiza la suma de desviaciones cuadráticas respecto al reparto uniforme. En empate favorece X menor. Los huecos son múltiplos de 20 mm. El paso del panel es independiente del paso de ranura del Raíl.

| Ranuras | Puntos | X en mm con asiento al fondo |
| --- | --- | --- |
| 6 | 2 | −20, +20 |
| 6 | 3 | −20, 0, +20 |
| 6 | 4 | Sin espacio. La petición no se reduce a tres. |
| 18 | 5 | −80, −40, 0, +40, +80 |
| 64 | 8 | −310, −230, −130, −50, +50, +130, +230, +310 |

Al editar X se permite desplazar el conjunto de centros respetando sus distancias relativas en múltiplos del paso. Un punto fuera de retícula bloquea la exportación. Regenerar sustituye solo el bloque elegido. No se generan el panel, las ranuras receptoras ni un mecanismo de bloqueo. Faltan las cotas del panel y el herraje real para comprobar la interfaz. La [consulta de licencia](CONSULTA-INTERFAZ-RANURADA.md) sigue pendiente. No se ha usado un paquete técnico comercial ni se declara interoperabilidad.

## Archivos

El editor abre v1–v21 y escribe exclusivamente [v21](../public/project-v21.schema.json), también en cada entrada de la colección v1. El campo opcional `clamp.secondBolt` es booleano y `grid: 20` identifica la distribución de panel en el bloque `axial`. Al migrar un archivo anterior no se deduce ninguna de las dos opciones. Se conservan las dimensiones, los centros y los conflictos representables.

## Pruebas ejecutadas

| Comprobación | Resultado |
| --- | --- |
| Regresión | 283 pruebas aprobadas sin omisiones, 13 series de generación, inventario y privacidad, 17 experimentos y 21 series de lectura Python. Se recorrieron 64 longitudes de Raíl y 400 muestras, 114 cortes, 80 montajes y 73 proyectos de catálogo con 56 rechazos previstos. |
| [Doble cierre](../scripts/dual-models.mjs) | 64 configuraciones, 208 STL y 160 cuerpos de Mordaza seccionados. 128 recorridos, 3.680 comprobaciones de separación y 256 obstáculos intermedios detectados. Controles de penetración de cabeza y tuerca y giro de tuerca de 30°. |
| [Panel](../tests/panel.test.js) | 896 combinaciones de longitud, métrica y cantidad, incluidas las inviables. [Lectura externa](../scripts/check_panel.py) de 28 pares STL y STEP de 2–8 puntos, dos métricas y dos asientos. Diferencia máxima de volumen de malla de 0,00385 mm³. El ejemplo combinado se verificó aparte con cuatro STL coincidentes con sus controles, cuatro STEP y seis pares de sólidos sin solapamiento. |
| [Interfaz](../scripts/verify-dual.mjs) | 22 recorridos por navegador en Chrome 159.0.8154.113, Edge 159.0.4402.78 y WebKit 27.2. ES/EN, anchos simulados de 320, 390 y 1440 px, conflicto, regeneración, migración y recuperación. [Relectura](../scripts/check_dual.py) de 24 ZIP con 39 STL y 39 STEP y un Raíl de panel en ambos formatos por navegador. Se contrastaron los bytes de los STL y se midieron sólidos y contactos STEP. |
| CAD | OCP 7.9.3.1.1 y Brepkit 4.12.11 reabrieron 1.156 STEP de matriz y 100 de cuatro perfiles. OCP examinó 962 y 84 pares respectivamente. Error máximo de volumen de matriz inferior a 0,00002206 mm³ y diferencia relativa entre lectores inferior a 1,71 × 10⁻¹⁰. Coinciden los 948 STEP de P2.5a tras normalizar fecha y contador. Blender 2.91 revisó 899 mallas en 20 lotes con control positivo y Kiri:Moto reimportó 77 archivos. |
| Recursos | Seis ZIP sucesivos de siete STEP por perfil de Chrome. Primera descarga y mediana de las cinco siguientes de 2,47 y 2,28 s en escritorio, 5,26 y 4,72 s con un procesador lógico y 1.600 páginas WASM. Picos de memoria privada de 637 y 602 MiB. A 1.599 páginas se verificó el fallo de STEP, el guardado habilitado y el STL intacto. |
| Distribución | Dos compilaciones locales con 65 archivos idénticos por SHA-256. Diez recursos CAD verificados, 136 entradas en el ZIP de aplicación y 18 en el de avisos. Actualización y retorno a P0 y P1 en local. Dos visitas locales de Chrome con métricas desactivadas. Sin despliegue. |

La serie de cinco fijaciones en 18 ranuras descubrió que el inspector de malla podía confundir un triángulo lateral estrecho con el fondo. Ahora exige que los tres vértices compartan Z en la malla y estén en la cota del fondo. El lector externo contrasta también la normal. Se repitió la serie. Se repitieron con éxito un recorrido de Chrome por un puerto ocupado y seis lecturas que habían empezado antes de terminar las descargas de Edge. Vite mantiene los avisos sobre `node:module` y módulos de más de 500 kB.

## Reproducción de la serie específica

Usa los prerrequisitos de [P2.4](ETAPA-P2-4.md) para los lectores externos. Desde el repositorio con dependencias instaladas y los recursos de distribución disponibles, ejecuta en PowerShell y comprueba la salida de cada paso.

```powershell
npm test
npm run build
python scripts/distribute-cad.py
npm run verify:dual-models
npm run verify:step-matrix
foreach ($engine in 'chrome','msedge','webkit') {
  $env:RAIL_BROWSER=$engine
  npm run verify:dual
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
python scripts/check_panel.py
python scripts/check_dual.py chrome msedge webkit
python scripts/check_step.py chrome msedge webkit limited
node experiments/step/reader/p1-11.cjs chrome msedge webkit limited
node scripts/verify-import.mjs dual
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/check_intersections.py -- dual
node experiments/step/measure-export.mjs
```

Evidencias locales en `artifacts/p2-5b/`. Los modelos, ZIP y capturas están en `check/artifacts/p2-5b/` y la matriz en `check/artifacts/p1-11/`. Quedan pendientes fabricación, ajuste con herrajes y panel, maniobra y sustitución físicos. La aceptación digital no certifica retención ni resistencia.
