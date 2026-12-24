# P2.8 · Aceptación digital de Picatinny 0.30.0

ALPHA WOLVES TACTICAL · 24 de diciembre de 2026 · P2-I · Rama local `p2-local`

**Resultado técnico favorable para la selección de P2.** El usuario cerró P2.8, aceptó la verificación digital de P2 y autorizó su publicación en GitHub Pages. P1 queda como referencia de reversión. Tras la actualización de Ko-fi en P1 se reconstruyó el paquete de reversión desde a929119 y se repitió el ciclo con P1 en los tres navegadores. Esta acta recoge las comprobaciones previas al despliegue. Umami queda pendiente.

[Guía ES](../README.md) · [Guía EN](GUIDE.md) · [Colección de diez ejemplos](../public/collection-p2.json) · [Proyecto v22](../public/project-v22.schema.json) · [Colección v1](../public/library-v1.schema.json)

## Alcance

| Etapa | Resultado incluido o decisión |
|---|---|
| [P2.0](ETAPA-P2-0.md) | Se conservan las probetas, comparaciones y referencias de partida fuera del producto. Se repitieron los contratos sobre P1 y los controles geométricos aplicables sobre P2. |
| [P2.1a](ETAPA-P2-1a.md) y [P2.1b](ETAPA-P2-1b.md) | Conversión completa de proyectos y colecciones, disponibilidad por base, familias y variantes, conflictos y regeneración por bloque. |
| [P2.1c](ETAPA-P2-1c.md) | Fijaciones centrales M3 o M4 en base mínima plana. Fondo inicial, cresta opcional, X editable. 31 modelos y 80 posiciones, 12 bloqueadas. |
| [P2.1d](ETAPA-P2-1d.md) | Orejetas sobre núcleo mínimo o franja ampliada. 29 modelos. Reserva compartida con material suficiente y rechazo de boca sobre escalón. |
| [P2.1e](ETAPA-P2-1e.md) | Forma independiente en cada extremo. Suave para proyectos nuevos y recta por migración. 38 modelos, 288 posiciones y 96 bloqueos. |
| [P2.2](ETAPA-P2-2.md) | Escuadra integrada y pasante opcional. 31 piezas, 13 escuadras. El poste se usa solo para comprobar el espacio. |
| [P2.3](ETAPA-P2-3.md) y [P2.4](ETAPA-P2-4.md) | Gancho de entrada superior y tapa rígida desmontable. 31 y 44 modelos, con 13 recorridos por familia. Quedan fuera el clip elástico y cualquier garantía de retención. |
| [P2.5a](ETAPA-P2-5a.md) y [P2.5b](ETAPA-P2-5b.md) | Cierre M3 opcional y segundo eje elevado en segmentadas. 129 y 208 modelos. Se verificaron además 28 raíles de panel con retícula de 20 mm, 2–8 puntos y prioridad de extremos. [Consulta comercial pendiente](CONSULTA-INTERFAZ-RANURADA.md). |
| P2.5c | Otros mecanismos aplazados. La unión en V se trató en P2.6. |
| [P2.6](ETAPA-P2-6.md) | V opcional en las cuatro variantes e insertos ciegos centrales en la tripartida. 179 piezas, 57 casos, 1.140 posiciones de deslizamiento. Aligeramientos desactivados en las cuatro variantes. P2.6c queda condicionada a una necesidad sin resolver. |
| [P2.7](ETAPA-P2-7.md) | Cerrada con la interfaz AMPS existente para una articulación comprada. Comprobados el proyecto, tres piezas y ambos formatos en los tres navegadores. Se aplaza P2.7b. No se genera la rótula. |

Los recuentos de muestras se solapan entre lectores. Cada ficha conserva el origen de las medidas y las exclusiones de montaje. No se atribuye compatibilidad universal, licencia comercial, resistencia ni aptitud para fabricación. Siguen pendientes los prototipos y mediciones de contrapartes reales. Véase la [revisión de propiedad industrial e intelectual](REVISION-PI.md).

## Criterios del documento maestro

| Criterio | Comprobación realizada | Resultado |
|---|---|---|
| AC-01 a AC-03 | Raíl, Mordaza y ambos, recuento y longitud con umbrales, sobrantes, extremos y bases, incluida franja asimétrica con orejetas. | Inventarios, cotas y perfiles verificados en los casos de regresión. |
| AC-04 y AC-05 | División simétrica y desplazada, cuatro arquitecturas, tornillo, pomo y leva. Sin cortes, con patrón y con mezcla de familias. | Se conservaron identidades, posiciones y reservas. Se rechazaron las combinaciones incompatibles. |
| AC-06 a AC-09 | Dos bloques personalizados, cambio general, cancelación, regeneración fallida y correcta, corrección manual, piezas ocultas, errores y avisos. | Se conservaron los demás bloques. Bloqueo del CAD durante edición inválida y recuperación sin recuperar una descarga obsoleta. |
| AC-10 | Visor compartido, pestañas, cámara, ocultación, selección, aislamiento, sección, explosión y cambio de inventario. Ratón, teclado y gestos simulados. | Se probaron 112 desplazamientos rápidos del plano, pérdida y recuperación de WebGL en Chromium y fallo de WASM. ES/EN a 320, 390 y 1.440 px. Sin prueba en teléfonos físicos. |
| AC-11 | Pieza, grupo y conjunto. Cancelación, nombres, CRC, mm, posición nominal, exclusión de guías y herrajes. | El conjunto histórico de siete piezas y otro con dos mitades y tapa se recuperaron en STL y STEP. Se comprobaron los 21 pares del segundo conjunto. |
| AC-12 | Abrir, duplicar, nuevo, guardar, recargar, restaurar, biblioteca mixta, proyectos inactivos y conflictivos, archivos dañados o excesivos. | Proyectos v1–v22 convertidos a v22. Rechazo de v23. La colección v1 se convierte íntegramente o se conserva la previa. Las diez fichas descargables coinciden con la conversión de los originales. |
| AC-13 | Perfil limpio, segunda sesión, recarga, marcador 712591, solicitudes, almacenamiento, edición y descargas locales sin red tras la carga. | Solo preferencia de idioma en las comprobaciones de almacenamiento. Sin tráfico de diseños. Ko-fi se interceptó al pulsar. La simulación de analítica usa eventos de prueba interceptados. Las dos visitas a la candidata registraron métricas desactivadas. El primer acceso a STEP requiere sus recursos. |
| AC-14 | Ajuste mínimo, cero, máximo, retorno, fuera de rango y superficies excluidas. | Se contrastaron secciones, diámetros, chaflanes y apoyos. El ajuste de pasantes queda separado de insertos, cierre y contactos. |

## Resultados reproducibles

Windows, Node 24.22.1, npm 10.8.2 y Python 3.11.2. Chrome 159.0.8154.113, Edge 159.0.4402.78 y WebKit 27.2 de Playwright. Los recorridos usaron muestras fijas de los scripts y barridos enumerados. No se eligió una semilla nueva.

- Dos instalaciones limpias de la revisión de producto `7b7f629ae2c6252fe511e564bf0d2096d6e78991` con caché local, 289 pruebas por copia, cero fallos y cero omisiones. P1 reconstruida desde `a92911911c04f5649f1a5408416742c8204d1657`, 197 pruebas superadas.
- 24 recorridos por navegador con resultado favorable tras las repeticiones. Los dos ciclos de actualización de cada navegador, la privacidad, la vista local y el inventario se repitieron con el enlace definitivo de apoyo. Del último cambio de Ko-fi solo difieren el enlace de index.html, el ZIP de fuentes y sus sumas. Los demás 65 archivos permanecen idénticos.
- Trimesh 5.2.5 y NumPy 1.25.2 para mallas, cortes y archivos. Blender 2.91.0 comprobó 1.078 entradas en 21 lotes sin detectar intersecciones en los controles previstos. Kiri:Moto importó 80 muestras en 20 lotes, con coincidencia de las coordenadas del STL.
- [Matriz STEP](../scripts/step-matrix.mjs) de esta etapa con 1.335 archivos. Se cotejaron las entradas de generación entre las copias, normalizando CRLF en texto, y los bytes de los workers y WASM. OCP 7.9.3.1.1 volvió a abrir 1.335 sólidos y comprobó 1.161 pares. Máxima diferencia absoluta de volumen de 0,0000221 mm³. Brepkit 4.12.11 releyó los mismos archivos. Se conservaron los límites de [P1.11](ETAPA-P1-11.md), 0,0001 mm para cotas, el mayor de 0,001 mm³ y 0,001 % para volumen analítico y 0,1 % para segunda lectura con deflexión de 0,0005 mm.
- Ambos lectores abrieron también 25 STEP por perfil de descarga (Chrome, Edge, WebKit y Chrome limitado) y los siete del [conjunto con tapa](../scripts/verify-seven.mjs). Se cotejaron ocho ZIP de siete STEP de actualización y vista local contra la matriz. Solo se neutralizan la fecha y el identificador secuencial de OCCT en esta comparación.
- P1-B volvió a superar sus controles de recursos, reconstrucción, cancelación y lectura de 16 archivos de probeta, incluidos los rechazos deliberados de unidad y desplazamiento incorrectos. La prueba de transporte WebKit completó las 60 lecturas.
- Los 68 archivos de ambas distribuciones finales coinciden por SHA-256. Se verificaron las diez descargas de fuentes, 141 entradas del ZIP del proyecto contra la copia de compilación y el CRC de los 18 avisos del ZIP de licencias. Se conservan las advertencias de Vite sobre la externalización de node:module en dependencias WASM y el tamaño de los módulos. No se elevó ningún umbral.

## Recursos y recuperación

Los límites ensayados siguen en 16 piezas, 16 MiB de mallas agregadas, 16 MiB por STL o STEP, 32 MiB por ZIP, 64 KiB por proyecto y 100 entradas o 1 MiB por colección. Se probaron los bordes con datos sintéticos. El conjunto de producto de mayor recuento ensayado tiene siete piezas.

La [prueba de tiempos reales](../scripts/verify-acceptance.mjs) sustituyó una sola vez la respuesta de cada worker por una espera sin fin. Se observó el error de malla a los 16,139 s desde el inicio de navegación y el de STEP a los 60,232 s desde la acción de descarga. Los temporizadores internos son de 15 y 60 s. La diferencia incluye carga y automatización. Se conservó el acceso a JSON y se obtuvo un STEP válido al reintentar. El perfil de 1.600 páginas WASM completó la exportación y el de 1.599 ejercitó el fallo controlado.

| Medición en Chrome | Primera descarga STEP | Cinco repeticiones | Pico RSS del árbol del navegador |
|---|---:|---:|---:|
| Escritorio, 12 núcleos disponibles | 4,70 s | 3,43–4,48 s | 781,8 MiB |
| Perfil limitado, un núcleo | 16,73 s | 11,02–16,17 s | 732,7 MiB |

La mediana de la prueba de inventario fue de 694 ms con reinicio y 368 ms al reutilizar el motor. Las mediciones se realizaron con otros procesos de verificación activos. Son observaciones locales, sin garantía de rendimiento. El límite de 15 s del experimento P1-B se aplica a una probeta aislada. El ZIP de conjunto usa el temporizador de 60 s.

## Incidencias y correcciones

1. La firma de la cabecera desbordaba a 320 px en WebKit. Se ajustaron ancho, separación y contraste del idioma. La prueba de distribución autoriza la firma identificada y conserva la restricción del resto de recursos gráficos.
2. El final de línea de Windows añadía un byte a la colección. Se fijó LF y se exige igualdad binaria al descargar y volver a guardar. La prueba de actualización dejó de esperar una confirmación tras un guardado sin cambios pendientes.
3. Al repetir P1-B se detectaron una huella anterior a la cabecera STL neutra y la comprobación antigua del tipo AMPS. Ahora se comprueban la huella actual y la histórica sobre una copia, y la combinación de pasante y patrón AMPS.
4. Hubo intentos fallidos al compartir puertos de Vite, iniciar lectores antes de generar o extraer sus muestras y ejecutar el inventario sin --expose-gc. Se repitieron las pruebas afectadas con sus entradas y opciones correctas. Para la conectividad del conjunto con tapa se recorren las caras adyacentes sin depender de SciPy. El cotejo de la distribución verifica la probeta plate.html en fuentes, donde se incluye. Los registros conservan los intentos previos.

## Reproducción y reversión

1. En copias limpias con Node 24, finales LF y el identificador de Umami vacío, ejecutar `npm ci --ignore-scripts --no-audit --no-fund`, `npm test`, `npm run build` y `python scripts/distribute-cad.py`. Seguir la [guía de distribución](DISTRIBUCION-OCCT.md). Repetir en una segunda copia. El producto está fijado en la revisión indicada arriba. Las pruebas adicionales y esta acta se conservan en el commit posterior.
2. Ejecutar el [flujo de validación](../.github/workflows/check.yml), las pruebas de [P1.12](ETAPA-P1-12.md), los barridos y las pruebas de modelos de las fichas anteriores. Ejecutar `npm run verify:inventory` con su opción de recolección de memoria y `node scripts/verify-acceptance.mjs`. Instalar también las dependencias de experiments/step y de su lector. Repetir `npm --prefix experiments/step run verify`.
3. Usar RAIL_BROWSER con chrome, msedge y webkit secuencialmente para los verificadores de navegador, incluido `node experiments/p2-7/browser.mjs`. Repetir verify-step.mjs con STEP_MEMORY igual a limited y oom en Chrome y limpiar esa variable. Ejecutar `node experiments/step/measure-export.mjs`. Reservar los puertos de cada ensayo hasta su fin.
4. Ejecutar `node scripts/step-matrix.mjs`, `python scripts/check_step.py chrome msedge webkit limited`, `node scripts/verify-seven.mjs`, `python scripts/check_seven.py` y `node experiments/step/reader/p1-11.cjs chrome msedge webkit limited seven`. Completar lectores por familia antes de Kiri:Moto. Usar Blender y el lector de importación como en P1.12.
5. Situar P0 en artifacts/p1-12/legacy/dist y P1 en artifacts/distribution/published. Por navegador ejecutar `node scripts/verify-release.mjs` y añadir `--p1` en la segunda ejecución. Servir la candidata en 127.0.0.1, puerto 4186, con ruta /picatinny/ y ejecutar `node scripts/verify-live.mjs --local`. Generar los ZIP con [package-release.py](../scripts/package-release.py), indicando --repro con el segundo dist, --revision y --prior-revision con las revisiones completas. --matrix permite indicar otra carpeta verificada de la misma ejecución.
6. La entrega local está en `artifacts/p2-8/release/`. El manifiesto registra cada archivo, hash, versión y navegador. El ZIP de evidencias reúne informes y registros de diagnóstico locales, incluidos reintentos. Mantenerlo fuera del sitio. El paquete de reversión es una reconstrucción de P1 con métricas desactivadas. No se ha comparado con el servidor en producción.

| Archivo | Bytes | SHA-256 |
|---|---:|---|
| picatinny-0.30.0.zip | 93.636.707 | `60570321b010434a442bd3479f6e25546727bcf6d31c3c1190e481b0b0b761f3` |
| picatinny-0.18.0-rollback.zip | 93.423.805 | `f5b007fdd12d406493d191227eecbedd3e43af73395d6fc40482ca4a070f8990` |

En el mismo origen local se recorrió P1 → P2 → P1 → P2 y se repitió desde P0. Se compararon descargas y proyectos migrados. Al volver a P1 se rechazaron v22 y la colección nueva sin reemplazar el proyecto v4. Al recuperar P2 se pudo recargar la definición y la colección sin diferencias de bytes. **Conservar los originales v1–v11 para volver a P1.** La reversión del sitio no convierte proyectos hacia atrás.
