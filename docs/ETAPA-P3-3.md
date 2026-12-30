# P3.3 · Empezar por una tarea civil

P3.2 cerrada por el responsable del producto. P3.3 preparada para revisión local en `revision-pre-p3`. La web pública continúa en P2. Se conservan el esquema de proyecto v23, la colección v1, el visor, el editor y las reglas geométricas. No se ha habilitado analítica ni se ha publicado una nueva versión.

## Recorrido

1. Abrir **Superficie**, **Objeto** o **Conjunto** junto al editor, **Biblioteca → Por tarea** o **Ver ejemplos por tarea** en la guía. Se puede editar directamente el Raíl inicial.
2. Elegir el caso. La ficha muestra el resultado previsto, los componentes, la cantidad de piezas y las medidas que se deben contrastar. Consultarla no modifica el proyecto.
3. Pulsar **Abrir copia**. Si hay cambios, un duplicado o errores, se solicita confirmación. El editor conserva un punto de retorno en memoria. Las tareas de objeto empiezan en la pestaña Mordaza.
4. Si interesa conservar la prueba, descargar el JSON o añadirla a la colección. Para conservar la colección en disco se descarga su archivo aparte.
5. **Volver a mi proyecto** recupera la definición anterior, el contexto, el indicador de cambios y la relación entre duplicado y original. Si la prueba tiene cambios se confirma su descarte. También se pide confirmación al sustituir una prueba y su proyecto anterior por un proyecto nuevo o importado.

La sesión mantiene un solo punto de retorno. Cambiar de ejemplo reutiliza ese punto. El historial de cámara, el foco de cada control y las propuestas de fijación pendientes de aplicar no se guardan en la definición. Recargar o cerrar la pestaña elimina el estado en memoria. La copia de prueba no se añade automáticamente a la colección.

## Catálogo

| Entrada | Ejemplo | Resultado de referencia | Medidas |
| --- | --- | --- | --- |
| Superficie · 9 tareas | Tubo | Raíl y puente inferior, con dos pasos para bridas | Ø exterior, sección de las bridas y espacio inferior |
| Objeto · 7 tareas | Cable con tapa | Seis piezas, incluidas las dos mitades de Mordaza y la tapa | Ø del cable y espacio para levantar la tapa |
| Conjunto · 5 tareas | Raíl y Mordaza | Raíl de seis ranuras y dos mitades | Longitud de apoyo, huella y anchura libre |

El [catálogo de tareas](../src/task-guide.js) contiene las descripciones en español e inglés. El [proceso de preparación](../scripts/compile-schema.mjs) reutiliza los ocho ejemplos públicos, la [colección P2](../public/collection-p2.json) y los tres proyectos de la revisión previa. Los diez JSON de ejemplo de P2 sirven para comparar la colección. Cada caso aparece una sola vez en el selector por tarea. Se mantienen los accesos anteriores a la galería y a la descarga de la colección completa.

La cantidad de piezas procede del inventario del proyecto. La colección de ejemplos se valida mediante el lector existente y se mantiene separada de [Mi colección](../src/library-dialog.js). Se crea una definición independiente cada vez que se abre una ficha. El [editor](../src/editor.js) utiliza la misma resolución y el mismo visor que para los proyectos importados.

## Pruebas ejecutadas

| Alcance | Resultado |
| --- | --- |
| Compilación y pruebas de modelo | Vite completó la compilación con su aviso de fragmentos de más de 500 kB. 317 pruebas superadas y ninguna omitida, incluidas [tres nuevas](../tests/p3-3.test.js) |
| E-01 a E-03 y AC-12 | Se contrastaron los 21 ejemplos con sus fuentes, las diez entradas de la colección y la segunda lectura en v23. Se comprobó la independencia de copias, incluidos los puntos anidados |
| UI-01, UI-03, UI-04 y AC-10 | [Recorrido de la guía](../scripts/verify-p3-3.mjs) en Chrome 159 y WebKit 27.2 en Windows. Español e inglés a 320, 390 y 1440 px. Mismo visor al cambiar de proyecto. Teclado, tacto emulado, retorno del foco y ausencia de desbordamiento horizontal en los estados comprobados |
| Apertura sin red | 72 aperturas verificadas dentro de la matriz tras cargar los recursos. Se abrieron los 21 casos en cada motor a 1440 px en español, más tres casos en cada uno de los otros diez perfiles. Se cotejaron inventario y descarga JSON con la definición esperada. No se solicitó un JSON por red |
| Estado y cancelación | En los 12 perfiles se conservó el duplicado de diez ranuras y su original de nueve. Se probaron cancelación de apertura, cambio y retorno, borrador [B](p3-0/B.json) con CAD bloqueado, campo vacío, archivo inválido, ficha personal modificada y filtros. Tras recargar, el proyecto y la colección se recuperaron desde sus archivos |
| Accesibilidad | Guidepup Virtual Screen Reader leyó el resultado, las medidas y la apertura en ambos idiomas y motores a 1440 px. Se contrastó el árbol accesible. axe-core no detectó infracciones en los elementos examinados con las reglas WCAG 2 A/AA y 2.1 A/AA seleccionadas |
| Biblioteca | Galería original, metadatos, duplicación, búsqueda, lectura tardía, límite de 100 fichas, entradas inválidas, archivos históricos y conservación del estado ante errores. Ver observación sobre WebKit |
| AC-13 | Sin peticiones externas ni errores de página en la matriz. Se comprobó la ausencia de diseños en el almacenamiento web inspeccionado y la prueba de privacidad de Chrome con destinos interceptados y un ID ficticio en compilaciones aisladas |
| Regresión | Revisión previa, editor, visor, descarga, errores, fallo y cancelación STEP, conservación de JSON y STL, interrupción y recuperación de WASM en ambos motores. Pérdida y restauración de WebGL en Chrome |
| AC-11 | Regresión de [P3.1](ETAPA-P3-1.md) y [P3.2](ETAPA-P3-2.md) en carpetas separadas. 28 parejas STL/STEP reimportadas, 168 posiciones contrastadas y 20 parejas de componentes sin intersección sólida detectada. El motor geométrico no se modificó |

**WebKit.** En dos ejecuciones con otras pruebas activas se agotaron los 11 segundos de espera de la batería de biblioteca, primero al descargar la colección vacía y después al pulsar Biblioteca. La repetición aislada superó las nueve comprobaciones previstas en WebKit, sin modificar tiempos ni aserciones. Chrome superó las once previstas para ese motor. Además, el [ensayo independiente de retorno y descarga](../scripts/verify-p3-3-return.mjs) verificó en ambos motores la sustitución confirmada, la recuperación del proyecto original tras dos cambios de ejemplo y la descarga exacta de una colección vacía tras borrar su última ficha. La causa de los dos tiempos de espera no se ha aislado.

**Límites.** Los ensayos automáticos alternan acciones de teclado y tacto emulado con el controlador del navegador. La ronda con participantes, el uso de lector nativo y el contraste físico permanecen pendientes. El ensayo sin red comienza con los recursos cargados. La [incidencia C](SEGUIMIENTO-P3.md) de exportación STEP continúa abierta. P3.3 no interviene en la construcción del sólido.

## Repetición

Raíz del repositorio con Node 24, las dependencias de desarrollo, Chrome, WebKit de Playwright y el entorno de verificación Python con OCP, numpy y trimesh. Los paquetes de auditoría se reutilizan desde el directorio aislado de P3.2. Si falta, prepararlo según el [informe de P3.2](ETAPA-P3-2.md#repetición-local).

```powershell
$env:VITE_PICATINNY_UMAMI_ID = ''
$env:PROFILE = ''
$env:P31_OUT = 'artifacts/p3-3/p31'
$env:P32_OUT = 'artifacts/p3-3/p32'
New-Item -ItemType Directory -Force $env:P31_OUT,$env:P32_OUT | Out-Null
npm test
npm run build
foreach ($engine in 'chrome','webkit') {
  $env:RAIL_BROWSER = $engine
  foreach ($suite in 'p3-3','library','review','refactor','step','inspection','browser','p3-1','p3-2') {
    node "scripts/verify-$suite.mjs"
    if ($LASTEXITCODE) { throw "$suite $engine" }
  }
}
node scripts/verify-p3-3-return.mjs
node scripts/verify-privacy.mjs
node scripts/check-p3-1-archive.mjs
python scripts/check_p3_1.py
python scripts/check_p3_2.py
```

Las evidencias de P3.3 incluyen los registros de los recorridos, las capturas, los resultados de la reimportación y un manifiesto de integridad. Las pruebas de fallo inducido conservan los errores de red esperados en sus registros.
