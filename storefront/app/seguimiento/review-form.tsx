"use client";

import { FormEvent, useState } from "react";
import { Star } from "lucide-react";

export function ReviewForm({ code, product }: { code: string; product: { id: string; title: string; submitted: boolean } }) {
  const [rating, setRating] = useState(0);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(product.submitted);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const comment = new FormData(event.currentTarget).get("comment");
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/resenas", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ code, product: product.id, rating, comment }),
      });
      if (!response.ok) throw new Error((await response.json()).error);
      setSubmitted(true);
    } catch (error) {
      setError(error instanceof Error ? error.message : "No se pudo enviar la reseña.");
    } finally {
      setBusy(false);
    }
  }

  return <article className="review-composer">
    <strong>{product.title}</strong>
    {submitted ? <p role="status">Reseña registrada. ¡Gracias!</p> : !open ? (
      <button className="button glass" type="button" onClick={() => setOpen(true)}>Dejar reseña</button>
    ) : <form onSubmit={submit}>
      <fieldset>
        <legend>¿Cómo calificarías este producto?</legend>
        <div className="star-input">
          {[1, 2, 3, 4, 5].map((value) => <label key={value}>
            <input type="radio" name="rating" value={value} aria-label={`${value} ${value === 1 ? "estrella" : "estrellas"}`}
              required checked={rating === value} onChange={() => setRating(value)} />
            <Star fill={rating >= value ? "currentColor" : "none"} size={24} aria-hidden="true" />
          </label>)}
        </div>
      </fieldset>
      <label className="review-comment">Comentario opcional<textarea name="comment" maxLength={500} rows={3} /></label>
      <button className="button light" disabled={busy}>{busy ? "Enviando…" : "Enviar reseña"}</button>
      <p>La tienda revisa tu comentario antes de publicarlo.</p>
      {error && <p className="feedback" role="alert">{error}</p>}
    </form>}
  </article>;
}
