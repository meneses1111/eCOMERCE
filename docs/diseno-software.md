# Diseño de software

## Componentes

| Ubicación | Responsabilidad |
| --- | --- |
| `storefront/app` | Portada comercial, catálogo, bolsa, seguimiento y reseñas |
| `storefront/lib` | Contrato HTTP, tipos de la web y utilidades de presentación |
| `backend/src/api` | Adaptación de peticiones, controles de acceso y respuesta |
| `backend/src/modules/wompi` | Firma de checkout, confirmación y proveedor de pagos Medusa |
| `backend/src/modules/reviews` | Persistencia y reglas de unicidad de reseñas |
| `backend/src/scripts` | Datos de demostración e incorporación de catálogo |

## Contratos principales

| Petición de la web | Entradas | Resultado |
| --- | --- | --- |
| `GET /api/tienda` | Cookie de bolsa | Bolsa actual o bolsa vacía |
| `POST /api/tienda` | Acción, variante o datos de envío | Bolsa recalculada o destino de checkout/seguimiento |
| `POST /api/seguimiento` | Código | Estado de pago, envío y opciones de reseña cuando sean aplicables |
| `POST /api/club` | Correo y consentimiento | Confirmación de registro |
| `POST /api/resenas` | Código, ID de producto, estrellas y comentario opcional | Confirmación de envío a moderación |
| `GET /api/resenas?producto=…` | ID de producto | Reseñas publicadas |

El cliente usa identificadores opacos. La web valida entradas iniciales y el servidor de Medusa aplica reglas de negocio. El navegador recibe la URL de checkout y salidas limitadas del seguimiento. La respuesta pública de reseñas omite datos personales y referencias del pedido.

## Escenarios de fallo

- **Inventario insuficiente:** Medusa rechaza la operación y la interfaz conserva la bolsa para que el comprador ajuste cantidades.
- **Evento inválido:** se rechaza antes de consultar o aplicar un resultado. Si Wompi falla temporalmente, la petición de evento puede reintentarse.
- **Pedido sin entrega:** la opción de reseñar sigue oculta y el servidor rechaza la acción directa.
- **Reseña repetida:** el índice único evita duplicados incluso con peticiones concurrentes.
- **Comentario sensible o impropio:** la reseña pendiente se examina en el panel antes de publicarse.

## Verificación

Los contratos se prueban mediante el flujo de compra y la API real en un entorno de prueba. Las decisiones de diseño visual se describen en [Diseño visual](diseno.md). Los límites de la versión están en [Pruebas](pruebas.md).
