# P2.1d · Orejetas sobre franja ampliada

**Picatinny 0.22.0 · 22 de diciembre de 2026 · Entrega local para revisión.** Parte de [P2.1c](ETAPA-P2-1c.md), revisión 9c9c03b. Aplica R-04, R-05, F-01–05 y las pruebas P2-B de orejetas. El [estudio de P1.5](OREJETAS-BASE-AMPLIADA.md) y las [probetas de P2.0](ETAPA-P2-0.md#4-orejetas-y-franja-continua) se contrastan ahora con el Raíl completo.

## Recorrido de aceptación

1. En un Raíl de seis ranuras selecciona **Base inferior → Orejetas**. El núcleo mínimo inicial mide 15,6718 mm y lleva dos orejetas de 18 × 16 mm por lado. El ancho total es 47,6718 mm. Elige **Franja ampliada**. Con los valores iniciales verás 26 mm continuos y 58 mm totales.
2. Abre el [ejemplo v15 con AMPS M4](ejemplo-p2-1d.json). El espesor es 7 mm. La salida de 6 mm deja 38 mm de ancho total. Observa en planta dónde se reparten las cuatro reservas entre la franja y las orejetas. Descarga el Raíl como una sola pieza en STL o STEP.
3. Activa **Ajustar cada lado por separado**. En −Y escribe 94 mm. Con los 6 mm de salida se alcanza el límite de ese lado. Escribe 94,0001 mm para ver el conflicto y guardar el borrador. Recupera los 94 mm para volver a exportar. Los cambios en −Y dejan intacta la fila +Y.
4. Prueba otro Raíl de seis ranuras, con franja de 50 mm, espesor de 7 mm y orejetas iniciales. Añade una tuerca lateral M4. En **Editar centros**, usa Y = 17,2202 mm. Con X = 0 el canal llega hasta Y = 25. Con X = 15,0114 llega hasta Y = 41. En X = 6,0114 su boca cruza un escalón. La descarga geométrica se bloquea y el JSON conserva la posición hasta corregir o regenerar.

## Criterios aplicados

- **[Base y filas](../src/lugs.js).** Se comparten ancho, crecimientos independientes y espesor con la base ampliada. La salida se mide desde el borde continuo de cada lado. El crecimiento desde el cuello más la salida activa admite hasta 100 mm por lado. Se conservan las medias unidades de 0,0001 mm que resultan al repartir un ancho simétrico. El editor guarda los parámetros incluso cuando exceden el límite. Entre una y cuatro orejetas por lado activo, con una o ambas filas habilitadas. Esquinas rectas en todo el contorno con orejetas.
- **[Material y reservas](../src/fixings.js).** El ancho máximo por sí solo no describe el apoyo. Se comprueba cada huella contra la franja, las orejetas y los bordes exteriores. En una esquina entrante se mide la distancia al centro del disco. Para las reservas rectangulares se exige toda la anchura del tramo que sobresale. Los [alojamientos inferiores](../src/face-layout.js) aplican el mismo criterio. El planificador también busca posiciones entre orejetas. Puede quedar una solución manual aunque falle la búsqueda automática.
- **[Tuercas](CATALOGO.md#tuerca-reemplazable-por-el-lateral).** El borde de salida debe ser uniforme y guardar 0,01 mm en X respecto al escalón. Se mantiene la reserva de cabeza en el punto de fijación y se comprueba la boca con el ancho real del canal, en particular 8,2 mm para M5 frente a 8,5 mm de cabeza. Tanto la [reserva](../src/operations.js) como el [corte y su volumen](../src/cuts.js) usan el borde local. Se rechazan el contacto y el cruce del escalón.
- **[Edición](../src/editor.js).** Cambiar de base conserva las filas y las fijaciones personalizadas. Regenerar una fila devuelve todos sus centros X al reparto uniforme tras confirmación. Las fijaciones automáticas pueden responder al nuevo contorno. Los conflictos representables conservan sus datos y bloquean STL, STEP y ZIP. La fijación central y el asiento de tubo siguen siendo incompatibles con Orejetas.
- **[Proyecto v15](../public/project-v15.schema.json).** Reglas `project-4`, catálogo `civil-9`. El indicador opcional `rail.lugs.expanded` vale `true` para la franja ampliada. Su ausencia conserva el núcleo mínimo. Los lectores de v1–v14 mantienen sus contratos. Los proyectos, incluidas las ocho muestras y las entradas de colección v1, se guardan siempre en v15. Para volver a P1 se necesitan los originales compatibles.

## Verificación digital

Pruebas locales en Windows x64, Node 24.22.1, con una instalación independiente desde caché mediante `npm ci --offline --ignore-scripts --no-audit --no-fund`. El flujo de CI incorpora dos recorridos nuevos. No se ha ejecutado en GitHub.

| Comprobación | Resultado |
|---|---|
| [Reglas y recuperación](../tests/strip.test.js) | 245 pruebas Node superadas. Se cubren anchos con el mismo contorno máximo y distinto apoyo, 1 y 4 orejetas, longitud de cuerpo insuficiente, signos, un solo lado, asimetrías, límite conjunto, cambio de base y regeneración. Se verificaron los 15 formatos, el rechazo de v16 y la huella histórica de v6. |
| [Probetas P2-A](../experiments/p2-0/plates.mjs) | Repetidas primero en placas y después en una sección de 1 mm del cuerpo completo sin perforar. 15 configuraciones, 32 discos de 512 lados, 30 controles de umbral y esquina, 104 canales de los cuales 36 cruzan escalones. Con la reserva M4 en X = 0 e Y = ±17,2202 mm la franja de 41,4603 mm falla y las de 41,4604 y 41,4605 mm pasan. |
| Placa instrumental hipotética | Solo la franja de 26 mm con cuatro orejetas de salida 6 mm satisfizo simultáneamente las tres condiciones de apoyo, obstáculos y AMPS. En planta, el núcleo mínimo perdió 248,35 mm² de apoyo, la base uniforme de 26 mm dejó las cuatro reservas incompletas y la de 37,0174 mm invadió 110,174 mm² de obstáculos. La combinación dejó 0,5013 mm de margen exterior en Y. |
| [Modelos y conjuntos](../scripts/strip-cases.mjs) | 29 proyectos, incluidos AMPS, pasantes, alojamiento ciego, correa, tuercas y un caso mixto. La recarga reproduce el STL. Se verificaron los dos topes con cierre normal, pomo y leva, incluyendo el rechazo de cambios de longitud que obstruyen el montaje o el accionamiento. Dos controles de borde M5 con salida en la franja y en la orejeta. |
| [Lectura de STL](../scripts/check_strip.py) | Trimesh y NumPy comprobaron conectividad, orientación, continuidad de cada unión, sección de bocas y rebajes, área inferior perforada y volumen descontando los cortes. Diferencias máximas de 0,000201 mm² y 0,001543 mm³, dentro de 0,005 mm² y del mayor de 0,001 mm³ y 0,001 % del volumen. |
| [Matriz de STEP](../scripts/step-cases.mjs) | 597 sólidos, incluidos 43 nuevos. OCP comprobó 350 pares de la matriz. Cada uno de cuatro perfiles añadió 25 archivos y 21 pares. OCP y Brepkit 4.12.11 releyeron 697 archivos cada uno. Desviación máxima de volumen de la matriz frente al control de 2,741 × 10⁻⁷ mm³. Diferencia relativa entre lectores inferior a 6,74 × 10⁻¹¹. Los 455 STEP de P1 y los 554 de P2.1c coinciden con sus equivalentes tras normalizar únicamente la fecha y el contador del traductor. |
| [Navegadores](../scripts/verify-strip.mjs) | 48 recorridos entre Chrome 159.0.8154.113, Edge 159.0.4402.72 y WebKit 27.2, incluidos los seis de actualización y retorno desde P0 y P1. ES/EN a 320, 390 y 1440 px, edición, recarga de conflictos, foco y recuperación. Se cotejaron el STL de la probeta AMPS y los ZIP de seis STL y seis STEP del conjunto con leva por navegador. Se repitieron por separado los arranques que encontraron ocupados los puertos de zonas y orejetas. |
| Regresión | Placa, Raíl con 64 longitudes y 400 muestras de semilla 8121, 114 cortes, 80 montajes y catálogo de 73 proyectos con 56 rechazos previstos. Pasaron 16 ensayos adicionales de geometría y archivos, incluidos 192 casos de mando y 624 combinaciones. Se repitieron los 31 proyectos de fijación central. Pasaron 15 controles Python de mallas e inventario. Blender 2.91 procesó 418 entradas en 14 lotes con control positivo y sin intersecciones detectadas. Kiri:Moto reimportó 66 STL. |
| Distribución y recursos | 60 archivos idénticos entre compilaciones, 121 entradas del ZIP de fuentes y diez recursos CAD verificados. Dos sesiones locales en Chrome con Umami desactivado, incluida la exclusión explícita. Pruebas de privacidad, Ko-fi, cancelación, límite WASM de 1600 páginas y falta de memoria con 1599. Vite avisó del tamaño del módulo principal de 1263,75 kB, 266,03 kB con gzip, y de la externalización de `node:module`. STEP sigue cargándose bajo petición. |

Las medianas de edición del segundo ensayo de inventario fueron de 300 ms con reinicio y 136 ms reutilizando el proceso. En la serie de seis exportaciones STEP por perfil se midieron 2,48 s para la primera y 2,38 s de mediana para las cinco siguientes en escritorio. El perfil limitado dio 5,51 y 5,39 s. Picos de memoria privada de Chrome de 637 y 600 MiB. Son observaciones locales. Tras el ajuste del control M5 y de los anchos en móvil se repitieron las reglas, el inventario, las probetas, la matriz y los recorridos afectados. Los tiempos de exportación corresponden a la primera serie.

## Reproducción

Partir de la [secuencia de P2.1c](ETAPA-P2-1c.md#reproducción), incluida la preparación de las compilaciones de retorno y los lectores independientes. Añadir estos controles desde la raíz tras compilar. Los navegadores comparten puertos y deben ejecutarse por separado para cada prueba.

```powershell
node --test tests/strip.test.js
node experiments/p2-0/plates.mjs
npm run verify:strip-models
npm run verify:step-matrix
foreach ($engine in 'chrome','msedge','webkit') {
  $env:RAIL_BROWSER=$engine
  npm run verify:strip
  if ($LASTEXITCODE) { throw $engine }
}
python scripts/check_strip.py chrome msedge webkit
node scripts/verify-import.mjs strip
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/check_intersections.py -- strip
```

Para [OCP](../scripts/check_step.py) y [Brepkit](../experiments/step/reader/p1-11.cjs) se requieren las descargas STEP de los tres navegadores y el perfil limitado. Ejecutar `python scripts/check_step.py chrome msedge webkit limited` y `node experiments/step/reader/p1-11.cjs chrome msedge webkit limited`. La comparación histórica utiliza la función `normalized` de la primera prueba y las matrices anteriores.

## Límites

Las pruebas móviles son simuladas. El caso instrumental es una probeta digital. Falta contrastar dispositivo, tornillería, tolerancias, acceso y fabricación con muestras físicas. No se acredita resistencia, ajuste ni compatibilidad universal. Quedan fuera las prolongaciones de la base en X, el vaciado de bocas escalonadas y los extremos de P2.1e. Esta entrega es local. GitHub Pages y Umami se mantienen sin cambios.
