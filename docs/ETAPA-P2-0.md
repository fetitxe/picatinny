# P2.0 · Casos civiles y referencia de prueba

**P2-A · 22 de diciembre de 2026 · Picatinny 0.18.0, revisión [e9c34af](https://github.com/fetitxe/picatinny/tree/e9c34afde0fd324ab2613eead22fb31ad8aa6d0a).** Resultado digital favorable para avanzar por partes. Hay una incidencia de lectura por ruta en WebKit automatizado sobre Windows. Se ha aislado del editor y se registra en el §7.

**Entrega de estudio.** Se han realizado pruebas de regresión, mediciones y experimentos fuera del producto. La aplicación publicada mantiene su comportamiento de P1. No se han activado los cambios de JSON, los nuevos controles ni las nuevas geometrías. Umami continúa pendiente. Las fotos y los archivos de laboratorio permanecen fuera del sitio.

## 1. Qué se propone hacer primero

Los cambios pedidos afectan a los mismos datos. Un tornillo necesita una pieza, una cara, una forma de entrada y una zona útil. En P1 el nombre de la opción sirve también para identificar el bloque. Fusionar opciones sin cambiar esa identidad podría perder una de las dos distribuciones. Recomiendo adoptar primero el archivo único, con identificadores de bloque independientes, y después exponer la nueva selección.

| Orden propuesto | Corrección o estudio recibido | Condición de salida |
|---|---|---|
| P2.1a · E-02, V-02–04 | Migrar todos los diseños a la definición vigente. | Cargar v1–v11, proyectos y bibliotecas. Guardar solo la última definición. Ningún cambio geométrico derivado de abrir un archivo anterior. |
| P2.1b · R-04–05, F-01–05, UI-04 | Unificar familias y condicionar las opciones a la base y la cara. | Conservar varios bloques de la misma familia sin mezclarlos. Deshabilitar altas incompatibles y permitir corregir lo que ya existe. |
| P2.1c · R-01–05, V-04 | Perforar en el eje del Raíl sin base extendida. | Verificar todo el corte, el asiento, el montaje y las ranuras utilizables. Ninguna ampliación automática. |
| P2.1d · R-04, R-05 | Añadir orejetas a la base ampliada como ya preveía P2.1. | Superar los casos de apoyo, borde y accesos del §4 en malla y STEP. |
| P2.1e · R-03, §6, V-05 | Evolucionar la forma de los extremos según las imágenes y referencias civiles. | Mantener por lado su función, posición y longitud. Contrastar el acceso, la retención geométrica y los topes desmontables por separado. |
| P2.5a/b · M-01–04, M-06 | Estudiar M3 y varios tornillos, en especial para zonas segmentadas. | Resolver la localización, comprobar trayectoria y sustituibilidad de cada cierre y cruzar sus reservas con el objeto. |
| P2.6a · M-03, M-05, F-02 | Permitir fijaciones del objeto sobre el cuerpo central tripartido. | Probar centro y laterales en continua y segmentada, pérdida de cara, reasignación y exportación. |
| P2.6b · M-03, V-04–05 | Estudiar ahorro de material. | Medir el beneficio frente al cuerpo actual y comprobar todas las reservas antes y después de vaciar. |

Este orden conserva las demás etapas del plan. La numeración interna es una propuesta para revisar cada cambio de forma independiente. La fijación central de la Mordaza puede adelantarse tras P2.1b si se ensaya primero con el cierre vigente y se repite al incorporar los cierres nuevos.

## 2. Archivo único y familias

### Un lector histórico y un único formato de salida

**Decisión del responsable.** Toda definición de pieza se convierte siempre a la versión vigente. Las antiguas se admiten como entrada. El usuario nunca elige guardar en un formato anterior. La regla se aplica a proyecto, ejemplos, duplicados, borradores representables, biblioteca completa y descargas individuales. El editor no reescribe los archivos originales del disco.

El [lector de P1](../src/project.js) admite once esquemas. V11 requiere un mando de Mordaza y una definición interna anterior. Un Raíl independiente carece de ese mando. Poner 11 en la cabecera de un Raíl o envolverlo en opciones ficticias produciría un archivo inválido o cambiaría la pieza.

**Propuesta para P2.1a.** Introducir v12 con una sola cabecera de producto, unidad, referencia, reglas y catálogo, seguida de Raíl, Mordaza y peticiones auxiliares cuando existan. Las opciones de cada cuerpo se guardan dentro del mismo. Evitar cualquier subproyecto de versión histórica y evitar la cascada de envoltorios v5–v11. La revisión de la colección es independiente de la de los proyectos que contiene. Mantener el contenedor existente si se conserva el contrato de metadatos y actualizar su esquema y validación de entradas.

1. Validar la versión de entrada antes de normalizar. Trabajar en una copia completa, sin recalcular posiciones automáticas guardadas ni descartar los elementos dados de baja. Conservar el orden de bloques y las referencias pendientes incluso en conflicto.
2. Separar ausencia de acabado histórico y ajuste de valor cero. En [operaciones](../src/operations.js), la mera presencia de la clave de ajuste puede activar un acabado. Convertir esa diferencia a un estado explícito. Preservar división, coordenadas, zonas, orejetas, control, datos temporalmente desactivados y tipo de extremo anterior.
3. Volver a validar el resultado completo y su tamaño final en UTF-8. Rechazar de forma atómica entradas desconocidas, mixtas incompletas o incompatibles, con el índice de biblioteca implicado. Conservar el borrador activo si falla. Ensayar el límite de 64 KiB, 100 entradas y 1 MiB. Si la conversión amplía un proyecto válido más allá del máximo, documentar el caso y resolver el presupuesto antes de publicar. Nunca truncar.
4. Eliminar acciones de descargar una revisión anterior o recuperar una copia de formato antiguo. Mantener deshacer cambios de contenido y cancelar sustituciones. La reversión del sitio a P1 no convierte hacia atrás los documentos ya descargados. Explicarlo en ambos idiomas.

**Medición.** [Ensayo de contratos](../experiments/p2-0/contracts.mjs) sobre once entradas históricas, seis casos adicionales y una colección. Se probaron un grupo mixto de seis variantes, una baja, una cara pendiente, datos inactivos, conflicto con tope y Mordaza independiente. Los 17 conservaron sus datos y errores en una representación intermedia plana de laboratorio, incluidos tres conflictos. En los 14 válidos se compararon también las huellas de exportación. La prueba del tope bloqueó la generación y la exportación, recuperó el borrador y restauró el ZIP original de siete piezas al corregir el extremo. Esta prueba pequeña demuestra conservación de información en la muestra. Falta implementar y validar el esquema público v12 y sus límites completos.

### Selección propuesta

| Familia en el editor | Parámetros que sí cambian | Datos que se mantienen independientes |
|---|---|---|
| Tornillería | Diámetro, paso circular u oblongo y asiento compatible, sencillo, avellanado a 90° o cilíndrico. Tuerca lateral o inserto ciego donde proceda. | El patrón AMPS organiza cuatro puntos. Las reglas de profundidad, extracción y acceso corresponden a cada variante. Un inserto ciego no se convierte en pasante por agruparlo. |
| Paso de cinta | Perfil rectangular. Preajustes de brida T50R y de correa o cinta personalizable. Largo, ancho y ángulo. | Conservar 5,2 × 1,8 mm y 13 × 2 mm como valores iniciales respectivos. La restricción de paso para la T50R queda vinculada a esa referencia. |
| Alojamientos de cara | Rebaje de cinta adhesiva, alojamiento de imán y preparación ARRI. | La cinta adhesiva requiere un fondo. Sigue diferenciada de una correa que atraviesa la pieza. ARRI conserva la advertencia de mecanizado. |

Permitir varios bloques identificables dentro de una familia. Una migración que contenga Bridas y Correas genera dos bloques del mismo tipo con sus propios tamaños y centros. Misma regla para un pasante y un avellanado. El identificador de un punto debe incluir su bloque porque varios pueden usar `p1`. Reasignar referencias pendientes con esa correspondencia. Regenerar sustituye solo el bloque confirmado. El ensayo conserva orden e identidades dentro de la conversión. Faltan las pruebas de edición, reordenación y eliminación en la interfaz.

### Disponibilidad por base

Al añadir se distinguen tres estados. Una variante incompatible queda deshabilitada con su motivo. Una que necesita modificar una cota ofrece el dato que falta. Si solo falla la búsqueda automática acotada, se conserva la posibilidad de corregir posiciones manualmente. Al cambiar de base, un bloque incompatible existente sigue visible y editable en conflicto. No trasladar un punto de un ala a Y = 0 ni activar otra base por cuenta del usuario.

| Base | Perforación de eje | Fijaciones laterales y pasos | Alojamientos de cara |
|---|---|---|---|
| Mínima plana | Prioritaria. Y = 0 y posición X validada. | Deshabilitar las que requieran alas. Sin AMPS transversal. | Según huella y fondo real. |
| Ampliada plana | Conservar inicialmente el comportamiento lateral de P1. Evaluar el eje aquí solo si se pide. | Solo sobre material continuo adecuado. Comprobar anchura independiente por lado. | Admitir si cabe toda la reserva y se conserva fondo. |
| Orejetas | Inicio en las orejetas. El uso simultáneo del eje requiere verificar el montaje. | Según contorno local y salida. Una base con orejetas sobre franja ampliada también puede usar la franja. | Comprobar el apoyo repartido y las esquinas entrantes. |
| Asiento curvo mínimo | Reservar el asiento. | Sin ala suficiente, deshabilitar. | Solo en cara plana libre si existe. |
| Asiento curvo con alas | Mantener libre el contacto con el tubo. | Verificar alas, contraparte, dos tornillos, paso de la cinta y acceso. | Excluir el arco y las interferencias con el tubo. |

En P1 se sondearon **60 combinaciones** de cinco bases por doce opciones, una opción cada vez. Con las dimensiones de partida, el reparto automático permitió 1 de 12 en la mínima, 7 de 12 en orejetas y 0 de 12 en asiento mínimo. En una ampliada de 104 mm, espesor 17 mm y 24 ranuras, permitió 12 de 12 en plano y 11 de 12 con tubo. Son resultados de esas muestras. La interfaz futura debe decidir por reglas y parámetros, sin fijar una lista universal a partir de esos conteos.

## 3. Imágenes, extremos y eje del Raíl

### Lectura de las referencias

- **picatinny_extremos_para_tope.jpg**. En las cinco longitudes se distingue un frente compacto, ancho y redondeado en planta. De perfil se aprecia una cara inclinada que sube desde un borde inferior hasta un pequeño plano superior. El extremo opuesto es corto. Dos aberturas circulares interrumpen la zona ranurada en el eje. El esquema sugiere un giro, pero no identifica el anclaje. Ni el rótulo de ranuras ni la silueta permiten deducir cuántas posiciones quedan disponibles o si el frente sobresale lo suficiente para detener la Mordaza.
- **picatinny_extremos_suavizados.jpg**. Un extremo termina cerca de una cabeza y el otro se prolonga en una punta baja. Los lados parecen casi rectos y convergentes, con transiciones cortas y una punta estrecha truncada de esquinas suaves. La cavidad superior parece tener fondo, pared posterior y borde perimetral. Su función y profundidad son desconocidas. Conviene estudiar el exterior macizo primero y valorar el vaciado aparte. Las dos cabezas circulares con hexágono interior ocupan parte del ancho de las ranuras. La foto no revela la cara inferior de las cabezas, el tipo de asiento o su altura exacta.

Los dos archivos originales se revisaron localmente. Se excluyen del repositorio y de la distribución. No se han extraído cotas de píxeles.

### Contraste con fuentes civiles

En fotografía, [SmallRig BUN2484](https://www.smallrig.com/smallrig-low-profile-nato-rail-90mm-bun2484.html) distingue tornillos de montaje y pasadores en los extremos. La [guía de placas de Really Right Stuff](https://kb.reallyrightstuff.com/knowledge/camera-plate-manuals) diferencia el tornillo de fijación y el de tope, y pide comprobar el acceso a los mandos. En astronomía, [ADM VDUP-TAK](https://admaccessories.com/product/v-series-universal-dovetail-bar-for-takahashi/) describe en su ficha indexada taladros con asiento cilíndrico para una placa de telescopio. Son precedentes de funciones separadas en otras interfaces. Sus perfiles, roscas y tolerancias no se trasladan a Picatinny.

La [guía de diseño CNC de Protolabs](https://www.protolabs.com/resources/design-for-machining-toolkit/) explica la influencia de radios, acceso a las herramientas y chaflanes en el mecanizado. Propongo resolver el contorno en planta con planos y arcos, manteniendo el acabado menor donde sea compatible. Esto evita introducir un editor de redondeos por arista o un vaciado profundo sin necesidad. Continúa vigente la [referencia del producto](REFERENCIAS.md).

### Tres contornos en planta

Se probaron prolongaciones libres de 2, 5 y 10 mm en ambos lados con el mismo Raíl base. Se conservaron los centros de ranura. La prueba [de geometría](../experiments/p2-0/geometry.mjs) aplica herramientas de corte a mallas de P1 en memoria.

| Contorno en planta | Observación | Recomendación |
|---|---|---|
| Dos esquinas circulares | Se mantiene parte del frente recto y se elimina poca envolvente. | Candidato compacto, especialmente para proteger una cara de tope. Requiere comprobar la cara real con la Mordaza. |
| Estrechamiento recto | Sencillo, con un cambio brusco de dirección en el arranque. | Primera opción para estudiar el extremo libre de la segunda imagen, añadiendo caída en altura y suavizando las uniones. |
| Dos arcos tangentes por lado | Arranca paralelo al cuerpo y termina paralelo al extremo más estrecho. El cambio de curvatura se produce en la unión de arcos. | Alternativa de comparación. La perspectiva de la segunda foto no justifica dar prioridad a esta curva. |

Las **18 probetas** dieron una malla cerrada y conectada. Las herramientas no invadieron el volumen interior de control, que termina 0,001 mm antes del límite del cuerpo. Al comparar dos volúmenes recortados por separado se detectaron redondeos de hasta 0,000811 mm³. Se añadió la prueba directa de intersección igual a cero y se aplicó al volumen el presupuesto absoluto de P1 de 0,001 mm³. Los arcos del experimento son aproximaciones discretas.

### Altura y función de cada extremo

Las 18 probetas anteriores recortan en planta a toda altura. Faltaba comprobar qué ocurre al inclinar la cara exterior. El [ensayo complementario](../experiments/p2-0/photo-review.mjs) compara la sección original, una rampa exterior y la misma rampa con estrechamiento lateral. Se tomaron los valores iniciales de P1 de 5 mm de prolongación y 2 mm de resalte en «Con tope». Se conservaron los 2 mm interiores de prolongación y se recortaron los 3 mm restantes con planos de prueba. Estas medidas son controles de laboratorio.

Se situó el borde de la Mordaza a 1 mm antes del inicio de la prolongación y a 1 y 4 mm dentro de ella. Se comprobaron ambos lados, las cuatro variantes de Mordaza sin herrajes, dos funciones y tres geometrías. De las **144 posiciones estáticas**, 96 quedaron libres de intersección volumétrica dentro del umbral de 0,0001 mm³ y las 48 que invadían el resalte presentaron interferencia. A 1 mm se conservó el volumen de intersección original. A 4 mm se redujo al inclinar la cara, aunque siguió habiendo interferencia. La prueba distingue la función del resalte en P1. Quedan por comprobar el recorrido continuo, los redondeos y el montaje real.

**Recomendación por lado para P2.1e**

- **Sin extremo** conserva el corte actual y el acceso del tope desmontable.
- **Con tope** toma de la primera foto el frente compacto y la pendiente exterior. Mantener la cara interior de retención y su altura. Redondear el contorno externo solo donde quede material suficiente. Recortar una prolongación libre por sí solo no crea una barrera para una Mordaza que ya puede pasar.
- **Libre** conserva la recta histórica y permite estudiar la forma alargada de la segunda foto. Empezar por laterales convergentes, descenso superior y punta truncada con enlaces redondeados. Exigir paso libre en toda la trayectoria. Si falta longitud, informar del conflicto sin alargar la pieza.

El [posicionamiento actual](../src/assembly.js) considera toda la prolongación libre como apoyo. Descontar los tramos que pierdan la sección necesaria y comprobar las zonas de apoyo reales. Conservar las ranuras, los extremos guardados, las personalizaciones y el límite de la [base inferior](../src/rail-geometry.js) en el cuerpo. Copiar el borde inferior aparente de la primera foto podría prolongar la base e invadir el paso de los labios. Queda fuera de esta propuesta.

### Perforaciones en Y = 0

P1 reserva una franja alrededor del perfil y sus [cortes](../src/cuts.js) parten del plano de la base. El [control de malla](../src/rail-geometry.js) exige el área completa del fondo en cada ranura. Para el eje son necesarias una operación específica a través del cuerpo, una altura de asiento bien definida y una referencia de volumen que descuente solo el material existente. Retirar la prohibición de centro por sí sola daría resultados incorrectos.

Se compararon M3, M4 y M5, en ranura y entre ranuras, para asiento cilíndrico y avellanado. Cada una de las **12 combinaciones** compara entrada desde la cresta con el asiento trasladado al nivel del fondo de ranura. Se usaron los [diámetros del catálogo P1](CATALOGO.md). En los avellanados con eje en ranura, la sección de prueba a media altura del cono encontró aproximadamente 0 %, 13 % y 27 % de material en el disco de control. Esta medida detecta una interrupción, sin estimar área de contacto efectiva. Con el asiento más profundo hubo cobertura en las secciones probadas. En el caso cilíndrico la base del asiento ya encontraba material, pero la cabeza podría ocupar parte de la ranura.

**Propuesta.** Comenzar por alojamientos cilíndricos centrados M3 y M4 con control del borde, cabeza, fondo anular, herramienta y recorrido de montaje. El eje X se deduce dentro de estaciones admisibles y se puede corregir. Mostrar qué ranuras afecta cada reserva antes de aceptar una combinación. Una ranura afectada se excluye como localizador hasta verificar la coexistencia con el vástago, el tope y las zonas de apoyo. El caso M5 avellanado en la primera o última ranura de un cuerpo de pasos completos sin sobrante deja un radio de entrada de 5,7 mm frente a 5,0038 mm disponibles al borde. Debe quedar en conflicto. Nunca reducir diámetro o agrandar longitud silenciosamente.

### Dos fijaciones centrales y paso transversal

«En el centro» fija **Y = 0**. Las dos aberturas de cada imagen ocupan posiciones X diferentes. La perspectiva no fija su separación, simetría ni índice de ranura. La prueba coloca deliberadamente las cabezas en la primera y última ranura para comprobar el caso que coincide con las posiciones del [tope desmontable](../src/auxiliary.js). Con una sola ranura ambas posiciones coinciden y no forman un par.

Se probaron **12 configuraciones** con dos perforaciones sobre bases mínimas planas de 2, 5 y 13 ranuras, M3 y M4 con asiento cilíndrico y dos alturas de referencia. Se verificaron las mallas cortadas y **80 posiciones** del vástago transversal M4 y de su envolvente de paso, comunes a la Mordaza y al tope desmontable. Cada cabeza se representa mediante su cilindro exterior. Las medidas siguientes se deducen del catálogo y la geometría P1, con Z = 0 en las crestas.

| Plano de referencia del asiento | Cara superior de la cabeza | Al vástago en la misma ranura | A la envolvente de paso |
|---|---|---|---|
| Crestas | −0,2 mm | Solape de 1,05 mm | Solape de 1,30 mm |
| Fondo de ranura | −3,1972 mm | Separación de 1,9472 mm | Separación de 1,6972 mm |

El corte por sí solo dejó pasar ambas envolventes. Al añadir las dos cabezas altas aparecieron interferencias en 12 de las 80 posiciones, siempre en las ranuras ocupadas. En la probeta de dos ranuras con cabezas altas no quedaba paso transversal. Rebajar la cabeza despejó el paso en estas muestras, pero se retiró más material. Aún hay que verificar el asiento, el apoyo restante, los accesos y la localización antes de admitir la combinación.

En P2.1c mostrar por separado el número de ranuras del cuerpo y las posiciones admisibles para cada cierre o tope. Calcularlas con el conjunto real, sin restar siempre dos ni recolocar una fijación manual. Comparar montaje y extracción con y sin tornillos, cortes entre ranuras, sobrante, herramienta y ausencia de estación válida. Quedan pendientes los avellanados finales, el STEP analítico y el contraste físico.

## 4. Orejetas y franja continua

**Resultado favorable condicionado.** El [experimento original](OREJETAS-BASE-AMPLIADA.md) volvió a dar 64,07 % de cobertura en la franja de 36 mm y 100 % en la de 50 mm. Se contrastó el [experimento ampliado](../experiments/p2-0/plates.mjs) con la fórmula de área de las franjas, las intersecciones de discos y el contacto en la esquina entrante.

| Control P2-A | Resultado |
|---|---|
| 15 placas, 32 discos | Área analítica y cobertura de discos de 512 lados dentro de las tolerancias del ensayo, incluyendo orejetas unilaterales y salidas asimétricas. |
| 30 comprobaciones de umbral y esquina | Ancho 41,4603 mm insuficiente, 41,4604 y 41,4605 suficientes para el borde aislado de la probeta en ambos lados. Se distinguieron discos cubiertos de discos que invaden un rincón. |
| 104 franjas de canal | 36 con salida escalonada. La longitud media deja sin vaciar parte de la salida. Se recomienda bloquear ese caso inicialmente. |
| 4 soluciones de una misma placa instrumental | Solo la combinación de franja de 26 mm y cuatro salidas de 6 mm resolvió las tres condiciones de la probeta definida. |

La prueba exige 26 mm de apoyo en todo el largo, limita el ancho a 26 mm en el tramo central de 10 mm y reserva cuatro discos M4 en los centros [AMPS](FIJACIONES.md). La base plana de 26 mm dejó las cuatro reservas incompletas. La de núcleo mínimo con orejetas perdió 248,35 mm² de apoyo. La uniforme de 37,0174 mm invadió los obstáculos en 110,174 mm². La combinada conservó el apoyo, las cuatro reservas y la franja sin obstáculos.

La probeta es hipotética, sin dispositivo aportado que imponga esa restricción. Los 6 mm de salida son un dato de ensayo. Se mantienen los 16 mm de referencia inicial de P1.5. Antes de P2.1d confirmar medición desde el borde continuo, límite conjunto por lado, boca uniforme y acabado. La prueba de placa no incluye cuerpo superior, cortes finales, topes, montaje real ni STEP de la variante.

## 5. Mordaza

### Cierre con M3 y varios tornillos

El [M4 de referencia](MORDAZA.md) actúa como cierre transversal y localizador longitudinal. Para M3 se contrastó el [Accu SSCF-M3-30-A2](https://www.accu.co.uk/api/product-datasheet?id=642041#page=1), M3 × 30 de rosca completa, paso 0,5 mm y cabeza nominal de Ø5,5 × 3 mm. El paso de 3,4 mm, el alojamiento de cabeza de 5,9 mm y la envolvente de tuerca de 5,7 mm entre caras son hipótesis digitales a partir del [catálogo local](../src/fixing-catalog.js). Una métrica nueva debe introducir sus propias referencias de tornillo, acceso y tuerca antigiros reemplazable. Queda por verificar el recambio concreto, sus tolerancias y las longitudes bajo cabeza para todos los anchos.

| Variante | Medición o límite | Interpretación |
|---|---|---|
| Un único localizador M3 o M4 | Margen lateral nominal de la envolvente del paso en la ranura de referencia de 1,091 o 0,495 mm respectivamente, al nivel actual. | M3 merece un estudio completo de localización, holgura y recambio. Un margen mayor no demuestra mejor sujeción. |
| Dos tornillos bajos centrados en dos zonas iniciales | En cuerpo de 24 mm los centros están separados 12 mm. Desfase de 1,9924 mm respecto a un paso. | Conservar el primer eje centrado y desplazar solo el segundo excede el margen de esa zona tanto en M3 como en M4. |
| Dos tornillos bajos con desplazamiento compartido | El semimargen de zona, descontando una envolvente circular conservadora y 0,01 mm, es 1,6991 mm en M3 y 0,8331 mm en M4. | Repartir el desfase entre ambos ejes podría entrar en M3 según este único control. M4 no pasa esa prueba. Ningún eje manual se desplazaría en silencio. |
| Dos zonas de 12 mm en cuerpo de 34,0152 mm | Separación de 20,0152 mm, dos pasos exactos en la prueba de centros. | Hay un caso positivo para estudiar dos referencias. Obliga a conocer el paso real de la contraparte. |
| M4 localizador actual y segundo cierre elevado | En el cuerpo inicial de 18 mm de alto se ensayó la segunda zona a Z = 6,5 mm con M3 y M4 en bipartida y tripartida. | Las cuatro envolventes dejaron libres el Raíl y el primer eje. Quedaron 2,81 y 1,94 mm hasta el techo según métrica. La misma altura de eje queda descartada en un cuerpo de 11 mm. |

**Control negativo.** Al bajar el segundo paso a Z = 0,75 mm manteniendo su centro X de zona, la envolvente intersectó el Raíl en 7,86 mm³ para M3 y 24,18 mm³ para M4. El ensayo usa el diámetro del paso, mayor que el vástago. Es un criterio conservador de espacio. Las cuatro pruebas elevadas vacían los cuerpos y comprueban que cada uno sigue conectado y añade un canal. Para la tuerca se ensayó la reserva circular circunscrita. La forma antigiros definitiva sigue pendiente.

**Recomendación.** Mantener un solo punto longitudinal y separar de él el apriete adicional. Empezar por uno o dos tornillos convencionales, sin exigir uno por cada zona. Resolver antes M3 como alternativa de tornillo y después el segundo eje. Verificar zonas de 2 a 6, acceso de las dos herramientas, apoyos, separación entre alojamientos, secuencia de montaje, cuerpo corto y combinaciones con fijaciones centrales. Si se requiere un segundo localizador, limitarlo a un paso documentado. Los contrastes Weaver de P1 con un solo eje no se extrapolan a dos ranuras. Pomo y leva continúan dentro de las combinaciones ya verificadas.

### Fijaciones del objeto en el cuerpo central tripartido

**Confirmado en P1.** Una prueba manual explícita en X = 10, Y = 0 sobre una tripartida de 60 × 36 × 27 mm permitió imán y rebaje adhesivo. Solo cambió el volumen del cuerpo central. Pasante, avellanado, asiento cilíndrico e inserto devolvieron `profileConflict` por la protección lateral actual. La reserva ARRI cruzó la junta. El primer intento del ensayo partió de listas automáticas vacías en algunos casos y no llegaba a crear un punto. Se corrigió la prueba para asignar el centro manual en las siete variantes.

**Ampliación prioritaria.** Permitir elegir «Cuerpo central» explícitamente y proponerlo para alojamientos ciegos que quepan completos. En la tripartida de 44 × 36 × 18 mm se ensayó un inserto sobre el eje del cierre en variante continua y segmentada. Se comparó el volumen retirado con el área del polígono del taladro multiplicada por su profundidad. Las seis probetas conservaron un sólido conectado.

| Inserto | Fondo hasta el canal del M4 | Margen lateral de la reserva, con pared de catálogo |
|---|---:|---:|
| M3 | 5,60 mm | 2,70 mm |
| M4 | 4,60 mm | 1,35 mm |
| M5 | 2,80 mm | 0,45 mm |

En la altura mínima de 11 mm, los tres casos centrados sobre el cierre perdieron el fondo requerido. Para un pasante, una punta de prueba de Ø3 mm que sobresale 1 mm hacia una cresta intersectó el Raíl en ambas variantes. Validar la profundidad útil y el sentido de acceso, incluida la geometría del objeto o su reserva. El volumen de un pasante central depende de la sección real del cuerpo. Un pasante que deba quedar accesible por abajo puede requerir premontaje o una posición distinta.

La [lógica de caras](../src/tripart.js) identifica el centro mediante el lado 0. La [asignación actual](../src/fixings.js) reserva los cambios de cara a los rebajes de superficie. Ampliar la referencia de pieza a todas las variantes compatibles y comprobar juntas, escalón, cierre, rebaje entre zonas y fondo por herramienta. Nunca trasladar al lateral una fijación de centro en conflicto.

### Aligeramiento

Se compararon cuatro cuerpos de 44 × 36 × 18 mm con y sin dos rebajes ciegos por lateral exterior. Las ventanas de ensayo retiran 11 × 5 × 3 mm cada una. No cambió la característica de Euler ni se desconectó ninguna pieza. Se mantuvo la cara superior. La prueba usa el cierre normal sin otras fijaciones.

| Mordaza | Volumen antes, mm³ | Retirado, mm³ | Reducción |
|---|---:|---:|---:|
| Bipartida continua | 22 794,55 | 660 | 2,90 % |
| Bipartida segmentada | 20 215,50 | 660 | 3,26 % |
| Tripartida continua | 22 762,87 | 660 | 2,90 % |
| Tripartida segmentada | 20 183,82 | 660 | 3,27 % |

En esos ejemplos pasar de continua a segmentada ya reduce alrededor de un 11,3 % el volumen sólido con respecto a la continua. Son arquitecturas funcionales diferentes. No cambiar la arquitectura para ahorrar material. Recomiendo un aligeramiento opcional, desactivado inicialmente, con rebajes laterales accesibles y radios internos si se mecaniza. Reservar primero apoyos, labios, escalones, caras del objeto, zonas de contacto, fondos de inserto, alojamientos y accesos de cada cierre. Excluir vaciados sellados y descartar una ventana que atraviese la pieza. En un diseño editado, mostrar el conflicto antes de cambiar el reparto. Comparar después en el laminador material de perímetros, relleno, soportes y tiempo. Esta medida de volumen sólido no cuantifica consumo de filamento ni capacidad mecánica.

## 6. Casos civiles y estado de las demás familias

| Caso y alternativa P1 | Estado después de P2-A | Qué falta antes de ofrecerlo |
|---|---|---|
| Placa de instrumentación con obstáculos y patrón AMPS. Base uniforme o con orejetas mínimas. | Prioritario. Placa digital favorable con orejetas sobre franja. | Dispositivo identificado, volumen real del obstáculo, herraje y acceso. |
| Montaje en placa estrecha de fotografía u observación. En P1 los pasantes requieren alas. | Prioritario por instrucción expresa. | Aprobar tipos de asiento, centros X y reserva de la cabeza. Disponer de la contraparte para afirmar encaje. |
| Accesorio sobre el centro de la Mordaza. P1 permite algunos rebajes. | Prioritario. Insertos ciegos con resultado digital favorable acotado. | Tornillo del objeto, dirección de entrada, profundidad útil y repetición con el nuevo cierre. |
| Dos zonas de sujeción y acceso lateral restringido. P1 tiene un solo localizador. | Estudio favorable a una segunda sujeción elevada. | Verificar forma antigiros, acceso, herramientas, reemplazo y referencias M3. |
| Escuadra para orientar un accesorio de cámara. P1 ofrece una cara plana. | Pendiente de una cara perpendicular necesaria. | Objeto, orientación, apoyo y herramienta. Comparar con placa comercial. |
| Cable con conector que impide usar un paso cerrado. P1 ofrece cinta o brida. | Gancho o clip pendientes de evidencia. | Sección del cable, tamaño del conector, entrada lateral y método de retirada. Distinguir guiado rígido y flexión. |
| Rótula de orientación. El patrón AMPS puede fijar una base comercial. | Estudiar primero la interfaz adquirida. | Identificar modelo, barrido y espacio. Una rótula generada requiere validar superficies esféricas en STEP. |
| Nuevas bases, formatos, auxiliares o navegación adicional. | Sin otra demanda confirmada. | Registrar el caso que siga sin resolver antes de abrir otra rama. |

## 7. Acta de verificación

Dos copias de `git archive` de la revisión inicial, sin validadores generados ni dependencias heredadas. Instalación desde el bloqueo npm con caché local, sin scripts de instalación. Windows x64, Node 24.22.1, Vite 8.4.4, Python 3.11.2, NumPy 1.25.2, Trimesh 5.2.5. Playwright con Chrome 159.0.8154.113, Edge 159.0.4402.72 y WebKit 27.2.

| Control ejecutado | Resultado |
|---|---|
| Pruebas y compilación | 197 de 197 en cada copia. Se conservan los avisos de Vite sobre tamaño del JS principal y externalización de `node:module`. |
| Barridos P0 y validadores | Placa, Raíl, fijaciones, conjunto y catálogo. 64 umbrales, 48 archivos y 400 muestras de Raíl con semilla 8121. Validación independiente del inventario con 12 STL y 5 ZIP. |
| Navegador | Los 33 recorridos base se completaron tras las incidencias indicadas abajo. Incluyen edición, inspección, biblioteca, STEP y siete familias, en los tres motores. Se ejecutaron aparte privacidad, inventario y los perfiles STEP de memoria limitada e insuficiente. |
| Lectura externa | Superados los lectores Python de placa, inventario, Raíl, fijaciones, conjunto, catálogo, topes, orejetas, caras, tubo, tripartida, zonas y accionamientos. |
| STEP de P1 | 455 entradas de matriz y 25 en cada uno de cuatro perfiles. OCP verificó 157 pares de matriz y 21 por perfil. Desviación absoluta de volumen máxima de matriz inferior a 2,75 × 10⁻⁷ mm³. Brepkit 4.12.11 releyó los mismos 555 archivos o entradas, con error relativo de matriz inferior a 6,74 × 10⁻¹¹. Incluye repeticiones. |
| Distribución y privacidad | Verificados diez recursos de distribución CAD. La primera compilación con CRLF difirió en 31 archivos. Se aislaron finales de línea, espacios de la cabecera HTML y su efecto en el ZIP de fuentes y el manifiesto. En la segunda, con LF, coincidieron por SHA-256 los 56 archivos de la publicación conservada. Se probaron dos sesiones locales de Chrome, normal y con `?analytics=off`, con Umami desactivado. Se usó el puerto 4296 porque 4186 estaba ocupado. |
| Experimentos P2-A | Los informes de contratos, placas y geometría de las dos copias coincidieron byte a byte. La comprobación de transporte de WebKit se registra por separado por su variabilidad. |

**Incidencias.** Edge no pudo iniciarse en el entorno restringido de Windows. Los once recorridos se repitieron correctamente en perfiles temporales fuera de esa restricción. La prueba de inspección de WebKit falló varias veces esperando el mensaje de recuperación de un JSON v4 por ruta y también pasó sin cambios. En una comparación de diez lecturas en el editor, fallaron tres de cinco por ruta y ninguna de las cinco mediante bytes.

Se reprodujo `NotFoundError` en WebKit con un campo de archivo aislado, sin código de Picatinny, tanto conservando como vaciando el campo. El [ensayo de transporte](../experiments/p2-0/file-transport.mjs) registró 4 fallos de 40 lecturas por ruta en la primera copia y 5 de 40 en la segunda. Las 40 lecturas por bytes entre ambas pasaron. Solo se observó en la muestra con marca temporal de segundo entero. Los ensayos no establecen la causa interna de WebKit ni reproducen una selección manual en Safari.

Se ajustó [únicamente la entrada de la prueba de inspección](../scripts/verify-inspection.mjs) para WebKit en Windows. Se entregan los bytes reales del mismo fichero al mismo campo. Se mantienen la importación, la validación y las comprobaciones posteriores. Tres repeticiones consecutivas de WebKit y una de Chrome pasaron tras el ajuste. Los demás motores conservan la ruta original. Antes de publicar P2 conviene repetir carga por archivo físico y errores de lectura en dispositivos reales.

**Límites.** Se ejecutaron los controles de referencia P2-A y los experimentos de esta etapa. No se repitió la entrega P1.12 completa con todos sus receptores opcionales, medición de memoria de procesos y reversión histórica. No se ha desplegado, modificado el editor, ensayado fabricación ni certificado compatibilidad o resistencia. Los STEP verificados corresponden a P1. Las probetas nuevas tienen comprobaciones numéricas o de malla en memoria, sin exportación de producto.

## 8. Reproducción y siguiente paso

En una copia limpia con las dependencias de [P1.12](ETAPA-P1-12.md) y [P1.11](ETAPA-P1-11.md), instalar y compilar antes de los ensayos. La prueba de transporte requiere WebKit de Playwright. Cada orden debe terminar correctamente antes de la siguiente.

```powershell
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run build
node experiments/lugs/verify-extended.mjs
node experiments/p2-0/contracts.mjs
node experiments/p2-0/plates.mjs
node experiments/p2-0/geometry.mjs
node experiments/p2-0/photo-review.mjs
node experiments/p2-0/file-transport.mjs
```

Para las pruebas heredadas, seguir los bloques de barridos y navegadores de P1.12 hasta los lectores Python. Ejecutar los perfiles `limited` y `oom` y los dos lectores STEP de P1.11, con la matriz recién generada. Repetir [la distribución](DISTRIBUCION-OCCT.md) con finales de línea LF y la variable de telemetría vacía. La secuencia de comandos y las huellas de laboratorio figuran en el [registro de P2-A](../experiments/p2-0/README.md).

**Siguiente decisión propuesta.** Autorizar P2.1a para convertir todos los diseños al único esquema vigente. Antes de habilitar los nuevos cortes se presentarán las convenciones geométricas de cada entrega. El perfil exterior suavizado del tope, la primera perforación de eje, el segundo cierre, los insertos y los aligeramientos siguen pendientes de implementación y aceptación específica.
