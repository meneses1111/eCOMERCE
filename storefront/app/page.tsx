import { medusa, region } from "../lib/medusa";
import { Product } from "../lib/types";
import { Storefront } from "./storefront";

export const dynamic = "force-dynamic";

export default async function Home() {
  let products: Product[] = [];
  let unavailable = false;
  try {
    const regionId = await region();
    ({ products } = await medusa<{ products: Product[] }>(`/products?region_id=${regionId}&limit=100&fields=+metadata,*variants.calculated_price,+variants.inventory_quantity`));
  } catch (error) {
    console.error(error);
    unavailable = true;
  }
  return <Storefront products={products} unavailable={unavailable} paymentDemo={process.env.PAYMENT_PROVIDER !== "pp_wompi_checkout"} />;
}
