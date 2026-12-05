# Catálogo de referencia

Se consultó el catálogo público de [Paisa Sneakers](https://www.paisasneakers.com/) el 4 de diciembre de 2026, con paginación en su herramienta pública de catálogo. La captura deduplicada incluye **279 referencias**: 254 zapatillas, 22 sandalias y 3 bolsos. Las presentaciones observadas de calzado se normalizaron a EU y los bolsos tienen presentación única. Las dos lociones de demostración conservan sus presentaciones en oz.

La captura versiona títulos, identificadores de la fuente, tallas, precios observados en COP y disponibilidad general de la ficha. Los precios son una referencia fechada. Cada producto de Medusa tiene un identificador propio con prefijo de handle `ref-` y guarda el enlace de procedencia.

## Carga

Ejecuta `npm run seed` y luego `npm run catalog:import` desde `backend`. El importador agrega fichas nuevas conservando identificadores, precios y existencias ya configurados por el operador. Las fichas arrancan con cero unidades salvo que `CATALOG_DEMO_STOCK=true` se establezca antes de la primera importación en una base de demostración. Esa opción da tres unidades de prueba por talla de cada ficha marcada disponible en la captura.

El catálogo acepta búsquedas por nombre, categorías y paginación del servidor. Las fichas importadas muestran un marcador de imagen mientras el comercio carga fotos autorizadas. Las fichas de referencia no incluyen opiniones, testimonios ni condiciones comerciales de otra tienda.
