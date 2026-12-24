# Casos de aceptación de Picatinny

La [repetición P1-M de los catorce casos y de P1-A a P1-L](ETAPA-P1-12.md) documenta la candidata local 0.18.0, las muestras, las incidencias, los límites y la reversión. Los casos siguientes conservan la referencia histórica de P0.

Las cifras de ensayo de esta página son datos sintéticos para probar reglas de software. No fijan márgenes de fabricación, tolerancias funcionales ni cotas de una interfaz comercial. Cada ejecución debe identificar su revisión y entorno.

## Comprobaciones previas de la etapa 0

| Comprobación | Resultado del 18 de diciembre de 2026 |
|---|---|
| Lectura de los adjuntos | Dos dibujos SVG y un GIF inspeccionados. Huellas en [Referencias](REFERENCIAS.md). |
| Documento y cambio | Contrastadas las figuras originales y la página 4 corregida. La fuente utiliza pulgadas. Se comprobó la diferencia entre la conversión exacta y el paso redondeado del esquema métrico. |
| Candidatos civiles | Se ha identificado una contraparte independiente para cada componente y una segunda placa fotográfica. Sin ensayos de acoplamiento. |
| Web de referencia | Revisada la página de Killflash en producción con sus métricas desactivadas. Confirmados selector ES/EN, explicación por campos, visor, descarga y apoyo por Ko-fi. |
| Revisión de documentos | Se verificaron las cinco huellas originales, los enlaces locales y la correspondencia de los catorce identificadores AC con el maestro. |
| Control aritmético | Se contrastaron los siete casos de longitud por enumeración de cantidades admisibles y se recalcularon el área, el volumen y la superficie de la placa sintética. Son resultados de referencia previos al ensayo del motor. |

## R-02 · Ejemplos resueltos antes de programar

Usar en esta tabla **B = 12 mm y P = 10 mm**, valores ficticios y deliberadamente distintos. La longitud mínima para n ranuras es B + (n − 1) × P. Las terminaciones no intervienen en esta relación.

| Entrada en mm | Cantidad prevista | Sobrante por lado en mm |
|---|---|---|
| 11,999 | Error | No generar |
| 12 | 1 | 0 |
| 21,999 | 1 | 4,9995 |
| 22 | 2 | 0 |
| 22,001 | 2 | 0,0005 |
| 27 | 2 | 2,5 |
| 32 | 3 | 0 |

Al reintroducir 2 en el caso de 27 mm se conservan los 27 mm. Al cambiar a 3, el nuevo cuerpo mide 32 mm. Con terminaciones sintéticas de 2 y 5 mm el total sería 39 mm. El cambio de una terminación conserva el número de ranuras y el cuerpo. Repetir con los nueve pares de terminaciones admitidas.

Comprobar por separado el rechazo de cantidades cero, negativas, fraccionarias o excesivas, entradas transitorias, coma o punto según idioma y recarga sin deriva. La prueba de conversión de unidades debe comparar primero la cota básica fuente con su representación decimal exacta, antes de cualquier redondeo visible.

## Etapa 1 · Prueba técnica

Los [resultados observados y los comandos de reproducción](ETAPA-1.md) se mantienen separados de estos valores de referencia.

Usar una placa rectangular sintética de 40 × 24 × 4 mm con un vaciado rectangular pasante centrado de 8 × 6 mm. Ningún dato de este ejemplo se utilizará como plantilla dimensional de Raíl o Mordaza.

- Referencia independiente del motor. El área neta de cada cara principal será 912 mm². El volumen esperado será 3 648 mm³ y la superficie exterior total, incluidas las paredes interiores del paso, 2 448 mm².
- Esperar un solo sólido conectado y cerrado, orientado hacia el exterior, con un paso; característica de Euler de la superficie igual a 0. No exigir un recuento fijo de triángulos.
- Ensayar el corte que atraviesa la pieza y el de caras terminales coincidentes. Contrastar ambos con las mismas referencias. Un corte que divide la placa en dos partes debe impedir presentarla como una sola pieza física.
- Presupuesto numérico provisional limitado a esta prueba plana con coordenadas enteras en mm. Exigir desviaciones absolutas máximas de 0,00001 mm por cota, 0,001 mm² de área y 0,001 mm³ de volumen en motor y lectura del STL. Estos umbrales de regresión no son una holgura de montaje.
- Medir la carga inicial, el tiempo de nuevas revisiones y el consumo de memoria. Registrar entorno y número de repeticiones. Verificar la liberación de recursos tras errores y la cancelación de cálculos obsoletos. No seleccionar un dispositivo objetivo ni prometer rendimiento antes de disponer de datos.
- Compilar y servir desde la subruta prevista. Confirmar que el worker y WASM cargan, que el visor recibe la revisión correcta y que las descargas se bloquean al fallar o editar. Los resultados de la prueba técnica no cierran los criterios de producto.

## Etapa 2 · Condiciones previas al ensayo

Se ensayará un Raíl civil sin fijaciones. Se ha aceptado reservar un paso por ranura, situar una base mínima del ancho del cuello o ampliar por los lados, prolongar el perfil sin ranurar en los extremos libres y añadir un resalte superior en los extremos con tope. La base cubre solo la longitud del cuerpo. Se ensayarán los nueve pares, con longitudes distintas en ambos lados, y las tres distribuciones de base, mínima, ampliada simétrica y ampliada independiente.

Para AC-02 se compararán con aritmética entera los siete casos sintéticos anteriores y los umbrales de la referencia real con un incremento de 0,0001 mm. La cantidad y la conservación del sobrante deben ser exactas. Para AC-03 se medirán secciones alejadas de las transiciones, en una cresta y en el fondo de una ranura, antes y después de cambiar la base. Se incluirán casos con una extensión lateral nula. Las fijaciones se incorporan en la etapa 3.

Para la malla y la relectura de AC-11 se fija una desviación máxima de 0,0001 mm por coordenada y 0,0002 mm por distancia entre dos coordenadas. El volumen se contrastará con el área analítica de la sección por longitud, descontando los cortes y añadiendo base y topes. Se admite el mayor de 0,001 mm³ y 0,001 % del volumen. Exigir un sólido cerrado, orientado y conectado, sin caras degeneradas y con característica de Euler 2. Son presupuestos digitales para la conversión a coordenadas de 32 bits.

Para AC-01 y AC-12 se descargarán y volverán a abrir el STL y la definición local de un único Raíl. Recuperar la entrada que gobierna la longitud, ambos extremos, los ajustes de base y un borrador en conflicto. Rechazar archivos truncados, ajenos, sobredimensionados o con revisiones desconocidas sin reemplazar el trabajo activo. Mantener el bloqueo de la geometría hasta confirmar la revisión vigente.

Los [resultados y límites de la etapa 2](ETAPA-2.md) se registran por separado.

## Etapa 3 · Condiciones previas al ensayo

1. AC-05 parcial. Comparar los cuatro centros de RAM-B-347U en los dos sentidos con cuatro pasantes independientes. Combinar pasantes M3, M4 y M5 con pasos rectangulares de cinta. Comprobar invasión del perfil, borde, reserva de cabeza y cruces entre los dos tipos de corte, incluso con un solo lateral disponible. No ampliar la base.
2. AC-06 a AC-08. Editar y conservar centros, orientaciones, altas, bajas e identidades en dos bloques. Cambiar una dimensión admisible y después estrechar la base hasta provocar dos errores. Cancelar, regenerar con éxito y comparar con una generación limpia sobre las mismas reservas. Si falla, exigir igualdad del original completo. Probar también el desacuerdo entre cantidad e inventario.
3. AC-09 y AC-12. Recuperar por JSON las tres situaciones (automática, personalizada y en conflicto). Probar dos correcciones sucesivas, un aviso sin error, revisiones obsoletas, fallo técnico y edición inmediatamente anterior a la descarga. Conservar lectura y escritura v1 para el Raíl sin bloques. Rechazar identidades ambiguas y revisiones desconocidas.
4. AC-11 parcial. Releer los STL con un lector independiente y aplicar los límites de coordenadas, distancias y volumen de la etapa 2. Para N pasos completos exigir una sola superficie cerrada orientada, sin degeneraciones, con Euler 2 − 2N. Contrastar centros y secciones de entrada y salida. Cada círculo se inscribe con 128 lados y flecha inferior a 0,001 mm en este catálogo. El volumen de control descuenta los polígonos y rectángulos reales en todo el espesor. Ningún presupuesto digital representa holgura de montaje.

Los [resultados y límites de la etapa 3](ETAPA-3.md) recogen el primer caso mixto de AC-05 y las pruebas de AC-06 a AC-09 para el Raíl.

## Etapa 4 · Condiciones previas al ensayo

- AC-01 y AC-04. Comparar Raíl solo, Mordaza sola y ambos. Exigir exactamente dos mitades continuas al desplazar la división en ambos sentidos. Probar los dos límites, valores a 0,0001 mm dentro y fuera y combinaciones imposibles de longitud, anchura y altura. Verificar los contactos previstos, la separación entre mitades, la ausencia de intersecciones de volumen y las reservas de cierre y acceso exterior.
- Montaje nominal. Comparar la posición resultante con la enumeración independiente de posiciones admisibles. Incluir empate, posición central, terminaciones distintas, fijaciones de la base y ausencia de posición. Comprobar el paso del elemento comercial, la ubicación longitudinal y la separación respecto a la base. No inferir del modelo una compatibilidad física.
- AC-09 y AC-10. Mantener un único lienzo al navegar por los tres contextos. Seleccionar en la lista y en la escena. Probar giro, desplazamiento, zoom, centrado, ocultación completa, recuperación, aislamiento y edición en vista individual y montada. Una pieza oculta con error, un cálculo pendiente o un fallo técnico bloquean todas las descargas geométricas. La vista no altera los archivos.
- AC-11. Releer por separado cada STL y cada ZIP. Verificar nombres, CRC, mm, inventario de dos o tres piezas independientes e igualdad binaria con cada descarga individual de la misma revisión. Exigir una sola superficie cerrada y orientada por STL, sin degeneraciones ni duplicados. Para cotas y volúmenes mantener los presupuestos digitales de la etapa 2. Contrastar secciones y posición de ambas mitades con un lector independiente.
- AC-12 parcial. Probar la recarga de las dos nuevas composiciones y del borrador conflictivo sin perder los ajustes del Raíl. Conservar la lectura de las versiones 1 y 2 y rechazar un conjunto vacío, duplicado o con referencias desconocidas.

### Casos de referencia de M-04 y Weaver antes del ensayo

Se aprueba un único M4 × 30 transversal compartido, cabeza cilíndrica y tuerca hexagonal encajada contra el giro. Se ensayará con un eje a Z = +0,75 mm, un pasante de 4,5 mm y un vástago nominal de 4 mm. La envolvente de prueba de radio 2,25 mm incluye el juego radial completo del vástago dentro del pasante nominal. Exigir espacio para esa envolvente, y penetración bajo Z = 0 incluso con el desplazamiento vertical máximo. Una ranura ideal rectangular de 4,572 × 2 mm y un fondo semicircular de radio 2,286 mm deben admitirla. Una ranura de 3,5 mm de ancho, una de 1 mm de profundidad y una semicircular de radio 1,75 mm deben fallar. Son probetas digitales, sin atribuir a Weaver una profundidad, un paso o un perfil comunes.

Se usará un hueco de división de 0,6 mm. Reservar 1 mm de plano de apoyo a cada lado del hueco sobre el ancho superior de 16,1544 mm, con límite de desplazamiento de ±6,7772 mm. En el caso inicial de seis ranuras y cuerpo de Mordaza de 24 mm se espera X = −5,0038 mm. Con cinco ranuras, X = 0. Con una sola ranura sin extensiones, el cuerpo de 24 mm carece de posición admisible.

Los [resultados observados y los límites de la etapa 4](ETAPA-4.md) se documentan aparte.

## Etapa 5 · Condiciones previas al ensayo

- AC-05. En las alas del Raíl y en los laterales de la Mordaza probar pasante, oblongo en dos orientaciones, avellanado a 90°, cabeza cilíndrica, tuerca cautiva con entrada lateral reemplazable, inserto corto, brida, cinta o correa y patrón AMPS. Para cada familia probar un caso positivo y otro que invada una reserva. Contrastar el acceso lateral de la tuerca hasta el borde y rechazar un obstáculo en ese recorrido. Comprobar profundidades y ausencia de perforación de fondo en los insertos.
- AC-06 a AC-09. Editar las dos piezas, provocar conflictos a la vez, corregir por etapas y regenerar un único bloque. Cancelar o fracasar debe conservar los ajustes. Verificar el bloqueo global de los archivos geométricos y la conservación del cierre.
- AC-11 y AC-14. Mantener los presupuestos digitales anteriores. Aplicar una sola vez la corrección total entre −0,20 y +0,40 mm a los pasos circulares de fijación y al ancho de los oblongos. Comparar ambos límites, 0,0001 mm fuera, cero explícito y retorno al predeterminado. Contrastar los chaflanes automáticos de 0,3 mm a 45° con el modelo anterior. Proteger contactos, cierre, asientos y ranuras. Releer los STL y ZIP por separado.
- AC-12. Probar carga de revisiones anteriores, guardado y carga de configuraciones automáticas, personalizadas y conflictivas, copia independiente, cancelación y restauración global. Comprobar que los archivos defectuosos no sustituyen el diseño abierto.

Se detallan los [resultados de la etapa 5](ETAPA-5.md) y el [catálogo con las referencias utilizadas](CATALOGO.md).

## Matriz de aceptación de producto

La placa de la etapa 1 aporta evidencia parcial sobre validación, visor y descargas. El primer Raíl cubre AC-02 y los recorridos individuales de AC-01, AC-03, AC-11 y AC-12 sin fijaciones. Para cada criterio se registrarán entrada, versiones, resultado esperado y obtenido, evidencia, limitaciones y estado.

| ID | Comprobación decisiva |
|---|---|
| AC-01 | Abrir sin cuenta. Crear y descargar Raíl, Mordaza y ambos como tres casos independientes. Rechazar instancias extra. |
| AC-02 | Aplicar los casos de umbral en ambos sentidos, extremos independientes y longitud total. |
| AC-03 | Cambiar base mínima y ampliada y ajustar lados sin alterar el perfil ni borrar fijaciones. |
| AC-04 | Desplazar la división de la Mordaza continua sin cambiar de tipología. Probar ambos lados y los límites. |
| AC-05 | Sin fijaciones, con cada variante básica y con familias compatibles. Comparar un patrón simple documentado con sus elementos y probar una invasión de reserva. |
| AC-06 | Personalizar posición, orientación, alta y baja. Cambiar una medida compatible. Comparar datos individuales e identificadores. |
| AC-07 | Provocar dos conflictos, conservar ambos y cancelar una regeneración. Ningún dato se pierde y el JSON de borrador sigue disponible. |
| AC-08 | Regenerar un solo patrón desde los generales actuales y compararlo con la generación limpia. El otro patrón y el cierre permanecen idénticos. Si no cabe, conservar el original. |
| AC-09 | Corregir los errores de uno en uno. Mantener el bloqueo de todos los STL y ZIP hasta validar la última revisión. Probar aviso aislado y respuesta obsoleta. |
| AC-10 | Tres pestañas, un visor. Probar giro, desplazamiento, zoom, centrado, selección, ocultación, recuperación, aislamiento y conjunto, sin modificar los archivos. |
| AC-11 | Releer cada STL y el ZIP por medios independientes. Comprobar inventario, nombres, CRC, mm, conectividad, orientación, degeneraciones, volumen y cotas. |
| AC-12 | Descargar, crear proyecto nuevo, recargar, duplicar y restaurar. Recuperar ediciones y conflictos. Rechazar una revisión desconocida sin perder el trabajo activo. |
| AC-13 | Revisar tráfico con Umami desactivado, activado, bloqueado y sin ID. No enviar diseños ni parámetros en ningún caso. Ni cuentas ni persistencia en servidor. |
| AC-14 | Ajustar y recuperar el valor por defecto. Contrastar perfiles protegidos y separar ajuste, cálculo y fabricación. |

## Ampliaciones aprobadas sobre la evaluación

- **Idiomas.** Exigir paridad ES/EN en diccionarios, ayudas, errores y etiquetas accesibles. Alternar idioma conservando cámara, estado conflictivo, JSON normalizado y STL de la misma revisión. Probar almacenamiento local no disponible.
- **Umami.** Capturar solicitudes con un proyecto sintético reconocible. Probar el mismo dominio con otras rutas, especialmente Killflash. Rechazar métricas fuera de producción, en otras rutas, con señales de exclusión o sin identificador propio. Con métricas habilitadas validar el contenido permitido de todos los envíos y verificar que se excluyen la URL de origen, los campos, archivos y textos libres.
- **Ko-fi.** Verificar destino [alphawolves](https://ko-fi.com/alphawolves), enlace accesible en ambos idiomas, nueva pestaña sin acceso a la página de origen y ausencia de cargas de Ko-fi antes de pulsar. Confirmar el botón del repositorio al habilitar la función en GitHub. No se realizará un pago como parte del ensayo.
- **Publicación.** En una sesión limpia acceder a la raíz del proyecto y a sus recursos en la subruta de Pages. Repetir la carga tras una nueva compilación y comprobar el comportamiento sin red de métricas. La URL prevista no constituye evidencia de despliegue.
