# Picatinny · ALPHA WOLVES TACTICAL

**Alpha Wolves** es el colectivo fundador. **Autonomía en común** es el lema. Picatinny conserva su nombre y su ámbito de soportes de uso civil. La nueva identidad se aplica a la [firma de cabecera](../public/brand/alpha-wolves-tactical.svg), al título, al pie, a la documentación y al nombre visible de la página en las métricas. Se mantienen los créditos de autoría.

## Lectura y escritura de archivos

Conservar literalmente `alpha-tactical.picatinny` y `alpha-tactical.picatinny.library`. Son identificadores de formato presentes en proyectos y bibliotecas. Deben seguir coincidiendo en los esquemas, lectores, escritores, ejemplos y pruebas. Cualquier migración futura debe especificar la retrocompatibilidad y probarse por separado.

El cambio de denominación deja intactos los modelos, la geometría, los archivos de referencia y los créditos de exportaciones anteriores. La [revisión de propiedad industrial e intelectual](REVISION-PI.md) conserva su contexto y fecha.

## Posicionamiento internacional

Aplicar la estrategia común de ALPHA WOLVES TACTICAL a la portada del generador. La consulta de partida en inglés es «Picatinny rail generator». En castellano usar «generador de raíles y mordazas Picatinny». Explicar el uso civil con un soporte para cámara y distinguir STL de STEP.

- SEO-01. Antes de cambiar el idioma de la raíz, registrar títulos, H1 y rutas de la versión desplegada. Revisar cobertura, consultas y uso por idioma. Distinguir las descargas de componentes de los archivos de proyecto.
- SEO-02. Servir HTML en inglés y castellano con título, descripción y H1 ya traducidos, enlaces de idioma, canónicas propias, alternativos recíprocos y sitemap. Mantener fuera del índice las configuraciones del usuario. Probar ambos idiomas bajo la ruta de despliegue, incluidos visor, exportadores, placa, biblioteca y exclusión de métricas.

Estas condiciones corresponden a la siguiente entrega de posicionamiento. La referencia pública es la versión 0.30.0. Validar los cambios por separado de la revisión funcional en curso.

## Antes de publicar

Con Node 24, ejecutar `npm run build` y `node --test tests/metrics.test.js tests/migration.test.js tests/release.test.js`. Comprobar los proyectos v1–v22, la biblioteca v1 y el modo sin métricas. Revisar el título de la página principal y el de la placa.

La actualización pública de identidad se ha preparado con P1 0.18.0, en la revisión [799a63e](https://github.com/fetitxe/picatinny/commit/799a63ebc1ebbebada629930c8b5e69ec6a0654f). P1 incorporó el enlace de apoyo en [a929119](https://github.com/fetitxe/picatinny/commit/a92911911c04f5649f1a5408416742c8204d1657). La [versión 0.30.0](ETAPA-P2-8.md) conserva la firma y el enlace de apoyo a [Alpha Wolves](https://ko-fi.com/alphawolves). En P1 las cabeceras STL originales garantizan la equivalencia binaria. En P2 se mantiene la cabecera neutra de la revisión de diseño.

[Volver a Picatinny](../README.md)
