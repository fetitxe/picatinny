# P1.12 · Aceptación y entrega local

> Acta histórica de la revisión `da6b492`. El responsable cerró P1.12 y aceptó digitalmente P1. Para la publicación de 0.18.0 rige el [anexo de distribución](DISTRIBUCION-OCCT.md), que resuelve la revisión de fuentes mencionada aquí. Los ZIP de esta acta documentan el ensayo previo y sus huellas no corresponden a la distribución con fuentes.

**Candidata 0.18.0 · 22 de diciembre de 2026 · P1-M.** Base de trabajo P1.11 `c223d93`. Las pruebas digitales de las capacidades aprobadas han pasado en local. Queda a decisión del responsable del producto cerrar P1 y autorizar, por separado, la publicación. No se ha modificado Pages ni se ha activado Umami.

## Qué se entrega

- [Ocho proyectos de ejemplo](../README.md#recorrer-los-ocho-ejemplos), miniaturas y fichas en español e [inglés](GUIDE.md#explore-the-eight-examples). Los cuatro primeros mantienen las referencias históricas. Las nuevas copias añaden orejetas AMPS, cinta e imanes, Mordaza con pomo y un conjunto de siete piezas.
- El [conjunto v11](../public/example-complete.json) usa doce ranuras, asiento de Ø25 mm, contraparte a X = −22 mm, dos topes, Mordaza tripartida con tres zonas de 14 mm y leva. Se esperan un Raíl, una contraparte, tres cuerpos y dos topes. Se obtuvieron siete archivos en posición nominal y el aviso previsto de 1,85 mm de vuelo de arandela. El aviso deja revisar el apoyo. No representa una aprobación mecánica.
- La [versión del editor](../src/editor.js) se muestra al pie. Se mantienen los esquemas de proyecto v1–v11, colección v1, reglas y catálogo de P1.11. Sin migración general ni cambios en los límites de P0. El [formato de intercambio](ARQUITECTURA.md) conserva los datos de diseño sin guardar la vista, el formato de descarga ni los herrajes de comprobación.
- Dos ZIP del sitio estático, con `index.html` en la raíz y rutas para `/picatinny/`. Se entregan en `artifacts/p1-12/` junto con `manifest.json`. El directorio local de evidencias está excluido del sitio y de Git. Se distingue del ZIP de piezas que descarga el editor.

| Paquete local | Archivos | Bytes | SHA-256 |
|---|---:|---:|---|
| `picatinny-0.18.0.zip` | 44 | 7 947 053 | `0d20bb4a80992a490282afcc5a1e6072f3f7d8f250ed2133b5d29a788203633c` |
| `picatinny-0.6.0-rollback.zip` | 19 | 450 277 | `646d68215a10b599f5039fab24e0659e80d78cdcf81653ad075f70c75e36db62` |

La reversión se reconstruyó a partir de `b0a1982c177d80024582622cccce45a8d3a5a81a`, revisión del [despliegue P0](https://github.com/fetitxe/picatinny/actions/runs/50347595585). No se recuperó el artefacto histórico de Actions. El manifiesto registra los bytes de estas compilaciones. Otra plataforma puede cambiar los finales de línea o la compresión.

## Entorno y evidencia

Windows x64, Intel Core i7-10750H, Node 24.22.1, Vite 8.4.4, Playwright 1.66.1, Chrome 159.0.8154.113, Edge 159.0.4402.72 y WebKit 27.2. Pruebas sobre recursos compilados con datos de control. Los informes de cada etapa se regeneraron bajo `artifacts/stage*/` y `artifacts/p1-*/`. Los registros de esta repetición están en `artifacts/p1-12/`.

- **197 de 197 pruebas Node** en el proyecto y de nuevo en una copia sin dependencias, sin `dist` y sin módulos generados. Instalación desde el bloqueo npm con caché local, sin scripts de instalación. Se compararon por ruta y SHA-256 los 44 archivos, todos idénticos. Los avisos de Vite sobre `node:module` en ambos motores y el paquete principal de más de 500 kB siguen presentes.
- **33 recorridos de navegador** de once suites por tres navegadores, más inventario, privacidad, perfiles de memoria, ensayo de versión y dos visitas limpias a la vista previa de Chrome. Las pruebas incluyen ES/EN, visor único, ratón, teclado, gestos y ventanas de 320 y 390 px en los recorridos aplicables. Se interrumpió WASM y se recuperó el visor tras pérdida forzada de WebGL en Chrome. Sin ensayo en dispositivos táctiles físicos ni auditoría integral de accesibilidad.
- Los controles de aceptación comparan el resultado con los límites de cada [caso P0](ACEPTACION.md) y acta P1 enlazada. [Pruebas de esta entrega](../tests/release.test.js) para galería, colección mixta y extremos de cantidad por familia.

## Regresión de P0

| Casos | Resultado observado y evidencia |
|---|---|
| AC-01, AC-02 y AC-03 | Raíl solo, Mordaza sola y conjunto. Los 64 umbrales de longitud, sus vecinos y los medios incrementos mantuvieron centros, extremos y perfil. Base mínima, ampliada y lados independientes. 48 archivos de Raíl y 400 muestras adicionales con semilla 8121. [Pruebas del Raíl](../scripts/verify-rail.mjs). |
| AC-04 | División simétrica y desplazada, cierre M4 × 30, posición admisible, exclusiones y accesos. Barrido de 80 casos de montaje y 26 proyectos con 72 STL y 46 ZIP. Se repitieron los perfiles de ranura ideales de [M-04](MORDAZA.md). |
| AC-05 y AC-06 | Permanecen las reservas, identificadores, orientación, altas, bajas y ediciones individuales. 20 archivos con 114 cortes en la primera combinación. El catálogo generó 93 STL y 34 ZIP de 59 proyectos y detectó los 56 rechazos previstos. [Catálogo](CATALOGO.md). |
| AC-07, AC-08 y AC-09 | Borrador con dos errores, persistencia al guardar y abrir, cancelación, regeneración imposible y sustitución de un solo bloque frente a generación limpia. El resto conservó sus identificadores. Bloqueo de descargas hasta resolver la última incidencia y descartar respuestas obsoletas. [Recorrido](../scripts/verify-browser.mjs). |
| AC-10 | Tres pestañas comparten un visor. Se probaron cámara, centrado, selección, ocultación, restauración y bloqueo ante interrupción del motor. |
| AC-11 | Piezas, grupos y conjuntos recuperados con nombres, CRC, unidades y posiciones previstos. En el [control del catálogo](../scripts/check_catalog.py) con descargas de navegador se releyeron 102 STL y 37 ZIP. Error máximo de cota 0,00000104 mm y relativo de volumen inferior a 3,58 × 10⁻⁸. Se mantienen 0,0001 mm y el mayor de 0,001 mm³ o 0,001 % para los controles históricos. |
| AC-12 | Descargar, duplicar, restaurar, importar v1–v4 y conservar borradores. Rechazo de producto, versión, unidad, JSON incorrecto o archivo excesivo sin sustituir el actual. Las cuatro huellas de exportación se conservaron al actualizar. |
| AC-13 | [Nueve escenarios de privacidad](../scripts/verify-privacy.mjs). Se interceptaron 17 eventos en cada escenario sintético habilitado y bloqueado, cero en los siete restantes. En la candidata se mantuvieron las métricas desactivadas. Solo se conservó el idioma. |
| AC-14 | Ajuste avanzado de −0,20 a +0,40 mm, cero explícito y retorno al valor inicial. Los controles del perfil y del cierre permanecieron protegidos. La placa de ensayo separada procesó 800 casos válidos y 200 inválidos. |

## Matriz de P1

| Prueba y alcance | Implementación, resultado y límite |
|---|---|
| [P1-A · Inventario](ETAPA-P1-0.md) · UI, V, E | Grupos reales y sintéticos, tres piezas de Mordaza y conjuntos mayores. Se aislaron por propietario y se rechazaron omisiones, extras, duplicados, nombres ajenos, tamaños excesivos y revisiones caducadas. Relectura independiente de 12 STL y 5 ZIP. |
| [P1-B · Estudio CAD](ETAPA-P1-1.md) · E-01 | Se repitió el prototipo aislado de placa, Raíl, mitad de Mordaza y tubo en perfiles normal y limitado. Dos lectores, 16 archivos de control. Rechazados los controles negativos de unidad y desplazamiento. Resultado favorable. La función de producto se comprueba en P1-L. |
| [P1-C · Inspección](ETAPA-P1-2.md) · UI y V | Secciones, explosión, visibilidad, selección y retorno al montaje. La revisión y los bytes de proyecto y malla se conservaron. Se probaron pieza aislada, plano tangente y vista estrecha. |
| [P1-D · Biblioteca](ETAPA-P1-3.md) · E-02, E-03 y PR-08 | Ocho fichas, imágenes legibles y copias editables. Recarga de colección mixta v1–v11, edición independiente, duplicación y rechazo de versión futura, ficha defectuosa, ID repetido y límites excedidos. La sesión limpia empieza sin colección. |
| [P1-E · Componentes auxiliares](ETAPA-P1-4.md) · §6, R-03 | Tope izquierdo, derecho y ambos. Se mantienen las peticiones incompatibles por ranura compartida, solape, lado ocupado o ausencia de Raíl. 15 STL y 12 ZIP de navegador. |
| [P1-F · Orejetas](ETAPA-P1-5.md) · R-05 y F-01 | Núcleo mínimo, reparto independiente y 1–4 orejetas por lado activo. El contorno real excluye huecos. En el caso compacto se generaron 63 órdenes y se bloquearon nueve por espacio. Los 36 pares amplios pasaron. 33 STL y 3 ZIP. |
| [P1-G · Fijaciones de cara](ETAPA-P1-6.md) · F-01 a F-05 | Cinta, imán y preparación ARRI. Fondo, superficie continua, apoyos y salida lateral. 60 órdenes y 24 casos de cantidad por componente. Probetas digitales superior e inferior. 33 STL y 6 ZIP. El piloto requiere mecanizado posterior. |
| [P1-H · Tubo](ETAPA-P1-7.md) · R-05, F | 126 asientos y 24 pares. Se comprobaron cuerda, flecha, espesor, tangencias, acceso y contraparte independiente. El tubo queda excluido. 36 STL y 9 ZIP. |
| [P1-I · Tripartida](ETAPA-P1-8.md) · M | 150 geometrías y 78 pares. Tres sólidos propios, cuatro con Raíl. Se comprobaron escalones, trayectoria, tuerca y reasignación explícita de caras. 51 STL y 15 ZIP. |
| [P1-J · Segmentada](ETAPA-P1-9.md) · M | 160 geometrías y 156 pares. Dos a seis zonas, continuidad del cuerpo, una referencia longitudinal, control de separaciones y reparación aislada. Dos o tres cuerpos según la división. 48 STL y 18 ZIP. |
| [P1-K · Mandos](ETAPA-P1-10.md) · M, F-05 | Se conserva el cierre inicial. Pomo y leva en las cuatro arquitecturas. 192 geometrías y 624 pares. Barrido intermedio y posición de servicio. El pomo se afloja una vuelta en la comprobación. 90 STL y 33 ZIP. |
| [P1-L · STEP](ETAPA-P1-11.md) · E-01 | Sólidos analíticos por pieza, ZIP por grupo y conjunto. 455 STEP en la matriz nueva y 25 relecturas más en cada uno de cuatro perfiles. Cancelación, falta de memoria y fallo aislado del recurso CAD con STL y JSON disponibles. |
| P1-M · Entrega | Compilación limpia idéntica, actualización y reversión en tres navegadores. Las dos visitas de control a la candidata local pasaron. Pendiente el cierre del responsable. |

Los recuentos se refieren a los archivos examinados por cada prueba y pueden solaparse entre lectores. No se suman como si fueran diseños distintos.

## Controles transversales del §7

### Límites, conflictos y combinaciones

Se probaron entradas vacías, signo, cero, coma decimal y redondeo, valores inválidos y límites con sus vecinos al paso representable. Las pruebas específicas incluyen diferencias de 0,0001 mm para reservas y penetración. En la tripartida la comprobación aislada admitió 0,3000 mm de traslación en cada eje y detectó interferencia a 0,3001 mm. En la curva, cuerda igual al diámetro y ausencia de ala suficiente bloquearon la exportación.

- Los [48 casos adicionales](../tests/release.test.js) cubren doce familias en dos componentes. Se generó volumen positivo a cantidades 1 y 8 o, para AMPS de cuatro centros, con M3 a 0° y M5 a 90°. Los barridos de pares se realizaron en las configuraciones de control de cada acta. La validez depende de la posición, el material y el acceso.
- [Orejetas, tuerca y correa](../tests/lugs.test.js) ejercitan el canal lateral y dos bloques manuales. [Asiento, alojamiento y abrazadera](../tests/tube.test.js) incluyen pérdida de apoyo y acceso. [Segmentos, leva y topes](../tests/controls.test.js) combinan desplazamiento del cierre, barrido y reservas. Se rechazó una correa que dejaba libres ambos extremos del recorrido pero invadía la posición intermedia.
- [Pérdida de cara en la tripartida](../tests/tripart.test.js) y [reparto de zonas](../tests/zones.test.js) conservaron coordenadas e identidades. Se verificaron cancelación, borrador recargado, propuesta imposible y regeneración válida equivalente al bloque limpio. Las familias independientes conservaron sus datos.
- Se mantuvieron como conflictos las reservas fuera del material, los fondos insuficientes, el acceso obstruido, el solape de topes y la combinación de orejetas y asiento curvo. En el caso de control con abrazadera y AMPS M4 el acceso inferior pasó con Ø20 y falló con Ø25. Se verifican combinaciones concretas. No se ha recorrido el producto cartesiano de todas las cotas continuas.

### Archivos y lectores

1. Trimesh 5.2.5 y NumPy 1.25.2 comprobaron las mallas. Los lectores específicos revisaron inventario, componentes, volumen, secciones, coordenadas, entradas individuales y CRC de los ZIP. El mayor error lineal registrado por los lectores de las familias P1 fue inferior a 0,000027 mm. [Blender 2.91.0](../scripts/check_intersections.py) procesó 337 entradas en doce lotes, con detección positiva de los controles y sin solapamientos detectados en los casos comprobados. [Kiri:Moto](../scripts/verify-import.mjs) releyó 64 STL. El mayor cambio al centrar fue 0,00000191 mm.
2. La [matriz STEP](../scripts/step-matrix.mjs) cubre los ocho ejemplos, cuatro variantes de Mordaza, accionamientos, fijaciones, topes y contraparte de tubo. Incluye 327 piezas de 209 casos y 128 controles de topes en los extremos para 1–64 ranuras. Se mantuvieron los umbrales de [P1-L](ETAPA-P1-11.md) antes de medir. La costura de cilindro corregida en P1.11 pasó de nuevo en ambos extremos.
3. [OCP 7.9.3.1.1](../scripts/check_step.py), proceso nativo de la misma familia OCCT, comprobó sólidos, unidades, topología, posiciones, ejes, curvas, volumen y 157 pares. Diferencia máxima absoluta de volumen 2,75 × 10⁻⁷ mm³ por redondeo superior. [Brepkit 4.12.11](../experiments/step/reader/p1-11.cjs), núcleo independiente, releyó los mismos bytes. Diferencia relativa máxima frente al lector nativo inferior a 6,74 × 10⁻¹¹.
4. Los dos lectores procesaron también los cuatro lotes de navegador de 25 entradas cada uno. Se midieron 21 pares por lote. Los tres ZIP de actualización y los dos de vista previa se contrastaron con el ejemplo completo ya releído. En cada uno se verificaron CRC, orden y los siete archivos, ignorando solo la fecha de escritura y el contador de producto de OCCT. Los límites de tamaño, duplicados, formato incorrecto y fallo intermedio no produjeron archivos parciales.

### Rendimiento, red y privacidad

| Perfil local | Editor listo | Primer STEP de Raíl | ZIP STEP de siete piezas | Cancelación durante carga |
|---|---:|---:|---:|---:|
| Chrome | 481 ms | 1 292 ms | 1 935 ms | 18 ms |
| Edge | 537 ms | 1 353 ms | 2 054 ms | 17 ms |
| WebKit | 599 ms | 1 432 ms | 2 682 ms | 59 ms |
| Chrome con 1 600 páginas WASM | 648 ms | 1 608 ms | 2 705 ms | 28 ms |

Mediciones puntuales en localhost. Dieciséis MiB de malla indexada acumulada, 16 MiB por pieza y 32 MiB para el ZIP son presupuestos internos. En el ensayo de inventario se midió una mediana de 312 ms con reinicio y 152 ms con el motor reutilizado. El JS principal ocupa unos 933 kB antes de comprimir. Se comprobó que la carga inicial y el STL no solicitan el WASM de STEP, de 22 942 327 bytes.

- La memoria lineal de CAD arranca en 100 MiB, con comprobación en 128 MiB tras las operaciones principales. Al limitarla a 1 599 páginas se provocó un fallo de reserva. El editor notificó el límite y conservó la vía STL. Ante el bloqueo de la descarga CAD se mantuvieron JSON y ZIP de STL y se pudo reintentar.
- En seis exportaciones de conjunto seguidas, la memoria privada muestreada de Chrome y sus procesos pasó de 323 a 389 MiB con pico de 648 MiB. Los tiempos oscilaron entre 2,50 y 3,19 s. Con afinidad de un núcleo pasó de 277 a 313 MiB, pico de 609 MiB y tiempos de 4,87 a 7,67 s. Estos perfiles no equivalen a un teléfono real. No se ha medido una conexión pública.
- La actualización conservó únicamente `picatinny.language` en almacenamiento local. Sin cookies ni datos de sesión. En Chrome se comprobó también que IndexedDB estaba vacío. Se revisaron las peticiones y la URL con nombres de archivo, títulos y valores de prueba. Se bloquearon destinos externos. No se enviaron configuraciones y la recuperación en otro contexto requirió cargar el archivo local.

## Actualización, incidencias y reversión

[El ensayo](../scripts/verify-release.mjs) alternó **P0 → P1 → P0 → P1** en un mismo origen y pestaña, con caché de recursos versionados durante 600 s y revalidación por ETag. Cada motor recibió tres respuestas 304. Se repitió la apertura final en sesión nueva.

1. P0 abrió los cuatro ejemplos y descargó JSON y geometría. P1 conservó lenguaje, valores y huellas de STL o ZIP. El ZIP v4 mantuvo `c1fa9829a0fe87c09979670db7e00dd4bc687f001bf61fcb84ac9b1be4635665`.
2. P1 descargó el proyecto v11, una colección v1, STL y STEP. El ZIP STL de siete piezas dio `8d8dab70f4fa73b277356feb9041aa54471857701f9d4577193355e3e85a1e47`.
3. Al volver a P0, el intento de abrir v11 y la colección dejó intacto el v4 cargado y su ZIP. Tras restaurar P1 se recuperaron v11 y la colección desde disco, con los mismos bytes. **Conservar los originales v1–v4** para trabajar en P0. La reversión del sitio no convierte archivos más nuevos.
4. Se detectó una diferencia de finales de línea en la extracción histórica de Windows. Se comparó el contenido JSON interpretado en ambas versiones y se mantuvo la comparación binaria de las exportaciones. Una política de prueba que bloqueaba la evaluación dinámica de JavaScript impidió inicializar los enlaces CAD incluso permitiendo WASM. El ensayo definitivo restringió conexiones, imágenes, workers y formularios. No se cambió la política del sitio. El uso de STEP bajo políticas de scripts más estrictas sigue sin verificarse favorablemente.

**Si se autoriza el despliegue**, verificar la revisión y los avisos de distribución, ejecutar [Check Picatinny](../.github/workflows/check.yml) y el flujo manual [Publish Picatinny](../.github/workflows/pages.yml) desde main. Verificar la versión en sesión limpia y repetir `npm run verify:live` contra Pages. Comprobar también ES/EN, biblioteca, recuperación de v11 y colección, selección, conflictos, descargas y ausencia de telemetría. En esta etapa se ejecutó exclusivamente la modalidad local de ese control, con y sin `?analytics=off`.

Ante rutas o tipos MIME incorrectos, pérdida de datos, filtraciones, descargas corruptas o un fallo de arranque, detener la entrega y registrar la revisión e incidencia. Recuperar en main el árbol verificado de P0 mediante un cambio revisado, sin reescribir el historial. Repetir las pruebas de P0 y el flujo manual. Comprobar en una sesión nueva y en otra previamente abierta las cuatro referencias y sus archivos mediante el verificador de esa versión. Conservar los JSON y colecciones P1 por separado, corregir la causa y repetir la matriz antes de una nueva publicación autorizada.

## Riesgos y trabajo que queda fuera

- Las familias aprobadas tienen implementación y pruebas digitales. Las [orejetas sobre base ampliada](OREJETAS-BASE-AMPLIADA.md) se estudiaron y se volvió a ejecutar el ensayo dimensional. Se mantienen separadas de la variante sobre núcleo mínimo. No se ha aprobado añadirlas al editor. El GN 7336 quedó descartado por su rango de roscas y se probó la alternativa DIN 466 M4 aprobada.
- **Sin ensayo físico** para todas las [contrapartes civiles](REFERENCIAS.md#registro-de-contrapartes-al-finalizar-las-pruebas-de-p1). Sin validación de adhesión, retención, resistencia, ciclos, cierre efectivo de leva, mecanizado, flancos comerciales Weaver o ajuste universal. No se han probado todas las aplicaciones receptoras de STEP. P2 y la certificación quedan fuera.
- El [paquete de enlaces](https://github.com/sgenoud/replicad/blob/5e4ad9bb5a35bb9ae0571e91c25fa1897ba0570c/packages/replicad-opencascadejs/package.json) declara LGPL 2.1. El [aviso local](../public/licenses/OCCT.txt) enlaza la receta de compilación, [dependencias fijadas](https://github.com/taucad/opencascade.js/blob/v3.1.0/DEPS.json) y parches. La receta señala OCCT V8_0_1. La [excepción de OCCT](https://github.com/Open-Cascade-SAS/OCCT/blob/b8f597c677811d1f9f4d8a97f5ae2825c0353a42/OCCT_LGPL_EXCEPTION.txt) trata el material de cabeceras. No se asume que cubra la distribución del módulo completo. El SHA-256 del WASM empaquetado coincide con el de npm, `a9335919fa64bfeaee3e241d3139ad134022682429c6688e20d8ca12093d33d9`. Falta confirmar la correspondencia y disponibilidad de las fuentes completas del binario para redistribución. No se reconstruyó OCCT desde C++.
- La publicación de P1, la repetición sobre Pages y la activación de Umami siguen pendientes. No se probaron métricas reales.

## Reproducción

Desde una copia de trabajo con el historial de P0, Node 24, PowerShell 7, Python 3.11, Chrome, Edge y WebKit de Playwright. Para repetir desde cero usa un directorio de evidencias nuevo. Si se usa caché local completa, `npm ci` admite `--offline`. Ejecuta los bloques por orden, deteniendo el proceso ante cualquier salida distinta de cero. Las suites de navegador usan servidores temporales y puertos propios.

```powershell
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run build
python -m pip install -r scripts/requirements-check.txt
foreach ($suite in 'rail','fixings','assembly','catalog','plate','inventory','privacy','step-matrix') {
  npm run "verify:$suite"
  if ($LASTEXITCODE) { throw $suite }
}
python scripts/check_stl.py
python scripts/check_inventory.py
$families = 'auxiliary','lugs','faces','tube','tripart','zones','controls'
foreach ($engine in 'chrome','msedge','webkit') {
  $env:RAIL_BROWSER = $engine
  foreach ($suite in (@('browser','library','inspection','step') + $families)) {
    npm run "verify:$suite"
    if ($LASTEXITCODE) { throw "$suite $engine" }
  }
}
$env:RAIL_BROWSER = 'chrome'
foreach ($suite in (@('rail','fixings','assembly','catalog') + $families)) {
  python "scripts/check_$suite.py" chrome msedge webkit
  if ($LASTEXITCODE) { throw $suite }
}
```

Para los barridos adicionales repetir los comandos de las actas F–K. Para Blender y Kiri:Moto usar los lectores indicados en cada acta con el motor local de importación cotejado por SHA-256. El motor externo de Kiri:Moto en `artifacts/stage2/tmp/kiri-engine.js` no se incluye en el repositorio. Repetir [P1-B](../experiments/step/README.md) y [P1-L](ETAPA-P1-11.md) con los dos perfiles adicionales, muestreo de memoria y lectores nativo y Rust en ese orden. Si se regenera la matriz, repetir ambos lectores antes de empaquetar.

Para reconstruir P0 y comparar la candidata con una segunda instalación se usan los mismos archivos de producto, sin reutilizar validadores generados. No copiar los resultados de una instalación a la otra.

```powershell
$out = 'artifacts/p1-12'
$legacy = New-Item -ItemType Directory -Path "$out/legacy"
$repro = New-Item -ItemType Directory -Path "$out/repro"
git -c core.autocrlf=false archive --format=zip --output=artifacts/p1-12/legacy.zip b0a1982 -- src public scripts tests package.json package-lock.json .nvmrc index.html plate.html vite.config.js
if ($LASTEXITCODE) { throw 'archive' }
Expand-Archive -LiteralPath "$out/legacy.zip" -DestinationPath $legacy
Copy-Item -Path public,scripts,tests,package.json,package-lock.json,index.html,plate.html,vite.config.js,.nvmrc -Destination $repro -Recurse
$srcDir = New-Item -ItemType Directory -Path "$repro/src"
Get-ChildItem -LiteralPath src | Where-Object Name -ne 'generated' | Copy-Item -Destination $srcDir -Recurse
foreach ($dir in $legacy,$repro) {
  Push-Location $dir
  try {
    npm ci --ignore-scripts --no-audit --no-fund
    if ($LASTEXITCODE) { throw 'ci' }
    if ($dir.FullName -eq $repro.FullName) {
      npm test
      if ($LASTEXITCODE) { throw 'test' }
    }
    npm run build
    if ($LASTEXITCODE) { throw 'build' }
  } finally { Pop-Location }
}
foreach ($engine in 'chrome','msedge','webkit') {
  $env:RAIL_BROWSER = $engine
  npm run verify:release
  if ($LASTEXITCODE) { throw $engine }
}
```

Ejecuta `npm run preview` en otra terminal desde la raíz. Termina con los siguientes controles. El empaquetado compara los archivos presentes con las huellas de las compilaciones ensayadas, relee los ZIP y genera el manifiesto.

```powershell
npm run verify:live -- --local
python scripts/package-release.py
Get-FileHash artifacts/p1-12/picatinny-*.zip -Algorithm SHA256
```
