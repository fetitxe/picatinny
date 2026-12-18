# Etapa 1 · Verificación de la placa de prueba

**Picatinny 0.1.0 · 18 de diciembre de 2026 · Resultado favorable para la pieza sintética**

El motor ha generado la placa de dos maneras. El visor ha mostrado la revisión calculada y ambos STL han recuperado las medidas de referencia. El corte que divide la placa ha bloqueado la descarga. Se conserva Manifold en un Web Worker para los ensayos siguientes. La decisión se revisará al introducir geometrías más complejas.

La [selección de referencias civiles](REFERENCIAS.md) se ha aceptado para P0. Ninguna de sus medidas se emplea en esta prueba. Los resultados aportan evidencia parcial para AC-09, AC-10 y AC-11 de la [matriz de aceptación](ACEPTACION.md). Quedan pendientes los componentes de producto, los conjuntos, el ZIP y los ensayos físicos.

## Geometría comprobada

La placa y los tres volúmenes de corte se centran en el origen. Las dimensiones siguen el orden X, Y, Z. El objetivo es aislar el efecto de hacer coincidir las caras de una operación booleana.

| Caso | Volumen que se resta, en mm | Resultado observado |
|---|---|---|
| Pasante | 8 × 6 × 6 | El volumen de corte sobresale 1 mm por cada cara. Se obtiene un sólido con un paso. |
| Caras coincidentes | 8 × 6 × 4 | Las caras terminales coinciden con las de la placa. Se obtiene el mismo sólido. |
| Dividir la placa | 8 × 26 × 6 | El corte separa la placa en dos sólidos. Se retiran la malla y las medidas anteriores y se bloquea el STL. Volver a Pasante permite descargar de nuevo. |

**Referencia analítica.** Cada cara principal mide 40 × 24 − 8 × 6 = 912 mm². El volumen es 912 × 4 = 3 648 mm³. La superficie suma ambas caras, el contorno exterior y el contorno del paso, es decir, 2 × 912 + 2 × (40 + 24) × 4 + 2 × (8 + 6) × 4 = 2 448 mm².

| Control | Referencia | Malla de ambos casos válidos | STL pasante | STL con caras coincidentes |
|---|---|---|---|---|
| Dimensiones, mm | 40 × 24 × 4 | 40 × 24 × 4 | 40 × 24 × 4 | 40 × 24 × 4 |
| Paso, mm | 8 × 6 centrado | 8 × 6 centrado | 8 × 6 centrado | 8 × 6 centrado |
| Área de cada cara principal, mm² | 912 | 912 | 912 | 912 |
| Volumen, mm³ | 3 648 | 3 648 | 3 648 | 3 648 |
| Superficie, mm² | 2 448 | 2 448 | 2 448 | 2 448 |
| Sólidos cerrados y orientados | 1 | 1 | 1 | 1 |
| Característica de Euler | 0 | 0 | 0 | 0 |

Los controles de la malla y de Trimesh dieron desviación cero en estas medidas. Los límites de regresión fijados antes de construir eran 0,00001 mm, 0,001 mm² y 0,001 mm³. Se aplican solo al ejemplo plano con coordenadas enteras. Hay 16 vértices, 48 aristas y 32 triángulos por malla en esta ejecución. La triangulación puede cambiar.

## Del sólido al archivo

1. El [worker](../src/geometry.worker.js) carga Manifold 4.0.0 en WebAssembly. El [generador](../src/plate.js) resta dos volúmenes, extrae la malla y compara área y volumen con el motor. Libera los sólidos también si falla la comprobación.
2. El [validador de malla](../src/mesh.js) comprueba índices, finitud, triángulos degenerados, aristas compartidas con sentido opuesto, continuidad alrededor de cada vértice, conectividad y volumen orientado. La prueba específica mide la posición y el área de los diez planos. Desplazar el paso 1 mm se detectó aun conservando el área y el volumen.
3. El [gestor de revisiones](../src/runner.js) invalida la descarga al cambiar la entrada. Si queda un cálculo pendiente, termina su worker. Solo acepta la respuesta de la revisión actual. El [visor](../src/viewer.js) trabaja con copias de los datos. El [escritor de STL binario](../src/stl.js) utiliza las coordenadas del modelo validado, con independencia de la cámara. Al importar hay que elegir **milímetros**.
4. Las [pruebas geométricas](../tests/plate.test.js) vuelven a leer los dos STL mediante [STLLoader](https://threejs.org/docs/pages/STLLoader.html). Reconstruyen los sólidos al identificar coordenadas iguales. Las diferencias A − B y B − A calculadas con Manifold dieron sólidos vacíos sin errores. Así se comprueba la equivalencia geométrica aunque cambien las diagonales.
5. El [control independiente con Trimesh](../scripts/check_stl.py) lee los triángulos con `process=False`. Une únicamente coordenadas idénticas y verifica el tamaño binario, las normales almacenadas, la conectividad, la orientación, los diez planos, la superficie y el volumen sin reparar la malla. Se ejecutó sobre los dos archivos de Node y la descarga de Pasante realizada desde el navegador.

| Archivo | Bytes | SHA-256 |
|---|---|---|
| `picatinny_plate_through_mm.stl` | 1 684 | `50ba5785d5c9daad3b27b600af9cda936914dc53d37b478b86f65dc8f7a8b2a5` |
| `picatinny_plate_flush_mm.stl` | 1 684 | `a00e0ef8d90277829e12f3db30c2084af5336e4bcd0b7bf010c5c8655c740cda` |

La descarga de Pasante coincidió byte a byte con su archivo de Node. El caso de caras coincidentes se comprobó en el visor y su STL se obtuvo mediante el mismo escritor en Node. Las huellas identifican esta ejecución.

## Visor y estados de fallo

Se sirvió la compilación local con [la base de Vite](https://vite.dev/guide/build.html#public-base-path) en `/picatinny/`. En el navegador integrado se cargaron el worker, el módulo WASM y la vista WebGL de Three.js 0.187.0. Se comprobaron los siguientes recorridos.

- Alternar **3D**, **Planta** y **Frente**, girar, acercar, centrar y alternar las aristas. Al girar se detectó un recorte de las esquinas. Se corrigió ajustando el encuadre a las dimensiones proyectadas y se repitió el giro a escala inicial.
- Cambiar español → inglés → español y comprobar que la revisión se conserva. Revisar la interfaz con una ventana de 390 × 844 píxeles sin desbordamiento horizontal.
- Comprobar el bloqueo de la descarga durante el cálculo inicial. Alternar diez veces los casos válidos y elegir **Dividir la placa**. Comprobar el mensaje, la retirada del resultado y el bloqueo de la descarga. Volver a **Pasante** y comprobar la recuperación en la revisión 13.
- Tras la corrección del encuadre, comprobar la consola del navegador durante el uso normal. No se observaron errores ni avisos.

**Pruebas automatizadas.** Pasaron 22 de 22 pruebas de Node. Las [pruebas del gestor](../tests/runner.test.js) usan un worker simulado para controlar el orden de respuestas, una cancelación, el fallo de arranque, los errores de comunicación y el tiempo de espera. El fallo por separación de la pieza sí se reprodujo con el motor real y en el navegador.

## Rendimiento observado

Windows x64, Intel Core i7-10750H a 2,60 GHz, Node 24.22.1, npm 10.8.2 y Vite 8.4.4. La comprobación externa usó Python 3.11, Trimesh 5.2.5 y NumPy 1.25.2. Se midió un solo equipo.

| Medición | Resultado | Alcance |
|---|---|---|
| Inicialización en Node | 16,32 ms | Inicialización y preparación de WASM después de importar el módulo. |
| [Serie de Node](../scripts/verify-plate.mjs) | 100 operaciones de calentamiento y 1 000 de ensayo | En la segunda serie hubo 800 resultados válidos y 200 rechazos intencionados por separación. |
| Generar, validar y codificar STL en Node | Mediana 0,448 ms y percentil 95 de 0,853 ms | Solo las 800 operaciones válidas, sin escritura en disco. |
| Primera respuesta en el navegador tras recargar | 74,3 ms, de los que 11,3 ms corresponden al cálculo y validación | Desde la solicitud hasta recibir la malla, incluido el arranque del worker. Excluye la descarga inicial de la página y el dibujo en GPU. |
| Diez revisiones con el worker activo | Mediana 3,95 ms, intervalo 2,6–7,6 ms | Tiempos de respuesta en ms de 4,5 · 7,6 · 3,1 · 4,8 · 3,6 · 3,7 · 4,2 · 4,5 · 2,6 · 3,0. |
| Recursos del visor | 3 geometrías registradas por Three.js | Recuento observado tras las revisiones válidas y la recuperación. No mide bytes de GPU. |

Muestras de memoria del proceso de Node en bytes, tras solicitar la recolección de basura en cada punto.

| Momento | Memoria residente | Heap utilizado | Memoria externa |
|---|---|---|---|
| Antes de inicializar | 51 212 288 | 5 428 184 | 2 523 542 |
| Tras las 100 operaciones previas | 59 572 224 | 6 526 656 | 19 302 023 |
| Tras la serie de 1 000 | 62 562 304 | 6 635 768 | 19 314 503 |

En una prueba adicional se contabilizó la liberación de los 60 sólidos creados en diez operaciones correctas y diez rechazadas. La memoria residente creció unos 2,85 MiB entre las dos últimas muestras. Estos controles no descartan fugas en sesiones largas.

## Reproducción desde la raíz del proyecto

Con Node 24 y npm, en una copia limpia, ejecuta los siguientes comandos. El ensayo original utilizó las dependencias instaladas al crear el archivo de bloqueo. `npm ci` permite reinstalar esas versiones.

```sh
npm ci
npm test
npm run build
npm run verify:plate
npm run preview
```

En la revisión original, abre [la aplicación local](http://127.0.0.1:4186/picatinny/). Desde la etapa 2 la página inicial muestra el Raíl. Para repetir la prueba de la placa usa `npm run dev` y abre `/picatinny/plate.html` en el puerto indicado por Vite. El script de Node crea ambos STL y `report.json` en `artifacts/stage1/`. Al repetirlo se actualizan los archivos y los tiempos pueden variar.

Para verificar los dos archivos de Node en un entorno Python aislado, desde otra terminal PowerShell en la misma carpeta, ejecuta lo siguiente.

```powershell
python -m venv artifacts/check-env
./artifacts/check-env/Scripts/python.exe -m pip install -r scripts/requirements-check.txt
./artifacts/check-env/Scripts/python.exe scripts/check_stl.py
Get-FileHash -Algorithm SHA256 -Path artifacts/stage1/*.stl
```

Para comprobar una descarga, pasa su ruta como argumento adicional a `scripts/check_stl.py` y compara la huella devuelta con la del mismo caso en `report.json`. Si pasas rutas explícitas, el verificador analiza únicamente esos archivos.

## Límites y seguimiento

Vite avisó del tamaño del JavaScript principal (569 kB minificado, unos 142 kB comprimido) y de la exclusión de `node:module` en la rama para Node del cargador de Manifold. La ruta de navegador funcionó en esta compilación. Conviene volver a medir el peso al incorporar más componentes y repetir la carga del worker al actualizar las dependencias.

La subruta se verificó en local. Quedan fuera de esta prueba GitHub Pages en producción, la telemetría, otros navegadores y dispositivos físicos, un laminador y la fabricación. La prueba cubre planos enteros y coincidencia exacta. Las superficies curvas, las proximidades entre caras y la precisión de las dimensiones comerciales requieren ensayos propios. No se infiere compatibilidad comercial, resistencia ni seguridad de uso.
