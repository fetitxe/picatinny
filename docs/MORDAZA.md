# Mordaza y conjunto · Picatinny 0.4.0

Consulta [P2.6](ETAPA-P2-6.md) para la unión en V opcional en ambas arquitecturas y los insertos ciegos del cuerpo central de la tripartida.

Este documento describe la bipartida continua de la etapa 4. Para la alternativa M3 consulta [P2.5a](ETAPA-P2-5a.md). La [opción de segundo tornillo elevado](ETAPA-P2-5b.md) solo se ofrece para la sujeción segmentada con dos tornillos convencionales de la misma métrica. En la [sujeción segmentada de P1.9](ETAPA-P1-9.md) el eje del cierre se desplaza al centro de una zona y se conservan dos o tres cuerpos superiores continuos. La [tripartida continua de P1.8](ETAPA-P1-8.md) comparte las referencias de tornillería con controles propios de acceso, secciones y cambios de cara. La [etapa 5](CATALOGO.md) añade las fijaciones del objeto, el acabado, el ajuste opcional y el formato v4.

## Primer recorrido

Abre [el ejemplo de conjunto](../public/example-assembly.json) o elige **Mordaza → Añadir Mordaza** en el proyecto inicial. En **Perfil**, identifica la mitad A en −Y y B en +Y. En la lista de piezas, aísla B para ver su alojamiento hexagonal. **Mostrar y centrar todo** recupera el conjunto. Las pestañas cambian de panel conservando la cámara y el inventario.

Para inspeccionar la Mordaza sin Raíl, elige **Crear solo una Mordaza** al empezar o **Quitar Raíl** en un conjunto. Las acciones de sustitución y retirada requieren confirmación. Aislar una pieza solo afecta a su presentación. Un error en cualquier pieza, incluso oculta, bloquea todas las exportaciones geométricas. Se conserva la descarga de la definición cuando las entradas son representables.

## Cuerpo y división · M-01 a M-03

La Mordaza es continua a lo largo de X y se divide en dos piezas a lo ancho de Y. Los orígenes y los ejes coinciden con los del [Raíl](RAIL.md). Z = 0 es el plano superior del perfil. Sin Raíl se usa ese plano virtual y el centro longitudinal X = 0. Los límites de la tabla son convenciones de la primera versión digital.

| Entrada en mm | Inicial | Intervalo | Referencia |
|---|---:|---:|---|
| Longitud | 24 | 10 a 250 | Entre caras longitudinales extremas, centradas en la ranura elegida |
| Anchura | 36 | 34,6 a 80 | Entre caras exteriores en Y, simétricas respecto al perfil |
| Altura total | 18 | 11 a 80 | Desde los labios inferiores en Z = −5,4 hasta la cara superior |
| Desplazamiento | 0 | −6,7772 a +6,7772 | Plano central del hueco entre A y B |

La separación digital de las mitades es de 0,6 mm. En la posición inicial el reparto transversal es simétrico. Sus alojamientos son distintos. La división positiva ensancha A y reduce B sin desplazar sus caras exteriores ni el eje del cierre. Se reserva al menos 1 mm del semiancho superior nominal a cada lado de la división, fuera de las ranuras. El límite se obtiene de 8,0772 − 0,3 − 1. Los dos extremos del intervalo están incluidos.

Los planos de contacto nominal son la cara superior de las crestas y parte de los dos flancos inferiores a 45°. En la cara superior inclinada y el plano lateral se deja un alivio horizontal de 0,3 mm. La sección vuelve al flanco inferior mediante una transición que termina a Z = −3,3607. Entre el borde inferior de la Mordaza y la cara superior de la base quedan 3,9218 mm en el modelo nominal. No se aplica compensación de impresión. Estos contactos y separaciones son hipótesis geométricas del editor. La referencia MIL-STD-1913 del Raíl no prescribe la Mordaza.

## Cierre y localización · M-04

La descripción siguiente corresponde al cierre inicial. Los [accionamientos opcionales de P1.10](ACCIONAMIENTOS.md) invierten la entrada del tornillo y conservan la referencia de una sola ranura. Consulta los [resultados de la prueba P1-K](ETAPA-P1-10.md).

Se aprobó un solo tornillo transversal M4 × 30 y una tuerca hexagonal M4 encajada contra el giro. El mismo tornillo ocupa una ranura y limita el desplazamiento longitudinal del modelo. El catálogo del cierre conserva el mecanismo independientemente de las fijaciones del objeto. En esta etapa el cuerpo superior queda libre para integración posterior.

| Elemento | Datos de referencia en mm | Procedencia |
|---|---|---|
| Tornillo de cabeza cilíndrica | Diámetro nominal 4, longitud bajo cabeza 30, longitud roscada de la referencia 20, cabeza de diámetro 7 y altura 4, hexágono interior 3 | [PGB-Europe, M4 × 30](https://www.pgb-europe.com/en-gb/20826), [plano DamenCNC 2702](https://www.damencnc.com/userdata/file/2702-3_M4x30_DIN_912_metric_bolt_2D_Dimensions.pdf#page=1) y [tabla WASI DIN 912](https://www.wasishop.de/pdf_datenblatt/din912_en.pdf#page=1) |
| Tuerca hexagonal | Paso 0,7, entre caras 6,78 a 7, altura 2,90 a 3,2, entre vértices mínimo 7,66 | [Böllhoff, ISO 4032, fila M4](https://eshop.boellhoff.de/out/media/pdf/ISO_4032_Stahl_8___en.pdf#page=1) |
| Pasante de ambas mitades | Diámetro 4,5, serie media | [Catálogo de fijaciones y fuentes](FIJACIONES.md) |

Las siguientes cotas de los alojamientos son elecciones de diseño para probar el modelo digital y quedan pendientes de contrastar con herrajes físicos.

- El eje común está a Z = +0,75 mm y pasa por el centro longitudinal de las mitades. La cara de asiento en A está en Y = −12,7 mm y la de B en +12,7 mm. La distancia entre asientos es de 25,4 mm. La parte roscada de la referencia llega a la tuerca. La punta nominal alcanza Y = +17,3 mm, de donde deriva la anchura mínima de 34,6 mm.
- A tiene un vaciado cilíndrico abierto de diámetro 7,4 mm. B tiene un vaciado hexagonal abierto de 7,2 mm entre caras. El hexágono supera la medida máxima entre caras de la tuerca y queda por debajo de su medida mínima entre vértices. Este control limita el giro geométrico. La tuerca se puede retirar por el exterior al desmontar.
- Se contrastan las envolventes del tornillo, la cabeza y la tuerca, el paso transversal, los asientos, la entrada lateral recta y las intersecciones entre los sólidos. Las envolventes se usan solo para verificar. Los STL contienen exclusivamente la geometría generada de cada pieza.
- Se representa la envolvente exterior de la rosca por un cilindro. Con 20 mm de rosca, una parte roscada atraviesa la zona de localización. El modelo no garantiza apoyo sobre una caña lisa. Faltan por comprobar los radios reales, la entrada de la rosca, el acceso con herramienta y la instalación efectiva. El fondo de los alojamientos cambia al variar la anchura exterior.

## Qué se puede concluir sobre Weaver

**Compartir cierre y localización no excluye automáticamente a Weaver.** Un solo eje necesita una única ranura y evita imponer a la contraparte una distancia entre dos centros. Sigue importando la sección disponible. La [ficha de VictOptics](https://www.victoptics.com/faq/) cita 4,57 mm de ancho, y esta [comparación de interfaces](https://www.ssusa.org/articles/2021/2/19/scope-mounting-picatinny-vs-weaver) recoge 0,180 pulgadas, posibles diferencias de forma y separación variable. Se usa 4,572 mm como conversión exacta de ese ejemplo publicado. Es una referencia de contraste, sin valor de cota universal. La generación del Raíl conserva la fuente aprobada en la etapa 0.

Para estudiar el vástago se toma el disco que cubre su movimiento radial dentro del pasante nominal. Tiene radio 2,25 mm y centro en Z = +0,75. La semicuerda en Z = 0 mide √(2,25² − 0,75²) ≈ 2,12132 mm. Por debajo de ese plano la envolvente llega a 1,5 mm de profundidad y se estrecha. Con el máximo desplazamiento vertical hacia arriba, el vástago nominal de 4 mm sigue entrando 1 mm bajo el plano. Este cálculo supone eje paralelo y centrado longitudinalmente en la ranura.

| Probeta de ensayo | Ancho en mm | Profundidad en mm | Resultado del paso |
|---|---:|---:|---|
| Referencia Picatinny plana | 5,2324 | 2,9972 | Sin intersección |
| Weaver ideal plana | 4,572 | 2 | Sin intersección |
| Weaver ideal semicircular con centro en Z = 0 | 4,572 | 2,286 | Sin intersección |
| Rectangular estrecha | 3,5 | 2 | Interferencia |
| Rectangular poco profunda | 4,572 | 1 | Interferencia |
| Semicircular estrecha | 3,5 | 1,75 | Interferencia |

En el ejemplo Weaver plano queda una diferencia por lado de unos 0,16468 mm en el plano superior y de 0,5 mm al fondo. En el semicircular, la máxima distancia radial del segmento del disco al centro de la ranura se da en el borde superior. El margen radial mínimo ideal resulta también de unos 0,16468 mm. Las profundidades y radios son casos sintéticos y los resultados se limitan a las secciones ensayadas. No se afirma que todas las ranuras de 4,572 mm presenten esas formas.

Para comprobar una contraparte de fotografía u observación, registrar fabricante, modelo y revisión, medir el perfil transversal, los flancos, el fondo y radios de la ranura, la longitud utilizable y las obstrucciones del entorno. Contrastar la sección real completa con la envolvente y comprobar contacto y acceso con muestras independientes. Una entrada libre del tornillo deja abiertas la coincidencia del perfil, la holgura longitudinal y la compatibilidad del conjunto. Si una muestra incumple la envolvente, debe registrarse como caso pendiente o incompatible según las mediciones. Se mantiene una sola modalidad de cierre en P0.

## Posición nominal y reservas

El [resolutor](../src/assembly.js) enumera los centros admisibles del Raíl por distancia al origen. En empate elige el de X negativo. Exige apoyo longitudinal de todo el cuerpo, permite las prolongaciones libres y reserva 0,01 mm ante un tope. En el ejemplo de seis ranuras selecciona la tercera desde −X y sitúa el centro en −5,0038 mm. El esquema dibuja en azul la extensión de la Mordaza y marca su eje.

Se descartan posiciones que invadan las reservas de las fijaciones del Raíl. Para las cabezas se usa el disco reservado en planta y la altura máxima correspondiente de la [tabla WASI](https://www.wasishop.de/pdf_datenblatt/din912_en.pdf#page=1). Los pasos de brida reservan un canal vertical rectangular. Son comprobaciones conservadoras sobre el espacio disponible. No se modela la trayectoria completa de la cinta. Si ninguna posición sirve, se mantienen todos los datos y se bloquean las descargas geométricas hasta corregir el conflicto.

## Visor, archivos y revisiones

- **Inspección.** Arrastra con el botón izquierdo para girar y con el derecho para desplazar. La rueda o las teclas + y − ajustan el zoom. Inicio centra la vista. Pulsa una pieza o su nombre para seleccionarla. Mostrar, ocultar y aislar cambian la vista. Los valores del resumen corresponden al proyecto completo.
- **STL y ZIP.** Descarga una pieza desde su fila, ambas mitades desde **Mordaza ZIP** o todo el proyecto desde el botón superior. Se conservan las coordenadas nominales de cada revisión, sin fusionar mallas ni aplicar transformaciones de cámara. Al importar en otro programa elige milímetros y conserva el origen común para reconstruir el conjunto.
- **JSON.** Las configuraciones con Mordaza usan el [esquema v3](../public/assembly-v3.schema.json), reglas `assembly-1` y catálogo `civil-1`. No se guarda una posición montada manipulable. Centros, alojamientos y diagnósticos se vuelven a calcular. Se admiten definiciones v1 y v2 del Raíl y se mantienen sus formatos cuando se guarda solo ese componente. El límite de archivo se mantiene en 16 KiB.

Los resultados y los comandos de reproducción están en [Verificación de la etapa 4](ETAPA-4.md). Las fijaciones del objeto sobre la Mordaza, las tolerancias avanzadas y los acabados pertenecen a la siguiente etapa. El uso se limita a soportes civiles. No se han ensayado cargas, resistencia ni fabricación.
