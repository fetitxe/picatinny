# Estudio de orejetas sobre base ampliada

La [entrega P2.1d](ETAPA-P2-1d.md) incorpora esta variante al editor. El estudio siguiente recoge la propuesta original de P1.5.

**Recomendación.** La variante es viable como geometría. Conviene conservar la anchura continua elegida y medir la salida de cada lado desde el borde real de esa base. Antes de ofrecerla hace falta comprobar el apoyo y las salidas laterales en el contorno escalonado. El editor de [P1.5](ETAPA-P1-5.md) mantiene las orejetas sobre núcleo mínimo y la base ampliada por separado.

## Qué cambia al mover el origen de la salida

En P1.5 el borde del núcleo está a 7,8359 mm del eje. Una orejeta de 16 mm acaba a 23,8359 mm. Si se mantuviera esa cota absoluta al ampliar a 36 mm simétricos, solo sobresaldría 5,8359 mm. A 50 mm quedaría completamente dentro de la base. Medir desde el borde actual mantiene los 16 mm útiles y permite explicar al usuario cómo se calcula la anchura total. A cambio, aumentan el ancho y la cantidad de material.

## Medición independiente

Se ejecutó `node experiments/lugs/verify-extended.mjs` desde la raíz con las dependencias del proyecto. El [experimento](../experiments/lugs/verify-extended.mjs) usa Manifold y las cotas del [Raíl](RAIL.md) y del [catálogo](CATALOGO.md). Se excluye de la aplicación. Se ensayaron placas de 60,0456 mm en X y 1 mm de espesor, con cuatro rectángulos de 18 × 16 mm desde los bordes, centrados en X = ±15,0114 mm. No se modelaron el perfil superior, el acabado, los extremos ni los taladros.

La prueba compara una reserva circular de cabeza M4 de 7 mm de diámetro, teselada en 128 lados, en dos posiciones a Y = +17,2202 mm. Se midió por intersección la fracción del disco que cubre la placa. El área total se contrastó también con el producto del largo por la anchura continua más 1 152 mm² de orejetas.

| Ancho continuo (mm) | Ancho total (mm) | Área total (mm²) | Entre orejetas, X = 0 | Sobre orejeta, X = +15,0114 |
| ---: | ---: | ---: | ---: | ---: |
| 15,6718 | 47,6718 | 2 093,0226 | 0 % | 100 % |
| 26 | 58 | 2 713,1856 | 0 % | 100 % |
| 36 | 68 | 3 313,6416 | 64,07 % | 100 % |
| 50 | 82 | 4 154,2800 | 100 % | 100 % |

A 36 mm, el centro intermedio cae sobre la base. El disco abarca Y = 13,7202 a 20,7202 mm y el material acaba a 18 mm. Aprobar solo por el centro dejaría una parte sin apoyo. A 50 mm el mismo disco intermedio está cubierto. Exigir siempre una orejeta en esa X descartaría una posición cubierta por la zona continua. El 100 % indica cobertura geométrica en planta, previa a márgenes, otras reservas y accesibilidad.

## Salida lateral de tuerca reemplazable

La segunda prueba parte de la placa de 50 mm. Se midió el material adicional entre Y = 25 y 41 mm que atraviesa una franja de 7,2 mm de ancho, equivalente a la salida M4.

| Centro X (mm) | Superficie adicional en la franja | Interpretación |
| ---: | ---: | --- |
| 0 | 0 mm² | La boca termina en el borde de la base. |
| 6,0114 | 57,6 mm² | El canal cruza el escalón. Una mitad termina antes que la otra. |
| 15,0114 | 115,2 mm² | El canal debe recorrer 16 mm adicionales hasta el borde exterior. |

En el segundo caso, dividir 57,6 entre 7,2 da 8 mm de longitud **media**. Usar esa cifra para cortar el canal dejaría material en la trayectoria de extracción. Recomiendo excluir las bocas que crucen un escalón hasta verificar el vaciado, la retención lateral y el recorrido completo de entrada y salida.

## Condiciones para una futura ampliación

1. Mantener la anchura y la asimetría de la base ampliada como parámetros propios. Mostrar el ancho total y revisar el límite por lado sumando la salida. Conservar la lectura exacta de v6 al introducir la nueva opción.
2. Formar la unión de zona continua y orejetas. Validar la huella completa con su margen frente al borde local, incluido el caso de una reserva repartida entre las dos zonas. Revisar la distribución automática, los accesos del conjunto y el volumen realmente retirado por cada canal.
3. Probar lados independientes, cruces de escalones y los umbrales de cobertura antes y después de mover una orejeta. Conservar los grupos manuales durante los cambios. Repetir las mediciones sobre STL, con y sin fijaciones, y verificar la recarga de las versiones anteriores.

El estudio se limita al modelo digital. Quedan pendientes la aprobación de esta variante y las comprobaciones físicas de fabricación y montaje civil.
