# Gestión del proyecto y entregas

## Hitos

| Hito | Evidencia de salida |
| --- | --- |
| Alcance | Requisitos identificados y condiciones abiertas registradas |
| Diseño | Contexto, componentes, flujos de compra, modelo de datos y decisiones técnicas |
| Implementación | Catálogo, compra, seguimiento, club y reseñas integrados en Medusa y Next.js |
| Verificación | Pruebas reproducibles en GitHub Actions, validación de documentación y evidencia local |
| Candidato | Pull request de la rama de release con revisión de cambios y resultados de CI |
| Lanzamiento de prueba | Etiqueta y release de GitHub. Cobros reales y publicación comercial tienen sus propias condiciones |

## Ramas

| Rama | Uso |
| --- | --- |
| `main` | Línea de entregas. Las etiquetas de release apuntan a revisiones verificadas de esta rama |
| `develop` | Integración. Recibe ramas cortas y vuelve a tomar los cambios de cada release |
| `feature/<tema>` y `fix/<tema>` | Cambios de alcance acotado con pruebas |
| `release/<versión>` | Candidato. Congela cambios, documenta la versión y se revisa con PR hacia `main` |
| `archive/importacion-inicial` | Commit original previo a la reorganización del proyecto |

Cada commit aborda una decisión o cambio explicable, incluye sus dependencias y evita mezclar entregables. Historial reconstruido a partir del prototipo existente, con fechas reales de reconstrucción.

## Lista de cierre

1. Revisar criterios y cambios en una solicitud de incorporación.
2. Verificar el resultado de GitHub Actions en la revisión a incorporar.
3. Actualizar `CHANGELOG.md` y versionar con la forma `vMAJOR.MINOR.PATCH`.
4. Publicar notas con capacidades, evidencia y límites de la versión.
5. Sincronizar `develop` con el cambio publicado.

## Riesgos del lanzamiento comercial

| Riesgo | Condición para cerrarlo |
| --- | --- |
| Diferencias de inventario o precio frente a la referencia | Compras valida modelos, disponibilidad, precios e imágenes propias |
| Pago aprobado sin conciliación operativa | Probar PSE y tarjetas en un comercio Wompi real de pruebas y definir el responsable de conciliación |
| Datos de clientes en contenido visible | Confirmar políticas, minimizar estados públicos, moderar reseñas y restringir el entorno administrativo |
| Resultados de rendimiento locales insuficientes | Medir en el entorno desplegado con carga representativa |
