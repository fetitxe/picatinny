# P1.8 · Estudio de la Mordaza continua de tres piezas

El plan P1-I distingue la sección transversal del cierre. Los dos estudios siguientes usan geometrías de prueba y referencias de la [Mordaza bipartida](MORDAZA.md). Sirven para evaluar las decisiones de producto. Las cotas del cuerpo de prueba no proceden del estándar del Raíl.

## Caras y retorno a la bipartida

En la bipartida la división puede variar de −6,7772 a +6,7772 mm. Al introducir un cuerpo central, una posición antes situada en una mitad puede pasar al centro o quedar a caballo de dos piezas. Por ejemplo, con división en +6 mm, un disco de Ø10,3 mm en Y = 0 queda en A. Con un centro de 12,6 mm de ancho, las mismas coordenadas lo situarían en otra pieza. Una comprobación de coordenadas por sí sola no detecta el cambio de destino.

La propuesta conserva los centros, la orientación, las bajas y la división de origen. Si desaparece la cara de una personalización, el editor debe identificar el elemento en conflicto y permitir corregir la referencia o regenerar el bloque entero. El conjunto en conflicto debe poder guardarse como borrador.

## Estudio de la sección

Una división en tres franjas rectas dejaría el cuerpo central con un canal abierto por abajo y sin escalones que limiten la subida. Se estudia un centro de sección en T invertida con dos resaltes que quedan bajo los laterales.

| Cota propuesta | Medida en mm |
| --- | ---: |
| Anchura inferior del cuerpo central | 15 |
| Anchura superior | 12,6 |
| Plano superior del escalón | Z = 3,5 |
| Arranque del saliente lateral | Z = 3,8 |
| Inicio de cada lateral por debajo y por encima del escalón, en valor absoluto | 7,8 y 6,6 |
| Solape en proyección de cada escalón | 0,9 |
| Separación inicial en Y y Z | 0,3 |

[El estudio de holgura](../experiments/tripart/clearance.mjs) extruye un lateral y el cuerpo central, descuenta el paso transversal y mide el volumen común al desplazar el centro en Y y Z por separado. Sin penetración a 0, 0,2999 y 0,3 mm. A 0,3001 mm hay penetración en los dos ensayos. A lo largo de Z el volumen común es longitud × 0,9 × 0,0001 mm³. Comprobado con las tres envolventes de 10 × 34,6 × 11, 24 × 36 × 18 y 250 × 80 × 80 mm. Se trata de desplazamientos rígidos con el lateral fijo, sin simular el apriete.

## Estudio del cierre

Se estudia un único M4 × 30 transversal con la tuerca accesible en +Y. En la sección propuesta el máximo del canal central alcanza Z = 3 mm, 0,5 mm por debajo del plano del escalón. La comprobación de trayectorias debe incluir el barrido de la cabeza en −Y, de la tuerca hexagonal en +Y y del vástago hasta su posición final. Extraer la tuerca por el mismo camino tras retirar el tornillo.

[El estudio de acceso](../experiments/tripart/access.mjs) coloca en el Raíl de tres ranuras una brida con paso de 5,2 × 1,8 mm en Y = ±25 mm. Entre la reserva y la Mordaza inicial quedan 6,1 mm en Y. Con X = 0 la brida aún puede impedir la entrada del herraje. Incluido el margen numérico de 0,01 mm, se necesitan 6,11 mm en X para la cabeza y 6,6515 mm para la tuerca al paso de entrada de cuatro decimales. Estas comprobaciones conciernen al herraje. No representan la mano o una herramienta.

## Reproducción local

Desde la raíz del proyecto, después de instalar las dependencias y ejecutar las pruebas de Node.

```powershell
node experiments/tripart/clearance.mjs
node experiments/tripart/access.mjs
node --test tests/clamp-regression.test.js
```

**Sin ensayo físico.** Pendientes material, fabricación, medidas reales, acceso con herramienta y verificación con una contraparte civil. Ninguna de estas comprobaciones acredita resistencia, retención ni compatibilidad comercial.
