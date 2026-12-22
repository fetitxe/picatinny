# P2.1b · Familias de fijación y disponibilidad

**Picatinny 0.20.0 · 22 de diciembre de 2026 · Entrega local para revisión.** R-04–05, F-01–05, UI-04 y P2-B. Punto de partida [P2.1a](ETAPA-P2-1a.md), revisión 7cb0565. Referencia digital de P1 e9c34af. Se conserva el catálogo dimensional civil y el alcance del editor.

## Recorrido de aceptación

1. Crea un Raíl y elige **Tornillería → Pasantes**. En la base mínima se explica la necesidad de alas. Al elegir **Ampliada**, el ancho de 26 mm queda intacto. Pulsa **Revisar medida**. El campo recibe el foco y el editor indica el mínimo para la selección.
2. Prueba doce ranuras, 60 mm de anchura y 9 mm de espesor. Añade dos bloques de dos pasantes M4. En el segundo, pulsa **Editar centros** y copia las coordenadas del primer P1. El plano y el diagnóstico distinguen las dos reservas. La geometría queda bloqueada y se puede descargar el borrador JSON.
3. Sube el segundo bloque. Pasa a mínima y comprueba que las posiciones personalizadas siguen disponibles. Abre el borrador anterior y cancela la regeneración. Confírmala después y comprueba que solo cambia el grupo elegido. Al quitarlo, el otro conserva sus parámetros.
4. Prueba en el grupo restante **Cabezas cilíndricas → AMPS → 90°**. Añade dos pasos de cinta, uno por preajuste. En el de correa, reduce el lado largo a 4 mm y selecciona Bridas. El diagnóstico debe señalar ese lado sin cambiar su medida. Recupera el preajuste de correa, guarda y compara el STL tras recargar.
5. En una Mordaza con dos rebajes del mismo tipo, comprueba los avisos de cara al cambiar de arquitectura. Una reasignación pendiente pertenece a un punto concreto de un bloque. Reordenar la lista o regenerar el otro bloque conserva la petición.
6. Prueba un Raíl de una ranura con anchura de 36 mm. Tras dos pasantes M4, vuelve a solicitar el mismo bloque. **Añadir para editar** permite crear el bloque vacío si la búsqueda libre no encuentra el reparto completo. **Añadir punto** permite resolverlo manualmente. El editor seguirá bloqueando la exportación mientras haya errores.

## Decisiones de implementación

| Selección | Comportamiento |
|---|---|
| Tornillería | Las opciones circulares son pasante, avellanado, alojamiento de cabeza cilíndrica, tuerca lateral e inserto ciego. Admiten métrica, cantidad o patrón AMPS con cuatro centros y giro de 0° o 90°. Los oblongos conservan su propio recorrido y orientación. Las reservas se calculan para cada variante. |
| Paso de cinta | Un solo corte rectangular. T50R parte de 5,2 × 1,8 mm y conserva sus mínimos específicos. La correa parte de 13 × 2 mm. Al cambiar una referencia en un bloque existente se conservan las dimensiones editadas. |
| Alojamientos de cara | El adhesivo conserva su fondo. Se ofrecen también imán y preparación ARRI para mecanizado. Se comprueba la cara inferior del Raíl o la superior de la Mordaza. |
| Disponibilidad | El [selector](../src/fixing-picker.js) permite explorar las opciones. El botón de alta se desactiva con motivo cuando falta material, hay datos incompletos o un patrón fijo está ocupado. Si falta una cota, se indica el primer ajuste necesario. Cumplir una cota puede revelar otra condición. Se comprueban alcance lateral, largo útil, espesor, caras, zonas, tubo y reservas del conjunto. |
| Edición | El alta con reparto utiliza la propuesta completa del [planificador del conjunto](../src/assembly.js). La [regla de disponibilidad](../src/availability.js) distingue una búsqueda acotada fallida de una incompatibilidad conocida. Los parámetros de un bloque existente siguen editables. Los repartos automáticos pueden recalcularse al cambiar el soporte. Las posiciones personalizadas solo se sustituyen al confirmar la regeneración de su bloque. |

La prueba geométrica del patrón se refiere a distancias, ocupación y acceso en el modelo. El asiento de un tornillo o la contraparte comercial requieren comprobación propia. En todos los casos se mantienen las convenciones de [fijaciones](FIJACIONES.md), [catálogo](CATALOGO.md) y [alojamientos](FIJACIONES-DE-CARA.md).

## Archivos

La [definición v13](../public/project-v13.schema.json) distingue la identidad del bloque, la operación, el patrón opcional y el preajuste. El esquema v12 identificaba un bloque por su tipo y no podía expresar dos bloques idénticos. Se usa la revisión de reglas `project-2` y se conserva `civil-9`. La [colección](../public/library-v1.schema.json) mantiene v1.

- El [lector](../src/project.js) valida v1–v12 y convierte en memoria cada bloque histórico con su clave de origen. Bridas y Correas se convierten en dos bloques de tipo `band`. AMPS se convierte en `holes` con `pattern` igual a `amps`. Las fichas integradas y todas las descargas se escriben en v13.
- El componente, el identificador de bloque y el identificador de punto forman la referencia completa. Por ejemplo, `rail / holes / p1` y `rail / holes-2 / p1` pueden coexistir. La variante, el giro, la posición en la lista y el texto traducido son independientes de la clave. Los avisos de cara utilizan el mismo criterio.
- Se mantienen doce bloques por componente, de uno a ocho puntos solicitados por bloque libre y hasta dieciséis registros con bajas. Los proyectos admiten 64 KiB. Las colecciones admiten cien entradas y 1 MiB. Se valida el tamaño convertido antes de sustituir el estado. Se ensayaron 192 referencias pendientes y el rechazo de identificadores duplicados o ajenos.
- **Conserva los archivos originales para volver a usar P1 o P2.1a.** Esas versiones leen hasta v11 y v12 respectivamente. Revertir el sitio conserva los archivos descargados en su propia versión.

## Pruebas ejecutadas

Se usó una copia limpia de los archivos de trabajo, instalación desde caché con bloqueo de versiones y validadores generados de nuevo. Windows x64, Node 24.22.1, Vite 8.4.4 y Playwright 1.66.1. Evidencias locales en `artifacts/p2-1b/`, excluidas del sitio.

| Control | Resultado |
|---|---|
| Node, compilación y archivos | 233 de 233 en 11,82 s sin omisiones. Se migraron los 17 casos de P2-A y tres de P2.1a, con 16 huellas de exportación y cuatro borradores en conflicto. La colección mixta conservó el orden y las referencias. Se probaron v1–v13 juntas, rechazo de v14, errores tardíos y tamaños límite. |
| [Disponibilidad y edición](../tests/families.test.js) | Las 60 combinaciones originales conservaron sus diagnósticos. Se generaron las válidas. De doce variantes hubo un reparto automático en la base mínima, siete en orejetas, ninguno en asiento mínimo, doce en la ampliada de 104 mm y once en la misma con tubo. Son resultados de esas cotas. Se comprobaron también la contraparte, ambos lados, topes, montaje, zonas, caras pendientes y orejetas desplazadas sin cambiar la anchura total. |
| [Equivalencia P2-A](../tests/fixtures/p2-a-geometry.json) | Coincidieron identificadores y huellas de los ocho ejemplos de P1. Se repitieron los siete controles del centro de la Mordaza tripartida. El imán y la cinta adhesiva afectan solo al cuerpo central en esas muestras. Se conservaron los cinco diagnósticos restantes. |
| Raíl, fijaciones y conjunto | Placa inicial, 64 longitudes, 400 muestras con semilla 8121, 114 cortes y 80 casos de montaje. El [catálogo](../scripts/verify-catalog.mjs) amplió el control a 73 proyectos, 114 STL y 41 ZIP con 56 rechazos previstos. Se probaron las cinco variantes circulares en AMPS y bloques repetidos en ambos componentes. |
| Barridos P1.5–P1.10 | Pasaron las parejas de orejetas y alojamientos, 126 asientos de tubo, 150 secciones tripartidas, 160 variantes de zonas, 192 casos de mando y 624 combinaciones con fijaciones. Se mantuvo la huella del conjunto de siete piezas. |
| Navegadores | Doce recorridos en cada uno de Chrome 159.0.8154.113, Edge 159.0.4402.72 y WebKit 27.2. El [recorrido de familias](../scripts/verify-families.mjs) comprobó ES/EN a 320, 390 y 1440 px, campos y foco, nombres repetidos, reordenación, corrección manual, cancelación, restauración y STL idéntico tras recarga. Pasaron los recorridos afectados tras el último ajuste del selector. Los arranques bloqueados por puertos ocupados se repitieron por separado. Edge se ejecutó en perfiles temporales fuera del entorno restringido. |
| Lectura de mallas | Pasaron los trece controles Python de mallas e inventario, con Trimesh 5.2.5 y NumPy 1.25.2. El [lector del catálogo](../scripts/check_catalog.py) comprobó 76 proyectos, 123 STL y 44 ZIP incluyendo las descargas de los tres navegadores. Desviación lineal máxima del catálogo inferior a 0,0000013 mm. Blender 2.91 procesó 358 entradas en doce lotes, con controles positivos y sin intersecciones detectadas. Kiri:Moto reimportó 64 STL sin red. |
| STEP | [OCP](../scripts/check_step.py) y [Brepkit 4.12.11](../experiments/step/reader/p1-11.cjs) releyeron 469 archivos de la matriz y 25 en cada uno de cuatro perfiles, 569 por lector. Se comprobaron 160 pares de la matriz y 21 por perfil. Desviación máxima de volumen de la matriz frente al control de 2,741 × 10⁻⁷ mm³. Diferencia relativa entre lectores inferior a 6,74 × 10⁻¹¹. Los 455 STEP de P1 coincidieron tras neutralizar únicamente la fecha y el contador del traductor. |
| Recursos | Medianas de 285 ms con reinicio y 121 ms reutilizando el proceso de cálculo. La serie aislada de seis exportaciones STEP por perfil midió 2,18 s la primera y 2,05 s de mediana en las cinco siguientes en escritorio. En el perfil limitado, 4,43 y 4,12 s. Picos de memoria privada de Chrome de 635 y 593 MiB. Se comprobaron cancelación, 1600 páginas WASM y falta de memoria con 1599, manteniendo STL y JSON. |
| Privacidad y distribución local | Matriz de privacidad con eventos de prueba interceptados y sesión de Chrome sin red tras la carga inicial. Verificados diez recursos CAD en caché, 118 archivos del ZIP de fuentes y los 58 archivos idénticos entre compilaciones. Seis recorridos de actualización y retorno desde P0 y P1. Dos sesiones Chrome locales bajo /picatinny/ con métricas desactivadas, una con la opción explícita de exclusión. Vite avisó del tamaño del módulo principal de 1083 kB, 246 kB comprimido. STEP se mantiene bajo petición. |

## Reproducción

Partir de la [secuencia limpia de P2.1a](ETAPA-P2-1a.md#reproducción) y los lectores de [P1.11](ETAPA-P1-11.md) y [P1.12](ETAPA-P1-12.md). Mantener las métricas desactivadas. Ejecutar cada navegador por separado porque comparten puertos.

```powershell
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run build
foreach ($suite in 'plate','rail','fixings','assembly','catalog','privacy','inventory','step-matrix') {
  npm run "verify:$suite"
  if ($LASTEXITCODE) { throw $suite }
}
python scripts/distribute-cad.py
foreach ($engine in 'chrome','msedge','webkit') {
  $env:RAIL_BROWSER=$engine
  foreach ($suite in 'browser','families','library','inspection','auxiliary','lugs','faces','tube','tripart','zones','controls','step') {
    npm run "verify:$suite"
    if ($LASTEXITCODE) { throw "$engine $suite" }
  }
  npm run verify:release
  npm run verify:release -- --p1
}
```

Para los dos ensayos de retorno se requieren las compilaciones de P0 y P1 indicadas en P2.1a. Repetir los barridos, los dos perfiles de memoria, los lectores y la vista previa local de esa misma secuencia. Para cotejar STEP, usar los nombres de la matriz de P1 y la función `normalized` de `scripts/check_step.py`. Los datos históricos del ensayo de contratos se incluyen como muestras de prueba para poder repetirlo con el lector vigente.

## Límites

Las pruebas son digitales y las vistas móviles son simuladas. Quedan pendientes fabricación, ajuste y verificación física. No se certifican resistencia ni compatibilidad universal. La perforación central del Raíl pertenece a P2.1c. Las orejetas sobre base ampliada, los nuevos extremos y los cambios de cierre o cuerpo central de la Mordaza siguen en sus propias etapas. Sin publicación ni activación de Umami.
