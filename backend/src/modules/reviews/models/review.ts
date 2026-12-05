import { model } from "@medusajs/framework/utils"

export const Review = model.define("rastro_review", {
  id: model.id({ prefix: "rvw" }).primaryKey(),
  order_id: model.text(),
  product_id: model.text(),
  product_title: model.text(),
  rating: model.number(),
  comment: model.text().nullable(),
  status: model.enum(["pending", "published", "rejected"]).default("pending"),
}).indexes([
  { name: "IDX_rastro_review_order_product", on: ["order_id", "product_id"], unique: true, where: "deleted_at IS NULL" },
  { name: "IDX_rastro_review_product_status", on: ["product_id", "status"], where: "deleted_at IS NULL" },
])
