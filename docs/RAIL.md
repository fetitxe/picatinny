# Primer Raíl · Definición digital

**Picatinny 0.2.0 · Etapa 2 de P0 · 18 de diciembre de 2026**

Esta revisión genera una única pieza para soportes civiles de fotografía y observación. Parte del perfil nominal documentado. La verificación cubre la geometría digital de la pieza sin fijaciones. Siguen pendientes los ensayos con las [contrapartes civiles](REFERENCIAS.md), la retención del tope, el acabado, el ajuste y la fabricación.

## Referencia y planos de medida · R-01

Se contrastaron la [ficha de DLA ASSIST](https://quicksearch.dla.mil/qsDocDetails.aspx?ident_number=115317) y una [copia pública del documento con la hoja corregida](https://imlive.s3.amazonaws.com/Federal%20Government/ID290146323786724032196446312686336282340/Attachment_D_-_MIL_STD_1913.pdf). En esa copia, la página 13 del PDF sustituye a la página 8. Para la figura 2 se usó la página 9. Se inspeccionaron las imágenes y se cotejaron con los dibujos que se registraron en la etapa 0.

- Revisión interna de [la tabla dimensional](../src/reference.js) · `mil-std-1913-1995-cn1-1999`.
- SHA-256 de la copia de 13 páginas · `FF994B457D0EB7617DB708656418D61C0F237565BBAB93D1477896041923ADEC`.
- La separación básica entre los dos planos transversales de medida en altura se lee **0,108 pulgadas** en el recuadro de la hoja de sustitución. La transcripción automática consultada la confundía con 0,083. Se comprobó a mayor escala contra el PDF y el SVG.
- La unidad interna para las entradas es 0,0001 mm. Cada milésima de pulgada equivale a 254 de esas unidades. Los valores del modelo son las cotas indicadas antes de aplicar las variaciones de fabricación. Para la distancia mínima a la base se emplea el mínimo indicado.

| Característica | Referencia en pulgadas | Valor de cálculo en mm | Control de dibujo separado del valor de cálculo |
|---|---|---|---|
| Ancho exterior | 0,835 | 21,209 | −0,005 pulgadas |
| Ancho en los planos de referencia | 0,748 | 18,9992 | ±0,002 pulgadas, referencia C |
| Ancho de cuello | 0,617 | 15,6718 | −0,010 pulgadas |
| Profundidad del plano inferior | 0,164 | 4,1656 | −0,020 pulgadas |
| Diferencia de altura entre planos | 0,108 | 2,7432 | Básica |
| Distancia de la cara superior al comienzo de la base | 0,367 | 9,3218 | Mínimo a ambos lados |
| Ancho de ranura | 0,206 | 5,2324 | +0,008 pulgadas |
| Profundidad de ranura | 0,118 | 2,9972 | +0,008 pulgadas |
| Paso de centros | 0,394 | 10,0076 | Básico entre ranuras contiguas |

**Coordenadas.** X recorre la longitud. El cuerpo queda centrado en X = 0 incluso con terminaciones distintas. Y es transversal, con origen en el plano de simetría del perfil. Z = 0 es la cara superior sin resaltes. Las cotas de profundidad se miden hacia Z negativo. En la vista Perfil, desde +X, la ampliación −Y aparece a la izquierda.

Los dos planos de control se sitúan en Z = −1,4224 y −4,1656 mm. En ambos se comprueba la anchura de 18,9992 mm. Las pendientes de 45° dan un ancho superior de 16,1544 mm. Las caras exteriores verticales se extienden entre Z = −2,5273 y −3,0607 mm. La transición inferior alcanza el cuello a Z = −5,8293 mm. El fondo de ranura queda dentro del tramo exterior vertical. El [control independiente de STL](../scripts/check_rail.py) cruza las caras trianguladas con rectas en esos planos de medida y en alturas intermedias.

**Alcance de la fuente.** Los controles de posición respecto a C y J y el de planitud requieren una comprobación metrológica propia. La revisión representa aristas teóricas. Se registran para la etapa de acabado la rotura de arista del apartado 4.1.1, los radios de enlace del 4.1.2 y el máximo local de 0,060 pulgadas de la figura corregida. Los límites del dibujo permanecen separados de la corrección por fabricación y del presupuesto numérico de los ensayos. La pieza es un modelo nominal sin declaración de conformidad integral.

## Longitud y extremos · R-02 y R-03

El usuario confirmó la primera convención del generador. El cuerpo mínimo reserva un paso por ranura. La sección 5.3 deja la longitud a la aplicación. La primera ranura del cuerpo mínimo está a medio paso del borde. Para la cantidad n, la longitud mínima es n × 10,0076 mm. Al escribir milímetros se utiliza la mayor cantidad completa que cabe. El sobrante se divide entre dos. Por eso el resumen admite hasta cinco decimales. Cambiar realmente la cantidad elimina el sobrante. Repetirla lo conserva.

**Ejemplo.** Con 57,1357 mm caben cinco ranuras, con 3,54885 mm adicionales por lado. Al cambiar a seis se obtienen 60,0456 mm. Las terminaciones se suman aparte y conservan su propio valor aunque se cambie el otro extremo.

| Tipo | Definición en el modelo |
|---|---|
| Sin extremo | El perfil termina en el borde del cuerpo. La longitud añadida es cero. |
| Libre | El perfil continúa sin ranurar en el lado elegido. |
| Con tope | La prolongación tiene un resalte superior del ancho de la cara alta. Su altura se mide desde Z = 0. |

## Base inferior · R-04 y R-05

La base comienza a Z = −9,3218 mm y avanza hacia abajo. Su longitud coincide con la del cuerpo. En una terminación libre o con tope, el perfil continúa hasta la cota del cuello. Se ha comprobado la continuidad del sólido en esas transiciones.

- **Mínima** mantiene el ancho del cuello y permite cambiar el espesor.
- **Ampliada** permite editar el ancho total simétrico. En el modo independiente se indica cuánto se añade a cada lado del cuello. La anchura se deduce. Al menos un lado debe crecer.
- Los ajustes de ambos modos se conservan por separado, incluso al volver a la base mínima. El catálogo de esta etapa solo admite la pieza sin fijaciones.

### Límites de la revisión

Son límites técnicos de la primera implementación. Los valores iniciales sirven de ejemplo editable. Ninguno representa una recomendación para imprimir ni una holgura acordada.

| Campo | Rango activo | Valor inicial |
|---|---|---|
| Ranuras | 1 a 64, enteras | 6 |
| Cuerpo en mm | 10,0076 a 650,4939, incremento 0,0001 | 60,0456 |
| Longitud por extremo en mm | 0,01 a 100 | Sin extremo, 5 al activarlo |
| Resalte por tope en mm | 0,01 a 50 | 2 al activarlo |
| Espesor de base en mm | 0,01 a 50 | 3 |
| Anchura ampliada simétrica en mm | 15,6918 a 215,6718 | 26 al activarla |
| Incremento lateral independiente en mm | 0 o de 0,01 a 100 | 5,1641 por lado |

El máximo de longitud queda un incremento antes del umbral de 65 ranuras. El límite de 64 acota el trabajo del navegador. Se ensayó la serie completa. El mínimo no nulo de 0,01 mm mantiene las caras separadas por encima del presupuesto de lectura del STL. Se rechazan las entradas fuera del intervalo sin recortarlas.

## Archivo editable · E-02

Este apartado describe la versión sin fijaciones. La [primera distribución](FIJACIONES.md) añade el formato v2 cuando el Raíl contiene bloques.

El [esquema JSON v1](../public/rail-v1.schema.json) admite un solo objeto `rail`, unidades `mm`, reglas `rail-1` y catálogo `bare-1`. El [ejemplo editable](../public/example-rail.json) contiene una base ampliada hacia +Y, un extremo libre y otro con tope. Usa **Abrir JSON** para cargarlo.

El campo `driver` indica si `value` representa longitud o cantidad. Las cifras se guardan como cadenas decimales con punto, sin notación exponencial. Se conservan las entradas inactivas de cada extremo y de los modos de base. La versión solo contiene entradas. La geometría, los diagnósticos y las medidas deducidas se calculan de nuevo.

Un archivo de más de 16 KiB, ajeno, incompleto o de otra revisión se rechaza antes de sustituir la configuración. Los conflictos numéricos representables se pueden guardar y corregir después. Los textos transitorios incompletos requieren corrección previa. El botón **Nuevo** recupera los valores iniciales. Se pide confirmación si se detectan ediciones sin guardar. El navegador informa del inicio de la descarga, pero la aplicación no puede confirmar que el usuario haya guardado el archivo en disco.

El STL binario utiliza las coordenadas del modelo y se importa en milímetros. El visor centra una copia para facilitar la inspección. La definición original queda en memoria y la única preferencia que se escribe en el almacenamiento local es el idioma.
