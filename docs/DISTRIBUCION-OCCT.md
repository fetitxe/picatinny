# P1 · Revisión de distribución de Open CASCADE Technology

**Resultado técnico favorable para la distribución con fuentes · 0.18.0 · 22 de diciembre de 2026.** El usuario aceptó digitalmente [P1.12](ETAPA-P1-12.md). La revisión conserva la versión, el binario CAD, las reglas y los formatos aceptados. Añade avisos, fuentes descargables y comprobaciones de entrega.

## Procedencia comprobada

Se comparó el paquete npm fijado en el [bloqueo](../package-lock.json) con el [árbol de Replicad identificado por gitHead](https://github.com/sgenoud/replicad/tree/5e4ad9bb5a35bb9ae0571e91c25fa1897ba0570c/packages/replicad-opencascadejs). El manifiesto de npm añade el propio campo gitHead. El JS de un hilo, el WASM, los tipos y la licencia coincidieron byte a byte.

Se repitió el enlace en Linux amd64 con la imagen 3.1.0 de un hilo, sin red y con las capacidades del contenedor retiradas. Se usaron el YAML renderizado y los seis ficheros C++ originales. El [informe del enlazador](../public/sources/provenance.json) identifica 248 símbolos solicitados, las dependencias y las herramientas. Su marca temporal procede de la compilación base. Se usaron las 49 bibliotecas precompiladas de la imagen. Se reprodujo el enlace y la optimización final. No se repitió desde cero la compilación C++ de las 49 bibliotecas.

| Archivo antes de Vite | SHA-256 reproducido |
|---|---|
| replicad_single.wasm | `a9335919fa64bfeaee3e241d3139ad134022682429c6688e20d8ca12093d33d9` |
| replicad_single.js | `465b68c209b416396857fad30a6e33e7f5407907373cfe240c194af6d80c4a1d` |
| replicad_single.d.ts | `6fe4a9f55d73132526214cf13dc8be3628a29aafbcf2844437dca46c726c4c06` |

La imagen `ghcr.io/taucad/opencascade.js@sha256:dea5b58a92f8a44a5ffbdf6c1a04349217f6b939a9876a0a5f46822bd308d36b` declara la [revisión del generador](https://github.com/taucad/opencascade.js/tree/341fa789f49ce73db76a0209d89ae518cc64a52d). Coincide con el informe, que identifica OCCT V8_0_1, FreeType 2.13.0, RapidJSON y Emscripten 6.0.5. Las advertencias de API obsoleta al enlazar no alteraron los bytes. Vite agrupa el JS con el worker STEP y copia el WASM de 22 942 327 bytes sin cambios.

## Material que acompaña al programa

Se tomó como referencia la [LGPL 2.1, apartados 1, 2, 4 y 6](https://gcc.gnu.org/onlinedocs/libiberty/Library-Copying.html) y la [excepción de la revisión de OCCT](https://github.com/Open-Cascade-SAS/OCCT/blob/b8f597c677811d1f9f4d8a97f5ae2825c0353a42/OCCT_LGPL_EXCEPTION.txt) que trata el material de cabeceras. Se eligió facilitar el acceso equivalente a las fuentes y materiales de reenlace en el mismo sitio. Esta revisión técnica no constituye un dictamen jurídico.

- El editor identifica Open CASCADE Technology al seleccionar STEP y enlaza las [fuentes y licencias](https://fetitxe.github.io/picatinny/sources/) desde el aviso y la guía. Se incluyen [LGPL 2.1](../public/licenses/OCCT-LGPL.txt), [aviso y permisos de sustitución](../public/licenses/OCCT.txt), excepción de OCCT, avisos de FreeType y de las dependencias y bibliotecas de ejecución. Cada descarga es independiente del uso normal del editor.
- La distribución incluye el código de OCCT, generador y parches, enlaces, configuración y plantillas, seis envoltorios, dependencias fijadas, fuentes de ejecución y archivos necesarios para recompilar Picatinny. El directorio de descargas se mantiene separado de los proyectos del usuario. No se distribuyen credenciales, pruebas locales ni datos de sesión.
- Se instaló el editor en una carpeta limpia a partir de `picatinny.zip`. Tras sustituir el JS y el WASM por los recién enlazados, la compilación reprodujo los 46 archivos de la aplicación byte a byte. El empaquetado posterior añade diez entradas, incluidas las sumas de comprobación.

## Procedimiento de publicación

1. Ejecuta `npm ci --ignore-scripts --no-audit --no-fund`, `npm test` y `npm run build`. Para una redistribución, añade siempre `python scripts/distribute-cad.py` al final. Las dos automatizaciones lo hacen. Se comprueban las huellas de los archivos fuente, sus revisiones Git, las dependencias, los módulos de npm y el WASM entregado. Un cambio en los archivos generados por el proveedor requiere revisar las diferencias antes de actualizar las huellas.
2. Sigue las instrucciones de la [página de fuentes](../public/sources/index.html) para sustituir los enlaces. El [generador de la entrega](../scripts/distribute-cad.py) usa una lista explícita de entradas y genera las sumas por archivo en `dist/sources/SHA256SUMS.txt`. Los archivos descargados de origen se conservan en `artifacts/distribution/` para repeticiones locales.
3. Comprueba `npm run verify:live -- --local` con `npm run preview`. Después de la validación en main, publica únicamente mediante el flujo manual. Repite `npm run verify:live` en la URL pública. Comprueba el SHA-256 del WASM y las descargas del índice de fuentes frente al manifiesto servido. Conserva los archivos de usuario en su versión de origen según el [plan de reversión](ETAPA-P1-12.md).

El alcance sigue siendo geométrico y civil. Sin ensayo físico. Umami queda desactivado.
