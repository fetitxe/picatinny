# P1.11 · Exportación CAD por pieza y por grupo

**P1-L · 0.17.0 local · 22 de diciembre de 2026.** Revisión de partida `76d1df5`. Alcance aprobado para E-01 a E-03 y PR-08. La verificación cubre la geometría digital del sistema civil. Sin ensayo físico.

## Uso

1. Abre un proyecto o prueba el [ejemplo con fijaciones](../public/example-project.json). Espera a que se valide la geometría. **STL** sigue siendo el formato inicial.
2. Elige **STEP** junto a la descarga. El botón principal abarca todo el proyecto. El panel de piezas permite descargar una pieza concreta o un grupo de varias piezas. El selector afecta a ambos sitios y se restablece al recargar la página.
3. En una descarga de varias piezas se obtiene un ZIP. Descomprímelo e importa los STEP en el mismo sistema de coordenadas, con el centrado automático desactivado. Cada archivo contiene un único sólido en milímetros. El recorrido del accionamiento y la separación de la vista explosionada desaparecen al exportar. Las piezas ocultas permanecen en su sitio.
4. Si necesitas cambiar una medida, guarda también el JSON. El STEP intercambia la forma final. El historial paramétrico permanece en Picatinny. El formato elegido y el progreso de descarga son temporales y los proyectos conservan su versión v1 a v11.

En el [ejemplo de siete piezas](../scripts/step-cases.mjs), el Raíl tiene doce ranuras, la contraparte de tubo se sitúa en X = −22 mm y la Mordaza tripartida tiene tres zonas y leva. Incluye dos topes. El ZIP de Raíl contiene dos archivos, el de Mordaza tres y el de Componentes auxiliares dos. Se excluyen tornillería, mandos comerciales, arandelas, tubo y volúmenes de referencia.

## Matriz de cobertura

La [matriz reproducible](../scripts/step-matrix.mjs) contiene **205 proyectos completos con 316 sólidos**, más 128 exportaciones individuales de topes. Se releen los 444 STEP y otros 100 procedentes de descargas en navegador. Las repeticiones comprueban estabilidad y conservan la misma identidad geométrica. Estas cifras incluyen archivos repetidos.

| Familia | Comprobación realizada | Resultado |
|---|---|---|
| Raíl | Base mínima, ampliada y con orejetas. Extremos libres e integrados, AMPS, chaflanes y cuerpo de 64 ranuras. Cuatro ejemplos públicos. | Un sólido por Raíl. Fondo en Z = −2,9972 mm en los centros de ranura. |
| Mordaza | Bipartida y tripartida, continuas y segmentadas. Las cuatro con M4 original, pomo y leva. División desplazada y ejemplo de seis zonas. | Dos o tres sólidos según división. Eje de cierre en su posición nominal, incluidos los canales abiertos. |
| Fijaciones | AMPS, pasantes, bridas, oblongos, avellanados, alojamientos cilíndricos, tuercas laterales, insertos, correas, cinta, imanes y preparación ARRI. | Cada familia en ambos soportes y las 66 parejas en cada uno. Se midieron cilindros, conos, extremos de oblongos y radios del patrón. |
| Variaciones | M3 y M5 donde procede, ajuste total −0,20 y +0,40 mm, giro de 90°, oblongos con recorrido de 0,01 y 100 mm. | Lectura válida. Los ensayos incluyen orejetas con tuerca y correa, y base curva con imán y contraparte. |
| Tubo y contraparte | Asientos opuestos, dos pasantes y caso de diámetro 15 mm con cuerda 14,9999 mm. | Cilindros coaxiales, sin penetración entre piezas. Contraparte separada. |
| Componentes auxiliares | Tope izquierdo y derecho por separado en cada Raíl de 1 a 64 ranuras. Ambos juntos en el proyecto de siete piezas. | 128 posiciones individuales releídas, más el conjunto. |
| Inspección y archivos | ZIP principal, los tres ZIP por grupo y piezas sueltas. Se oculta el lateral con el mando a 45°, se separan las piezas, se corta la vista y se aísla el cuerpo central. | Mismo contenido geométrico. Nombres, orden, CRC y posiciones conservados. |

Las parejas se probaron en un Raíl de diez ranuras con base de 84 × 20 mm y en una Mordaza bipartida de 180 × 76 × 27 mm. Los cruces de arquitectura y accionamiento se cubrieron aparte. El muestreo deja fuera el producto cartesiano de todas las medidas, posiciones manuales y accesorios comerciales.

## Construcción y controles

[El generador CAD](../src/step-shapes.js) recibe la definición resuelta y el inventario nominal. Comparte las secciones y la secuencia de cortes con el generador de mallas. Construye prismas, cilindros, arcos y superficies de revolución. [El escritor](../src/step-kernel.js) utiliza [STEPControl_Writer](https://dev.opencascade.org/doc/refman/html/class_s_t_e_p_control___writer.html) en modo de sólido B-rep. Las entregas releídas declaran el esquema AUTOMOTIVE_DESIGN y longitud en milímetros.

- Antes de descargar se verifican validez topológica, sólido único, caja envolvente, volumen, unidad, una envolvente cerrada y final del archivo. Cada STEP conserva su nombre estable, por ejemplo `picatinny_clamp_center_mm.step`. El ZIP completo se llama `picatinny_assembly_step_mm.zip`.
- El volumen de control usa círculos, el segmento circular exacto del asiento y el primer momento del paso transversal. El volumen que aparece en el visor corresponde a la discretización STL. Se mantienen los [umbrales digitales previos](ETAPA-P1-1.md) de 0,0001 mm para cotas y el mayor de 0,001 mm³ o 0,001 % para volumen analítico. La segunda lectura admite 0,1 % para volumen con deflexión de 0,0005 mm.
- [OCP 7.9.3.1.1](../scripts/check_step.py), proceso nativo de la misma familia OCCT que el escritor, comprobó unidad declarada, una raíz, un sólido válido con envolvente cerrada, Euler frente a la malla, cotas, ejes, radios, ángulos, volumen y secciones en las ranuras. Las referencias salen de las operaciones resueltas y de las fórmulas de control. El mayor error absoluto de volumen de la matriz fue inferior a 0,00000028 mm³.
- [Brepkit 4.12.11](../experiments/step/reader/p1-11.cjs), núcleo Rust independiente, comprobó los mismos bytes por SHA-256, importación única, validez, caras, caja, ejes, radios, conos y volumen. El error relativo máximo frente a la lectura nativa fue inferior a 0,000000000068. Ambos lectores quedan separados de la aplicación.
- Se calcularon intersecciones y distancias en 135 pares de la matriz y 21 pares por descarga completa de cada perfil de navegador. Ninguna intersección produjo un sólido. En la muestra completa el Raíl toca las tres piezas de la Mordaza y la distancia mínima a cada tope es 0,212132 mm en el flanco inclinado.
- En la primera relectura, OCP en modo exacto detectó una cara cilíndrica de orientación inválida en ambos topes. Se cambió el origen angular de la parametrización del cilindro para apartar la costura de los extremos del recorte. El radio, el eje y las tolerancias se mantuvieron. La regresión incluye las 128 posiciones.

## Interacción, carga y recuperación

El [worker de CAD](../src/step.worker.js) se solicita únicamente al descargar. Una sola instancia procesa sucesivamente las piezas del pedido. Cada pieza libera los objetos nativos y el archivo virtual. Al terminar o cancelar se destruye el worker. Cambiar el formato o editar una cota invalida el pedido actual. El progreso muestra la pieza en curso. El límite temporal de este pedido es 60 s. La revisión de la malla conserva su límite independiente de 15 s.

Se aplican 16 MiB por pieza y 32 MiB para el ZIP con su directorio. La memoria lineal WASM inicial fue de 100 MiB. Se comprueba un umbral de 128 MiB después de las operaciones principales. El navegador puede reservar más memoria entre comprobaciones. Este umbral no limita la memoria total de la pestaña. El mayor archivo de la matriz ocupó 1 677 155 bytes.

El WASM de CAD ocupa 22 942 327 bytes, más 100 181 bytes del worker. La suma comprimida con gzip de Node fue 7 301 552 bytes. Se observaron cero solicitudes del núcleo de CAD antes de descargar, incluso tras elegir STEP. La compresión de la transferencia depende del servidor.

| [Recorrido local](../scripts/verify-step.mjs) | Primer STEP del Raíl | ZIP de siete piezas | Cancelación durante la carga |
|---|---:|---:|---:|
| Chrome 159.0.8154.113 | 1484 ms | 2050 ms | 28 ms |
| Edge 159.0.4402.72 | 1238 ms | 2016 ms | 13 ms |
| WebKit 27.2 | 1075 ms | 1715 ms | 35 ms |
| Chrome con 1600 páginas por memoria WASM | 1295 ms | 3109 ms | 11 ms |

Tiempos de una ejecución en localhost, incluida la recuperación de los bytes. Se comprobó también la cancelación por teclado durante la generación del grupo después de completar la primera pieza. Se verificaron cambios de idioma, anchos de 320 a 1440 px, edición durante el pedido y bloqueo de revisiones inválidas. La prueba interceptó las solicitudes externas y rechazó métodos distintos de GET o parámetros en la URL de los recursos locales. El almacenamiento de sesión quedó vacío y el único dato local admitido fue el idioma.

Al interrumpir solo la descarga de WASM de CAD se conservaron el JSON y el ZIP de STL byte a byte. El STL individual siguió disponible y se recuperó la descarga STEP al restaurar el recurso. Con Chrome limitado a 1599 páginas se provocó un fallo real de reserva de memoria. El STL volvió a coincidir byte a byte. Se ensayaron además formato no admitido, miembro repetido, orden incorrecto, exceso de tamaño y fallo entre sólidos sin devolver un archivo parcial.

[Medición de memoria](../experiments/step/measure-export.mjs) en seis ZIP consecutivos, sumando memoria privada de Chrome y sus hijos. El perfil de escritorio pasó de 327 a 394 MiB con pico muestreado de 658 MiB y tiempos de 1,88 a 2,05 s por ZIP. Con afinidad del proceso principal a un procesador lógico, ventana 390 × 844 y 1600 páginas por memoria WASM, pasó de 275 a 344 MiB con pico de 616 MiB y tiempos de 4,30 a 4,58 s. Son muestras de procesos completos con pausas de 20 ms. Los máximos reales pueden ser superiores. Falta medir en un móvil físico y con latencia de red.

## Regresión y reproducción

**194 pruebas de Node aprobadas**, cinco específicas de [P1-L](../tests/step.test.js). La instalación limpia sin validadores pregenerados repitió las 194 y produjo 36 archivos idénticos por SHA-256. Se repitieron los barridos de placa, Raíl, fijaciones, conjunto y catálogo, inventario, privacidad y el ensayo aislado P1-B. La regresión en Chrome, Edge y WebKit incluyó el recorrido general, inspección, biblioteca, auxiliares, orejetas, alojamientos, tubo, tripartida, zonas y accionamientos. Se ejecutaron los lectores STL de Python y la regresión de accionamientos con Blender 2.91 y Kiri:Moto. Blender detectó el control positivo y no encontró cruces en las 30 piezas verificadas. Kiri:Moto importó 20 archivos.

Entorno local Windows x64, PowerShell 7, Node 24.22.1, Vite 8.4.4 y Python 3.11. Desde una copia limpia con Chrome y Edge instalados y WebKit de Playwright disponible, en un entorno Python aislado, la secuencia específica es la siguiente.

```powershell
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run build
npm run verify:step-matrix
foreach ($engine in 'chrome','msedge','webkit') {
  $env:RAIL_BROWSER = $engine
  npm run verify:step
}
$env:RAIL_BROWSER = 'chrome'
foreach ($mode in 'limited','oom') {
  $env:STEP_MEMORY = $mode
  npm run verify:step
}
Remove-Item Env:STEP_MEMORY
python -m pip install --only-binary=:all: -r experiments/step/requirements.txt
npm ci --prefix experiments/step/reader --ignore-scripts --no-audit --no-fund
python scripts/check_step.py chrome msedge webkit limited
node experiments/step/reader/p1-11.cjs chrome msedge webkit limited
node experiments/step/measure-export.mjs
```

Las evidencias quedan en `artifacts/p1-11/`, fuera del sitio. El lector Rust usa las huellas de la última relectura nativa. Si se regeneran los archivos, repetir ambos lectores en orden. Los tiempos y el identificador de producto de OCCT pueden cambiar al escribir un STEP. La comparación entre vistas ignora exclusivamente la marca de tiempo y el contador de producto.

## Distribución y límites

El [paquete de enlaces de OCCT](https://github.com/sgenoud/replicad/blob/5e4ad9bb5a35bb9ae0571e91c25fa1897ba0570c/packages/replicad-opencascadejs/package.json) se fija a 1.2.1. Incluye [aviso y procedimiento de sustitución](../public/licenses/OCCT.txt) y [LGPL 2.1](../public/licenses/OCCT-LGPL.txt). Antes de redistribuir queda revisar las fuentes exactas del binario suministrado y el alcance de la [excepción de OCCT](https://github.com/Open-Cascade-SAS/OCCT/blob/master/OCCT_LGPL_EXCEPTION.txt). La reproducción del sitio usa el WASM publicado por el proveedor. No se recompiló el núcleo desde C++.

Vite avisa de la externalización de `node:module` en los dos módulos de geometría y del tamaño del paquete principal superior a 500 kB. Los recorridos se ejecutaron sobre la compilación local bajo `/picatinny/`. La verificación de lectores no acredita compatibilidad con cualquier aplicación CAD. Quedan fuera el historial nativo del receptor, el ajuste físico, la resistencia, la certificación y la publicación. Umami sigue pendiente.
