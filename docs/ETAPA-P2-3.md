# P2.3 · Gancho rígido abierto para cable de cámara

**Entrega local 0.25.0 · 22 de diciembre de 2026 · Control P2-D.** El [ejemplo editable](ejemplo-p2-3.json) contiene un Raíl de seis ranuras, dos topes desmontables y una Mordaza bipartida continua con el gancho a X = −3 mm en A. Se abre con el editor local v18. GitHub Pages continúa en P1.

## Referencia y elección

La [ficha del cable Basler 2200000620](https://www.baslerweb.com/en-us/shop/cable-usb-3-0-micro-b-sl-a-s-1-m/) identifica un cable de datos USB 3.0 de 1 m, Micro B con tornillos en cámara y tipo A en el otro extremo. La [documentación técnica de Basler](https://docs.baslerweb.com/basler-cable-usb3-microb-sl-a-s) consultada en la revisión 140 de AW001406 del 17 de diciembre de 2026 especifica un diámetro máximo de 5,7 mm y un radio de curvatura mínimo de 28 mm para instalación fija. El diámetro se usa como máximo publicado. No se ha supuesto una tolerancia bilateral ni una dimensión de paso para los conectores.

El tramo se coloca desde arriba, con ambos extremos fuera de la guía. No se enhebra el conector. El modelo verifica un tramo recto. El recorrido es una comprobación geométrica de instalación y retirada, sin modelar flexión ni ciclos de uso del cable.

| Necesidad | Gancho de P2.3 | [Paso de cinta](CATALOGO.md) |
|---|---|---|
| Colocar o retirar un tramo local | Entrada superior y retirada directa, sin pieza adicional | Se pasa la cinta por la base y alrededor del cable. Para retirarlo hay que abrir o sustituir la cinta |
| Espacio de montaje | Requiere despejar el volumen superior y el vuelo en −Y | Requiere acceso a la ranura y espacio para la cinta y su cierre |
| Función | Guiado abierto sin bloqueo de la salida | Permite rodear el cable con una brida externa. El paso T50R inicial de 5,2 × 1,8 mm corresponde a la cinta |

El gancho aporta acceso superior para colocar el cable con sus conectores fuera del tramo. Si hace falta cerrar el paso, se mantiene la alternativa de la cinta. La evaluación del clip pertenece a P2.4.

## Geometría y uso

1. Cierra la Mordaza bipartida continua con el M4 convencional. Selecciona **Gancho abierto**. El perfil en J se integra en A, a lo largo de X y por el lado −Y. La escuadra debe estar desactivada.
2. Ajusta la longitud de 8 a 40 mm, inicialmente 12 mm. El pie ocupa 3 mm del techo de A. La pared interior mide 10 mm de alto. El fondo y el labio tienen 3 mm de espesor. La cara interior del labio sobresale 5 mm sobre el fondo. Son convenciones digitales del proyecto.
3. Elige un cable de Ø2 a 8 mm. La abertura es el diámetro más 0,3 mm por lado. El cable inicial da 6,3 mm. El tramo comprobado sobresale 10 mm por extremo, con 32 mm en total para el gancho inicial. Comprueba en la instalación el espacio de conectores, radios de curvatura y recorrido del resto del cable.
4. Deposita el cable paralelo a X hasta el contacto con el fondo. El deslizador reproduce todo el recorrido entre el apoyo y la posición con la cara inferior del cable 0,3 mm por encima de la pared. Para desmontar, levanta el cable antes de abrir la Mordaza. La guía y su recorrido no se exportan.

En la [definición v18](../public/project-v18.schema.json), `clamp.hook` guarda activación, diámetro, longitud y X local. Un valor nulo de X indica centrado automático. Editar X fija su posición. Desactivar el gancho conserva sus datos. **Centrar gancho** exige confirmación y un candidato válido. El cambio de arquitectura, cierre o cara mantiene el borrador en conflicto. La aplicación solo escribe v18, también en las colecciones. Los proyectos v1–v17 se convierten en memoria sin añadir el gancho.

## Resultados de P2-D

| Comprobación | Resultado |
|---|---|
| [Reglas y recuperación](../tests/hook.test.js) | 262 pruebas de Node superadas, seis específicas. Límites y excesos de 0,0001 mm, ambos desplazamientos de X, división asimétrica, pérdida de cara, pomo, leva, escuadra, punto inactivo, vuelta a la configuración compatible, centrado aislado y conservación de fijaciones. |
| [Trayectoria](../scripts/hook-models.mjs) | 13 probetas, 72 comprobaciones de separación y 13 obstáculos intermedios detectados. En cada caso el obstáculo dejó libres ambas posiciones extremas. El recorrido inverso ocupa el mismo volumen. Las pruebas de desplazamiento de 0,1 mm hacia el fondo y 0,5 mm hacia cada pared produjeron las interferencias esperadas. |
| [STL](../scripts/check_hook.py) | 31 mallas y 13 testigos de A. Comprobados cierre, orientación, conectividad, caras del labio, pie continuo, anchura de garganta, longitud y volumen añadido. Los 18 STL de B, Raíl y topes fueron idénticos a los testigos. |
| [STEP](../scripts/check_step.py) | Las tres secciones transversales por gancho comprobaron el fondo, ambas paredes, el final del labio y la unión vertical de la raíz. Cada mitad se releyó como un único sólido válido en milímetros. |
| [Navegador](../scripts/verify-hook.mjs) | Chrome, Edge y WebKit. Edición ES/EN, anchos de 320, 390 y 1440 px, teclado, ocultación y desplazamiento del cable, conflictos, cancelación, centrado, migración de v17 y recuperación. Los 12 ZIP específicos coincidieron con las referencias de dos y cinco piezas en STL y STEP. Se normalizaron solo la fecha y el contador de sesión de OCCT. |

La [geometría de referencia](../src/hook.js) calcula la distancia de la sección circular barrida frente a las reservas rectangulares. En [Manifold](../src/assembly-geometry.js) se extruye un perfil con dos semicírculos y tramos rectos. El control externo construye la envolvente convexa de los dos cilindros extremos, con 128 lados, y la cruza con las mallas reales, incluidas B, los topes y el Raíl, y con envolventes conservadoras de los herrajes transversales. La comprobación de la trayectoria cubre el intervalo continuo. Las posiciones del deslizador solo sirven para inspección.

En el Raíl de tres ranuras, las reservas de brida en (0, −28), (7, −26) y (10, −21) bloquearon respectivamente el cierre, el perfil lateral y el tramo de cable. En (10, −28) y (10, 25) quedó libre. Con cinco ranuras, la brida de (10, −21) permitió el montaje en X = −10,0076 mm. Un tope izquierdo en tres ranuras entró en conflicto y en cinco quedó libre. Se ensayaron también reservas de pasantes, tuercas, oblongos e insertos.

Para el gancho inicial se midieron 874,8000 mm³ añadidos a A. En la probeta manual, A mide 24 × 27 × 28 mm y B mide 24 × 17,7 × 18 mm. X pasó de −3 mm en la Mordaza sola a −8,0038 mm en el conjunto, manteniendo el desplazamiento local.

### Incidencias resueltas

- Al aproximar el pie al chaflán, las herramientas de acabado alcanzaban el vuelo del fondo. Los dos motores terminan el cuerpo antes de unir la sección abierta. Se repitieron los límites a ambos lados.
- Un X vacío podía convertirse a posición automática al guardar. Ahora la entrada incompleta impide el guardado y la descarga de geometría hasta completar la medida o confirmar el centrado. Se repitió esta prueba en los tres navegadores con la compilación corregida.
- Se repitieron los arranques con puertos locales ocupados y las cuatro lecturas que se adelantaron a las descargas de Edge. Todos pasaron con los archivos completos.

## Regresión y recursos

- La matriz pasó de 744 a 775 STEP y 471 pares. Las descargas de Chrome, Edge, WebKit y Chrome limitado aportaron otros 25 archivos y 21 pares por perfil. OCP 7.9.3.1.1 y [Brepkit 4.12.11](../experiments/step/reader/p1-11.cjs) leyeron los 875 archivos. El error máximo de volumen de la matriz frente al control fue 0,00002206 mm³. La diferencia relativa entre lectores quedó por debajo de 1,71 × 10⁻¹⁰. Los 744 STEP de P2.2 y 455 de P1 coincidieron con los actuales tras normalizar los dos campos de sesión.
- Se mantuvieron los umbrales de 0,0001 mm para cotas, el mayor de 0,001 mm³ y 0,001 % para volumen STEP, y 0,1 % para el segundo lector. El volumen adicional del gancho en STL se contrastó con la fórmula de la sección por la longitud con un límite de 0,005 mm³.
- Se repitieron la regresión del Raíl con 64 longitudes y 400 muestras de semilla 8121, 114 cortes, 80 montajes, el catálogo de 73 proyectos con 56 rechazos previstos y las series de P1 y P2 anteriores. Blender 2.91 revisó 518 archivos en 17 lotes con control positivo y sin intersecciones detectadas. Kiri:Moto reimportó 71 STL.
- Pasaron 57 recorridos entre Chrome 159.0.8154.113, Edge 159.0.4402.72 y WebKit 27.2. Se comprobaron seis actualizaciones y retornos desde P0 y P1 con sus ZIP de siete STEP, privacidad, Ko-fi, recuperación de WebGL, cancelación y ausencia del recurso CAD. La compilación local y la limpia produjeron 63 archivos idénticos. Se cotejaron 131 entradas del ZIP de fuentes y diez recursos CAD. Se ejecutaron dos sesiones locales de Chrome con métricas desactivadas.
- La mediana de edición fue de 285 ms al reiniciar el proceso y 159 ms al reutilizarlo. Para seis ZIP consecutivos de siete piezas, la primera exportación y la mediana de las cinco siguientes fueron 1,96 y 1,76 s en escritorio, 4,17 y 3,73 s en el perfil limitado a un procesador lógico y 1.600 páginas WASM. Los picos muestreados de memoria privada de Chrome fueron 644 y 622 MiB. Se comprobó el fallo de memoria a 1.599 páginas y la recuperación de las otras descargas. Vite mantiene los avisos de externalización de `node:module` y de tamaño del módulo principal de 1.563,43 kB, 299,24 kB con gzip.

## Reproducción

Partir de la [secuencia de P2.2](ETAPA-P2-2.md#reproducción) con lectores y recursos de distribución preparados. Ejecutar los navegadores en serie antes de abrir sus descargas con los lectores. Para el perfil limitado y la falta de memoria, usar la [secuencia de P1.11](ETAPA-P1-11.md).

```powershell
npm ci --offline --ignore-scripts --no-audit --no-fund
npm test
npm run build
python scripts/distribute-cad.py
npm run verify:inventory
npm run verify:privacy
node --test tests/hook.test.js
npm run verify:hook-models
npm run verify:step-matrix
foreach ($engine in 'chrome','msedge','webkit') {
  $env:RAIL_BROWSER=$engine
  npm run verify:hook
  if ($LASTEXITCODE) { throw $engine }
  npm run verify:step
  if ($LASTEXITCODE) { throw $engine }
}
$env:RAIL_BROWSER='chrome'
foreach ($profile in 'limited','oom') {
  $env:STEP_MEMORY=$profile
  node scripts/verify-step.mjs
  if ($LASTEXITCODE) { throw $profile }
}
Remove-Item Env:STEP_MEMORY
python scripts/check_hook.py chrome msedge webkit
python scripts/check_step.py chrome msedge webkit limited
node experiments/step/reader/p1-11.cjs chrome msedge webkit limited
node scripts/verify-import.mjs hook
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/check_intersections.py -- hook
node experiments/step/measure-export.mjs
```

La instalación sin red requiere la caché de dependencias. Se utilizó Node 24.22.1 y Python 3.11. Las evidencias locales se guardan bajo `artifacts/p2-3/check/artifacts/p2-3/` y la matriz bajo `artifacts/p2-3/check/artifacts/p1-11/`. Los registros de esta ejecución están en `artifacts/p2-3/` y quedan fuera de la distribución.

## Límites

Las ventanas móviles fueron simuladas. El gancho no cierra el paso ni presupone deformación elástica. Quedan fuera el clip, los perfiles libres, el uso para elevación y cualquier estimación de carga. Falta comprobar en piezas físicas el contacto, el acceso, la holgura y el guiado con los conectores y la instalación completa. No se publicó la versión ni se activó Umami.
