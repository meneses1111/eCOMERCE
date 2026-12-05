import { authenticate, defineMiddlewares } from "@medusajs/framework/http"

export default defineMiddlewares({
  routes: [{ matcher: "/admin/rastro-reviews", middlewares: [authenticate("user", ["session", "bearer"])] }],
})
