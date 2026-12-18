# P1.2 · Inspección 3D

**P1-C superada en local** en Picatinny 0.8.0, a partir de `2a6d515`. Se cubre la ampliación de UI-03 en el visor común de UI-01 a UI-04. Se comprobaron también la conservación del borrador y la continuidad de E-01 a E-03. Las vistas son temporales. Las medidas, el volumen y los archivos corresponden siempre a la geometría nominal.

## Cómo usar el visor

- **Montada** muestra y centra todas las piezas, limpia la selección y sale de la inspección. También se puede pulsar **Esc** desde el lienzo o los controles de inspección. **Mostrar y centrar todo** recupera las piezas sin cambiar de modo.
- **Explosionada** separa la mitad A hacia −Y y la B hacia +Y. El Raíl queda fijo en el proyecto. El mando indica la distancia por mitad. He elegido 12 mm al entrar por primera vez y un intervalo de 0 a 100 mm como ajustes visuales reversibles. Con una sola pieza se desactiva este modo.
- **Sección** vuelve a las posiciones nominales. Se elige un plano perpendicular a X, Y o Z y se escribe la coordenada en milímetros o se mueve la barra. Al elegir un eje nuevo se parte de la mitad de la extensión del proyecto. Los sentidos iniciales −X, +Y y −Z permiten inspeccionar desde Perfil, Frente y Planta respectivamente. El botón **Conservar** indica el lado visible y permite invertirlo. El ámbar marca el material atravesado. Los huecos dejan ver el fondo o la siguiente pieza.
- **Teclado**. En la barra, las flechas cambian la distancia en 1 mm o la posición del plano en 0,1 mm. Re Pág y Av Pág multiplican el paso por diez. Inicio y Fin llevan a los extremos. Se admiten coma o punto y hasta cuatro decimales. Una entrada incorrecta muestra los límites y, al salir del campo, se recupera la última posición válida.

El cambio de pestaña o idioma conserva el modo y la edición. Una revisión nueva arranca en posición montada. Un fallo del visor bloquea las descargas geométricas. Si se recupera el contexto de WebGL, se reconstruye la vista con la revisión disponible.

## Comprobación manual con el ejemplo v4

1. Cargar [el conjunto](../public/example-project.json). En **Explosionada**, probar 18,5 mm, seleccionar la mitad A, ocultar la B, aislar la Mordaza y luego A. Cambiar a inglés y pasar por las tres pestañas.
2. En **Sección**, seleccionar **Planta**, mantener −Z y escribir 3,6 mm. Seguir el canal lateral hasta el taladro. A 10 mm se distingue el fondo del alojamiento ciego. Pulsar sobre el hueco pasante con A aislada y con todas las piezas visibles. Solo en el segundo caso se puede seleccionar el Raíl por el hueco.
3. En **Perfil**, situar X en −19,5823 mm. En **Frente**, situar Y en −17,4523 mm e invertir el corte. Ocultar todas las piezas y pulsar Esc en el lienzo. Comprobar la vista 3D original y las descargas.

## Qué se verificó

El [ensayo de navegador](../scripts/verify-inspection.mjs) compara la misma revisión, el mismo lienzo y la misma imagen del modelo con el encuadre 3D restablecido. Excluye del área comparada el borde fraccionario adyacente a la barra de cámara. En la prueba de inventario se igualaron desplazamiento y puntero para comparar el lienzo completo. Esto resolvió una diferencia limitada a la primera fila de la captura de cuatro piezas.

| Caso | Resultado |
| --- | --- |
| Geometría de la sección | [Pruebas de malla](../tests/inspection.test.js) para 171 planos interiores y 2 990 cortes adicionales por coordenadas de vértices del ejemplo a cuatro decimales, contando los dos sentidos. Diferencia entre el área de los triángulos y la de los contornos orientados inferior a 0,000001 mm². |
| Tangencias | Se corrigió una clasificación que ocultaba material en el Raíl a Y = −33,5523 y 29,0523 mm al conservar +Y, y en la mitad B a Z = 3 mm al conservar −Z. Ahora la orientación distingue dos regiones que se tocan de una cavidad. Se probaron también los planos exactos de las entradas y del fondo ciego. |
| Archivos | En cada navegador se descargaron el JSON, tres STL y dos ZIP en cuatro estados. Las 72 descargas coincidieron por SHA-256 con sus seis referencias respectivas. La separación, el aislamiento, la ocultación y el corte conservaron la revisión. |
| Interacción | Raíl solo, Mordaza sola y conjunto. Extremos, sentido, eje, selección sobre el material y a través de huecos, aristas, teclado, ratón, ES/EN, edición sin guardar y entrada táctil emulada a 390 y 320 px. |
| Recuperación | Error paramétrico y retorno a una revisión válida. Interrupción y reintento de WASM en los tres navegadores. Pérdida y restauración forzadas de WebGL en Chrome, con bloqueo de descarga durante el fallo. |
| Tráfico | Cero peticiones adicionales durante las vistas y sus descargas. Nueve escenarios de privacidad. Se interceptaron 17 eventos en cada una de las dos variantes de prueba con identificador y cero en los siete casos restantes. Umami sigue pendiente. |

La huella del ZIP de conjunto es `c1fa9829a0fe87c09979670db7e00dd4bc687f001bf61fcb84ac9b1be4635665`. El informe local de cada navegador guarda las seis huellas para cada estado.

## Mediciones locales

| Navegador | Grupos P1-C | Primera vista lista | Revisión v4 | 28 movimientos consecutivos del plano |
| --- | ---: | ---: | ---: | ---: |
| Chrome 158.0.8127.108 | 10 | 447 ms | 154,2 ms | 135–182 ms |
| Edge 159.0.4402.55 | 9 | 559 ms | 193,2 ms | 161–203 ms |
| WebKit 27.2 | 9 | 489 ms | 413 ms | 318–438 ms |

Una carga por navegador con perfil temporal, en este equipo y con otras pruebas en curso. La última columna mide el tiempo síncrono de enviar y atender 28 cambios de Z de −16 a 11 mm. En cuatro pasadas por navegador se repitió la misma serie de 9, 13 y 11 geometrías de renderizado según las piezas cortadas. Se volvió a las 7 originales al salir. Esta medida no estima la tasa de fotogramas ni la memoria de GPU.

Los cinco recursos de `dist/assets` suman 1 475 145 bytes sin comprimir, 18 619 más que en P1.0. El worker geométrico y el WASM coinciden por SHA-256 con P1.0. En la copia limpia, tras diez ciclos de generación y exportación y después de solicitar recolección, el heap usado por Node pasó de 47,3 a 47,5 MiB. La memoria residente pasó de 195,0 a 205,8 MiB. Las cifras incluyen el banco de pruebas.

## Regresión y reproducción

- **102 de 102 pruebas Node** sin omisiones, incluidas las siete de inspección. Se ejecutaron los barridos de placa, Raíl, fijaciones, conjunto y catálogo. El último generó 59 proyectos y rechazó los 56 casos negativos previstos. Pasaron los 27 grupos de regresión de P0 en cada navegador y la [prueba de inventario](ETAPA-P1-0.md) en Chrome.
- Trimesh 5.2.5, NumPy 1.25.2 y zipfile releyeron 278 STL y 92 ZIP de producto, además de las dos placas y las muestras sintéticas de inventario con 12 STL y 5 ZIP. La desviación lineal máxima observada en los controles de producto fue inferior a 0,000016 mm. Blender 2.91 detectó el control positivo y no encontró autointersecciones en 233 muestras. El importador local leyó diez STL de producto en Chrome.
- Se instaló una copia limpia de las dependencias con Node 24.22.1 y npm 10.8.2 desde caché sin red ni scripts de instalación. Se ejecutaron las pruebas, el inventario con relectura y la compilación. Coincidieron por SHA-256 los 19 archivos de distribución. Vite mantiene los avisos sobre el tamaño del módulo principal y la externalización de `node:module` en Manifold.

Desde la raíz del proyecto, con Node 24, Chrome, Edge y el WebKit de Playwright disponibles, ejecutar en PowerShell lo siguiente. El ensayo de inspección abre un servidor temporal en 127.0.0.1, puerto 4204. Para repetir solo Chrome basta con omitir el bucle y ejecutar `npm run verify:inspection` sin definir `RAIL_BROWSER`.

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
}
```

Las capturas y `verification.json` quedan en `artifacts/p1-2/<navegador>/`. Para la regresión completa, seguir los [comandos locales de P0](ETAPA-6.md) y la [relectura del inventario](ETAPA-P1-0.md). El [flujo de comprobación](../.github/workflows/check.yml) incorpora P1-C en Chrome. No se ejecutó GitHub Actions ni se publicó esta etapa.

**Límites.** Los dos modos son alternativos. No hay animación, desplazamiento libre de piezas, simulación ni exportación de cortes. Las comprobaciones de pantalla estrecha y los gestos se realizaron en Playwright. No se usó un teléfono físico ni se ensayaron piezas fabricadas. El corte representa la malla triangulada y no acredita ajuste, resistencia ni compatibilidad física.
