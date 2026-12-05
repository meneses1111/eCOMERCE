import { createHmac, timingSafeEqual } from "node:crypto"
import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

const cartIdPattern = /^cart_[A-Za-z0-9]+$/

function digest(cartId: string) {
  const secret = process.env.TRACKING_SECRET
  if (!secret || secret.length < 32) throw new Error("Configura TRACKING_SECRET.")
  return createHmac("sha256", secret).update(cartId).digest("hex")
}

export async function POST(req: MedusaRequest<{ cartId?: string }>, res: MedusaResponse) {
  const cartId = req.body?.cartId
  if (typeof cartId !== "string" || !cartIdPattern.test(cartId)) return res.status(400).json({})
  return res.json({ code: `${cartId}.${digest(cartId)}` })
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  res.setHeader("Cache-Control", "private, no-store")
  const code = req.query.codigo
  if (typeof code !== "string" || !/^cart_[A-Za-z0-9]+\.[a-f0-9]{64}$/.test(code)) return res.status(404).json({})
  const [cartId, received] = code.split(".")
  if (!timingSafeEqual(Buffer.from(received), Buffer.from(digest(cartId)))) return res.status(404).json({})

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data: [cart] } = await query.graph({
    entity: "cart", fields: ["id", "payment_collection.status", "payment_collection.payment_sessions.data"],
    filters: { id: cartId },
  })
  if (!cart) return res.status(404).json({})
  const { data: [linked] } = await query.graph({
    entity: "order_cart", fields: ["order_id"],
    filters: { cart_id: cartId },
  })
  const collection = cart.payment_collection
  const session = collection?.payment_sessions?.find((item) => item?.data?.wompiStatus)
  const wompiStatus = session?.data?.wompiStatus
  const payment = ["completed", "captured"].includes(collection?.status || "") ? "approved" :
    ["DECLINED", "VOIDED", "ERROR"].includes(String(wompiStatus)) ? "rejected" :
    (!process.env.WOMPI_PUBLIC_KEY && linked?.order_id) ? "simulated" : "pending"
  if (!linked?.order_id) return res.json({ payment, shipping: "awaiting" })

  const { data: [order] } = await query.graph({
    entity: "order",
    fields: ["display_id", "status", "fulfillments.packed_at", "fulfillments.shipped_at",
      "fulfillments.delivered_at", "fulfillments.canceled_at", "fulfillments.labels.tracking_number", "fulfillments.labels.tracking_url"],
    filters: { id: linked.order_id },
  })
  if (!order) return res.status(404).json({})
  const active = (order.fulfillments || []).filter((item) => item && !item.canceled_at)
  const shipping = order.status === "canceled" ? "canceled" : active.some((item) => item?.shipped_at) ?
    (active.every((item) => item?.delivered_at) ? "delivered" : "shipped") : active.length ? "packing" : "received"
  const labels = active.flatMap((item) => item?.labels || []).filter((label) => label?.tracking_number).map((label) => ({
    number: label!.tracking_number, url: label?.tracking_url?.startsWith("https://") ? label.tracking_url : undefined,
  }))
  return res.json({ payment, shipping, orderNumber: order.display_id, labels })
}
