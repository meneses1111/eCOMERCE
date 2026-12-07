# eCOMERCE · Rastro

Tienda de demostración en español para Colombia. El catálogo incluye zapatillas en tallas EU, lociones en onzas líquidas y accesorios. Cada variante tiene precio en COP e inventario propios.

[Leer la documentación del proyecto](docs/README.md) · [Historial de versiones](CHANGELOG.md)

![Portada de la tienda de demostración Rastro](docs/demo/portada.png)

## Cómo explorar el proyecto

- [Consultar la versión de demostración](https://github.com/meneses1111/eCOMERCE/releases/tag/v0.1.0) para ver el alcance del catálogo, la compra simulada, el seguimiento y las reseñas de pedidos entregados.
- [Ver un pedido de demostración entregado y con reseña registrada](docs/demo/seguimiento-resena.png). El recorrido empieza con un pago simulado y termina con la reseña de la compra entregada.
- [Seguir la guía de uso](docs/manual.md) para reproducir el recorrido en local. Wompi está configurado en modo de pruebas.
- [Revisar las pruebas automatizadas](docs/pruebas.md) y los [resultados de GitHub Actions](https://github.com/meneses1111/eCOMERCE/actions/workflows/ci.yml).

## Estructura

| Carpeta | Responsabilidad |
| --- | --- |
| `storefront/app` | Portada, colección, bolsa, club y seguimiento en Next.js |
| `storefront/lib` | Cliente de la Store API y tipos compartidos |
| `backend/src/scripts` | Creación de la región Colombia y catálogo de demostración |
| `backend/src/api` | Registro del club, consulta del seguimiento y eventos de Wompi |
| `backend/src/modules/wompi` | Checkout alojado, validación de transacciones y proveedor de pagos |

## Desarrollo local

Usa Node.js 22.22 o 24 LTS, npm y PostgreSQL. Crea una base PostgreSQL vacía y ajusta `DATABASE_URL` a tu instalación.

1. En `backend`, copia `.env.example` a `.env`. Genera valores distintos para `JWT_SECRET`, `COOKIE_SECRET` y `TRACKING_SECRET`. Puedes ejecutar `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` por cada valor.
2. En `backend`, ejecuta los comandos de preparación. Copia el valor de `MEDUSA_PUBLISHABLE_KEY` que imprime el seed.

   ```sh
   npm ci
   npx medusa db:migrate
   npm run seed
   npm run catalog:import
   npm run dev
   ```

3. En `storefront`, copia `.env.example` a `.env.local` y pega la llave publicable en `MEDUSA_PUBLISHABLE_KEY`. Instala y ejecuta la web.

   ```sh
   npm ci
   npm run dev
   ```

La tienda se abre en http://localhost:8000 y el panel administrativo en http://localhost:9000/app. Crea tu usuario local del panel con `npx medusa user --help` desde `backend`. El grupo **Club Rastro** aparece cuando se registra la primera solicitud. El formulario guarda la solicitud y esta versión no envía correos.

La [carga de catálogo](docs/catalogo.md) explica cómo habilitar existencias de demostración para las referencias. El comprador puede reseñar productos entregados desde su enlace de seguimiento. El operador modera las reseñas desde la sección **Reseñas** de Medusa.

En el panel, el equipo de la tienda crea el cumplimiento del pedido, añade la guía al marcar el envío y confirma la entrega. El cliente consulta esos cambios con el enlace que se genera al comprar. La guía se registra manualmente desde Medusa.

## Wompi sandbox

La configuración inicial permite crear pedidos simulados. El proveedor incluido también admite el Web Checkout de Wompi en pruebas. Los medios que aparecen allí dependen de lo que habilite la cuenta de comercio, entre ellos PSE y tarjetas.

1. Configura `WOMPI_PUBLIC_KEY`, `WOMPI_INTEGRITY_SECRET` y `WOMPI_EVENTS_SECRET` de sandbox en `backend/.env`. Mantén los secretos del lado del servidor.
2. Arranca Medusa y habilita **Wompi** para la región Colombia desde el panel si ya inicializaste la base en modo simulado. Si siembras una base nueva con las llaves configuradas, el seed habilita el proveedor.
3. Usa `PAYMENT_PROVIDER=pp_wompi_checkout` en `storefront/.env.local`. Configura `STOREFRONT_URL` en ambos servicios con el origen de la web de pruebas.
4. Configura la URL pública HTTPS de eventos de sandbox con la ruta `/hooks/wompi` del backend. La pasarela verifica el importe y la referencia del pedido. El backend confirma la transacción con Wompi antes de registrarla en Medusa.

Consulta la documentación de [Checkout Web](https://docs.wompi.co/docs/colombia/widget-checkout-web/), [eventos de Wompi](https://docs.wompi.co/docs/colombia/eventos/) y [datos de prueba](https://docs.wompi.co/docs/colombia/datos-de-prueba-en-sandbox/). Este proyecto trabaja en modo de demostración o sandbox. Los cobros reales y los reembolsos requieren implementación y verificación de producción.

## Verificación

Ejecuta `npm run build` en ambas carpetas. Consulta el [registro de pruebas](docs/pruebas.md) para ver el alcance y los resultados locales.

El catálogo, las imágenes, los nombres, los precios y el envío son de demostración. La [referencia visual y las imágenes](docs/diseno.md) documentan las decisiones de la portada.
