"use client";

import { useState } from "react";
import { Footprints, Plus, ShoppingBag } from "lucide-react";
import Image from "next/image";
import { Product, cop } from "../../lib/types";
import { ProductReviews } from "./product-reviews";

export function ProductCard({ product, busy, add }: { product: Product; busy: boolean; add: (id: string) => void }) {
  const [selection, setSelection] = useState("");
  const variant = product.variants.find((item) => item.id === selection);
  const variants = [...product.variants].sort((left, right) =>
    left.title.localeCompare(right.title, "es-CO", { numeric: true }));
  const amounts = product.variants.flatMap((item) => item.calculated_price ? [item.calculated_price.calculated_amount] : []);
  const firstPrice = amounts.length ? Math.min(...amounts) : undefined;
  const price = variant?.calculated_price?.calculated_amount ?? firstPrice;
  const category = product.metadata?.category || "Colección";
  const label = category === "Zapatillas" || category === "Sandalias" ? "Talla EU" : "Presentación";
  return <article className="product-card">
    <div className="product-image">
      {product.thumbnail ? <Image src={product.thumbnail} width={768} height={512} alt={product.title} unoptimized /> : <div className="product-placeholder">
        {category === "Bolsos" ? <ShoppingBag size={36} aria-hidden="true" /> : <Footprints size={36} aria-hidden="true" />}
        <span>Imagen por cargar</span>
      </div>}
      <span className="glass item-tag">{category}</span>
    </div>
    <div className="product-details">
      <div className="product-top"><h3>{product.title}</h3><p>{price !== undefined ? `${!variant && amounts.some((n) => n !== firstPrice) ? "Desde " : ""}${cop(price)}` : "No disponible"}</p></div>
      <p className="product-copy">{product.description}</p>
      <form className="product-controls" onSubmit={(event) => { event.preventDefault(); if (variant) add(variant.id); }}>
        <select aria-label={`${label} para ${product.title}`} required value={selection} onChange={(event) => setSelection(event.target.value)}>
          <option value="">{label}</option>
          {variants.map((item) => <option key={item.id} value={item.id} disabled={!item.calculated_price || item.inventory_quantity === 0}>
            {item.title}{item.inventory_quantity === 0 ? " · Agotado" : ""}
          </option>)}
        </select>
        <button type="submit" className="icon-button" aria-label={`Agregar ${product.title} a la bolsa`} disabled={busy}><Plus size={18} /></button>
      </form>
      <ProductReviews id={product.id} />
    </div>
  </article>;
}
