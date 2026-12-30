# P3.5 · Evaluación de uso, intercambio y fabricación

**ALPHA WOLVES TACTICAL** · Alpha Wolves · Autonomía en común.

P3.4 cerrada por el responsable del producto. Evaluación local sobre la misma compilación de la rama `revision-pre-p3`, JSON v23. [Castellano](http://127.0.0.1:4173/picatinny/es/) · [English](http://127.0.0.1:4173/picatinny/). El número 0.30.0 coincide con P2, que sigue publicada con proyectos v22. Sin publicación de P3 ni activación de Umami.

## Tres conclusiones independientes

| Ámbito | Evidencia y decisión |
| --- | --- |
| Autonomía | Pendiente por decisión del responsable. Cero sesiones humanas. La automatización reproduce los cuatro objetivos, pero no permite estimar la autonomía, los tiempos de uso ni la claridad percibida. |
| Integración digital | CadQuery 2.8.0 importó los STEP y Kiri:Moto 4.7.4 importó y laminó los STL de la serie. Escala y posiciones de origen comprobadas. La incidencia C se mantiene fuera de la serie válida y abierta. El laminado reveló pérdida local de trazado en los extremos de tres probetas. |
| Fabricación | Sin muestras físicas ni pruebas con las contrapartes reales. Quedan pendientes el ajuste, los accesos, el contacto y el desmontaje. No se acredita resistencia, compatibilidad comercial ni aptitud para fabricar todos los modelos. |

## Tareas del plan

El [recorrido de navegador](../scripts/verify-p3-5.mjs) empieza en la ruta de cada idioma. Chrome 159 y WebKit 27.2, castellano e inglés, a 320, 390 y 1440 px. Doce perfiles y 48 ejecuciones de tarea. Se emularon las entradas táctiles de los anchos móviles. Se revisaron las fichas y los archivos descargados. Los recorridos no registraron solicitudes externas ni errores de página. Ningún almacenamiento de sesión y solo la clave de idioma permitida en almacenamiento local.

| Tarea | Resultado observado |
| --- | --- |
| T1 · Raíl liso y panel | Seis ranuras. La propuesta conservó el STL liso hasta aplicarla. Dos M4 a X = ±20 mm, paso de 20 mm. Recarga del JSON sin conexión y STL idéntico. |
| T2 · Tubo | Ø25 mm sobre base mínima. El ZIP contiene Raíl y puente inferior. La ficha identifica los dos pasos, las bridas y dos M4 con sus tuercas. Se excluyen del CAD tubo y herrajes. |
| T3 · Cable | Solo las dos mitades de Mordaza y la tapa. Gancho integrado, cable Ø5,7 mm de referencia. La ficha pide cerrar la Mordaza, depositar el cable y colocar la tapa. Para retirarlo, elevar primero la tapa 15 mm. |
| T4 · Recuperación | [Entrada v21](p3-0/ajuste.json) a 18 mm. Con 16 mm la descarga queda bloqueada y se conserva el borrador. El error lleva al campo de altura. A 16,6 mm se reabre la definición v23 con dos cierres y X = −19, 1 y 21 mm. Raíl de 60,0456 mm y tres cuerpos de Mordaza, en sus posiciones nominales. |

Los STL por tarea coinciden entre los seis perfiles de cada motor. Se abrieron los ZIP antes y después de recargar T4. La matriz CAD toma las descargas de escritorio en castellano de ambos motores. Se suman tres configuraciones de ajuste, un control manual y los siete casos del lote de [P3.4](ETAPA-P3-4.md). Son 16 configuraciones por motor y 40 piezas por serie. Una misma pieza puede repetirse en diferentes conjuntos.

## CAD y laminador

- [Lectura de los archivos](../scripts/check_p3_5.py). CadQuery funciona como CAD programable local y comparte la familia Open CASCADE con el exportador. Se abrieron 80 STEP en milímetros, un sólido válido por archivo. Se reconstruyeron los conjuntos sin desplazar sus piezas. Se cotejaron 80 STL cerrados, volumen, seis cotas límite, 184 puntos de control y 114 pares de componentes sin intersección sólida detectada. Desviación máxima de cotas inferior a 0,0000018 mm respecto al modelo digital. Esa cifra mide diferencias numéricas.
- JSON de las tareas y posiciones se contrastan con los controles de la interfaz. Los STL de ambos motores coinciden byte a byte. En STEP se normalizan la fecha y el identificador del traductor antes de comparar. Los originales se importan sin transformar. Esta prueba no cubre todos los programas CAD.
- [Laminado](../scripts/slice-p3-5.mjs). Kiri:Moto recibió 40 entradas de Chrome, 38 contenidos STL distintos. Se comparó cada vértice antes de centrar. STL carece de unidades y se interpretó en mm. Tras centrar, el cambio máximo descontando la traslación fue inferior a 0,000002 mm. Se comprobó la posición relativa antes de separar las piezas. Cada pieza se laminó por separado en la orientación exportada, no como una placa de impresión conjunta.
- Perfil de referencia de P2.6. Boquilla de 0,4 mm, filamento de 1,75 mm, capas de 0,2 mm, tres perímetros, cuatro capas superiores e inferiores, relleno y soportes al 20 %, sin borde adicional. Se calcularon 2884 capas, entre 34 y 140 por entrada. Sin enviar instrucciones a una impresora ni distribuir trayectorias de máquina.

## Hallazgo de laminado · AC-14

En un Raíl de seis ranuras se probaron tres oblongos M4 con 10 mm de recorrido. El [control adicional](../scripts/probe-p3-5.mjs) conserva los puntos manuales y comprueba el rechazo de −0,2001 y +0,4001 mm. Volver a cero restituye el ancho nominal y conserva las posiciones válidas.

| Ajuste total | Ancho nominal | Centros exteriores X | Margen al extremo | Capas con cruce en ambos extremos |
| --- | --- | --- | --- | --- |
| −0,20 mm | 4,3 mm | ±22,8628 mm | 0,01 mm | 0 de 38 |
| +0,40 mm | 4,9 mm | ±22,5628 mm | 0,01 mm | 0 de 38 |
| Volver a cero | 4,5 mm | ±22,5628 mm | 0,21 mm | 0 de 38 |
| +0,40 mm, reparto manual | 4,9 mm | ±20 mm | 2,5728 mm | 38 de 38 |

La medición busca movimientos lineales con extrusión positiva que crucen Y = 0 en |X| > 28 mm, capas de índice 5 a 42, en la cama centrada de 300 × 175 mm del perfil. El Raíl liso y el del panel mantienen ambos cruces en las 38 capas. En las probetas automáticas falta el trazado de cierre en ese corte aunque los dos formatos conservan material. En la variante manual se usaron X = −20, 0 y +20 mm. La medición es local y no demuestra continuidad física de una impresión.

**Recomendación de uso.** Revisar el aviso de proximidad al borde y la vista de capas. Si se pierde el cierre, desplazar las fijaciones hacia el interior y comprobar de nuevo. Se mantiene la edición geométrica y el aviso actual. Un mínimo obligatorio o un reparto automático específico de fabricación requieren una decisión de producto.

## Incidencias y pruebas pendientes

La [incidencia C](SEGUIMIENTO-P3.md) sigue abierta. Al cargar [el caso largo](p3-0/C.json) como primer proyecto, ambos navegadores rechazaron el STEP, la ficha recogió el aviso y se conservaron los mismos bytes STL y JSON. Se repitió el caso de control, sin repetir la campaña histórica de 1335 intentos ni relajar las tolerancias.

Quedan disponibles las [tarjetas ES](p3-0/es.html), [tarjetas EN](p3-0/en.html), [guía de moderación](p3-0/PROTOCOLO.md) y [registro anónimo vacío](p3-0/registro.csv). La ronda de participantes, el móvil físico y el lector nativo siguen pendientes. El lote de moderación incluye las soluciones de control y se reserva al equipo.

Para la [verificación física](REFERENCIAS.md) hay tres filas independientes. Ensayar el Raíl con NOVOFLEX N=MOUNT XQ y la Mordaza por separado en cada uno de los dos emplazamientos Bushnell Engage SENDX2680A. Anotar muestra, proceso, material, orientación, cotas observadas, contacto, acceso, desmontaje y repetición. No extrapolar un emplazamiento al otro.

## Repetición local

Se mantuvo intacto el servidor 4173. Los 73 archivos del manifiesto coinciden y las dos páginas, el ejemplo y el sitemap respondieron HTTP 200. La reconstrucción aislada coincide en los 63 archivos de aplicación. Se superaron 322 pruebas unitarias sin omisiones.

Usar Node 24, Chrome y WebKit de Playwright, Python 3.11 con CadQuery 2.8.0 y trimesh 5.2.6 en un entorno local separado. Se requieren los dos recursos de Kiri:Moto con las huellas de [P2.6](ETAPA-P2-6.md), el lote ya descargado de P3.4 en `artifacts/seo-p34/work/artifacts/p3-4` y la compilación probada en `dist`. El lector CAD reutiliza los comprobadores de P3.1 y los nombres de piezas de los ZIP. El proceso de laminado intercepta los recursos en local.

```powershell
npm test
foreach ($engine in 'chrome','webkit') {
  $env:RAIL_BROWSER=$engine
  node scripts/verify-p3-5.mjs
  if ($LASTEXITCODE) { throw $engine }
}
node scripts/probe-p3-5.mjs
python scripts/check_p3_5.py
node scripts/slice-p3-5.mjs
python scripts/report_p3_5.py
$env:P3_DIST="$PWD/dist"
$env:P3_C_OUT="artifacts/p3-5"
node scripts/verify-p3-0-step.mjs
```

El [resumen de pruebas](../scripts/report_p3_5.py) coteja los informes por pieza y calcula los márgenes y cruces observados. El expediente local `artifacts/p3-5/evidencias.zip` reúne informes, cotas, entradas, descargas y verificadores. Las dependencias, perfiles y datos personales quedan fuera. P3.6 y cualquier publicación siguen pendientes de decisión.
