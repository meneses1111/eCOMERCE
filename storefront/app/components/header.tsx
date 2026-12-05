import { ShoppingBag } from "lucide-react";

export function Header({ count, openBag }: { count?: number; openBag?: () => void }) {
  return <header className="header wrap">
    <a href="/" className="wordmark" aria-label="Rastro, inicio">RASTRO<span>.</span></a>
    <nav aria-label="Principal" className="glass nav-main">
      <a href="/#coleccion">Colección</a><a href="/#firma">Nuestra firma</a><a href="/#club">El club</a>
    </nav>
    <div className="header-tools">
      <a href="/seguimiento">Seguimiento</a>
      {openBag && <button className="glass bag-button" type="button" onClick={openBag} aria-label={`Abrir bolsa, ${count ?? 0} artículos`}>
        <ShoppingBag size={17} aria-hidden="true"/><span>{count ?? 0}</span>
      </button>}
    </div>
  </header>;
}

export function Footer() {
  return <footer className="footer wrap">
    <a href="/" className="wordmark">RASTRO<span>.</span></a>
    <p>Zapatillas y lociones · Colombia</p>
    <a href="/seguimiento">Seguimiento de pedidos</a>
  </footer>;
}
