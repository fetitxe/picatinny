# Picatinny · Alpha Tactical

Generador web de soportes modulares para fotografía, observación y dispositivos de uso civil. Puedes configurar un **Raíl**, una **Mordaza** o ambos, inspeccionarlos en un visor común y descargar sus modelos por separado. El catálogo de **Componentes auxiliares** permanece vacío.

**Estado · Etapa 4 de P0.** La Mordaza continua tiene dos mitades y división desplazable. Un solo tornillo comercial M4 × 30 comparte cierre y localización. El Raíl conserva sus grupos de pasantes, AMPS y bridas. La validación adicional de Weaver cubre el paso del vástago en dos secciones ideales. Consulta [qué se ha comprobado](docs/ETAPA-4.md) antes de usar los modelos. El destino previsto es [fetitxe.github.io/picatinny](https://fetitxe.github.io/picatinny/).

## Configurar el primer Raíl

Usa Node 24 y npm desde la raíz de este repositorio.

```sh
npm ci
npm test
npm run build
npm run preview
```

Abre [la versión local](http://127.0.0.1:4186/picatinny/). Cambia la longitud o el número de ranuras y comprueba el sobrante por lado. Elige los extremos y la base. Usa **Perfil** para inspeccionar la ampliación lateral y **Frente** para ver el reparto longitudinal. Con **Abrir JSON** puedes recuperar [el ejemplo de base asimétrica](public/example-rail.json). La guía de la página ofrece la misma descarga.

En **Fijaciones**, prueba [el ejemplo con AMPS y bridas](public/example-fixings.json). Pulsa **Editar centros** y modifica un punto. Al estrechar la base, los puntos personalizados se mantienen. Si hay conflictos, pulsa cada diagnóstico para corregirlo o usa **Regenerar** en el bloque correspondiente. Consulta las [referencias, reglas y límites](docs/FIJACIONES.md).

## Probar la Mordaza y el conjunto

Abre el [ejemplo de conjunto](public/example-assembly.json) o pulsa **Mordaza → Añadir Mordaza** en el proyecto inicial. Desplaza la división, comprueba los contactos en **Perfil** y selecciona cada mitad en el visor o en **Piezas**. **Mostrar y centrar todo** recupera la vista montada. Puedes crear una Mordaza sola en su pestaña cuando aún no está presente o quitar el Raíl de un conjunto.

**Guardar JSON** conserva la configuración y los conflictos representables. Se usa [v1](public/rail-v1.schema.json) para un Raíl sin fijaciones, [v2](public/rail-v2.schema.json) para un Raíl con bloques y [v3](public/assembly-v3.schema.json) para proyectos con Mordaza. Cada STL se abre en milímetros. Los ZIP contienen archivos independientes en posición nominal, incluidas las piezas ocultas. Guarda el JSON antes de salir.

Para repetir los ensayos usa `npm run verify:rail`, `npm run verify:fixings`, `npm run verify:assembly` y, con Chrome instalado, `npm run verify:browser` después de compilar. Las evidencias locales quedan en `artifacts/stage2/`, `artifacts/stage3/` y `artifacts/stage4/`. Para la placa sintética se mantienen `npm run verify:plate` y la página de desarrollo `/picatinny/plate.html`.

## Documentación de partida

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

## Dependencias

El codificador ZIP adapta el de Killflash y conserva el [aviso MIT de HEXA contributors](public/licenses/HEXA.txt). Funciona localmente sin importar archivos del otro proyecto.

La aplicación ejecuta Manifold 4.0.0 en un worker y representa las mallas con Three.js 0.187.0. Ajv precompila el validador del archivo local. Playwright se utiliza para las pruebas. Se incluyen las licencias de [Manifold](public/licenses/MANIFOLD.txt), [Three.js](public/licenses/THREE.txt) y [Ajv](public/licenses/AJV.txt). La firma gráfica y la paleta proceden de los maestros de Alpha Tactical.

Una comprobación geométrica identifica problemas del modelo. El ajuste físico depende también de las contrapartes, el proceso y los ejemplares medidos. Este proyecto excluye las aplicaciones sobre armas, el cálculo de resistencia y la certificación de piezas.

[Apoyar el proyecto en Ko-fi](https://ko-fi.com/fetitxe)
