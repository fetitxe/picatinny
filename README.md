# Picatinny · Generador de soportes civiles

**ALPHA WOLVES TACTICAL** · Un proyecto autogestionado de Alpha Wolves. *Autonomía en común.* [Identidad y formatos](docs/IDENTIDAD.md)

Abre el generador en [castellano](https://fetitxe.github.io/picatinny/es/) o [inglés](https://fetitxe.github.io/picatinny/). Cambia de idioma con el selector sin cerrar el proyecto. El ejemplo de cámara se descarga en JSON v23. [Integración bilingüe y verificaciones](docs/SEO-P3-4.md)

**Picatinny P3 · 0.31.0.** [Aceptación digital P3.6](docs/ETAPA-P3-6.md) · [Seguimiento de incidencias](docs/SEGUIMIENTO-P3.md) · [P3.5](docs/ETAPA-P3-5.md) · [P3.4](docs/ETAPA-P3-4.md) · [P3.3](docs/ETAPA-P3-3.md) · [P3.2](docs/ETAPA-P3-2.md) · [P3.1](docs/ETAPA-P3-1.md) · [Revisión previa](docs/REVISION-PRE-P3.md). **Probar en 3D** permite inspeccionar un bloque antes de añadirlo. Cancela para volver al proyecto. Las descargas quedan bloqueadas durante la vista previa. Si una propuesta no cabe, **Ver otras propuestas** permite explorar repartos comprobados. Para incorporarlos al proyecto hay que pulsar **Añadir bloque**. El resumen de descarga identifica las fijaciones aplicadas a cada pieza. Aislar una pieza solo cambia la vista. Para descargarla sola, usa el botón de su fila.

**Antes de imprimir** revisa las capas, especialmente junto a los oblongos. Si el laminador deja abierto un extremo, mueve el centro hacia dentro y vuelve a comprobarlo. En P3.6 se han recuperado los 13 casos largos que antes fallaban en STEP. Conserva el proyecto JSON. La versión anterior P2 no abre proyectos v23. [Pruebas, ejemplos y límites](docs/ETAPA-P3-5.md)

La **Ficha de montaje** muestra las piezas del proyecto aplicado, los archivos previstos, los materiales que debes conseguir aparte y las medidas por comprobar. Pulsa **Imprimir** para obtener una copia. Si hay errores, la ficha indica qué corregir. Guarda también el JSON para recuperar el proyecto.

Generador web de soportes modulares para fotografía, observación y dispositivos de uso civil. Puedes configurar un **Raíl**, una **Mordaza** o ambos, inspeccionarlos en un visor común y descargar sus modelos por separado. **Componentes auxiliares** permite añadir un tope deslizante por lado.

**[Abrir Picatinny](https://fetitxe.github.io/picatinny/es/) · [Abrir sin métricas](https://fetitxe.github.io/picatinny/es/?analytics=off) · [English guide](docs/GUIDE.md)**

**Antecedentes de P2.** [Pruebas, límites y reversión de 0.30.0](docs/ETAPA-P2-8.md) · [Revisión de propiedad industrial e intelectual](docs/REVISION-PI.md). Para orientar una cámara se mantiene la interfaz AMPS para una articulación comprada. La rótula propia queda aplazada y los aligeramientos siguen desactivados.

### Empezar por una tarea en P3

Puedes continuar en el editor o elegir **Superficie**, **Objeto** o **Conjunto**. En **Biblioteca → Por tarea** y en la guía de configuración encontrarás los mismos 21 ejemplos. Cada ficha indica qué se obtiene, las medidas que conviene comprobar y cuántas piezas incluye la descarga.

- Para un tubo, elige **Superficie → Fijar un Raíl a un tubo**. Mide el diámetro exterior y la sección de las bridas. La descarga contiene el Raíl y el puente inferior.
- Para un cable, prueba **Objeto → Cubrir un cable con una tapa**. Comprueba el diámetro y el espacio vertical para retirarla.
- Para ver cómo se unen los componentes, abre **Conjunto → Montar un Raíl y una Mordaza**. Comprueba la huella del objeto y la longitud de apoyo.

**Abrir copia** conserva el proyecto anterior en esta pestaña. **Volver a mi proyecto** recupera sus parámetros, incluida una duplicación o un borrador con conflictos. Si cambias de ejemplo se mantiene el mismo punto de retorno. Guarda el JSON del ejemplo antes de volver si quieres conservar tus cambios. La memoria se pierde al recargar o cerrar. Descarga también la colección si has modificado sus fichas.

La [colección de diez ejemplos de P2](public/collection-p2.json) contiene proyectos actualizados a v23. Importarla completa sustituye la colección en memoria. En P3 se puede abrir cada ejemplo sin importarla. Los proyectos v1–v22 se convierten a [v23](public/project-v23.schema.json) al guardar. P2 no abre v23.

**Referencia histórica · P0 · 0.6.0.** Los dos componentes comparten el [catálogo de fijaciones](docs/CATALOGO.md). La Mordaza mantiene el cierre M4 × 30 con localización en una ranura. Consulta los [resultados de aceptación](docs/ETAPA-6.md) y el alcance de las [pruebas digitales de Weaver](docs/MORDAZA.md). Falta contrastar los prototipos con muestras físicas.

**Exportación CAD.** [Fuentes y licencias de Open CASCADE Technology](https://fetitxe.github.io/picatinny/sources/) · [Distribución de STEP](docs/DISTRIBUCION-OCCT.md) · [Historial de P1](docs/ETAPA-P1-12.md). La versión aparece en el pie del editor. Elige **STL** para la malla de impresión o **STEP** para un sólido analítico en milímetros. El [acta de exportación CAD](docs/ETAPA-P1-11.md) recoge la cobertura y las pruebas de relectura.

Abre el [ejemplo con cierre M3](docs/ejemplo-p2-5a.json) en el editor. Cambia **Mordaza → Accionamiento** a M4. El pasante manual a 6,5 mm del eje invade la reserva. Se conserva el borrador y se bloquea la exportación CAD. Vuelve a M3 o aleja el punto hasta 7 mm. El M3 deja más juego longitudinal. Usa una llave recta de 2,5 mm desde A y sustituye la tuerca desde B. Comprueba el acceso y el ajuste en el montaje real.

En **Cierre transversal** puedes elegir varios tornillos, pomos o levas. El reparto tiene en cuenta las ranuras y el movimiento de cada mando. Si editas los centros a mano se mantienen ante un conflicto. Comprueba los salientes de cabeza y tuerca cuando reduzcas la anchura. Activa **Solo aristas** para inspeccionar las aberturas.

La Mordaza admite [pomo manual o leva rápida](docs/ETAPA-P1-10.md) conservando el cierre M4 × 30 como opción inicial. La vista montada permite inspeccionar el recorrido y la reserva de espacio.

La [sujeción segmentada](docs/ETAPA-P1-9.md) permite repartir de dos a seis zonas bajo un cuerpo superior continuo por pieza. Funciona con ambas divisiones transversales. La [Mordaza tripartida continua](docs/ETAPA-P1-8.md) añade un cuerpo central y dos laterales. La bipartida sigue siendo la opción inicial. El Raíl permite un [asiento cóncavo y un puente inferior rígido para tubo](docs/ETAPA-P1-7.md). La cara inferior del Raíl y las caras superiores de la Mordaza admiten [rebajes para cinta, discos magnéticos y preparación radial para mecanizado](docs/ETAPA-P1-6.md). El Raíl permite [orejetas laterales](docs/ETAPA-P1-5.md) integradas y fijaciones opcionales. Se conservan el [tope desmontable](docs/ETAPA-P1-4.md), la [biblioteca portable](docs/ETAPA-P1-3.md), el [inventario de piezas](docs/ETAPA-P1-0.md) y la [inspección 3D](docs/ETAPA-P1-2.md).

**Prueba el ejemplo.** En la guía del editor, descarga el [conjunto con avellanados, oblongos, insertos y tuercas laterales](public/example-project.json). Cárgalo con **Abrir JSON**. Aísla la mitad A de la Mordaza para inspeccionar la entrada de la tuerca. Usa **Duplicar** antes de probar una distribución alternativa. En **Ajuste avanzado**, la corrección del diámetro se aplica al componente seleccionado.

El cálculo y los archivos se gestionan localmente, sin cuenta. Puedes cambiar de español a inglés en la cabecera. La preferencia de idioma es el único dato que guarda la aplicación en el navegador. Consulta [cómo se limita la telemetría y cómo publicar](docs/ARQUITECTURA.md).

## Configurar el primer Raíl

Usa Node 24 y npm desde la raíz de este repositorio.

```sh
npm ci
npm test
npm run build
npm run preview
```

Abre [el editor](https://fetitxe.github.io/picatinny/). Cambia la longitud o el número de ranuras y comprueba el sobrante por lado. Elige los extremos y la base. Usa **Perfil** para inspeccionar la ampliación lateral y **Frente** para ver el reparto longitudinal. Con **Abrir JSON** puedes recuperar [el ejemplo de base asimétrica](public/example-rail.json). La guía de la página ofrece la misma descarga.

En **Fijaciones**, prueba [el ejemplo con AMPS y bridas](public/example-fixings.json). Pulsa **Editar centros** y modifica un punto. Al estrechar la base, los puntos personalizados se mantienen. Si hay conflictos, pulsa cada diagnóstico para corregirlo o usa **Regenerar** en el bloque correspondiente. Consulta las [referencias, reglas y límites](docs/FIJACIONES.md).

### Elegir el perfil de cada extremo

Abre el [ejemplo de extremos distintos](docs/ejemplo-p2-1e.json). En **Frente** se aprecia la pendiente. En la vista superior se distingue el ancho de la punta. El cuerpo de seis ranuras mide 60,0456 mm. Las prolongaciones de 5 y 10 mm llevan el total a 75,0456 mm sin mover las ranuras ni prolongar la base.

- **Sin extremo** deja el lado disponible para un tope desmontable.
- **Libre** permite la entrada longitudinal. En **Suave** solo los 2 mm interiores prolongan el apoyo. La Mordaza continua necesita apoyo a lo largo de todo su cuerpo. En una segmentada se comprueba cada zona y el cuerpo superior puede cubrir la punta rebajada sin sobrepasarla.
- **Con tope** mantiene el resalte interior elegido, entre 0,01 y 50 mm. El perfil suave redondea las esquinas y desciende hacia el exterior. Toda la Mordaza debe quedar antes del resalte. Comprueba el acceso y la retención con la contraparte real.

Los proyectos nuevos empiezan con ambos lados desactivados y **Suave** preseleccionado. Los anteriores se abren en **Recto**, incluso en los lados inactivos. Cada lado conserva sus ajustes. **Suave** admite de 5 a 100 mm y **Recto** de 0,01 a 100 mm. Si el cambio deja la longitud fuera de rango, puedes guardar el borrador y corregirla o recuperar el perfil anterior.

### Perforar el centro del Raíl

Abre el [ejemplo con dos topes y Mordaza segmentada](docs/ejemplo-p2-1c.json) o empieza con el Raíl inicial. En una base plana elige **Tornillería → Fijación central**. Cada bloque admite de 1 a 8 puntos M3, M4 o M5. Combina pasantes, oblongos longitudinales, asientos cilíndricos, avellanados a 90°, tuercas reemplazables desde +Y e insertos ciegos desde abajo. Solo los dos tipos de asiento reservan una cabeza instalada. Comprueba los herrajes de la contraparte. Los puntos automáticos pueden desplazarse para evitar los topes. Los personalizados se mantienen hasta que los edites o regeneres su bloque.

Para un panel civil ya ranurado, elige **Distribución → Panel · paso de 20 mm** y entre 2 y 8 puntos. El [ejemplo editable](docs/ejemplo-p2-5b.json) usa tres centros en X = −20, 0 y +20 mm. Con dos conserva los exteriores. Los intervalos pueden saltar posiciones. Si editas X, respeta múltiplos de 20 mm entre centros o regenera solo el bloque. Comprueba el panel, los herrajes y el acceso antes de instalar el Raíl y después la Mordaza.

**Editar centros** permite mover X entre ranuras. Y permanece en cero. Un guion indica que no hay posiciones. La lista de la Mordaza aparece al incluirla en el proyecto. Si hay un conflicto, conserva el borrador JSON y corrige X, cambia la altura o regenera solo el bloque. Fija primero el Raíl y desmonta los topes y la Mordaza antes de volver a acceder a los tornillos. Verifica la herramienta real, la longitud de los tornillos y la superficie de montaje.

### Añadir y repetir fijaciones

En el Raíl abre **Fijaciones**. En la Mordaza usa **Fijaciones del objeto**. Puedes añadir hasta doce bloques por componente, incluso varios de la misma variante. Las flechas cambian el orden de la lista y conservan los centros.

| Familia | Qué elegir |
|---|---|
| Tornillería | Elige métrica y variante. Los taladros laterales circulares admiten una cantidad o el patrón de cuatro puntos AMPS. Para oblongos ajusta el recorrido y la orientación. |
| Paso de cinta | Brida de 5,2 × 1,8 mm o correa de 13 × 2 mm como medidas iniciales del hueco. Cambiar el preajuste de un bloque existente conserva sus medidas y vuelve a comprobar los límites. |
| Alojamientos de cara | Cinta adhesiva, imán de disco o preparación radial. Comprueba el fondo en la vista inferior del Raíl o superior de la Mordaza. |

Si **Añadir bloque** está desactivado, lee el motivo. **Revisar medida** lleva al campo que debes ajustar. Si el editor ofrece **Añadir para editar**, el reparto automático no encontró una solución completa. Añade puntos a mano o cambia los parámetros. Un bloque incompatible ya creado permanece editable y se puede guardar en un borrador.

Para comprobarlo, elige una base ampliada de 60 mm y doce ranuras. Añade dos bloques de pasantes M4. En el segundo, coloca P1 sobre P1 del primero. El diagnóstico identifica ambos bloques. Regenera solo el segundo y comprueba que el primero conserva sus centros.

## Probar la Mordaza y el conjunto

Abre el [ejemplo de conjunto](public/example-assembly.json) o pulsa **Mordaza → Añadir Mordaza** en el proyecto inicial. Desplaza la división, comprueba los contactos en **Perfil** y selecciona cada mitad en el visor o en **Piezas**. **Mostrar y centrar todo** hace visibles todas las piezas y mantiene el modo de inspección. Puedes crear una Mordaza sola en su pestaña cuando aún no está presente o quitar el Raíl de un conjunto.

### Probar los accionamientos

1. Añade la Mordaza. En **Cierre transversal → Accionamiento**, elige **Pomo manual**. En **Montada**, mueve el control de 0° a 360° para aflojar una vuelta. El vástago sigue ocupando una ranura.
2. Cambia a **Leva rápida**. En **Planta**, prueba 0°, 45° y 90°. El contorno ámbar muestra la reserva de giro hacia −Y. Revisa el aviso de vuelo de la arandela. **Ver mando** permite ocultar la guía.
3. Prueba una anchura de 78 mm. El editor conserva la leva y bloquea la exportación geométrica. Guarda el borrador o cambia a pomo. Volver a **Tornillo M4 × 30** recupera los alojamientos del cierre inicial.
4. Antes de fabricar, comprueba los [herrajes, apoyos y espacio de maniobra](docs/ACCIONAMIENTOS.md) con el dispositivo real. Los herrajes se excluyen del STL. Abrir la leva deja el eje en su sitio.

### Probar la sujeción segmentada

1. Añade la Mordaza al Raíl de seis ranuras. En **Sujeción longitudinal**, elige **Segmentada**. El esquema muestra dos zonas de 10 mm en el cuerpo de 24 mm. El primer círculo identifica el localizador.
2. En **Frente** observa el hueco inferior. En **Sección → X**, compara el cierre en −5,0038 mm, el hueco en +0,9962 mm y el segundo apoyo en +6,9962 mm. Las cifras del visor se miden desde el Raíl. Los campos X1 y X2 se miden desde el centro de la Mordaza.
3. Cambia X2 a 4 mm. El diagnóstico de separación bloquea las descargas geométricas. Prueba 5 mm o pulsa **Regenerar zonas** para sustituir solo los centros. Las fijaciones se conservan y vuelven a comprobarse.
4. Prueba **Tripartida** con la misma distribución. Para seis zonas de 10 mm, usa al menos 67 mm de cuerpo y un Raíl con espacio suficiente, por ejemplo de diez ranuras. Con **Continua** se guardan las zonas inactivas. **Quitar ajustes de zonas** pide confirmación.
5. Activa **Segundo tornillo elevado** con cierre convencional. Usa la misma métrica en ambos. El tornillo inferior ocupa una ranura y el elevado cruza la zona más alejada. Prueba 16 mm de altura con M4 y después M3. Solo M3 conserva 1 mm sobre su alojamiento a esa altura. Desactiva el segundo tornillo antes de elegir sujeción continua, pomo o leva.

### Orientar una cámara con una base comercial

Abre la [configuración AMPS de P2.7](docs/ejemplo-p2-7.json) en el editor. La Mordaza bipartida usa cuatro insertos M4 a 90°. Fija la placa después de cerrar la Mordaza y retírala antes de separar las mitades. La [ficha de montaje](docs/ETAPA-P2-7.md) distingue las cotas publicadas de los calibres de prueba. Comprueba los apoyos, el tornillo y el recorrido del dispositivo real. La articulación comercial queda fuera de las descargas.

### Probar la unión en V y la placa de instrumentación

Abre el [ejemplo editable de P2.6](docs/ejemplo-p2-6.json). En **Mordaza → División transversal**, activa o desactiva **Unión en V** y observa el perfil. La altura mínima para la V es 17,8 mm. En la bipartida A entra en B. En la tripartida el cuerpo C entra en A y B. La guía mantiene juego lateral. Verifica las tolerancias con una probeta.

En **Fijaciones del objeto → Tornillería → Insertos**, elige **Cuerpo central** para una fila de 1–8 insertos M3, M4 o M5. La propuesta usa Y = 0. Ajusta X e Y con **Editar centros** y revisa el fondo indicado. El ejemplo usa dos M3 en X = ±10 mm. La placa de prueba y sus tornillos quedan fuera del CAD.

Al pasar a **Bipartida**, el bloque central sigue visible en conflicto. Vuelve a **Tripartida** para recuperar el destino o elige **Laterales** y revisa los centros. Si son manuales podrás corregirlos uno a uno o regenerar solo ese grupo.

### Probar la Mordaza tripartida

1. En **Mordaza → División transversal**, selecciona **Tripartida**. La división de la bipartida queda guardada. El esquema identifica A en −Y, C en el centro y B en +Y.
2. En **Explosionada** se separan los laterales y C sigue centrado. Vuelve a **Montada** y activa **Sección → X** en la posición que indique el montaje. Con seis ranuras y las medidas iniciales, introduce −5,0038 mm. En **Perfil** se ve el canal abierto bajo C. Con el tornillo inicial, la cabeza entra por A y la tuerca se sustituye por B tras retirar el tornillo.
3. En **Fijaciones del objeto → Alojamientos de cara**, añade un imán y establece una sola posición. Si un apoyo personalizado pierde su cara, pulsa el diagnóstico y revisa la pieza de destino. Puedes asignarlo, modificar Y o regenerar todo ese grupo. Si atraviesa una junta, primero coloca el apoyo en una sola pieza.
4. Comprueba los tres STL del ZIP de la Mordaza. Añadir el Raíl inicial produce cuatro archivos en el conjunto. Usa **Duplicar** antes de editar si quieres volver al original durante la sesión.

El [estudio de la sección y el acceso](docs/P1-8-ESTUDIO.md) explica los márgenes y las limitaciones de estas comprobaciones digitales.

### Probar la base curva

1. En **Raíl → Base inferior**, activa **Asiento para tubo**. El tubo de control empieza en Ø25 mm y la cuerda en 15,6718 mm. El espesor de 3 mm se mide en el centro y aumenta hasta 5,761 mm en los bordes del arco. Elige **Perfil** para inspeccionarlo.
2. Activa **Puente inferior rígido**. El editor añade material local donde lo necesitan los dos M4 y lo une a las orejetas existentes. El resto del Raíl conserva su ancho. Ajusta la posición X desde el centro del cuerpo o pulsa **Centrar**.
3. En **Sección** selecciona el eje X y la posición 0 mm para ver ambos asientos y los dos pasantes. En **Explosionada** la contraparte baja en Z. El ZIP del Raíl contiene dos STL. La Mordaza sigue disponible de forma independiente.
4. Prueba Ø15 mm. El ancho de apoyo automático pasa a 12 mm. Añade pasos para bridas flexibles con o sin puente. Revisa en sección que la trayectoria quede libre de otros cortes.

El tubo discontinuo del esquema y los herrajes son referencias de control. Elige y comprueba la longitud real de los M4, los accesos, el contacto y el ajuste antes de usar las piezas. Consulta las [cotas y comprobaciones de P1-H](docs/ETAPA-P1-7.md).

### Probar los alojamientos de cara

1. En el Raíl inicial de seis ranuras elige **Alojamientos de cara → Cinta adhesiva** y pulsa **Añadir bloque**. Pulsa **Ver desde abajo** para inspeccionar el rebaje de 30 × 12,4 × 0,3 mm. El largo y la orientación se pueden cambiar.
2. Elige **Imán de disco**. Al espesor inicial de 3 mm le falta fondo. Sube el espesor a 4,2 mm, pulsa **Añadir bloque** y comprueba los dos alojamientos de Ø10,3 × 3,2 mm. Las dimensiones de la base siempre las eliges tú.
3. En otro proyecto, elige base ampliada de 26 mm de ancho, espesor de 17 mm y **Patrón radial ⅜″**. Pulsa **Ver desde abajo**. Se reserva una cara plana de Ø22 mm para ocho localizadores y un pretaladro central de Ø7,9375 × 16 mm. **El STL sale sin rosca**. Requiere mecanizado y verificación posterior.
4. Para probarla por arriba, usa una Mordaza sola de 46 × 48 × 27 mm con división centrada. Añade la preparación, elige cantidad 2 y pulsa **Ver desde arriba**. Cada mitad tiene una preparación independiente y su propio STL.

La planta mantiene +Y hacia arriba. Al mirar la pieza desde abajo en el visor, +Y apunta hacia abajo. Para editar, usa los centros locales del componente. Regenerar sustituye solo el reparto del bloque elegido. Consulta las [referencias, reservas y límites físicos](docs/FIJACIONES-DE-CARA.md).

### Probar las orejetas

1. En el Raíl de seis ranuras, elige **Base inferior → Orejetas**. Aparecen dos orejetas rectangulares de 18 × 16 mm por lado, sin perforaciones. Se exportan integradas en el STL del Raíl.
2. Prueba un solo lado o ajusta la cantidad, el largo y la salida de cada lado. Los centros X se miden desde el centro del cuerpo. Editar uno fija todos los de ese lado. **Regenerar lado** recupera su reparto uniforme tras confirmar.
3. En **Fijaciones**, añade **Pasantes**. Pulsa **Editar centros** y escribe 0 en X de P1. La planta marca el hueco en rojo. Puedes guardar el borrador. Corrige el centro o regenera el bloque de pasantes para recuperar la descarga.

Para probar la **Franja ampliada**, abre el [ejemplo con cuatro pasantes AMPS](docs/ejemplo-p2-1d.json). El ancho continuo es de 26 mm. Cada orejeta sobresale 6 mm desde ese borde, con un ancho total de 38 mm. Si cambias la salida de ambos lados al valor inicial de 16 mm, el ancho total pasa a 58 mm. Al activar **Ajustar cada lado por separado** puedes modificar las dos ampliaciones desde el cuello. Cada ampliación y su salida suman como máximo 100 mm.

Una reserva puede ocupar parte de la franja y parte de la orejeta. Si la boca de una tuerca cruza un escalón, desplaza su centro X hasta que encuentre un borde uniforme. La fijación central y el asiento de tubo requieren otra base.

### Probar los topes

1. Con el Raíl inicial de seis ranuras, abre **Componentes auxiliares**. Añade el tope izquierdo. Añade el derecho y vuelve a **Raíl** para ver sus posiciones.
2. Añade la Mordaza. En **Explosionada** los topes se separan longitudinalmente y las mitades de la Mordaza se abren a los lados. Puedes aislar y descargar un tope, los dos juntos o el conjunto de cinco piezas.
3. Reduce el Raíl a cuatro ranuras. El tope izquierdo interfiere con la Mordaza. Guarda y abre el JSON para comprobar el conflicto. Recupera las seis ranuras o retira ese tope para volver a descargar geometría.

Consulta el [montaje y las limitaciones](docs/ETAPA-P1-4.md). Sigue pendiente el ensayo físico.

### Inspeccionar el interior

1. Carga el [ejemplo](public/example-project.json). Pulsa **Explosionada** y ajusta la distancia de cada mitad de la Mordaza. El Raíl queda fijo.
2. Pulsa **Sección** y elige **Planta**. Con **Z** y **Conservar −Z**, escribe **3,6** mm y aísla la mitad A. El ámbar señala el material que corta el plano. Se ven la entrada lateral de la tuerca y el taladro. Sube a **10** mm para comparar el pasante con el alojamiento ciego.
3. Pulsa **Montada** o usa **Esc** desde el visor o los controles de inspección para recuperar todas las piezas centradas. Las descargas conservan la geometría completa y su posición nominal.

### Orientar un poste óptico a 90°

Abre el [ejemplo de escuadra con dos topes](docs/ejemplo-p2-2.json) o elige **Mordaza → Apéndice de la Mordaza → Escuadra lateral** con la bipartida continua y el cierre convencional. La pared queda centrada a lo largo de X y enrasada con el exterior −Y de A. Empieza maciza, con 20 mm de longitud, 20 mm de altura sobre la cara superior y 4 mm de espesor. Si sobresale o invade un chaflán, acórtala o alarga la Mordaza.

Activa **Pasante M4 para poste óptico** para perforar desde dentro. El diámetro inicial es 4,5 mm y admite la corrección de los pasantes. Edita X desde el centro y Z hacia arriba desde la cara superior. **Centrar de nuevo** sustituye solo el punto y pide confirmación. Desactivar la pared o el pasante conserva sus datos. Si cambias de arquitectura, puedes guardar el conflicto y recuperar el punto al volver.

Para la comprobación digital se cierra primero la Mordaza. El extremo M4 del [Newport M-SP-1](https://www.newport.com/p/M-SP-1) apoya en el exterior y el tornillo entra desde dentro. Retira el poste antes de abrir. Comprueba en las piezas reales la ausencia de espárrago, la profundidad de rosca, la longitud de tornillo y el acceso. El poste y el recorrido recto de Ø8 mm son referencias del visor. El ZIP de la Mordaza solo incluye A y B.

### Guiar un cable sin enhebrar el conector

Abre el [ejemplo de gancho y dos topes](docs/ejemplo-p2-3.json) o elige **Mordaza → Apéndice de la Mordaza → Gancho abierto**. Usa la bipartida continua con cierre convencional y deja la escuadra desactivada. El gancho queda integrado en A, por el lado −Y. Elige el diámetro del cable de 2 a 8 mm y la longitud del gancho de 8 a 40 mm. El eje X parte del centro de la Mordaza. **Centrar gancho** recupera únicamente su posición automática.

El cable [Basler 2200000620](https://docs.baslerweb.com/basler-cable-usb3-microb-sl-a-s) de Ø5,7 mm máximo da una abertura de 6,3 mm. Cierra la Mordaza, coloca el cable paralelo a X y bájalo desde arriba. Usa el deslizador del visor para comprobar el tramo local. Retíralo en orden inverso. De forma predeterminada la guía queda abierta. Para rodear el cable con una brida, usa los pasos de cinta. Comprueba el montaje real, el espacio de los conectores y el radio de curvatura fuera del tramo. El cable y su recorrido quedan fuera del STL y STEP.

Para rodear el cable, activa **Añadir tapa rígida guiada** o abre el [ejemplo con tapa](docs/ejemplo-p2-4.json). Coloca la tapa después del cable. Para desmontar, sube la tapa 15 mm y retírala antes de sacar el cable. Reserva espacio sobre todo el puente. La tapa está apoyada y puede levantarse libremente. No tiene cierre ni garantiza retención.

El deslizador levanta primero la tapa y después el cable. El STL y el STEP de la tapa conservan su posición de montaje, incluso con el visor a mitad de recorrido. Al desactivar el gancho se conserva la selección. Los conflictos activos bloquean el modelo y permiten guardar el borrador JSON si sus campos son válidos.

## Recorrer los ocho ejemplos

En **Biblioteca → Ejemplos** abre una copia. Las ocho fichas están en v23. Las cuatro primeras reproducen las geometrías de P0 y las otras cuatro recorren las novedades de P1. Puedes descargar los mismos JSON en la guía del editor.

| Proyecto | Qué probar |
|---|---|
| [Raíl](public/example-rail.json) y [AMPS y bridas](public/example-fixings.json) | Compara el perfil al cambiar la base. Revisa los márgenes de los pasos. |
| [Montaje básico](public/example-assembly.json) y [Fijaciones mixtas](public/example-project.json) | Separa las mitades en la vista explosionada y secciona el canal lateral. Vuelve al montaje. |
| [Orejetas con patrón AMPS](public/example-lugs.json) | Modifica la distribución de un lado. Comprueba qué reservas conservan material. |
| [Cinta y dos imanes](public/example-faces.json) | Gira el Raíl y examina el fondo de los rebajes con una sección. |
| [Mordaza con pomo](public/example-knob.json) | Observa las dos zonas inferiores por mitad y el espacio de giro. |
| [Conjunto de siete piezas](public/example-complete.json) | Aísla la contraparte de tubo, los tres cuerpos y los dos topes. La arandela de la leva sobresale del apoyo. Comprueba el espacio real antes de cualquier montaje. |

Guarda el proyecto y la colección por separado. El editor lee proyectos v1–v23. La colección mantiene su esquema v1 y convierte todas las entradas a v23 al abrirla. Si alguna falla o el resultado excede el límite, se conserva íntegra la colección anterior. P1 solo lee proyectos hasta v11, incluso en las colecciones. Los proyectos admiten 64 KiB y las colecciones hasta 100 entradas y 1 MiB. El inventario admite hasta 16 piezas y 16 MiB de mallas en conjunto. Cada STL o STEP admite 16 MiB y cada ZIP 32 MiB. Si el cálculo de malla agota sus 15 s, guarda el JSON y pulsa **Recalcular**. Si STEP agota sus 60 s, reintenta o elige STL.

## Usar la biblioteca

1. Pulsa **Biblioteca → Ejemplos**. Elige **Abrir copia** en una ficha. Puedes probar cambios sin alterar el ejemplo.
2. En **Biblioteca → Mi colección**, elige **Añadir proyecto actual**. Escribe un título y, si quieres, etiquetas separadas por comas. También puedes añadir un borrador con conflictos si admite **Guardar JSON**.
3. Busca por título o etiqueta y filtra por componentes. **Duplicar** crea otra ficha independiente. **Editar ficha** cambia el título y las etiquetas. Para conservar cambios de geometría, añade el proyecto editado como una nueva ficha.
4. **Descargar colección** guarda todas las fichas, incluidas las ocultas por los filtros, en `picatinny_library_v1.json`. Usa **Abrir colección** para recuperarlas. El proyecto que tengas en el editor se conserva.

La colección permanece en memoria hasta salir de la página. Descárgala antes de recargar o cerrar. **Guardar JSON** y **Abrir JSON** siguen dedicados al proyecto individual. Consulta el [esquema de colección v1](public/library-v1.schema.json) y los [límites de lectura](docs/ETAPA-P1-3.md).

## Guardar y verificar

En la compilación local, el selector junto al botón de descarga cambia el formato para el conjunto, los grupos y las piezas. **STL** es el valor inicial. **STEP** carga el motor CAD bajo petición, unos 23 MB en bruto. Puedes cancelar durante la carga o entre piezas. Si falla, selecciona STL o vuelve a intentar con una pieza. Una descarga de varias piezas genera un ZIP. Descomprímelo e importa los archivos en el mismo sistema de coordenadas, sin centrado individual. Los cortes de inspección, las separaciones visuales y los herrajes de referencia quedan fuera.

**Guardar JSON** descarga siempre un proyecto v23, incluso al quitar opciones o recuperar el original de una copia. Mantiene el acabado, la corrección del diámetro, los bloques personalizados, los puntos retirados, los ajustes inactivos y los conflictos representables. Puedes volver a abrir un borrador y corregirlo. La exportación geométrica queda bloqueada si hay errores. La cámara, el recorrido de inspección y las mallas quedan fuera del JSON. Cada STL se abre en milímetros. Los ZIP contienen archivos independientes en posición nominal, incluidas las piezas ocultas. Guarda el JSON antes de salir.

Para repetir los ensayos usa `npm run verify:rail`, `npm run verify:fixings`, `npm run verify:assembly`, `npm run verify:catalog` y, con Chrome instalado, `npm run verify:browser` después de compilar. Las evidencias locales quedan en `artifacts/` separadas por etapa. Para la placa sintética se mantienen `npm run verify:plate` y la página de desarrollo `/picatinny/plate.html`.

## Documentación

- [Especificación de la etapa 0](docs/ETAPA-0.md) · decisiones confirmadas, comportamiento del editor, límites y responsabilidades.
- [Fuentes y comprobaciones dimensionales](docs/REFERENCIAS.md) · procedencia de las medidas, referencias civiles aceptadas para los ensayos y protocolo para registrar resultados.
- [Casos de aceptación](docs/ACEPTACION.md) · ejemplos con resultados esperados y condiciones para avanzar.
- [Verificación de la etapa 1](docs/ETAPA-1.md) · resultados, reproducción y límites del ensayo.
- [Primer Raíl](docs/RAIL.md) · interpretación de cotas, campos, convenciones y límites del editor.
- [Verificación de la etapa 2](docs/ETAPA-2.md) · resultados de geometría, archivos, navegadores y repetición.
- [Fijaciones del Raíl](docs/FIJACIONES.md) · catálogo, reservas, edición, regeneración y definición v2.
- [Verificación de la etapa 3](docs/ETAPA-3.md) · combinaciones, conflictos, STL, navegadores y reproducción.
- [Mordaza y conjunto](docs/MORDAZA.md) · cierre, división, posición, comprobaciones de Weaver y archivos.
- [Verificación de la etapa 4](docs/ETAPA-4.md) · recorridos, relectura independiente y reproducción.
- [Catálogo y ajustes](docs/CATALOGO.md) · fijaciones del Raíl y la Mordaza, acceso de tuerca, ajuste de diámetro, chaflanes y proyectos v4.
- [Verificación de la etapa 5](docs/ETAPA-5.md) · pruebas de cada variante, reserva del cierre, archivos y reproducción.
- [Aceptación de P0](docs/ETAPA-6.md) · resultados AC-01 a AC-14, inspección de tráfico y verificación del sitio.
- [Inventario y continuidad de P1.0](docs/ETAPA-P1-0.md) · pruebas P1-A, límites y reproducción con `npm run verify:inventory` después de compilar.
- [Viabilidad de STEP en P1.1](docs/ETAPA-P1-1.md) · cuatro muestras analíticas y dos lectores externos. El ensayo se mantiene fuera del editor y de la distribución web.
- [Inspección 3D de P1.2](docs/ETAPA-P1-2.md) · prueba P1-C, controles y resultados de `npm run verify:inspection`.
- [Biblioteca portable de P1.3](docs/ETAPA-P1-3.md) · prueba P1-D, formato y resultados de `npm run verify:library`.
- [Componentes auxiliares de P1.4](docs/ETAPA-P1-4.md) · prueba P1-E, montaje, conflictos y resultados de `npm run verify:auxiliary`.
- [Orejetas y superficies útiles de P1.5](docs/ETAPA-P1-5.md) · prueba P1-F, control del contorno, JSON v6 y resultados de `npm run verify:lugs`.
- [Alojamientos de cara de P1.6](docs/ETAPA-P1-6.md) · prueba P1-G, preparación de mecanizado, JSON v7 y resultados de `npm run verify:faces`.
- [Superficie cilíndrica y abrazadera de P1.7](docs/ETAPA-P1-7.md) · prueba P1-H, sección, contraparte, JSON v8 y resultados de `npm run verify:tube`.
- [Sujeción segmentada de P1.9](docs/ETAPA-P1-9.md) · prueba P1-J, dos arquitecturas, edición de zonas, JSON v10 y resultados de `npm run verify:zones`.
- [Mordaza tripartida continua de P1.8](docs/ETAPA-P1-8.md) · prueba P1-I, cierre, cambio de cara, JSON v9 y resultados de `npm run verify:tripart`.
- [Exportación STEP de P1.11](docs/ETAPA-P1-11.md) · prueba P1-L, matriz de cobertura, límites y reproducción de los lectores externos.
- [Accionamientos de P1.10](docs/ETAPA-P1-10.md) · prueba P1-K, trayectorias, reservas, JSON v11 y resultados de `npm run verify:controls`.
- [Fijación central de P2.1c](docs/ETAPA-P2-1c.md) · alturas, posiciones disponibles y pruebas de acceso.
- [Unión en V, insertos centrales y comparativa de laminado](docs/ETAPA-P2-6.md) · [ejemplo de conjunto](docs/ejemplo-p2-6.json).
- [Segundo cierre y panel de 20 mm](docs/ETAPA-P2-5b.md) · [ejemplo de conjunto](docs/ejemplo-p2-5b.json).
- [Cierre M3 de P2.5a](docs/ETAPA-P2-5a.md) · [consulta pendiente para paneles ranurados](docs/CONSULTA-INTERFAZ-RANURADA.md).
- [Tapa rígida de P2.4](docs/ETAPA-P2-4.md) · asiento, acceso, archivo y verificaciones.
- [Gancho abierto de P2.3](docs/ETAPA-P2-3.md) · abertura, recorrido del cable y pruebas de acceso.
- [Escuadra lateral de P2.2](docs/ETAPA-P2-2.md) · instalación, acceso y comprobaciones de STL y STEP.
- [Extremos independientes de P2.1e](docs/ETAPA-P2-1e.md) · perfiles, apoyos y recorrido de montaje.
- [Orejetas sobre franja ampliada de P2.1d](docs/ETAPA-P2-1d.md) · prueba de apoyo continuo, límites y canales laterales.
- [Migración de P2.1a](docs/ETAPA-P2-1a.md) y [familias y disponibilidad de P2.1b](docs/ETAPA-P2-1b.md) · archivos históricos, edición independiente y pruebas.
- [Arquitectura y despliegue](docs/ARQUITECTURA.md) · flujo de datos, versiones, privacidad, integración continua y publicación manual.

## Dependencias

El codificador ZIP adapta el de Killflash y conserva el [aviso MIT de HEXA contributors](public/licenses/HEXA.txt). Funciona localmente sin importar archivos del otro proyecto.

La aplicación ejecuta Manifold 4.0.0 en un worker y representa las mallas con Three.js 0.187.0. STEP usa [replicad-opencascadejs 1.2.1](public/licenses/OCCT.txt) en un segundo worker, con el [texto de LGPL 2.1](public/licenses/OCCT-LGPL.txt). Ajv precompila el validador del archivo local. Playwright se utiliza para las pruebas. Se incluyen las licencias de [Manifold](public/licenses/MANIFOLD.txt), [Three.js](public/licenses/THREE.txt) y [Ajv](public/licenses/AJV.txt). La cabecera identifica al autor como fetitxe. El editor es independiente de los fabricantes citados como fuentes.

Una comprobación geométrica identifica problemas del modelo. El ajuste físico depende también de las contrapartes, el proceso y los ejemplares medidos. Este proyecto excluye las aplicaciones sobre armas, el cálculo de resistencia y la certificación de piezas.

[Apoyar el proyecto en Ko-fi](https://ko-fi.com/alphawolves)
