# P3.1 · Distribuciones coherentes y reparación independiente

Desarrollo local en `revision-pre-p3`. P3.0 cerrada. Véanse la [referencia de partida](ETAPA-P3-0.md) y el [seguimiento de A, B y C](SEGUIMIENTO-P3.md). Sin cambios de esquema, publicación, analítica ni ampliaciones de catálogo.

## Qué cambia en el editor

### A · Acceso al tubo y otras reservas

[Reproducir con A](p3-0/A.json) · PR-02, PR-04, V-01 y V-02.

Cargar de nuevo el original para cada recorrido. Cambiar Ø25 a Ø40 de una vez, vaciando y tecleando 40 o pasando por 39 en la misma edición. Los dos pasantes M4 pasan de Y = ±22,25 a ±26 mm en esta probeta. Los tres archivos resultantes son idénticos dentro de cada perfil.

- Mientras se escribe, la referencia es el reparto al entrar en la edición. Al salir del campo o cambiar de proyecto se descarta esa referencia. Una edición ya terminada establece un nuevo punto de partida.
- Se vuelven a comprobar los cortes con las reservas reales del soporte. Un bloque automático que sigue siendo viable conserva sus puntos. Si se invalida, se ensaya un reparto completo con los otros bloques presentes. Los manuales se mantienen.
- A Ø55, al faltar espacio, se conserva el último reparto, aparecen los dos problemas de acceso y queda disponible el JSON. Se puede corregir la medida o mover puntos. Si se personaliza el primer punto con X = 2 mm antes de cambiar a Ø40, solo una regeneración expresa sustituye la personalización.
- Se verificaron también desplazamientos del puente inferior, pasos para bridas, cambios de ajuste de −0,20 a +0,40 mm y bloques vecinos independientes. En la probeta con tres oblongos coinciden la propuesta, el cambio de cantidad y la regeneración. No se ha fijado un nuevo margen general a partir de A.

### B · Recuperar un borrador con dos errores independientes

[Reproducir con B](p3-0/B.json) · M-06, V-03, AC-07 y AC-08.

Cargar el original. En cada paso cancelar primero, comprobar que el proyecto se conserva, repetir y confirmar. Guardar y abrir el JSON después de la primera reparación. Repetir en orden inverso desde el original.

| Primer bloque confirmado | Qué queda al recargar | Segunda acción |
| --- | --- | --- |
| Avellanados del Raíl | Cierres en X = 0 y 1 mm. Persisten `boltMotion`, `boltPitch` y `noMount` | Regenerar los cierres |
| Cierres de la Mordaza | Superposición de fijaciones del Raíl, `collision` | Regenerar los avellanados |

La primera reparación conserva el otro componente y permite guardar. El CAD sigue bloqueado. Tras la segunda se obtiene el mismo JSON por ambos caminos y dos ejes en X = ±15,0114 mm. En ambos órdenes la cancelación deja la definición intacta.

**Criterio de reparación.** Se contrasta el conjunto antes y después. Se identifica el error por componente, tipo, campo, bloque, punto, contraparte y límites cuando existen. Un problema ajeno que ya estaba presente puede permanecer. La operación se rechaza si persiste un problema del bloque, incluyendo su participación como segunda parte de una colisión, o si surge un problema nuevo.

Cuando los centros manuales impiden cualquier montaje se prueba temporalmente una fila automática para comprobar que la reparación del Raíl admite montaje y recorrido de los mandos. Se valida de nuevo con los centros originales antes de ofrecer el cambio. La prueba temporal nunca sustituye esos centros. Una dependencia real requiere corregir los cierres o las fijaciones indicadas. También se ensayó la pérdida de cara, el barrido de la leva, el pomo y una colisión independiente en la misma Mordaza.

## Implementación y límites

- [Fijaciones](../src/fixings.js) evalúa las reservas y conserva los bloques independientes. [Conjunto](../src/assembly.js) verifica las propuestas, las filas alternativas, las reparaciones y sus dependencias. El selector existente utiliza la misma entrada de regeneración.
- [Editor](../src/editor.js), [fijaciones](../src/fixing-editor.js) y [cierres](../src/fastening-editor.js) gestionan la edición y la confirmación. Los mensajes de corrección están disponibles en español e inglés.
- Se mantiene JSON v23 y la búsqueda acotada. Que el reparto automático no encuentre una solución no demuestra imposibilidad geométrica. No se modifican cotas de catálogo ni tolerancias de aceptación. Las verificaciones son digitales y no acreditan ajuste físico, resistencia o facilidad de uso.

## Verificación local

| Prueba | Resultado |
| --- | --- |
| Construcción y pruebas de modelo | Compilación correcta con aviso de tamaño de fragmentos de Vite. 309 pruebas superadas, incluidas [7 nuevas](../tests/p3-1.test.js), sin omisiones |
| [Recorridos A y B](../scripts/verify-p3-1.mjs) | Chrome 159.0.8154.113 y WebKit 27.2 en Windows. ES y EN en 320 × 844, 390 × 844 y 1440 × 1000. 12 perfiles, 36 recorridos de A, 24 de B y 48 cancelaciones de reparación |
| Interacción y privacidad | Activación táctil emulada o Intro en las reparaciones, diagnósticos con rol de alerta, sin desbordamiento horizontal al final del recorrido. Ninguna petición externa ni error de página en la matriz. Recarga del archivo A y guardado sin red tras cargar los recursos en los 12 perfiles |
| [Archivos anteriores](../scripts/check-p3-1-archive.mjs) | 8 ejemplos públicos, 10 de P2 y 3 de la revisión previa. Los 21 abren sin errores y guardan en v23 con segunda lectura estable. Las 10 entradas de la colección coinciden con sus ejemplos |
| Regresión de interfaz | Vista previa y cancelación, edición, guardado de conflictos, selección, visor, descarga, límites de archivo, rechazo de JSON dañado o de más de 64 KiB, interrupción y recuperación de WASM. Pérdida de WebGL inducida y restauración en Chrome |
| STEP | Carga diferida, cancelación, revisión invalidada, bloqueo del motor, conservación de STL y JSON y reintento. Los fallos de red provocados aparecen en los registros |
| [C](SEGUIMIENTO-P3.md#c--exportación-cad) | Rechazo reproducido en ambos motores. Sin entrega de STEP defectuoso. JSON y STL idénticos antes y después. Los STL coinciden también con los de P3.0. Incidencia abierta |

### Comprobación geométrica de las descargas

En 1440 px y español se descargaron cinco diseños por motor. Diámetro, pasos y oblongos producen un Raíl cada uno. El puente añade una contraparte y B incluye el Raíl y dos mitades de Mordaza. Se descomprimieron los ZIP y se comprobaron nombres, orden e integridad.

La [reimportación](../scripts/check_p3_1.py) leyó las mallas con trimesh y los sólidos con OCP. Las 16 parejas STL y STEP pasaron el control de cierre, volumen y caja en posición nominal. Se contrastaron 116 posiciones de material o vacío en ambos formatos y 8 parejas de componentes sin intersección sólida detectada. El error absoluto admitido por extremo de caja fue 0,0001 mm. Los mayores errores relativos de volumen fueron 1,27 × 10⁻¹¹ o menos en STEP y 3,30 × 10⁻⁵ o menos en STL, dentro de los límites de 10⁻⁵ y 10⁻³ respectivamente.

## Repetición

Desde la raíz, con las dependencias del proyecto, Chrome, WebKit de Playwright y el entorno Python de verificación CAD disponibles. En esta ejecución se usó Node 24.22.1. Los resultados específicos se guardan bajo `artifacts/p3-1/`. La ejecución completa se hace sin filtro de perfil.

```powershell
$env:VITE_PICATINNY_UMAMI_ID = ''
$env:PROFILE = ''
npm test
npm run build
foreach ($engine in 'chrome','webkit') {
  $env:RAIL_BROWSER = $engine
  foreach ($suite in 'p3-1','review','refactor','step','inspection','browser') {
    node "scripts/verify-$suite.mjs"
    if ($LASTEXITCODE) { throw "$suite $engine" }
  }
}
node scripts/check-p3-1-archive.mjs
python scripts/check_p3_1.py
```

Para repetir únicamente C sobre la compilación local sin sobrescribir los STL congelados, se redirige la salida de la prueba histórica en memoria.

```powershell
$env:P3_DIST="$PWD/dist"
(Get-Content scripts/verify-p3-0-step.mjs -Raw).Replace("writeFile(root+engine","writeFile('artifacts/p3-1/'+engine").Replace("from './download-pacing.mjs'","from './scripts/download-pacing.mjs'") | node --input-type=module - *> artifacts/p3-1/C.log
```

La serie histórica completa de C queda asociada al trabajo de exportación. La ronda con participantes sigue aplazada. Esta etapa se limita a P3.1.
