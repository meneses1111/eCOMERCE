"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Fingerprint, Gem, Layers3 } from "lucide-react";
import type { Catalog } from "../lib/catalog";
import { Footer, Header } from "./components/header";
import { Bag, BagCart } from "./components/bag";
import { Club } from "./components/club";
import { ProductCard } from "./components/product-card";

function catalogLink(category: string, search: string, page = 1) {
  const query = new URLSearchParams();
  if (category) query.set("categoria", category);
  if (search) query.set("buscar", search);
  if (page > 1) query.set("pagina", String(page));
  return `/${query.size ? `?${query}` : ""}#coleccion`;
}

export function Storefront({ catalog, unavailable, paymentDemo }: { catalog: Catalog; unavailable: boolean; paymentDemo: boolean }) {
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
          <nav className="glass filters" aria-label="Filtrar colección">
            <Link href={catalogLink("", catalog.search)} aria-current={!catalog.category ? "page" : undefined}>Todas</Link>
            {catalog.categories.map((item) => <Link key={item.id} href={catalogLink(item.handle, catalog.search)}
              aria-current={catalog.category === item.handle ? "page" : undefined}>{item.name}</Link>)}
          </nav>
        </div>
        <form className="catalog-search" action="/#coleccion" key={`${catalog.category}:${catalog.search}`}>
          {catalog.category && <input type="hidden" name="categoria" value={catalog.category} />}
          <label htmlFor="catalog-term">Buscar en el catálogo</label>
          <div><input type="search" name="buscar" id="catalog-term" maxLength={80} defaultValue={catalog.search} placeholder="Marca o modelo" />
            <button className="button glass">Buscar</button>
            {catalog.search && <Link className="button glass" href={catalogLink(catalog.category, "")}>Limpiar</Link>}</div>
        </form>
        {unavailable ? <p role="status" className="feedback">El catálogo está temporalmente fuera de servicio.</p> : catalog.products.length ? (
          <div className="product-grid">
            {catalog.products.map((product) => <ProductCard key={product.id} product={product} busy={busy} add={add} />)}
          </div>
        ) : <p role="status" className="feedback">Por ahora no hay piezas en esta selección.</p>}
        {catalog.pages > 1 && <nav className="catalog-pages" aria-label="Páginas del catálogo">
          {catalog.page > 1 && <Link className="button glass" href={catalogLink(catalog.category, catalog.search, catalog.page - 1)}>Anterior</Link>}
          <p>Página {catalog.page} de {catalog.pages} · {catalog.total} productos</p>
          {catalog.page < catalog.pages && <Link className="button glass" href={catalogLink(catalog.category, catalog.search, catalog.page + 1)}>Siguiente</Link>}
        </nav>}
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
