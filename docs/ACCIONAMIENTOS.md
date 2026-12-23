# Accionamientos de la Mordaza · referencias y límites

El [cierre M3 de P2.5a](ETAPA-P2-5a.md) es una alternativa de tornillo convencional. Los dos mandos descritos aquí siguen requiriendo M4. El [segundo tornillo elevado](ETAPA-P2-5b.md) se limita al cierre convencional de la Mordaza segmentada. La selección de un mando conserva la petición en conflicto.

P1.10 incorpora dos opciones para soportes civiles de fotografía y observación. En ambas, el **cierre transversal** depende del mando elegido y de su tornillo. La **localización longitudinal** sigue dependiendo de un único vástago M4 en una ranura. La división transversal y la distribución de apoyos se eligen por separado.

## Qué se ha tomado de los catálogos

Las cotas siguientes están en milímetros. Las fichas identifican herrajes comerciales. Las envolventes, márgenes y disposiciones del editor son convenciones de cálculo.

| Referencia | Datos utilizados y decisión |
| --- | --- |
| [Ganter DIN 466, fila M4](https://live-katalog.ganternorm.com/pdf/ganter/EN/466.pdf?dispositiontype=attachment#page=1) | Tuerca moleteada alta. Diámetros 16 y 8, altura 9,5, corona de 3,5. El resalte de Ø8 apoya en A. El [GN 7336 estudiado inicialmente](https://www.elesa-ganter.com/siteassets/PDF/EN/GN%207336.pdf#page=2) empieza en M6. La tuerca permite conservar el paso transversal M4. |
| [Elesa+Ganter GN 927, edición 12/2025, págs. 2 y 5](https://www.elesa-ganter.com/siteassets/PDF/EN/GN%20927.pdf#page=2) | GN 927-44-M4-A-B. Rosca interior M4, tipo A regulable y sufijo B de color negro. Longitud de referencia 44, ancho y diámetro del núcleo 12, placa Ø15. En cierre, eje a 13,2 y entrada de rosca a 2,2. Rosca útil 8, ajuste 2, carrera nominal 0,5 para un giro de 90°. La ficha ilustra el uso en trípodes. |
| [Würth 041104 16](https://www.wurth.es/wsh-fend-toldin522-a2k-4-3x16x1-5) | Arandela de Ø4,3 interior, Ø16 exterior y espesor 1,5. Entre A y la placa de la leva. |
| [INDEX DIN 933](https://www.indexfix.com/en/product/11073-din-933-zinc-plated/) | Tornillo M4 de rosca completa. Referencias D93304040, D93304045, D93304050 y D93304060. Longitudes bajo cabeza de 40, 45, 50 y 60, llave de 7. |
| [Westfield, tabla DIN 933](https://www.westfieldfasteners.co.uk/Standards/ScrewBolt_HexHd_M_THRfull.html) | Paso M4 de 0,7. Para el control dimensional se usa la columna de grado de producto A, con 7 máximo entre caras, 7,66 mínimo entre vértices y altura 2,8 nominal, 2,92 máxima. Confirmar las características del ejemplar adquirido. |

El [cierre inicial](MORDAZA.md) sigue usando M4 × 30 de cabeza cilíndrica por A y tuerca en B. Con un mando opcional se elimina el vaciado cilíndrico en A y se conserva el pasante de Ø4,5. El tornillo entra por B. El asiento hexagonal de 7,2 entre caras queda abierto al exterior para retirar la cabeza. Su profundidad varía con la anchura del cuerpo y el mando. El límite geométrico al giro se deduce de las caras y vértices nominales. Falta medir holgura, radios bajo cabeza, tolerancias de rosca y posibilidad de extracción real.

## Cómo se selecciona el tornillo

El [cálculo](../src/controls.js) prueba las cuatro longitudes en orden creciente. Para una anchura W, una longitud L y una punta que sobresale P de la cara A, la coordenada del asiento es **Y = L − W/2 − P**. Se exige Y ≥ 12,7 para conservar la separación interior y una profundidad **W/2 − Y ≥ 3** para la cabeza. Se usa el primer tornillo admisible. Dentro de su intervalo se aproxima P al objetivo.

- **Pomo.** P entre 7,3 y 9,5, con objetivo 9,5. Una vuelta reduce el solape geométrico en 0,7. Se reservan al menos 6,6 tras esa vuelta. Se excluye la liberación completa del ensayo.
- **Leva.** Se descuentan 1,5 de arandela y 2,2 de entrada. El solape inicial modelado se limita a 5–7, con objetivo 6. Así se deja 1 frente al extremo nominal de la rosca útil de 8. Para informar del mínimo se descuentan juntos 2 de ajuste y 0,5 de carrera, incluso si sus extremos no coinciden. El mínimo del modelo es 2,5. Es una reserva geométrica, sin criterio de carga ni especificación de apriete.

| Tornillo | Anchura del cuerpo con pomo | Anchura del cuerpo con leva |
| --- | --- | --- |
| M4 × 40 | 34,6 a 40 | 34,6 a 37,2 |
| M4 × 45 | Mayor de 40 y hasta 50 | 37,3 a 47,2 |
| M4 × 50 | Mayor de 50 y hasta 60 | Mayor de 47,2 y hasta 57,2 |
| M4 × 60 | Mayor de 60 y hasta 80 | Mayor de 57,2 y hasta 77,2 |

Con 36 de ancho ambas opciones dejan la punta a 9,3 de A y el asiento a 5,3 de la cara B. Las piezas impresas coinciden en este ejemplo aunque cambien el herraje y la definición. Con 44, la profundidad pasa a 8,5 con pomo y 8,7 con leva. Entre 37,2 y 37,3, excluidos los extremos, y por encima de 77,2 la leva queda en conflicto. La anchura se mantiene. Puede corregirse o cambiarse el mando.

## Espacio de inspección y montaje

Se mide X desde el eje del M4 y la distancia lateral desde A hacia −Y. El eje está en Z = +0,75 respecto al plano superior del Raíl. Las comprobaciones añaden 0,01 mm de separación numérica en las reservas de fijaciones. Esta cifra sirve para distinguir casos de cálculo.

| Elemento | Espacio considerado |
| --- | --- |
| Pomo | Radio exterior 8. Llega a 9,5 desde A y a 10,2 tras aflojar una vuelta. El volumen de revolución y la entrada lateral quedan dentro del corredor de Ø16. |
| Arandela | Radio 8 centrado en el eje. Se informa del máximo exceso sobre el borde inferior, superior o longitudinal de la cara de apoyo. En el cuerpo inicial sobresale 1,85 por abajo. Una zona de 10 deja un vuelo longitudinal de 3. La advertencia exige comprobar el asiento con muestras. |
| Leva | Cerrada apunta a +X. Abierta apunta hacia −Y. Reserva hasta 22,7 desde A en cierre y 66,7 abierta. Incluidas arandela y placa, dejar libres de −8 a +50 en X y ±8 en Z respecto al eje. Hace falta espacio adicional para los dedos y el dispositivo. |
| Entrada por B | Se comprueban el paso del vástago y la cabeza hexagonal orientada durante la entrada y la retirada rectas. En las cintas se reserva el semiancho circunscrito de la cabeza. La maniobra requiere acceso lateral exterior. |

Para la palanca se usa el cuarto de disco barrido por un segmento de 44, ensanchado 6 en planta y extendido ±6 en Z. El pivote se admite entre 14,2 y 16,7 desde A al incluir la arandela, la carrera hacia dentro y el ajuste hacia fuera. La distancia al sector se evalúa sobre los rectángulos que contienen cada reserva de fijación. Se incluyen posiciones intermedias sin depender del paso del deslizador. La altura de una cabeza cuenta desde el plano de las alas. Las bridas y correas se tratan como pasos verticales. La reserva conservadora puede descartar un montaje que exija una comprobación más detallada.

El eje del cierre se toma del centro del cuerpo o de la zona localizadora. La aplicación busca la ranura admisible que deja más centrada la Mordaza. Los topes conservan la regla de conflicto sin desplazamiento automático. La contraparte de tubo se monta antes de la Mordaza. El plano de las alas está en Z = −9,3218, por debajo de la cota inferior de los mandos de −7,25. El perfil y los topes están al interior de la cara A. Las cabezas y bridas del Raíl tienen comprobaciones propias. Los cortes de la Mordaza respetan el cierre, incluido el acceso de las tuercas laterales.

La [guía del visor](../src/control-view.js) usa ámbar para distinguir las referencias temporales. Muestra un giro esquemático de la leva. La ficha da la carrera total y carece de una curva de desplazamiento intermedio. El sector representa la reserva adoptada. El deslizador del pomo incluye la traslación de una vuelta. Ni las guías ni su posición forman parte del inventario, de los STL o del JSON.

## Qué falta comprobar

**Sin ensayo físico.** En cada montaje civil se deben registrar la referencia y revisión reales, la incertidumbre de las mediciones, los herrajes, la orientación y el proceso de fabricación. Comprobar la secuencia de montaje, el roscado y la orientación inicial de la leva, el apoyo parcial de la arandela, el espacio de mano y dispositivo, la posibilidad de retirar el tornillo y los contactos en todo el recorrido. La apertura deja el vástago en la ranura. El programa solo conoce la geometría y las reservas definidas en el proyecto. No se simulan la instalación roscada completa de la palanca, fuerzas, presión, deformación, bloqueo ni retención efectiva.

Consultar el [acta P1-K](ETAPA-P1-10.md) para los ensayos digitales de ranura, interferencias y archivos.
