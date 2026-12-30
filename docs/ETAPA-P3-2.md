# P3.2 · Entender la propuesta, corregir y descargar

P3.1 cerrada. Entrega local para revisión en `revision-pre-p3`. Se mantienen la geometría, los límites del catálogo, el formulario y el visor únicos, el guardado en v23 y la publicación de P2. Sin cambios en dependencias de producto ni activación de Umami.

## Qué probar

**Propuesta y archivo.** Abrir un Raíl nuevo de seis ranuras. Elegir pasantes laterales sobre base mínima y abrir **Ver otras propuestas**. La primera alternativa ofrece dos pasantes M4 sobre el eje del Raíl. Recuperar la propuesta anterior, pasar a base ampliada de 60 mm y volver a mínima. La elección lateral sigue ahí y vuelve a explicarse la limitación. Seleccionar la alternativa central cambia el formulario. La pieza aún se descarga lisa.

**Vista temporal.** Con dos pasantes centrales, pulsar **Probar en 3D**. El visor identifica los cortes nuevos y las piezas afectadas. Las descargas quedan en pausa. Escape o **Volver sin añadir** recupera el foco y el documento. **Añadir bloque** incorpora la propuesta y lleva al bloque aplicado. Eliminarlo y repetir con dos avellanados. Ambos repartos tienen dos puntos en X = ±25,019 mm, Y = 0. El resumen y la sección de los archivos permiten distinguirlos.

**Destino.** Cargar el [ejemplo con insertos](ejemplo-p2-6.json). Aislar el cuerpo central. Su fila indica dos insertos M3 y el botón individual descarga esa pieza. El ZIP de la Mordaza mantiene los tres cuerpos. La descarga principal mantiene las cuatro piezas, incluido el Raíl, aunque solo se vea una. El resumen por pieza cuenta puntos de catálogo resueltos, no herramientas de corte ni herrajes para comprar. Un cierre compartido se identifica en las piezas que atraviesa.

**Corregir sin cambiar la opción.** Seleccionar un extremo derecho con tope, dejar el resalte en `1,` y elegir **Sin extremo**. Consultar el error abre el valor inactivo. Cancelar devuelve el foco y conserva el texto incompleto. Corregir el valor requiere confirmarlo y deja el extremo desactivado. Se repite con una anchura vacía al pasar a base mínima y con el crecimiento negativo de una base asimétrica. En el [ejemplo de altura](p3-0/ajuste.json), cambiar de 18 a 16 mm y volver a la pestaña Raíl. Consultar el error lleva a la altura de la Mordaza y mantiene el JSON. Corregir a 18 mm retira la asociación al mensaje y permite descargar.

## Decisiones de interfaz y alcance

- [Alternativas](../src/proposal-options.js) bajo demanda. Se muestran hasta tres opciones comprobadas con la misma función de disponibilidad y con el conjunto completo. Se priorizan la métrica y cantidad solicitadas. Si no se encuentra ninguna para esa cantidad, se intenta un punto. Cada botón identifica su operación y cantidad antes de cambiar la propuesta. Es una búsqueda acotada. Los resultados no acreditan equivalencia funcional entre tipos de fijación.
- [Resumen](../src/download-summary.js) por destino físico usando los cortes resueltos y la división de caras del motor. El [selector](../src/fixing-picker.js) y la [navegación](../src/edit-navigation.js) mantienen separadas la propuesta y las piezas aplicadas. El resumen general corresponde al archivo completo. Los botones de pieza y grupo tienen sus propias descripciones. Durante un conflicto se indica el bloqueo del CAD.
- [Corrección](../src/editor.js) con el valor guardado de la opción inactiva, sin sustituir el valor por la anchura derivada de la base mínima. Se comprueba la sintaxis decimal antes de guardar. Al activar la opción se vuelven a aplicar los límites geométricos correspondientes. El ensayo histórico que exigía reactivar el tope al consultar el error ahora verifica que la activación es explícita.

## Comprobaciones ejecutadas

| Alcance | Resultado |
| --- | --- |
| Construcción y modelo | Vite completó la compilación con su aviso de fragmentos de más de 500 kB. 314 pruebas superadas y ninguna omitida, incluidas [cinco nuevas](../tests/p3-2.test.js) |
| UI-01, UI-03, UI-04 y AC-04 a AC-10 | [Matriz de P3.2](../scripts/verify-p3-2.mjs) en Chrome 159 y WebKit 27.2, ES y EN. 12 perfiles en 320, 390 y 1440 px, más cuatro de ampliación. Propuesta, restauración, base, pieza lisa, cancelación, aplicación, recuperación de errores, aislamiento y descarga |
| Teclado, tacto y ampliación | Intro, Tab y Escape, foco al cancelar y aplicar, activaciones táctiles emuladas a 320 y 390 px. Chrome al 200 % mediante perfil temporal con área útil de 712 × 452 px CSS. WebKit con área equivalente de 720 × 500 y densidad 2. Sin desbordamiento horizontal en los estados comprobados |
| Lectura y semántica | Guidepup Virtual Screen Reader recorrió la vista temporal, el resumen, el diálogo y los campos de la Mordaza en ambos motores e idiomas a 1440 px. Reconoció la acción de cancelar y el texto de altura asociado al campo inválido. axe-core no detectó infracciones en los controles examinados con las reglas seleccionadas de WCAG 2 A/AA y 2.1 A/AA |
| AC-11 | [Reimportación independiente](../scripts/check_p3_2.py) de 12 parejas STL y STEP, 52 posiciones de material o vacío, 12 parejas de cuerpos sin solapamiento volumétrico detectado. Malla cerrada, sólido válido, cotas y posición. Pieza central, ZIP de Mordaza y ZIP general cotejados en ambos motores |
| AC-06 a AC-09 y AC-14 | Regresión de [P3.1](ETAPA-P3-1.md) en los 12 perfiles, incluidos los dos órdenes de reparación y guardado sin red tras cargar los recursos. Otras 16 parejas STL y STEP, 116 posiciones y 8 parejas de cuerpos |
| AC-12 y AC-13 | 21 ejemplos, 10 entradas de colección, límites de archivo, conservación del proyecto ante JSON inválido, revisión de solicitudes y almacenamiento. Pruebas de privacidad con destinos interceptados y un identificador ficticio en compilaciones aisladas. Sin transmisión de diseños |
| Regresión de navegador | Revisión previa, editor, familias, tripartida, segmentación, inspección, motor CAD y archivos en ambos navegadores. Inventario y privacidad en Chrome. Interrupción y reintento de WASM, pérdida y recuperación de WebGL en Chrome, fallo y cancelación de STEP conservando STL y JSON |
| [Incidencia C](SEGUIMIENTO-P3.md) | Se reproduce el rechazo del STEP en ambos motores. La protección evita entregar ese archivo y se conservan idénticos el STL y el JSON. Sigue abierta. No se repitieron los 1.335 intentos históricos |

En las comprobaciones geométricas la tolerancia de caja por extremo fue de 0,0001 mm y los límites relativos de volumen de 10⁻⁵ en STEP y 10⁻³ en STL. En el contraste de archivos por alcance se comparó el STL byte a byte. En STEP se normalizaron exclusivamente la marca de tiempo y el ordinal de producto de OCCT. Se comprobó la diferencia entre pasante y avellanado también a 3,5 mm del eje y Z = −3,6 mm. Los ensayos de archivo específicos de P3.2 usan el perfil de 1440 px en español de cada navegador.

**Límites.** Se usaron automatización y un lector virtual. Las pruebas alternan el teclado con acciones del controlador sobre campos y archivos. No se ha evaluado una sesión completa con lector nativo de escritorio, tableta o teléfono físico ni la autonomía de participantes. La revisión de accesibilidad se circunscribe a los estados y elementos probados. Quedan fuera fabricación, certificación y despliegue.

## Repetición local

Desde la raíz, con Node 24, Chrome, WebKit de Playwright y el entorno de verificación Python con OCP, numpy y trimesh. Los paquetes de lectura y auditoría se instalan de forma aislada bajo `artifacts/p3-2/reader`. No se incorporan al sitio.

```powershell
$env:VITE_PICATINNY_UMAMI_ID = ''
$env:PROFILE = ''
$env:P31_OUT = 'artifacts/p3-2/regression'
New-Item -ItemType Directory -Force $env:P31_OUT | Out-Null
npm install --prefix artifacts/p3-2/reader --no-audit --no-fund --ignore-scripts @guidepup/virtual-screen-reader@0.36.0 esbuild@0.25.12 axe-core@4.10.3
npm test
npm run build
foreach ($engine in 'chrome','webkit') {
  $env:RAIL_BROWSER = $engine
  foreach ($suite in 'p3-2','p3-1','review','refactor','step','inspection','browser','families','tripart','zones') {
    node "scripts/verify-$suite.mjs"
    if ($LASTEXITCODE) { throw "$suite $engine" }
  }
}
node --expose-gc scripts/verify-inventory.mjs
node scripts/verify-privacy.mjs
node scripts/check-p3-1-archive.mjs
python scripts/check_p3_1.py
python scripts/check_p3_2.py
$env:P3_DIST="$PWD/dist"
(Get-Content scripts/verify-p3-0-step.mjs -Raw).Replace("writeFile(root+engine","writeFile('artifacts/p3-2/'+engine").Replace("from './download-pacing.mjs'","from './scripts/download-pacing.mjs'") | node --input-type=module - *> artifacts/p3-2/C.log
```

El ensayo de inventario se repitió con `--expose-gc` porque su medición de memoria requiere `global.gc`. Los mensajes de red de las pruebas de fallo inducido se conservan en los registros. Las pruebas de P3.1 admiten ahora una carpeta de salida específica para conservar las evidencias anteriores.
