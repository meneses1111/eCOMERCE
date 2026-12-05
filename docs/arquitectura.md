# Diseño de sistemas

## Contexto

El comprador visita una tienda en Next.js. Medusa ofrece el catálogo, la bolsa y la gestión comercial. PostgreSQL conserva el estado. Para pagos de prueba, el comprador ingresa el medio de pago en Wompi.

```mermaid
flowchart LR
    C[Comprador] --> N[Next.js]
    O[Operador] --> A[Medusa Admin]
    N --> M[API Medusa]
    A --> M
    M --> P[(PostgreSQL)]
    C --> W[Checkout Wompi]
    W -->|Evento firmado| M
    M -->|Confirma transacción| W
    G[GitHub] --> X[GitHub Actions]
    G -. Git Sync .-> B[GitBook]
```

## Límites

| Componente | Dueño de la responsabilidad |
| --- | --- |
| Next.js | Renderizado, sesión de bolsa, interfaz de checkout y seguimiento |
| Medusa | Región, productos y variantes, precios, inventario, pedido, logística y panel operativo |
| Wompi | Captura de datos del medio de pago, procesamiento y notificación |
| PostgreSQL | Persistencia transaccional, vínculos de dominio y reseñas |
| GitHub | Código, historial, pull requests, verificación y releases |

La aplicación toma importes y disponibilidad de Medusa. El seguimiento expone el estado mediante un enlace firmado. La publicación de reseñas pasa por moderación. El modo de demostración, Wompi sandbox y la operación comercial son ambientes independientes.

## Flujos y estados

```mermaid
sequenceDiagram
    actor C as Comprador
    participant N as Tienda
    participant M as Medusa
    participant W as Wompi
    C->>N: Envía datos y solicita checkout
    N->>M: Agrega dirección, envío y sesión
    M-->>N: URL firmada y referencia
    N-->>C: Redirección a Wompi
    C->>W: Selecciona el medio de pago
    W->>M: Envía evento firmado
    M->>W: Consulta el estado de la referencia
    M->>M: Valida monto, moneda y referencia
    C->>N: Consulta el enlace de seguimiento
    N->>M: Recupera estado del pago y envío
```

Pago y entrega evolucionan de forma independiente. El administrador alista, registra guía y marca la entrega. El enlace de seguimiento permite reseñar productos entregados. La confirmación Wompi requiere un evento válido y reconciliación en el servidor, incluso cuando el comprador regresa a la tienda.

## Decisiones de arquitectura

| Decisión | Motivo | Consecuencia |
| --- | --- | --- |
| Separar web y comercio | Next.js controla la experiencia y Medusa ofrece operaciones transaccionales | Dos procesos y un contrato HTTP |
| Checkout alojado | Centralizar captura de medios de pago con Wompi | La confirmación es asíncrona |
| Guía manual en la primera versión | El operador conoce la transportadora y puede registrar la guía sin integración adicional | La transportadora aún no reporta eventos directamente al sistema |
| Opinión por enlace | Evitar crear otra cuenta al comprador | El enlace se trata como credencial de alcance limitado |
| GitBook por Git Sync | Revisar documentación junto al código | La conexión y audiencia se administran desde GitBook |
