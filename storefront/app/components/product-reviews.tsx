"use client";

import { useState } from "react";
import type { Review } from "../../lib/types";

export function ProductReviews({ id }: { id: string }) {
  const [reviews, setReviews] = useState<Review[]>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function load() {
    if (reviews || busy) return;
    setBusy(true);
    setError(false);
    try {
      const response = await fetch(`/api/resenas?producto=${id}`);
      if (!response.ok) throw new Error();
      setReviews((await response.json()).reviews);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return <details className="reviews-public" onToggle={(event) => { if (event.currentTarget.open) void load(); }}>
    <summary>Reseñas</summary>
    {busy && <p role="status">Cargando…</p>}
    {error && <p role="alert">Las reseñas no están disponibles en este momento.</p>}
    {reviews?.length === 0 && <p>Aún no hay reseñas.</p>}
    {reviews?.map((review) => <article key={review.id}>
      <p className="review-stars" aria-label={`${review.rating} de 5 estrellas`}><span aria-hidden="true">{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</span></p>
      <small>Compra verificada</small>
      {review.comment && <p>{review.comment}</p>}
    </article>)}
  </details>;
}
