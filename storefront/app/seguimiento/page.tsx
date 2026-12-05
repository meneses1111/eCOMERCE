import { Footer, Header } from "../components/header";
import { TrackingForm } from "./tracking-form";

export default async function TrackingPage({ searchParams }: { searchParams: Promise<{ codigo?: string }> }) {
  const { codigo } = await searchParams;
  return <>
    <Header />
    <main className="tracking glass">
      <p className="eyebrow">Servicio de pedidos</p>
      <h1>Sigue tu pedido.</h1>
      <p>Consulta el pago y el envío con el código que obtuviste al realizar tu compra.</p>
      <TrackingForm initialCode={typeof codigo === "string" ? codigo : ""} />
    </main>
    <Footer />
  </>;
}
