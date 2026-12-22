# P2.1e · Extremos independientes del Raíl

**Picatinny 0.23.0 · 22 de diciembre de 2026 · Entrega local para revisión.** Parte de [P2.1d](ETAPA-P2-1d.md), revisión 5dbb5a8. Aplica R-01–03 y P2-B. Las fotografías del [estudio de P2.0](ETAPA-P2-0.md) orientan la forma. Las dimensiones de las terminaciones son convenciones digitales del proyecto.

## Recorrido de aceptación

1. Abre el [ejemplo v16](ejemplo-p2-1e.json) en la versión local. Observa el Raíl en 3D, en planta y de frente. Hay seis ranuras en 60,0456 mm. El tope izquierdo de 5 mm conserva 2 mm de resalte y la entrada derecha de 10 mm baja 3 mm. El total mide 75,0456 mm. La base acaba en los bordes del cuerpo.
2. Cambia la longitud izquierda a 4,9999 mm. Se puede guardar el conflicto en JSON y volver a abrirlo. Las descargas de geometría quedan bloqueadas. Elige **Recto** para conservar la longitud o recupera los 5 mm en **Suave**. El lado derecho mantiene sus ajustes.
3. En **Sin extremo** puedes pedir un tope desmontable en ese lado. Si eliges después **Libre** o **Con tope**, la petición sigue presente en conflicto. Cambia el lado a **Sin extremo** o retira el auxiliar.
4. Abre el [ejemplo histórico](../public/example-rail.json). Su prolongación libre de 3,25 mm sigue recta. La forma se selecciona por separado para cada lado. **Nuevo** y **Restablecer todo** usan Suave en los lados del nuevo Raíl, inicialmente desactivados.

## Sección y apoyo

- El [Raíl](../src/rail.js) mantiene el paso, el número de ranuras, sus centros y el sobrante. Recto admite 0,01–100 mm. Suave admite 5–100 mm y conserva los 2 mm interiores de sección completa. El resalte elegido admite 0,01–50 mm.
- En **Libre** se toma el tramo exterior `s = longitud − 2` en mm. Cada lateral converge hasta `mín(0,6 × s, 3,7)` y la cubierta desciende hasta `mín(0,5 × s, 3)`. La punta queda truncada. Dos arcos de radio 0,35 mm por lado enlazan la recta común con el apoyo y el frente. El enlace superior de radio 1 mm inicia la pendiente. Ambos radios son decisiones internas de implementación y quedan fuera del formulario.
- En **Con tope** las esquinas en planta tienen radio 3 mm. La cubierta desciende desde el resalte íntegro de los primeros 2 mm hasta la cota superior del Raíl. Se conserva el margen histórico de 0,01 mm ante la cara elevada para todo el cuerpo de la Mordaza. La altura elegida por sí sola no acredita retención.
- El [posicionamiento](../src/assembly.js) exige sección completa bajo toda Mordaza continua y bajo cada zona de una segmentada. El cuerpo superior de la segmentada puede cubrir la punta rebajada sin sobrepasarla. La [prueba de umbral](../tests/ends.test.js) admite 14,0076 mm de apoyo continuo en una ranura con dos extremos libres suaves. A 14,0077 mm se pierde el montaje. Con tres ranuras se probaron por separado la última posición de cada apoyo y el límite de la cubierta.
- El [proyecto v16](../public/project-v16.schema.json) usa `project-5` y `civil-9`. Los indicadores opcionales `rail.leftProfile` y `rail.rightProfile` valen `smooth` para el perfil suave. Su ausencia identifica la forma recta, también en lados inactivos. Se leen v1–v15 con sus contratos originales. Los proyectos, las ocho muestras y cada ficha de colección v1 se guardan en v16.

## Comparación de la entrada libre

El [ensayo](../scripts/end-models.mjs) compara en planta las dos soluciones con la misma sección interior, altura final y anchura de punta. La alternativa de doble arco usa dos arcos de radio igual con tangencia en el medio. La tabla muestra cuánto se ha estrechado **cada lado** al recorrer el 75 % del tramo exterior. Todas las cotas están en mm.

| Longitud | Radio del doble arco | Doble arco | Recta con enlaces | Descenso final |
|---:|---:|---:|---:|---:|
| 5 | 1,700 | 1,626 | 1,182 | 1,5 |
| 10 | 5,249 | 3,304 | 2,595 | 3 |
| 100 | 649,844 | 3,238 | 2,521 | 3 |

El doble arco conserva más ancho al principio, estrecha antes en el último cuarto y llega paralelo a X. Al truncarlo forma una esquina de 90° con el frente. Se eligió la recta con enlaces porque llega tangente al frente y conserva el ancho final aprobado. El doble arco sigue como control matemático. Se repitieron también las 18 probetas de [P2.0](../experiments/p2-0/geometry.mjs).

## Comprobaciones digitales

Las pruebas se ejecutaron en Windows x64 y Node 24.22.1, con una instalación independiente desde caché mediante `npm ci --offline --ignore-scripts --no-audit --no-fund`. El flujo de CI añade generación y recorrido de navegador. La ejecución en GitHub queda pendiente.

| Prueba | Resultado |
|---|---|
| Reglas y recuperación | 250 pruebas Node superadas. Se conservan las huellas históricas, los conflictos y los bloques manuales. Se comprueban las versiones hasta v16 y el rechazo de v17. |
| Aproximación y retirada | El [control de P2.0](../experiments/p2-0/photo-review.mjs) reprodujo 144 posiciones y 48 interferencias. Sobre los modelos de P2.1e se ensayaron 5, 10 y 100 mm, ambos lados y sentidos, las cuatro variantes de Mordaza y las dos alturas de asiento M4. En 192 barridos continuos se comprobó el espacio contra el Raíl perforado y por separado contra las cabezas instaladas. De 288 posiciones de las piezas reales de malla, 96 invadían el resalte según lo previsto. |
| Acceso y paso transversal | La aproximación vertical se comprobó antes de instalar la Mordaza. Se inspeccionaron 432 recorridos transversales de la envolvente de Ø4,5 mm. Las 48 interferencias previstas coincidieron con cabezas referidas a la cresta en la ranura del cierre. Los ensayos de [P2.1c](ETAPA-P2-1c.md) incluyen el tope desmontable y la pérdida de todas las posiciones. |
| [Lectura de STL](../scripts/check_ends.py) | 38 proyectos con ambos sentidos, extremos distintos, un cuerpo de una ranura, longitud con sobrante, bases con orejetas y asiento de tubo. Trimesh y NumPy comprobaron conectividad, orientación, secciones, punta y ranuras. Frente a los testigos sin perforar, los dos M4 retiraron 570,8623 mm³ con referencia al fondo y 408,4547 mm³ con referencia a la cresta. |
| [Matriz de STEP](../scripts/step-cases.mjs) | 713 piezas, 419 pares en la matriz. Los 38 proyectos añaden 73 piezas y otras 43 probetas cubren 64 ranuras con ambos lados libres, con y sin sobrante. Chrome, Edge, WebKit y Chrome limitado añaden 25 archivos y 21 pares por perfil. Secciones en el apoyo, la mitad de la pendiente y a 0,1 mm del frente. |
| [Navegadores](../scripts/verify-ends.mjs) | 51 recorridos entre Chrome 159.0.8154.113, Edge 159.0.4402.72 y WebKit 27.2. ES/EN, anchos de 320, 390 y 1440 px, 3D, planta, frente, edición y recarga del conflicto. Por navegador se cotejaron STL y STEP individuales del ejemplo y los ZIP de cinco piezas con Mordaza tripartida segmentada y tope desmontable. |
| Regresión | 64 longitudes, 400 muestras de semilla 8121, 114 cortes, 80 montajes y catálogo de 73 proyectos con 56 rechazos previstos. Se repitieron los 31 proyectos de fijación central, los 29 de orejetas y los ensayos de P1 pertinentes. Blender 2.91 examinó 456 entradas en 15 lotes con control positivo y sin intersecciones detectadas. Kiri:Moto reimportó 67 STL. |
| Distribución y recursos | 61 archivos idénticos entre compilaciones y 123 entradas cotejadas en el ZIP de fuentes. Diez recursos CAD verificados. Actualización y retorno desde P0 y P1 en los tres navegadores. Dos sesiones de Chrome con métricas desactivadas, una con exclusión explícita. Privacidad, Ko-fi, cancelación, límite WASM de 1600 páginas y falta de memoria con 1599. Vite mantiene los avisos por externalización de `node:module` y tamaño del módulo principal de 1352,34 kB, 274,58 kB con gzip. |

### Precisión y reproducción del fallo de intercambio

El [generador de contornos](../src/ends.js) comparte puntos y tangentes entre ambos motores. La malla usa cuerdas de hasta 1,5°, con flecha teórica inferior a 0,000258 mm para el mayor radio. El [control de secciones STL](../scripts/check_ends.py) limita a 0,0006 mm la diferencia transversal contra el arco en las estaciones elegidas, incluida la proyección de la cuerda. Los extremos de cota prescrita se contrastan a 0,0001 mm. El control de volumen integra las secciones recortadas en vez de sumar volúmenes de herramientas que se solapan.

El lector nativo detectó curvas paramétricas incoherentes en caras de la punta libre aunque OCCT había aceptado el sólido en memoria. Girar el origen angular no bastó. Al pasar del enlace de ensayo de 0,8 mm a 0,35 mm se resolvieron los casos cortos. En cuerpos de 64 ranuras con puntas largas fue necesario fijar la precisión declarada de escritura en 10⁻⁷ mm. Es un parámetro de intercambio de OCCT. Los límites de aceptación y el ajuste de fabricación se mantienen independientes.

La precisión persistía entre escritores del mismo módulo WASM. El [exportador](../src/step-kernel.js) libera el ajuste después de cada Raíl suave incluso si falla la escritura. La [regresión de orden](../scripts/step-matrix.mjs) compara la misma pieza histórica antes y después de las puntas. Se repitieron por separado los arranques con puertos ocupados y se cerraron las descargas antes de cotejar las huellas de ambos lectores.

[OCP 7.9.3.1.1](../scripts/check_step.py) y [Brepkit 4.12.11](../experiments/step/reader/p1-11.cjs) leyeron los mismos 813 archivos. La diferencia máxima de volumen de la matriz frente al control fue 0,00002206 mm³. La diferencia relativa entre lectores quedó por debajo de 1,71 × 10⁻¹⁰. Los 455 STEP de P1 y los 597 de P2.1d coincidieron con sus equivalentes tras normalizar únicamente la fecha y el contador del traductor. Los seis ZIP de retorno coincidieron con las siete piezas de referencia. Se conservan los umbrales de 0,0001 mm para cotas analíticas y el mayor de 0,001 mm³ y 0,001 % para volumen. El segundo lector se evalúa con su límite propio de 0,1 %.

En el segundo ensayo de inventario se midieron medianas de edición de 279 ms al reiniciar el proceso y 135 ms al reutilizarlo. En seis exportaciones de un conjunto de siete piezas, Chrome dio 2,13 s para la primera y 1,99 s de mediana para las cinco siguientes. El perfil limitado dio 4,60 y 5,34 s. Los picos de memoria privada fueron de 641 y 602 MiB. Son observaciones locales anteriores al aislamiento final de la precisión del escritor. Se repitieron los recorridos de descarga, memoria limitada, recuperación y retorno tras ese ajuste.

## Reproducción

Partir de la [secuencia de P2.1d](ETAPA-P2-1d.md#reproducción) con los lectores independientes, los recursos de distribución y las compilaciones de P0 y P1 preparadas. Ejecutar después de compilar, en la raíz y con los navegadores en serie. Los perfiles limitado y de memoria insuficiente se ejecutan según [P1.11](ETAPA-P1-11.md).

```powershell
node --test tests/ends.test.js
node experiments/p2-0/geometry.mjs
node experiments/p2-0/photo-review.mjs
npm run verify:end-models
npm run verify:step-matrix
foreach ($engine in 'chrome','msedge','webkit') {
  $env:RAIL_BROWSER=$engine
  npm run verify:ends
  if ($LASTEXITCODE) { throw $engine }
  npm run verify:step
  if ($LASTEXITCODE) { throw $engine }
}
python scripts/check_ends.py chrome msedge webkit
python scripts/check_step.py chrome msedge webkit limited
node experiments/step/reader/p1-11.cjs chrome msedge webkit limited
$env:RAIL_BROWSER='chrome'
node scripts/verify-import.mjs ends
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/check_intersections.py -- ends
```

El directorio `artifacts/p2-1e/` de la ejecución contiene las secciones, los modelos, la comparación de perfiles y las capturas por navegador. El control de montaje usa secciones de paso sin el localizador transversal y lo comprueba por separado una vez elegida la ranura. La presencia de dos topes integrados exige estudiar el acceso de la contraparte concreta. No se simulan movimientos arbitrarios ni apriete.

## Límites

Las ventanas móviles son simuladas. El alcance es geométrico y civil. Quedan pendientes fabricación, ajuste, acceso, retención y resistencia con contrapartes físicas. El vaciado superior y la prolongación inferior en X quedan fuera de P2.1e. GitHub Pages continúa en P1 y Umami sigue pendiente.
