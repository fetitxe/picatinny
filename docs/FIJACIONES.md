# Fijaciones del Raíl · Primera distribución

La [selección de P2.1b](ETAPA-P2-1b.md) permite repetir y reordenar bloques y aplicar AMPS a las variantes circulares. Esta página recoge el catálogo inicial de la etapa 3. Consulta el [catálogo de la etapa 5](CATALOGO.md) para las variantes de ambos componentes, las reservas y el ajuste avanzado.

Para explorar el caso mixto, pulsa **Probar AMPS y bridas en una base de 50 mm** o abre [el ejemplo JSON](../public/example-fixings.json). El ejemplo tiene seis ranuras, cuatro pasantes M4 y dos pasos de cinta. Elegir el ejemplo sustituye la configuración y pide confirmación si hay ediciones pendientes. Añadir un bloque individual conserva la base actual.

## Catálogo de referencia · F-01 a F-05

Los pasantes sueltos y los del patrón usan el mismo [catálogo](../src/fixing-catalog.js). La elección del tornillo es independiente del patrón. Las reservas se representan en planta. Solo la columna del pasante circular describe un vaciado del sólido.

| Métrica | Diámetro pasante en mm | Diámetro reservado para cabeza en mm |
|---|---:|---:|
| M3 | 3,4 | 5,5 |
| M4 | 4,5 | 7 |
| M5 | 5,5 | 8,5 |

Se usa la serie media de [ISO 273:1979](https://www.iso.org/standard/4183.html). Los valores se consultaron en la [tabla técnica de ARNELL](https://b2b.arnell.de/en/lp/tap-drill-size-chart-metric) y la [tabla UNI EN 20273 de la primera página](https://mec360.wordpress.com/wp-content/uploads/2020/04/uni-en-20273.pdf#page=1). La ficha pública de ISO identifica el documento. Para la cabeza cilíndrica se tomó el diámetro máximo dk de la [ficha DIN 912 de WASI, página 1](https://www.wasishop.de/pdf_datenblatt/din912_en.pdf#page=1). Quedan sin modelar rosca, alojamiento, tuerca, cabeza sólida, acceso de herramienta y longitud del tornillo.

**Patrón AMPS.** [RAM Mounts RAM-B-347U](https://rammount.com/products/RAM-B-347U) publica 1,181 × 1,496 pulgadas entre centros. Al multiplicar por 25,4 y orientar el lado largo según X, el rectángulo mide 37,9984 × 29,9974 mm. Los centros en el patrón a 0° son todas las combinaciones de X = ±18,9992 e Y = ±14,9987 mm. A 90° se intercambian las distancias. La conversión conserva las cifras publicadas, cuya precisión física se desconoce. La placa de RAM aporta únicamente el patrón. M4 es una selección inicial del editor. La ficha no acredita que el tornillo elegido sea adecuado para instalar la placa.

**Pasos de brida.** La [HellermannTyton T50R, referencia 111-05013](https://www.hellermanntyton.es/productos/bridas-de-dentado-interno/t50r/111-05013) declara 4,6 mm de ancho de cinta y 1,2 mm de espesor. El ejemplo usa un paso rectangular editable de 5,2 × 1,8 mm. El lado largo sigue X a 0° e Y a 90°. Los mínimos incluyen 0,01 mm de separación numérica. Se comprueba solo el paso de la cinta. Quedan fuera la cabeza, el recorrido de retorno, la curvatura y la instalación.

## Superficie, reservas y avisos

El origen longitudinal es el centro del cuerpo, sin incluir extremos. El eje Y parte del centro del perfil, incluso al ampliar un solo lado. Las posiciones se introducen en milímetros, con signo y hasta cuatro decimales. Los cortes van de una cara a la otra de la base en Z. El perfil se protege en toda la franja |Y| ≤ 10,6045 mm. Las terminaciones no amplían la zona útil.

La [comprobación en planta](../src/fixings.js) trata la cabeza como disco y la cinta como rectángulo. Se comparan todas las parejas, incluidas las del mismo bloque. Entre discos se mide la distancia de centros descontando radios. Entre disco y rectángulo se mide desde el centro al punto más próximo. Los rectángulos deben estar separados en al menos un eje. El contorno de cada reserva debe quedar dentro de la base y fuera del perfil.

Se exige un mínimo numérico de 0,01 mm en bordes, franja y separaciones. Si la distancia al borde o al perfil es inferior a 0,25 mm y cumple el mínimo, se muestra un aviso sin impedir la descarga. Ambos umbrales son decisiones del editor para distinguir límites geométricos. La resistencia, las tolerancias de fabricación y el ajuste real requieren otras comprobaciones.

## Cómo editar sin perder puntos · V-01 a V-04

1. **Añadir.** Se admiten hasta doce bloques por componente. El patrón tiene cuatro puntos. Pasantes y Bridas permiten de uno a ocho puntos solicitados por bloque. Se empieza con dos. Cada elemento se identifica por su bloque y su código, por ejemplo Bridas P2.
2. **Distribuir.** AMPS se centra en el cuerpo. Los demás grupos buscan primero un reparto equilibrado entre los laterales disponibles. Después prueban otras posiciones interiores, márgenes y espacios junto a reservas existentes. La búsqueda es determinista y acotada. Si falla, el bloque automático queda sin puntos, mantiene la cantidad solicitada y muestra un error. Se puede ajustar la superficie, cambiar sus generales o añadir centros manualmente. El resultado no demuestra que sea imposible otro reparto.
3. **Personalizar.** Pulsa **Editar centros** y modifica un punto, retíralo o añade otro. El bloque completo pasa a personalizado. Los puntos iniciales llevan prefijo P y las altas llevan U. Una baja conserva identidad y datos para poder recuperarla. Una alta propone una sola posición sin mover los demás. Si no encuentra sitio, empieza en el origen con un conflicto explícito. Se admiten hasta 16 registros por bloque contando las bajas.
4. **Cambiar generales.** Un cambio en la longitud útil o en los laterales recalcula los grupos automáticos en orden de creación, reservando primero los personalizados. La métrica o sección del paso sigue determinando sus dimensiones. Los centros y giros personalizados se conservan. La orientación general se aplicará al regenerar. Cambiar la cantidad nunca rellena huecos de un grupo personalizado. Si el inventario difiere, ajusta la cantidad, recupera o retira puntos o añade los que falten. En AMPS se exigen cuatro y se advierte que los centros personalizados pueden diferir del patrón.
5. **Resolver.** Pulsa un diagnóstico para ir al campo o al grupo. Corrige uno a uno los errores o elige **Regenerar**. Se prepara el bloque desde sus generales y las reservas de los demás. Solo la confirmación reemplaza el bloque completo. Cancelar o fracasar mantiene el estado anterior. Si otro grupo sigue en conflicto, el STL sigue bloqueado. **Quitar bloque** y **Nuevo** son acciones distintas.

La vista de planta indica los cortes y las reservas. El visor 3D se vacía durante una revisión inválida o pendiente. El [motor](../src/rail-geometry.js) vuelve a comprobar los datos antes de generar la pieza. Usa 128 lados inscritos por pasante, comprueba el volumen descontando el área poligonal y exige un solo sólido con un túnel por corte. Las cifras del visor se refieren a esta geometría digital.

## Definición local · E-02

Sin fijaciones se mantiene el [esquema v1](../public/rail-v1.schema.json). Con bloques se usa el [esquema v2](../public/rail-v2.schema.json), con reglas `rail-2` y catálogo `fixings-1`. Se conservan el orden de bloques, los parámetros generales, el modo, las posiciones, los giros y las bajas. Guardar también los centros automáticos permite recuperar una distribución aunque hayan cambiado las reservas de un bloque vecino. Se valida la estructura, la unicidad de grupos e identidades, el inventario automático, la orientación y la relación de centros del patrón automático. La carga recalcula cortes, reservas y diagnósticos. El archivo no contiene mallas ni una marca de validez.

El límite de 16 KiB comprende el máximo de registros del editor. Las medidas incompletas deben completarse antes de guardar. Los conflictos numéricos representables se conservan. Para partir de una copia independiente, abre el mismo JSON en otra sesión y guarda la variante en otro archivo. El navegador solo escribe la preferencia de idioma en el almacenamiento local.

## Límite del ensayo

El [informe de la etapa 3](ETAPA-3.md) presenta los resultados digitales. Para atribuir compatibilidad comercial faltan mediciones de contrapartes, muestras físicas y pruebas según el [protocolo de referencias](REFERENCIAS.md). El catálogo restante y la Mordaza no forman parte de esta etapa.
