import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { REVIEWS_MODULE } from "../../../modules/reviews"
import ReviewsService from "../../../modules/reviews/service"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const service = req.scope.resolve<ReviewsService>(REVIEWS_MODULE)
  const status = req.query.estado === "published" || req.query.estado === "rejected" ? req.query.estado : "pending"
  const reviews = await service.listReviews({ status }, { take: 40, order: { created_at: "ASC" } })
  return res.json({ reviews })
}

export async function POST(req: MedusaRequest<{ id?: string; status?: string }>, res: MedusaResponse) {
  const { id, status } = req.body || {}
  if (typeof id !== "string" || !/^rvw_[A-Za-z0-9]+$/.test(id) || (status !== "published" && status !== "rejected")) {
    return res.status(400).json({ message: "Indica una reseña y un estado válido." })
  }
  const service = req.scope.resolve<ReviewsService>(REVIEWS_MODULE)
  await service.updateReviews({ id, status })
  return res.json({ updated: true })
}
