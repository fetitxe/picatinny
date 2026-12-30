# P3.0 · Guía de moderación

**Estado** · Material preparado. Cero sesiones realizadas. Esta guía y la clave son para moderación. Entregar a cada persona únicamente la ficha en su idioma y, al comenzar T4, el archivo [ajuste.json](ajuste.json). Las pruebas A y B pertenecen al equipo de desarrollo.

## Preparación

- Convocar a cinco personas que conozcan un objeto civil y usen un CAD o laminador, sin experiencia previa en Picatinny. Repetir después con cinco personas nuevas. El objetivo es descubrir obstáculos. La muestra no permite estimar el éxito de la población.
- Usar la revisión congelada con la red y la analítica externas desactivadas. Para la revisión bilingüe de P3.5, abrir `/picatinny/es/` en castellano o `/picatinny/` en inglés. La versión histórica de P3.0 se servía desde la raíz de la aplicación. Comprobar la huella de la versión antes de abrirla. Proporcionar una carpeta de descargas vacía, teclado, ratón o pantalla táctil real y el programa de destino elegido por la persona. Acordar idioma y probar que el dispositivo abre la página, sin mostrar el editor a la persona.
- Cubrir escritorio y móvil físico en cada ronda, alternando 3 y 2 sesiones. Incluir ES y EN según la competencia de los participantes. Proponer órdenes 1234, 2341, 3412, 4123 y 1432, invirtiendo el orden de asignación en la segunda ronda. Entregar una tarjeta cada vez. Reiniciar en una sesión limpia entre tareas y retirar las descargas anteriores tras evaluarlas.
- La comparación automática con P2 es independiente. Si se observa P2 con una persona, registrarla aparte y evitar que el aprendizaje se cuente como primer uso de la revisión. T2 en P2 queda fuera de alcance.
- Explicar que se evalúa la herramienta, que pueden interrumpir y que no tienen que fabricar nada. Pedir conformidad antes de empezar. Sin grabaciones, nombres, contactos, rutas, identificadores de dispositivos, archivos propios ni telemetría. Utilizar solo datos de los ejercicios y una fila anónima por tarea en [registro.csv](registro.csv). Guardar las notas de forma local sin citas identificables.

## Durante la tarea

1. Leer solo el objetivo de la tarjeta y arrancar el cronómetro cuando la persona indique que puede empezar. Dejar disponible la ayuda integrada. No sugerir etiquetas de controles ni secuencias.
2. Pedir que señale el archivo que usaría y explique qué contiene antes de mostrar la comprobación. Registrar el tiempo desde el inicio hasta la primera descarga correcta, comprobada después. Dejarlo vacío si no existe. Registrar aparte tiempo total, retrocesos, consultas de ayuda interna, expectativas equivocadas y cualquier intervención de moderación. Una corrección hecha por la propia persona se anota como retroceso.
3. En T4 cerrar primero la evaluación de la web. A continuación abrir el resultado en el CAD o laminador habitual. Si el móvil no permite esa apertura, usar el ordenador de destino con el mismo archivo y anotar el cambio. Si no está disponible, marcar importación pendiente. Evitar confundir un archivo descargado con una integración correcta.
4. Si hay bloqueo, preguntar qué esperaba. Si solicita una pista, anotarla y marcar el resultado asistido. Permitir abandonar. Registrar por separado cualquier pérdida silenciosa o un archivo erróneo dado por correcto, aunque después se recupere.

## Clave de comprobación

| ID | Resultado observable | Comprobación adicional |
|---|---|---|
| T1 | Dos versiones del Raíl de seis ranuras. La primera carece de fijaciones. La segunda tiene dos M4 sobre el eje a X = −20 y +20 mm. | Distingue la propuesta de la pieza aplicada. Reconoce ambas descargas y recupera la segunda desde su definición. |
| T2 | Ø25 mm, base mínima, puente inferior y dos pasos para bridas. Dos piezas físicas. | Identifica el Raíl y el puente. Las bridas, los tornillos y el tubo quedan fuera de los archivos. |
| T3 | Solo la Mordaza bipartida, con el gancho para Ø5,7 y la tapa. Tres piezas. | Reconoce las dos mitades y la tapa. Cierra la Mordaza, deposita el cable desde arriba y coloca la tapa. Retira primero la tapa. El cable es una referencia. |
| T4 | El ejemplo de partida v21 tiene dos cierres, puntos manuales X = −19, 1 y 21 mm y altura 18 mm. Tras probar 16 mm se bloquea CAD y sigue disponible el borrador. | Recupera un diseño válido sin perder los cierres ni mover los puntos. En este ejemplo 16,6 mm es el umbral. Es admisible volver a 18 mm. Recupera el JSON actualizado. En destino identifica Raíl y tres cuerpos de Mordaza, escala del Raíl 60,0456 mm y posiciones relativas antes de organizar la impresión. |

## Registro y decisión

Usar ronda 1 o 2, turno anónimo 1 a 5 y tarea T1–T4. Para web usar autónomo, asistido, incompleto o abandono. Para integración usar correcta, incorrecta, pendiente o no aplica. Marcar los indicadores con 1 o 0 y dejar lo no observado vacío. Las ayudas integradas se permiten. Una pista de moderación impide contar autonomía. Registrar por separado cuántas importaciones se verificaron y cuántas se completaron.

En la segunda ronda aplicar el objetivo de cuatro de cinco por tarea sin intervención, ninguna pérdida silenciosa y ninguna descarga equivocada aceptada como correcta. No mezclar rondas, sustituir personas por automatizaciones ni declarar éxito con datos ausentes. Un fallo crítico requiere corregir y repetir la tarea. Presentar resultados por tarea, dispositivo y versión, sin inferir aptitud física.
