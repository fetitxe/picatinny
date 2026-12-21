# P1.6 · Fijaciones específicas · P1-G

**Versión local 0.12.0.** Parte de P1.5 (`255ff87`) y del estudio inicial de P1.6 (`faa4628`). Ámbito R-05, M-05, F-01 a F-05, UI-04, V-01 a V-06 y E-01 a E-03. Las [fichas dimensionales](FIJACIONES-DE-CARA.md) separan los datos de las referencias civiles y las convenciones del editor.

## Qué se genera

| Grupo | Aberturas ciegas por posición, en mm | Cantidad inicial |
| --- | --- | ---: |
| Cinta adhesiva | Rebaje plano de 12,4 de ancho, 30 de largo editable y 0,3 de profundidad. Orientación de 0° o 90°. Referencia 3M 5952F de 12 mm. | 1 |
| Imán de disco | Ø10,3 × 3,2 para la referencia S-10-03-N de Ø10 × 3. | 2 |
| Preparación ARRI Pin-Lock ⅜″ | Pretaladro de Ø7,9375 × 16 y ocho localizadores de profundidad 5,2. Cuatro círculos Ø3 frente a cuatro oblongos radiales de 3 × 3,4 sobre Ø15. Apoyo reservado de Ø22. | 1 |

La cantidad es por componente y se puede elegir de 1 a 8 por familia. Cada posición admite edición del centro local X e Y. La cinta admite además giro individual. Un cambio del reparto ARRI lo identifica como personalizado. No se pueden alterar su diámetro, los localizadores individuales ni el diámetro del pretaladro. El aviso de mecanizado se mantiene. **El STL se entrega sin rosca.** Para el proceso posterior hay que verificar los localizadores y la rosca ⅜-16 UNC, incluidos los 12,5 mm útiles exigidos por la lámina. No se ha comprobado el resultado de ese proceso.

| Superficie | Admisión y límites |
| --- | --- |
| Raíl por debajo | Los tres grupos pueden coexistir. La huella debe quedar sobre el cuerpo, con base mínima, ampliada u orejetas. Se excluyen prolongaciones y huecos. El rebaje puede quedar bajo el perfil si conserva fondo. |
| Mordaza por arriba | Los tres grupos pueden coexistir. Se comprueba cada huella contra una mitad completa. La división real, el hueco de 0,6 y el cierre M4 limitan el área útil. Los centros locales se trasladan una vez al situar la Mordaza. |
| Ambos componentes | Se admiten grupos P0 compatibles, incluidos los insertos y las tuercas reemplazables. Se reservan en planta el apoyo entero y la salida lateral. Dos vaciados enfrentados en la misma reserva se rechazan incluso si sus profundidades parecen compatibles. El ajuste avanzado de pasantes queda separado. |

El cálculo conserva 1 mm de fondo también bajo el pretaladro. En el Raíl se mide hasta el plano del cuello. En la Mordaza se usa el techo continuo sobre Z = 0. En la banda del cierre se toma como límite conservador Z = 4,45 mm en ambas mitades. La separación numérica lateral de 0,01 mm protege el cálculo. Ninguna de estas medidas representa una resistencia mínima.

**Inspección.** La planta proyecta desde arriba y mantiene +Y arriba. En el visor compartido, **Ver desde abajo** presenta la base con +Y hacia abajo y **Ver desde arriba** presenta la Mordaza. Mirando de frente cada cara, los círculos del patrón quedan a 0°, 45°, 90° y 135° desde +X y los oblongos en las posiciones opuestas. El editor conserva las dimensiones del usuario. Si el reparto automático acotado no encuentra sitio, cabe revisar medidas, cambiar cantidad o editar los centros. La búsqueda no agota todas las disposiciones posibles.

## Archivo, conflictos y biblioteca

Al añadir el primer grupo de cara el editor ofrece trabajar en una copia. Conserva el original en memoria hasta salir o sustituirlo. El [JSON v7](../public/project-v7.schema.json) usa `faces-1` y `civil-5`. El soporte conserva sus reglas v1 a v4 con los topes y las orejetas opcionales fuera de ese soporte. El índice de cada grupo restaura la secuencia completa de creación y regeneración. Al retirar el último grupo de cara se recupera la versión que corresponda a los elementos restantes. Los lectores anteriores desconocen v7.

La [biblioteca v1](../public/library-v1.schema.json) acepta el nuevo formato. El [ensayo de tamaño](../experiments/faces/file-budget.mjs) usó 24 bloques con 384 posiciones, incluidas las retiradas, orejetas, topes y conflictos. El documento v7 con sangría ocuparía 74 060 bytes. Se guardó y reabrió completo en 31 909 bytes. Si la representación legible excede 64 KiB, el escritor v7 prueba la representación compacta sin modificar campos ni ampliar el límite. Las pruebas incluyen recarga en la biblioteca, versiones futuras, índices incoherentes, duplicados y un archivo de 65 537 bytes.

Un conflicto representable se puede guardar. La descarga de geometría se bloquea mientras haya errores o un cálculo pendiente. Regenerar sustituye la distribución completa del bloque elegido tras confirmación. Si no existe propuesta válida o se cancela, se conserva lo editado. El resto de los bloques mantiene sus posiciones.

## Verificación P1-G ejecutada

| Control | Evidencia |
| --- | --- |
| [Superficies](../tests/face-layout.test.js) y [cortes](../tests/face-cuts.test.js) | Raíces y huecos entre orejetas, reserva circular a 3 y 4 mm de la esquina, división a −6,7772, 0 y +6,7772 mm. Las dos probetas independientes de 40 × 40 × 8 mm dieron 12 738,951931 mm³ y diferencia inferior a 0,000006 mm³. |
| [Límites de cara](../tests/faces.test.js) | Se ensayó un paso de 0,0001 mm a ambos lados de los espesores 1,3, 4,2 y 17 mm de Raíl. En seis ranuras, la cinta admite de 0,01 a 60,0256 mm sobre el eje X sin otros cortes. Se rechazaron 0,0099, 60,0257, cero, signo y sintaxis inválidos. Se aceptó la coma decimal. |
| Apoyo y cierre | Con división centrada el apoyo Ø22 necesita 22,02 mm de anchura útil por mitad y 44,64 mm totales. La altura mínima de Mordaza para el pretaladro fuera del cierre es 22,4 mm. Sobre el cierre se probaron los umbrales de 11,15, 14,05 y 26,85 mm para cinta, disco y preparación. Se verificaron también el borde lateral de la banda M4 y la conservación del centro al desplazar la división. |
| Acceso y colisiones | En el Raíl de 100 mm de ancho, un disco en X = 0, Y = 44 invade la salida de una tuerca centrada en Y = 30,3023. Se detectó también solapamiento con un inserto y con la periferia del apoyo ARRI. A 16,1599 mm entre disco y patrón hay conflicto y a 16,1600 mm se genera la malla. |
| Dos errores independientes | Con orejetas, pasantes, cinta e imanes se guardaron dos ediciones erróneas. Se recargó el borrador, se canceló una regeneración y se intentó otra imposible. Tras corregir el primer grupo persistió el segundo error. Al resolver ambos se recuperaron el JSON y el STL del reparto limpio. Se ensayó asimismo la pérdida de superficie al retirar orejetas. |
| [Parejas y cantidades](../experiments/faces/verify-pairs.mjs) | En cada componente se probaron 27 parejas de familia nueva con P0 y tres entre familias nuevas en ambos órdenes. Se exportaron las 120 secuencias y 48 casos de cantidad, del 1 al 8. Se usaron un Raíl de 24 ranuras, 104 de ancho y 17 de espesor y una Mordaza de 200 × 80 × 27 mm. Estos resultados corresponden a esas dimensiones. |
| [Patrón](../experiments/faces/receiver.mjs) | Se contrastó la cara receptora con la lámina ARRI 2023-05. Las medidas sobre STL verificaron la dirección, los ejes radial y tangencial de cada abertura, el pretaladro y las profundidades. Se muestrearon 16 posiciones en el plano de apoyo a radio 10,99 mm. La envolvente nominal de los localizadores llega a 9,2 mm. |
| [Descargas de navegador](../scripts/verify-faces.mjs) | 18 archivos conservados por motor. Pruebas de copia, selección, conflictos, foco, cambios rápidos, español e inglés, teclado, ratón, tacto emulado, 320 y 390 px, visor único, aislamiento, sección, explosión y biblioteca. En Chrome se interrumpió WebGL con el conjunto v7. El JSON siguió disponible y el ZIP tras la restauración coincidió byte a byte. |
| Privacidad | Se bloquearon solicitudes externas en las pruebas de cara. El almacenamiento local solo conservó el idioma y el de sesión quedó vacío. En Chrome se comprobó también IndexedDB. Se ejecutaron los recorridos de privacidad, arranque sin almacenamiento y recuperación de WASM. |

### Mallas y archivos

- [Trimesh 5.2.5, NumPy 1.25.2 y zipfile](../scripts/check_faces.py) comprobaron **33 STL y 6 ZIP**. Se validaron continuidad, orientación, normales, característica de Euler, coordenadas nominales, nombres, CRC, bytes individuales y coincidencia entre motores. Para 27 piezas con alojamientos se contrastaron secciones y volumen con un cálculo independiente. Error lineal máximo inferior a 0,000001844 mm y error relativo máximo de volumen inferior a 0,000000027. Se mantuvieron los umbrales digitales de 0,0001 mm y el mayor de 0,001 mm³ o 0,001 %.
- [Blender 2.91](../scripts/check_intersections.py) detectó el control positivo y no encontró autointersecciones en los 11 STL de Chrome ni solapamientos de los topes con las demás piezas. Las dos probetas se comprobaron por separado. [Kiri:Moto](../scripts/verify-import.mjs) reimportó seis STL en Chrome y conservó las dimensiones. La mayor variación de coordenada descontando la traslación de centrado fue inferior a 0,000000775 mm.
- El conjunto de control usa doce ranuras, base ampliada de 64 × 17 mm, Mordaza de 78 × 64 × 27 mm, los tres grupos en ambos componentes y dos topes. Contiene cinco piezas, 14 966 triángulos y un ZIP de 749 366 bytes. SHA-256 `5797b024bcab43f803c054686e10f590364d2ad021fcba881b46b2287b334032`.
- En Node 24.22.1, npm 10.8.2 y Manifold 4.0.0 pasaron **151 pruebas**, también en instalación limpia con caché local. Los 27 archivos de ambas compilaciones coincidieron por SHA-256. Persisten los avisos de Vite por tamaño del paquete principal y externalización de `node:module` de Manifold.
- En la regresión se verificaron las huellas históricas de v1 a v6, las dos placas iniciales y los recorridos de P0, inventario, inspección, biblioteca, auxiliares y orejetas. Se releyeron 278 STL y 92 ZIP de P0, 33 STL y 3 ZIP con orejetas, 15 STL y 12 ZIP del recorrido de topes y 12 STL y 5 ZIP de inventario. En Chrome la prueba de biblioteca agotó el tiempo de espera al encadenar descargas idénticas. Se espacian los clics 250 ms en Chromium y se sigue exigiendo cada descarga y la igualdad de bytes.

| Motor | Primera vista | Añadir cinta y aceptar copia | Grupos de P1-G |
| --- | ---: | ---: | ---: |
| Chrome 158.0.8127.108 | 459 ms | 66 ms | 8 |
| Edge 159.0.4402.72 | 503 ms | 82 ms | 7 |
| WebKit 27.2 | 512 ms | 154 ms | 7 |

Una medida local por navegador con automatización. En Node, tras cinco ciclos de calentamiento, la mediana de 25 ciclos con serialización, lectura, generación y ZIP del conjunto fue de 343 ms y el máximo de 462 ms. La diferencia de memoria del heap tras solicitar recolección fue de +178 928 bytes. El ZIP permaneció idéntico. Son observaciones de esta ejecución.

## Reproducción

Desde la raíz del proyecto con las dependencias de [arquitectura](ARQUITECTURA.md), los tres navegadores, Python y Blender disponibles. El importador requiere la copia local verificada que se describe en la [etapa 2](ETAPA-2.md).

```powershell
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run build
node experiments/faces/receiver.mjs
node experiments/faces/file-budget.mjs
node experiments/faces/coupons.mjs
python experiments/faces/check_coupons.py
node --expose-gc experiments/faces/verify-pairs.mjs
foreach ($engine in 'chrome','msedge','webkit') {
  $env:RAIL_BROWSER = $engine
  npm run verify:faces
}
python scripts/check_faces.py chrome msedge webkit
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/check_intersections.py -- face-controls
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/check_intersections.py -- faces
node scripts/verify-import.mjs faces
```

Las descargas y capturas se escriben en `artifacts/p1-6/<navegador>` y se excluyen del sitio. Los procedimientos anteriores están en [P0](ETAPA-6.md), [inventario](ETAPA-P1-0.md), [inspección](ETAPA-P1-2.md), [biblioteca](ETAPA-P1-3.md), [auxiliares](ETAPA-P1-4.md) y [orejetas](ETAPA-P1-5.md).

**Sin ensayo físico.** Quedan pendientes fabricación, medición, mecanizado, tolerancias de los localizadores, adhesión, retención del disco y ajuste de contrapartes. El control digital no acredita resistencia ni compatibilidad comercial. No se publicó la compilación, Umami sigue pendiente y P1.7 queda fuera de esta entrega.
