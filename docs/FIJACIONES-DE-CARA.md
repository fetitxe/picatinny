# P1.6 · Fichas de fijaciones de cara

Uso civil en fotografía y observación. Estas fichas distinguen las dimensiones de referencia de las decisiones del generador. El ajuste avanzado de pasantes P0 se mantiene independiente.

## Convenciones aprobadas en P1.6

El Raíl admite los tres grupos desde la base inferior. En la Mordaza se abren desde arriba, cada posición dentro de una sola mitad. La medida mínima de fondo del generador es 1 mm y también se aplica bajo el pretaladro central. El cálculo usa el cuerpo sin prolongaciones y respeta las reservas laterales. El usuario elige espesor y ancho. La [verificación P1-G](ETAPA-P1-6.md) recoge los casos ensayados y los límites del modelo.

## Cinta de doble cara

[3M 5952F de 12 mm × 33 m](https://www.3m.com/3M/sl_SI/p/dc/v000187679/) es la variante de contraste. La [ficha europea de 3M 5952, página 1](https://multimedia.3m.com/mws/media/2523011O/3m-vhb-tape-5952.pdf) indica un espesor típico de 1,1 mm con tolerancia de ±10 %. Esto da 0,99 a 1,21 mm antes de considerar compresión. El protector de 0,13 mm se retira y queda fuera de la cuenta. No se ha establecido una tolerancia de corte en anchura para el rollo concreto.

- El rebaje elegido mide 12,4 mm de ancho por 0,3 mm de profundidad. Empieza con 30 mm de largo editable y admite giro de 90°. Con la cinta centrada quedarían 0,2 mm nominales a cada lado y entre 0,69 y 0,91 mm de resalte teórico antes de comprimir.
- La cinta necesita una superficie continua en toda su huella. Un hueco entre orejetas o la separación entre las mitades interrumpe esa superficie. El modelo no representa la preparación química, el contacto a presión ni la fuerza de adhesión.

## Disco magnético

La [ficha de supermagnete S-10-03-N](https://www.supermagnete.es/imanes-disco-neodimio/disco-magnetico-10mm-3mm_S-10-03-N) especifica diámetro de 10 mm, altura de 3 mm y tolerancia de ±0,1 mm. Al aplicar esa tolerancia a las dos dimensiones se estudian diámetros de 9,9 a 10,1 mm y alturas de 2,9 a 3,1 mm.

Con las dimensiones elegidas de Ø10,3 × 3,2 mm, el juego diametral sería de 0,2 a 0,4 mm. El disco apoyado en el fondo quedaría de 0,1 a 0,3 mm por debajo de la cara. La teselación, la fabricación, el recubrimiento y la presencia de adhesivo pueden modificar esas cifras. El alojamiento por sí solo no garantiza retención. Se necesita comprobar el disco físico y su aplicabilidad al dispositivo.

## ARRI Pin-Lock de ⅜ de pulgada

Se leyó la [lámina ARRI Interfaces, versión 2023-05](https://www.arri.com/resource/blob/320202/04f5271d1d21f8c7db4a460d2e871b44/pin-lock-standard-download-data.pdf#page=1), recuadros superior derecho y sección de la cara receptora. SHA-256 del documento consultado `62adf093c9d87aa912e8734317c7e38175d313f346c4e4889c0ae728736766a7`. La lámina diferencia las variantes de ¼ y ⅜. La matriz de varias interfaces del dibujo inferior queda fuera de este caso.

| Elemento | Lectura nominal para ⅜ |
| --- | --- |
| Interfaz central | ⅜-16 UNC. La pieza receptora exige al menos 12,5 mm de profundidad roscada. La proyección del tornillo opuesto es de 12 mm como máximo. |
| Localizadores | Círculo de centros Ø15 mm con ocho posiciones separadas 45°. Cada pareja diametral combina un círculo y un oblongo radial. |
| Aberturas | Cuatro círculos Ø3 E7 y cuatro oblongos de ancho 3 E7 y recorrido radial total de 0,4 mm. Profundidad mínima 5,2 mm en las ocho posiciones. |
| Contraparte | Dos pasadores Ø3 m6 con salida máxima de 4,8 mm. El ejemplo [SmallRig 2174](https://www.smallrig.com/smallrig-swivel-monitor-mount-with-arri-locating-pins-2174.html) requiere medición independiente de su envolvente y del apoyo. |

El [control nominal independiente](../experiments/faces/receiver.mjs) se ejecuta con `node experiments/faces/receiver.mjs`. En coordenadas vistas de frente se toma 0° en +X. Los círculos se sitúan a 0°, 45°, 90° y 135°. Los cuatro oblongos quedan enfrente. Sus centros extremos recorren radios de 7,3 a 7,7 mm. La envolvente exterior alcanza 9,2 mm. Entre el borde interior más próximo y el radio nominal de la rosca de 4,7625 mm queda 1,0375 mm. Las profundidades mínimas dibujadas exceden las salidas máximas en 0,4 y 0,5 mm respectivamente. Estas diferencias solo comparan los nominales de la lámina.

### Preparación aprobada para mecanizado

Cada posición reserva un apoyo circular de Ø22 mm. Los ocho localizadores ciegos se generan con 5,2 mm de profundidad y ancho nominal de 3 mm. Los oblongos tienen una longitud total de 3,4 mm. El pretaladro central ciego mide Ø7,9375 × 16 mm. El apoyo y la profundidad del pretaladro son convenciones de esta herramienta. La malla no incluye rosca ni pasadores. Hace falta verificar el proceso de mecanizado y medir la interfaz terminada.

Un casquillo roscado comercial requiere el plano de su cuerpo, pestaña, asiento y forma de instalación. El radio disponible hasta el primer oblongo es de 5,8 mm y hay que descontar la pared que exija el inserto. No se ha verificado un inserto con todas esas cotas.

El diámetro elegido equivale a 5/16″. El valor entra en el intervalo de 0,307 a 0,321 pulgadas que recoge [Gühring para el macho ⅜-16 UNC 9082810095250](https://guhring.com/ProductsServices/SizeDetails?EDP=9082810095250). Es un contraste de diámetro. El tipo de herramienta, la entrada, la salida de viruta y los 12,5 mm de rosca útil en un fondo ciego necesitan verificación de proceso. Los orificios nominales de 3 mm tampoco acreditan E7, m6 ni los controles geométricos de la lámina.

**Sin ensayo físico.** Un contraste de cotas en el archivo digital no prueba compatibilidad con un dispositivo, ajuste, retención ni resistencia.
