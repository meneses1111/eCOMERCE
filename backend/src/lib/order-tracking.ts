import { createHmac, timingSafeEqual } from "node:crypto"
import { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

export const cartIdPattern = /^cart_[A-Za-z0-9]+$/

export function trackingCode(cartId: string) {
  const secret = process.env.TRACKING_SECRET
  if (!secret || secret.length < 32) throw new Error("Configura TRACKING_SECRET.")
  const signature = createHmac("sha256", secret).update(cartId).digest("hex")
  return `${cartId}.${signature}`
}

export function trackedCartId(code: unknown) {
  if (typeof code !== "string" || !/^cart_[A-Za-z0-9]+\.[a-f0-9]{64}$/.test(code)) return null
  const [cartId] = code.split(".")
  return timingSafeEqual(Buffer.from(trackingCode(cartId)), Buffer.from(code)) ? cartId : null
}

export async function getTrackedOrder(scope: MedusaContainer, cartId: string) {
  const query = scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data: [link] } = await query.graph({
    entity: "order_cart", fields: ["order_id"], filters: { cart_id: cartId },
  })
  if (!link?.order_id) return null
  const { data: [order] } = await query.graph({
    entity: "order",
    fields: [
      "id", "display_id", "status", "items.id", "items.product_id", "items.product_title", "items.title", "items.quantity",
      "fulfillments.shipped_at", "fulfillments.delivered_at", "fulfillments.canceled_at",
      "fulfillments.items.line_item_id", "fulfillments.items.quantity",
      "fulfillments.labels.tracking_number", "fulfillments.labels.tracking_url",
    ],
    filters: { id: link.order_id },
  })
  if (!order) return null

  const fulfillments = (order.fulfillments || []).filter((entry) => entry && !entry.canceled_at)
  const items = (order.items || []).filter((item) => item !== null)
  const delivered = new Map<string, number>()
  for (const shipment of fulfillments) {
    if (!shipment?.delivered_at) continue
    for (const line of shipment.items || []) {
      if (line?.line_item_id) delivered.set(line.line_item_id, (delivered.get(line.line_item_id) || 0) + Number(line.quantity))
    }
  }
  const isDelivered = items.length > 0 && items.every((item) => item && (delivered.get(item.id) || 0) >= Number(item.quantity))
  const shipping = order.status === "canceled" ? "canceled" : isDelivered ? "delivered" :
    fulfillments.some((item) => item?.shipped_at) ? "shipped" : fulfillments.length ? "packing" : "received"

  const products = new Map<string, string>()
  for (const item of items) {
    if (item?.product_id) products.set(item.product_id, item.product_title || item.title)
  }

  return { order, fulfillments, shipping, products }
}
