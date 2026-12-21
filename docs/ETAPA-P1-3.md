# P1.3 · Biblioteca portable

**P1-D superada en local** en Picatinny 0.9.0, desde `d5febab`. La entrega cubre la biblioteca de E-02, la privacidad de E-03 y PR-08 y la continuidad de las exportaciones E-01. Los cuatro ejemplos y la colección personal se abren en el editor y visor existentes. La web publicada sigue en P0.

## Recorrido

1. Abrir **Biblioteca → Ejemplos** y elegir una ficha con **Abrir copia**. Los ejemplos corresponden al [Raíl con base asimétrica](../public/example-rail.json), [AMPS y bridas](../public/example-fixings.json), [montaje básico](../public/example-assembly.json) y [fijaciones mixtas](../public/example-project.json).
2. En **Biblioteca → Mi colección**, pulsar **Añadir proyecto actual**. Añadir título y etiquetas. Un borrador guardable con conflictos conserva sus datos. Los campos incompletos deben corregirse antes de añadir la ficha.
3. Buscar por título o etiqueta, filtrar por componentes, duplicar una ficha y cambiar el título. **Editar ficha** cambia los metadatos. Para guardar una variante geométrica, abrir una copia, modificarla y añadirla como nueva ficha.
4. Pulsar **Descargar colección**. El archivo `picatinny_library_v1.json` incluye también los resultados excluidos por la búsqueda. Abrirlo desde **Mi colección → Abrir colección** en una sesión nueva. Después, abrir una copia de la ficha que se quiera editar.

**Guardar JSON** descarga únicamente el proyecto del editor. La colección vive en memoria y su botón muestra un punto cuando hay cambios pendientes de descarga. Confirmar la sustitución de una colección no cambia el proyecto abierto. El editor pide confirmación aparte si abrir una copia puede descartar trabajo. El aviso de salida depende del navegador y la descarga confirma su inicio, sin comprobar la escritura en disco. Conviene conservar los archivos antes de salir.

En el equipo de desarrollo se comprobó también la [vista previa local](http://127.0.0.1:4186/picatinny/) con el archivo de demostración `artifacts/p1-3/picatinny_ejemplos_v1.json`. Contiene solo los cuatro ejemplos públicos. Su descarga tras la importación coincidió byte a byte y las cuatro definiciones recuperadas coincidieron con los originales. Las colecciones de prueba se mantienen fuera del repositorio.

## Contrato de archivo

El [esquema de colección v1](../public/library-v1.schema.json) define la envoltura y enlaza los cuatro esquemas de proyecto. El archivo contiene `product` fijo en `alpha-tactical.picatinny.library`, `schema` igual a 1 y `entries` como lista ordenada. Cada entrada contiene `id`, `title`, `tags` y `project`. La revisión de cada proyecto es independiente de la de la colección. Se mantienen los campos inactivos, la referencia dimensional, las reglas y el catálogo de cada definición.

| Decisión técnica para esta versión | Comprobación |
| --- | --- |
| UTF-8 y 1 MiB por colección | Comprobar el tamaño antes de leer, decodificar estrictamente y verificar también el tamaño de la salida. |
| De 0 a 100 entradas | Rechazar el exceso al cargar, añadir o duplicar. Se puede descargar una colección vacía tras retirar su última ficha. |
| Identificador único de 1 a 64 caracteres | Letras ASCII, dígitos, guion o guion bajo. Editar conserva el ID. Duplicar crea otro. |
| Título de 1 a 80 caracteres y hasta 8 etiquetas de 1 a 32 | Una línea sin controles. El editor recorta espacios exteriores. Se rechazan etiquetas repetidas tras normalizar a NFC y pasar a minúsculas. Se cuentan puntos de código Unicode. |
| Proyecto individual de hasta 64 KiB | Reutilizar [lectura y escritura v1–v4](../src/project.js). Rechazar referencias, versiones, campos o bloques no admitidos. Conservar los conflictos representables. |

El [lector](../src/library.js) completa la validación antes de entregar la colección al [diálogo](../src/library-dialog.js). Ante una ficha defectuosa se indica su número desde 1 y la causa. Si el JSON completo es ilegible se informa del fallo del archivo. Cada importación puede ser sustituida por otra más reciente. Solo al abrir una copia se resuelve su geometría. El filtro, el idioma, la selección, la cámara, la vista de inspección y las mallas quedan fuera del archivo. El diálogo presenta nombres y etiquetas como texto.

## Resultados de P1-D

Los [ensayos de Node](../tests/library.test.js) y el [recorrido de navegador](../scripts/verify-library.mjs) cubrieron los siguientes casos.

| Entrada y resultado esperado | Resultado observado |
| --- | --- |
| Abrir cada ejemplo y editar una copia | Se recuperaron los cuatro proyectos originales, con las mismas versiones, en el único visor. Cancelar el reemplazo preservó el proyecto editado. |
| Añadir un borrador v4 con dos conflictos, duplicar y renombrar | El JSON conservó las personalizaciones del Raíl y de la Mordaza. Se recuperaron los dos diagnósticos y el bloqueo de la descarga geométrica. Editar la copia y añadirla conservó las seis fichas anteriores. |
| Guardar con filtros, cambiar de idioma y abrir en una sesión limpia | Misma colección de 6 342 bytes en los tres navegadores, con las seis fichas. SHA-256 `bed5c0d028b9fd0650d8848a2b45ca7d16979e27dcdbffcfe9d91c4284471f4a`. El ZIP v4 conservó la [huella anterior](ETAPA-P1-2.md). |
| Diez archivos inválidos por navegador | Se rechazaron sintaxis rota, versión futura de colección, 101 entradas, exceso de bytes, UTF-8 inválido, proyecto individual, versión futura de proyecto, coordenada dañada, ID repetido y campo externo. Se mantuvieron los bytes de la colección, el recuento editado, la revisión y la vista de sección. |
| Escrituras y lecturas simultáneas | Una respuesta retrasada no sustituyó la lectura posterior. Cancelar una retirada o una sustitución conservó el trabajo. Una ficha con etiquetas HTML se mostró literalmente. |
| Almacenamiento y tráfico | Funcionó denegando localStorage, sessionStorage e IndexedDB. Solo se observó la preferencia de idioma cuando estaba permitida. Las solicitudes de la prueba fueron recursos estáticos locales. Los títulos, etiquetas y nombres de archivo de control quedaron fuera de los eventos interceptados en las pruebas de privacidad. |
| Recuperación e interacción | Funcionó la descarga de la colección con WASM interrumpido y tras reintentar en los tres navegadores. También se verificó durante y después de perder WebGL en Chrome. Pasaron teclado, ratón, entrada táctil emulada y anchuras de 320 y 390 px. |

En Chrome se probó además una Mordaza sola, el filtro correspondiente y la protección del original al intentar abrir otra ficha durante una duplicación del editor. Con cambios pendientes solo en la colección se comprobó el aviso real de salida al recargar la página y al cerrar una pestaña abierta desde la propia vista previa. Se cancelaron ambas acciones y se volvió a descargar la ficha intacta.

## Rendimiento local y regresión

| Navegador | Grupos P1-D | Primera vista lista | Importar y listar 100 fichas |
| --- | ---: | ---: | ---: |
| Chrome 158.0.8127.108 | 8 | 491 ms | 59 ms |
| Edge 159.0.4402.72 | 7 | 537 ms | 86 ms |
| WebKit 27.2 | 7 | 456 ms | 102 ms |

Una medida por navegador en este equipo con perfiles temporales. Las 100 fichas usaron el ejemplo v4 con identificadores distintos. Los tiempos incluyen la automatización. En un ensayo aparte de 20 lecturas y escrituras de 100 fichas mixtas en Node, el heap usado tras pedir recolección pasó de 6,0 a 6,2 MiB. Son observaciones locales, sin estimación de memoria máxima en móvil.

- Pasaron **109 de 109 pruebas Node**, incluidas siete de biblioteca. Se repitieron los barridos de placa, Raíl, fijaciones, conjunto y catálogo. El último generó 59 proyectos y rechazó los 56 casos negativos previstos.
- Pasaron los 27 grupos de regresión de P0 en cada navegador, el inventario P1-A en Chrome y los 28 grupos de inspección P1-C entre los tres navegadores. En los nueve escenarios de privacidad se registraron 17 eventos interceptados por variante de ensayo con ID habilitada y bloqueada. Los otros siete escenarios dieron cero. Umami sigue pendiente.
- Trimesh 5.2.5, NumPy 1.25.2 y zipfile releyeron 278 STL y 92 ZIP de producto, las dos placas y las muestras sintéticas de inventario con 12 STL y 5 ZIP. La desviación lineal máxima observada en los controles de producto fue inferior a 0,000016 mm. Blender 2.91 detectó el control positivo y no encontró autointersecciones en 233 muestras. El importador local leyó diez STL de producto en Chrome.
- La instalación limpia desde caché con Node 24.22.1 y npm 10.8.2 reprodujo los 24 archivos de distribución por SHA-256. Se repitieron el inventario, la relectura y P1-D en Chrome. El worker geométrico y el WASM coinciden con P1.2. Los cinco archivos de `dist/assets` crecieron 22 679 bytes. Las cuatro miniaturas añaden 107 452 bytes al abrir la galería. Siguen los avisos de Vite sobre el tamaño del módulo principal y la externalización de `node:module` en Manifold.

## Reproducción

Desde la raíz, con Node 24, Chrome, Edge y el WebKit de Playwright disponibles, ejecutar en PowerShell lo siguiente. El ensayo de biblioteca sirve la compilación en 127.0.0.1, puerto 4205.

```powershell
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run build
npm run verify:inventory
npm run verify:privacy
foreach ($engine in 'chrome','msedge','webkit') {
  $env:RAIL_BROWSER = $engine
  npm run verify:inspection
  if ($LASTEXITCODE) { throw $engine }
  npm run verify:library
  if ($LASTEXITCODE) { throw $engine }
}
```

Las capturas, la muestra sintética y `verification.json` quedan en `artifacts/p1-3/<navegador>/`. El [generador de miniaturas](../scripts/preview-examples.mjs) usa Chrome local y el visor ya compilado. Ejecutar `node scripts/preview-examples.mjs` y revisar `artifacts/p1-3/gallery/` antes de actualizar las imágenes públicas. Para repetir los lectores externos, véanse [P0](ETAPA-6.md) y [P1-A](ETAPA-P1-0.md).

El [flujo de comprobación](../.github/workflows/check.yml) incorpora P1-D en Chrome. No se ejecutó GitHub Actions ni se publicó esta etapa. Quedan fuera las cuentas, el guardado permanente en la web, la sincronización, la publicación de colecciones y el ensayo físico de piezas y dispositivos móviles.
