# Diseño de base de datos

## Modelo lógico

```mermaid
erDiagram
    PRODUCT ||--o{ PRODUCT_VARIANT : contiene
    PRODUCT_VARIANT ||--o{ PRODUCT_VARIANT_PRICE_SET : enlaza
    PRICE_SET ||--o{ PRICE : define
    PRODUCT_VARIANT ||--o{ PRODUCT_VARIANT_INVENTORY_ITEM : enlaza
    INVENTORY_ITEM ||--o{ INVENTORY_LEVEL : mantiene
    CART ||--o{ CART_LINE_ITEM : contiene
    CART ||--o| ORDER_CART : completa
    ORDER ||--o| ORDER_CART : vincula
    ORDER ||--o{ ORDER_ITEM : versiona
    ORDER_LINE_ITEM ||--o{ ORDER_ITEM : detalle
    CART ||--o| CART_PAYMENT_COLLECTION : vincula
    PAYMENT_COLLECTION ||--o{ PAYMENT_SESSION : abre
    PAYMENT_SESSION ||--o| PAYMENT : confirma
    ORDER ||--o{ ORDER_FULFILLMENT : despacha
    FULFILLMENT ||--o{ FULFILLMENT_LABEL : etiqueta
    CUSTOMER ||--o{ CUSTOMER_GROUP_CUSTOMER : pertenece
    CUSTOMER_GROUP ||--o{ CUSTOMER_GROUP_CUSTOMER : incluye
    ORDER ||--o{ RASTRO_REVIEW : verifica
    PRODUCT ||--o{ RASTRO_REVIEW : recibe
```

Las relaciones del diagrama describen el dominio. Medusa materializa varias mediante tablas de enlace entre módulos. Las referencias de la reseña se validan en el servicio usando el pedido y sus productos.

## Diccionario seleccionado

| Tabla | Campos relevantes | Uso |
| --- | --- | --- |
| `product` | `id`, `handle`, `title`, `status`, `metadata` | Ficha, categoría y referencia externa cuando existe |
| `product_variant` | `id`, `product_id`, `sku`, `title`, `manage_inventory` | Talla o presentación |
| `price` | `price_set_id`, `currency_code`, `amount` | Precios del comercio |
| `inventory_level` | `inventory_item_id`, `location_id`, `stocked_quantity`, `reserved_quantity` | Existencia y reserva |
| `cart`, `cart_line_item` | `cart_id`, `variant_id`, `quantity`, `completed_at` | Compra en curso |
| `order`, `order_item`, `order_line_item` | `id`, `display_id`, `status`, `version`, `product_id` | Pedido y sus líneas |
| `payment_session`, `payment_collection` | `amount`, `currency_code`, `status`, `data` | Referencia, transacción y estado de pago |
| `fulfillment`, `fulfillment_label` | `shipped_at`, `delivered_at`, `tracking_number`, `tracking_url` | Entrega y guía |
| `customer_group_customer` | `customer_id`, `customer_group_id` | Registro en el club |
| `rastro_review` | `order_id`, `product_id`, `rating`, `comment`, `status` | Reseña y moderación. Índice único por pedido y producto |

## Migraciones y operación

- Medusa aplica las migraciones de comercio y la migración del módulo Reseñas con `npx medusa db:migrate`. El catálogo de demostración se carga con `npm run seed`.
- Los flujos de Medusa gestionan el inventario y las transiciones. Las guías se escriben en el panel.
- La tienda guarda importes en COP. El proveedor transforma el total en centavos de COP antes de firmar el checkout Wompi.
- El código de seguimiento se deriva con HMAC y la base no necesita una columna que guarde el secreto. Los secretos se configuran en el servidor.
- Un respaldo de producción debe incluir la base y una prueba de restauración antes de migraciones de riesgo. La documentación versiona el diseño y las migraciones.
