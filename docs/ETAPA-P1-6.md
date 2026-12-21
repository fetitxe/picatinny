# P1.6 · Fijaciones específicas · Inicio de P1-G

Base de partida P1.5, revisión `255ff87`. Ámbito R-05, M-05, F-01 a F-05, UI-04, V-01 a V-06 y E-01 a E-03. Desarrollo local para soportes civiles. **Etapa abierta.** Se ha separado la preparación del motor de las decisiones que habilitan el catálogo en el editor. La versión de producto sigue en 0.11.0.

## Resultados de preparación

| Comprobación | Entrada y resultado |
| --- | --- |
| [Superficie inferior](../tests/face-layout.test.js) | En el Raíl se utiliza la longitud del cuerpo sin las prolongaciones de los extremos. Se distingue el apoyo continuo del núcleo, el crecimiento asimétrico y los intervalos reales de cada orejeta. Se aceptó una huella que cruza la raíz con material y se rechazó la misma sobre un hueco. |
| Raíz de una orejeta | Para una reserva circular con el centro a 3 y 4 mm de la esquina interior, la distancia es 5 mm. Con el margen numérico de 0,01 mm pasan los radios de 4,9899 y 4,9900 mm. Con 4,9901 y 5 mm se detecta el conflicto. |
| Superficies superiores | Se comprobó la separación entre mitades de 0,6 mm con división a −6,7772, 0 y +6,7772 mm. Las posiciones se asignan por la división real. El alto útil conservador se mide desde Z = 0 hasta la cara superior. Las posiciones P0 quedan intactas al mover únicamente la división. |
| [Herramientas de vaciado](../tests/face-cuts.test.js) | Dos placas sintéticas de 40 × 40 × 8 mm. Un rectángulo de 2 × 3, un círculo de Ø2 y un oblongo de ancho 2,5 con recorrido 2 y giro 45°. Profundidades respectivas de 2, 3 y 4 mm. Las tres se abren por la cara elegida sin atravesar la contraria. La traslación en X se aplica una sola vez. |
| [Relectura independiente](../experiments/faces/check_coupons.py) | Las dos probetas tienen volumen de 12 738,951931 mm³. Error absoluto frente al cálculo independiente inferior a 0,000006 mm³. Se comprobaron profundidades, dirección del oblongo, coordenadas, caras, normales, continuidad y característica de Euler 2. Blender 2.91 confirmó el control positivo y no detectó autointersecciones. |
| [Patrón fotográfico](FIJACIONES-DE-CARA.md) | Se ha cotejado la lámina ARRI 2023-05 y calculado los centros opuestos, el espacio alrededor de la rosca y las diferencias axiales nominales. Queda por decidir la solución central y medir las piezas digitales de producto. |
| [Archivo](../experiments/faces/file-budget.mjs) | Partiendo de un v6 conflictivo de 57 007 bytes se simularon tres grupos extra por componente con 16 entradas cada uno. La estimación da 75 595 bytes con sangría y 32 001 sin ella. Es un ensayo de tamaño con datos sintéticos. Se recomienda conservar los 64 KiB y usar representación compacta cuando sea necesario en la futura revisión. |
| [Compatibilidad de archivos](../tests/lugs.test.js) | Se añadieron controles SHA-256 del Raíl con orejetas y el ZIP v6 de cinco piezas, ambos coincidentes con P1.5. Las pruebas v1 a v5 se conservan. |

## Regresión ejecutada

- Node 24.22.1, npm 10.8.2, Manifold 4.0.0. **139 pruebas superadas**. Vite compila con los avisos previos de tamaño de paquete y de externalización de `node:module`.
- Chrome 158.0.8127.108, Edge 159.0.4402.72 y WebKit 27.2. Pasaron los recorridos de P0, inspección, biblioteca, auxiliares y orejetas. Se ejecutaron además el inventario y los escenarios de privacidad en Chrome. Tras ajustar el margen en esquinas y la conservación de anclajes al mover la división, se repitieron en Chrome los recorridos P0, orejetas, auxiliares y la importación de cuatro STL de P1.5. La regresión de navegadores mide las funciones ya expuestas en P1.5. Las pruebas nuevas de superficie y vaciados se han ejecutado directamente contra el motor.
- Trimesh 5.2.5 y NumPy 1.25.2. Los barridos y las descargas de navegador suman 278 STL y 92 ZIP de P0. Se releyeron también 33 STL y 3 ZIP con orejetas, 15 STL y 12 ZIP del recorrido de topes y las muestras sintéticas de inventario de 12 STL y 5 ZIP. Las dos probetas de esta etapa se contabilizan aparte.

## Reproducción de los controles nuevos

Desde la raíz del proyecto con las dependencias de [arquitectura](ARQUITECTURA.md), Python con los paquetes indicados y Blender disponibles.

```powershell
npm test
npm run build
node experiments/faces/receiver.mjs
node experiments/faces/file-budget.mjs
node experiments/faces/coupons.mjs
python experiments/faces/check_coupons.py
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python scripts/check_intersections.py -- face-controls
```

Las probetas se escriben en `artifacts/p1-6/controls` y quedan fuera del sitio. Los recorridos [P0](ETAPA-6.md), [inventario](ETAPA-P1-0.md), [inspección](ETAPA-P1-2.md), [biblioteca](ETAPA-P1-3.md), [auxiliares](ETAPA-P1-4.md) y [orejetas](ETAPA-P1-5.md) conservan sus propios procedimientos.

## Pendiente antes de cerrar P1-G

1. Acordar la cara, preparación de cinta, alojamiento de imán y opción central del patrón a partir de las [fichas dimensionales](FIJACIONES-DE-CARA.md).
2. Incorporar las familias aprobadas al catálogo, edición ES/EN, vista de planta, lectura y guardado portable con aviso de copia. Comprobar el límite de tamaño con archivos reales de la nueva revisión.
3. Probar los casos límite por familia en ambos soportes, combinaciones P0, acceso lateral de tuerca, inserto, dos errores independientes, regeneración y recuperación al recargar. Si se habilita el patrón, verificar el apoyo y las posiciones en la malla y retirar la atribución de patrón verificado tras personalizarlo.
4. Repetir los ensayos de navegador y la comprobación independiente de STL y ZIP con las nuevas opciones del editor.

Sin ensayo físico, sin publicación y con Umami pendiente.
