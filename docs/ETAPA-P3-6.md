# P3.6 · Acta de madurez y reversión local

**ALPHA WOLVES TACTICAL** · Alpha Wolves · Autonomía en común.

[P3.5](ETAPA-P3-5.md) cerrada por el responsable. **P3.6 cerrada y aceptada digitalmente.** [C](SEGUIMIENTO-P3.md) corregida. El responsable autorizó posteriormente la publicación de P3 0.31.0. Esta acta registra las pruebas de la candidata previa al cambio de versión. Umami sigue desactivado.

## Decisión por uso

| Uso | Resultado | Límite o decisión |
|---|---|---|
| Crear y reutilizar proyectos | Favorable en las tareas automatizadas. Migración a v23, recuperación de borradores y colección de diez entradas. | Conservar el v22 original aparte para volver a P2. El guardado de P3 siempre produce v23. |
| Integrar en CAD | Favorable en el conjunto ensayado. Sólidos y conjuntos reabiertos en mm. | CadQuery 2.8.0 utiliza también Open CASCADE. Es otra ruta de importación, con una familia de motor común. No acredita otros CAD. |
| Preparar impresión | Condicionado a revisar las capas, en especial al acercar oblongos al borde. | Sin recomendación de impresión automática. El aviso y la edición manual se mantienen. |
| Montaje, ajuste físico y duración | Pendientes de probetas y contrapartes reales. | No se ha fabricado ni ensayado resistencia o compatibilidad comercial. |
| Primer uso, accesibilidad y autonomía | 48 recorridos automatizados de las cuatro tareas. | Sin participantes, lector de escritorio real ni móvil físico. Sigue disponible el [protocolo](ETAPA-P3-0.md). |
| Distribución | Paquete y reversión verificados en local. | Conservar P2 como referencia de reversión. Medición pendiente de autorización independiente. |

## Incidencia C · R-03, E-01 a E-03 y AC-11

Abrir [C.json](p3-0/C.json), elegir STEP y descargar. Antes fallaban 13 de 43 Raíles largos, doce por integridad y uno por dimensiones. Se repitieron los valores y vecinos de [P3.0](ETAPA-P3-0.md). Subdividir los arcos o trasladar el origen por sí solo dejaba fallos. Para el cuerpo de 643,3457 mm y puntas de 6,6144 mm persistía el error dimensional. La intervención corrige el resultado observado sin atribuir una causa interna concreta a OCCT.

[El exportador](../src/step-kernel.js) conserva el primer sólido que supera sus controles. Ante un fallo de integridad, dimensiones o agotamiento de las subdivisiones por recorte, únicamente en el Raíl con extremo libre suave, intenta otra [secuencia de construcción](../src/step-shapes.js). Trabaja cada extremo sobre un prisma corto en coordenadas locales, separa los cortes de los flancos de los superior e inferior y traslada el resultado a su posición para unirlo. Se conservan las comprobaciones de sólido, medidas, volumen y relectura, así como las tolerancias. Si no se superan, la descarga sigue bloqueada. No cambia la definición del proyecto ni el generador de mallas.

- [Matriz completa](../scripts/matrix-p3-6.mjs) regenerada sin reutilizar sólidos. **1.335 STEP de 687 grupos, cero rechazos**. La [reimportación nativa](../scripts/check_p3_6.py) contrastó sólidos, topología, medidas, volumen, superficies previstas, secciones y 1.161 pares. Sin fallos. Se usaron las secciones de doble arco vigentes de P3.0.
- 43/43 STL cerrados y 43/43 STEP válidos en la serie larga, con comprobación de ambas puntas, transición inferior y cotas. Diferencias relativas máximas de volumen respecto al modelo inferiores a 4 × 10⁻⁷ para STL y 1,12 × 10⁻⁹ para STEP. Son errores numéricos.
- [Prueba de navegador](../scripts/verify-p3-6-ends.mjs) en Chrome y WebKit. Coincidencia con la matriz para C y para 5,0001 y 6,6144 mm en el cuerpo de 643,3457 mm, descontando fecha e identificador del traductor. En C se comprueban cancelación, bloqueo deliberado del WASM, aviso en ficha, ausencia de descargas espurias, STL y JSON idénticos y reintento correcto. El guion antiguo de P3.0 exige reproducir el rechazo y queda como referencia histórica.
- Repetición desde el servidor local de revisión en ambos motores. Cada descarga de C ocupa 1.810.904 bytes y coincide tras normalizar con la reimportada.

## Regresión de la candidata

Node 24.22.1, Chrome 159.0.8154.113 y WebKit 27.2 de Playwright en Windows. Español e inglés, 320, 390 y 1440 px, teclado, tacto emulado y comprobación adicional a 720 px en P3.2. **322 pruebas unitarias aprobadas**, ninguna omitida. Las cantidades siguientes corresponden a series que se solapan.

| Criterios | Evidencia comprobada |
|---|---|
| AC-01 a AC-03 | Raíl, Mordaza y conjunto. Umbrales de longitud, nueve pares de extremos, bases, orejetas, asiento de tubo, puente y bridas. 400 muestras de longitud. Lectura independiente de 56 archivos de Raíl. |
| AC-04 y AC-05 | Cuatro arquitecturas, divisiones, cierre y fijaciones. Serie de 26 archivos con 150 cortes. Catálogo con 75 proyectos, 120 STL y 43 ZIP. |
| AC-06 a AC-09 | Incidencias A y B, ambos órdenes de reparación, cancelación, regeneración del bloque afectado, manuales, borrador y bloqueo. Reimportación P3.1 de 16 pares STL/STEP, 116 posiciones y 8 pares de componentes. |
| AC-10 | Visor compartido, sección, explosión, aristas, aislamiento, prueba temporal, recuperación de WebGL y retorno al proyecto. P3.2 con axe-core, lector virtual y 12 pares STL/STEP, 52 posiciones y 12 pares de componentes. |
| AC-11 | Pieza, grupo, conjunto, inventario y exclusión de referencias. ZIP frente a originales. Serie de conjuntos de 30 proyectos, 82 STL y 52 ZIP. 25 STEP y 21 pares por navegador en el control estándar. Ficha P3.4 con 50 pares STL/STEP, 24 posiciones, 94 pares de componentes y seis PDF de Chrome, siete páginas. Matriz C y CAD externo descritos aparte. |
| AC-12 | Restaurar, duplicar, rechazar archivos incompatibles o excesivos, colección, retorno tras ejemplos, archivo de 21 definiciones y diez entradas, migración y reversión. |
| AC-13 | Trabajo sin conexión tras la carga de recursos, red local, almacenamiento, fallos y cancelación. Sin diseños en servidor. La preferencia de idioma puede guardarse localmente. Las pruebas de eventos usan interceptación y configuración de ensayo. No se activó medición en la candidata. |
| AC-14 | Ajustes −0,20 y +0,40 mm y retorno al valor inicial. Anchos medidos de 4,3, 4,9 y 4,5 mm. Comprobación geométrica y de capas separada de las mediciones físicas. |

Se actualizaron las pruebas antiguas que daban por supuesto el castellano en la raíz y la comparación de un ejemplo v22 antes de migrar. En las orejetas se verifica el reparto automático completo tras retirar +Y y su conservación si sigue siendo viable al recuperarlo. El patrón radial comprueba ahora los tres conflictos simultáneos de altura, cierre y borde. Se conserva la selección del campo que corrige la altura. Las 17 series de interfaz específicas de familias y accesorios pasaron en ambos motores.

### CAD y laminado

La repetición de [P3.5](ETAPA-P3-5.md) toma la ficha y las descargas de esta misma candidata. CadQuery y trimesh abrieron 80 pares STL/STEP, con 184 puntos de control y 114 pares de componentes. Desviación máxima de cotas inferior a 0,0000018 mm. Kiri:Moto procesó 40 entradas de Chrome, **2.884 capas** con el perfil de referencia de P2.6. Sin impresión.

En los tres repartos automáticos de oblongos, con márgenes de 0,01 o 0,21 mm, **0 de 38 capas** presentaron los dos cruces de trayectoria evaluados. En el control manual de centros −20, 0 y 20 mm, con margen de 2,5728 mm y ancho de 4,9 mm, se recuperaron **38 de 38**. Revisar la vista del laminador y alejar los centros del borde si hace falta. Este perfil de laminado no determina un mínimo geométrico universal.

## Medición y distribución

[Medición local](../scripts/measure-p3-6.mjs) con Chrome, Raíl inicial, 390 × 844, caché fría, archivos sin comprimir. Una ejecución por condición. Se mide desde la navegación hasta habilitar la descarga y desde la petición de STEP hasta el evento de descarga. No se pidió el motor CAD al elegir el formato. Una petición del WASM de 22.942.327 bytes al descargar en cada ejecución.

| Condición | Editor | Primer STEP | Máximo observado de memoria privada |
|---|---:|---:|---:|
| Sin limitación añadida | 0,93 s | 1,21 s | 437 MiB |
| CPU de página ×4, espera de 70 ms y 10 Mbit/s por respuesta | 5,02 s | 23,03 s | 387 MiB |

La memoria suma muestras de los procesos del navegador en Windows. No mide exclusivamente el motor CAD y puede omitir picos. Las descargas en paralelo comparten el equipo con otras pruebas. La limitación de CPU de página no equivale a ralentizar todos los trabajadores. No interpretar las diferencias como una mejora de memoria. En otra prueba se limitó la memoria WASM de Chrome a 1.600 páginas de 64 KiB (100 MiB). La serie pasó. Con 1.599 páginas se verificó el fallo de asignación y la conservación del STL.

- Dos instalaciones limpias con el mismo bloqueo y fuentes en caché dieron **73/73 archivos idénticos por SHA-256**. Al reconstruir desde el ZIP de la aplicación con las dependencias instaladas, coincidieron los 63 archivos de aplicación. Se repitió la compilación en el directorio principal. Los 73 recursos de la candidata se descargaron y cotejaron desde el servidor local bajo `/picatinny/`, incluidas ambas páginas.
- Revisión técnica de [distribución OCCT](DISTRIBUCION-OCCT.md). Manifold 4.0.0, Three 0.187.0 y replicad-opencascadejs 1.2.1. Ambos WASM idénticos a los de P2. Diez descargas de fuentes y avisos verificadas, referencias de procedencia, integridad de archivos, licencias y enlace al código de la aplicación. Se usaron los archivos fuente con huella conocida. No se recompiló OCCT desde C++ ni se realizó un dictamen jurídico.
- [SEO-01 y SEO-02](SEO-P3-4.md). Controles comunes y transición de identidad, HTML estático, idioma de URL, canónicas, alternativos, enlaces y sitemap. 40 comparaciones con P3.4 anterior a la integración, incluidas 8 JSON, 16 STL y 16 STEP normalizados. Se verifican ambos WASM y el trabajador de geometría frente a aquella base. El JavaScript de STEP cambia por C y se compara con la segunda compilación limpia. La comprobación de SEO histórica conserva por defecto la igualdad completa.
- [Reversión](../scripts/verify-p3-6.mjs). P2 local de referencia 0.30.0 v22 con SEO, basada en 5a92819. Cuatro ciclos P2 → P3 → P2 → P3 en un mismo origen con caché, dos motores y dos idiomas. P2 rechaza proyecto y colección v23 y conserva el proyecto y la biblioteca v22. P3 recupera el proyecto, STL y colección guardados y abre una entrada de la colección. Se verificó la ausencia de solicitudes externas y de almacenamiento de diseños en el escenario. No se modificó Pages.

## Repetición

Usar copias de ensayo independientes con el bloqueo del proyecto. Preparar Chrome, WebKit y los lectores de P3.1 a P3.5, el perfil de Kiri:Moto, fuentes verificadas de distribución, la referencia P2 en `artifacts/p3-6/p2` o `P2_DIST` y la base de SEO de P3.4 en `artifacts/seo/baseline`. Dejar vacío el identificador de Umami. Ejecutar las órdenes de [.github/workflows/check.yml](../.github/workflows/check.yml) en la candidata. Repetir las comprobaciones web con `RAIL_BROWSER=webkit`. En la segunda copia repetir instalación, compilación y distribución. Requerir salida cero en cada paso.

```powershell
0..2 | ForEach-Object { node scripts/matrix-p3-6.mjs $_ 3 }
0..3 | ForEach-Object { node scripts/matrix-p3-6.mjs $_ 4 --noses }
python scripts/check_p3_6.py 3 4
node scripts/verify-p3-6-ends.mjs
$env:P36='1'
node scripts/p3-0-ends.mjs
python scripts/check_p3_0_ends.py
node scripts/measure-p3-6.mjs
node scripts/check-p3-1-archive.mjs
foreach ($engine in 'chrome','webkit') {
  $env:RAIL_BROWSER=$engine
  foreach ($suite in 'browser','review','refactor','p3-1','p3-2','p3-3','p3-4','p3-5','p3-6','seo') {
    node "scripts/verify-$suite.mjs"
  }
}
$env:RAIL_BROWSER='chrome'
foreach ($limit in 'limited','oom') {
  $env:STEP_MEMORY=$limit
  node scripts/verify-step.mjs
}
Remove-Item Env:STEP_MEMORY
node scripts/verify-p3-3-return.mjs
node scripts/probe-p3-5.mjs
node --expose-gc scripts/verify-plate.mjs
foreach ($area in 'rail','fixings','assembly','catalog') { python "scripts/check_$area.py" chrome webkit }
python scripts/check_inventory.py
python scripts/check_p3_1.py
python scripts/check_p3_2.py
python scripts/check_p3_4.py
python scripts/check_p3_4_print.py
$env:P34_CONTROL='artifacts/p3-4'
python scripts/check_p3_5.py
node scripts/slice-p3-5.mjs
python scripts/report_p3_5.py
$env:P36_REPEAT_DIST='../repeat/dist'
python scripts/check_seo.py
```

Para los PDF se necesita pypdf. El control de P3.5 utiliza el entorno de CadQuery. La lectura STEP estándar por navegador usa la función `browser` de [check_step.py](../scripts/check_step.py) con la matriz consolidada. Los resultados locales están en `artifacts/p3-6/`. El ZIP de evidencias incluye el acta, entradas de C, informes y huellas. Los ficheros intermedios voluminosos se conservan en la copia de prueba.
