# Etapa 6 · Aceptación de P0

**Picatinny 0.6.0 · 18 de diciembre de 2026.** El informe distingue resultados locales, despliegue y comprobaciones físicas. La [guía del editor](../README.md), la [guía en inglés](GUIDE.md) y la [arquitectura](ARQUITECTURA.md) acompañan a los cuatro proyectos de ejemplo.

## Resultados locales

En Windows x64, Node 24.22.1 y npm 10.8.2, pasaron **79 pruebas**, sin fallos ni omisiones. Los **27 grupos de comprobaciones** del navegador se completaron en Chrome 158.0.8127.108, Edge 159.0.4402.55 y WebKit 27.2. Se incluyeron tamaños estrechos, entradas inválidas y la interrupción intencionada de WASM con recuperación posterior. Una segunda instalación limpia desde la caché, sin red ni scripts de instalación, reprodujo las 79 pruebas y las huellas SHA-256 de los 19 archivos de salida. Vite avisó del tamaño del módulo principal y de la externalización de node:module en Manifold.

| ID | Entrada y resultado observado | Evidencia reproducible |
|---|---|---|
| AC-01 | Se generaron y descargaron Raíl, Mordaza y conjunto sin identificación. El esquema restringe el inventario. | design, exports, navegador |
| AC-02 | Se probaron ambos lados del umbral de 30,0228 mm y las nueve parejas de extremos. La longitud y el reparto cambiaron según el campo editado. | rail, verify:rail, navegador |
| AC-03 | Base mínima, ampliación simétrica y lados independientes conservaron la separación entre perfil y fijaciones. | rail, fixings, navegador |
| AC-04 | La división se desplazó hacia ambos lados y se validaron sus límites manteniendo dos mitades. | assembly, verify:assembly |
| AC-05 | Piezas lisas, familias combinadas, patrón AMPS y cortes en zonas reservadas dieron los inventarios o bloqueos previstos. | fixings, catalog, verify:catalog |
| AC-06 | Cambios compatibles conservaron posiciones, orientación e identidad de elementos personalizados. | fixings, navegador |
| AC-07 | Se conservaron dos conflictos identificables al cancelar una regeneración y al guardar y abrir el borrador. | navegador, etapas 3 y 5 |
| AC-08 | Se regeneró un solo grupo. Otro bloque mantuvo sus cambios. Un intento imposible dejó la distribución previa. | fixings, navegador |
| AC-09 | Persistió el bloqueo de todos los modelos al corregir solo el primer conflicto. Tras el último se recuperó la descarga. Las respuestas obsoletas se descartaron. | runner, navegador |
| AC-10 | Tres pestañas compartieron un lienzo. Giro, desplazamiento, zoom, centrado, selección, aislamiento y recuperación conservaron los archivos. | navegador, etapas 4 y 5 |
| AC-11 | Los STL y ZIP se releyeron por medios independientes. El ZIP de conjunto contiene tres STL separados en sus posiciones nominales. | Tabla de archivos y controles externos |
| AC-12 | Se probaron apertura, proyecto nuevo, recarga, duplicado, vuelta al original, valores de partida, v1 a v4 y rechazo de versiones desconocidas sin sustitución. | design, navegador |
| AC-13 | El cálculo y los archivos funcionaron sin cuenta, con la red externa bloqueada y sin almacenamiento local. Las métricas se aislaron por ruta y se inspeccionaron en Chrome. | metrics, verify:privacy |
| AC-14 | Se probaron −0,20 y +0,40 mm, valores exteriores, cero explícito y retorno al predeterminado. Se comprobaron las superficies protegidas. | catalog, verify:catalog, navegador |

Las referencias cortas de pruebas corresponden a los archivos de [tests](../tests). Los recorridos están en [scripts](../scripts) y el plan detallado en [Aceptación](ACEPTACION.md).

## Archivos y alcance dimensional

Como control separado se repitió la [placa sintética](ETAPA-1.md) con 800 casos válidos y 200 rechazos previstos después del calentamiento. Los dos STL de control dieron 3 648 mm³ y 2 448 mm² en la relectura independiente. Se excluyen del recuento de producto de la tabla.

Las cantidades incluyen las repeticiones de las descargas de los tres navegadores. La última columna corresponde al control adicional de autointersecciones sobre modelos generados por Node.

| Muestra | STL releídos | ZIP releídos | STL en Blender |
|---|---:|---:|---:|
| Raíl | 60 | 0 | 48 |
| Fijaciones | 29 | 0 | 20 |
| Mordaza y conjunto | 87 | 55 | 72 |
| Catálogo y acabado | 102 | 37 | 93 |
| Total | **278** | **92** | **233** |

Python 3.11, Trimesh 5.2.5 y NumPy 1.25.2 comprobaron conectividad, orientación, degeneraciones, secciones, volumen y cotas de los casos previstos. La mayor desviación lineal registrada entre esas comprobaciones fue inferior a 0,000016 mm. Es una comparación numérica de muestras digitales. Los controles de ZIP revisaron inventario, CRC y coincidencia de los STL. Blender 2.91 detectó el control positivo y no registró autointersecciones en las 233 muestras. El [importador sin conexión](ETAPA-2.md) leyó diez STL de las cuatro series en Chrome.

La [referencia dimensional](REFERENCIAS.md) mantiene MIL-STD-1913 con el cambio de 1999. El barrido de conjunto repitió los seis supuestos digitales de ranura, con tres resultados libres y tres interferencias. Véanse las [limitaciones de Weaver](MORDAZA.md). Quedan pendientes metrología, contrapartes civiles, acceso a herrajes, instalación, fabricación y ensayos físicos. No se acredita ajuste universal, resistencia ni certificación.

## Privacidad, idiomas y apoyo

Chrome cargó dos compilaciones aisladas con ID sintético y sin ID, mediante rutas interceptadas antes de salir a internet. Hubo 17 solicitudes previstas en el caso habilitado y 17 intentos en el bloqueado, con recarga incluida. Hubo cero en cada caso sin ID, exclusión por URL, DNT, GPC, almacenamiento denegado con exclusión, ruta Killflash y copia en otro dominio. Se compararon cuerpos completos con la lista de campos permitidos, cabeceras, nombre de prueba, medida sintética, URL, almacenamiento y estado de una carga limpia.

La alternancia ES/EN conservó ejes, vista, STL, ZIP, JSON y borrador conflictivo. Para la captura se comparó el interior del visor con margen de tres niveles por canal por la rasterización. Para los archivos se exigió igualdad byte a byte. El enlace de Ko-fi solo se abrió tras la pulsación, en otra pestaña sin acceso a la página de origen. Se interceptó el destino sin realizar pagos.

Estos ensayos no prueban recepción real en Umami. Sin identificador propio configurado, la versión pública funciona con las métricas desactivadas.

## Comprobación en GitHub Pages

En la primera publicación de la [revisión 62319ee](https://github.com/fetitxe/picatinny/commit/62319ee4742f52ba02b10f0ec37c3cb499f7b297) se completaron la [validación en Linux](https://github.com/fetitxe/picatinny/actions/runs/50346316075) y el [despliegue manual](https://github.com/fetitxe/picatinny/actions/runs/50346359816). En Chrome se abrió el [sitio](https://fetitxe.github.io/picatinny/) en dos contextos limpios, con y sin la exclusión por URL. En cada uno se observaron respuestas HTTP 200 para la página, la marca, el CSS, el JavaScript, el worker y el módulo WASM con tipo application/wasm. Se descargó y volvió a abrir el proyecto v4 de la guía.

El ZIP generado en ambos contextos coincidió byte a byte con la muestra local de Chrome. Su SHA-256 fue `c1fa9829a0fe87c09979670db7e00dd4bc687f001bf61fcb84ac9b1be4635665`. La interfaz indicó métricas desactivadas y no se observaron intentos de envío. GitHub confirmó el patrocinio habilitado y el enlace de Ko-fi del proyecto. El enlace directo también figura en la página y el README.

Se comprobó además en la vista pública del [repositorio](https://github.com/fetitxe/picatinny) que aparecen el botón Sponsor y la sección Sponsor this project, con el enlace de apoyo. El 24 de diciembre de 2026 se actualizó el destino a [ko-fi.com/alphawolves](https://ko-fi.com/alphawolves). La comprobación de la web puede repetirse después de cada compilación pública. Las mediciones y los eventos interceptados se conservan únicamente como evidencias locales de pruebas.

## Reproducción

Con Node 24, Chrome, Edge y los requisitos de Python y Blender descritos en la [etapa 5](ETAPA-5.md), ejecutar desde la raíz en PowerShell. WebKit es el motor de prueba de Playwright.

```powershell
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run verify:plate
python scripts/check_stl.py
npm run verify:rail
npm run verify:fixings
npm run verify:assembly
npm run verify:catalog
npm run build
npx playwright install webkit
foreach ($engine in 'chrome','msedge','webkit') {
  $env:RAIL_BROWSER=$engine
  npm run verify:browser
  if ($LASTEXITCODE) { throw $engine }
}
npm run verify:privacy
foreach ($batch in 'rail','fixings','assembly','catalog') {
  python "scripts/check_$batch.py" chrome msedge webkit
  blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/check_intersections.py -- $batch
}
```

Para el importador opcional, con la dependencia y huella de la etapa 2 disponibles, usar `node scripts/verify-import.mjs` seguido del nombre de cada serie. Tras publicar, ejecutar `npm run verify:live` con la muestra de Chrome disponible. Los resultados locales se guardan en `artifacts/stage2` a `stage5` y los informes de tráfico y web pública en `artifacts/stage6`. No se distribuyen en la página.
