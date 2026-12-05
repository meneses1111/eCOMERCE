"use client";

import { FormEvent, useState } from "react";

export function Club() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [success, setSuccess] = useState(false);

  async function requestAccess(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/club", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: data.get("email"), consent: data.has("consent") }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setSuccess(true);
      setNotice("Tu solicitud quedó registrada.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Intenta de nuevo más tarde.");
    } finally {
      setBusy(false);
    }
  }

  return <section id="club" className="club wrap">
    <div className="club-panel glass">
      <p className="eyebrow">El club Rastro</p>
      <h2>Conoce la próxima<br /><em>colección primero.</em></h2>
      <p>Solicita una invitación para enterarte de nuevas siluetas y fragancias antes de su lanzamiento.</p>
      {!open && <button className="button light" type="button" onClick={() => setOpen(true)}>Solicitar invitación</button>}
      {open && !success && <form className="club-form" onSubmit={requestAccess}>
        <label htmlFor="club-email">Tu correo</label>
        <div className="club-fields"><input autoFocus id="club-email" name="email" type="email" autoComplete="email" maxLength={254} required placeholder="nombre@correo.com"/>
          <button className="button light" disabled={busy}>{busy ? "Enviando…" : "Solicitar acceso"}</button></div>
        <label className="consent"><input name="consent" type="checkbox" required/> Acepto recibir novedades del club por correo.</label>
      </form>}
      {notice && <p role={success ? "status" : "alert"}>{notice}</p>}
    </div>
  </section>;
}
