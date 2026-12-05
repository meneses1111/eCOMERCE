import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { getTrackedOrder, trackedCartId } from "../../../lib/order-tracking"
import { REVIEWS_MODULE } from "../../../modules/reviews"
import ReviewsService from "../../../modules/reviews/service"

function productId(value: unknown): value is string {
  return typeof value === "string" && /^prod_[A-Za-z0-9]+$/.test(value)
}

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const product = req.query.producto
  if (!productId(product)) return res.status(400).json({ message: "Producto inválido." })
  const service = req.scope.resolve<ReviewsService>(REVIEWS_MODULE)
  const records = await service.listReviews({ product_id: product, status: "published" }, { take: 20, order: { created_at: "DESC" } })
  return res.json({ reviews: records.map(({ id, rating, comment, created_at }) => ({ id, rating, comment, created_at })) })
}

export async function POST(req: MedusaRequest<{ code?: unknown; product?: unknown; rating?: unknown; comment?: unknown }>, res: MedusaResponse) {
  const { code, product, rating, comment } = req.body || {}
  const cart = trackedCartId(code)
  if (!cart) return res.status(404).json({ message: "Código de seguimiento inválido." })
  if (!productId(product) || typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 || rating > 5 ||
      (comment !== undefined && (typeof comment !== "string" || comment.length > 500))) {
    return res.status(400).json({ message: "Selecciona de 1 a 5 estrellas y escribe hasta 500 caracteres." })
  }
  const tracked = await getTrackedOrder(req.scope, cart)
  const title = tracked?.products.get(product)
  if (!tracked || tracked.shipping !== "delivered" || !title) {
    return res.status(403).json({ message: "Puedes reseñar los productos de tus pedidos entregados." })
  }

  const service = req.scope.resolve<ReviewsService>(REVIEWS_MODULE)
  const lock = req.scope.resolve(Modules.LOCKING)
  const key = { order_id: tracked.order.id, product_id: product }
  const created = await lock.execute(`rastro:review:${key.order_id}:${product}`, async () => {
    if ((await service.listReviews(key, { take: 1 })).length) return false
    await service.createReviews({
      ...key, product_title: title, rating, comment: typeof comment === "string" ? comment.trim() || null : null,
    })
    return true
  })
  if (!created) return res.status(409).json({ message: "Ya registraste tu reseña de este producto." })
  return res.status(201).json({ registered: true })
}
