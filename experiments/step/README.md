# Ensayo local STEP · P1-B

[Acta, límites y decisión](../../docs/ETAPA-P1-1.md). El proyecto del editor no depende de este directorio. La compilación de ensayo y los lectores usan sus propios paquetes. Eliminar el directorio de ensayo y sus resultados locales deja intactas las rutas de producto.

Desde P1.11 la distribución incluye un segundo módulo WASM bajo petición. El control de P1-B verifica su aislamiento y la ausencia de solicitudes CAD durante el uso de STL. Para reproducir la distribución histórica de un único módulo utiliza la revisión de P1.1. La [verificación de producto P1-L](../../docs/ETAPA-P1-11.md) emplea ambos lectores y el muestreador de memoria de este directorio.

## Reproducción en Windows x64

Se usaron Node 24, Chrome, Python 3.11 y PowerShell 7. Desde la raíz de Picatinny, en una copia limpia, instalar los paquetes fijados y compilar el producto. Si la raíz ya tiene sus dependencias, basta con repetir las pruebas y la compilación.

```powershell
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run build
npm ci --prefix experiments/step --ignore-scripts --no-audit --no-fund
npm ci --prefix experiments/step/reader --ignore-scripts --no-audit --no-fund
python -m pip install --only-binary=:all: --target artifacts/p1-1/reader -r experiments/step/requirements.txt
$env:PYTHONPATH = (Resolve-Path 'artifacts/p1-1/reader').Path
npm --prefix experiments/step run verify
```

El ensayo ejecuta tres procesos de verificación consecutivos.

1. [Chrome y Vite](verify.mjs) sirven el ensayo y el editor en localhost, puertos 4201 y 4202. Se crean perfiles temporales. [El muestreador](memory.py) mide el proceso de Chrome de prueba y sus hijos. En el segundo perfil restringe la afinidad del proceso principal temporal a un procesador lógico. Chrome limita la memoria de cada instancia WASM con una opción de V8 que el ensayo comprueba.
2. [El lector nativo](reader/check.py) valida los ficheros contra cotas y fórmulas independientes. Guarda las referencias nominales y las mediciones. Incluye dos controles negativos.
3. [El lector de otro núcleo](reader/read.cjs) vuelve a importar los bytes originales y comprueba su geometría frente a esas mismas referencias nominales. Su dependencia se instala por separado y solo se usa como herramienta local.

Los resultados se escriben en `artifacts/p1-1/`. Consultar `study.json`, `native.json` y `brepkit.json`. Las carpetas `desktop/` y `limited/` contienen el primer y último STEP de cada serie. Si falla un paso, los ficheros de una ejecución anterior pueden seguir presentes. Solo una ejecución completa con salida correcta acredita la verificación. Los lectores cotejan los SHA-256 antes de evaluar cada archivo.

La web de producción no incorpora el prototipo, las dependencias, el lector ni las muestras. No publicar el directorio de pruebas. Los umbrales de [limits.js](limits.js) se aplican al estudio local y deben reevaluarse en hardware y redes representativos antes de la integración.
