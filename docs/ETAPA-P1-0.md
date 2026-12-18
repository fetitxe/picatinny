# P1.0 · Inventario y continuidad

**Resultado P1-A local · 0.7.0.** Se mantienen los tres modos civiles de P0, el formato de cada descarga y los cuatro lectores de proyecto. El cambio permite comprobar el visor y los archivos con cantidades variables de piezas. No incorpora nuevas geometrías al producto, exportación CAD, biblioteca ni cambios en la publicación. Umami queda pendiente.

## Qué se comprobó

| Caso | Resultado observado |
|---|---|
| Raíl, Mordaza bipartida y conjunto | 1, 2 y 3 piezas físicas. Mismos nombres, milímetros y posiciones. Los herrajes de comprobación quedaron fuera de los archivos. |
| Tres sólidos de ensayo con un solo propietario | El panel reconoció una Mordaza sola. Las acciones de conjunto se ocultaron. El ZIP de la Mordaza contenía las tres piezas. |
| Raíl y tres sólidos de la Mordaza | Tras ocultar una pieza, aislar la Mordaza recuperó sus tres sólidos. El ZIP completo conservó cuatro. |
| Caso anterior y un auxiliar sintético | Se seleccionó la pieza central en la vista superior. Aislar la Mordaza dejó visibles tres piezas. Los ZIP de componente y proyecto conservaron tres y cinco entradas respectivamente. |
| Retorno a la vista completa | Coincidencia de la captura del lienzo antes y después en cada caso. Three.js registró 7, 9, 11 y de nuevo 7 geometrías al pasar de 3 a 4, 5 y 3 piezas. Se cuentan también cuadrícula y contornos. |
| Modelo incompleto o incoherente | Rechazo de IDs desconocidos, extras, repetidos, ausentes o desordenados, nombres inseguros, ámbitos inexistentes y exceso de capacidad. La placa de prueba tiene ID explícito. Se forzó un fallo en la última pieza del ZIP y se comprobó la recuperación. |
| Revisión obsoleta | La edición invalida inmediatamente la descarga. Una respuesta anterior se descarta incluso si el inventario coincide. Un inventario erróneo de la revisión actual no llega al estado de modelo disponible. |
| Dos conflictos y versión futura | Un oblongo del Raíl invade el perfil y una tuerca de la Mordaza invade el cierre. Chrome rechazó el archivo de ensayo v5, conservó ambos errores y descargó el mismo JSON v4 byte por byte. Tras recargar la página y abrirlo, continuaron los dos errores y el bloqueo de la geometría. |
| Borrador grande | Muestra v4 del ejemplo de conjunto con 9 familias por componente, 16 posiciones por familia, dos activas en cada una y coordenadas −999999,9999. Se conservaron las 288 posiciones, los 51 813 bytes y los 304 errores y 6 avisos. Se comprobó también la frontera de 65 536 y 65 537 bytes. |

Los [sólidos de ensayo](../tests/inventory-fixture.js) son tetraedros separados, con posiciones controladas. El [ensayo de Chrome](../scripts/verify-inventory.mjs) carga una entrada compilada en memoria para el panel y el visor. El borrador y la medición del worker utilizan la compilación real. Se comprobó la ausencia de los identificadores sintéticos en el JavaScript de distribución. Estos ejemplos no validan una Mordaza tripartida ni un accesorio físico.

## Continuidad con P0

El [control automático](../tests/inventory.test.js) compara las cuatro descargas completas con las huellas SHA-256 fijadas en la evaluación sobre `b0a1982`. Se cotejó el contenido del JSON original y la estabilidad del segundo guardado. Todas las huellas de exportación coincidieron.

| Proyecto | Triángulos | Archivo | SHA-256 de referencia, abreviado |
|---|---:|---:|---|
| [v1](../public/example-rail.json) | 188 | STL de 9 484 B | `726241ea00ba33f1` |
| [v2](../public/example-fixings.json) | 2 300 | STL de 115 084 B | `725a205d80c070fd` |
| [v3](../public/example-assembly.json) | 1 828 | ZIP de 92 040 B | `76ae3b06c1339550` |
| [v4](../public/example-project.json) | 7 692 | ZIP de 385 240 B | `c1fa9829a0fe87c0` |

El [inventario](../src/inventory.js) se deriva de la definición resuelta. No se guarda dentro del JSON. El propietario determina el grupo y el ID identifica una pieza. El origen nominal ya está aplicado en los vértices. El visor puede centrar, ocultar y resaltar sin cambiar el contenido exportable. Para un componente con varias piezas, el ámbito del propietario selecciona todas y `part:<id>` selecciona una sola.

**Política de versiones.** Abrir, inspeccionar o guardar sin modificar los datos de diseño conserva la versión. Los lectores v1–v4 siguen validando producto, esquema, referencia, catálogo, reglas y unidades. El ensayo rechaza una versión futura, información futura bajo el esquema actual y extensiones desconocidas del proyecto en memoria. El archivo activo se sustituye únicamente tras una lectura válida y, cuando proceda, la confirmación de descarte. Ante el primer cambio persistente de P1 que lo requiera, habrá que definir una nueva revisión, ofrecer una actualización explícita y conservar el original. P1.0 no implementa un lector v5 ni convierte archivos automáticamente.

## Límites y mediciones

| Recurso | Control aplicado |
|---|---|
| Proyecto JSON | 64 KiB en UTF-8. El guardado coteja la representación final con el mismo límite de lectura. Sin recorte de datos. |
| Cálculo | 15 s por revisión en el controlador. Se descartan respuestas tardías. |
| Inventario | Hasta 16 piezas físicas como límite interno. P0 conserva sus tres configuraciones. |
| Mallas indexadas | 16 MiB acumulados para posiciones Float32 e índices Uint32. Se carga el coste de cada sólido en el contador común antes de extraerlo de Manifold. |
| STL binario | 16 MiB por pieza, incluidos los 84 bytes iniciales y 50 bytes por triángulo. |
| ZIP completo | 32 MiB, incluidos nombres, cabeceras, directorio y registro final. El modelo se comprueba antes de habilitar los archivos. Al exportar se calcula el tamaño del ámbito elegido y se escribe cada STL directamente en el búfer final. |

Se han conservado los límites anteriores de lectura, espera y STL. Los límites de piezas, malla agregada y ZIP son decisiones técnicas revisables. Acotan la representación transferida y la salida, con un máximo combinado de 48 MiB para una copia de ambas. La cifra excluye el trabajo interno de Manifold, la validación topológica, la memoria del navegador, los objetos Blob y la GPU. El total residente puede ser superior. Antes de ampliar los límites, repetir las pruebas con casos reales de la familia que justifique el cambio.

### Referencia para la siguiente evaluación

Equipo Windows x64, Intel Core i7-10750H, Node 24.22.1, npm 10.8.2 y Chrome 158.0.8127.108 en local. Se midió el ejemplo v4 con 138 288 bytes de malla indexada. Cada tanda utilizó cinco workers nuevos y diez cálculos reutilizando el último. El tiempo comprende la solicitud y recepción de la malla, incluida la creación cuando corresponde. El ensayo no mide una primera visita por internet.

| Ensayo | Mediana en el árbol de trabajo | Máximo | Mediana en copia limpia | Máximo |
|---|---:|---:|---:|---:|
| Con reinicio | 402,2 ms | 440,5 ms | 337,0 ms | 345,9 ms |
| Reutilizando el worker | 279,7 ms | 456,6 ms | 165,3 ms | 176,9 ms |
| Solo escritura del ZIP en Node, diez repeticiones | 27,9 ms | 39,5 ms | 22,9 ms | 35,4 ms |

En la copia limpia se tomó una muestra de memoria tras cada generación y exportación. La memoria residente del proceso Node pasó de 194,7 a 205,5 MiB, con máximo muestreado de 206,7 MiB. El heap usado tras pedir recolección pasó de 47,2 a 47,5 MiB. Estas medidas incluyen el propio banco de pruebas. No se midió el pico absoluto del motor ni la memoria de un dispositivo móvil.

Los cinco recursos de `dist/assets` suman 1 456 526 bytes sin comprimir frente a 1 450 852 en la copia P0. El WASM de Manifold conserva su archivo de 601 953 bytes. No se carga ningún núcleo CAD. Para el estudio posterior se mantiene el criterio de cero carga CAD durante el uso de P0. Se compararán tiempos y memoria en el mismo equipo y con los mismos casos antes de fijar umbrales específicos de CAD.

## Pruebas ejecutadas

- **95 de 95 pruebas Node** sin omisiones, incluidas las 79 de P0. Se repitieron los barridos de placa, Raíl, fijaciones, conjunto y catálogo. El catálogo generó 59 proyectos y rechazó los 56 casos negativos previstos.
- **27 grupos por navegador** en Chrome 158.0.8127.108, Edge 159.0.4402.55 y WebKit 27.2. Se repitió la regresión de [AC-01 a AC-14](ACEPTACION.md), incluida la interrupción intencionada y recuperación de WASM. El ensayo específico de inventario se ejecutó en Chrome.
- **Relectura independiente** con Trimesh 5.2.5, NumPy 1.25.2 y zipfile. En las series de producto se comprobaron 278 STL y 92 ZIP. La desviación lineal máxima observada en los controles fue inferior a 0,000016 mm. También se releyeron las dos placas. En los 12 STL y 5 ZIP sintéticos se verificaron las cuatro caras, coordenadas, orientación, volumen, nombres, orden, CRC y coincidencia con cada archivo individual.
- **Blender 2.91** detectó el control positivo y no registró autointersecciones en 233 muestras. El [importador sin conexión](ETAPA-2.md) leyó diez STL de producto en Chrome.
- **Privacidad** con nueve escenarios locales. Se interceptaron 17 intentos en cada variante de ensayo habilitada y bloqueada. Los otros siete escenarios, incluido el caso sin ID, dieron cero. No se conectó un sitio real de Umami.
- **Reproducibilidad** con instalación limpia desde caché, sin red ni scripts de instalación. Se repitieron las 95 pruebas, la compilación y el ensayo de Chrome. Los 19 archivos de distribución coincidieron por SHA-256. Persisten los avisos de Vite sobre el tamaño del módulo principal y la externalización de `node:module` en Manifold.

## Cómo repetir

Desde la raíz, con Node 24 y Chrome instalado, ejecutar en orden los comandos siguientes. Para la última línea se necesita Python con Trimesh y NumPy. El ensayo de Chrome abre un servidor temporal en 127.0.0.1, puerto 4199.

```powershell
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run build
npm run verify:inventory
python scripts/check_inventory.py
```

El informe de tiempos, muestras de memoria, imágenes y descargas queda en `artifacts/p1-0/`. Para los barridos, los tres navegadores, privacidad y lectores externos, repetir los [comandos locales de P0](ETAPA-6.md). El flujo de comprobación de GitHub incorpora el ensayo de inventario de Chrome. No se ejecutó Actions ni se publicó esta etapa. Los resultados son digitales y no acreditan ajuste físico, resistencia ni compatibilidad universal.
