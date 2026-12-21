# P1.5 · Orejetas y superficies útiles · Picatinny 0.11.0

Desarrollo local sobre P1.4, revisión `d77c4e6`. Prueba P1-F del plan de soportes civiles. Alcance principal R-04, en relación con R-01 a R-05, F-01 a F-05, UI-04, V-01 a V-06 y E-01 a E-03 del documento maestro. **Verificación exclusivamente digital.** Se mantienen pendientes la fabricación y el contraste con dispositivos físicos.

## Uso y dimensiones

En **Raíl → Base inferior → Orejetas**, aceptar la copia v6. Se añade material sin perforar. Para añadir un patrón o un paso, usar **Fijaciones**. El Raíl sigue siendo una sola pieza física. La Mordaza y los Componentes auxiliares conservan sus propios STL.

| Magnitud | Raíl inicial de seis ranuras |
| --- | --- |
| Cuerpo | 60,0456 mm en X. Núcleo de 15,6718 mm en Y. Espesor de base de 3 mm. |
| Orejetas | Dos por lado de 18 mm en X, con 16 mm de salida desde el núcleo. Mismo espesor, esquinas rectas y sin chaflán añadido. |
| Centros | X = −15,0114 y +15,0114 mm, respecto del centro del cuerpo. |
| Bordes | Y = ±23,8359 mm. Ancho de base de 47,6718 mm. Entre las orejetas queda libre el tramo de X = −6,0114 a +6,0114 mm fuera del núcleo. |
| Volumen añadido | 4 × 18 × 16 × 3 = 3 456 mm³ antes de perforar. Se excluyen del cálculo los huecos entre orejetas. |

Las dimensiones de las orejetas son convenciones del generador. El [perfil de referencia](RAIL.md) y el paso permanecen intactos. Se excluyen las prolongaciones longitudinales de la base y la perforación obligatoria. La combinación con una base ampliada se ha [estudiado por separado](OREJETAS-BASE-AMPLIADA.md).

## Reparto, reservas y edición

- [Cada lado](../src/lugs.js) tiene su propia activación, de una a cuatro orejetas, largo y salida comunes a esa fila y una coordenada X por orejeta. Se requiere al menos un lado activo. El reparto inicial usa el centro de cada celda de igual longitud. Cuando falta margen en los extremos se reduce uniformemente la distancia entre centros hasta donde permiten los huecos. Se conservan las dimensiones solicitadas.
- Se emplean unidades enteras de 0,0001 mm para la edición y el reparto. Se aplica el margen numérico de 0,01 mm del proyecto al largo y salida mínimos, los bordes en X y la separación entre orejetas del mismo lado. La salida máxima por lado es 100 mm, siguiendo el límite de la ampliación independiente. Son límites digitales, ajenos a la capacidad de una impresora.
- Editar un centro fija el reparto completo de ese lado. Cambiar la longitud, el número o el contorno conserva los centros manuales, incluso en conflicto. Desactivar un lado o cambiar de base conserva sus valores. **Regenerar lado** requiere confirmación y recupera solo el reparto de ese lado con los parámetros generales vigentes. Si no cabe, se conserva la edición. Los grupos manuales de fijaciones se corrigen o regeneran por separado.
- [Las fijaciones](../src/fixings.js) comprueban la huella completa en X sobre el material de su lado, el borde en Y, el perfil superior, las demás reservas y, cuando procede, el recorrido de la tuerca hacia el exterior. Repartir de nuevo un grupo automático depende de los intervalos reales aunque el ancho total permanezca idéntico. La búsqueda acotada alterna lados e intenta varias posiciones en una misma orejeta. Un aviso de falta de sitio significa que no se encontró un reparto válido con las reservas vigentes. La búsqueda no agota todas las posiciones posibles.
- El [motor](../src/rail-geometry.js) une el núcleo y las orejetas antes de efectuar los cortes. La referencia de volumen de la base es el espesor por la suma del área del núcleo y de cada rectángulo. Se descuentan los vaciados. La planta representa el contorno útil y destaca el conflicto. Mientras haya errores quedan bloqueados STL y ZIP.

## Archivo portable

El primer uso ofrece una copia y permite recuperar el original durante la sesión. Cancelar mantiene el proyecto sin cambios. El [archivo v6](../public/project-v6.schema.json) usa `lugs-1` y `civil-4`. La revisión v5 exige al menos un tope y las orejetas son independientes de los topes. Por ello v6 guarda el soporte de origen v1 a v4, el estado activo de las orejetas, las dos filas y, cuando proceda, las peticiones de auxiliares. La base subyacente es mínima cuando las orejetas están activas. Un array de centros guarda el reparto manual y `null` solicita el automático.

La [biblioteca v1](../public/library-v1.schema.json) admite v6. Abrir archivos anteriores conserva sus reglas. Desactivar las orejetas mantiene v6 para preservar los ajustes. Las aplicaciones anteriores desconocen este formato. El [lector y escritor](../src/project.js) admiten conflictos geométricos representables. Los campos incompletos y los proyectos que exceden 64 KiB impiden guardar. No se envían diseños al servidor.

## Prueba P1-F

| Caso | Resultado comprobado |
| --- | --- |
| Material sin perforar | Un sólido conectado con característica de Euler 2. El volumen adicional coincide con 3 456 mm³. Los cortes de control en la raíz atraviesan la unión sin encontrar pared interior. |
| Lados independientes | Ambos lados juntos y por separado. De una a cuatro por lado. Muestra asimétrica de cinco orejetas y 41,9218 mm de ancho, con X = −21, 0 y 20,0152 en −Y y X = −17 y 15,0114 en +Y. |
| Límite de cuatro orejetas de 18 mm | 72,0499 mm no admite el reparto. A 72,0500 mm los centros son ±27,015 y ±9,005 mm. También se genera a 72,0501 mm. Se contrastaron 8 080 combinaciones cercanas al límite de redondeo. |
| Centros manuales | Se conservan al acortar el cuerpo, mover el contorno sin variar el ancho total, cambiar la cantidad y desactivar temporalmente una fila. Cancelar una regeneración o intentar una imposible conserva la edición. |
| Taladro en el hueco | En el Raíl inicial, añadir pasantes y editar X de P1 a 0. El error aparece dentro del rectángulo exterior. El JSON recargado conserva el centro. Corregir X o regenerar el grupo restablece la exportación. También se rechazaron huellas que rebasaban el borde con el centro aún dentro. |
| Catálogo P0 | Pasantes, AMPS, bridas, oblongos, avellanados, alojamientos cilíndricos, tuercas, insertos y correas se ensayaron por separado con espesor de 7 mm. Se probaron un oblongo girado, un espesor insuficiente y dos pasantes M4 en una sola orejeta. |
| Canales laterales | En 7 mm de espesor se midieron dos bocas de tuerca M4 y dos pasos de correa de 13 × 2 mm. Al cruzar una salida se detecta el conflicto. La regeneración de un bloque mantiene el error independiente del otro. |
| AMPS y conjunto | El Raíl inicial admite el patrón AMPS M4 solo. Al añadir la Mordaza de 24 mm y los dos topes se bloquea por las reservas de montaje y de acceso. Con AMPS M3 se generan las cinco piezas. El ZIP se conserva al seccionar, aislar y recargar. |
| Archivos | Cancelación, copia, recuperación del original, biblioteca, formatos previos, estructuras inválidas y versiones desconocidas. Las huellas de exportaciones de cinco casos v1 a v5 coinciden con P1.4. |

Las reservas de acceso en el conjunto son conservadoras. En el caso AMPS M4 la cabeza nominal de 4 mm alcanza Z = −5,3218 mm y rebasa en 0,0782 mm el plano inferior de los topes. El aviso indica un solapamiento de reservas. La geometría sin errores de la muestra M3 tampoco acredita el montaje físico.

### Dos familias de fijaciones

El [ensayo de parejas](../experiments/lugs/verify-pairs.mjs) añade un segundo grupo sin desplazar el primero, con seis ranuras y 9 mm de espesor. Con orejetas de 18 × 16 mm se generaron 63 de 72 secuencias. Las otras nueve dieron `noSpace` al añadir AMPS después de cada una de las ocho familias restantes o al añadir oblongos después de AMPS. Para una combinación con patrón fijo conviene empezar por el patrón. Con 26 × 24 mm se generaron las 36 parejas diferentes en el orden del catálogo. La aplicación conserva el tamaño elegido por el usuario.

### Evidencia local

- Pasaron **131 pruebas Node**, incluidas [11 de P1-F](../tests/lugs.test.js). Una instalación limpia con Node 24.22.1 y npm 10.8.2 repitió las 131 y produjo los mismos 26 archivos de compilación por SHA-256. Persisten los avisos de Vite sobre la referencia a `node:module` de Manifold y el tamaño del paquete JavaScript.
- Pasaron los [seis grupos de interacción](../scripts/verify-lugs.mjs) en cada navegador. Se comprobaron ES y EN, teclado, tacto emulado, anchos de 320 y 390 px, visor único, tráfico externo bloqueado y almacenamiento local. Las capturas y descargas están en `artifacts/p1-5/<navegador>`.
- [Trimesh 5.2.5, NumPy 1.25.2 y zipfile](../scripts/check_lugs.py) releyeron 33 STL y 3 ZIP. Se contrastaron mallas, normales, coordenadas, nombres, CRC y coincidencia de los STL entre navegadores y con sus copias empaquetadas. En 21 raíles se midieron cortes y volúmenes frente a un cálculo independiente. Error lineal máximo de 0,000000825 mm y error relativo máximo de volumen inferior a 0,000000008. Los límites son 0,0001 mm y el mayor de 0,001 mm³ o 0,001 %.
- [Blender 2.91](../scripts/check_intersections.py) revisó 11 STL con control positivo, sin autointersecciones detectadas. El [lector local](../scripts/verify-import.mjs) importó cuatro STL de Raíl en Chrome, con 244, 260, 2 388 y 2 308 triángulos para la base sin cortes, la asimétrica, los canales y AMPS.
- El ZIP de cinco piezas con M3 ocupa 278 966 bytes. SHA-256 `bd74a5904331aa5c936301393367bd5ba87e38745dc8728ff7d0bc695a732ad4`.
- En la regresión se releyeron 278 STL, 92 ZIP de P0 y dos placas. Se repitieron los recorridos de inventario, inspección, biblioteca, auxiliares y privacidad. Para los auxiliares se releyeron 15 STL y 12 ZIP. La comprobación de inventario abarcó 12 STL y 5 ZIP. No se desplegó la compilación.

| Navegador | Primera vista | Activar orejetas y aceptar la copia |
| --- | ---: | ---: |
| Chrome 158.0.8127.108 | 574 ms | 114 ms |
| Edge 159.0.4402.72 | 1 013 ms | 185 ms |
| WebKit 27.2 | 634 ms | 187 ms |

Una medida local por navegador, incluida la automatización. En Node, tras cinco calentamientos, 25 ciclos con generación y ZIP del conjunto de cinco piezas dieron una mediana de 262 ms y un máximo de 382 ms. La memoria del heap tras solicitar recolección pasó de 7,52 a 7,70 MiB. Son observaciones de esta ejecución.

## Reproducción

Desde la raíz en PowerShell, con Node 24, Chrome, Edge y WebKit de Playwright disponibles. Para las comprobaciones independientes se necesitan los paquetes Python indicados y Blender. El ensayo del navegador usa el puerto local 4208.

```powershell
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run build
node experiments/lugs/verify-pairs.mjs
node experiments/lugs/verify-extended.mjs
foreach ($engine in 'chrome','msedge','webkit') {
  $env:RAIL_BROWSER = $engine
  npm run verify:lugs
}
python scripts/check_lugs.py chrome msedge webkit
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/check_intersections.py -- lugs
node scripts/verify-import.mjs lugs
```

El lector usa la copia local verificada que se describe en la [etapa 2](ETAPA-2.md). Para repetir la regresión, consultar [P0](ETAPA-6.md), [inventario](ETAPA-P1-0.md), [inspección](ETAPA-P1-2.md), [biblioteca](ETAPA-P1-3.md) y [auxiliares](ETAPA-P1-4.md). P1.6 y la publicación quedan fuera de esta entrega. Umami sigue pendiente.
