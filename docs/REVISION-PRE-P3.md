# Picatinny · Revisión de producto previa a P3

**Ámbito.** Rama local revision-pre-p3. Revisión de la edición y generación para fotografía, instrumentación y gestión de cables. P2 sigue publicada. Umami sigue pendiente. La revisión tiene alcance transversal y no constituye una aceptación de P3.0.

## Diagnóstico

Quien mide un tubo espera introducir su diámetro y decidir cómo rodearlo. Quien coloca un tornillo necesita elegir la dirección, ver dónde apoya la cabeza y comprobar si podrá introducirlo. El editor anterior pedía tomar primero decisiones internas como la familia de base. Confundía tres motivos de rechazo que requieren respuestas diferentes.

1. **Falta material o hay una colisión.** Un tornillo fuera del sólido, un cono interrumpido o dos mandos que se cruzan exigen corregir el diseño. Se conserva el borrador y se bloquea la exportación afectada.
2. **Hay una condición de montaje.** Una cabeza puede sobresalir. Se indica cuánto y por dónde. El caso real depende de lo que rodee a la pieza y del acceso para instalarla.
3. **El generador carece de una combinación o alcanza un límite numérico.** Por ejemplo, una séptima zona queda fuera del editor. Esa frontera de software no demuestra que la pieza sea inviable.

La aceptación digital de P2 demostró que los casos ensayados producían archivos. No midió si una persona nueva podía elegirlos, reconocer una propuesta sin aplicar o reparar el diseño por sí misma. Esas tareas definen la utilidad del producto.

## Matriz de reglas y variantes

| Petición | Qué calcula el editor | Qué sigue condicionado |
|---|---|---|
| Raíl por longitud o ranuras | Mantiene el cuerpo, los dos extremos y la base independientes. De 1 a 64 ranuras. | El ancho mínimo sigue teniendo un núcleo de 15,6718 mm. «Sin base ampliada» conserva ese material. |
| Extremos | Sin extremo, libre o con tope por lado. En libre suave hay 2 mm de sección completa y enlaces tangentes de radio 1,2 mm en planta y 1,1 mm arriba y debajo. La elevación inferior es el menor de 2,4 mm y el 48 % del tramo exterior. | Cotas digitales elegidas en esta revisión. La zona suavizada queda fuera del apoyo continuo. Cada apoyo segmentado se comprueba por separado. El recto sigue disponible como forma elegible. |
| Eje de una base plana | En mínima, ampliada y con orejetas se pueden combinar hasta doce bloques de 1–8 puntos, con métrica M3–M5 y X editable. Pasantes, asientos cilíndricos, avellanados a 90°, oblongos longitudinales, tuercas laterales e insertos desde abajo. Panel a múltiplos de 20 mm desde dos puntos. | El cono queda bajo el fondo para mantener su apoyo. El pasante simple reserva solo el taladro. La salida hacia el tubo está ocupada. Los 20 mm por sí solos no acreditan un patrón comercial. |
| Fijaciones laterales | Pasante, cabeza cilíndrica, avellanado, tuerca lateral, inserto, oblongo, brida o cinta, patrones y rebajes de cara según destino. Se evalúan huella, espesor, dirección y entrada. | Un inserto necesita fondo, la tuerca lateral requiere una boca abierta y uniforme. El oblongo central reserva su recorrido completo en X. Se descuentan las intersecciones con todas las ranuras. La orientación lateral se configura en las alas. |
| Tubo | Medir el diámetro exterior. El ancho de apoyo automático toma el menor de 15,6718 mm y el 80 % del diámetro. En manual se conserva lo escrito. Se muestra la profundidad de la curva y el espesor al borde. | Ø40 mm era el límite del caso de referencia. Se ha ensayado hasta Ø1000 mm y se mantiene Ø15 mm como inicio del intervalo digital. La viabilidad de una impresión, las roscas y la longitud comercial de los tornillos siguen sin comprobar. |
| Puente inferior rígido | Pieza inferior independiente, de 20 mm de largo, con dos M4 verticales. En el Raíl se completa localmente el material que falta junto a los taladros. En base mínima resultan dos orejetas. | Sin esas superficies los agujeros caerían al aire. El resto de la base conserva su anchura. En Ø120 el puente alcanza 144 mm de ancho. Revisar el espacio de montaje antes de fabricar. |
| Pasos flexibles | De 1 a 8 túneles transversales bajo el perfil para pasar una brida alrededor del tubo. Se admiten solos o junto al puente, fuera de su huella. | Se comprueban ancho, alto, espesor y espacio en X. Quedan fuera la cabeza de la brida y su deformación. La unión con las orejetas conserva los centros originales y añade solo el material que falta. Los túneles recorren todo el ancho local. |
| Mordaza | Bipartida y tripartida, continuas o segmentadas. Junta recta o en V. Laterales A y B y, cuando existe, cuerpo C para insertos ciegos. | Un taladro pasante central con salida sobre el Raíl necesita otra dirección o una salida comprobada. Los aligeramientos siguen desactivados por decisión de producto. |
| Cierres en ranuras | Un conjunto de una misma métrica y accionamiento. M3 o M4 convencionales, pomo M4 o leva M4. Un eje por ranura. Se calculan centros, acceso lateral y barrido de mandos. El punto manual se expresa respecto al centro de la Mordaza. | Se pueden pedir hasta 64, como el número de ranuras del Raíl. En el cuerpo máximo actual de 250 mm caben hasta 25 convencionales. El ancho del mando y su movimiento pueden exigir saltar ranuras. El tornillo alto adicional tiene su propia posición, solo en segmentada con cierre convencional. |
| Bridas en la Mordaza | El paso puede cruzar un apoyo, su borde o el hueco entre apoyos. Se descuenta el material realmente atravesado. | Se exige material superior y paso libre respecto a todos los cierres. Una brida del Raíl puede bloquear el acceso a la tuerca tanto en bipartida como en tripartida. |
| Apéndice de A | Un selector permite ninguno, escuadra lateral o gancho abierto con tapa opcional. Al cambiar se conservan los ajustes independientes. | Una variante activa a la vez. Se mantienen los requisitos de cara y acceso del gancho y la escuadra. El Raíl a 45° es una ampliación futura, sin geometría aprobada. |
| Auxiliares e inspección | Topes desmontables, puente, tapa y sus grupos correspondientes. Un visor con vistas montada, explosionada, de sección y de solo aristas. | Las siluetas dependen de la cámara. Las referencias de montaje no se incorporan a los sólidos ni se exporta la sección de inspección. |
| Archivos | JSON local v23, STL y STEP por pieza, ZIP sin fusión. Se pueden leer versiones previas. Los guardados usan la definición vigente. | El programa vuelve a calcular las formas con las reglas vigentes. No se promete identidad geométrica con revisiones anteriores. |

### Cómo interpretar las dimensiones de la Mordaza

La cota anterior de 34,6 mm permitía ocultar el extremo de un M4 de 30 mm con asiento a 12,7 mm del centro. Al permitir que sobresalga, la anchura mínima convencional se calcula como dos veces la distancia al asiento más dos márgenes numéricos de 0,01 mm. Esos márgenes evitan una cara de espesor nulo. No son un criterio de fabricación ni garantizan que la tuerca quede retenida.

| Solución recta de un eje | Ancho mínimo digital | Altura mínima bipartida | Altura mínima tripartida |
|---|---:|---:|---:|
| M4 convencional | 25,42 mm | 9,86 mm | 9,86 mm |
| M3 convencional | 26,42 mm | 9,11 mm | 9,21 mm |
| Pomo M4 | 33,5 mm | 9,86 mm | 9,86 mm |
| Leva M4 | 32,3 mm | 9,86 mm | 9,86 mm |

El M3 necesita más ancho que el M4 en esta versión porque se ha conservado su asiento a 13,2 mm. Es una decisión revisable de catálogo. Los mandos requieren una longitud disponible que deje rosca y asiento. El mínimo no implica que todas las anchuras superiores estén cubiertas por el catálogo.

Los 17,8 mm corresponden a la V actual. Se obtienen sumando los 5,4 mm bajo la cresta, los 11,4 mm hasta el final de la guía y 1 mm de cubierta. La unión recta prescinde de esa guía. Para el eje elevado la cubierta de 1 mm exige 16,6 mm con M4 y 15,85 mm con M3. La cubierta es una convención de la variante, pendiente de revisar si se quiere permitir una abertura superior.

## Edición propuesta e implementada

La revisión anterior encontró «Añadir Mordaza» a más de 1200 píxeles desde el inicio en móvil. También mostró que elegir la propuesta central dejaba intacto el STL hasta añadir el bloque.

- Al cambiar de pestaña en móvil, se lleva la edición al área visible. Se puede volver al visor y a la edición sin crear piezas por cambiar de pestaña.
- Los accesos por sección y el resumen del componente permiten localizar los ajustes. Junto a la descarga se cuentan puntos, cierres y sujeciones de tubo por separado. El recuento excluye propuestas sin añadir.
- En la base mínima plana se ofrece primero el eje. El selector agrupa eje y laterales. El usuario elige el tipo de corte, métrica y reparto. Añadir aplica el bloque. Los puntos manuales mantienen su posición ante un conflicto.
- La lista de problemas conserva destinos de corrección y los campos afectados muestran su motivo junto al control. Los avisos de vuelo de herrajes permiten revisar el gálibo sin bloquear una geometría válida.
- Ejemplo de reparación. Dos apoyos automáticos de 10 mm en un cuerpo de 24 mm dejan sus centros separados 12 mm. Dos M4 no caben en esos apoyos al paso de las ranuras. Con 32,0152 mm de largo se separan dos pasos completos. El editor ofrece esa medida como alternativa, sin cambiar el diseño silenciosamente.

### Límites del rediseño y arquitectura

El editor sigue usando los módulos de P2 para archivos, inventario, catálogo, controles y operaciones ya verificadas. Se separaron el manejo de aristas, la navegación, la elección de apéndices y el cálculo de los cierres de sus controles de pantalla. El mismo conjunto de ejes alimenta el montaje, las reservas y ambas exportaciones. Los contornos de los extremos y las operaciones del tubo son comunes a las dos representaciones. La malla poligonal y el sólido analítico mantienen constructores distintos.

El formulario de operación de la propuesta y de cada grupo aplicado está en **src/operation-form.js**. El catálogo determina las variantes. **patchBlock** aplica los cambios de distribución y destino. **operationLimit** explica las condiciones necesarias, tanto al crear como al modificar. **cutRules** comprueba con la misma huella el reparto automático y las coordenadas manuales. En un grupo existente la edición sigue disponible para corregirlo. El límite de doce se aplica al alta. La lista de errores señala los conflictos entre puntos concretos.

La acción **Probar en 3D** usa el visor y el proceso de cálculo de la aplicación con una revisión temporal. El proyecto en memoria conserva su definición. Durante la prueba se desactivan la edición del formulario y las descargas. **Añadir bloque** incorpora la propuesta. **Volver sin añadir** o Escape restauran el modelo original. En móvil hay un selector fijo de secciones y un acceso al visor.

La búsqueda automática intenta las ranuras preferentes y después los márgenes, las tangencias y los espacios junto a obstáculos. En los cierres múltiples ensaya posiciones alternativas compatibles con el paso y los apoyos. Los manuales se mantienen. La búsqueda es acotada. Un fallo de reparto libre permite colocar puntos a mano. Los patrones fijos exigen respetar su distribución.

El Raíl plano admite insertos desde abajo con el diámetro y profundidad de catálogo y 1 mm de fondo bajo la ranura. La tuerca se introduce desde +Y en un canal dentro de la base con el mismo margen de cubierta que los canales laterales. El usuario debe verificar la entrada real del tornillo. En los oblongos el recorrido inicial es 4 mm en X. Solo los asientos cilíndricos y avellanados descuentan posiciones por la cabeza instalada. Son decisiones digitales de esta revisión. La coincidencia con una pieza comercial y el comportamiento físico quedan sin acreditar.

## DAFO después de la revisión

| | Favorable | Desfavorable |
|---|---|---|
| Interno | **Fortalezas.** Proyecto local recuperable, conflictos conservados, dos salidas CAD contrastables y un visor que permite inspeccionar cortes y montaje. | **Debilidades.** La búsqueda acotada puede requerir ajustes manuales. Un campo X sigue exigiendo comprender coordenadas. Las reservas de montaje dependen de la operación seleccionada. |
| Externo | **Oportunidades.** Probar tareas reales con postes de cámara, cables y tubos medidos. Convertir los fallos de esas tareas en ejemplos y correcciones sugeridas. | **Amenazas.** Confundir una coincidencia nominal con ajuste físico, asumir disponibilidad de tornillos largos, descargar sin aplicar una propuesta o interpretar una malla válida como una garantía de uso. |

**Prueba de utilidad pendiente.** Dar a una persona nueva un tubo medido, un panel plano y un dispositivo para la Mordaza. Pedirle que obtenga un Raíl con bridas y puente, otro con dos avellanados y una Mordaza con dos cierres. Comprobar si distingue las piezas descargadas, encuentra y corrige un conflicto y recupera el proyecto. Registrar dónde precisa ayuda, en móvil físico y escritorio. Los resultados automáticos no permiten dar por superada esta prueba.

## Casos para probar en el editor local

Descarga uno de estos proyectos v23 y elige **Abrir JSON**. La versión P2 publicada usa el formato anterior.

- [Tres tipos de perforación en el mismo Raíl](pre-p3-mixed.json)
- [Orejetas asimétricas, puente y dos pasos de brida](pre-p3-bridge-false-0.json)
- [Dos cierres automáticos entre asientos exteriores](pre-p3-alternate.json)

En el primer caso, mueve el primer avellanado al centro de una perforación vecina y comprueba el bloqueo del CAD. Regenera solo ese bloque. En el segundo, desplaza el puente en X y observa cómo se integran las orejetas. En el tercero, cambia el asiento de cresta a fondo y comprueba el efecto en las ranuras disponibles.

## Evidencias y reproducción

Desde la raíz del proyecto con las dependencias de desarrollo instaladas, Python con NumPy, trimesh y OCP y los navegadores de Playwright disponibles.

~~~text
npm test
npm run build
node scripts/review-models.mjs
python scripts/check_review.py
python scripts/check_refactor.py
node scripts/end-models.mjs
python scripts/check_ends.py
node scripts/verify-review.mjs
node scripts/verify-refactor.mjs
~~~

El verificador de navegador usa Chrome por defecto. Con la variable RAIL_BROWSER igual a webkit comprueba el segundo motor. Los programas escriben bajo artifacts, excluido del sitio. La matriz completa incorpora los límites de ancho y altura. También se pueden ejecutar por separado con node scripts/review-models.mjs --limits y python scripts/check_review.py limits.

Pasaron 302 pruebas de Node y la compilación local. Se verificaron 198 pares STL y STEP, incluidos 20 de dimensiones mínimas y 27 de la segunda revisión. La desviación relativa máxima del volumen respecto al control fue 5,04 × 10⁻¹⁰ en STEP y 5,54 × 10⁻⁵ en STL, redondeadas hacia arriba. Se comprobaron topología, envolvente, volumen y relectura de la definición. Otras 117 posiciones en ambas representaciones comprobaron el sentido de apertura de las tuercas, el fondo de los insertos y los dos extremos y el ancho de los oblongos. Para ello se clasificaron puntos interiores y exteriores mediante OCCT y cruce de triángulos. Se revisaron 38 modelos de extremos, 192 recorridos de montaje, 288 poses y 432 posiciones de ranura. La matriz no agota todas las longitudes decimales. El exportador reabre los STEP de extremos libres suaves y comprueba el sólido. Si la curva recortada falla, subdivide arcos conservando sus centros y radios. Si sigue fallando, impide entregar ese STEP.

En Chrome y WebKit se verificaron la cancelación, la igualdad de los bytes JSON y STL al volver, el bloqueo de descarga en vista previa, tres bloques centrales, la reparación de una colisión, la recarga y el STEP. También se ensayaron orejetas con puente y túneles, la corrección del espesor y la propuesta de la Mordaza. Las pruebas de navegador cubren la edición en español e inglés, 320, 390 y 1440 píxeles CSS, conservación del STL al activar solo aristas, cambio del STL al aplicar el avellanado, puente y bridas simultáneos, conflicto manual y regeneración de los cierres, cambio de apéndice y sección. No hay ensayo físico, certificación de ajuste, estimación de resistencia ni mediciones de usabilidad con participantes.
