# Picatinny · Alpha Tactical

Generador web de soportes modulares para fotografía, observación y dispositivos de uso civil. Permitirá configurar un **Raíl**, una **Mordaza** o ambos, inspeccionar las piezas en un visor común y descargar sus modelos por separado. Los **Componentes auxiliares** se incorporarán conforme se verifiquen.

**Estado · Etapa 1 de P0.** Se puede inspeccionar una placa sintética, comparar dos cortes y exportar el sólido en STL. Esta etapa verifica la generación y la visualización. El Raíl y la Mordaza todavía no están implementados. El destino previsto para el sitio es [fetitxe.github.io/picatinny](https://fetitxe.github.io/picatinny/).

## Probar la placa

Usa Node 24 y npm desde la raíz de este repositorio.

```sh
npm ci
npm test
npm run build
npm run preview
```

Abre [la versión local](http://127.0.0.1:4186/picatinny/). Alterna **Pasante** y **Caras coincidentes**, inspecciona el modelo y descarga un STL por caso. El modo **Dividir la placa** debe impedir la descarga. El panel de detalles muestra el número de revisión, las medidas de control y los tiempos del motor.

Para generar los dos archivos y el informe de rendimiento sin navegador, ejecuta `npm run verify:plate`. Los resultados se guardan en `artifacts/stage1/`. La verificación adicional con Trimesh se describe en el [informe de la etapa 1](docs/ETAPA-1.md).

## Documentación de partida

- [Especificación de la etapa 0](docs/ETAPA-0.md) · decisiones confirmadas, comportamiento del editor, límites y responsabilidades.
- [Fuentes y comprobaciones dimensionales](docs/REFERENCIAS.md) · procedencia de las medidas, referencias civiles aceptadas para los ensayos y protocolo para registrar resultados.
- [Casos de aceptación](docs/ACEPTACION.md) · ejemplos con resultados esperados y condiciones para avanzar.
- [Verificación de la etapa 1](docs/ETAPA-1.md) · resultados, reproducción y límites del ensayo.

## Dependencias

La aplicación ejecuta Manifold 4.0.0 en un worker y representa las mallas con Three.js 0.187.0. Se incluyen las licencias de [Manifold](public/licenses/MANIFOLD.txt) y [Three.js](public/licenses/THREE.txt). La firma gráfica y la paleta proceden de los maestros de Alpha Tactical.

Una comprobación geométrica identifica problemas del modelo. El ajuste físico depende también de las contrapartes, el proceso y los ejemplares medidos. Este proyecto excluye las aplicaciones sobre armas, el cálculo de resistencia y la certificación de piezas.

[Apoyar el proyecto en Ko-fi](https://ko-fi.com/fetitxe)
