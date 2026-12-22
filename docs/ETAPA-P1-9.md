# P1.9 · Sujeción segmentada de la Mordaza

**Prueba P1-J · 0.15.0 local · 22 de diciembre de 2026.** Revisión de partida `bf7e653`. Se verificaron la bipartida y la tripartida con cuerpo superior continuo por pieza. La bipartida continua sigue siendo la opción inicial. La etapa cubre M-01 a M-06, las reservas de fijaciones, V-01 a V-06, UI-01 a UI-04 y E-01 a E-03. Quedan fuera otros mecanismos, exportación CAD y publicación.

## Uso y decisiones aprobadas

1. Añade una Mordaza al Raíl inicial y selecciona **Sujeción longitudinal → Segmentada**. La primera activación ofrece conservar el original en la sesión. Prueba los dos apoyos de 10 mm en el cuerpo de 24 mm, con 1 mm libre en cada extremo y un hueco de 2 mm. Las zonas se miden en X desde el centro del cuerpo.
2. En **Frente** localiza los labios. En **Sección → X**, sobre el Raíl de seis ranuras, compara el cierre en −5,0038 mm, el hueco en +0,9962 mm y el segundo apoyo en +6,9962 mm. El eje de la sección se expresa en coordenadas del conjunto. Sin Raíl el cuerpo se centra en X = 0.
3. Edita X2 de +6 a +5 mm. Se mantiene la zona de X1 en −6 mm, el hueco baja a 1 mm y el cierre pasa a X2. El centro del cuerpo queda en +0,0038 mm y el eje del cierre en +5,0038 mm. Con X2 en +4 mm se pierde el hueco mínimo y quedan bloqueadas las descargas geométricas.
4. **Regenerar zonas** propone reemplazar todo el reparto con la longitud, número y tamaño actuales. Cancelar o fracasar mantiene los valores. Volver a **Continua** desactiva las zonas y las conserva en el archivo. **Quitar ajustes de zonas** exige confirmación y recupera el formato de las demás opciones.

### Reglas de construcción

| Parámetro | Convención del generador |
| --- | --- |
| Longitud y número | Cuerpo hasta 250 mm. De 2 a 6 zonas de igual longitud, entre 10 y 120 mm cada una. |
| Espacio libre | Al menos 1 mm en los dos extremos y entre zonas. El mínimo teórico es `n × largo + (n − 1) × 1 + 2` mm. Con zonas de 10 mm se necesitan 23, 34, 45, 56 o 67 mm. |
| Reparto | En automático, primer y último centro lo más cerca posible de los extremos y reparto uniforme entre ellos. El editor usa pasos de 0,0001 mm. Redondea simétricamente hacia el interior en los extremos. Cuando los centros extremos caen a medio paso puede necesitarse un paso adicional. |
| Sección | Los [labios de la bipartida](MORDAZA.md) y los [apoyos de la tripartida](ETAPA-P1-8.md) solo se conservan dentro de las zonas. Entre ellas y en los extremos, la cara inferior queda a Z = +0,5 mm sobre el plano superior del Raíl. El chaflán exterior se limita al material que permanece. |
| Referencia longitudinal | Un M4 × 30 compartido y una tuerca reemplazable en la zona de menor valor absoluto de X. En empate se elige la X menor. Las otras zonas carecen de localizador. |
| Montaje | Se resta la X local del M4 a cada centro de ranura. Se elige el cuerpo admisible más centrado y, en empate, el de menor X. Se comprueban longitud completa, extremos, reservas y acceso. Un tope auxiliar en conflicto se conserva sin desplazar la Mordaza. |
| Piezas | A y B en la bipartida, A, C y B en la tripartida. La cantidad de zonas deja intactos los identificadores, orígenes, número de piezas y nombres de STL. Los herrajes se excluyen de la descarga. |

El reparto longitudinal es independiente de la división transversal. En la tripartida se coloca primero C sobre el perfil. A y B se acercan lateralmente a sus escalones. En ambas variantes se introduce el M4 desde A y la tuerca desde B. La geometría del canal y las dos entradas sigue la referencia seleccionada. La sustitución presupone retirar primero el tornillo. Se comprueban las envolventes nominales del vástago, la cabeza y la tuerca. El espacio real de la herramienta y las maniobras con un dispositivo instalado quedan por ensayar.

Las [referencias del cierre](MORDAZA.md) y del [Raíl](RAIL.md) se mantienen. La segmentación, sus límites y el alivio son convenciones digitales aprobadas para el editor. La referencia dimensional del Raíl no prescribe la Mordaza. Los ensayos anteriores de ranuras Weaver siguen limitados a los casos de referencia.

## Independencia, conflictos y archivos

- [Las zonas](../src/zones.js) conservan el orden de edición y usan una copia ordenada para resolver los intervalos. La primera edición manual fija el conjunto de centros. Si cambia la cantidad se mantienen todos y se indica la discrepancia. Corregir, volver a la cantidad original o regenerar el bloque resuelve este caso.
- El origen de las fijaciones permanece en el cuerpo. Cambiar o regenerar zonas conserva los bloques de fijaciones y los vuelve a validar, incluidas las asignaciones pendientes de cara. Regenerar un bloque de fijaciones mantiene las zonas. El cambio de dimensiones generales del soporte conserva la regla anterior de recalcular los grupos automáticos y mantener los personalizados.
- Los pasantes y alojamientos laterales requieren su reserva completa en una zona. Se aplica el margen numérico de 0,01 mm. Los rebajes superiores pueden cruzar huecos si conservan 1 mm de fondo. Se comprueba cada abertura por separado, con las reservas adicionales de juntas, escalones y cierre. La búsqueda automática recorre candidatos acotados y puede requerir una distribución manual.
- Una cabeza de fijación del Raíl puede pasar bajo un hueco si su envolvente lo permite. Una brida vertical debe dejar libre el cuerpo y el paso lateral del herraje incluso si queda fuera del ancho de la Mordaza.
- [JSON v10](../public/project-v10.schema.json) conserva una definición v3 a v9 con Mordaza y el bloque `zones`. Los campos `enabled`, `count`, `span` y `centers` guardan activación, cantidad, longitud y centros locales. `null` representa reparto automático. Se mantiene el límite de 65 536 bytes. Los conflictos representables pueden guardarse y reabrirse. Una cifra incompleta impide el guardado y se debe completar antes de ocultar el bloque. La biblioteca interpreta conjuntamente v10, v9, tubo y auxiliares.

## Resultados de P1-J

| Verificación ejecutada | Resultado |
| --- | --- |
| [Pruebas de Node](../tests/zones.test.js) | 179 aprobadas en total, incluidas nueve de P1-J. Se repitieron desde una instalación limpia sin validadores generados. Los 30 archivos compilados coincidieron por SHA-256. |
| [Barrido](../experiments/zones/sweep.mjs) | 160 cuerpos en ambas variantes con 2–6 zonas, extremos de longitud, altura y anchura y pasos fraccionarios. Se generaron las 12 familias solas y las 66 parejas en cada variante, 156 casos sobre 180 × 80 × 27 mm con dos zonas de 86 mm. |
| Límites y conflictos | Se rechazaron solapes, bordes y separaciones insuficientes, ausencia de ranura, interferencias y reservas sin apoyo. En el caso manual de preparación ARRI sobre el hueco se admitió un fondo de 1 mm y se rechazaron 0,9999 mm. Se comprobó el valor mostrado en pantalla. |
| Accesos | Con cuatro ranuras, una brida en Y = −25 mm bloqueó el montaje en X = 1,1061 mm y lo permitió en 1,1062 mm. En Y = +25 mm el cambio se produjo entre 1,6476 y 1,6477 mm. Con seis ranuras se encontró una alternativa en X de cuerpo = −9,0114 mm. |
| Conservación | Se guardó y recargó un borrador con conflictos simultáneos de apoyo y cierre. Se probaron cancelación, cambio de cantidad, propuesta imposible y regeneración en ambos sentidos. La vuelta a Continua recuperó el ZIP inicial byte por byte en el caso sin fijaciones. |
| [Navegadores](../scripts/verify-zones.mjs) | Visor único, explosión y sección, selección, ZIP de grupo y conjunto, ES/EN, teclado y gesto táctil a 320 y 390 px, biblioteca anidada, versión futura y recuperación de WebGL en Chrome. Sin solicitudes externas de diseño. Solo se observó la preferencia de idioma en almacenamiento local. En Chrome también se verificó IndexedDB. |

### Medidas locales

| Motor | Inicio | Activar dos zonas | Grupos |
| --- | ---: | ---: | ---: |
| Chrome 159.0.8154.113 | 555 ms | 119 ms | 8 |
| Edge 159.0.4402.72 | 561 ms | 145 ms | 7 |
| WebKit 27.2 | 499 ms | 192 ms | 7 |

Una ejecución local de referencia por motor. Tras cinco ciclos de calentamiento en Node 24.22.1, 25 repeticiones de serialización, lectura, generación y ZIP dieron una mediana de 257 ms y un máximo de 397 ms. La variación de memoria del heap tras solicitar recolección fue de +228 792 bytes.

El conjunto de siete piezas usa doce ranuras, base de 64 mm, asiento de Ø25 mm, contraparte en X = −22 mm, dos topes y una tripartida de 60 mm con tres zonas de 14 mm en −22, 0 y +22 mm. Produjo 9 386 triángulos. El ZIP de 470 814 bytes coincidió en Node y los tres navegadores con SHA-256 `2ea7b70597e38859be3c4e2ba3e5ad3890ed95382034e449850794da0637c1b6`.

[La comprobación independiente](../scripts/check_zones.py) con Trimesh 5.2.5 y NumPy 1.25.2 releyó 48 STL y 18 ZIP. Contrastó los nombres, CRC, bytes, orientación, conectividad y topología. En los 33 cuerpos de Mordaza midió cada apoyo y hueco, la continuidad superior, el canal y las entradas, y calculó el volumen por integración en franjas. Desvío lineal máximo de 0,000000763 mm y relativo de volumen de 0,00000522 %. Los límites de comparación son 0,0001 mm y el mayor de 0,001 % o 0,001 mm³. Estas cifras miden la reproducción digital.

Blender 2.91.0 detectó el control positivo y no encontró autointersecciones en los 16 STL de Chrome ni cruces entre los cuerpos de la Mordaza en las cinco muestras. Los contactos previstos con el Raíl se contrastaron por sección y volumen común. El lector local de Kiri:Moto importó nueve STL y conservó los triángulos y la forma tras el centrado con un desvío máximo de 0,000000775 mm.

Se repitieron los recorridos históricos de P0, tripartida, tubo, caras, orejetas, auxiliares, biblioteca e inspección en los tres motores, e inventario y privacidad en Chrome. Tras ajustar la información de fondo se repitieron P1-J en los tres y P0, tripartida, caras, inventario y privacidad en Chrome. También se releyeron dos placas, 278 STL y 92 ZIP de P0, 12 STL y 5 ZIP de inventario, 15 STL y 12 ZIP de topes, 33 STL y 3 ZIP con orejetas, 33 STL y 6 ZIP de caras, 36 STL y 9 ZIP de tubo y 51 STL y 15 ZIP de tripartida continua.

## Reproducción

Desde la raíz, con las [dependencias del proyecto](ARQUITECTURA.md), navegadores, paquetes Python, Blender y la copia verificada del lector de la [etapa 2](ETAPA-2.md).

```powershell
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run build
node --expose-gc experiments/zones/sweep.mjs
foreach ($engine in 'chrome','msedge','webkit') {
  $env:RAIL_BROWSER = $engine
  npm run verify:zones
}
python scripts/check_zones.py chrome msedge webkit
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/check_intersections.py -- zones
node scripts/verify-import.mjs zones
```

Las muestras quedan en `artifacts/p1-9/<navegador>`, fuera del sitio. El archivo `picatinny_clamp_mm.json` corresponde a `solo.zip`. El grupo `picatinny_clamp_mm.zip` conserva la posición del conjunto de siete piezas. El proyecto y el ZIP completos comparten el nombre `picatinny_assembly_mm`.

**Límites.** Vite mantiene los avisos de externalización de `node:module` en Manifold y tamaño del paquete principal superior a 500 kB. La verificación se limita al modelo digital. Quedan pendientes fabricación, ajuste con muestras civiles, tolerancias, contacto efectivo, acceso real y retención. No se acredita resistencia ni compatibilidad universal. La entrega permanece local y Umami sigue pendiente.
