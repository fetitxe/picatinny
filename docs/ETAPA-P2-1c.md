# P2.1c · Fijación central del Raíl

**Picatinny 0.21.0 · 22 de diciembre de 2026 · Entrega local para revisión.** Parte de [P2.1b](ETAPA-P2-1b.md), revisión 2697ae7. Aplica R-04–05, F-01–05, UI-04 y las comprobaciones de P2-B sobre las [probetas de P2.0](ETAPA-P2-0.md). La validación es geométrica y digital.

## Recorrido de aceptación

1. Abre un Raíl de seis ranuras con base mínima plana. En **Tornillería → Fijación central**, elige dos M4. Antes de añadir el bloque, verifica que las bocas alcanzan las ranuras 1 y 6. El asiento desde el fondo mantiene el paso M4 en ambas. Desde la cresta se bloquean las dos. Los guiones indican que no hay posiciones disponibles.
2. Añade el bloque con referencia a la cresta. En **Editar centros**, escribe X = 0 para P1. La abertura alcanza las ranuras 3 y 4. La cabeza M4 bloquea ambas. Cambia a M3 y comprueba que las dos vuelven a dejar paso. La abertura sigue llegando a ambas. Y permanece en cero.
3. Cambia a base ampliada. El editor conserva las posiciones personalizadas y bloquea la exportación geométrica. Guarda el borrador, recárgalo y vuelve a la base mínima. Prueba **Regenerar** y cancela. Si confirmas, se sustituye el reparto completo del bloque central.
4. Abre el [ejemplo v14 de seis piezas](ejemplo-p2-1c.json) en la versión local. Hay nueve ranuras. Las dos fijaciones están en X = ±40,0304 mm. Los topes ocupan 1 y 9. La Mordaza tripartida segmentada con leva admite 3–6. Su M4 ocupa la 4 en X = −10,0076 mm y el centro del cuerpo queda en X = −4,0076 mm.
5. En ese proyecto cambia el asiento a cresta. Los dos topes quedan en conflicto. El borrador conserva ambos, la Mordaza y las fijaciones. Recupera el fondo y descarga los ZIP de STL y STEP. Cada archivo contiene seis piezas en posición nominal, sin herrajes.

## Alcance y convenciones

Se admite un bloque central por Raíl, con una o dos fijaciones de la misma métrica y referencia. El editor comienza con una M4. La selección de M4 como métrica inicial sigue el resto de Tornillería. El fondo es la referencia aprobada por defecto. La cresta aparece como opción avanzada. Se conservan el [catálogo civil](CATALOGO.md), la corrección del pasante entre −0,20 y +0,40 mm y el margen numérico de 0,01 mm. No se asigna longitud al tornillo de fijación vertical porque depende de la contraparte.

| Métrica | Pasante nominal | Boca | Cabeza nominal | Profundidad desde cresta con referencia al fondo | Con referencia a la cresta |
|---|---|---|---|---|---|
| M3 | Ø3,4 mm | Ø5,9 mm | Ø5,5 × 3 mm | 6,1972 mm | 3,2 mm |
| M4 | Ø4,5 mm | Ø7,4 mm | Ø7 × 4 mm | 7,1972 mm | 4,2 mm |

- [Distribución](../src/fixings.js). Una fijación busca la ranura admisible más próxima al centro, con desempate hacia −X. Dos buscan la mayor distancia entre centros admisibles. Al añadir o regenerar se consideran las reservas, la Mordaza y los topes solicitados. La edición manual admite X entre ranuras. Los cambios incompatibles permiten corregir o regenerar el bloque. Se mantienen los conflictos con otros componentes sin eliminar solicitudes. No se amplía la base ni se alarga el cuerpo.
- [Asiento y paso](../src/axial.js). El anillo completo queda bajo el fondo de ranura y por encima de la cara inferior. Se comprueban radios, borde, tangencias, separaciones y reservas. La distancia mínima en XZ desde el eje transversal a la envolvente de la cabeza se contrasta con el radio de paso de 2,25 mm. Se usa el localizador real de la Mordaza, que puede estar desplazado en la segmentada. El [informe de posiciones](../src/assembly.js) separa ranuras existentes, abiertas y bloqueadas, posiciones de la Mordaza con sus límites y disponibilidad de cada tope con el montaje actual.
- [Secuencia](../src/assembly-geometry.js). Fijar primero el Raíl y retirar Mordaza y topes para acceder de nuevo a los tornillos. Se reserva una herramienta vertical recta de diámetro igual al de la cabeza. La boca máxima tiene radio 3,7 mm y deja en cada cresta sendas franjas laterales de al menos 4,3772 mm hasta el borde superior del perfil. Las verificaciones de sección en Y = ±5 mm comprueban los tramos restantes. Esta medida describe material disponible, sin estimar fuerza ni área real de contacto.
- [Corte y volumen](../src/cuts.js). Desde abajo hasta el asiento se descuenta el pasante. Entre asiento y cresta se descuenta la boca salvo el material que ya faltaba en las ranuras. Se integra un polígono de 128 lados en STL y el segmento circular exacto en STEP. Se verifica el área restante de cada fondo por separado.
- [Proyecto v14](../public/project-v14.schema.json). Reglas `project-3`, catálogo `civil-9`. El grupo `axial` pertenece al Raíl. Su referencia es `floor` o `crest`. Se acepta la lectura de v1–v14 y toda escritura usa v14, incluidas las fichas de colección v1. Se rechazan la duplicación del bloque, otra métrica, una referencia desconocida, la inclusión en la Mordaza y una Y distinta de cero. Los proyectos v13 conservan su propio validador.

## Resultados digitales

Copia de trabajo independiente con instalación desde caché mediante `npm ci --offline --ignore-scripts --no-audit --no-fund`, Node 24.22.1, Windows x64, Intel Core i7-10750H. Pruebas ejecutadas localmente. El flujo de CI incorpora los dos recorridos nuevos. No se ha ejecutado en GitHub.

| Control | Resultado |
|---|---|
| [Reglas](../tests/axial.test.js) y migración | 239 pruebas Node superadas. Se comprobaron los 14 formatos de entrada, rechazo de v15, recuperación de conflictos, bloques independientes, posición simétrica y variaciones de 0,0001 mm junto al límite de borde, tangencia, paso y separación. La comprobación de asiento interrumpido usa una geometría de control deliberadamente inválida. |
| [Trayectorias](../scripts/axial-models.mjs) | 31 proyectos. Se reprodujeron las 12 parejas de 2, 5 y 13 ranuras de P2.0. En 80 posiciones se comprobaron 320 recorridos transversales de Ø4 y Ø4,5 mm en ambos sentidos, con agujeros vacíos y cabezas instaladas. 12 posiciones con interferencia, todas con cabeza alta. Las 84 trayectorias longitudinales de secciones completas cubren las cuatro arquitecturas de Mordaza, tres accionamientos y topes. Se rechazó el útil de control sobredimensionado. |
| [Secciones de STL](../scripts/check_axial.py) | 31 raíles locales y tres descargas con X entre ranuras. Trimesh 5.2.5 y NumPy 1.25.2. Se comprobaron conectividad, orientación, caja, diámetro, 16 radios de asiento, volumen neto y fondos. Mayor diferencia de volumen de 0,004165 mm³, dentro del mayor de 0,001 mm³ y 0,001 % del volumen. En la probeta de cinco ranuras con dos M4, el volumen retirado pasó de 408,45 a 570,86 mm³ al bajar las cabezas. El área mínima del fondo quedó en 75,79 mm² en ambos casos. |
| [Matriz de STEP](../scripts/step-cases.mjs) | 554 sólidos, de ellos 85 nuevos. [OCP](../scripts/check_step.py) comprobó 310 pares. Se añadieron 25 archivos y 21 pares por cada uno de cuatro perfiles. OCP y [Brepkit 4.12.11](../experiments/step/reader/p1-11.cjs) releyeron 654 archivos cada uno. Desviación máxima de volumen de la matriz frente al control de 2,741 × 10⁻⁷ mm³. Diferencia relativa entre lectores inferior a 6,74 × 10⁻¹¹. Los 455 STEP de P1 coinciden al normalizar fecha y contador del traductor. |
| [Navegadores](../scripts/verify-axial.mjs) | 45 recorridos entre Chrome 159.0.8154.113, Edge 159.0.4402.72 y WebKit 27.2, incluidos los seis de retorno a P0 y P1. Previsión ES/EN a 320, 390 y 1440 px, edición, cambio de base, recarga, dos topes en conflicto y recuperación. En cada navegador se cotejaron los seis STL y seis STEP de los ZIP con sus archivos de referencia. Se normalizaron solo los metadatos variables de STEP. |
| Regresión | Placa, Raíl con 64 longitudes y 400 muestras de semilla 8121, 114 cortes, 80 montajes y catálogo de 73 proyectos con 56 rechazos previstos. Pasaron los barridos de orejetas, caras, tubo, tripartida, zonas y controles, incluidos 192 casos de mando y 624 combinaciones. Pasaron los 14 controles Python de mallas e inventario. Blender 2.91 procesó 389 entradas con control positivo y sin intersecciones detectadas. Kiri:Moto reimportó 65 STL. |
| Recursos y distribución | Mediana de edición de 284 ms al reiniciar y 161 ms al reutilizar el proceso. Seis descargas STEP por perfil. Primera y mediana de las cinco siguientes de 2,91 y 2,52 s en escritorio, 5,16 y 4,34 s en el perfil limitado. Picos de memoria privada de Chrome de 636 y 603 MiB. Pasaron los ensayos de cancelación, límite de 1600 páginas WASM y falta de memoria con 1599. Se cotejaron diez recursos CAD, los 120 archivos del ZIP de fuentes y los 59 archivos idénticos entre compilaciones. Privacidad, Ko-fi y dos sesiones locales de Chrome con métricas desactivadas, una con exclusión explícita. |

En la misma ranura la cabeza baja quedó a 1,9472 mm del vástago y a 1,6972 mm de su envolvente de paso. La alta invadió esos volúmenes en 1,05 y 1,30 mm respectivamente. Con dos ranuras ocupadas por cabezas altas, la probeta de Mordaza de 10 mm pierde todas las posiciones de paso. La retirada de material por sí sola dejó pasar ambas envolventes. Los controles se refieren a los sólidos y al catálogo indicados.

Los arranques concurrentes que encontraron ocupados los puertos de orejetas y zonas se repitieron por separado. Se corrigió el ensayo de archivos para usar la identificación de cada pieza del inventario tripartido. Vite avisó del tamaño del módulo principal de 1175,52 kB, 257,23 kB con gzip, y de la externalización de `node:module`. STEP sigue cargándose bajo petición.

## Reproducción

Partir de la [secuencia completa de P2.1b](ETAPA-P2-1b.md#reproducción), incluida la preparación de lectores y copias históricas. Añadir los controles siguientes desde la raíz, después de compilar. Ejecutar por separado los navegadores que comparten puertos.

```powershell
node --test tests/axial.test.js
node experiments/p2-0/photo-review.mjs
npm run verify:axial-models
npm run verify:step-matrix
foreach ($engine in 'chrome','msedge','webkit') {
  $env:RAIL_BROWSER=$engine
  npm run verify:axial
  if ($LASTEXITCODE) { throw $engine }
}
python scripts/check_axial.py chrome msedge webkit
node scripts/verify-import.mjs axial
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/check_intersections.py -- axial
```

Para los dos lectores STEP ejecutar los recorridos habituales de STEP en los tres navegadores y el de Chrome con memoria limitada antes de `python scripts/check_step.py chrome msedge webkit limited` y `node experiments/step/reader/p1-11.cjs chrome msedge webkit limited`. La prueba de publicación utiliza únicamente la vista previa local.

## Límites

Las vistas móviles son simuladas. Quedan por contrastar la herramienta real, las tolerancias, la longitud de los tornillos, la contraparte civil y la fabricación. No se acredita resistencia, ajuste ni compatibilidad universal. Quedan fuera M5 central, avellanados centrales, orejetas ampliadas, nuevos extremos y cambios de la Mordaza. La publicación y Umami siguen pendientes.
