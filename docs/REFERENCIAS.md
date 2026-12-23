# Referencias dimensionales y verificación civil

Las referencias de los avellanados, tuercas y alojamientos para insertos de la etapa 5 están en el [catálogo civil de fijaciones](CATALOGO.md). Los [ensayos de la etapa 5](ETAPA-5.md) verifican geometría digital.

**Registro de la etapa 0 · 18 de diciembre de 2026**

## Fuente que gobierna el cálculo

Se adopta **MIL-STD-1913 de 3 de febrero de 1995 con el cambio 1 de 10 de junio de 1999**, expresado en milímetros mediante conversión exacta. La [ficha oficial de DLA ASSIST](https://quicksearch.dla.mil/qsDocDetails.aspx?ident_number=115317) identifica el documento activo, el documento base, el cambio y el aviso de validación 4 de 3 de julio de 2023. El cambio sustituye la página impresa 4. La validación posterior no constituye una nueva tabla métrica.

Se cotejaron visualmente el documento base, apartados 4.1 y 5 y figuras 1 y 2, y la hoja de sustitución. La figura 1 de 1995 ha quedado sustituida. Las dimensiones de la sección se deben contrastar con la figura 1 de 1999 y las longitudinales con la figura 2 del documento base. La figura 2 se refiere a centros adyacentes. La longitud y el número de ranuras dependen de la aplicación.

**Política de unidades.** Conservar el decimal fuente y su significado. Usar la equivalencia exacta de [NIST](https://www.nist.gov/pml/owm/si-units-length) de 25,4 mm por pulgada. Convertir extremos de intervalo, cotas básicas, mínimos y máximos por separado. Una cota básica requiere interpretar los controles geométricos asociados. No convertir una tolerancia unilateral en simétrica. Redondear únicamente para la presentación. No tomar mediciones de píxeles ni usar el tamaño del lienzo de un SVG como escala.

Mantener en el archivo la revisión de referencia `mil-std-1913-1995-cn1-1999`. Registrar por separado la revisión de las decisiones del generador. [STANAG 4694](https://quicksearch.dla.mil/qsDocDetails.aspx?ident_number=279063) tiene su propia ficha. Queda fuera del cálculo acordado y no se presume equivalencia entre ambas especificaciones.

### Cotejo de los tres adjuntos

| Archivo | Observación de lectura | Uso autorizado por esta especificación |
|---|---|---|
| `M1913A_Rail_CrossSection.svg` | Dibujo vectorial de sección con cotas, referencias y límites. Incluye la llamada al radio que aparece en la hoja de 1999. | Ayuda para revisar el perfil. En caso de discrepancia prevalece la página corregida de 1999. |
| `Picantinny-recoilgroove-diagram.gif` | Dibujo longitudinal que reproduce las anotaciones y notas de la figura 2. | Contraste visual de las cotas y de la relación entre centros. |
| `Picatinny.svg` | Esquema simplificado en mm. Omite indicaciones de tolerancia y redondea valores. | Orientación visual. Excluirlo como origen de los datos numéricos. |

**Ejemplo de la diferencia detectada.** La separación indicada como 10 mm en el SVG se representa en la figura 2 mediante una cota básica de 0,394 pulgadas, equivalente a 10,0076 mm. Acumular diez intervalos redondeados cambia el resultado en 0,076 mm. Esto cuantifica una diferencia de representación. Por sí sola no indica si una muestra comercial encajará o si está fuera de tolerancia.

Las huellas se refieren a los archivos consultados. No se incluyen los adjuntos en la distribución ni se da por decidida su reutilización gráfica.

| Archivo | SHA-256 |
|---|---|
| `M1913A_Rail_CrossSection.svg` | `5AEEC1DCD4A5B2CB9203C1690DA7D0606612488E79D7105DBDBE9B63EDB35A95` |
| `Picantinny-recoilgroove-diagram.gif` | `857DE7F73B226AEF898D6ED793951403C6E17ACA1EBA9730DA96ED3B06EB1518` |
| `Picatinny.svg` | `04FEACF62D90E968230C4538B8A495CC9C3EBE9D6D0EB78E4DBB4FC7910E0B06` |

## Referencias civiles aceptadas para P0

La selección se aceptó al iniciar la etapa 1. Todas las referencias están en estado **documental**. No se han adquirido, medido ni probado. Una denominación del fabricante sirve para escoger la muestra y delimitar la afirmación que debe verificarse.

| Prioridad | Contraparte documentada | Qué permite comprobar | Límites de la evidencia |
|---|---|---|---|
| 1 · Raíl generado | [NOVOFLEX N=MOUNT XQ](https://www.novoflex.de/en/Quick-release-Mini-Cross-Picatinny/N-MOUNT-XQ), base para trípode fotográfico | Ensayar el Raíl con una mordaza comercial independiente. Revisar la colocación y contactos en el recorrido disponible. | El fabricante menciona una función adicional con sus placas N=PLATE. No extender esa prestación al Raíl generado ni adoptar el mecanismo de la muestra. |
| 1 · Mordaza generada | [Bushnell Engage SENDX2680A](https://www.bushnell.com/on/demandware.static/-/Library-Sites-HuntShootAccessoriesSharedLibrary/default/dw2a70712a/productPdfFiles/Engage_SENDX2680A_SpottingScope_FullManual_5LIM_web.pdf#page=4), telescopio terrestre | El manual identifica dos raíles para accesorios. Probar ambos como posiciones independientes y comprobar el espacio libre respecto a la carcasa. | Están en el mismo instrumento. No representan dos fabricantes ni una muestra estadística. Solicitar plano o medir la sección real. |
| 2 · Segunda geometría comercial | [NOVOFLEX N=PLATE NPL 1](https://novoflex.de/en/Coupling-plate-38-9mm-with-1-4-Picatinny/NPL-1), placa fotográfica | Contrastar la Mordaza con una placa compacta y separar contacto transversal de interferencias por elementos propios de la placa. | El fabricante anuncia compatibilidad múltiple. Su geometría y seguro particular no definen la interfaz general. |
| 2 · Fijaciones F-03 | [RAM Mounts RAM-B-347U](https://rammount.com/products/RAM-B-347U), patrón AMPS de cuatro agujeros | Primer candidato de distribución en una base ampliada o cuerpo con espacio suficiente. Reutiliza cuatro elementos simples, sin crear el adaptador comercial. | Comprobar centros, diámetros, tornillería, espacio libre y orientación antes de habilitarlo. El patrón no valida la pieza completa. |

**Selección recomendada.** Priorizar N=MOUNT XQ y SENDX2680A. Representan las dos direcciones del ajuste y fabricantes distintos. Usar NPL 1 para detectar particularidades de una placa fotográfica que no se manifiestan en el telescopio. Para fijaciones, priorizar AMPS. Evaluar una variante documentada de [VESA FDMI](https://vesa.org/faqs/) únicamente si cabe en la geometría P0 y se dispone de las dimensiones de esa variante. Una referencia no disponible se sustituirá por otra documentada para la misma función.

**Catálogo dimensional.** Confirmar por edición y ficha de fabricante los datos de [pasantes ISO 273](https://www.iso.org/standard/4183.html), [cabeza cilíndrica ISO 4762](https://www.iso.org/standard/34460.html), [avellanada ISO 10642](https://www.iso.org/standard/90795.html) y [tuerca ISO 4032](https://www.iso.org/standard/75016.html). Para insertos, identificar serie, longitud y alojamiento documentado por el [fabricante](https://www.spirol.com/resources/white-papers/how-to-select-a-threaded-insert-for-your-3d-printed-assembly/). Los resúmenes web no proporcionan por sí solos un catálogo de producción.

En la etapa 3 se aceptaron los pasantes M3 a M5, los cuatro centros de RAM-B-347U y la cinta HellermannTyton T50R. La [ficha de fijaciones](FIJACIONES.md) distingue las cotas publicadas, las reservas del editor y los datos de instalación pendientes. Se habilitó un patrón geométrico de centros sin atribuir compatibilidad a una combinación concreta de placa y tornillos.

## Registro de contrapartes al finalizar las pruebas de P1

Corte documental de la candidata 0.18.0, 22 de diciembre de 2026. La revisión de una ficha se indica cuando consta. Los códigos de producto sin fecha identifican la referencia consultada. En todos los casos faltan muestra y lote, cotas observadas e incertidumbre, fabricación, orientación, acceso y contacto reales, fotos y resultado por unidad. Los ensayos digitales de [P1-M](ETAPA-P1-12.md) cubren modelos nominales.

| Referencia y fuente | Qué queda por contrastar con una muestra | Estado |
|---|---|---|
| NOVOFLEX N=MOUNT XQ y N=PLATE NPL 1, referencias P0 anteriores | Ensayos separados de Raíl y Mordaza, recorrido y seguros | Sin ensayo físico |
| Bushnell Engage SENDX2680A, manual 5LIM p. 4 | Cada uno de los dos raíles y su entorno, incluido el acceso del mando | Sin ensayo físico |
| [RAM-B-347U y HellermannTyton T50R](FIJACIONES.md) | Centros, acceso, cinta y su recorrido a través del paso | Sin ensayo físico |
| [Serie corta CNC Kitchen M3–M5, DIN 912 e ISO 10642](CATALOGO.md) | Alojamiento, inserción, cabeza y fondos tras fabricar | Sin ensayo físico |
| [M3 × 30 de rosca completa y tuerca M3](ETAPA-P2-5a.md) | Medir cabeza, longitud y tuerca. Comprobar la llave, el acceso de extracción y el juego longitudinal en la ranura | Sin ensayo físico |
| [M4 × 30 y tuerca de la Mordaza](MORDAZA.md) y [tope desmontable](ETAPA-P1-4.md) | Montaje y extracción de cada cierre. Las secciones ideales de ranura Weaver solo sirven de controles digitales | Sin ensayo físico |
| [3M 5952F de 12 mm y supermagnete S-10-03-N](FIJACIONES-DE-CARA.md) | Espesor, apoyo, profundidad, orientación y holgura de los rebajes. Se desconocen adhesión y retención reales | Sin ensayo físico |
| [ARRI Interfaces 2023-05 y SmallRig 2174](FIJACIONES-DE-CARA.md) | Mecanizado posterior del piloto de ⅜-16 UNC, tolerancias de pasadores y apoyo | Sin ensayo físico |
| [Manfrotto MVT535AQ y SmallRig 1052](ETAPA-P1-7.md) | Sección y accesibilidad reales, contacto de los dos asientos y elección de la longitud de los dos M4 según el montaje | Sin ensayo físico |
| [Ganter DIN 466 M4 e INDEX DIN 933 M4](ACCIONAMIENTOS.md) | Giro manual, rosca útil, una vuelta de aflojamiento y retirada del tornillo | Sin ensayo físico |
| [GN 927-44-M4-A-B, ficha 12/2025, y arandela Würth 041104 16](ACCIONAMIENTOS.md) | Barrido real, apoyo, vuelo y ajuste de leva sobre el dispositivo previsto | Sin ensayo físico |

El pomo GN 7336 quedó como candidato estudiado por su rango de roscas. La opción aprobada usa DIN 466 M4. Tampoco se ha probado la resistencia, la vida útil ni la compatibilidad universal de ningún conjunto.

## Datos necesarios antes de activar cada geometría

**Actualización de la etapa 4.** La [ficha de la Mordaza](MORDAZA.md) registra el cierre compartido aceptado, el catálogo de los dos herrajes, las hipótesis de las reservas y el alcance de las probetas Weaver. Los [resultados digitales](ETAPA-4.md) no sustituyen el cotejo de las contrapartes civiles.

**Actualización de la etapa 2.** La [ficha del primer Raíl](RAIL.md) y el [informe de comprobaciones](ETAPA-2.md) actualizan R-01 a R-04 para el primer modelo digital sin fijaciones. La tabla conserva el punto de partida de la etapa 0. Siguen pendientes la comprobación metrológica y las pruebas con las referencias civiles.

| Bloque | Dato o regla | Procedencia y estado |
|---|---|---|
| Prueba técnica de la etapa 1 | Placa y vaciado de referencia, límites de error digital y casos de control | Definidos en [Aceptación](ACEPTACION.md). Disponibles para la prueba sintética. |
| R-01 · sección | Anchuras de referencia, relación entre caras, alturas, ángulos, planos, radios y controles geométricos | Figura 1 corregida y apartados 4.1 y 5.1. Fuente identificada. Exigir revisión de la transcripción y de los planos de medida antes de aceptar el perfil digital. |
| R-02 · ranuras | Cota básica entre centros, anchura, profundidad y control de posición | Figura 2 y apartado 5.2. Fuente identificada. Separar nominales de tolerancias. La elección de margen del cuerpo sigue siendo una propuesta de producto. |
| R-03 y R-04 · extremos y base | Longitudes admisibles, espesor, anchura y zonas de transición compatibles con el perfil | Pendientes de definición sobre el modelo nominal. No atribuir a la norma dimensiones de adaptación elegidas por el generador. |
| M-01 a M-04 · cuerpo y cierre | Límites de división, espacio de ajuste, envolvente del herraje y posición montada | Pendientes de contrastar con herrajes documentados y muestras civiles. No deducir una Mordaza comercial completa invirtiendo el perfil del Raíl. |
| F-02 a F-05 · fijaciones | Pasos, asientos y patrones admisibles en cada cara | Verificar por tipo y referencia. No habilitar entradas sin una fuente válida. |
| V-05 y V-06 · acabado y ajuste | Zonas protegidas, signo, alcance y valor recuperable del ajuste | Distinguir los límites de la interfaz de la corrección por fabricación. No hay un valor físico aprobado. |

## Criterios de verificación

1. **Control documental.** Para cada característica registrar fuente, revisión, figura, unidades originales, referencia de medida y sentido de tolerancia. Revisar por separado la transcripción y la aplicación al modelo. Mantener el valor de cálculo separado de la cadena localizada que muestra el formulario.
2. **Control geométrico.** Establecer los planos de inspección, contactos previstos, espacio reservado, accesos, continuidad de la base y colisiones. Comprobar valores nominales y combinaciones extremas admisibles. No reducir los controles geométricos de posición, planitud o referencia a una lista de anchuras. El chaflán automático queda restringido a zonas permitidas.
3. **Control digital independiente.** Verificar el sólido y volver a medir el STL en mm fuera del generador. Separar precisión numérica, discretización geométrica, holgura de diseño y variación física. Una pasada favorable del motor no sustituye la lectura del archivo exportado.
4. **Control físico civil.** Registrar ejemplar y revisión, proceso, material, orientación, instrumento e incertidumbre. Comparar Raíl generado con mordaza comercial, Mordaza generada con raíl comercial y, por separado, las dos piezas generadas. Comprobar si existen obstáculos externos o limitaciones de colocación. No inferir resistencia, seguridad o durabilidad.
5. **Resultado limitado a la evidencia.** Distinguir pendiente, conforme en la característica medida, fuera de intervalo e inconcluso. Para una cota acotada, exigir que el intervalo de medida con su incertidumbre quede dentro de los límites para darla por conforme. Si el intervalo cruza el límite, registrar inconcluso. Los controles geométricos se evalúan según su definición propia.

### Registro mínimo para cada comprobación

| Campo | Contenido que debe acompañar al resultado |
|---|---|
| Identificación | Fecha, versión de cálculo, revisión de referencia, identificador de muestra y posición inspeccionada. |
| Objeto de comparación | Pieza generada, contraparte comercial, característica, fuente y referencia de medida. |
| Resultado digital | Nominal, intervalo o criterio, sólido, lectura del STL, desviación y lector empleado. |
| Resultado físico | Proceso e instrumento, valores observados, incertidumbre, incidencias y evidencia. |
| Conclusión | Estado, alcance exacto de la afirmación, fecha y motivo de repetición si procede. |

La meta es maximizar la interoperabilidad con los dispositivos civiles que usan esta interfaz. Solo se atribuirá compatibilidad a configuraciones y contrapartes ensayadas en condiciones documentadas. La coincidencia entre dos piezas propias puede ocultar un error común del generador.
