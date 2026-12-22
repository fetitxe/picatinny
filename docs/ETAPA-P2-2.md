# P2.2 · Escuadra lateral para poste óptico

**Entrega local 0.24.0 · 22 de diciembre de 2026 · Control P2-C.** El [ejemplo editable](ejemplo-p2-2.json) incluye el Raíl de ocho ranuras, los dos topes desmontables y una Mordaza con el punto en X = 2 mm y Z = 9 mm sobre A. Se abre con el editor local v17. P1 sigue publicada.

## Instalación y medidas

El caso aprobado es orientar lateralmente un poste de instrumentación. La [ficha del Newport M-SP-1](https://www.newport.com/p/M-SP-1) identifica un poste de Ø12,7 × 25,4 mm con extremo M4. Se representa su envolvente exterior. La pared, el pasante, el margen y el corredor de acceso son convenciones digitales del proyecto.

1. Usa la Mordaza bipartida continua con el cierre convencional. Activa **Escuadra lateral**. La pared maciza forma un único cuerpo con A, al ras de −Y y centrada en X. No hay placa desmontable.
2. Elige la longitud de 14 a 120 mm, la altura útil de 14 a 80 mm y el espesor de 2 a 10 mm. Los valores iniciales son 20 × 20 × 4 mm. El espesor crece hacia el interior. Toda la base de la pared debe apoyar en A y dejar libres los chaflanes. Si la esquina lleva chaflán, se reservan sus 0,3 mm y el margen geométrico de 0,01 mm.
3. Activa el pasante solo si necesitas el poste. El eje inicial atraviesa la pared por su centro, en dirección Y. El ajuste de pasantes modifica el diámetro completo desde 4,3 hasta 4,9 mm, con 4,5 mm iniciales. Se requieren al menos 6,36 mm del eje a cada borde para apoyar la referencia exterior.
4. Cierra la Mordaza con su M4 transversal. Presenta el extremo roscado del poste por el exterior, sin espárrago, y atornilla desde dentro con acceso recto de Ø8 mm. Para desmontar, retira primero el poste. Comprueba en las piezas reales la profundidad de rosca, la longitud y cabeza del tornillo, la herramienta y el espacio disponible. No se ha asignado una longitud al tornillo del poste.

## Geometría y recuperación

La [definición de la escuadra](../src/bracket.js) usa X local y Z desde la cara superior del cuerpo original. El [planificador](../src/assembly.js) examina las posiciones admisibles del conjunto sin mover el punto dentro de A. Comprueba el acceso del cierre y los recorridos del poste y de la herramienta frente a cintas verticales. Las reservas de fijaciones del cuerpo protegen también la raíz de la pared. El modelo comprueba los objetos definidos en el proyecto. El usuario debe reservar el espacio de los objetos externos reales.

La [definición v17](../public/project-v17.schema.json) admite `clamp.bracket`. La ausencia del bloque conserva la geometría anterior. `point: null` centra el eje y un par X/Z lo fija. Al desactivar el pasante o la escuadra se mantienen las medidas y el punto. **Centrar de nuevo** comprueba el candidato antes de solicitar confirmación y sustituye solo el punto. Los conflictos representables se pueden guardar. El editor convierte v1–v16 en memoria y solo escribe v17, también en la biblioteca.

La [malla](../src/assembly-geometry.js) y el [sólido analítico](../src/step-shapes.js) unen la pared al cuerpo A antes del corte. El [visor](../src/control-view.js) superpone el poste y el acceso interior. El ZIP de la Mordaza incluye A y B. El del ejemplo incluye además el Raíl y los dos topes, cada uno en posición nominal. El poste, la herramienta y los tornillos quedan fuera de ambos formatos.

## Resultados de P2-C

| Comprobación | Resultado observado |
|---|---|
| [Reglas, conservación y versiones](../tests/bracket.test.js) | 256 pruebas Node superadas, seis específicas. Límites a 0,0001 mm, acabado liso y con chaflán, división desplazada, ajuste de diámetro, recuperación de la cara, punto inactivo, borrador en conflicto, regeneración aislada, biblioteca y rechazo de datos desconocidos. |
| Accesos | Sobre el Raíl de tres ranuras, una brida en (0, −25) impidió el cierre incluso sin pasante. En (9, −25) y (8, 25) la pared maciza fue admisible y el punto manual quedó bloqueado por el exterior y el interior respectivamente. En (12, −25) quedó libre. Se rechazó una fijación del cuerpo bajo la pared. |
| [STL](../scripts/check_bracket.py) | 13 configuraciones, 31 piezas, 13 controles de A sin pared. Se comprobaron conectividad, cierre, volumen añadido, raíz continua, planos a tres alturas en ambos extremos y diámetro y eje en ambas bocas. Las piezas distintas de A coincidieron byte por byte con los testigos. |
| [STEP](../scripts/check_step.py) | Los cortes en Y a ambos extremos y tres alturas verificaron caras paralelas a XZ, perpendiculares al plano superior XY y separadas por el espesor solicitado. Las secciones verticales verificaron la unión sin costura interna. El cilindro normal a la pared coincidió con el radio y el eje previstos. |
| [Visor y descargas](../scripts/verify-bracket.mjs) | En Chrome, Edge y WebKit se probó la pared maciza, el pasante, la visibilidad de la guía, el cambio de arquitectura y de cierre, la cancelación, el retorno al centro, la recarga y la migración. Los 12 ZIP descargados entre los tres navegadores coincidieron en composición y contenido con las referencias de dos y cinco piezas en STL y STEP. Se normalizaron fecha e identificador de sesión de OCCT. |

En la probeta manual, A mide 24 × 17,7 × 38 mm y B mide 24 × 17,7 × 18 mm. Ambas caras de la pared están en Y = −18 y −14 mm. En la Mordaza sola el eje se midió en X = 2 y Z = 21,6 mm absolutos, con Ø4,5 mm. En el conjunto pasó a X = −3,0038 mm al trasladarse la Mordaza −5,0038 mm. La pared maciza añadió 1.600 mm³ y la perforada añadió 1.536,4081 mm³ en la malla de 128 lados.

El ensayo de la pared máxima reveló una diferencia de 0,0092 mm³ si se usaban planos decimales ideales. El control de volumen de STL calcula ahora los tramos entre planos representables en 32 bits, con el mismo límite de 0,005 mm³. Las secciones se siguen contrastando con las cotas nominales a 0,0001 mm. STEP mantiene el cilindro analítico.

## Regresión y distribución local

- La matriz añadió 31 STEP hasta 744 y se comprobaron 445 pares. Chrome, Edge, WebKit y Chrome con memoria limitada añadieron 25 archivos y 21 pares por perfil. [OCP 7.9.3.1.1](../scripts/check_step.py) y [Brepkit 4.12.11](../experiments/step/reader/p1-11.cjs) leyeron los 844 archivos. El error máximo de volumen de la matriz frente al control de OCP fue 0,00002206 mm³. Se conservaron los 713 STEP de P2.1e y los 455 de la referencia P1 tras normalizar los dos campos de sesión.
- Se repitieron 64 longitudes de Raíl, 400 muestras con semilla 8121, 114 cortes, 80 montajes, el catálogo de 73 proyectos con 56 rechazos previstos, los ensayos de P1 y los de P2.0 y P2.1. Blender 2.91 examinó 487 archivos en 16 lotes con control positivo y sin intersecciones detectadas. Kiri:Moto reimportó 69 STL, incluidas las dos mitades de la nueva probeta.
- Pasaron 54 recorridos en Chrome 159.0.8154.113, Edge 159.0.4402.72 y WebKit 27.2. El primer control móvil detectó un desbordamiento junto al título del campo. Tras corregirlo, el editor pasó a 320, 390 y 1440 px, con textos ES y EN. Se repitieron por separado dos arranques con puerto ocupado y los lectores iniciados antes de disponer de todas las descargas de Edge.
- La instalación limpia y la compilación local produjeron 62 archivos idénticos. El ZIP de fuentes coincidió con los 127 archivos de origen. Se verificaron diez recursos CAD, las seis actualizaciones y retornos desde P0 y P1 con sus ZIP de siete STEP, la privacidad, Ko-fi y dos sesiones locales de Chrome con métricas desactivadas. Vite avisó de la externalización de `node:module` y del módulo principal de 1.453,48 kB, 286,06 kB con gzip.
- Pasaron la cancelación de STEP y los perfiles de 1.600 y 1.599 páginas WASM, este último con falta de memoria provocada y conservación de las alternativas de descarga.

### Medición local

La mediana de edición fue de 608 ms al reiniciar el proceso y 368 ms al reutilizarlo durante la regresión concurrente. El [medidor de memoria](../experiments/step/measure-export.mjs) agotó dos veces la espera de 15 s en el perfil limitado. Al observar el mismo caso hasta los 60 s previstos para STEP, el primer ZIP se completó en 21,97 s. Se corrigió la espera del medidor. Los límites de la aplicación siguen en 15 s para malla y 60 s para STEP.

En la repetición completa se descargaron seis ZIP consecutivos de siete piezas por perfil. En escritorio se midieron 2,91 s para el primero y 2,33 s de mediana para los cinco siguientes, con pico muestreado de memoria privada de 634 MiB. Con un procesador lógico, ventana de 390 × 844 y 1.600 páginas WASM, se midieron 4,78 s y 5,37 s, con pico de 601 MiB. La variación entre ejecuciones impide atribuir los tiempos al cambio de geometría.

## Reproducción

Partir de la [secuencia de P2.1e](ETAPA-P2-1e.md#reproducción) con lectores y recursos de distribución preparados. Ejecutar los navegadores en serie antes de abrir sus descargas con los lectores. Para el perfil limitado y la falta de memoria, usar la [secuencia de P1.11](ETAPA-P1-11.md).

```powershell
npm ci --offline --ignore-scripts --no-audit --no-fund
npm test
npm run build
python scripts/distribute-cad.py
npm run verify:inventory
npm run verify:privacy
node --test tests/bracket.test.js
npm run verify:bracket-models
npm run verify:step-matrix
foreach ($engine in 'chrome','msedge','webkit') {
  $env:RAIL_BROWSER=$engine
  npm run verify:bracket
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
python scripts/check_bracket.py chrome msedge webkit
python scripts/check_step.py chrome msedge webkit limited
node experiments/step/reader/p1-11.cjs chrome msedge webkit limited
node scripts/verify-import.mjs bracket
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/check_intersections.py -- bracket
node experiments/step/measure-export.mjs
```

La instalación sin red requiere la caché de dependencias. Se utilizó Node 24.22.1 y Python 3.11. Las evidencias locales se guardan bajo `artifacts/p2-2/check/artifacts/p2-2/` y la matriz bajo `artifacts/p2-2/check/artifacts/p1-11/`. Los registros de esta ejecución están en `artifacts/p2-2/` y quedan fuera de la distribución.

## Límites

El alcance es geométrico y civil. Las ventanas móviles fueron simuladas. Quedan pendientes fabricación, ajuste y acceso con el poste, la tornillería y la herramienta reales. No se verificaron resistencia, apriete, rigidez ni capacidad de carga. La placa separable, otros ángulos, la tripartida, la segmentación y los accionamientos alternativos quedan fuera de esta variante. No hubo publicación y Umami sigue pendiente.
