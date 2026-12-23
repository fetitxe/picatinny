# Fijaciones y ajustes · Picatinny

El [editor de P2.1b](ETAPA-P2-1b.md) agrupa esta selección en Tornillería y Paso de cinta. Los [alojamientos de cara](FIJACIONES-DE-CARA.md) forman una familia independiente.

La [Mordaza tripartida](ETAPA-P2-6.md) admite un bloque de insertos de objeto en C. La huella incluye la pared del catálogo y deja al menos 1 mm de fondo sobre canales y huecos. Cada bloque conserva su destino. Los pasantes y AMPS siguen limitados a los laterales.

La [fijación central](ETAPA-P2-1c.md) se limita a la base mínima plana. Aprovecha los pasantes M3 y M4 y la holgura de cabeza cilíndrica de esta tabla. El asiento se refiere al fondo de ranura o a la cresta. El patrón AMPS y la métrica M5 se mantienen fuera del bloque central. [P2.5b](ETAPA-P2-5b.md) añade al mismo bloque la distribución para panel con 2–8 puntos y separaciones múltiplos de 20 mm.

## Primer recorrido

Abre el [ejemplo de conjunto](../public/example-project.json) con **Abrir JSON**. En el Raíl se ven dos avellanados y dos oblongos. En **Mordaza**, selecciona la mitad A y aíslala. El canal rectangular del lateral desemboca bajo el pasante vertical. El otro agujero superior tiene fondo ciego para un inserto. **Mostrar y centrar todo** devuelve la escena a la posición montada.

Para personalizar una distribución utiliza **Editar centros**. Las posiciones se miden desde el centro longitudinal de cada componente y el plano Y = 0 del perfil. En la Mordaza X = 0 coincide con el eje de cierre. Desplazar el conjunto a otra ranura conserva los centros locales. El esquema en planta muestra las zonas protegidas en gris y las reservas de acceso con trazo discontinuo.

## Catálogo de elementos · F-01 a F-05, R-05, M-05 y M-06

Cada componente admite hasta doce bloques, incluso repetidos. AMPS distribuye cuatro puntos en una variante circular. Los demás bloques admiten entre uno y ocho puntos activos y hasta dieciséis registros contando las bajas. La orientación general o individual es de 0° o 90° cuando procede. Se reutilizan las reglas de [distribución, conservación y recuperación](FIJACIONES.md). El catálogo de elementos de cierre se mantiene separado.

| Opción | Operación geométrica | Qué revisar |
|---|---|---|
| Pasantes | Taladro vertical de paso medio | Huella y altura de la cabeza comercial |
| AMPS | Cuatro centros a las distancias publicadas de la RAM-B-347U | Al mover un centro se avisa de que el patrón es personalizado |
| Oblongos | Extremos semicirculares unidos por un tramo recto | El recorrido entre centros suma de 0,01 a 100 mm al diámetro. Inicial de 4 mm. Reserva para la cabeza durante todo el desplazamiento |
| Avellanados | Taladro con entrada cónica de 90° | El diámetro exterior sigue la envolvente ISO 10642 con margen diametral de 0,2 mm |
| Cabezas cilíndricas | Pasante y rebaje concéntrico de fondo plano | A la cabeza DIN 912 se añaden 0,4 mm de diámetro y 0,2 mm de profundidad |
| Tuercas laterales | Pasante, cavidad antigiros y canal abierto hasta el lateral | Sustitución lateral tras retirar el tornillo. Comprobar el acceso una vez instalado el objeto |
| Insertos | Taladro ciego para la serie corta de CNC Kitchen | Referencia concreta, profundidad y pared reservada |
| Bridas | Paso rectangular para cinta T50R | Hueco inicial de 5,2 × 1,8 mm. La cabeza de la brida queda fuera del modelo |
| Correas y cintas | Paso rectangular genérico editable | Hueco inicial ilustrativo de 13 × 2 mm. Medir la cinta real. Se exige lado largo mayor o igual al corto y ambos de al menos 0,01 mm |

Las cotas siguientes están en milímetros. Se distinguen las medidas de catálogo, las convenciones del editor y el margen numérico de 0,01 mm. Solo se generan los vaciados. No se fabrican roscas ni herrajes ni se calcula la resistencia del material restante.

### Fuentes dimensionales

| Métrica | Pasante | Cabeza cilíndrica Ø × alto | Avellanada Ø máx. a 90° | Tuerca entre caras máx. × alto máx. | Entre vértices mín. |
|---|---:|---:|---:|---:|---:|
| M3 | 3,4 | 5,5 × 3 | 6,72 | 5,5 × 2,4 | 6,01 |
| M4 | 4,5 | 7 × 4 | 8,96 | 7 × 3,2 | 7,66 |
| M5 | 5,5 | 8,5 × 5 | 11,2 | 8 × 4,7 | 8,79 |

Los pasantes, las cabezas DIN 912, la brida y las distancias de AMPS proceden de las [referencias de la etapa 3](FIJACIONES.md) y del [catálogo del cierre](MORDAZA.md). Para el avellanado se contrastaron la [ficha Bossard BN 2104, página 1](https://www.tme.eu/Document/8ccf0396b9d8180afe969e47af892318/BN_2104_1_Bossard_1.pdf#page=1) y la [comparativa de Würth, tabla 5](https://www.wuerth-industry.hu/web/media/hu/pictures/wuerthindustrie/unternehmen/download_center/Broschuere_DIN-EN-ISO_Normung_DE.pdf#page=5). DIN 7991 tiene otras envolventes. Las tuercas se basan en la [ficha Böllhoff ISO 4032, A2](https://eshop.boellhoff.de/out/media/pdf/ISO_4032_Edelstahl_A2___de.pdf#page=1). La revisión local de los datos se identifica como `civil-2`.

| Inserto corto | Ø de entrada D2 | Profundidad L + 1 | Pared lateral mínima W |
|---|---:|---:|---:|
| M3 × 3 | 4 | 4 | 1,6 |
| M4 × 4 | 5,7 | 5 | 2,1 |
| M5 × 5,8 | 6,5 | 6,8 | 2,6 |

Datos de [CNC Kitchen, Dimensions & Design Guidelines, página 2](https://cnckitchen.com/s/CNCKitchen_Heat-Set-Insert-Dimensions-and-Design-Guidelines.pdf#page=2). El radio reservado es D2/2 + W. Se exige que el vaciado no atraviese el cuerpo. Los mínimos de espesor que muestra la aplicación comprueban geometría digital. El fondo adicional de 0,01 mm usado como guarda numérica no es una recomendación de espesor fabricable.

### Tuerca reemplazable por el lateral

Con [orejetas sobre franja ampliada](ETAPA-P2-1d.md), el canal llega al borde de la franja entre orejetas o al borde exterior de una orejeta. Su ancho es de 5,7 mm en M3, 7,2 mm en M4 y 8,2 mm en M5. Se aplica una guarda de 0,01 mm en X junto a cada escalón. La reserva de la cabeza en la fijación sigue siendo independiente de la anchura del canal.

El pasante cruza un canal centrado en el espesor de la base o en la altura de la Mordaza. La entrada está en el borde exterior del mismo lado de Y. El fondo tiene dos planos inclinados que sitúan la tuerca y dos paredes paralelas que limitan el giro. Al ancho entre caras y a la altura máximos se añaden 0,2 mm totales por dimensión. La anchura sigue siendo menor que la distancia mínima entre vértices. Queda una reserva digital mínima de 1 mm por encima y por debajo del canal.

La retención lateral depende del tornillo colocado. Al retirarlo, la tuerca puede salir por el canal de entrada. No hay una tapa ni un cierre independiente. Para una sustitución real haría falta acceso al lateral, espacio para la herramienta y una tuerca que se pueda extraer. El modelo no garantiza la extracción después de una rotura, deformación o atasco.

El generador protege el canal completo frente a otros bloques y evita que una brida o correa vertical del Raíl obstruya la salida de una tuerca de la Mordaza. Se comprueba el espacio nominal interno del proyecto. El objeto externo, la instalación real, las herramientas y el recorrido de retorno de la cinta quedan fuera del cálculo.

## Superficies, conflictos y acabado

En el Raíl se usa la cara superior de las alas de la base ampliada y se protege la banda central de ±10,6045 mm. En la Mordaza, la zona útil empieza fuera de ±10,9045 mm. Para cada tornillo convencional se reserva en X la semianchura máxima del alojamiento hexagonal, 7,2/√3 mm para M4 y 5,7/√3 mm para M3 a cada lado. Los rebajes superiores pueden cruzar la reserva si mantienen 1 mm de fondo sobre el alojamiento. La búsqueda automática es acotada y puede quedar una solución manual aunque falle la búsqueda. Nunca se amplía una pieza para forzar una distribución.

Las reservas se comprueban antes de generar la malla. Al regenerar un bloque montado se consideran también los centros admisibles del Raíl, las piezas independientes y los accesos del cierre. Ante un fallo o cancelación se mantiene el original. Una corrección manual preserva el resto de centros. Un error geométrico en cualquier pestaña bloquea los STL, STEP y ZIP. Los conflictos que tengan una representación numérica válida se pueden guardar y volver a abrir.

**Ajuste avanzado · V-06.** Se guarda por componente. Se suma una sola vez al diámetro del pasante de fijación y al ancho de los oblongos. El recorrido del oblongo permanece constante. Los límites son −0,20 y +0,40 mm. El botón de retorno recupera la regla de 0 mm. El avellanado conserva la boca y el ángulo. Su profundidad hasta el pasante resulta de la mitad de la diferencia de diámetros. Los alojamientos cilíndricos, canales de tuerca, pasos de cinta, insertos, cierre M4, planos de apoyo y perfil se mantienen. El ajuste no compensa automáticamente el proceso de impresión.

**Acabado · V-05.** Chaflán de 0,3 mm a 45° en las aristas verticales de esquinas exteriores libres. En el Raíl se limita a lados ampliados con sitio suficiente fuera del cuello. En modo Orejetas se mantienen rectas las esquinas de la franja y de las orejetas. En cada mitad de la Mordaza se limita a las dos esquinas exteriores. Si la proximidad de una fijación o de su reserva impide un chaflán se omite esa esquina y se muestra un aviso. No se aplica a la interfaz, las crestas, los flancos, los asientos, las terminaciones ni la división.

## Definición y edición · E-02

- **Nuevo** inicia un Raíl independiente. **Duplicar** conserva el original en memoria y abre una copia editable. **Volver al original** recupera sus decisiones, incluidos los conflictos. Hay una sola copia activa. Guardar cada versión mediante descarga antes de cerrar o sustituir el proyecto.
- **Restablecer todo** solicita confirmación y recupera los valores iniciales de los componentes presentes, sin bloques añadidos. **Regenerar** actúa exclusivamente sobre un bloque y mantiene sus valores generales.
- Cada extremo del Raíl guarda por separado su función, perfil, longitud y resalte. La ausencia del perfil en JSON conserva el contorno recto histórico. Véase [P2.1e](ETAPA-P2-1e.md).
- [Escuadra lateral](ETAPA-P2-2.md) en A de la bipartida continua. Pared XZ de 14–120 × 14–80 mm, espesor de 2–10 mm. Un punto M4 opcional en coordenadas X y Z locales con ajuste de pasantes. La referencia de poste requiere apoyo circular de Ø12,7 mm y acceso interior de Ø8 mm.
- [Gancho abierto](ETAPA-P2-3.md) sobre A de la bipartida continua. Entrada superior, cable paralelo a X de Ø2–8 mm, longitud de 8–40 mm, holgura de 0,3 mm por lado. Se conserva la posición al desactivarlo. La escuadra usa la misma cara.
- [Tapa rígida](ETAPA-P2-4.md) opcional vinculada al gancho. Tiene cuerpo y archivos propios, apoyos a dos alturas y extracción vertical de 15 mm. No queda enclavada.
- El [esquema vigente v22](../public/project-v22.schema.json) conserva por separado el acabado y la corrección. La ausencia histórica de ajuste mantiene el acabado original al migrar. El valor cero explícito sigue distinguiéndose del valor predeterminado. El proyecto admite 64 KiB.

Los [resultados y las instrucciones de prueba](ETAPA-5.md) separan la verificación digital de las comprobaciones físicas pendientes.
