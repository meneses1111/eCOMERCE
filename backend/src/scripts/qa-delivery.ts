import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import {
  createOrderFulfillmentWorkflow, createOrderShipmentWorkflow, markOrderFulfillmentAsDeliveredWorkflow,
} from "@medusajs/medusa/core-flows"

export default async function demoDelivery({ container }: ExecArgs) {
  const stateFile = process.env.QA_STATE_FILE
  assert(stateFile, "Configura el archivo temporal de pruebas.")
  const { order: displayId } = JSON.parse(readFileSync(stateFile, "utf8"))
  assert(Number.isInteger(displayId), "Pedido de prueba inválido.")
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data: [order] } = await query.graph({
    entity: "order", fields: ["id", "email", "items.id", "items.quantity"], filters: { display_id: displayId },
  })
  assert(order?.email === "compra-qa@example.test", "Se requiere el pedido de prueba.")
  const items = (order.items || []).flatMap((item) => item ? [{ id: item.id, quantity: item.quantity }] : [])
  const { result: shipment } = await createOrderFulfillmentWorkflow(container).run({
    input: { order_id: order.id, items, no_notification: true },
  })
  await createOrderShipmentWorkflow(container).run({
    input: { order_id: order.id, fulfillment_id: shipment.id, items, no_notification: true,
      labels: [{ tracking_number: "GUIA-QA-01", tracking_url: "https://example.test/guia", label_url: "" }] },
  })
  await markOrderFulfillmentAsDeliveredWorkflow(container).run({
    input: { orderId: order.id, fulfillmentId: shipment.id, no_notification: true },
  })
}
