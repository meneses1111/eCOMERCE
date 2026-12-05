"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Fingerprint, Gem, Layers3 } from "lucide-react";
import type { Product } from "../lib/types";
import { Footer, Header } from "./components/header";
import { Bag, BagCart } from "./components/bag";
import { Club } from "./components/club";
import { ProductCard } from "./components/product-card";

const categories = ["Todas", "Zapatillas", "Lociones"] as const;
type Category = typeof categories[number];

export function Storefront({ products, unavailable, paymentDemo }: { products: Product[]; unavailable: boolean; paymentDemo: boolean }) {
  const [category, setCategory] = useState<Category>("Todas");
  const [cart, setCart] = useState<BagCart | null>(null);
  const [bagOpen, setBagOpen] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/tienda", { signal: controller.signal })
      .then((response) => response.ok ? response.json() : null)
      .then((result) => { if (result && !pending.current) setCart(result.cart); })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  async function updateBag(input: object) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/tienda", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      if (result.destination) window.location.assign(result.destination);
      else setCart(result.cart);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Intenta de nuevo.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function add(variant: string) {
    setBagOpen(true);
    void updateBag({ action: "add", variant });
  }

  const shown = category === "Todas" ? products : products.filter((product) => product.metadata?.category === category);
  const count = cart?.items.reduce((total, item) => total + item.quantity, 0) ?? 0;

  return <>
    <Header count={count} openBag={() => setBagOpen(true)} />
    <main>
      <section className="hero wrap" aria-labelledby="presentacion">
        <div className="hero-art">
          <Image src="/portada.webp" alt="Zapatilla de gamuza y frasco de loción ámbar sobre piedra oscura" fill preload sizes="(max-width: 740px) 100vw, 80vw" />
        </div>
        <div className="hero-content">
          <p className="eyebrow"><span className="eyebrow-line"/> Zapatillas y lociones</p>
          <h1 id="presentacion">Una firma<br /> <em>personal.</em></h1>
          <p>Siluetas de carácter. Fragancias que se quedan en la memoria. Encuentra las que lleven tu firma.</p>
          <div className="hero-actions">
            <a className="button light" href="#coleccion">Explorar colección</a><a className="button glass" href="#firma">Conocer Rastro</a>
          </div>
        </div>
        <div className="hero-caption glass"><span></span> Selección de Rastro</div>
      </section>

      <section id="coleccion" className="collection wrap" aria-labelledby="catalogo-title">
        <div className="section-head">
          <div><p className="eyebrow">La colección</p><h2 id="catalogo-title">Piezas con carácter.</h2></div>
          <div className="glass filters" aria-label="Filtrar colección">
            {categories.map((item) => <button type="button" key={item} aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>)}
          </div>
        </div>
        {unavailable ? <p role="status" className="feedback">El catálogo está temporalmente fuera de servicio.</p> : shown.length ? (
          <div className="product-grid">
            {shown.map((product) => <ProductCard key={product.id} product={product} busy={busy} add={add} />)}
          </div>
        ) : <p role="status" className="feedback">Por ahora no hay piezas en esta selección.</p>}
        {paymentDemo && <p className="collection-note">Catálogo de demostración · Los pedidos de prueba no generan cobros.</p>}
      </section>

      <section id="firma" className="story wrap" aria-labelledby="firma-title">
        <div className="story-media">
          <Image src="/catalogo/ambar-01.webp" alt="Detalle de un frasco ámbar de líneas rectas" width={768} height={512} />
        </div>
        <div className="story-copy">
          <p className="eyebrow">Nuestra firma</p>
          <h2 id="firma-title">El detalle hace<br /> la diferencia.</h2>
          <p>Rastro nació de dos gestos cotidianos: elegir el par con el que sales y la fragancia que te acompaña. Reunimos ambas cosas en una colección que puedes hacer tuya.</p>
          <ul className="values">
            <li><Layers3 size={20} aria-hidden="true"/><div><strong>Materiales que se sienten</strong><p>Texturas, contrastes y acabados elegidos con intención.</p></div></li>
            <li><Gem size={20} aria-hidden="true"/><div><strong>Una selección precisa</strong><p>Cada pieza tiene una silueta o un aroma que la distingue.</p></div></li>
            <li><Fingerprint size={20} aria-hidden="true"/><div><strong>Estilo propio</strong><p>Escoge cómo combinar las piezas y cuándo llevarlas.</p></div></li>
          </ul>
        </div>
      </section>
      <Club />
    </main>
    <Footer />
    <Bag open={bagOpen} close={() => setBagOpen(false)} cart={cart} error={error} busy={busy} paymentDemo={paymentDemo}
      change={(item, quantity) => { void updateBag({ action: "quantity", item, quantity }); }}
      checkout={(fields) => { void updateBag({ ...fields, action: "checkout" }); }} />
  </>;
}
