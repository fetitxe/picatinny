# Arquitectura y publicación

## Del formulario al archivo

1. [El editor](../src/editor.js) conserva el borrador, la selección y la revisión. Los componentes de edición de fijaciones comparten comportamiento. El idioma, la selección y la cámara pertenecen a la interfaz.
2. [Raíl](../src/rail.js), [Mordaza y conjunto](../src/assembly.js) y [fijaciones](../src/fixings.js) resuelven medidas y reservas. El [catálogo](../src/fixing-catalog.js) define familias. Las reglas de [operaciones](../src/operations.js) separan el ajuste y el acabado. Cada regeneración se confirma y sustituye un bloque completo solo si se puede resolver.
3. [El controlador](../src/runner.js) invalida la revisión anterior y gestiona cancelación y tiempo límite. [El worker](../src/geometry.worker.js) usa Manifold con WebAssembly y entrega mallas por pieza. [La validación de malla](../src/mesh.js) ocurre antes de habilitar los archivos.
4. [El inventario](../src/inventory.js) se deriva de la definición resuelta. Cada pieza tiene un ID estable, componente propietario, función, lado, origen nominal en mm, clave de traducción, color, cabecera y nombre de archivo. El worker, el controlador y [la exportación](../src/exports.js) comprueban la lista ordenada de IDs y los límites. [El visor](../src/viewer.js) comparte una escena entre pestañas. Los vértices ya contienen el desplazamiento nominal. El encuadre y la ocultación solo modifican la vista. El [panel](../src/parts-panel.js) aísla por propietario. El [ZIP](../src/zip.js) reserva el tamaño completo y escribe cada STL directamente en su posición final. Consulte [límites y ensayos P1-A](ETAPA-P1-0.md).
5. [El archivo de proyecto](../src/project.js) distingue la estructura de un borrador de su validez geométrica. Los esquemas v1 a v4 se precompilan con Ajv antes de compilar o probar. Los lectores v5 y v6 validan su cabecera y las peticiones, y delegan la lectura del soporte en su versión de origen. Ajv contrasta también los esquemas públicos v5, v6 y de colección en las pruebas. Al cambiar una regla que altere la reproducción de un proyecto, conservar la interpretación anterior o exigir una actualización explícita y probar archivos de cada revisión.

En P1.2 el [control de inspección](../src/inspection.js) conserva modo, distancia, eje, coordenada y sentido fuera del borrador. El visor desplaza cada mitad según su lado en el inventario o recorta caras y aristas con el plano trasladado al mismo centro de la escena. La [sección](../src/section.js) sigue las aristas de la malla indexada, distingue el material de los huecos por la orientación de los contornos y triangula cada región. Las superficies y contornos temporales se liberan al cambiar de plano, ocultar una pieza o abandonar el corte. La selección descarta los impactos recortados y admite las caras de sección. Una revisión nueva vuelve al montaje. Véase [P1-C](ETAPA-P1-2.md).

En P1.3 el [diálogo de biblioteca](../src/library-dialog.js) separa las fichas personales, sus cambios pendientes y la lectura en curso del proyecto abierto. El [formato de colección](../src/library.js) valida todas las entradas mediante el lector de proyectos y comprueba el tamaño de la salida antes de sustituir la colección. Solo al abrir una copia se resuelve su definición y se solicita la geometría al worker. El [paso de preparación](../scripts/compile-schema.mjs) incorpora las cuatro definiciones públicas al módulo del editor. La galería carga las miniaturas estáticas al abrirse. Los títulos y las etiquetas se muestran como texto y se excluyen de la URL, el almacenamiento y las métricas. Véase [P1-D](ETAPA-P1-3.md).

En P1.4 el [catálogo de auxiliares](../src/auxiliary.js) conserva el lado solicitado incluso si desaparece el Raíl. El resolvedor sitúa primero la Mordaza y comprueba después la ranura, el recorrido y los accesos del tope. [La generación](../src/assembly-geometry.js) extruye la sección y verifica el barrido con el sólido del Raíl aún disponible. El formato v5 envuelve el soporte sin cambiar su acabado. Véase [P1-E](ETAPA-P1-4.md).

En P1.5 [las orejetas](../src/lugs.js) se resuelven como intervalos disjuntos por lado, con una salida común por lado. [El editor de orejetas](../src/lug-editor.js) registra los centros en X y la [distribución de fijaciones](../src/fixings.js) contrasta la reserva completa con esos intervalos. La planta, la generación y el control volumétrico comparten el contorno resuelto. La base sigue perteneciendo a un único sólido de Raíl. Véase [P1-F](ETAPA-P1-5.md).

La placa de ensayo se mantiene fuera de la página publicada. El proyecto no importa módulos de Killflash en ejecución. La generación de tornillería queda fuera de esta versión.

## Red y privacidad

GitHub Pages sirve recursos estáticos y puede registrar datos de conexión según su [documentación](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages). Los diseños se leen en memoria. Las descargas usan URL de objetos temporales. La preferencia opcional de idioma usa `picatinny.language`. El editor funciona sin almacenamiento local disponible.

[El módulo de métricas](../src/metrics.js) emplea la [API de envío de Umami](https://docs.umami.is/docs/api/sending-stats) con solicitudes explícitas a una única dirección HTTPS, sin cargar un script de terceros. Cada envío vuelve a comprobar el origen, la ruta, el identificador, Do Not Track, Global Privacy Control y la opción `?analytics=off`. Se excluyen otros sitios del dominio, copias, desarrollo y el ID de Killflash. El navegador puede transmitir metadatos de conexión, incluida la IP. Se omiten credenciales y referente.

| Evento | Información adicional permitida |
|---|---|
| Visita | Idioma ES/EN, identificador público del sitio, título, dominio y ruta fijos |
| Primera generación y posteriores | Raíl, Mordaza o conjunto. Una vez por revisión en memoria |
| Inicio de descarga | Componente y formato JSON, STL o ZIP. No implica escritura completada |
| Fallo | Componente y categoría de validación, motor, visor, importación o exportación. Una vez por combinación en cada carga |

No se envían medidas, configuraciones, fragmentos, nombres de archivo, diagnósticos ni identificadores individuales. Los cambios de idioma, encuadre y repintado no generan eventos de cálculo. La métrica es opcional, sin cola de reintentos. El enlace de Ko-fi abre otra pestaña sin acceso a la página de origen.

## Operación en GitHub

- [Check Picatinny](../.github/workflows/check.yml) comprueba cambios en main y propuestas de integración. Usa Node 24, instalación bloqueada, pruebas, barridos geométricos, compilación y pruebas de tráfico, inventario, inspección, biblioteca, auxiliares y orejetas con Chrome. La publicación se ejecuta por separado.
- En **Settings → Pages**, usar GitHub Actions. En **Settings → General**, mantener la función de patrocinio vinculada a [FUNDING.yml](../.github/FUNDING.yml).
- Para habilitar métricas, crear un sitio independiente Picatinny en Umami para `fetitxe.github.io`. Registrar **solo el ID público** en **Settings → Secrets and variables → Actions → Variables**, nombre `PICATINNY_UMAMI_ID`. El flujo lo pasa a Vite como `VITE_PICATINNY_UMAMI_ID` en la compilación de producción. Sin variable, se publican las métricas desactivadas. Para desactivarlas de nuevo, retirar la variable y volver a publicar. No se requieren tokens de Umami.
- Tras las pruebas de la [etapa 6](ETAPA-6.md), ejecutar manualmente [Publish Picatinny](../.github/workflows/pages.yml) en main. El trabajo de compilación repite las pruebas y empaqueta únicamente `dist/`. El trabajo de despliegue tiene los permisos de Pages e identidad. Una modificación en main por sí sola no cambia la web.
- Comprobar la [página pública](https://fetitxe.github.io/picatinny/) en sesión limpia y ejecutar `npm run verify:live` tras generar la muestra local de Chrome. Este control corta la conexión con Umami. Para validar recepción real con ID de producción, comprobar por separado una visita normal y la aparición del evento en el panel propio.
- Para revertir una publicación, recuperar la versión verificada mediante un cambio revisado en main, repetir las pruebas y ejecutar otra vez el flujo manual. Conservar los archivos de usuario y sus versiones.

Referencias de mantenimiento de GitHub para [despliegues de Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) y [patrocinio](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/displaying-a-sponsor-button-in-your-repository).
