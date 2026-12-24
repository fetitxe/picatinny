# P2.7a · Orientación de una cámara civil

Estudio local P2-H · 23 de diciembre de 2026 · Base de producto 0.29.0, revisión `c234ade` · F-02 a F-04 y M-04 a M-06

[Abrir el ensayo de giro sin conexión](ensayo-p2-7.html) · [Proyecto de montaje v22](ejemplo-p2-7.json) · [Ensayos reproducibles](../experiments/p2-7/)

**P2.7 cerrada.** Se mantiene la interfaz comercial y se aplaza la generación de una rótula propia (P2.7b). Para apuntar una cámara de observación hacia distintas zonas de una mesa sin cambiar el Raíl, preparar la Mordaza con el patrón existente y comprar la articulación. La placa de ensayo cubre los cuatro centros. Un adaptador específico añadiría otra pieza y otra unión sin resolver una incompatibilidad identificada. La rótula generada supera la prueba de superficies y encuentra un impedimento de montaje. El editor sigue en v22 y no incluye rótulas generadas ni aligeramientos.

## Ficha de montaje geométrico

La [base RAM-B-347U](https://rammount.com/products/ram-b-347u) identifica el patrón y una bola comercial de Ø25,4 mm. El [conjunto de cámara RAM-B-347-366U](https://rammount.com/products/ram-b-347-366u) ilustra el uso con brazo y adaptador de cámara de 1/4″-20. Se toma la dimensión de la ficha de la base individual ante las descripciones divergentes del conjunto. Las denominaciones solo identifican las referencias de contraste. Se compra todo el mecanismo de orientación. El ejemplo genera el Raíl y las dos mitades de la Mordaza.

| Dato | Ficha actual de la base | [Catálogo agrícola de 2017, lámina Drawings](https://innovv.pl/data/include/cms/katalogi/agriculture_catalalog_MW_V2_11272017.pdf#page=24) |
| --- | ---: | ---: |
| Contorno nominal en pulgadas | 2 × 1,7 | 2 × 1,69 |
| Centros en pulgadas | 1,496 × 1,181 | 1,50 × 1,19 |
| Centros en mm | 37,9984 × 29,9974 | 38,10 × 30,226 |
| Paso de tornillo en la placa | Sin cota confirmada | Ø0,20″, equivalente a 5,08 mm |

Consulta del 23 de diciembre de 2026. La lámina histórica se consultó a través de su extracción de texto. La captura del PDF no estuvo disponible. El diámetro histórico sirve de hipótesis de ensayo. No se conoce la revisión ni la tolerancia de una unidad comercial concreta. El patrón del editor conserva las cifras de la ficha actual.

1. Abrir el proyecto local v22. El Raíl tiene nueve ranuras. La Mordaza bipartida continua mide 60 × 56 × 18 mm, con junta recta, división centrada y cierre M4 convencional.
2. En **Fijaciones del objeto → Tornillería → Insertos**, comprobar M4, patrón AMPS y giro de 90°. Los cuatro centros combinan X = ±14,9987 mm con Y = ±18,9992 mm. Cada mitad tiene dos alojamientos ciegos de Ø5,7 mm y 5 mm de profundidad según el [catálogo](CATALOGO.md). A 0° la reserva de pared invade la franja protegida. A 90° tampoco cabe en la anchura inicial de 36 mm. El editor rechaza ambos casos.
3. Preparar los insertos antes de montar. Cerrar primero la Mordaza en la ranura central. Con el brazo retirado, comprobar asiento plano en las dos mitades, alineación y acceso vertical de los cuatro tornillos. Presentar la placa sin forzarla. El plano Z = 12,6 mm tiene una discontinuidad de 0,6 mm en la junta. La base puentea ambas mitades. La separación real al cerrar condiciona los centros.
4. Verificar las medidas indicadas abajo antes de seleccionar tornillos, acoplar el brazo y presentar la cámara. Para liberar una mitad, quitar cámara, brazo y placa antes del cierre transversal. La placa no permanece sobre una única pieza como en el [ejemplo de P2.6](ETAPA-P2-6.md).
5. Antes de fabricar, medir el diámetro útil, avellanados, espesor bajo cabeza, reverso, zona de apoyo y posición real de los taladros. Confirmar longitud de rosca útil, acceso y espacio para el mando, el brazo, la cámara y su cable durante el recorrido. Las fuentes no permiten asignar un intervalo de giro a esa combinación.

**Qué se ha comprobado.** Se usó una placa rectangular de ensayo de 43,18 × 50,8 × 4 mm con cuatro pasos de Ø5,08 mm y dos repartos de centros. El espesor de 4 mm es de prueba. Un calibre cilíndrico central de Ø25,4 mm representa la proyección de la bola con el brazo retirado. Se ensayaron un vástago liso de Ø4 mm que entra 3 mm y un acceso recto de Ø8 mm. El desfase nominal máximo entre los dos repartos centrados es 0,12508 mm por punto. Quedan 0,41492 mm radiales en el paso de ensayo y 7,506 mm entre el acceso y el calibre central. Ni los calibres ni la placa forman parte del CAD.

Se detectan intersecciones al bajar 0,05 mm la placa, desplazar el vástago 0,9 mm o sobrepasar el fondo. El [control de montaje](../experiments/p2-7/mount.mjs) y la [lectura externa](../experiments/p2-7/mount.py) verifican mallas, cajas, volumen, centros, fondos y tres pares de sólidos. Las dos mitades tocan el Raíl, conservan 0,6 mm entre ellas y no hay solape volumétrico. Esto acredita una preparación nominal. No acredita el ajuste de un herraje, el apoyo real de la placa ni la resistencia.

## Probetas de una articulación propia

Se eligieron dimensiones independientes de la referencia comercial para evaluar los motores. Ninguna de ellas fija un valor de producto. Origen común en el centro de la esfera, Z vertical, medidas en mm. Radio de la esfera 10, radios de la cazoleta 10,3 y 13,3, corte superior Z = 8. El cuello tiene radio 3 y termina en Z = 18. El paso ampliado es cilíndrico, de radio 8,5 y limitado al lado superior.

| Probeta aislada | Volumen analítico (mm³) | Desviación STL en volumen | Mayor desviación de sección STL (mm) |
| --- | ---: | ---: | ---: |
| Esfera | 4 188,7902 | 0,0630 % | 0,00446 |
| Cazoleta recortada | 4 418,1474 | 0,0541 % | 0,00547 |
| Cazoleta con ventana | 4 320,1830 | 0,0609 % | 0,00547 |
| Esfera con cuello | 4 421,4454 | 0,0594 % | 0,00446 |

El [generador experimental](../experiments/p2-7/coupons.mjs) usa Manifold con resolución 192 y el mismo binario OCCT del proyecto. El límite de las mallas se fijó en 0,02 mm en sección y 0,1 % en volumen. El [lector externo](../experiments/p2-7/check.py) compara la integral de secciones circulares con los volúmenes releídos. En cada intervalo válido se lanzan rectas en dos azimuts a alturas −9, −4, 0, 4, 6,5, 7,99, 9, 12 y 17,5. Se comprobaron orientación, conexión, cierre y ausencia de triángulos duplicados, además del centro, radio y tipo de superficie en STEP.

OCP verificó un sólido por pieza, en mm. El mayor error volumétrico absoluto fue inferior a 1,2 × 10⁻¹¹ mm³. El límite era el mayor de 0,001 mm³ y 0,001 %, con 0,0001 mm para cotas. [Brepkit 4.12.11](../experiments/p2-7/reader.mjs) reabrió los mismos bytes, identificados por SHA-256, y obtuvo un error relativo máximo menor que 7 × 10⁻¹⁶ con deflexión 0,0005 mm y límite 0,1 %. Reparte la esfera completa en dos caras esféricas del mismo centro y radio. Los controles de esferas permanecen aislados de los validadores de producto. No se ha sustituido STEP por facetas.

### Recorrido, material y acceso

La separación radial nominal es de 0,3 mm. La pared esférica tiene 3 mm de espesor. En Z = 8, el anillo ampliado mide 2,125 mm de ancho, con 2,12459 mm en la malla. La menor distancia desde la arista interior de ese anillo hasta la esfera exterior es 1,62738 mm. Son medidas diferentes.

En la sección del giro, la generatriz más alejada del cuello a altura z está a `z tan(θ) + 3 / cos(θ)` del eje. Crece con z y con la inclinación absoluta hasta el primer contacto. En la mitad superior, el radio libre decrece o permanece constante al subir. Por tanto, en el tramo del cuello que sobresale de la esfera, el borde superior es el limitante. En Z = 8 se resuelve `r cos(θ) − 8 sen(θ) = 3`.

| Apertura | Primer contacto en ambos sentidos |
| --- | ---: |
| Recorte esférico, radio √(10,3² − 8²) | 22,10714° |
| Ventana ampliada, radio 8,5 | 31,84288° |

OCP comprobó distancia nula en el límite y ausencia o presencia de volumen común 0,01° antes y después, en ambos sentidos. La simetría axial de la probeta permite aplicar ese límite a cualquier meridiano mientras no haya objetos adicionales.

El [ensayo interactivo](ensayo-p2-7.html) añade un objeto esférico de radio 3 a 21 mm del centro y un obstáculo de radio 1 a 22,5 mm e inclinación +6°. La ley del coseno determina la interferencia entre −3,78591° y +15,78591°. Se verificaron ambos límites por los dos lados y la colisión en +6°. Comprobar solo −25° y +25° habría dado dos posiciones libres con el paso ampliado. El ensayo corresponde a un único plano de movimiento con obstáculo.

**Impedimento de montaje.** El cuello puede girar una vez dentro, pero la esfera rígida de Ø20 mm no pasa por la boca de Ø17 mm ni por la menor. Se comprobó solape al intentar atravesar el borde. Para una propuesta generada habría que abrir la cazoleta, definir sus piezas, introducir y retirar la esfera, decidir el cierre y ensayar el recorrido con el objeto. No hay solución de retención aprobada ni garantía de bloqueo por fricción. P2.7b requiere decisión independiente.

## Ejecución y reproducción

Copia limpia con Node 24.22.1, dependencias fijadas instaladas desde caché, Python 3.11 y los [lectores de P2.4](ETAPA-P2-4.md). Las probetas usan valores fijos. No se ha modificado el núcleo de la aplicación, la biblioteca de ejemplos instalada, el esquema ni la distribución de OCCT.

- 288 pruebas de Node, sin fallos ni omisiones. Compilación, privacidad, inventario, controles de Raíl, fijaciones, conjunto y catálogo, y nueve series de modelos desde P2.1c hasta P2.6. La prueba del Raíl incluyó 400 muestras con semilla 8121. Se repitió la lectura de 28 raíles de panel y de las 179 piezas de P2.6 en ambos formatos.
- 23 recorridos de regresión por navegador, 69 en total, con Chrome 159.0.8154.113, Edge 159.0.4402.78 y WebKit 27.2. Incluyen vuelta a P0 y P1, controles de biblioteca, visor, campos, cancelación y descargas. Se repitió Edge tras el bloqueo del arranque en el entorno aislado y la biblioteca de WebKit tras la ocupación de su puerto. En los tres recorridos adicionales del ejemplo AMPS se reabrió v22 y se verificaron seis ZIP, nueve STL y nueve STEP. El documento interactivo se probó en Chrome y WebKit a 320, 390 y 1 150 px, con ambos recortes y el obstáculo activado y desactivado.
- Los lectores OCP 7.9.3.1.1 y Brepkit 4.12.11 reabrieron 1 335 STEP de la matriz y otros 100 de los perfiles de navegador. OCP examinó 1 161 pares y 84 adicionales. El error máximo de volumen de la matriz fue 0,0000221 mm³ en OCP y 1,71 × 10⁻¹⁰ relativo o menor en Brepkit. Los 1 335 archivos de la matriz coinciden con P2.6 tras normalizar fecha y contador de exportación.
- Diez recursos CAD verificados, 139 archivos en el ZIP de fuentes y 18 en el de avisos. Los 66 archivos de distribución coinciden por SHA-256 con la compilación local previa. Las dos visitas de control en Chrome local mantuvieron la analítica desactivada. Vite conserva los avisos sobre el tamaño de los módulos y la externalización de `node:module`. Sin publicación.
- Tres rondas de las cuatro probetas en la copia limpia. Máximos de 1,56 s por malla y 0,60 s por STEP, 100 MiB de memoria WASM de OCCT, 271,5 MiB de pico residente del proceso generador y 98,8 MiB del proceso del segundo lector. Son procesos distintos. Los archivos individuales quedaron por debajo de 1,6 MB. Se comprobó el presupuesto de 15 s, 60 s y 16 MiB por archivo.
- Seis ZIP sucesivos de siete piezas por perfil y ronda, en Chrome. Bajo carga concurrente, la primera descarga con un núcleo se acercó al límite de 60 s con 55,92 s. En la repetición con menos carga dio 6,82 s y una mediana de 6,29 s para las cinco siguientes, con 594 MiB de pico privado. En escritorio se midieron 2,99 s, 3,65 s y 643 MiB en la segunda ronda. El perfil de 1 600 páginas WASM completó las descargas. Con 1 599 se comprobó el fallo controlado de STEP y la conservación de STL y JSON. Estos tiempos dependen de la carga del equipo.

### Serie específica

Desde la raíz, con las dependencias externas de lectura disponibles, ejecutar cada paso en PowerShell y detenerse ante cualquier fallo. Los scripts de ensayo se mantienen fuera de la aplicación. La primera serie escribe en `artifacts/p2-7/`. Las evidencias de la copia limpia de esta ejecución están en `artifacts/p2-7/check/artifacts/`.

```powershell
npm ci --ignore-scripts --no-audit --no-fund
npm ci --prefix experiments/step/reader --ignore-scripts --no-audit --no-fund
npm test
npm run build
npm run verify:privacy
npm run verify:inventory
node experiments/p2-7/coupons.mjs
python experiments/p2-7/check.py
node experiments/p2-7/reader.mjs
node experiments/p2-7/mount.mjs
foreach ($engine in 'chrome','msedge','webkit') {
  $env:RAIL_BROWSER=$engine
  node experiments/p2-7/browser.mjs
  if ($LASTEXITCODE) { throw $engine }
  npm run verify:step
  if ($LASTEXITCODE) { throw $engine }
}
python experiments/p2-7/mount.py chrome msedge webkit
$env:RAIL_BROWSER='chrome'
foreach ($profile in 'limited','oom') {
  $env:STEP_MEMORY=$profile
  node scripts/verify-step.mjs
  if ($LASTEXITCODE) { throw $profile }
}
Remove-Item Env:STEP_MEMORY
npm run verify:step-matrix
python scripts/check_step.py chrome msedge webkit limited
node experiments/step/reader/p1-11.cjs chrome msedge webkit limited
node experiments/step/measure-export.mjs
```

La serie de regresión sigue el [flujo local de validación](../.github/workflows/check.yml) y añade los recorridos de navegador y reversión de [P1.12](ETAPA-P1-12.md). Los prototipos, las tolerancias de fabricación y el montaje con componentes adquiridos quedan pendientes de ensayo físico. La identificación de artículos comerciales no implica respaldo de terceros ni una revisión de libertad de operación para una futura articulación propia.
