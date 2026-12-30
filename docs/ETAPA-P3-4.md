# P3.4 · Saber qué descargar y qué conseguir aparte

P3.3 cerrada por el responsable del producto. P3.4 cerrada por el responsable del producto en la rama local `revision-pre-p3`. La web pública continúa en P2, sin activar Umami. Se mantienen los archivos de proyecto v23, la colección v1 y la geometría.

## Comprobar la ficha

1. Abrir la [revisión local](http://127.0.0.1:4173/picatinny/). Pulsar **Objeto**, seleccionar **Cubrir un cable con una tapa** y pulsar **Abrir copia**.
2. Abrir **Ficha de montaje** junto al resumen de descarga. Aparecen una pieza del Raíl, tres de la Mordaza y dos topes. El gancho pertenece a A. La tapa tiene su propio archivo. El cable y los tornillos quedan fuera del CAD.
3. Pulsar **Imprimir** o utilizar la impresión del navegador con la ficha abierta. La hoja omite los controles y el resto de la página. Cerrar con el botón o Escape devuelve el foco al acceso a la ficha.
4. Aislar una pieza y volver a abrir la ficha. La relación completa se mantiene. Para obtener solo esa pieza, descargar el archivo de su fila en el panel de piezas. Guardar el JSON aparte para seguir editando.
5. Cargar el [caso B](p3-0/B.json). La ficha marca el borrador e indica los dos conflictos. Se pueden imprimir los diagnósticos. No ofrece archivos, instrucciones de montaje ni cantidades de compra como válidas.

Para volver a iniciar el servidor tras cerrar la sesión, ejecutar desde la raíz del proyecto `node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4173 --strictPort` con la compilación local en `dist`.

## Criterios de la ficha

La [ficha](../src/assembly-sheet.js) usa el [inventario físico](../src/inventory.js), las operaciones resueltas del [resumen de descarga](../src/download-summary.js) y la nomenclatura del [plan STEP](../src/step-file.js). La [interfaz](../src/sheet-dialog.js) se abre bajo petición. No crea archivos en un servidor, no inicia una exportación y no guarda una copia del diseño. Representa la definición aplicada en memoria, incluidos los cambios aún sin guardar. Una operación propuesta queda fuera hasta aplicarla. Durante la prueba temporal en 3D y el cálculo de una nueva revisión, el acceso queda deshabilitado.

- **Piezas y archivos.** Una unidad por fila en su grupo, con los nombres previstos en STL y STEP y la posición nominal en mm. Las piezas ocultas conservan su pertenencia al conjunto. Si hay un error de geometría, generación o visor se muestra el borrador. Un fallo específico de STEP se refleja mientras siga activo su aviso. El nombre previsto no garantiza que el motor pueda producir el archivo.
- **Material aparte.** Los cierres se cuentan una vez por eje compartido. Se distinguen el eje alto, el tornillo convencional y los mandos con su longitud resuelta. Los pasos de cinta genéricos cuentan aberturas, porque una correa puede utilizar dos. Cada túnel del asiento para tubo corresponde a una brida alrededor del tubo. Los tornillos de fijación verticales carecen de longitud asignada si faltan las medidas de la contraparte.
- **Montaje.** Se indican origen y sentido de los ejes, ranuras desde el extremo −X, posiciones de los cierres y accesos. Se separan las referencias de tubo, poste, cable y recorridos. El patrón radial indica el mecanizado pendiente y los puntos manuales mantienen su advertencia. Las medidas y la secuencia son una guía geométrica que requiere contraste con las piezas reales.

## Resultados de la revisión digital

| Caso contrastado en ambos motores | Piezas por descarga de conjunto | Control |
|---|---:|---|
| Raíl solo | 1 | Un STL o STEP individual |
| Mordaza sola con pomo | 2 | Una pareja tornillo y pomo, ambos externos |
| [Puente y bridas](pre-p3-bridge-false-0.json) | 2 | Dos bridas, dos M4 y dos tuercas. Los 32 mm son la distancia bajo cabeza hasta la tuerca |
| [Gancho, tapa y topes](ejemplo-p2-4.json) | 6 | ZIP de Mordaza con A, B y tapa, ZIP de auxiliares con dos topes y archivo de tapa individual |
| [Cierres repartidos](pre-p3-alternate.json) | 3 | Dos ejes en las ranuras 2 y 5 |
| [Cierre elevado](ejemplo-p2-5b.json) | 4 | Dos ejes, uno en ranura, y tres fijaciones del panel |
| Conjunto con leva, puente y topes | 7 | El aviso de vuelo de arandela se conserva en pantalla e impresión |

**AC-10, AC-11, AC-12 y AC-13.** Compilación con Vite y su aviso sobre fragmentos de más de 500 kB. 322 pruebas superadas y ninguna omitida, incluidas [cinco nuevas](../tests/p3-4.test.js). La [matriz de navegador](../scripts/verify-p3-4.mjs) cubre Chrome 159 y WebKit 27.2 en español e inglés, a 320, 390 y 1440 px. Se hicieron 140 comprobaciones de ejemplos en doce perfiles, con los 21 ejemplos a 1440 px y los siete de la tabla a cada ancho móvil. Se contrastaron teclado, tacto emulado, foco, desbordamiento, propuestas sin aplicar, cancelación, aislamiento, borrador e importación local tras cortar la red con los recursos cargados. Ninguna solicitud externa ni error de página en la matriz. Guidepup Virtual Screen Reader recorrió los controles y el contenido. axe-core no detectó infracciones en los diálogos examinados con las reglas WCAG 2 A/AA y 2.1 A/AA seleccionadas.

**Impresión.** Estilos de impresión en ambos motores. Se simula la llamada al diálogo de impresión del sistema. [Lectura de seis PDF A4 de Chrome](../scripts/check_p3_4_print.py) con los dos idiomas, el borrador, la tapa y el conjunto con leva. Se comprobaron los nombres de archivos, el aviso final y la exclusión de los controles. No se ha utilizado una impresora física.

**Archivos y posiciones.** [Reimportación](../scripts/check_p3_4.py) de 50 parejas STL/STEP, con 24 posiciones de sondeo y 94 parejas de componentes sin intersección sólida detectada. Trimesh comprobó mallas cerradas y OCP un sólido válido por STEP. Se contrastaron las cajas en posición nominal con tolerancia de 0,0001 mm y volumen relativo con límites de 0,1 % para STL y 0,001 % para STEP. El ZIP de STL de seis piezas fue idéntico antes y después de aislar. Los archivos de grupo y la tapa coinciden con los del conjunto, normalizando fecha y ordinal de sesión de STEP.

**Regresión.** Inventario, interfaz, visor, biblioteca, privacidad con peticiones simuladas, pérdida y recuperación de WebGL en Chrome, fallo y cancelación de STEP y recuperación de WASM. Se repitieron los recorridos de P3.1, P3.2 y P3.3, incluidos archivos antiguos, límites, el retorno a la edición y la reimportación de las salidas de P3.1 y P3.2. La [incidencia C](SEGUIMIENTO-P3.md) sigue abierta. Ambos motores rechazaron el STEP de [C](p3-0/C.json), mostraron el aviso en la ficha y conservaron los mismos bytes de STL y JSON. Se mantiene la comprobación de integridad. La ronda humana, el lector nativo, el CAD de destino, el laminador y el contraste físico están pendientes.

## Repetición local

Usar Node 24, las dependencias de desarrollo, Chrome y WebKit de Playwright, el [entorno de auditoría de P3.2](ETAPA-P3-2.md#repetición-local), Python con OCP, numpy y trimesh para CAD y un intérprete con pypdf para impresión. Ejecutar las baterías por separado para evitar competencia por el navegador. Los scripts anteriores conservan por defecto sus carpetas históricas. Para esta revisión se redirigieron sus evidencias a subdirectorios de `artifacts/p3-4`.

```powershell
$env:VITE_PICATINNY_UMAMI_ID = ''
$env:PROFILE = ''
$env:P31_OUT = 'artifacts/p3-4/p31'
$env:P32_OUT = 'artifacts/p3-4/p32'
New-Item -ItemType Directory -Force $env:P31_OUT,$env:P32_OUT | Out-Null
npm test
npm run build
foreach ($engine in 'chrome','webkit') {
  $env:RAIL_BROWSER = $engine
  foreach ($suite in 'p3-4','p3-3','library','review','refactor','step','inspection','browser','p3-1','p3-2') {
    node "scripts/verify-$suite.mjs"
    if ($LASTEXITCODE) { throw "$suite $engine" }
  }
}
node scripts/verify-p3-3-return.mjs
node scripts/verify-privacy.mjs
node --expose-gc scripts/verify-inventory.mjs
node scripts/check-p3-1-archive.mjs
python scripts/check_p3_1.py
python scripts/check_p3_2.py
python scripts/check_p3_4.py
python scripts/check_p3_4_print.py
```

Para reproducir C, cargar el archivo indicado, descargar STL y JSON, intentar STEP, consultar el aviso de la ficha y repetir las dos primeras descargas. El [ensayo de P3.0](../scripts/verify-p3-0-step.mjs) admite la variable `P3_DIST` apuntando a la compilación actual.
