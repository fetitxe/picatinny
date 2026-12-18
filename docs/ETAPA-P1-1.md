# P1.1 · Viabilidad del intercambio CAD

**P1-B favorable para continuar con STEP analítico.** Las cuatro muestras civiles y de control conservaron un sólido válido en milímetros, la posición nominal, la topología, las caras planas y cilíndricas y las secciones previstas. Se recomienda preparar controles de referencia por familia a medida que se desarrollen. E-01 sigue abierto para la entrega CAD al usuario en P1.11.

Base de partida `8dbdf40`, Picatinny 0.7.0. El [prototipo desmontable](../experiments/step/README.md) utiliza sus propios archivos de dependencias, sin cambios de versión, interfaz, esquema JSON, rutas de descarga ni despliegue. La aplicación conserva Manifold, el visor y los archivos de P1.0. Umami sigue pendiente.

## Qué se probó

Los cuatro casos se construyen desde operaciones geométricas nominales en un worker local. Los dos casos de producto usan el [resolutor y el inventario](../src/assembly.js) de P1.0. Las dos muestras sintéticas solo existen en el ensayo. Se aplicó la posición de montaje una única vez. No se convirtieron triángulos en caras de STEP.

| Muestra | Definición y comprobación relevante | Caras planas / cilíndricas | Euler | Volumen en mm³ | Primer STEP en bytes |
|---|---|---:|---:|---:|---:|
| Placa | 40 × 24 × 4 mm. Alojamiento ciego de radio 4 mm, centro (4, −2), fondo en Z = −0,5 mm. | 7 / 1 | 2 | 3 714,336294 | 19 319 |
| Raíl | [Ejemplo v2](../public/example-fixings.json) conservando solo AMPS. Cuatro ejes verticales, sección del perfil y seis ranuras comprobadas. | 54 / 4 | −6 | 16 887,237254 | 213 491 |
| Mordaza, mitad A | [Conjunto v4](../public/example-project.json) con origen X = −5,0038 mm. Comprobados paso y asiento del cierre, taladro interrumpido, canal de acceso lateral, inserto ciego y volumen con chaflanes. | 22 / 5 | −4 | 17 555,253230 | 91 495 |
| Tubo sintético | Eje X entre −9 y 16 mm, centro transversal (3, −4) mm. Radios 9 y 12 mm. Se verificaron los dos círculos y el hueco. | 2 / 2 | 0 | 4 948,008429 | 9 224 |

### Lectura y controles independientes

1. El [escritor de OCCT](https://dev.opencascade.org/doc/refman/html/class_s_t_e_p_control___writer.html) se ejecutó desde JavaScript en modo de sólido B-rep. Cada archivo generado identificó Open CASCADE 8.0, esquema AUTOMOTIVE_DESIGN (AP214), una entidad de sólido y una envolvente cerrada.
2. El [lector nativo de CadQuery OCP](https://github.com/CadQuery/OCP), paquete [7.9.3.1.1](https://pypi.org/project/cadquery-ocp-novtk/7.9.3.1.1/), se ejecutó en otro proceso. Comparte la familia OCCT del escritor. El [control Python](../experiments/step/reader/check.py) comprueba unidades declaradas y leídas, raíz única, validez, cierre, Euler, cotas, tipos de cara, ejes, radios, volumen, secciones circulares completas y tramos de material. Las cotas y las fórmulas de referencia están separadas del constructor.
3. [brepkit](https://github.com/andymai/brepkit), núcleo Rust independiente, volvió a leer los STEP originales desde Node. El [segundo lector](../experiments/step/reader/read.cjs) contrasta validez, número de sólidos, volumen, límites, superficies, ejes, radios, bucles de sección y puntos interiores y exteriores con las referencias nominales. No depende de una malla exportada por el primer lector.

Se cotejaron 120 exportaciones de Chrome, 15 por caso y perfil. Las huellas de la geometría y del resto del archivo coincidieron al excluir únicamente la hora de escritura y el contador de producto del traductor. Los STEP en bruto pueden diferir en esos campos. Ambos lectores comprobaron los 16 archivos guardados, primero y último de cada tanda, con su SHA-256 íntegro. El lector nativo rechazó además dos controles negativos, una unidad incorrecta y un alojamiento desplazado 1 mm que conservaba el volumen.

## Paridad con la geometría existente

Se fijaron los [límites del ensayo](../experiments/step/limits.js) antes de exportar las cuatro muestras. Para los controles exactos se conservaron 0,0001 mm y el mayor de 0,001 mm³ o 0,001 % del volumen. En la segunda lectura se admitió hasta 0,1 % por el cálculo potencialmente teselado. El error observado frente al volumen analítico fue inferior a 0,000001 mm³ en los dos lectores. Son criterios digitales del estudio.

Las mallas P0 utilizan polígonos inscritos de 128 lados. El déficit de área circular para un radio r es `r² × (π − 64 × sen(π/64))`. Se multiplicó por la profundidad efectiva de cada corte. En el paso transversal de la Mordaza se integró por separado el segmento circular que cruza la pared inclinada. El control de P0 se mantuvo sobre su volumen poligonal previsto.

| Muestra | Diferencia prevista de volumen P0 menos STEP, en mm³ | Residuo tras descontarla |
|---|---|---:|
| Raíl | 0,076636 en los cuatro taladros | 0,000222 mm³ |
| Mitad A | 0,056592 de paso, 0,195150 de asiento, 0,093240 de taladro de tuerca y 0,051233 de inserto | 0,000498 mm³ |

## Coste medido

Entorno Windows x64, Intel Core i7-10750H, Node 24.22.1, Vite 8.4.4, Python 3.11 y Chrome 158.0.8127.108. Se usaron dos instancias temporales de Chrome. El perfil de escritorio disponía de 12 procesadores lógicos. En el limitado se restringió la afinidad del proceso principal a uno, se fijó una ventana de 390 × 844 y se limitó cada memoria de WebAssembly a 1 600 páginas de 64 KiB. Se verificó que el segundo perfil rechazaba 1 601 páginas. No se limitó la RAM total del sistema ni se ensayó un móvil físico.

El [banco de pruebas](../experiments/step/verify.mjs) calcula los tiempos desde la petición de la revisión hasta la recepción de los bytes. Cada fila resume cinco reinicios de worker y diez repeticiones en el último worker. El primer tiempo incluye la primera petición de ese caso. Los máximos de memoria son muestras de la suma de memoria privada de Chrome y sus procesos hijos en Windows. Incluyen el editor de control, el visor, el navegador y la pestaña del ensayo. El [muestreo](../experiments/step/memory.py) se realiza durante cada tanda con una pausa de 20 ms entre lecturas. El pico real entre lecturas puede ser superior.

| Perfil y muestra | Primera (ms) | Mediana al reiniciar (ms) | Mediana al repetir (ms) | Máximo de la serie (ms) | Pico privado muestreado (MiB) |
|---|---:|---:|---:|---:|---:|
| Escritorio · placa | 831,1 | 831,1 | 13,7 | 876,2 | 750,1 |
| Escritorio · Raíl | 1 098,5 | 1 098,5 | 120,7 | 1 181,7 | 744,3 |
| Escritorio · mitad A | 994,9 | 1 047,4 | 74,8 | 1 120,7 | 730,4 |
| Escritorio · tubo | 787,7 | 876,5 | 12,3 | 889,1 | 740,9 |
| Limitado · placa | 1 023,8 | 1 364,5 | 60,4 | 1 870,4 | 656,6 |
| Limitado · Raíl | 1 990,6 | 2 177,6 | 200,9 | 2 263,9 | 650,4 |
| Limitado · mitad A | 1 676,8 | 2 092,6 | 177,6 | 2 244,2 | 670,8 |
| Limitado · tubo | 904,6 | 1 283,4 | 7,8 | 1 374,9 | 626,4 |

Los umbrales siguientes son decisiones técnicas para evaluar el prototipo. Se tomó como referencia [P1.0](ETAPA-P1-0.md), que mantiene 15 s por revisión y 16 MiB por pieza STL. Los tiempos de generación de malla de esa etapa y los de exportación CAD miden operaciones diferentes.

| Control | Umbral del ensayo | Medición |
|---|---|---|
| Carga CAD en el uso normal | 0 peticiones | 0. Los 19 archivos de distribución conservaron las huellas SHA-256 de P1.0. |
| Ensayo aislado completo | 8 MiB en gzip | 7 294 266 bytes en gzip. El WASM solo ocupa 22 942 327 bytes sin comprimir y 7 263 957 en gzip. |
| Memoria lineal por instancia | 128 MiB en escritorio, 100 MiB en limitado | 100 MiB al inicio y al final de las 120 exportaciones. Es una reserva independiente del coste del resto de Chrome. |
| Tiempo por revisión y repetición | 15 s y 2 s | Máximo de 2 263,9 ms en arranques y 670,9 ms al repetir. |
| Cancelación | Menos de 1 s para invalidar | 0,2 ms en escritorio y 0,6 ms en limitado. Nueva revisión lista en 927,5 y 1 664,7 ms. |
| STEP individual | 16 MiB | El primero del Raíl ocupó 213 491 bytes. El contador de producto puede incrementar ligeramente el tamaño. |

Las cifras de gzip se calcularon sobre los recursos compilados. El ensayo usa localhost y no reproduce latencia ni velocidad de internet. El módulo CAD se carga al arrancar el worker de pruebas. Para P1.11 conviene iniciar la descarga bajo petición, reutilizar un único worker y liberarlo tras la operación o un periodo de inactividad medido. No abrir una instancia por pieza. Antes de decidir el comportamiento en móvil, medir la transferencia y el consumo en un dispositivo real con memoria limitada.

## Recuperación y regresión

- Se interrumpió la revisión del Raíl tras la señal de inicio de construcción y se solicitó el tubo. Solo la segunda revisión quedó disponible. Se provocaron muestra desconocida, definición inválida, presupuesto insuficiente y bloqueo de la petición WASM en ambos perfiles. Cada fallo dejó el resultado sin archivo y admitió una generación válida posterior. La prueba de presupuesto no agota la memoria del sistema.
- Con la descarga del núcleo CAD bloqueada se obtuvo el mismo ZIP del ejemplo v4 del editor que antes del fallo. Su SHA-256 coincidió con P1.0. Son dos páginas locales aisladas. La interacción dentro de una interfaz integrada será una prueba de P1.11.
- El ensayo admitió únicamente peticiones GET locales a recursos estáticos, sin consultas ni destino externo. La pestaña de prueba terminó sin entradas en almacenamiento local, de sesión o IndexedDB. No se activó Umami.
- Pasaron las 95 pruebas Node, el control de inventario y los nueve escenarios de privacidad. Las dos compilaciones del ensayo coincidieron por SHA-256. El producto volvió a compilar con los avisos previos de Vite sobre tamaño del módulo y externalización de `node:module`. No se repitió la batería completa de Edge y WebKit en esta etapa aislada.

## Decisión y trabajo pendiente

**Continuar con STEP de sólidos analíticos.** Usar definiciones resueltas y operaciones comunes, probar cada nueva familia contra secciones y volúmenes nominales y conservar la ruta STL/ZIP. En P1.11 habrá que completar la matriz de combinaciones, nombres de pieza y agrupación, paridad de versiones, gestión de recursos y validación de entrega. Si un fallo afecta solo al exportador adicional, aislar ese formato. Un conflicto de la definición común seguirá bloqueando todas las descargas geométricas.

- **Dependencia.** El [paquete de ensayo](../experiments/step/package-lock.json) fija `replicad-opencascadejs` 1.2.1, variante de un hilo. El [adaptador](../experiments/step/kernel.js) usa directamente primitivas, operaciones booleanas, validación y escritura STEP. La [capa de alto nivel de replicad](https://replicad.pages.dev/docs/use-as-a-library/) añadiría otra API y dependencias a estas cuatro recetas. No hizo falta instalarla. No se compararon tiempos de esa alternativa ni se recompiló el núcleo C++ desde fuentes.
- **Distribución.** El manifiesto de la compilación WASM declara LGPL-2.1-only. Revisar la procedencia exacta del binario, fuentes correspondientes, avisos, mecanismo de sustitución y aplicación de la [excepción de OCCT](https://github.com/Open-Cascade-SAS/OCCT/blob/master/OCCT_LGPL_EXCEPTION.txt) antes de redistribuir. Los lectores son herramientas locales independientes. El [paquete de brepkit 4.12.11](../experiments/step/reader/package-lock.json) declara AGPL-3.0-only. El paquete Python del lector nativo declara Apache-2.0. Ninguno se distribuye con Picatinny.
- **Límites de la evidencia.** Son cuatro muestras controladas. No se ha comprobado el catálogo completo, los conjuntos STEP, otras aplicaciones CAD de escritorio, el historial nativo del receptor, redes lentas ni hardware móvil real. No se ha habilitado ninguna descarga pública ni se ha publicado el ensayo. Sin ensayo físico. La verificación digital no acredita ajuste comercial o resistencia.

[Reproducción y archivos de resultados](../experiments/step/README.md). La siguiente etapa del plan es la inspección P1.2.
