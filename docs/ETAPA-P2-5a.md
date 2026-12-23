# P2.5a · Cierre transversal M3 de la Mordaza

23 de diciembre de 2026 · P2-F · 0.27.0 local

El [ejemplo editable](ejemplo-p2-5a.json) lleva una Mordaza tripartida segmentada con una fijación de objeto a 6,5 mm del cierre. Cambia **Accionamiento** a M4. El punto manual se conserva, aparece el conflicto y se bloquean las descargas CAD. El JSON sigue disponible. Vuelve a M3 para recuperar el montaje. Para conservar M4, mueve el centro del pasante desde X = −4,5 hasta X = −4 mm. La separación pasa a 7 mm.

## Criterio y operación

El cierre atraviesa una sola ranura. Permanece en la misma zona de referencia al cambiar de métrica y se vuelven a evaluar las posiciones admisibles del conjunto. La bipartida y la tripartida admiten tanto cuerpo continuo como apoyos segmentados. El cambio conserva los centros manuales y la distribución de zonas. La Mordaza inicial y las anteriores mantienen M4. Pomo y leva continúan en M4. Los topes, la contraparte de tubo y el pasante del poste óptico conservan sus propios M4. El segundo eje pertenece a P2.5b.

| Elemento | Referencia y comprobación |
| --- | --- |
| Tornillo | [SSCF-M3-30-A2](https://www.accu.co.uk/metric-cap-head-screws/642041-SSCF-M3-30-A2) de rosca completa, paso 0,5 mm y longitud nominal 30 mm. Cabeza cilíndrica de diámetro máximo 5,5 mm y altura máxima 3 mm. Llave hexagonal de 2,5 mm. |
| Tuerca | [HPN-M3-A2](https://www.accu.co.uk/hexagon-nuts/7888-HPN-M3-A2) DIN 934, entrecaras 5,32–5,5 mm y espesor 2,15–2,4 mm. Para el mínimo entre vértices se usa la [tabla DIN 934 de referencia](https://www.nutbolt.org/Standards/Nut-Hex-M.html), 6,01 mm. Comprobar el lote real. |
| Convenciones digitales | Paso Ø3,4 mm a Z = 0,75 mm, caja de cabeza Ø5,9 mm y hexágono de 5,7 mm entre caras. Asientos en Y = ±13,2 mm. No se aplica la corrección de los pasantes de objeto. La separación de asientos de 26,4 mm deja 1,2 mm de rosca nominal más allá de la tuerca de espesor máximo. A 34,6 mm de ancho, el extremo del tornillo queda 0,5 mm dentro de B. |
| Localización | El modelo de cilindro nominal penetra 0,55 mm bajo la cresta incluso al desplazarlo hacia arriba dentro del paso. El M3 deja más juego longitudinal. Las ranuras recta y semicircular de 4,572 mm son controles ideales. No se deduce ajuste universal ni contacto real de una rosca. |

Coloca C primero si existe y acerca A y B. Introduce la tuerca alineada desde B y el tornillo desde A. Mantén acceso recto para la llave. Para sustituir la tuerca, extrae el tornillo y retírala por B. El ensayo incluye el paso de un botador plano de Ø3,2 mm desde A como ayuda de extracción. El paso libre no garantiza que el botador apoye en una tuerca achaflanada, ni que pueda extraerse después de una avería. Comprueba en la pieza real la embocadura, el acceso, la holgura de fabricación y el espacio para la mano. Los herrajes y herramientas no forman parte del STL ni del STEP.

El [catálogo de cierres](../src/closure.js) define la reserva transversal en X por la mayor semianchura de los dos alojamientos. Para M3 son 5,7/√3 mm. El pasante M3 de objeto reserva otros 2,75 mm y la guarda numérica añade 0,01 mm. El [ensayo](../tests/metric.test.js) rechaza 6,0508 mm y admite 6,0509 mm en las cuatro arquitecturas. El M4 necesita al menos 7,2/√3 + 2,75 + 0,01 mm. Con una cabeza central M4 referida a la cresta en X = 5,3 mm, la segunda ranura de un Raíl de tres queda disponible para M3 y bloqueada para M4. Se han probado también cintas que obstruyen el acceso por cada lado.

El [esquema v20](../public/project-v20.schema.json) admite `clamp.bolt` solo con el valor `M3`, excluyente con `clamp.control`. Si faltan ambos campos se mantiene el tornillo M4 inicial. La aplicación abre v1–v20 y guarda siempre v20, también dentro de la biblioteca v1. El [estudio de licencia de paneles ranurados](CONSULTA-INTERFAZ-RANURADA.md) queda separado del cierre transversal. No se ofrece ese patrón en el catálogo.

## Verificación digital ejecutada

| Comprobación | Resultado |
| --- | --- |
| Regresión | 274 pruebas automáticas aprobadas, sin omisiones. Pasaron 13 series previas de generación, inventario y privacidad, 17 experimentos y 20 series de lectura Python. Se recorrieron 64 longitudes y 400 muestras de Raíl, 114 cortes, 80 montajes y 73 proyectos de catálogo con 56 rechazos previstos. |
| [Serie M3](../scripts/metric-cases.mjs) | 38 configuraciones y 129 STL, con y sin Raíl, extremos y centro, límites de ancho y altura, topes, tubo, poste y gancho con tapa. El [barrido independiente](../scripts/metric-models.mjs) verificó 645 separaciones y detectó 76 obstáculos intermedios. Se forzó también la penetración en los asientos y el giro de la tuerca 30°. |
| [Lectura externa](../scripts/check_metric.py) | Topología y normales de 129 mallas y cotas de 93 cuerpos de Mordaza. Se reabrieron 24 ZIP de las cuatro variantes en los tres motores, 39 STL y 39 STEP. STL cotejados byte por byte y STEP reimportados con OCP, con verificación de cotas, ejes, secciones, volumen y contactos. |
| Interfaz | 21 recorridos por navegador en Chrome 159.0.8154.113, Edge 159.0.4402.78 y WebKit 27.2. [Prueba del selector](../scripts/verify-metric.mjs) en ES/EN a 320, 390 y 1440 px, cambio de mando, migración, conflicto, guardado, recuperación y ZIP. Los tamaños móviles son simulaciones. |
| CAD | OCP 7.9.3.1.1 y Brepkit 4.12.11 reabrieron 948 STEP de matriz y 100 de cuatro perfiles. OCP examinó 702 pares de matriz y 84 adicionales. Error máximo de volumen de matriz inferior a 0,00002206 mm³ y diferencia relativa entre lectores inferior a 1,71 × 10⁻¹⁰. Los 819 STEP anteriores coinciden tras normalizar fecha y contador de sesión. Blender 2.91 revisó 691 mallas en 19 lotes con control positivo. Kiri:Moto reimportó 74 archivos. |
| Recursos | Seis exportaciones sucesivas del conjunto de siete STEP por perfil. Primera y mediana de las cinco siguientes de 3,17 y 3,08 s en escritorio, 7,86 y 7,60 s con un procesador lógico y 1.600 páginas WASM. Picos de memoria privada de 636 y 583 MiB. A 1.599 páginas se verificó el fallo de STEP y la recuperación de las otras descargas. |
| Distribución | Dos compilaciones locales con 64 archivos idénticos. Diez recursos CAD verificados, 134 entradas en el ZIP de aplicación y 18 en el de avisos. Dos sesiones locales de Chrome con métricas desactivadas. Sin despliegue. |

La prueba inicial de descarga encontró una diferencia de 10⁻¹² mm en una coordenada de una curva STEP entre Chrome y Node. Se adoptó la lectura geométrica de cada STEP descargado en la serie M3. El ensayo de apertura de archivos confirma el descarte de cambios del proyecto de prueba. Se actualizó la expectativa del texto de métrica variable y se repitió un tiempo de espera de WebKit. Brepkit y dos reimportaciones de Kiri se repitieron después de completarse sus entradas. Vite mantiene los avisos por externalización de `node:module` y tamaño de módulos superior a 500 kB.

## Reproducción de la serie específica

Usar los prerrequisitos de [P2.4](ETAPA-P2-4.md) para los lectores externos. Desde el repositorio, con las dependencias instaladas y los recursos de distribución disponibles, ejecutar en PowerShell y detenerse ante cualquier error.

```powershell
npm test
npm run build
python scripts/distribute-cad.py
npm run verify:metric-models
npm run verify:step-matrix
foreach ($engine in 'chrome','msedge','webkit') {
  $env:RAIL_BROWSER=$engine
  npm run verify:metric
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
python scripts/check_metric.py chrome msedge webkit
python scripts/check_step.py chrome msedge webkit limited
node experiments/step/reader/p1-11.cjs chrome msedge webkit limited
node scripts/verify-import.mjs metric
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/check_intersections.py -- metric
node experiments/step/measure-export.mjs
```

Evidencias locales en `artifacts/p2-5a/`. Los modelos, ZIP y capturas están en `check/artifacts/p2-5a/` y la matriz en `check/artifacts/p1-11/`. Pendientes fabricación, ajuste, acceso y recambio físicos. No se han ensayado cargas ni resistencia.
