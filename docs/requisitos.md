# Levantamiento de requisitos

**Producto:** eCOMERCE · Rastro. **Mercado:** Colombia. **Estado:** línea base documentada a partir de las solicitudes del propietario y del prototipo. La aprobación comercial queda por confirmar.

## Problema y objetivos

El propietario necesita una tienda de zapatillas y lociones con un catálogo fácil de explorar, una compra con medios colombianos y seguimiento posterior. El cliente debe poder reseñar lo que compró con pocos pasos. El equipo necesita conservar el historial de cambios y comprobar cada entrega desde GitHub.

## Actores y fuentes

| Actor | Necesidad |
| --- | --- |
| Visitante | Explorar el catálogo, ver precio y presentación antes de añadir a la bolsa |
| Comprador | Entregar sus datos de envío, pagar, consultar el pedido y opinar después de recibirlo |
| Operador | Gestionar inventario, guías, entrega y moderación desde Medusa |
| Equipo del proyecto | Mantener cambios revisables, documentación, CI y versiones |

Las fuentes son las solicitudes en el chat del proyecto, el diseño entregado por el propietario y el catálogo público de Paisa Sneakers como referencia de surtido. Una publicación de referencia no acredita inventario, precio propio ni autorización de imágenes. La tienda usa precios e inventario de prueba hasta que el propietario defina sus datos comerciales.

## Requisitos funcionales

| ID | Requisito | Aceptación |
| --- | --- | --- |
| RF-01 | Catálogo de zapatillas y lociones | Es posible descubrir productos, distinguir sus categorías y elegir talla EU o presentación en oz antes de añadirlos |
| RF-02 | Bolsa y pedido | La bolsa conserva las variantes, permite cambiar cantidades y obtiene el total de Medusa, incluido el envío |
| RF-03 | Pasarela de pago | PSE y tarjetas se seleccionan en Wompi según medios habilitados. Un evento válido y una consulta a Wompi confirman el pago. El modo simulado permite probar pedidos locales |
| RF-04 | Seguimiento | Un código firmado muestra pago y envío por separado. Los cambios de recibido, preparación, enviado con guía y entregado se reflejan desde Medusa |
| RF-05 | Club | Una persona puede solicitar invitación con un correo válido y consentimiento. Repetir el correo en el mismo grupo no duplica el registro |
| RF-06 | Portada premium | La portada incluye fotografía de campaña, cristal translúcido, selección de productos, historia y valores de marca y acceso al club |
| RF-07 | Catálogo de referencia | Los modelos y variantes que se incorporen se pueden rastrear al catálogo público consultado. Los datos propios se gestionan en Medusa |
| RF-08 | Reseñas verificadas | Con el enlace de un pedido entregado, el cliente puede calificar cada producto comprado del 1 al 5 y agregar texto opcional. Se admite una reseña por pedido y producto. Solo se publica tras moderación |

## Requisitos no funcionales

| ID | Requisito | Aceptación |
| --- | --- | --- |
| RNF-01 | Adaptabilidad | Portada, catálogo y compra operables a 360, 768 y 1440 px sin desbordamiento horizontal |
| RNF-02 | Respuesta | Registrar latencia local p50 y p95 con escenario y muestra. El objetivo contractual de producción se definirá cuando exista infraestructura |
| RNF-03 | Seguridad | Validar los datos en el servidor, proteger rutas administrativas, excluir secretos del repositorio y comprobar la firma de seguimientos y eventos |
| RNF-04 | Entrega reproducible | Documentar la instalación, versionar dependencias, usar CI y publicar una release que apunte a un commit aprobado |
| RNF-05 | Privacidad | El seguimiento y las reseñas públicas omiten correo, dirección y teléfono. Los comentarios pasan por moderación antes de publicarse |

## Decisiones abiertas

- Proveedor e inventario propio, imágenes autorizadas, precio comercial, tarifas y transportadora.
- Comercio Wompi de prueba y producción, medios habilitados, políticas de devoluciones y proceso de reembolso.
- Responsable del catálogo, moderador, plazo de respuesta a reseñas y audiencia de GitBook.
- Condiciones de membresía, comunicaciones al cliente y requisitos legales del lanzamiento.
