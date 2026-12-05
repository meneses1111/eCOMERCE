import { defineRouteConfig } from "@medusajs/admin-sdk"
import { useEffect, useState } from "react"

type Review = { id: string; product_title: string; rating: number; comment: string | null }
type Status = "pending" | "published" | "rejected"

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([])
  const [status, setStatus] = useState<Status>("pending")
  const [busy, setBusy] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError("")
    fetch(`/admin/rastro-reviews?estado=${status}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error()
        const result = await response.json()
        if (!controller.signal.aborted) setReviews(result.reviews)
      })
      .catch(() => { if (!controller.signal.aborted) setError("No se pudieron cargar las reseñas.") })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [status])

  async function update(id: string, nextStatus: "published" | "rejected") {
    setBusy(id)
    setError("")
    try {
      const response = await fetch("/admin/rastro-reviews", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, status: nextStatus }),
      })
      if (!response.ok) throw new Error()
      setReviews((items) => items.filter((item) => item.id !== id))
    } catch {
      setError("No se pudo cambiar el estado de la reseña.")
    } finally {
      setBusy("")
    }
  }

  return <section className="bg-ui-bg-base text-ui-fg-base rounded-lg border border-ui-border-base p-6">
    <h1 className="text-xl font-semibold">Reseñas de producto</h1>
    <label className="mt-4 flex items-center gap-2">Estado
      <select className="rounded-md border border-ui-border-base px-2 py-1" value={status} disabled={Boolean(busy)} onChange={(event) => setStatus(event.target.value as Status)}>
        <option value="pending">Pendientes</option><option value="published">Publicadas</option><option value="rejected">Rechazadas</option>
      </select>
    </label>
    {error && <p role="alert" className="mt-4">{error}</p>}
    {loading ? <p className="mt-4">Cargando…</p> : !reviews.length ? <p className="mt-4">No hay reseñas en este estado.</p> :
      <ul className="mt-4 divide-y divide-ui-border-base">
        {reviews.map((review) => <li className="py-4" key={review.id}>
          <h2 className="font-medium">{review.product_title} · {review.rating}/5</h2>
          <p className="text-ui-fg-subtle">{review.comment || "Sin comentario"}</p>
          <div className="mt-2 flex gap-2">
            {status !== "published" && <button className="rounded-md border px-3 py-1" disabled={Boolean(busy)} onClick={() => void update(review.id, "published")}>Publicar</button>}
            {status !== "rejected" && <button className="rounded-md border px-3 py-1" disabled={Boolean(busy)} onClick={() => void update(review.id, "rejected")}>Rechazar</button>}
          </div>
        </li>)}
      </ul>}
  </section>
}

export const config = defineRouteConfig({ label: "Reseñas" })
