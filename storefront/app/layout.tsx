import type { Metadata } from "next";
import "@fontsource-variable/figtree";
import "@fontsource-variable/inter";
import "./globals.css";

export const metadata: Metadata = {
  title: "Rastro | Zapatillas y lociones",
  description: "Zapatillas en tallas EU y lociones en onzas. Consulta el estado de tu pedido en Rastro.",
  referrer: "same-origin",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es-CO"><body>{children}</body></html>;
}
