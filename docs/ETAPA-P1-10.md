# P1.10 · Accionamientos de la Mordaza

**P1-K · 0.16.0 local · 22 de diciembre de 2026.** Revisión de partida `bc32b75`. Verificación digital del pomo manual y de la leva regulable. Cubre M-01 a M-06, combinaciones F-04, conflictos V-01 a V-06, UI-01 a UI-04 y E-01 a E-03. Las [fichas comerciales y convenciones de cálculo](ACCIONAMIENTOS.md) describen las referencias, cotas y límites. Sin ensayo físico. La publicación y P1.11 quedan fuera de esta etapa.

## Reproducir el cambio en el editor

1. En el proyecto inicial de seis ranuras selecciona **Mordaza → Añadir Mordaza**. El cierre inicial conserva el M4 × 30 por A y la tuerca reemplazable en B. La posición nominal de la ranura es X = −5,0038 mm.
2. En **Cierre transversal → Accionamiento** selecciona **Pomo manual**. La primera activación ofrece conservar el original. Tras aceptar, el tornillo es un DIN 933 M4 × 40 por B y el pomo es una tuerca DIN 466 M4 por A. En **Montada**, mueve el deslizador hasta 360°. El avance nominal de una vuelta es 0,7 mm.
3. Cambia a **Leva rápida** y elige **Planta**. Compara 0°, 45° y 90°. El contorno ámbar reserva el recorrido hacia −Y. A 36 mm de anchura se mantiene el tornillo de 40 y aparece el aviso de vuelo de arandela de 1,85 mm. La referencia de 0,5 mm de carrera total se incorpora a las reservas. La vista solo representa el ángulo de la leva.
4. Prueba 37,2001 mm de ancho. Con las convenciones del editor no cabe ninguna de las cuatro longitudes de tornillo para la leva. El proyecto conserva el mando, ofrece guardar el borrador y bloquea los STL y ZIP. Con 37,3 mm vuelve a generarse y pasa a M4 × 45. Los intervalos completos figuran en la [tabla de selección](ACCIONAMIENTOS.md#cómo-se-selecciona-el-tornillo).
5. Vuelve al tornillo inicial. El proyecto recupera el formato de las demás opciones. **Volver al original** recupera la copia inicial de la sesión. Descarga el JSON antes de salir si quieres conservarla.

### Cobertura de la Mordaza

| División | Sujeción | Piezas de Mordaza | Muestras de navegador por mando | Eje local X |
| --- | --- | --- | --- | --- |
| Bipartida | Continua | A, B | 24 × 36 × 18 mm, M4 × 40 | 0 mm |
| Tripartida | Continua | A, C, B | 24 × 44 × 18 mm, M4 × 45 | 0 mm |
| Bipartida | Dos zonas | A, B | 24 × 52 × 18 mm, M4 × 50 | −6 mm |
| Tripartida | Dos zonas | A, C, B | 24 × 68 × 18 mm, M4 × 60 | −6 mm |

Se probaron las cuatro filas con cada mando y también con el cierre anterior. Cada configuración mantiene **un cierre y una referencia longitudinal**. Las zonas cambian el eje local. El mando determina las reservas, el herraje y la profundidad del asiento. El número de STL de la Mordaza depende de su división transversal. Las guías se ocultan al separar piezas, seccionar u ocultar un cuerpo de la Mordaza. La cámara, el ángulo y la visibilidad quedan fuera del archivo.

[JSON v11](../public/project-v11.schema.json) conserva el soporte con Mordaza de v3 a v10 en `definition` y la selección en `control`, con `knob` o `cam`. Se mantiene el límite de 65 536 bytes. La biblioteca local conserva el anidamiento de versiones, las opciones, los filtros y los borradores. La elección de mando por sí sola mantiene las medidas, las zonas y las coordenadas de las fijaciones. Las opciones incompatibles se deshabilitan al elegir. Un conflicto posterior conserva la selección hasta corregirlo.

## Resultados de cálculo

| Caso y condición esperada | Resultado observado |
| --- | --- |
| [Pruebas de Node](../tests/controls.test.js) y compilación reproducible | 189 aprobadas, diez específicas de P1-K, sin omisiones. Se repitieron con instalación limpia, sin validadores pregenerados. Coincidieron por SHA-256 los 31 archivos compilados. |
| Longitud comercial y límites | Se comprobó el resultado de selección en los 454 001 anchos de 34,6 a 80 mm, con paso de 0,0001 mm para cada mando. También se ensayaron cero, negativos, campo vacío, separador decimal, exceso de precisión y valores fuera de rango. El pomo admite todo el intervalo en este control. La leva admite de 34,6 a 37,2 y de 37,3 a 77,2 mm. Las demás reservas se comprueban aparte. |
| [Barrido del generador](../experiments/controls/sweep.mjs) | 192 casos de dimensiones y topología con ambos mandos, ambas divisiones y sujeción continua o de 2 a 6 zonas. Ocho combinaciones de mando, división y sujeción continua o de dos zonas, con 12 familias solas y 66 parejas por combinación. Se generaron los 624 proyectos sobre cuerpos de 180 × 76 × 27 mm. |
| Ranura y referencia | Se repitieron las [pruebas M-04](../tests/assembly.test.js) con 36 001 posiciones angulares de la envolvente por caso. Se admitieron la sección nominal de 5,2324 × 2,9972 mm y dos perfiles ideales Weaver de 4,572 mm de ancho, con fondo plano a 2 mm o semicircular de radio 2,286 mm. Se rechazaron las secciones insuficientes. Con fondo plano de 2 mm, 4,2626 mm no pasó el margen digital y 4,2627 mm sí. No se verificaron flancos ni ejemplares Weaver comerciales. |
| Interferencia solo durante el giro | Tres ranuras, base de 150 mm, Mordaza inicial y una brida en X = 11, Y = −55 mm. Las posiciones extremas resultaron libres. El sector intermedio bloqueó la leva. El pomo pasó el control. Mover la brida a X = −11 mm permitió la leva. Con nueve ranuras y la brida inicial se encontró otra posición de montaje en X = +30,0228 mm. |
| Acceso y altura | Una brida en X = 0 e Y = −40 mm bloqueó la entrada por A. En +40 mm bloqueó B. Con nueve ranuras y Mordaza de 88 mm, una cabeza M4 en X = 22, Y = −55 mm quedó por debajo del barrido y la M5 lo invadió. En las dos variantes segmentadas se comprobó el acceso respecto al eje desplazado y la conservación de un tope en conflicto. |
| Superficies y accesorios | Se verificó el exceso de la arandela de 1,85 mm en la Mordaza inicial, 3 mm en zonas de 10 y 3,3 mm en el cuerpo continuo de 10 con chaflán. La contraparte de tubo centrada en un Raíl de tres ranuras bloqueó el mando por la cabeza de su M4. Con siete ranuras, ambas divisiones continuas y ambos mandos encontraron sitio en X = −20,0152 mm. |
| Dos bloques personalizados | Una brida invadió el recorrido y un pasante de la Mordaza invadió el eje. Se conservó el borrador después de recargar, cancelar y probar una regeneración imposible. La regeneración de bridas mantuvo el pasante manual y el bloqueo. Al regenerar después los pasantes, el ZIP coincidió con el del reparto limpio. Se probó además la reserva para sustituir una tuerca lateral. |

## Pruebas de navegador y archivos

El [recorrido de navegador](../scripts/verify-controls.mjs) comprobó ES/EN, visor único, ratón, teclado y gestos táctiles a 320 y 390 px, copia y cancelación, edición rápida, exportación por pieza, grupo y conjunto, biblioteca v11, rechazo de v12 y recuperación del original. Se comprobó la igualdad binaria de las descargas durante la inspección, al ocultar piezas y después de recargar. En Chrome se interrumpieron WebGL y la carga WASM. El JSON siguió disponible y el ZIP recuperado coincidió con el original. El control de tráfico no registró envíos de diseños ni solicitudes externas. Solo se observó el idioma en almacenamiento local. En Chrome se comprobó también que IndexedDB estaba vacío.

| Navegador | Primera generación | Activación del pomo | Grupos aprobados |
| --- | ---: | ---: | ---: |
| Chrome 159.0.8154.113 | 812 ms | 259 ms | 10 |
| Edge 159.0.4402.72 | 837 ms | 285 ms | 8 |
| WebKit 27.2 | 837 ms | 313 ms | 8 |

Tiempos de una ejecución local por navegador. En Node 24.22.1, tras cinco ciclos de calentamiento, 25 repeticiones de serialización, lectura, generación y ZIP dieron una mediana de 297 ms y un máximo de 453 ms. La variación de memoria del heap tras solicitar recolección fue de +228 216 bytes.

**Ejemplo de siete piezas.** Raíl de doce ranuras, base de 64 mm, tubo de referencia Ø25 mm, contraparte a X = −22 mm, dos topes y Mordaza tripartida de 60 mm con tres zonas de 14 mm en −22, 0 y +22 mm. La leva se sitúa en la zona central. El conjunto dio 8 874 triángulos y un ZIP de 445 214 bytes. Node y los tres navegadores coincidieron en SHA-256 `8d8dab70f4fa73b277356feb9041aa54471857701f9d4577193355e3e85a1e47`.

- [Trimesh 5.2.5 y NumPy 1.25.2](../scripts/check_controls.py) releyeron 90 STL y 33 ZIP. Se contrastaron nombres, CRC, bytes, conectividad, normales, orientación y topología. En los 75 cuerpos de Mordaza se midieron las entradas, la posición de asiento, los apoyos y el canal. La integración independiente por franjas dio un error relativo máximo de volumen de 0,00000528 % y el máximo error lineal fue de 0,000000577 mm. Los límites de comparación permanecen en 0,0001 mm y el mayor de 0,001 % o 0,001 mm³.
- [Blender 2.91.0](../scripts/check_intersections.py) detectó el control positivo y no encontró autointersecciones en los 30 STL de Chrome ni cruces entre los cuerpos de la Mordaza de las diez muestras. También se contrastaron los topes y la contraparte con las demás piezas. El motor comprobó el volumen común en los contactos nominales.
- [El lector local de Kiri:Moto](../scripts/verify-import.mjs) releyó 20 STL de las ocho configuraciones de la tabla. Conservó los registros de triángulos, con un desvío de forma tras el centrado de hasta 0,000000775 mm.

**Regresión.** Se repitieron los recorridos P0, zonas, tripartida, tubo, caras, orejetas, auxiliares, biblioteca e inspección en los tres motores, e inventario y privacidad en Chrome. La relectura independiente incluyó dos placas, 278 STL y 92 ZIP de P0, 12 STL y 5 ZIP de inventario, 15 STL y 12 ZIP de topes, 33 STL y 3 ZIP con orejetas, 33 STL y 6 ZIP de caras, 36 STL y 9 ZIP de tubo, 51 STL y 15 ZIP de tripartida y 48 STL y 18 ZIP de zonas.

**Incidencias resueltas.** Se corrigieron un desbordamiento en pantalla estrecha y la activación de zonas omitida al construir el ejemplo del barrido. En una repetición, la prueba de auxiliares en Chrome agotó la espera de la primera generación mientras se recompilaba el sitio. Al repetirla sobre la compilación estable pasó sin ampliar el tiempo de espera.

## Reproducción

Desde la raíz, con las dependencias de [arquitectura](ARQUITECTURA.md), Chrome, Edge, WebKit de Playwright, Python, Blender y la copia verificada del lector de la [etapa 2](ETAPA-2.md).

```powershell
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run build
node --expose-gc experiments/controls/sweep.mjs
foreach ($engine in 'chrome','msedge','webkit') {
  $env:RAIL_BROWSER = $engine
  npm run verify:controls
}
python scripts/check_controls.py chrome msedge webkit
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/check_intersections.py -- controls
node scripts/verify-import.mjs controls
```

Las descargas y capturas quedan en `artifacts/p1-10/<navegador>`, fuera del sitio. El ejemplo inicial de pomo usa `knob.json` y `mounted.zip`. El borrador `conflicts.json` contiene la interferencia intermedia. El ejemplo de siete piezas comparte el nombre `picatinny_assembly_mm` en JSON y ZIP. La captura `sweep.png` muestra el barrido a 45°. La vista previa local respondió HTTP 200 y sirvió el esquema v11.

**Límites.** Vite conserva los avisos de externalización de `node:module` en Manifold y tamaño del paquete principal superior a 500 kB. Los cálculos de solape y barrido se limitan a las convenciones digitales descritas. Faltan muestras físicas de herrajes y dispositivos, tolerancias, acceso de mano, apoyo, ajuste real, montaje y retención. Quedan fuera las garantías de compatibilidad y resistencia. Se mantiene la entrega local y Umami pendiente.
