# Picatinny · Seguimiento de P3

P3.0, P3.1, [P3.2](ETAPA-P3-2.md) y [P3.3](ETAPA-P3-3.md) cerradas por el responsable del producto. [P3.4](ETAPA-P3-4.md) cerrada, incluida la [integración de SEO-01 y SEO-02](SEO-P3-4.md). [P3.5](ETAPA-P3-5.md) cerrada por el responsable. [P3.6](ETAPA-P3-6.md) cerrada y aceptada digitalmente para P3 0.31.0. Se conservan la [medición original](ETAPA-P3-0.md) y sus entradas, con sus resultados históricos. La aceptación de una etapa y el cierre de una incidencia son decisiones distintas.

| ID | Requisitos | Estado local | Control de salida |
| --- | --- | --- | --- |
| [A](p3-0/A.json) · el diámetro cambia el resultado según la edición | PR-02, PR-04, V-01, V-02 | Corregida y verificada en [P3.1](ETAPA-P3-1.md) | Misma definición final desde el mismo estado, con protección de manuales y reparto completo |
| [B](p3-0/B.json) · dos errores independientes impiden reparar | M-06, V-03, AC-07, AC-08 | Corregida y verificada en [P3.1](ETAPA-P3-1.md) | Ambos órdenes, cancelación, guardado intermedio y bloqueo del CAD hasta resolver el conjunto |
| [C](p3-0/C.json) · rechazo de STEP en Raíles largos con dos extremos libres suaves | R-03, E-01 a E-03, AC-11 | **Corregida y verificada en P3.6** | 43/43 casos largos, 1.335/1.335 STEP y fallo inducido en ambos navegadores |

## C · Exportación CAD

**Consecuencia.** Un Raíl que se puede guardar en JSON y exportar en STL puede quedar sin STEP. El usuario pierde ese formato de intercambio. No se debe cambiar su geometría ni relajar una verificación para entregarle un archivo.

**Reproducción hasta P3.5.** Abrir [C.json](p3-0/C.json) como primer proyecto, guardar JSON y descargar STL. Elegir STEP y descargar. Para el cuerpo de 640,4864 mm con extremos de 92,4444 mm se informa del fallo antes de entregar el STEP. Volver a guardar y descargar STL. En P3.1 y P3.2 los dos archivos se conservan idénticos byte a byte en cada navegador.

**Evidencia histórica.** En P3.0 hubo 13 rechazos en 1.335 intentos, todos dentro de una serie de 43 variantes largas. Doce fallaron al validar el sólido y una al comprobar dimensiones. Ver [cotas y diagnósticos](ETAPA-P3-0.md#c--rechazos-step-en-extremos-libres-suaves). La causa común sigue sin demostrarse. P3.1 y P3.2 repiten el caso mínimo de seguimiento en ambos motores. Los totales históricos corresponden exclusivamente a P3.0.

**Resultado local de P3.6.** El intento alternativo construye los extremos libres suaves en su origen local y separa los cortes. La serie de 43 se ha contrastado con STL y STEP, incluidas las secciones de punta y transición inferior. Se han reabierto los 1.335 STEP con los controles de integridad originales y las secciones vigentes. C y dos controles adicionales se descargan en ambos navegadores. Bloquear el módulo CAD en C mantiene el aviso en ficha y conserva STL y JSON. Ver [acta y reproducción](ETAPA-P3-6.md). Conservar el ejemplo histórico para regresión.

## Accesibilidad y comprensión de la descarga

P3.2 incorpora el resumen por pieza, las alternativas y la corrección de medidas inactivas. Verificación técnica con Guidepup Virtual Screen Reader, axe-core, teclado y tacto emulado. Queda por contrastar el uso real con lector de escritorio y pantalla táctil. Incluir en la ronda dos operaciones de igual cantidad, la vuelta desde una propuesta y la diferencia entre aislar y descargar una pieza.

## Primer uso por tarea

P3.3 permite probar un ejemplo individual y recuperar el proyecto anterior. En la ronda con participantes conviene observar cómo eligen entre superficie, objeto y conjunto, si identifican las medidas necesarias y si distinguen el proyecto en memoria de los cambios guardados en la colección.

## Ficha de montaje

En P3.4 la ficha diferencia los archivos previstos de los materiales externos. Si falla la exportación, recoge el aviso de STEP mientras esté activo. En la ronda con participantes conviene pedir que identifiquen qué imprimir, qué conseguir aparte y qué medir antes de elegir una longitud. Contrastar la lectura de la ficha con las descargas del conjunto, la Mordaza y la tapa aislada.

## Integración y fabricación

En [P3.5](ETAPA-P3-5.md) CadQuery y Kiri:Moto abren la serie de referencia. Los oblongos cercanos al extremo pueden quedar abiertos en la trayectoria del laminador aunque el sólido digital esté cerrado. Revisar la vista de capas antes de fabricar. Mantener el aviso de margen y el ajuste manual. No se ha modificado la distribución automática ni se ha deducido de un perfil concreto un mínimo para todas las tecnologías.

## Otras verificaciones pendientes

La primera ronda con personas nuevas sigue aplazada por decisión del usuario. Mantener el material de [P3.0](ETAPA-P3-0.md) para recoger observaciones cuando haya participantes. Los recorridos automatizados no acreditan facilidad de uso. Umami sigue pendiente. La publicación de P3 mantiene desactivada la medición.
