# Picatinny · Alpha Tactical

Generador web de soportes modulares para fotografía, observación y dispositivos de uso civil. Permitirá configurar un **Raíl**, una **Mordaza** o ambos, inspeccionar las piezas en un visor común y descargar sus modelos por separado. Los **Componentes auxiliares** se incorporarán conforme se verifiquen.

**Estado · Etapa 3 de P0.** Puedes configurar el Raíl con o sin fijaciones, editar centros, inspeccionar el sólido y guardar la pieza en STL o su definición en JSON. La primera distribución combina pasantes M3 a M5, el patrón AMPS de cuatro puntos y pasos de brida. La Mordaza, el resto del catálogo y la publicación quedan para etapas posteriores. El destino previsto es [fetitxe.github.io/picatinny](https://fetitxe.github.io/picatinny/).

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

**Guardar JSON** conserva la configuración y los conflictos representables. El editor usa [v1](public/rail-v1.schema.json) sin fijaciones y [v2](public/rail-v2.schema.json) con bloques. **Descargar STL** guarda la pieza de la revisión válida. Ábrela en milímetros. Guarda el JSON antes de salir para continuar en otra sesión.

Para repetir los ensayos del Raíl usa `npm run verify:rail`, `npm run verify:fixings` y, con Chrome instalado, `npm run verify:browser` después de compilar. Las evidencias locales quedan en `artifacts/stage2/` y `artifacts/stage3/`. Para la placa sintética se mantiene `npm run verify:plate` y la página de desarrollo `/picatinny/plate.html`.

## Documentación de partida

- [Especificación de la etapa 0](docs/ETAPA-0.md) · decisiones confirmadas, comportamiento del editor, límites y responsabilidades.
- [Fuentes y comprobaciones dimensionales](docs/REFERENCIAS.md) · procedencia de las medidas, referencias civiles aceptadas para los ensayos y protocolo para registrar resultados.
- [Casos de aceptación](docs/ACEPTACION.md) · ejemplos con resultados esperados y condiciones para avanzar.
- [Verificación de la etapa 1](docs/ETAPA-1.md) · resultados, reproducción y límites del ensayo.
- [Primer Raíl](docs/RAIL.md) · interpretación de cotas, campos, convenciones y límites del editor.
- [Verificación de la etapa 2](docs/ETAPA-2.md) · resultados de geometría, archivos, navegadores y repetición.
- [Fijaciones del Raíl](docs/FIJACIONES.md) · catálogo, reservas, edición, regeneración y definición v2.
- [Verificación de la etapa 3](docs/ETAPA-3.md) · combinaciones, conflictos, STL, navegadores y reproducción.

## Dependencias

La aplicación ejecuta Manifold 4.0.0 en un worker y representa las mallas con Three.js 0.187.0. Ajv precompila el validador del archivo local. Playwright se utiliza para las pruebas. Se incluyen las licencias de [Manifold](public/licenses/MANIFOLD.txt), [Three.js](public/licenses/THREE.txt) y [Ajv](public/licenses/AJV.txt). La firma gráfica y la paleta proceden de los maestros de Alpha Tactical.

Una comprobación geométrica identifica problemas del modelo. El ajuste físico depende también de las contrapartes, el proceso y los ejemplares medidos. Este proyecto excluye las aplicaciones sobre armas, el cálculo de resistencia y la certificación de piezas.

[Apoyar el proyecto en Ko-fi](https://ko-fi.com/fetitxe)
