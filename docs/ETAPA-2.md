# Etapa 2 · Primer Raíl sin fijaciones

**Picatinny 0.2.0 · 18 de diciembre de 2026 · Resultado favorable para la geometría digital ensayada**

El editor permite configurar un Raíl, inspeccionarlo en un único visor, descargar la pieza y recuperar las entradas desde un archivo local. La [ficha de modelo](RAIL.md) identifica la referencia dimensional, las convenciones del generador y las limitaciones. Los [criterios de prueba](ACEPTACION.md) se fijaron antes de medir.

## Resultados por criterio

| Criterio | Alcance de la comprobación ejecutada | Resultado |
|---|---|---|
| AC-01 · Raíl solo | Abrir en una sesión limpia, editar y descargar sin cuenta. Intentar añadir instancias extra en el archivo. | Una pieza y un STL. Se rechazaron los datos adicionales. Quedan los recorridos de Mordaza y conjunto. |
| AC-02 | Siete casos sintéticos con mínimo y paso distintos. Tres entradas por cada uno de los 64 umbrales de la referencia. Nueve pares de extremos y ediciones en ambos sentidos. | 192 casos de frontera correctos. Repetir la cantidad conservó el sobrante. Cambiarla fijó la medida mínima. La posición de los centros se mantuvo al variar los extremos. |
| AC-03 · Sin fijaciones | Nueve pares de extremos con tres configuraciones de base, cambio de espesor, crecimiento lateral independiente y vuelta a la mínima. | Las 27 combinaciones conservaron las secciones de control. La base acaba en los bordes del cuerpo. La conservación de fijaciones se comprobará al incorporarlas. |
| AC-11 · Pieza individual | STL binario generado con Node y descargas reales en cuatro navegadores. Lectura con STLLoader, Trimesh y el importador de Kiri:Moto. | Un sólido por archivo, coordenadas en mm, sin pérdida detectada en los controles. ZIP y conjuntos quedan pendientes. |
| AC-12 · Archivo v1 | Configuración inicial, personalizada y con conflictos. Archivo nuevo, recarga, 50 ciclos por definición en Node y entradas ajenas, truncadas, excesivas o incompatibles. | Se recuperaron los parámetros y conflictos. Las cargas rechazadas conservaron el proyecto activo. Quedan las personalizaciones de fijaciones y la duplicación del proyecto completo. |

Se ejecutaron **33 pruebas de Node**, todas favorables y sin omisiones, incluidas las 22 de la primera etapa. La [serie de modelos](../scripts/verify-rail.mjs) añade un recorrido de 1 a 64 ranuras con ampliación unilateral y 400 configuraciones reproducibles con semilla 8121. Las 464 generaron mallas que superaron las comprobaciones del motor. Se exportaron y recargaron por separado 48 pares de archivos STL y JSON. Estos recuentos se solapan en la cobertura.

## Evidencia independiente

La comprobación de [Trimesh](../scripts/check_rail.py) leyó **64 archivos STL** sin reparación. Son los 48 modelos de Node y 16 descargas web, cuatro por navegador. El control confrontó los datos binarios, normales y conectividad. Midió las intersecciones de rectas con las caras del sólido para verificar los dos planos del perfil, la longitud, cada ranura, el espesor de base y las terminaciones. Calculó el volumen por el área de los polígonos y las longitudes del JSON.

| Medición | Límite previo | Mayor desviación observada |
|---|---|---|
| Coordenadas de control | 0,0001 mm | 0,00001524 mm |
| Anchos y separaciones de ranuras | 0,0002 mm | Todas las comparaciones cumplieron el límite |
| Volumen | Mayor de 0,001 mm³ y 0,001 % | 0,00000973 % |

Se ensayaron dos geometrías límite, otra con crecimiento hacia −Y y una serie junto a los umbrales de 1, 2, 3, 6, 32 y 64 ranuras. Las entradas inferiores al mínimo y las que alcanzan 65 ranuras se verificaron como errores, sin generar archivo.

El [control de autointersecciones](../scripts/check_intersections.py) con Blender 2.91.0 detectó el cruce artificial de dos triángulos y no señaló solapes en los 48 STL. Se utilizó un árbol de volúmenes envolventes con margen de 0,00001. Es un detector complementario con precisión finita.

El [importador de Kiri:Moto](https://docs.grid.space/kiri-moto/apis/) leyó los dos STL descargados con Chrome en una sesión de prueba sin red para el análisis. El [ensayo](../scripts/verify-import.mjs) comparó todas las coordenadas del lector con las del STL antes de centrar. Tras centrar, el mayor cambio descontando la traslación fue de 0,00000191 mm. Se conservaron los 180 y 188 triángulos. Se bloquearon expresamente la descarga del WASM auxiliar y los workers del laminador. El registro recoge esos avisos. Se comprobó la importación y no se realizaron laminación, generación de trayectorias ni impresión. Slic3r no llegó a abrir los modelos por un fallo de carga de DLL. La revisión automática rechazó su ejecución fuera del aislamiento por el riesgo del ejecutable descargado sin verificar.

| Muestra | Dimensiones exteriores X × Y × Z en mm | Volumen medido en mm³ | SHA-256 del STL |
|---|---|---|---|
| Inicial | 60,0456 × 21,209 × 12,3218 | 10 894,317 | `284611225691323a8188f4d15b1c577b8e20bf28018a4b89ab72a9c694576da8` |
| [Ejemplo asimétrico](../public/example-rail.json) | 67,3857 × 30,4404 × 17,3218 | 17 087,025 | `726241ea00ba33f123969bc34a1d7d0b4d681f1f815459c066a87c7111b36f1a` |

En el segundo ejemplo la base mide 27,6718 mm y crece solo hacia +Y. La cara exterior del lado −Y del perfil sobrepasa el borde de la base. De ahí que el ancho envolvente sea mayor que el de la base.

## Aplicación web

El [recorrido de Playwright](../scripts/verify-browser.mjs) se ejecutó en Windows x64 con Chrome 158.0.8127.108, Edge 159.0.4402.55, Firefox 162.0.1 y WebKit 27.2. Se probó la compilación servida en `/picatinny/`. Se revisó además el modelo inicial en el navegador integrado. El tamaño móvil de 390 × 844 se simuló en escritorio.

- Los cuatro navegadores descargaron los mismos bytes que Node para las dos configuraciones de control. Cambiar las vistas, las aristas y el idioma mantuvo la revisión y el archivo. Reabrir el JSON tras una recarga reprodujo el STL.
- Un borrador con dos errores mantuvo ambos valores. Corregir uno conservó el bloqueo. Se comprobó que un campo incompleto oculto al cambiar de opción se puede recuperar desde su aviso.
- Al interrumpir deliberadamente el WASM aparecen errores de red esperados en la consola. Se deshabilitó el STL, siguió disponible el guardado JSON y **Recalcular** recuperó el modelo tras restituir el recurso.
- El recorrido solo permitió recursos locales estáticos. El almacenamiento local mostró únicamente la preferencia de idioma. Queda la revisión de producción con Umami.
- Se corrigió una espera de la prueba de WebKit que comprobaba el formulario antes de terminar la lectura asíncrona del JSON. El recorrido final espera el mensaje de carga. No hubo errores inesperados de página en las cuatro ejecuciones.

## Cómo repetir la comprobación

Entorno de referencia con Node 24.22.1, npm 10.8.2, Vite 8.4.4, Manifold 4.0.0, Three.js 0.187.0, Ajv 8.20.0 y Playwright 1.66.1. En otra copia se instalaron las dependencias con `npm ci --ignore-scripts --no-fund --no-audit`. Las pruebas pasaron y los 12 archivos de la compilación coincidieron por SHA-256 con los del proyecto.

Desde la raíz del repositorio en PowerShell, con Chrome y Edge instalados, se puede ejecutar la serie completa de navegador con los siguientes comandos. La variable de ubicación mantiene los navegadores de ensayo dentro de la carpeta de artefactos.

```powershell
npm ci --ignore-scripts --no-fund --no-audit
npm test
npm run build
npm run verify:rail
$env:PLAYWRIGHT_BROWSERS_PATH = "$PWD/artifacts/stage2/tmp/browsers"
npx playwright install firefox webkit
foreach ($engine in 'chrome','msedge','firefox','webkit') {
  $env:RAIL_BROWSER = $engine
  npm run verify:browser
  if ($LASTEXITCODE) { throw $engine }
}
```

La reproducción usa el puerto local 4197 para la prueba automática y cierra el servidor al finalizar. Para explorar la interfaz, `npm run preview` usa el puerto 4186.

La lectura externa se hizo con Python 3.11, Trimesh 5.2.5 y NumPy 1.25.2. El primer comando de verificación sin nombres de navegador analiza únicamente los 48 STL de Node. El ejemplo incluye las cuatro carpetas de descarga.

```powershell
python -m venv artifacts/check-env
./artifacts/check-env/Scripts/python.exe -m pip install -r scripts/requirements-check.txt numpy==1.25.2
./artifacts/check-env/Scripts/python.exe scripts/check_rail.py chrome msedge firefox webkit
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/check_intersections.py
```

Para repetir la lectura opcional del laminador, el [módulo web de Kiri:Moto](https://grid.space/lib/kiri/run/engine.js) debe estar en `artifacts/stage2/tmp/kiri-engine.js`. Ejecuta `node scripts/verify-import.mjs` después del recorrido de Chrome. El ensayo comprueba la huella exacta del módulo antes de cargarlo. Si el proveedor lo actualiza se requiere revisar la nueva versión. El módulo queda fuera de la aplicación y del repositorio.

Los resultados se escriben en `artifacts/stage2/`. Allí se encuentran `report.json`, `trimesh.json`, `intersections.json`, `import.json`, los modelos de `models/` y las descargas, capturas e informe `browser.json` de cada navegador.

## Límites

La compilación mantuvo los dos avisos de la etapa 1. El JavaScript principal mide 599,22 kB minificado y 151,48 kB comprimido. Vite excluye `node:module` de la rama para Node del cargador WASM. El uso normal del motor funcionó en los navegadores ensayados.

La revisión acredita los recorridos digitales descritos para un Raíl sin fijaciones. Siguen pendientes los ensayos físicos, las comprobaciones de fabricación y las prestaciones comerciales del perfil y de los topes. No se ha desplegado el sitio, activado telemetría ni incorporado características de la siguiente etapa.
