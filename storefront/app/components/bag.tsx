"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { Minus, Plus, X } from "lucide-react";
import { Cart, cop } from "../../lib/types";

export type BagCart = Pick<Cart, "items" | "subtotal" | "shipping_total" | "total">;

const contact = [
  { name: "first_name", label: "Nombre", auto: "given-name" },
  { name: "last_name", label: "Apellido", auto: "family-name" },
  { name: "email", label: "Correo electrónico", auto: "email", type: "email" },
  { name: "phone", label: "Teléfono", auto: "tel", type: "tel" },
  { name: "address_1", label: "Dirección", auto: "address-line1" },
  { name: "city", label: "Ciudad", auto: "address-level2" },
  { name: "province", label: "Departamento", auto: "address-level1" },
  { name: "postal_code", label: "Código postal", auto: "postal-code" },
];

export function Bag({ open, close, cart, busy, error, change, checkout, paymentDemo }: {
  open: boolean; close: () => void; cart: BagCart | null; busy: boolean; error: string;
  change: (id: string, quantity: number) => void;
  checkout: (fields: Record<string, FormDataEntryValue>) => void;
  paymentDemo: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [stage, setStage] = useState(false);
  useEffect(() => {
    const current = dialog.current;
    if (open && current && !current.open) current.showModal();
    if (!open && current?.open) current.close();
  }, [open]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    checkout(Object.fromEntries(new FormData(event.currentTarget)));
  }

  return <dialog ref={dialog} className="bag-dialog" aria-labelledby="bag-title" onClose={() => { setStage(false); close(); }}>
    <div className="bag-top"><h2 id="bag-title">{stage && cart?.items.length ? "Datos de envío" : "Tu bolsa"}</h2>
      <button className="icon-button" aria-label="Cerrar bolsa" onClick={close}><X size={20}/></button></div>
    {error && <p className="feedback" role="alert">{error}</p>}
    {!cart?.items.length ? <p>Tu bolsa está vacía.</p> : stage ? <form className="checkout-form" onSubmit={submit}>
      <p>{paymentDemo ? "Compra de demostración. Usa datos ficticios." : "Paga en el entorno de pruebas de Wompi con PSE, tarjeta u otro medio habilitado."}</p>
      <div className="fields-grid">
        {contact.map((field) => <label key={field.name}>{field.label}<input name={field.name} type={field.type || "text"} autoComplete={field.auto} required maxLength={160}/></label>)}
      </div>
      <p>Destino de envío: Colombia.</p>
      <button className="button light" disabled={busy}>{busy ? "Procesando…" : paymentDemo ? "Crear pedido de prueba" : "Continuar a Wompi"}</button>
      <button type="button" className="text-button" disabled={busy} onClick={() => setStage(false)}>Volver a la bolsa</button>
    </form> : <>
      <ul className="bag-items">{cart.items.map((item) => <li key={item.id}>
        <div><strong>{item.product_title || item.title}</strong><p>{item.variant_title} · {cop(item.unit_price)}</p></div>
        <div className="quantity">
          <button className="icon-button" aria-label={item.quantity === 1 ? `Eliminar ${item.title}` : `Reducir cantidad de ${item.title}`} disabled={busy} onClick={() => change(item.id, item.quantity - 1)}><Minus size={16}/></button>
          <span>{item.quantity}</span>
          <button className="icon-button" aria-label={`Aumentar cantidad de ${item.title}`} disabled={busy} onClick={() => change(item.id, item.quantity + 1)}><Plus size={16}/></button>
        </div>
      </li>)}</ul>
      <div className="bag-total"><span>Subtotal</span><strong>{cop(cart.subtotal)}</strong></div>
      <p className="muted">El envío se suma al confirmar la dirección.</p>
      <button className="button light full" onClick={() => setStage(true)} disabled={busy}>Continuar al envío</button>
    </>}
  </dialog>;
}
