"use client";

import { FormEvent, useEffect, useState } from "react";
import type { Tracking } from "../../lib/types";
import { ReviewForm } from "./review-form";

const steps = [
  ["received", "Recibido"], ["packing", "En preparación"], ["shipped", "Enviado"], ["delivered", "Entregado"],
];
const payments: Record<string, string> = {
  approved: "Aprobado", simulated: "Simulado", rejected: "Rechazado", pending: "Pendiente de confirmación",
};

export function TrackingForm({ initialCode }: { initialCode: string }) {
  const [code, setCode] = useState(initialCode);
  const [search, setSearch] = useState({ code: initialCode, request: 0 });
  const [entry, setEntry] = useState<Tracking | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(Boolean(initialCode));
  const [copyLabel, setCopyLabel] = useState("Copiar enlace");

  useEffect(() => {
    if (!search.code) return;
    const controller = new AbortController();
    fetch("/api/seguimiento", {
      method: "POST", headers: { "Content-Type": "application/json" },
      signal: controller.signal, body: JSON.stringify({ code: search.code }),
    }).then(async (response) => {
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      if (!controller.signal.aborted) setEntry(result);
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) {
        setEntry(null);
        setError(error instanceof Error ? error.message : "No se pudo consultar el pedido.");
      }
    }).finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, [search]);

  function lookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!code.trim()) {
      setError("Escribe tu código de seguimiento.");
      return;
    }
    setBusy(true);
    setError("");
    setEntry(null);
    setCopyLabel("Copiar enlace");
    setSearch({ code: code.trim(), request: search.request + 1 });
  }

  async function copy() {
    try {
      const url = new URL("/seguimiento", window.location.origin);
      url.searchParams.set("codigo", search.code);
      await navigator.clipboard.writeText(url.toString());
      setCopyLabel("Enlace copiado");
    } catch {
      setCopyLabel("Copia el código del campo");
    }
  }

  const current = steps.findIndex(([status]) => status === entry?.shipping);
  return <>
    <form onSubmit={lookup} className="track-form">
      <label htmlFor="code">Código de seguimiento</label>
      <input required id="code" name="codigo" value={code} onChange={(event) => setCode(event.target.value)} maxLength={150} spellCheck={false} />
      <button className="button light" disabled={busy}>{busy ? "Consultando…" : "Consultar pedido"}</button>
    </form>
    {error && <p className="feedback" role="alert">{error}</p>}
    {entry && <section className="track-summary" aria-live="polite">
      <h2>{entry.orderNumber ? `Pedido #${entry.orderNumber}` : "Estado del pago"}</h2>
      <p><strong>Pago</strong> · {payments[entry.payment] || "En revisión"}</p>
      {entry.shipping === "canceled" ? <p>Pedido cancelado.</p> : current < 0 ? <p>{entry.payment === "rejected" ? "Wompi rechazó el pago. Puedes volver a la tienda e iniciar otra compra." : "El envío se habilita cuando se confirma el pago."}</p> :
        <ol className="track-steps">{steps.map(([key, title], index) => <li key={key} aria-current={index === current ? "step" : undefined} className={index <= current ? "done" : ""}>{title}</li>)}</ol>}
      {entry.labels?.map((label) => <p key={label.number}>Guía · {label.url ?
        <a href={label.url} rel="noreferrer" target="_blank">{label.number}</a> : label.number}</p>)}
      <div className="track-actions"><button className="button glass" type="button" onClick={() => { void copy(); }}>{copyLabel}</button></div>
      {Boolean(entry.reviewable?.length) && <section className="review-section" aria-label="Reseñas del pedido">
        <h2>Califica tu compra</h2>
        {entry.reviewable?.map((product) => <ReviewForm key={`${search.code}:${product.id}`} code={search.code} product={product} />)}
      </section>}
    </section>}
  </>;
}
