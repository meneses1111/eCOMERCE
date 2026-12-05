import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { cartIdPattern, getTrackedOrder, trackedCartId, trackingCode } from "../../../lib/order-tracking"
import { REVIEWS_MODULE } from "../../../modules/reviews"
import ReviewsService from "../../../modules/reviews/service"

export async function POST(req: MedusaRequest<{ cartId?: string }>, res: MedusaResponse) {
  const cartId = req.body?.cartId
  if (typeof cartId !== "string" || !cartIdPattern.test(cartId)) return res.status(400).json({})
  return res.json({ code: trackingCode(cartId) })
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  res.setHeader("Cache-Control", "private, no-store")
  const cartId = trackedCartId(req.query.codigo)
  if (!cartId) return res.status(404).json({})

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data: [cart] } = await query.graph({
    entity: "cart", fields: ["id", "payment_collection.status", "payment_collection.payment_sessions.data"],
    filters: { id: cartId },
  })
  if (!cart) return res.status(404).json({})
  const tracked = await getTrackedOrder(req.scope, cartId)
  const collection = cart.payment_collection
  const session = collection?.payment_sessions?.find((item) => item?.data?.wompiStatus)
  const wompiStatus = session?.data?.wompiStatus
  const payment = ["completed", "captured"].includes(collection?.status || "") ? "approved" :
    ["DECLINED", "VOIDED", "ERROR"].includes(String(wompiStatus)) ? "rejected" :
    (!process.env.WOMPI_PUBLIC_KEY && tracked) ? "simulated" : "pending"
  if (!tracked) return res.json({ payment, shipping: "awaiting" })

  const { order, fulfillments, shipping, products } = tracked
  const labels = fulfillments.flatMap((item) => item?.labels || []).filter((label) => label?.tracking_number).map((label) => ({
    number: label!.tracking_number, url: label?.tracking_url?.startsWith("https://") ? label.tracking_url : undefined,
  }))
  const service = req.scope.resolve<ReviewsService>(REVIEWS_MODULE)
  const submitted = shipping === "delivered" ? new Set((await service.listReviews({ order_id: order.id })).map((item) => item.product_id)) : new Set<string>()
  const reviewable = shipping === "delivered" ? [...products].map(([id, title]) => ({ id, title, submitted: submitted.has(id) })) : []
  return res.json({ payment, shipping, orderNumber: order.display_id, labels, reviewable })
}
