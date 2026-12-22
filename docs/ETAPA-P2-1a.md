# P2.1a · Un formato para todos los proyectos

**Picatinny 0.19.0 · 22 de diciembre de 2026 · Entrega local para revisión.** P2-B, E-02, V-02–04 y AC-12. La referencia de geometría es P1 (e9c34af). El responsable cerró [P2.0](ETAPA-P2-0.md) tras la revisión 1928a2f y aprobó las propuestas revisadas de perforación de eje y extremos para P2.1c y P2.1e. Esos cambios se verificarán por separado.

## Qué cambia al abrir y guardar

El [lector](../src/project.js) admite proyectos v1–v12. **Guardar JSON siempre descarga v12**. Lo mismo ocurre al recuperar el original de un duplicado, quitar funciones, restablecer valores, abrir los ocho ejemplos o descargar una colección. Las guías [en español](../README.md) y [en inglés](GUIDE.md) explican la transición. Un archivo anterior se lee en memoria y su original en disco queda intacto.

**Para volver a P1 hay que conservar los originales anteriores.** P1 lee hasta v11 y rechaza una colección que incluya v12 aunque su cabecera indique colección v1. Volver a desplegar P1 tampoco convierte los archivos descargados.

| Operación | Contrato y resultado |
|---|---|
| Leer una versión anterior | Se comprueban cabecera, versión admitida de cada capa, unidades, campos y referencias. Se reconstruye el orden de los bloques de cara y se conservan los centros automáticos guardados. |
| Guardar un proyecto | [V12](../public/project-v12.schema.json) tiene una cabecera en mm con reglas `project-1` y catálogo `civil-9`. El catálogo dimensional se mantiene. Raíl y Mordaza contienen sus propios grupos y opciones. Los auxiliares siguen en la raíz. Se suprimen los subproyectos `support` y `definition`. |
| Mantener el acabado | `finish` distingue `plain` de `auto` por componente. `adjustment` distingue el valor por defecto `null` de una corrección explícita, incluido el cero. Cambiar la corrección o añadir un alojamiento a un original sin chaflanes conserva ese acabado. |
| Conservar una edición | En esta etapa cada tipo de bloque es único por componente. Se validan orden, tipos, identificadores de punto, bajas, coordenadas, caras pendientes y ajustes inactivos. La identidad independiente del tipo y la agrupación de familias corresponden a P2.1b. |
| Abrir un borrador | Un error geométrico representable se conserva y bloquea la exportación de geometría. Una estructura inválida, una cabecera desconocida o un exceso de tamaño dejan intacto el estado en curso. El editor conserva las confirmaciones de sustitución y la duplicación explícita. |
| Importar o editar la biblioteca | Se mantiene la [colección v1](../public/library-v1.schema.json) y sus metadatos. La [biblioteca](../src/library.js) convierte y verifica todas las entradas antes de sustituir la lista. Las descargas incluyen las fichas ocultas por filtros. |

### Comprobación manual

1. Abrir en la compilación local un original de P1 o el [ejemplo actual de siete piezas](../public/example-complete.json). Guardar el JSON y comprobar una sola clave `schema` con valor 12.
2. Cambiar un extremo ocupado por un tope a **Libre**. Guardar el borrador con el conflicto y añadirlo a **Mi colección**. Volver a abrir la colección y la ficha. La exportación sigue bloqueada.
3. Recuperar **Sin extremo** en ese lado. Comprobar que vuelve a estar disponible la descarga. Duplicar el proyecto y hacer un cambio. Volver al original de sesión y guardar. La revisión sigue siendo v12.

## Evidencias de conversión

La [prueba de migración](../tests/migration.test.js) emplea las [17 entradas históricas](../tests/fixtures/p2-a.json) congeladas antes del cambio. Se cotejaron los identificadores, diagnósticos y huellas con el informe `contracts.json` de P2-A, SHA-256 `512ff05dc2a268f576210607e82d1b3536bb34b41908089246c741a166a87c0c`. Las entradas cubren v1–v11, mezcla de grupos, baja de un punto, destino pendiente, datos inactivos, tope en conflicto y Mordaza sola.

- Las 17 se abrieron, guardaron, duplicaron y recargaron. Una segunda escritura produjo los mismos bytes. Los 14 casos válidos conservaron la huella SHA-256 del STL o ZIP de P1.
- Los otros tres conservaron `inventory`, `pendingFace` con `faceSeam` y `stopEnd`, respectivamente. Corregir el extremo restauró el ZIP original. Se probaron también la edición y la reordenación de bloques con puntos automáticos y manuales.
- Se rechazaron v13, unidades y cabeceras incorrectas, archivos truncados, campos extra, referencias incoherentes, UTF-8 inválido y errores en una entrada intermedia o final. El navegador identificó la entrada 11 de una colección dañada sin sustituir el proyecto ni las 17 entradas anteriores.
- Se conservan 64 KiB por proyecto, 100 entradas y 1 MiB por colección. La [prueba de tamaño](../experiments/faces/file-budget.mjs) produjo 52 489 bytes con 18 bloques. Con 24, el JSON con sangrado ocuparía 69 359 bytes. El escritor usó 31 679 bytes en formato compacto y recuperó todos los datos.

**Caso límite para la publicación de P2.** Una colección sintética de 58 fichas admitida por el lector de P1 ocupó 1 048 205 bytes compacta y habría pasado a 1 050 173. El editor la rechazó entera, identificó la entrada 55 y conservó la colección activa. Se verificó también la recarga exacta de 1 048 576 bytes y el rechazo con un byte UTF-8 adicional. El límite sigue vigente. Si se alcanza, se pueden guardar colecciones más pequeñas desde P1 conservando el original. Antes de publicar conviene revisar la incidencia de este límite en colecciones reales.

## Regresión ejecutada

Copia limpia de los archivos de trabajo sin dependencias, compilación ni validadores generados. Windows x64, Intel Core i7-10750H, Node 24.22.1, Vite 8.4.4, Playwright 1.66.1, Python 3.11.2. Instalación desde caché con bloqueo de versiones. Umami sin identificador. Los resultados detallados del ensayo permanecen fuera del sitio, en `artifacts/p2-1a/`.

| Prueba | Resultado |
|---|---|
| Node y compilación | 219 de 219, incluidas 22 de migración. Última ejecución en 13,07 s, sin omisiones. Compilación correcta. |
| Placa, Raíl, fijaciones, conjunto y catálogo | Barrido de las 64 longitudes por número de ranuras, 400 muestras con semilla 8121, 114 cortes, 80 casos de barrido de conjunto y 59 proyectos de catálogo con 56 rechazos previstos. |
| Barridos de P1.5 a P1.10 | Se probaron las orejetas compactas y holgadas, 60 pares de bloques y 24 casos de cantidad por componente en caras, 126 asientos de tubo, 150 secciones tripartidas, 160 variantes de zonas y 192 variantes con mando. El último barrido incluyó 624 pares y conservó la huella del conjunto de siete piezas. |
| Navegadores | 33 recorridos, once en cada uno de Chrome 159.0.8154.113, Edge 159.0.4402.72 y WebKit 27.2. Incluyen ES/EN, visor, biblioteca, siete familias y STEP. Se comprobaron ventanas de 320 y 390 px, teclado, gestos, cambios rápidos y recuperación tras fallos. |
| Privacidad y desconexión | Se ejecutó la matriz de privacidad con eventos de prueba interceptados. En Chrome, tras cargar los recursos se cortó la red con el almacenamiento bloqueado. Se editaron parámetros, se descargaron JSON y STL y se convirtió la colección histórica. STEP carga recursos bajo petición y puede necesitar conexión. |
| Mallas y ZIP | Doce lectores Python de mallas e inventario con Trimesh 5.2.5 y NumPy 1.25.2. Blender 2.91.0 procesó 337 entradas en doce lotes, con controles positivos y sin intersecciones detectadas. Kiri:Moto releyó 64 STL sin red, con cambio máximo al centrar de 0,00000191 mm. |
| STEP | OCP 7.9.3.1.1 y Brepkit 4.12.11 releyeron 455 archivos de la matriz y 25 en cada uno de cuatro perfiles, 555 lecturas por motor. OCP pertenece a la familia OCCT del escritor. Brepkit aporta la comprobación independiente. Se comprobaron 157 pares en la matriz y 21 por perfil. Desviación máxima de volumen de la matriz frente al control de 2,741 × 10⁻⁷ mm³. Diferencia relativa entre lectores inferior a 6,74 × 10⁻¹¹. |
| Comparación STEP con P1 | Coincidieron los 455 nombres y contenidos tras neutralizar únicamente la fecha y el contador interno de producto del traductor, según [el lector](../scripts/check_step.py). |
| Inventario y recursos | Medianas de 436 ms con reinicio y 199 ms reutilizando el proceso de cálculo. La serie de diez ZIP de inventario registró 24–37 ms por exportación. Se conservaron los límites de P1. |
| Memoria de STEP | Seis exportaciones del conjunto por perfil. En escritorio, 2,13 s la primera y mediana de 1,98 s en las cinco siguientes, con pico de memoria privada de Chrome de 644 MiB. En el perfil limitado, 4,62 s y 4,43 s, con pico de 594 MiB. Se verificaron cancelación, límite de 1600 páginas WASM y falta de memoria con 1599, manteniendo STL y JSON. |
| Distribución local | Se cotejaron los diez recursos CAD en caché y los 114 archivos del ZIP de fuentes con el árbol correspondiente. Los 57 archivos de las dos compilaciones locales coincidieron byte por byte con iguales finales de línea. Al repetir con LF variaron únicamente la licencia de Ajv, el ZIP de fuentes y su manifiesto. |
| Retorno entre versiones | Pasaron las seis secuencias de actualización, retorno y recuperación en el mismo origen, con cinco comprobaciones por secuencia. Se ensayaron los cuatro ejemplos de P0 y los ocho de P1 en los tres navegadores. Al volver a P1 se rechazó también la colección v1 con una ficha v12 y se conservó el proyecto abierto. |
| Vista previa | Chrome en dos sesiones limpias, normal y con `?analytics=off`, bajo `/picatinny/`. Se comprobaron estado de métricas, Ko-fi, selección, conflictos, recuperación y descarga STEP. Se usó el puerto local 4296 porque 4186 estaba ocupado. |

Los lanzamientos iniciales de Edge quedaron bloqueados por el entorno restringido de Windows. Se repitieron con perfiles temporales. Dos ensayos concurrentes ocuparon el mismo puerto local y se repitieron por separado. WebKit automatizado en Windows conserva el [método de entrada por bytes de P2-A](ETAPA-P2-0.md) para inspección. Vite mantiene sus avisos sobre `node:module` y el paquete principal, de 997,91 kB minificado y 235,98 kB con gzip.

## Reproducción

Usar las dependencias de [P1.12](ETAPA-P1-12.md) y [P1.11](ETAPA-P1-11.md). Desde la raíz y con las métricas desactivadas, ejecutar en orden. Los navegadores comparten puertos de prueba, por lo que conviene ejecutarlos secuencialmente.

```powershell
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run build
node --test tests/migration.test.js
node experiments/faces/file-budget.mjs
foreach ($suite in 'plate','rail','fixings','assembly','catalog','privacy','inventory','step-matrix') {
  npm run "verify:$suite"
  if ($LASTEXITCODE) { throw $suite }
}
python scripts/distribute-cad.py
```

Repetir los recorridos de navegador y lectores Python de P1.12, los barridos y lectores de los apartados de P1.5 a P1.10 y los dos perfiles y lectores de STEP de P1.11. Para la serie de seis descargas por perfil se usa el medidor de memoria de esa etapa. Para comparar con P1 usar la matriz de esa revisión y aplicar la función `normalized` de `scripts/check_step.py` a cada par de archivos con igual ruta. Para la prueba local de publicación, servir la compilación mediante `npm run preview` y usar `npm run verify:live -- --local` en otra terminal.

La [prueba de retorno](../scripts/verify-release.mjs) usa copias estáticas locales de P0 en `artifacts/p1-12/legacy/dist` y de P1 en `artifacts/distribution/published`. Se ejecuta con `npm run verify:release` y `npm run verify:release -- --p1`. No realiza operaciones de Git ni despliegues.

La validación corresponde a los casos digitales ensayados. Quedan fuera el ensayo en móviles físicos, la fabricación, el ajuste, la resistencia, la certificación y la publicación. Umami sigue pendiente. La siguiente etapa prevista es P2.1b, familias y disponibilidad.
