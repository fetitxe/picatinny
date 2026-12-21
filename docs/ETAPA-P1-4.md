# P1.4 · Componentes auxiliares · Picatinny 0.10.0

Desarrollo local sobre P1.3, revisión `7488e13`. Alcance del documento maestro §6, R-03, UI-02, V-01 a V-04 y E-01 a E-03. Aceptación digital P1-E para soportes civiles de fotografía y observación. **Sin ensayo físico.** La página publicada sigue en P0 y Umami queda pendiente.

## Primer componente y montaje acordado

El catálogo incorpora un **tope deslizante** de tamaño fijo. Se elige el lado. El Raíl debe tener **Sin extremo** en ese lado. La ranura exterior determina su posición incluso si sobra material por haber elegido la longitud en vez del número de ranuras. Las tres terminaciones anteriores permanecen intactas.

1. Deja libre la entrada del lado elegido. Desliza la pieza sin tornillo desde el exterior hasta enfrentar el orificio con la primera ranura desde ese lado.
2. Introduce el tornillo transversal M4 × 30 desde −Y. Coloca la tuerca exterior M4 en +Y. Ambos herrajes son referencias de espacio y quedan fuera del STL.
3. Para extraer el tope, retira primero la tuerca y el tornillo. Desliza la pieza hacia fuera por el mismo lado.

Se aprovecha la envolvente del M4 documentada en [Mordaza y conjunto](MORDAZA.md) y el pasante del [catálogo de fijaciones](FIJACIONES.md). El vástago ocupa una única ranura. Esta elección evita añadir un pasador independiente o mecanizar el Raíl. A diferencia del cierre de la Mordaza, la tuerca del tope queda exterior y requiere acceso para sujetarla.

| Magnitud | Valor digital y criterio |
| --- | --- |
| Cuerpo en X, Y, Z | 9,8 × 25,4 × 11 mm. Desde Z = −5,4 hasta +5,6 mm respecto del plano superior. |
| Holgura | 0,3 mm en Z sobre el plano superior y en Y en los flancos. La distancia perpendicular en las pendientes de 45° es aproximadamente 0,212 mm. |
| Paso transversal | Ø4,5 mm, eje a Z = +0,75 mm. El ajuste avanzado de las fijaciones del soporte no modifica el tope. |
| Envolvente exterior | Cabeza Ø7 × 4 mm, tuerca de 7 mm entre caras y 3,2 mm de espesor. Desde Y = −16,7 hasta +17,3 mm con el M4 en posición nominal. El extremo del tornillo sobresale 1,4 mm de la tuerca. |
| Servicio | Reserva lateral para introducir y retirar los herrajes. Los 34 mm corresponden a su anchura nominal montada. Hace falta espacio adicional para maniobrar. Las dimensiones del visor miden solo las piezas exportables. |

El perfil y las ranuras siguen la [referencia del Raíl](RAIL.md). El cuerpo y la holgura son convenciones del generador. El ajuste físico, las herramientas específicas, el recorrido de una cinta fuera de su reserva, la retención y la resistencia requieren comprobaciones independientes. Las pruebas anteriores de ranuras Weaver de la Mordaza no se trasladan a este auxiliar.

## Reglas y conservación del proyecto

- [La resolución](../src/assembly.js) sitúa la Mordaza antes de comprobar los topes. Se reserva una separación numérica de 0,01 mm. Al solaparse en X con la Mordaza aparece un conflicto en el tope. Al solicitar ambos en una sola ranura se señalan ambos. Una petición permanece activa al quitar el Raíl, pasar a **Libre** o elegir **Con tope**.
- [El catálogo](../src/auxiliary.js) comprueba el recorrido longitudinal del cuerpo sin tornillo y la entrada lateral del M4. Las bridas y correas reservan sus pasos verticales. Para las cabezas de fijaciones altas se comprueba la caja de su huella durante el recorrido. Es una reserva conservadora en las esquinas. La regeneración expresa de un bloque de fijaciones del Raíl respeta los accesos reservados y mantiene las demás personalizaciones.
- [El motor](../src/assembly-geometry.js) extruye la sección en YZ, resta el pasante y contrasta el volumen de la malla y del sólido con la integral de la sección y el taladro de 128 lados. El barrido continuo desde el exterior hasta la posición elegida se contrasta con el sólido del Raíl. También se ensayan el paso del vástago y los accesos de cabeza y tuerca. Los límites de la comprobación digital siguen siendo 0,0001 mm para dimensiones y el mayor de 0,001 mm³ o 0,001 % para volumen. El límite de volumen común de las comprobaciones de interferencia con Manifold es 0,0001 mm³.
- Las identidades `stop_left` y `stop_right` son estables. El ZIP del conjunto mantiene el orden Raíl, mitades A y B y topes izquierdo y derecho, omitiendo los ausentes. Hay STL individuales y, con los dos topes, un ZIP de auxiliares. La vista explosionada desplaza los topes en X y las mitades en Y. Ocultar, aislar o seccionar conserva las coordenadas de descarga.
- El primer tope requiere aceptar el formato [v5](../public/project-v5.schema.json). Se conserva el original en memoria. Si ya hay una copia en edición, se mantiene su original y se advierte de cómo descargar también la copia antes de seguir. La propiedad `support` contiene la definición v1 a v4 con sus propias reglas, sin actualizar el acabado. `auxiliaries` guarda una o dos peticiones por tipo y lado. Al retirar la última, se usa el formato del soporte vigente. El límite total sigue en 64 KiB. La [colección v1](../public/library-v1.schema.json) admite v5 y permite filtrar por auxiliares. Las versiones antiguas de la aplicación desconocen v5.
- Un conflicto conserva el JSON representable y bloquea todas las descargas de geometría, incluso para piezas ocultas. Un campo incompleto debe corregirse para poder guardar. No se guarda el diseño en el servidor.

## Prueba P1-E

| Entrada y resultado esperado | Resultado observado |
| --- | --- |
| Raíl inicial de seis ranuras. Añadir cada lado por separado y después ambos en orden inverso. | Dos o tres piezas según petición. Centros en X = −25,019 y +25,019 mm. El STL del Raíl coincide byte por byte con el original. |
| Añadir la Mordaza inicial y conservar su ranura, mitades y cierre. | Cinco piezas. Mordaza en la ranura 3 de 6, X = −5,0038 mm. Ambos STL de la Mordaza y el ZIP del componente coinciden con los del soporte sin topes. |
| Reducir a cuatro ranuras, luego a tres. | A cuatro se bloquea el tope izquierdo. A tres se bloquean ambos. La Mordaza mantiene la posición que resolvería sin auxiliares. Se probó además una longitud de Mordaza de 10,1951, 10,1952 y 10,1953 mm con tres ranuras. Solo la última infringe la separación. |
| Sin Mordaza, una ranura con uno y dos topes. Cambiar de 20,0151 a 20,0152 mm y llegar a 64 ranuras. | Cada lado por separado se genera. Con dos peticiones y una ranura se conservan ambos errores al recargar. Dos ranuras los resuelven. Se verificaron también sobrante y longitud máxima representable. |
| Pasar cada extremo a libre e integrado, retirar y recuperar el Raíl. | Se conserva el lado y se bloquean STL y ZIP. Tras la corrección se recupera el archivo del conjunto. |
| Dos bloques manuales con conflictos de acceso en una base de 64 mm. | Se conservan las bridas y las correas al recargar. Cancelar o agotar el espacio deja intacto el original. Regenerar solo un bloque mantiene el error del otro. Al corregir ambos se obtiene la distribución limpia. |
| Versiones anteriores, copia, biblioteca y archivos inválidos. | Las cuatro definiciones de ejemplo se recuperan sin cambios tras quitar los topes. Se rechazan lados repetidos, tipos desconocidos, campos extra, anidación v5 y versiones futuras. |
| Inspección y exportación. | Misma descarga al aislar, seccionar y volver a abrir. En WebKit se detectó que repintar la etiqueta del botón al perder el foco podía descartar el primer clic. Se corrigió el repintado y se repitió el recorrido con un solo clic. |

### Evidencia local

Los [11 casos específicos](../tests/auxiliary.test.js) forman parte de las **120 pruebas Node superadas**. Los [seis grupos de interacción](../scripts/verify-auxiliary.mjs) pasaron en cada navegador, con perfiles temporales, tráfico externo bloqueado, interfaz ES/EN, teclado, ratón, tacto emulado, 320 y 390 px, conservación del visor y control de almacenamiento.

| Navegador | Primera vista | Añadir Mordaza a Raíl con dos topes |
| --- | ---: | ---: |
| Chrome 158.0.8127.108 | 1 046 ms | 403 ms |
| Edge 159.0.4402.72 | 1 474 ms | 301 ms |
| WebKit 27.2 | 1 698 ms | 628 ms |

Una medida local por navegador, incluida la automatización. En Node 24.22.1 se hicieron cinco calentamientos y 25 generaciones con ZIP del mismo conjunto. El tiempo mediano fue 236 ms y el máximo 343 ms. El heap tras solicitar recolección pasó de 7,31 a 7,43 MiB. Son observaciones de esta ejecución, sin estimación de memoria máxima del dispositivo.

- [Trimesh 5.2.5, NumPy 1.25.2 y zipfile](../scripts/check_auxiliary.py) releyeron 15 STL y 12 ZIP. Se verificaron conectividad por caras, volumen positivo, dimensiones, coordenadas, las dos bocas de cada taladro, ambas secciones extremas, nombres, CRC y coincidencia de bytes. Cada tope tiene 792 triángulos, característica de Euler −2 y volumen teórico teselado de 1 352,884517 mm³. Error lineal máximo observado de 0,00000115 mm y error relativo máximo de volumen de los topes inferior a 0,000000091.
- [Blender 2.91](../scripts/check_intersections.py) detectó el control positivo y no encontró autointersecciones en los cinco STL de Chrome ni cruces entre los topes y las demás piezas. El [importador local](../scripts/verify-import.mjs) releyó ambos topes con 792 caras cada uno. El conjunto ocupa 172 566 bytes en ZIP y contiene 3 430 triángulos.
- La instalación limpia desde caché reprodujo los 25 archivos de distribución por SHA-256. Se repitieron las 120 pruebas, el inventario, la biblioteca y P1-E en Chrome, incluida la relectura independiente. Se mantienen los avisos de Vite sobre el tamaño del módulo principal y la externalización de `node:module` de Manifold.

### Regresión de etapas anteriores

Pasaron los barridos de placa, Raíl, fijaciones, conjunto y catálogo, los 27 grupos de P0 por navegador y el inventario P1-A en Chrome. Entre los tres navegadores se repitieron 28 grupos de inspección P1-C y 22 de biblioteca P1-D, incluida la recuperación de WASM y, en Chrome, de WebGL. Se ensayaron nueve escenarios de privacidad. Las dos variantes con identificador de prueba produjeron 17 eventos interceptados cada una. Las siete restantes dieron cero. Las pruebas de fallo de WASM interrumpen su carga de forma deliberada antes de reintentar.

Por separado se releyeron los 278 STL y 92 ZIP de producto de la regresión, dos placas y las muestras sintéticas de inventario con 12 STL y 5 ZIP. Blender no encontró autointersecciones en las 233 muestras históricas. El lector local importó diez STL de las etapas anteriores.

## Reproducción

Con Node 24, Chrome, Edge y el WebKit de Playwright disponibles, ejecutar desde la raíz en PowerShell. Para las comprobaciones independientes se necesitan los paquetes Python indicados. El ensayo P1-E sirve la compilación en 127.0.0.1, puerto 4207. Los informes, capturas y descargas quedan en `artifacts/p1-4/<navegador>`, fuera del repositorio.

```powershell
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run build
npm run verify:inventory
npm run verify:privacy
foreach ($engine in 'chrome','msedge','webkit') {
  $env:RAIL_BROWSER = $engine
  npm run verify:auxiliary
}
python scripts/check_auxiliary.py chrome msedge webkit
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/check_intersections.py -- auxiliary
node scripts/verify-import.mjs auxiliary
```

El último comando usa la copia local del lector de la [etapa 2](ETAPA-2.md) y verifica su huella antes de cargarla. Para la regresión histórica se conservan los recorridos de [P0](ETAPA-6.md), [inventario](ETAPA-P1-0.md), [inspección](ETAPA-P1-2.md) y [biblioteca](ETAPA-P1-3.md). No se ha ejecutado un despliegue ni se ha iniciado P1.5.
