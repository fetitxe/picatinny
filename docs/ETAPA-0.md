# Etapa 0 · Especificación de P0

**Picatinny · Alpha Tactical · 18 de diciembre de 2026**

## Alcance de la decisión

Se aprueba el plan incremental de P0. El producto está destinado a soportes modulares civiles. La geometría es la misma para imprimir, integrar en otro modelo o incorporar fijaciones. El catálogo no tendrá un generador independiente por dispositivo.

| Decisión confirmada | Consecuencia comprobable |
|---|---|
| Producto independiente de Killflash | Repositorio y despliegue propios. Nombre Picatinny, repositorio de destino `fetitxe/picatinny`, sitio previsto [GitHub Pages](https://fetitxe.github.io/picatinny/). Ninguna importación desde Killflash en ejecución. |
| MIL-STD-1913 con el cambio 1 de 1999 y conversión exacta a mm | Una sola referencia dimensional versionada para los dos componentes. Sin selector de perfil. Se conservan por separado las referencias comerciales y su estado de verificación. |
| R-02, al menos una ranura | La longitud gobierna la cantidad al editar mm. Al cambiar la cantidad se toma el cuerpo mínimo que admite esa cantidad. El excedente se reparte entre ambos lados. |
| V-01 a V-04, AC-06 a AC-09 | Conservar todos los ajustes ante un conflicto. Regeneración completa y confirmada de un único bloque. Bloqueo global de STL y ZIP ante errores o cálculo pendiente. El borrador JSON sigue disponible si es representable. |
| Experiencia y documentación comparables a [Killflash](https://fetitxe.github.io/killflash/) | Interfaz multilingüe, ayudas de medida, estado del cálculo, selección de piezas, archivos, ejemplos, aviso de límites, Umami y apoyo por Ko-fi. La configuración de un producto es independiente de la del otro. |

La petición posterior de multiidioma y Umami sustituye las recomendaciones iniciales de empezar solo en español y prescindir de métricas. Se mantienen PR-08 y E-03. Las cuentas que administre el titular del sitio no forman parte del uso del generador.

### Trazabilidad

El documento maestro de 17 de diciembre y la evaluación de 18 de diciembre se conservan fuera del repositorio de distribución. Las decisiones de esta revisión actualizan únicamente los puntos anteriores.

| Documento original | SHA-256 |
|---|---|
| `alpha-tactical-soportes-modulares-requisitos.md` | `F0FE70A966EAD1F9ABFC7F7C0195C9A33E0702DE4606AB9A37F0F5D071C4545E` |
| `alpha-tactical-soportes-modulares-evaluacion.md` | `F963311F48BF64C93452D045E955B839C8176A449E6E8442969A514A9B1C0E14` |

## Modelo de configuración

**Proyecto.** Un Raíl, una Mordaza o uno de cada. Cada componente tiene sus parámetros generales, sus bloques de distribución y sus piezas físicas. Las piezas auxiliares aplicables se referencian por separado. Cambiar de pestaña nunca añade o elimina un componente. La vista del conjunto tiene una posición nominal calculada, sin transformaciones libres persistentes.

**Convención de coordenadas propuesta.** X longitudinal, Y transversal y Z hacia el objeto. En el Raíl, el centro longitudinal del cuerpo sin extremos y su plano medio transversal fijan X e Y. La cara superior de referencia fija Z. La Mordaza aislada utiliza la misma referencia virtual. Para el conjunto, proponer la posición admisible más próxima al centro, con desempate hacia X negativo. Si no existe posición admisible, mostrar el conflicto. El origen convencional del modelo debe distinguirse de las referencias de inspección de la fuente.

**Archivo local.** JSON propio con identificador de producto, versión de esquema, revisión de referencia dimensional, revisión del catálogo y reglas, unidad mm, componentes presentes, entrada que gobierna R-02, generales, origen de cada ajuste y contenido completo de cada distribución personalizada. No confiar en validez, mallas o medidas derivadas importadas. Comprobar la nueva definición antes de sustituir la actual. Un archivo estructuralmente válido con conflictos recupera sus decisiones y vuelve a calcular los diagnósticos. Duplicar crea un proyecto independiente.

### Raíl · R-01 a R-05

Definir `L` como longitud del cuerpo, `n` como número entero de ranuras, `P` como separación de referencia entre centros contiguos y `B` como longitud mínima del cuerpo con una ranura. La función de mínimo de esta familia es `Lmin(n) = B + (n − 1) × P`. La elección de margen a cada extremo del cuerpo pertenece al producto. No se deriva de la simple etiqueta comercial.

1. Cuando se editan milímetros, mantener `L`. Si `L < B`, comunicar el mínimo y bloquear la geometría. En los demás casos elegir el mayor entero admisible que satisface `Lmin(n) ≤ L`. Usar comparaciones decimales exactas para los umbrales.
2. El sobrante es `L − Lmin(n)`. Centrar la distribución, añadiendo la mitad como continuación sin ranurar a cada lado. La división puede exigir un dígito adicional de precisión. El redondeo de pantalla nunca realimenta el cálculo.
3. Si se cambia realmente la cantidad, fijar `L = Lmin(n)` e indicar el cambio de longitud. Repetir la misma cantidad conserva el excedente. Rechazar cero, fracciones, valores no finitos y cantidades que excedan los límites comprobados del motor. Nunca recortar silenciosamente.
4. Izquierda y derecha admiten sin extremo, libre o con tope. La longitud total suma el cuerpo y las dos longitudes aplicables. Sin extremo aporta cero. Evitar que la edición de una terminación altere la otra o redistribuya las ranuras.
5. Proponer base vinculada al cuerpo, mínima o ampliada, con anchura y espesor positivos y expansión lateral simétrica por defecto o independiente. Verificar continuidad de la base y protección de la interfaz. Ninguna prolongación longitudinal independiente en el mínimo P0.
6. La base admite ausencia de fijaciones o grupos compatibles. Mantener su geometría al añadir, quitar o cambiar una fijación. Nunca agrandarla silenciosamente para salvar un conflicto.

**Propuesta para B.** Reservar un periodo completo por ranura, con el centro de la primera y de la última a medio periodo del borde del cuerpo mínimo. Es una convención simétrica sencilla, estable al pasar de una a varias ranuras. Se debe comprobar el margen útil en las terminaciones y en la vista montada antes de fijarla para producción. Los casos de prueba de la etapa 0 mantienen B como dato independiente para detectar una implementación que lo confunda con P.

### Mordaza · M-01 a M-06

P0 tiene un cuerpo continuo con longitud, anchura y altura parametrizables y una sola división transversal. La división parte del centro y permite desplazamiento dentro del intervalo que mantenga las dos mitades válidas. Las dos mitades se generan y exportan por separado. La asimetría conserva la misma tipología y las identidades de las piezas.

**Propuesta de cierre para estudiar.** Empezar por tornillería normalizada y tuerca cautiva con acceso exterior. Evaluar primero una solución que comparta un elemento comercial entre cierre transversal y localización longitudinal para reducir piezas independientes. Admitirla solo si la envolvente comercial, las dos mitades, el acceso y la posición montada satisfacen las comprobaciones por separado. En caso contrario, estudiar la retención independiente antes de escoger la solución. Eliminar las fijaciones del objeto nunca elimina el cierre. La solución concreta, cantidad, selección de herrajes y límites de división quedan pendientes de la revisión de M-04.

### Fijaciones y Componentes auxiliares · F-01 a F-05 y §6

El catálogo de superficies define caras admisibles y reservas. El catálogo dimensional describe la tornillería comercial y sus fuentes. Los elementos definen cortes o alojamientos. Un patrón reutiliza esos elementos y fija relaciones de posición y orientación. Las reglas de distribución establecen dónde caben y detectan interacciones entre bloques.

En P0 se incluyen pasantes circulares, oblongos, avellanados, alojamientos de cabeza, tuerca cautiva o inserto roscado y pasos de bridas, correas y cintas. Se admite una superficie vacía. Los patrones normalizados simples se verificarán con una referencia externa. La combinación de familias compatibles está permitida. Una operación compuesta intencionada se distingue de dos cortes independientes que se invaden.

El catálogo de auxiliares puede estar vacío. El primer candidato es el tope desmontable para una terminación ausente. Su prioridad permanece flexible. Quedan fuera las mordazas tripartidas y segmentadas, mecanismos P1, otros formatos CAD, vistas explosionadas y seccionadas y demás ampliaciones del maestro.

## Edición y conservación

| Suceso | Resultado obligatorio |
|---|---|
| Crear un bloque | Distribución determinista desde los generales y reservas. Si no cabe, identificar la causa. |
| Primera personalización | Conservar la distribución completa, con sus identificadores, referencias, altas, bajas, posiciones y orientaciones. |
| Cambiar un parámetro general | Recalcular únicamente lo deducible y revalidar. Mantener los datos del usuario aunque sean incompatibles. Un cambio de cantidad que ya no coincida con el inventario se diagnostica. |
| Corregir a mano | Mostrar todos los conflictos pendientes. Habilitar geometría cuando se resuelva el último y termine el cálculo vigente. |
| Regenerar | Enumerar el bloque y ajustes que se perderían. Preparar una solución limpia a partir de los generales actuales, sin mezclar ajustes antiguos. Cancelar o fracasar conserva íntegro el original. Tras confirmar, reemplazar el bloque en una sola operación. |
| Fallo técnico o edición en curso | Invalidar descargas geométricas y marcar cualquier vista anterior como desactualizada. Ignorar respuestas de revisiones anteriores. |
| Advertencia aislada | Explicar la circunstancia sin bloquear una geometría válida. La validez geométrica siempre tiene un alcance limitado. |

Una distribución independiente es un bloque. Los elementos compartidos por las dos mitades de un mismo cierre pertenecen a un bloque conjunto. Todos los bloques participan en las comprobaciones cruzadas. Ocultar una pieza no oculta sus errores.

## Interfaz, documentación y publicación

La revisión de Killflash en producción y de su [código de referencia](https://github.com/fetitxe/killflash/tree/c42f64feec2818691c57e061f09bfe5c289a7f60) orienta las siguientes decisiones.

- Cabecera carbón con firma extendida blanca, producto y selector de idioma. Fondo blanco mineral, oliva para acciones y óxido para acentos. Mantener la jerarquía entre título, estado del cálculo, controles agrupados y visor oscuro. El grabado del cuerpo de Killflash sigue siendo específico de aquel producto.
- En escritorio, configuración a la izquierda y escena única a la derecha. En pantalla estrecha, mantener el acceso a la escena y a los errores sin duplicar el visor. Lista de piezas accesible para seleccionar, centrar, ocultar, recuperar y aislar. El visor no transforma los STL.
- Empezar con español e inglés, conforme al precedente. Usar **Raíl / Rail**, **Mordaza / Clamp** y **Componentes auxiliares / Auxiliary components**. Traducir ayudas, advertencias, acciones, nombres funcionales y atributos accesibles. Persistir únicamente el idioma con clave propia `picatinny.language`, si está disponible. Conmutar idioma no recalcula la geometría.
- Explicar junto a cada parámetro qué se mide, desde dónde, qué se deduce y qué puede fallar. Los esquemas de ayuda se identificarán como ilustraciones sin escala. El resumen distinguirá entradas, resultados, referencia dimensional y alcance de validación.
- Preparar guía de uso, parámetros y archivo JSON, ejemplos comprobados, arquitectura, ensayos y límites. Las ayudas de ambas lenguas deberán usar las mismas referencias y unidades que la documentación.
- Para [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site), comprobar la compilación, el worker y WASM en la subruta `/picatinny/`. Separar validación y publicación. El nombre del sitio es un destino previsto hasta comprobar un despliegue real.
- Apoyo mediante [Ko-fi del colectivo](https://ko-fi.com/alphawolves) como en Killflash. Enlace directo con aviso de nueva pestaña, sin incrustación remota, más [configuración de patrocinio](../.github/FUNDING.yml) para el repositorio.

### Umami y privacidad · PR-08 y E-03

Registrar Picatinny como [sitio propio de Umami](https://docs.umami.is/docs/add-a-website), sin reutilizar el identificador de Killflash. Activar únicamente en producción con dominio y ruta permitidos. Si falta el identificador o el servicio no responde, la aplicación seguirá funcionando. Excluir desarrollo, copias, `?analytics=off`, Do Not Track y Global Privacy Control.

La [configuración del rastreador](https://docs.umami.is/docs/tracker-configuration) deberá desactivar la captura automática. Usar [eventos explícitos](https://docs.umami.is/docs/tracker-functions) con lista cerrada de propiedades. Aceptar visita, primera generación correcta, generación posterior, inicio de descarga y categoría de fallo. Solo admitir valores enumerados como idioma, tipo de componente, clase de archivo y categoría de error. Ruta constante y sin referente. Evitar duplicados durante la sesión sin enviar identificadores del diseño.

Excluir JSON, medidas, textos libres, modelos, diagnósticos completos, identificadores individuales, nombres de archivo, parámetros de URL y fragmentos. Sin grabación de sesiones, captura del formulario, cuentas de uso, servidor de cálculo ni almacenamiento permanente de configuraciones. Verificar el tráfico real. La telemetría comunica datos técnicos de conexión y debe explicarse en la página.

## Salida de la etapa

La [ficha de fuentes](REFERENCIAS.md) diferencia datos oficiales y muestras propuestas. Los [casos de aceptación](ACEPTACION.md) fijan las comprobaciones antes de construir. La prueba técnica siguiente puede realizarse con una pieza sintética. Antes de activar la geometría de producto habrá que cerrar los límites aplicables a sus superficies, ajustes y mecanismo mediante evidencia específica.
