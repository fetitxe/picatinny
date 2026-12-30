# Picatinny · SEO-01 y SEO-02 en P3.4

**Revisión local** · ALPHA WOLVES TACTICAL · 29 de diciembre de 2026 · rama `revision-pre-p3` · versión 0.30.0 · proyectos v23

[Castellano](http://127.0.0.1:4173/picatinny/es/) · [English](http://127.0.0.1:4173/picatinny/) · [Ejemplo de cámara](http://127.0.0.1:4173/picatinny/camera.json) · [Ficha de montaje](ETAPA-P3-4.md) · [Seguimiento](SEGUIMIENTO-P3.md)

## Qué comprobar en la revisión

1. Abre el ejemplo de cámara con **Abrir JSON**. Revisa las tres piezas en el visor. Aísla una, cambia de idioma y vuelve atrás. El cambio conserva el proyecto y la vista.
2. Abre la ficha y recorre el historial de idiomas. La ficha debe seguir abierta y traducida. Comprueba los archivos y los materiales antes de imprimirla.
3. En **Empezar por una tarea**, elige una copia de ejemplo. Cambia de idioma y vuelve al proyecto anterior. En una prueba de fijación pendiente, la ficha, el guardado y la descarga permanecen bloqueados hasta cancelar o aplicar.
4. Si necesitas continuar después de recargar, guarda primero el JSON y tu biblioteca. El selector mantiene el trabajo en memoria. Una recarga completa inicia otra sesión.

## SEO-01 · Referencias y límites

El piloto tomó como referencia pública P2 en `41c550a`. En la consulta original la raíz respondía con el documento castellano y el H1 vacío. Faltaban la canónica y los alternativos. La ruta castellana y el mapa devolvían 404. Es una observación histórica del piloto. La referencia de equivalencia de esta integración es la compilación local de P3.4 inmediatamente anterior al cambio.

La prueba local usa el puerto 4173 y mantiene las URL públicas previstas en los metadatos. No se ha desplegado ni se han solicitado indexación o altas de sitios. Quedan pendientes la decisión definitiva de rutas, las comprobaciones HTTP públicas tras una futura autorización, las consolas de búsqueda y la medición. Umami sigue sin identificador activo. Las pruebas de eventos interceptan peticiones con una configuración de ensayo. No se han medido impresiones, visitas ni posiciones.

## SEO-02 · Implementación

- El [complemento de compilación](../src/site-build.js) genera HTML estático a partir de una sola plantilla y los [textos de cada idioma](../src/site.js). Inglés y x-default provisional en `/picatinny/`, castellano en `/picatinny/es/`. Cada documento incluye título, descripción, H1, canónica propia, enlaces recíprocos y navegación de teclado sin JavaScript. El [mapa](http://127.0.0.1:4173/picatinny/sitemap.xml) incluye las dos canónicas.
- El idioma lo determina la ruta al abrir y al navegar por el historial. El selector actualiza la URL en la misma sesión. El título del proyecto sigue como H2. Se conservan el visor, los borradores, la tarea seleccionada, la biblioteca, la propuesta y la ficha. Las rutas de recursos y módulos parten de la raíz del producto.
- La captura es del visor. La reproducción local coincide byte a byte con [la imagen](../src/camera-preview.png). La descarga toma la entrada `p2-7` de la [colección v23](../public/collection-p2.json). El [original v22](ejemplo-p2-7.json) queda como referencia de importación.
- El paquete de fuentes incluye las tres definiciones que requiere el compilador de esquemas. La distribución local no contiene datos de sesiones ni los expedientes de verificación.

## Pruebas

| Comprobación | Resultado local |
| --- | --- |
| Compilación y distribución | 322 pruebas unitarias, ninguna omitida. Diez descargas de fuentes y WASM verificadas. Los 63 archivos de la compilación coinciden en la copia de prueba, el árbol integrado y la reconstrucción desde el paquete de fuentes. Vite mantiene el aviso de fragmentos de más de 500 kB. |
| HTML y navegación | Tres pruebas del control común, validación bilingüe e identidad correctas. Sin JavaScript se recorrieron ambos idiomas a 320, 390, 768, 1024 y 1366 px en Chrome y WebKit. En el editor se comprobaron historial, ruta frente a preferencia guardada, errores, selección, visor, biblioteca, tarea, propuesta y ficha. |
| [Equivalencia](../scripts/check_seo.py) | 40 comparaciones frente a P3.4 anterior en ambos motores e idiomas. Ocho JSON y 16 STL idénticos. En 16 STEP se normalizaron solo fecha e identificador del traductor. Se comprobaron los nombres y los contenidos de los ZIP, los módulos de cálculo, WASM y la colección. |
| [Ficha](../scripts/verify-p3-4.mjs) | 140 casos en doce perfiles de Chrome 159 y WebKit 27.2 en castellano e inglés, a 320, 390 y 1440 px. Seis PDF A4 de Chrome, siete páginas. Se comprobaron estilos de impresión, controles de teclado, tacto emulado, lector virtual y reglas seleccionadas de axe. |
| [Reimportación](../scripts/check_p3_4.py) | P3.4 pasó la comprobación de 50 parejas STL/STEP, 24 posiciones y 94 parejas de componentes. Se repitieron también P3.1 con 16 parejas STL/STEP y P3.2 con 12. |
| Regresión | P3.1 y P3.2 en 12 y 16 perfiles respectivamente. P3.3 con 72 casos y comprobaciones de retorno. Inventario, placa, visor, WebGL, biblioteca, privacidad, descarga, cancelación, recuperación de WASM y cuatro ciclos de actualización y retorno desde P0 y P1. |
| Servidor local | HTTP 200 para ambos idiomas. En Chrome se abrió el ejemplo, la ficha y las descargas JSON y ZIP de STL y STEP. Sin infracciones de axe en las regiones SEO examinadas. |

**Incidencia C abierta.** Los dos motores rechazaron el STEP de [este caso](p3-0/C.json). Se verificó el aviso en la ficha y la igualdad de los bytes de STL y JSON antes y después. Se mantiene la comprobación de integridad. La ronda humana, el lector nativo, el CAD de destino, el laminado y el ajuste físico siguen pendientes.

## Repetición

Usar los [requisitos y la matriz de P3.4](ETAPA-P3-4.md) y el entorno de P3.2. Para la equivalencia se necesita la copia anterior a la integración en `artifacts/seo/baseline`. Conservarla antes de reconstruir. Los ensayos de actualización requieren las distribuciones P0 y P1. Ejecutar en una copia de pruebas para mantener el servidor de revisión disponible.

```powershell
$env:VITE_PICATINNY_UMAMI_ID=''
npm test
npm run build
python scripts/distribute-cad.py
python ../IDENTIDAD/produccion/test_seo.py -v
python ../IDENTIDAD/produccion/verificar_seo.py dist --base https://fetitxe.github.io/picatinny/
python ../IDENTIDAD/produccion/verificar_transicion.py
foreach ($engine in 'chrome','webkit') {
  $env:RAIL_BROWSER=$engine
  node scripts/verify-seo.mjs
  node scripts/verify-release.mjs
  node scripts/verify-release.mjs --p1
}
python scripts/check_seo.py
node --expose-gc scripts/verify-plate.mjs
$env:P3_DIST="$PWD/dist"
$env:P3_C_OUT="artifacts/p3-4"
node scripts/verify-p3-0-step.mjs
```

La prueba histórica de actualización llama P2 al destino en sus registros. En esta ejecución recibió la compilación de P3.4 con las dos rutas y proyectos v23. El servidor sirve los 73 archivos verificados. Conserva además el JS y el CSS anteriores con sus nombres de contenido para las pestañas abiertas. La nueva compilación no los referencia. El expediente local `artifacts/seo-p34/evidencias.zip` reúne informes, capturas y resultados. Los perfiles de navegador y las dependencias se excluyen.
