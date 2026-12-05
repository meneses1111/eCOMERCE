import { catalog, type Catalog } from "../lib/catalog";
import { Storefront } from "./storefront";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ categoria?: string; pagina?: string; buscar?: string }> }) {
  let data: Catalog = { products: [], categories: [], category: "", page: 1, pages: 0, search: "", total: 0 };
  let unavailable = false;
  try {
    data = await catalog(await searchParams);
  } catch (error) {
    console.error(error);
    unavailable = true;
  }
  return <Storefront catalog={data} unavailable={unavailable} paymentDemo={process.env.PAYMENT_PROVIDER !== "pp_wompi_checkout"} />;
}
