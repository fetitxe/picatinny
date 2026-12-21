# P1.7 · Superficie cilíndrica y abrazadera · P1-H

**Versión local 0.13.0**, sobre P1.6 (`a0ea31d`). R-04 cubre la base inferior. R-05 y F-01 a F-05 cubren la fijación y su convivencia con los demás bloques. La contraparte pertenece al Raíl. La Mordaza, su cierre transversal y los Componentes auxiliares conservan sus funciones. Se mantienen UI-04, V-01 a V-06 y E-01 a E-03.

## Referencias civiles y decisiones

El [Manfrotto MVT535AQ](https://www.manfrotto.com/global-en/mpro-aluminium-single-leg-video-tripod-3-risers-mvt535aq/) declara tramos de 35,4, 29,5, 25 y 20 mm. La [varilla de vídeo SmallRig 1052](https://www.smallrig.com/smallrig-2pcs-15mm-black-aluminum-alloy-rod-m12-25cm-10inch-1052.html) proporciona el caso estrecho de 15 mm. Son diámetros para cilindros de control. El editor no presupone que los tramos reales sean circulares, uniformes o accesibles en toda su longitud.

| Parámetro | Convención aprobada del generador |
| --- | --- |
| Diámetro exterior D | De 15 a 40 mm. El valor inicial es 25 mm. |
| Cuerda w | De 8 a 15,6718 mm y estrictamente menor que D. Empieza en el ancho del cuello. El usuario decide si la reduce. |
| Extensión | Eje paralelo a X y centrado en Y. El arco recorre la longitud del cuerpo, sin llegar a las prolongaciones. El perfil superior se conserva recto. |
| Espesor de base | Mínimo en el centro, de 0,01 a 50 mm según los límites digitales previos. En los laterales se añade la flecha. Se admiten base mínima y ampliada, también con alas independientes. |
| Contraparte inferior | Desmontable, 20 mm en X, espesor mínimo de 4 mm y asiento opuesto con la misma cuerda. Centro X inicial 0, editable. Debe quedar dentro del cuerpo. |
| Cierre | Dos M4 verticales con pasantes fijos de Ø4,5 mm. Ejes a ±máx(22, D/2 + 6) mm en Y. Desde cada eje se exigen al menos 6 mm hasta el borde. Cabezas cilíndricas arriba y tuercas exteriores abajo. |

La geometría M4 parte del [catálogo de fijaciones](CATALOGO.md) y las [envolventes nominales del cierre](MORDAZA.md). En el nuevo cierre se reutilizan el pasante, la cabeza Ø7 × 4 mm y la tuerca entre caras de 7 mm y altura 3,2 mm. Las longitudes de ambos tornillos de la abrazadera dependen del proyecto. El editor muestra la distancia entre el apoyo de la cabeza y el de la tuerca, igual a D + espesor central + 4 mm. En el caso inicial da 32 mm antes de contar la tuerca. Falta elegir una referencia con longitud, rosca útil, salida y acceso adecuados. El M4 × 30 de la Mordaza permanece independiente.

## Sección y montaje nominal

Para radio r = D/2 y semiancho a = w/2, la flecha es `a² / (r + √(r² − a²))`. El centro del tubo está en Z = −9,3218 − espesor central − r. Las alas continúan a cota constante desde el extremo del arco. El asiento de la contraparte se refleja respecto al eje del tubo. La separación entre los planos de las alas enfrentadas es `2 √(r² − a²)`. Exigir w < D evita que desaparezca esta separación. El cálculo no modela compresión.

| Caso | Resultado geométrico |
| --- | --- |
| Ø25, cuerda 15,6718, espesor 3 | Flecha de 2,760972 mm, alas de 5,760972 mm y separación de 19,478056 mm. Centros en Y = ±22 mm y base simétrica de al menos 56 mm con contraparte. |
| Ø15, cuerda inicial | El arco solicitado no existe. Se conserva la entrada y se bloquea la geometría. |
| Ø15, cuerda 12, espesor 5 | Flecha de 3 mm, alas de 8 mm y separación de 9 mm. |
| Ø40, cuerda 8 | Flecha de 0,404082 mm. Con contraparte se exigen centros en Y = ±26 mm y al menos 64 mm de ancho simétrico. |

La malla usa intersecciones de tangentes a la circunferencia. Cada paso angular es como máximo 0,0035 rad. Con ello las facetas se mantienen fuera del cilindro ideal antes del redondeo numérico. El cálculo de volumen descuenta el segmento poligonal de la sección rectangular y comprueba por separado las aberturas, reservas y chaflanes. La medición externa compara las mallas con el círculo analítico. Los errores numéricos de los STL se indican más abajo.

**Secuencia de referencia.** Situar el asiento sobre el cilindro, presentar la contraparte desde abajo y comprobar el paso vertical de ambos M4, con las cabezas sobre las alas y las tuercas bajo la contraparte. El montaje se plantea antes de colocar la Mordaza y los topes. Para desmontar se invierte el orden. El esquema muestra una sección nominal y el tubo de control discontinuo. En el visor, seleccionar **Sección → X**, introducir el centro X y elegir **Perfil** para inspeccionar el corte por los pasantes. En **Explosionada** la contraparte baja en Z. La exportación conserva las posiciones de montaje.

## Conflictos, archivos e inventario

- Las orejetas activas y el asiento curvo son incompatibles. Al cambiar de base, los ajustes de orejetas siguen disponibles. Desactivar el asiento con la abrazadera solicitada conserva la petición en conflicto. La opción **Quitar ajustes de tubo** pide confirmación.
- Las huellas de las fijaciones se comprueban contra el arco completo. Los cortes con acceso inferior deben quedar también fuera de la proyección del tubo y de la contraparte. Los insertos ciegos abiertos por arriba pueden aprovechar las alas planas. Se reservan en planta 6 mm a cada lado de los ejes M4 en X e Y. El margen numérico de 0,01 mm y las reservas rectangulares son conservadores. No se simulan las herramientas del usuario.
- La altura de las cabezas M4 interviene en la búsqueda de ranura para la Mordaza. Si no queda ninguna admisible, el proyecto conserva sus parámetros y bloquea la exportación. La posición longitudinal de la abrazadera no se desplaza para resolver el conflicto.
- La [definición v8](../public/project-v8.schema.json) envuelve una definición anterior v1 a v7 con Raíl y añade activación, diámetro, cuerda, petición de abrazadera y centro X. Conserva los ajustes desactivados y los borradores representables en la [biblioteca](../public/library-v1.schema.json). La primera activación ofrece una copia. Quitar los ajustes devuelve la revisión correspondiente al resto del proyecto. Los límites de 64 KiB por proyecto y 1 MiB por colección siguen vigentes.
- El Raíl solo da un STL. Con abrazadera, su ZIP reúne `picatinny_rail_mm.stl` y `picatinny_tube_bridge_mm.stl`. El ZIP completo puede incluir además las dos mitades de la Mordaza y dos topes. Los herrajes y el tubo de control se excluyen del inventario y los archivos. Ocultar piezas o abrir una sección no altera los bytes.

## Evidencia digital ejecutada

| Control | Resultado |
| --- | --- |
| [Estudio de sección](../experiments/tube/contact.mjs) y [tangentes](../experiments/tube/tangents.mjs) | Contraste por integración de 100 000 muestras por caso válido. En 21 aproximaciones de arco, con redondeo a precisión STL y un espesor central de 50 mm, se midieron desviaciones radiales entre −0,00000177 y +0,00003204 mm. |
| [Pruebas de P1-H](../tests/tube.test.js) | Diez pruebas nuevas. Límites de diámetro, cuerda, igualdad, espesor, longitud, ancho y X con incrementos de 0,0001 mm. Entrada parcial, signos, coma decimal, extremos, perfil, cierre, colisiones, recuperación y archivo. En el cuerpo inicial de 60,0456 mm se admite X = ±20,0228 mm y se rechaza ±20,0229 mm. |
| [Barrido](../experiments/tube/sweep.mjs) | Se generaron y exportaron 126 variantes con siete diámetros, tres cuerdas, tres espesores y dos estados de abrazadera. Se ensayaron las doce familias de fijación sobre Ø20 con y sin contraparte, 24 casos, y las tres familias de cara juntas en dos órdenes. |
| Interacciones | AMPS M4 cabe en el caso Ø20 ensayado y se rechazó sobre Ø25 por el acceso inferior. En seis ranuras, con una Mordaza de 48 mm de ancho, X = 0 bloquea el montaje y X = 20 lo permite en el modelo. Se probó el conflicto de una huella sobre la curva junto a un segundo bloque sobre el cierre. Tras guardar y recargar se canceló una propuesta, se corrigieron los grupos por separado y se recuperó la geometría limpia. Se comprobó también una regeneración imposible sin alterar el original. |
| [Navegadores](../scripts/verify-tube.mjs) | Se conservaron 19 descargas por motor. Pruebas en ES y EN, teclado, ratón, tacto emulado, 320 y 390 px, copia, biblioteca, vista de sección, aislamiento, explosión, ediciones rápidas y versión desconocida. En Chrome la pérdida de WebGL bloqueó la geometría, permitió guardar JSON y se recuperó el mismo ZIP. |
| [Trimesh 5.2.5, NumPy 1.25.2 y zipfile](../scripts/check_tube.py) | **36 STL y 9 ZIP**. Se validaron continuidad, orientación, normales, característica de Euler, nombres, CRC y coincidencia de bytes entre motores y archivos. En 24 piezas curvas se midieron volumen y secciones en tres estaciones longitudinales y siete posiciones de la cuerda, pasantes y cortes de control. Error lineal máximo de 0,00002618 mm y error relativo máximo de volumen de 0,000000566. Desvíos radiales entre −0,000001434 y +0,000025868 mm. Se mantuvieron los límites digitales de 0,0001 mm y el mayor de 0,001 mm³ o 0,001 %. |
| [Blender 2.91](../scripts/check_intersections.py) y [lector Kiri:Moto](../scripts/verify-import.mjs) | Blender detectó el control positivo y no encontró autointersecciones en los 12 STL de Chrome ni cruces de la contraparte o los topes con las otras piezas del conjunto. Kiri:Moto importó siete STL. Descontado el centrado, la mayor variación de coordenada fue inferior a 0,000000477 mm. |

### Repetición y regresión

**161 pruebas superadas** con Node 24.22.1, npm 10.8.2 y Manifold 4.0.0. La instalación limpia desde la caché local repitió las 161 y produjo los mismos 28 archivos de compilación por SHA-256. Persisten los avisos de Vite sobre el tamaño del paquete principal y la externalización de `node:module` de Manifold.

El conjunto de doce ranuras, base de 64 × 3 mm, Ø25, cuerda de 15,6718 mm, X = −22 mm, Mordaza inicial y dos topes produjo 8 804 triángulos y seis STL. El ZIP de 441 482 bytes coincidió en Node y los tres navegadores. SHA-256 `77ec43cbd88928d352c05dc17519734b59ca757aa2235dd020b9fe40d4c779e8`.

| Motor | Primera vista | Activar asiento y aceptar copia | Grupos de P1-H |
| --- | ---: | ---: | ---: |
| Chrome 158.0.8127.108 | 540 ms | 134 ms | 9 |
| Edge 159.0.4402.72 | 592 ms | 152 ms | 8 |
| WebKit 27.2 | 617 ms | 242 ms | 8 |

Una observación local por motor, con automatización. En el barrido final de Node, tras cinco ciclos de calentamiento, 25 ciclos de escritura y lectura del JSON, generación y ZIP dieron una mediana de 223 ms y un máximo de 270 ms. La diferencia de memoria del heap tras solicitar recolección fue de +187 024 bytes. Los ZIP se mantuvieron idénticos.

Se repitieron los recorridos P0, inspección, biblioteca, topes, orejetas y alojamientos de cara en los tres motores. Se ejecutaron inventario y privacidad en Chrome, con recuperación de WASM en los recorridos de navegador. Las pruebas de P1-H bloquearon el tráfico exterior y solo encontraron la preferencia de idioma en almacenamiento local. En Chrome se comprobó también IndexedDB. La regresión independiente releyó dos placas, 278 STL y 92 ZIP de P0, 12 STL y 5 ZIP de inventario, 15 STL y 12 ZIP de topes, 33 STL y 3 ZIP con orejetas y 33 STL y 6 ZIP de fijaciones de cara.

## Reproducción

Desde la raíz, con las dependencias de [arquitectura](ARQUITECTURA.md), navegadores, paquetes Python y Blender instalados. El lector de STL necesita la copia local verificada indicada en la [etapa 2](ETAPA-2.md).

```powershell
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run build
node experiments/tube/contact.mjs
node experiments/tube/tangents.mjs
node --expose-gc experiments/tube/sweep.mjs
foreach ($engine in 'chrome','msedge','webkit') {
  $env:RAIL_BROWSER = $engine
  npm run verify:tube
}
python scripts/check_tube.py chrome msedge webkit
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/check_intersections.py -- tube
node scripts/verify-import.mjs tube
```

Las capturas y muestras se escriben en `artifacts/p1-7/<navegador>` y quedan fuera del sitio. Los procedimientos anteriores están en [P0](ETAPA-6.md), [inventario](ETAPA-P1-0.md), [inspección](ETAPA-P1-2.md), [biblioteca](ETAPA-P1-3.md), [auxiliares](ETAPA-P1-4.md), [orejetas](ETAPA-P1-5.md) y [alojamientos](ETAPA-P1-6.md).

**Sin ensayo físico.** Pendientes diámetro real, ovalidad, conicidad, longitud útil, acceso a bloqueos, material, fabricación, orientación, herrajes y contacto en cada contraparte civil. La malla no acredita presión, retención, resistencia ni compatibilidad comercial. La entrega es local. No se ha publicado ni activado Umami. P1.8 queda fuera de esta etapa.
