# P3.0 · Referencia y primer uso

**Resultado digital** · Referencia fijada y cuatro tareas recorridas en P2 y en la revisión local. Se reproducen A y B. La ampliación de la regresión STEP descubre el caso C. La utilidad para personas nuevas sigue sin medir. La ronda humana se aplazó por decisión expresa. No se modificaron aplicación, geometría, dependencias, esquema, publicación ni analítica.

## Qué se ha medido

La comparación se ejecutó en local, sin consultar GitHub Pages durante el ensayo. Se combinaron Chrome y WebKit, ES y EN, 320 × 844, 390 × 844 y 1440 × 1000 píxeles CSS. En las anchuras pequeñas se simuló tacto y en escritorio se activaron controles con Intro. Se alternaron con acciones directas del controlador de pruebas. Esta cobertura no equivale a realizar el trabajo completo solo con teclado, usar un lector de pantalla o tocar un teléfono real.

| Objetivo y entrada | Salida esperada | Observado en P2 | Observado en la revisión |
|---|---|---|---|
| T1 · Raíl de seis ranuras liso, propuesta y dos M4 sobre panel de paso 20 | Conservar el liso hasta aplicar, dos perforaciones extremas y recarga fiel | X = ±20 mm, JSON v22 | X = ±20 mm, JSON v23 |
| T2 · Tubo Ø25, base mínima, puente y dos pasos flexibles | Raíl y puente separados, sin tubo, bridas ni tornillos | Puente bloqueado en esa base. Sin control de pasos. Tarea fuera del catálogo de P2 | Dos pasos configurados y dos sólidos en el ZIP |
| T3 · Solo Mordaza bipartida, gancho Ø5,7 y tapa | Dos mitades y tapa, sin cable | Tres STL en el ZIP | Tres STL en el ZIP |
| T4 · [Ejemplo v21 personalizado](p3-0/ajuste.json), 18 → 16 → 18 mm | Impedir CAD en conflicto, guardar el borrador y recuperar dos cierres y tres puntos manuales | Foco en segundo tornillo. Cuatro STL al corregir | Foco en altura con mensaje asociado. Cuatro STL al corregir |

En T1 el STL previo a la aplicación fue idéntico al liso. Se volvió a cargar la definición del panel, se regeneró el STL y se volvió a guardar el JSON sin red una vez cargados los recursos. La prueba no promete un arranque en frío desconectado. En T4 se abrió la definición corregida en un proyecto nuevo y se cotejaron los cuatro STL descomprimidos con los originales. Queda por observar la importación en el programa elegido por cada persona.

### Matriz por dispositivo

Cada fila resume dos idiomas por motor. Las cifras son recorridos técnicos que cumplieron el objetivo de archivo. SC indica una tarea sin cobertura en el catálogo. Se ejecutaron 96 observaciones de tarea, 48 por versión. No convertirlas en porcentajes de autonomía.

| Versión | Pantalla | Chrome T1 / T2 / T3 / T4 | WebKit T1 / T2 / T3 / T4 |
|---|---|---|---|
| P2 | 320 × 844 | 2 / SC / 2 / 2 | 2 / SC / 2 / 2 |
| P2 | 390 × 844 | 2 / SC / 2 / 2 | 2 / SC / 2 / 2 |
| P2 | 1440 × 1000 | 2 / SC / 2 / 2 | 2 / SC / 2 / 2 |
| Revisión | 320 × 844 | 2 / 2 / 2 / 2 | 2 / 2 / 2 / 2 |
| Revisión | 390 × 844 | 2 / 2 / 2 / 2 | 2 / 2 / 2 / 2 |
| Revisión | 1440 × 1000 | 2 / 2 / 2 / 2 | 2 / 2 / 2 / 2 |

En 320 × 844, justo después de tocar la pestaña Mordaza, el borde superior de Añadir quedaba fuera de pantalla en P2, entre 1225 y 1250 px. En la revisión se midió entre 248 y 293 px. Son mediciones de posición, no de facilidad de uso. La incidencia de T4 apunta a `clampHeight` y `issue-clampHeight` en la revisión. P2 enfoca `secondBolt`.

## Fallos reproducibles desde un proyecto limpio

Estos ensayos caracterizan la instantánea. El éxito del ensayo de reproducción significa que se observó el defecto. Mantenerlos separados de las pruebas de aceptación de las futuras correcciones.

### A · La edición del diámetro altera el reparto automático

[Entrada A](p3-0/A.json) · PR-02, PR-04, V-01 y V-02. Cargar el archivo de nuevo para cada recorrido. Contiene seis ranuras, base ampliada de 64 mm, asiento automático Ø25 y dos pasantes M4 laterales automáticos.

- Sustituir 25 por 40 de una vez. Quedan Y = ±22,25 y dos errores de acceso al tubo. CAD bloqueado. Regenerar el bloque devuelve ±26 mm.
- Vaciar, escribir 4 y luego 40. Se obtienen ±26 mm directamente, sin errores.
- Control del modelo con reparto manual. Se conservan ±22,25 y se informa del conflicto en los dos recorridos.

El resultado automático debe ser independiente del recorrido de edición. La medida ±26 solo sirve como referencia de esta probeta. Conservar íntegros los bloques manuales y los automáticos ajenos.

### B · Dos conflictos independientes impiden ambas regeneraciones

[Entrada B](p3-0/B.json) · M-06, V-03, AC-07 y AC-08. Abrir el borrador con el primer avellanado superpuesto al primer punto de otro bloque y dos cierres en X = 0 y 1 mm. Regenerar cierres y después avellanados. Reabrir el original e invertir el orden.

En las doce combinaciones locales ambos órdenes dejan el borrador intacto con CAD bloqueado y guardado disponible. La prueba del modelo al devolver el cierre a automático obtiene ±15,0114 mm, conserva la colisión del Raíl y, al regenerar después los avellanados, resuelve el conjunto. Una reparación parcial válida debe poder aceptarse sin perder datos ajenos ni habilitar CAD antes de tiempo. A y B siguen en P3.1.

### C · Rechazos STEP en extremos libres suaves

[Entrada C](p3-0/C.json) · R-03, E-01 a E-03 y AC-11. Cargar como primer proyecto un Raíl de 640,4864 mm con dos extremos libres suaves de 92,4444 mm cada uno. Elegir STEP y descargar. En ambos motores el editor informa del fallo, evita entregar el archivo y mantiene STL y JSON idénticos a los obtenidos antes del intento. El primer fallo registrado por el núcleo se produce al verificar el sólido de OCCT antes de escribir STEP.

De 1.335 intentos de pieza se escribieron 1.322 STEP y se rechazaron 13. Los 13 pertenecen a los 43 ensayos de Raíl largo con dos extremos libres suaves. Los 43 STL de esta serie se reimportaron con volumen y dimensiones dentro de los umbrales de la prueba. Se cotejó el STL de C con la descarga de ambos navegadores. Las dimensiones siguientes identifican probetas, no límites del producto.

| Longitud del cuerpo en mm | Longitud de cada extremo en mm con rechazo | Diagnóstico interno |
|---|---|---|
| 640,4864 | 92,4444 | `invalid` |
| 643,3457 | 5,0001 · 6,6142 · 6,6145 · 7,1256 · 7,9944 · 7,9999 · 8,0001 · 8,1668 · 9,1022 · 90,0001 · 97,2222 | `invalid` |
| 643,3457 | 6,6144 | `dimensions` |

No se ha establecido una causa común para ambos diagnósticos. Recomiendo tratar C como incidencia de exportación antes de aceptar la siguiente versión. Conservar los controles de integridad, repetir las 43 variantes y contrastar el conjunto completo sin publicar una compatibilidad general.

**Reimportación independiente.** El ensayo histórico rechazó 67 archivos por ejes de superficies no previstos. La referencia de ese ensayo solo incorpora el primer arco superior y todavía usa la sección inferior plana y el radio frontal antiguo. Los 67 corresponden exactamente a los grupos con extremos libres suaves. Se repitieron los grupos completos con las comprobaciones nativas y una [verificación específica de los dos arcos y la cara inferior](../scripts/check_p3_0_sections.py), incluidas las secciones central y próxima a la punta. Se conservaron las tolerancias. Resultado consolidado de los archivos emitidos, 1.322 sólidos reimportados y 1.161 parejas sin solapamiento volumétrico detectado. Los 13 rechazos de generación permanecen abiertos y están fuera de ese recuento.

## Pruebas y alcance

- **Construcción.** Instalación aislada con el archivo de bloqueo en modo sin red. Vite avisó del tamaño del paquete principal (2115 kB sin comprimir). La salida fue idéntica en los 59 archivos. Se superaron las 302 pruebas del proyecto, sin omisiones.
- **Fronteras.** Dos pasantes M4 laterales con base ampliada simétrica piden anchura a 26 y 35,2489 mm. Se ofrecen a 35,249 y 35,2491. La altura del ejemplo elevado da error a 16 y 16,5999 mm y es admisible a 16,6 y 16,6001 mm. No son mínimos para otros diseños.
- **Archivos.** Ocho ejemplos públicos, diez de la guía P2 y tres de la refactorización resolvieron sin errores. Se guardaron y releyeron con serialización estable en v23. Las diez entradas de la colección coinciden con los diez ejemplos P2 tras la conversión. Se ensayaron archivos mal formados, producto incorrecto, exceso de 64 KiB, versión incompatible y campos o unidades inválidos conservando el proyecto.
- **Navegación y edición.** Se repitieron los ensayos de vista previa, cancelar con Escape y botón, aplicar, corrección de medidas, grupos, conflictos, cambio de apéndice, aristas, pestañas, sección y visibilidad. Chrome cubrió también pérdida y recuperación de WebGL e interrupción y reintento de WASM. Los errores de consola inducidos se conservan en los registros.
- **Descargas.** Se revisaron 336 entradas STL de la matriz de tareas, 11 contenidos binarios distintos. Se verificaron inventarios, volumen cerrado, conectividad, longitud, número de perforaciones y posiciones inferiores en T1 y en el Raíl de T4. La revisión de duplicados reutiliza la malla del mismo SHA-256. La batería STEP de ambos motores verificó carga diferida, cancelación, cambio de revisión, fallo, continuidad de STL y JSON, reintento, grupos y exclusión de referencias. El lector nativo comprobó además 25 STEP y 21 parejas por motor.
- **Privacidad.** El recorrido automatizado restringió peticiones a recursos locales y descargas del navegador. Se comprobó que la sesión no guardaba proyectos en almacenamiento web local o de sesión. Sin identificación de participantes ni eventos enviados a Umami.
- **Pendiente.** Uso autónomo, comprensión del montaje, lector de pantalla, móvil físico, integración en el programa de cada participante y pruebas de fabricación. No hay conclusión sobre resistencia, encaje comercial ni madurez pública.

## Identificación de la referencia

Instantánea del 29 de diciembre de 2026 a las 10:21:44 +01:00 en `revision-pre-p3`, con base Git `41c550a0bf0ec7b49a0d1dac0cd6461cc7351c22`. Los 409 archivos de origen incluyen 114 modificados y 19 nuevos. El commit aislado no reconstruye esta revisión. P2 0.30.0 se tomó de la copia local de la publicación y sus 68 archivos coincidieron con el manifiesto publicado. Los archivos de evidencias se mantienen bajo `artifacts/p3-0/`, fuera del sitio.

| Archivo local | SHA-256 del manifiesto de contenidos |
|---|---|
| `source.zip` · fuente anterior a las pruebas | `bc7ab6e1397a7e5fc8b9d3cb690db41826eec32e611060f393c82d213f092c9a` |
| `dist-original.zip` · revisión local | `19e705d5e8a6a1e8879e75b87deb0d02a4347d41587241ed6d4843fffdb53e62` |
| `p2.zip` · P2 independiente | `95faf4580b7b1eea42f43989489c92b5a3c4cd6add4f9482237d03b12acde914` |

El archivo `state.json` contiene las huellas de los ZIP, distintas de las de sus manifiestos. Entorno Windows x64, Git 2.33.0.windows.2, Node 24.22.1, npm 10.8.2, Vite 8.4.4, Playwright 1.66.1, Chrome 159.0.8154.113 y WebKit 27.2. Manifold 4.0.0, Three.js 0.187.0, replicad-opencascadejs 1.2.1, Python 3.11.2, cadquery-ocp-novtk 7.9.3.1.1, NumPy 1.25.2 y trimesh 5.2.5.

## Primera ronda

[Protocolo y clave de moderación](p3-0/PROTOCOLO.md) · [Fichas ES](p3-0/es.html) · [Fichas EN](p3-0/en.html) · [Registro anónimo vacío](p3-0/registro.csv) · [Entrada T4](p3-0/ajuste.json).

Se prepararon las fichas imprimibles y se revisaron las dos páginas de cada idioma. Los ensayos automáticos carecen de tiempos humanos y de valoración de autonomía. La primera ronda y la posterior repetición con personas nuevas siguen pendientes.

## Cómo repetir la verificación

Usar una carpeta de trabajo aparte, extraer `source.zip` en la raíz y superponer los archivos de pruebas y documentación de P3.0 del paquete de evidencias. Extraer también `source.zip` dentro de `artifacts/p3-0/reference` y `p2.zip` dentro de `artifacts/p3-0/p2`. Se necesitan Chrome, el WebKit de Playwright, las dependencias Python indicadas y la caché npm para repetir la instalación desconectada. Indicar la carpeta de navegadores con `PLAYWRIGHT_BROWSERS_PATH` si no es la predeterminada. Se reutilizó el WebKit 2413 disponible en la caché local, tras comprobar que faltaba en la ruta histórica del proyecto.

```powershell
$env:VITE_PICATINNY_UMAMI_ID = ''
$env:P2_DIST = "$PWD/artifacts/p3-0/p2"
npm ci --offline --no-audit --no-fund
Push-Location artifacts/p3-0/reference
npm ci --offline --no-audit --no-fund
npm run build
npm test
foreach ($engine in 'chrome','webkit') {
  $env:RAIL_BROWSER = $engine
  foreach ($suite in 'review','refactor','step') { node "scripts/verify-$suite.mjs" }
}
$env:RAIL_BROWSER = 'chrome'
node scripts/verify-inspection.mjs
node scripts/verify-browser.mjs
Pop-Location
node scripts/p3-0-cases.mjs
node scripts/p3-0-navigation.mjs
foreach ($engine in 'chrome','webkit') {
  $env:RAIL_BROWSER = $engine
  node scripts/verify-p3-0.mjs
}
python scripts/check_p3_0.py
node scripts/verify-p3-0-step.mjs
```

Para la ampliación STEP se inició la matriz histórica en la copia aislada. Tras el primer rechazo se conservaron los 706 STEP ya escritos y se completó el barrido con [el verificador adicional](../scripts/p3-0-step.mjs). Usar `--resume` solo en una carpeta recién creada con esa misma fuente. Para generar de cero se puede omitir el primer bloque con `step-matrix.mjs` y ejecutar el segundo sin `--resume`. Los comandos con defectos detectados devuelven un código de error deliberadamente. Revisar cada salida antes de continuar.

```powershell
Push-Location artifacts/p3-0/reference
node scripts/step-matrix.mjs
Pop-Location
node scripts/p3-0-step.mjs --resume
python scripts/check_p3_0_step.py
python scripts/check_p3_0_sections.py
node scripts/p3-0-ends.mjs
python scripts/check_p3_0_ends.py
```

Los registros `chrome.json`, `webkit.json`, `model.json`, `nav.json` y `stl.json` recogen las medidas por recorrido. Para STEP, `matrix.json` y `rejected.json` separan los archivos generados de las entradas rechazadas. `native-p3.json` conserva la verificación histórica y `sections-p3.json` la repetición de grupos con extremo libre. Al consolidar se sustituye el resultado de cada grupo repetido por su clave. No se suman dos veces sus piezas ni sus parejas.
