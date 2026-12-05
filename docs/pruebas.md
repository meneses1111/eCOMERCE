# Pruebas de eCOMERCE

## Trazabilidad de la primera entrega

| Requisito | Evidencia |
| --- | --- |
| RF-01 y RF-07 | Variante EU y oz en la compra de prueba. Importación de 279 fichas. Filtro de lociones y búsqueda por modelo verificados en la web |
| RF-02 y RF-04 | Compra simulada por HTTP, cambios de cantidad, estados y guía desde los flujos de Medusa |
| RF-03 | Firma e importe del checkout comprobados con datos ficticios. Validación completa en Wompi pendiente |
| RF-05 | Consentimiento obligatorio y registro repetido del mismo correo |
| RF-06 y RNF-01 | Revisión de la portada y formulario a tres anchos |
| RF-08 y RNF-05 | Entrega real en la base de pruebas, compra verificada, bloqueo de duplicados, moderación y respuesta pública sin datos del pedido |
| RNF-02 y RNF-03 | Medición local de la portada original, controles HTTP y auditoría de dependencias |
| RNF-04 | CI ejecuta migración PostgreSQL, importación y build de ambos servicios, flujo de comercio y validación de GitBook |

Las comprobaciones de comercio viven en `qa/smoke.mjs`. La validación de documentación se ejecuta con `node qa/validate-docs.mjs`. El workflow se consulta en [GitHub Actions](https://github.com/meneses1111/eCOMERCE/actions).

## Adaptabilidad

Probé la portada en el navegador a 360, 768 y 1440 píxeles. El catálogo mostró una, dos y cuatro columnas respectivamente, sin desbordamiento horizontal. En móvil también pude seleccionar EU 40, abrir la bolsa y acceder al formulario de envío con sus ocho campos dentro del ancho disponible.

## Tiempos de respuesta

Medición HTTP del prototipo inicial, antes de importar el catálogo de referencia. Se usó el mismo equipo con Next.js compilado, Medusa y PostgreSQL locales. Se tomaron 20 solicitudes consecutivas por ruta tras tres solicitudes de calentamiento. Los tiempos incluyen la descarga del cuerpo de la respuesta.

| Ruta | Mediana | Percentil 95 |
| --- | ---: | ---: |
| Portada | 111 ms | 163 ms |
| Página de seguimiento | 9 ms | 15 ms |
| Consulta de pedido | 28 ms | 36 ms |

Una compra simulada completa respondió en 2,38 segundos. El navegador, el tráfico concurrente y una red externa pueden producir tiempos diferentes.

## Revisión de seguridad

- El panel de pedidos respondió 401 sin autenticación. La API de la bolsa respondió 403 ante un origen externo.
- El seguimiento rechazó con 404 un código alterado. Verifiqué que la portada no contiene llaves de configuración ni secretos.
- La portada envió cabeceras para bloquear incrustaciones en otros sitios y evitar que el navegador deduzca tipos de contenido.
- Comprobé la firma y el importe del checkout de Wompi con datos locales ficticios. Un evento con firma inválida recibió 400 y el pago quedó pendiente.
- Ajusté las dependencias señaladas por la auditoría inicial. `npm audit --omit=dev` reportó cero avisos conocidos en ambas aplicaciones al repetir la consulta.

## Compra y envío

Verifiqué la creación de un pedido simulado, cambios de cantidad, eliminación de un artículo y registro repetido al club con el mismo correo. Probé recibido, preparación, enviado con guía y entregado mediante los flujos de Medusa.

Quedan pendientes una transacción completa de PSE y otra de tarjeta con un comercio de pruebas de Wompi, las mediciones bajo carga y una revisión del entorno público cuando se despliegue.
