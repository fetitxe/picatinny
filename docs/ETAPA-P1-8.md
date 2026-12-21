# P1.8 · Mordaza tripartida continua

**Prueba P1-I · 0.14.0 local · 21 de diciembre de 2026.** Revisión de partida `4e6b041`. El alcance comprende M-01 a M-06, V-01 a V-06, UI-01 a UI-04 y E-01 a E-03 para la primera combinación tripartida. La bipartida continua sigue siendo el recorrido inicial. La segmentación, otros accionamientos y la exportación CAD quedan fuera de esta entrega.

## Decisiones y límites

El responsable del producto aprobó por separado la [sección escalonada](P1-8-ESTUDIO.md), el cierre único de [M4 × 30 y tuerca hexagonal reemplazable](MORDAZA.md) y la conservación de la división y las posiciones personalizadas. La referencia MIL-STD-1913 con el cambio de 1999 se aplica al Raíl. La forma y las holguras de la Mordaza son convenciones del editor.

La longitud en X admite de 10 a 250 mm, la anchura en Y de 34,6 a 80 mm y la altura de 11 a 80 mm. Se empieza con 24 × 36 × 18 mm. El perfil superior del Raíl fija Z = 0 y los labios bajan a −5,4 mm. En la tripartida se mantiene la simetría exterior. El desplazamiento Y pertenece a la bipartida y vuelve a aparecer al regresar.

| Pieza | Posición y control | Archivo |
| --- | --- | --- |
| A · lateral −Y | Labio inferior, pasante y asiento cilíndrico abierto de Ø7,4 mm a Y = −12,7 mm | `picatinny_clamp_left_mm.stl` |
| C · cuerpo central | Apoyo nominal sobre las crestas, pie de 15 mm, cara de 12,6 mm y canal abierto por abajo | `picatinny_clamp_center_mm.stl` |
| B · lateral +Y | Labio inferior, pasante y asiento hexagonal de 7,2 mm entre caras a Y = +12,7 mm | `picatinny_clamp_right_mm.stl` |

En el esquema A y B cubren los escalones de C con 0,9 mm de solape proyectado por lado. Las caras opuestas se sitúan a Z = 3,5 y 3,8 mm. El hueco horizontal también mide 0,3 mm. Las crestas contactan nominalmente con el centro y una banda de cada lateral. Parte del flanco inferior del Raíl coincide con los labios a 45°. En la prueba de sección a Z = −4 mm las dos superficies llegan a |Y| = 9,6652 mm. Las dos juntas interiores se mantienen sin chaflán. La opción de ajuste de los taladros de fijación no modifica el cierre ni estos contactos.

### Cierre y colocación

Apoyar C sobre el perfil, acercar A y B lateralmente, introducir el tornillo por A y la tuerca desde B. Para sustituirla, retirar primero el tornillo y sacar la tuerca por la misma entrada. El canal y los dos pasantes comparten el eje X local = 0, Z = 0,75 mm y diámetro 4,5 mm. Se comprueba el recorrido recto de las envolventes del vástago, cabeza y tuerca contra cada pieza y el Raíl, así como el solape entre sólidos. El cierre y la localización longitudinal comparten el vástago. La cresta del canal abierto está a Z = 3 mm.

La Mordaza sola se centra en X = 0. Con Raíl se busca la ranura admisible más próxima al centro y se desempata hacia −X. En el caso inicial de seis ranuras resulta X = −5,0038 mm. Se comprueban longitud, extremos, cuerpos y reservas. En la tripartida se reserva además el paso lateral de la cabeza y la sustitución de la tuerca frente a bridas y correas exteriores, incluso si no tocan la Mordaza. Si no queda sitio se bloquean todas las descargas geométricas. Se mantiene la regla histórica de la bipartida. En esta última un paso exterior puede requerir una comprobación manual adicional de acceso.

## Edición y archivos

- La primera selección de **Tripartida** avisa del cambio a [v9](../public/project-v9.schema.json) y ofrece conservar el original durante la sesión. La definición interior mantiene la revisión de sus opciones, de v3 a v8. La biblioteca local lee también la combinación de v9 con v8 y auxiliares.
- El cambio de arquitectura conserva los centros, bajas, giros y orden de los bloques. Los laterales corresponden por signo a A y B. Las fijaciones pasantes continúan en las franjas exteriores. Una huella de cara necesita material en una sola pieza. El fondo se comprueba también contra el escalón y la reserva del cierre. Se conserva el margen numérico de 0,01 mm y 1 mm de fondo en los rebajes.
- Si un centro manual cambia de cara, el punto conserva la referencia pendiente en `tripart.pending`. Se puede volver a la arquitectura anterior, corregir Y hacia la cara correspondiente, aceptar el nuevo destino o regenerar todo ese grupo. Si la huella cruza una junta, el diagnóstico dirige a Y. Una baja conserva su referencia para una posible restauración. Al volver a la bipartida sin referencias pendientes se descarga la versión correspondiente al resto de opciones.
- La vista explosionada desplaza A y B en Y. El centro permanece en su origen. Seleccionar, ocultar, aislar, seccionar o separar las piezas conserva las coordenadas del ZIP. Los archivos excluyen herrajes, tubo y geometrías de inspección.

## Evidencias digitales

| Caso | Resultado |
| --- | --- |
| Geometría y límites | 150 ternas de medidas válidas, incluidos extremos y su paso adyacente. Se validaron entradas fuera de intervalo, coma decimal, alturas de fondo y separaciones a ambos lados de los umbrales. |
| Combinación de fijaciones | Las doce familias por separado y las 66 parejas sin repetición generaron tres sólidos en una Mordaza de 180 × 80 × 27 mm. Se probó además un caso de 46 × 48 × 18 mm con imán central y dos pasantes laterales. |
| Contacto y acceso | La prueba independiente del escalón admitió hasta 0,3000 mm de traslación en cada eje por separado y detectó interferencia a 0,3001 mm. Una brida bloqueó el acceso en cada lado, se eligió otra ranura al quedar disponible y se rechazó el caso sin alternativa. |
| Conflictos | Imán en Y = 0 procedente de A con división +6 mm y pasante en X = 0 sobre el cierre. Se guardó y reabrió el borrador con dos errores, se canceló una propuesta, se forzó otra imposible a 10 mm de longitud y se reparó por grupos. Se comparó el resultado con una generación limpia. |
| Continuidad | ZIP idénticos a la revisión inicial en cuatro divisiones de P0, incluidos ambos extremos. Se validaron esquemas y referencias, casos sin Mordaza, parejas repetidas y versiones desconocidas. |
| Inventario | Tres STL en la Mordaza sola, cuatro con el Raíl inicial y siete con Raíl, contraparte de tubo y dos topes. Se rechazaron estados pendientes, errores y respuestas obsoletas. |
| Inspección y archivos locales | Un visor, teclado, ratón, táctil, español e inglés, 320 y 390 px, biblioteca, sección, explosión y recuperación de WebGL en Chrome. Los recorridos de regresión incluyeron la interrupción de WASM. Se bloqueó el tráfico externo. Solo se observó la preferencia de idioma en almacenamiento local. En Chrome se inspeccionó también IndexedDB. |

### Medidas y repetibilidad

**170 pruebas de Node superadas** con Node 24.22.1, npm 10.8.2 y Manifold 4.0.0. La instalación limpia desde la caché local repitió las 170 y produjo los mismos 29 archivos de distribución por SHA-256. Vite mantiene los avisos sobre el paquete principal superior a 500 kB y la externalización de `node:module` de Manifold. La vista previa en `/picatinny/` respondió con HTTP 200 y sirvió el esquema v9 con `tripart-1` y `civil-7`.

| Navegador | Primera vista | Selección y confirmación de la tripartida | Grupos de P1-I |
| --- | ---: | ---: | ---: |
| Chrome 158.0.8127.108 | 513 ms | 124 ms | 7 |
| Edge 159.0.4402.72 | 761 ms | 138 ms | 6 |
| WebKit 27.2 | 541 ms | 199 ms | 6 |

Una observación local automatizada por navegador. En Node, cinco ciclos de calentamiento y 25 repeticiones de escritura y lectura del JSON, generación y ZIP dieron una mediana de 243 ms y un máximo de 364 ms. Variación de memoria del heap tras solicitar recolección de +229 568 bytes. El conjunto de doce ranuras, base de 64 × 3 mm, asiento Ø25 con cuerda 15,6718 mm y contraparte en X = −22 mm, dos topes y la tripartida inicial produjo 9 164 triángulos. El ZIP de 459 714 bytes coincidió en Node y los tres navegadores. SHA-256 `7ac2898f4a57136ec299fdd128eb164fccb11fa78d02632de42531aaf21a8a33`.

[El lector independiente](../scripts/check_tripart.py) usó Trimesh 5.2.5 y NumPy 1.25.2. Comprobó 51 STL y 15 ZIP de navegador, incluidos nombres, CRC, bytes individuales, normales, orientación, conectividad, topología y posiciones nominales. Para 36 cuerpos de Mordaza se verificaron las secciones y el volumen por integración en franjas, con el canal discretizado en 128 lados y los rebajes y chaflanes correspondientes. Desviación lineal máxima de 0,000000763 mm y relativa de volumen de 0,00000526 %. Se conservaron los umbrales de 0,0001 mm y el mayor de 0,001 % o 0,001 mm³. Son controles digitales.

Blender 2.91.0 detectó el control positivo y no encontró autointersecciones en los 17 STL de Chrome ni cruces entre los tres cuerpos en cada una de las cuatro muestras. Los contactos previstos con el Raíl se contrastaron por sección y volumen común, sin exigir que desaparezcan las caras de apoyo. El lector local de Kiri:Moto abrió los tres cuerpos montados y los tres con fijaciones. Conservó los registros de triángulos y la forma tras el centrado con un desvío máximo de 0,000000477 mm.

También se ejecutaron los recorridos históricos de P0, tubo, caras, orejetas, auxiliares, biblioteca e inspección en los tres motores, e inventario y privacidad en Chrome. Tras ajustar el foco de teclado se repitieron P1-I en los tres y los recorridos de P0, inventario y privacidad en Chrome. Se releyeron por separado dos placas, 278 STL y 92 ZIP de P0, 12 STL y 5 ZIP de inventario, 15 STL y 12 ZIP de topes, 33 STL y 3 ZIP con orejetas, 33 STL y 6 ZIP de caras y 36 STL y 9 ZIP de tubo.

## Reproducción

Desde la raíz, con las dependencias de [arquitectura](ARQUITECTURA.md), navegadores, paquetes Python, Blender y la copia local verificada del lector indicada en la [etapa 2](ETAPA-2.md).

```powershell
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run build
node experiments/tripart/access.mjs
node experiments/tripart/clearance.mjs
node --expose-gc experiments/tripart/sweep.mjs
foreach ($engine in 'chrome','msedge','webkit') {
  $env:RAIL_BROWSER = $engine
  npm run verify:tripart
}
python scripts/check_tripart.py chrome msedge webkit
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/check_intersections.py -- tripart
node scripts/verify-import.mjs tripart
```

[El recorrido de navegador](../scripts/verify-tripart.mjs) escribe las muestras en `artifacts/p1-8/<navegador>`, fuera del sitio. El fichero `picatinny_clamp_mm.json` corresponde a `solo.zip`. El ZIP `picatinny_clamp_mm.zip` es el grupo en las coordenadas del conjunto de siete piezas. Los procedimientos de regresión están enlazados desde el [índice de etapas](../README.md) y [P1-H](ETAPA-P1-7.md).

**Sin ensayo físico.** Pendientes las medidas y tolerancias reales, la fabricación, el acceso con herramienta, el apriete, la extracción efectiva y el contacto en cada contraparte civil. No se acredita resistencia, retención ni compatibilidad universal. La entrega es local. No se ha publicado ni activado Umami.
