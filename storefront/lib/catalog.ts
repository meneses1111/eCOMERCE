import { medusa, region } from "./medusa";
import type { Product } from "./types";

const pageSize = 12;
type Category = { id: string; name: string; handle: string };

export async function catalog(params: { categoria?: string; pagina?: string; buscar?: string }) {
  const search = typeof params.buscar === "string" ? params.buscar.trim().slice(0, 80) : "";
  const page = typeof params.pagina === "string" && /^\d{1,4}$/.test(params.pagina) ? Math.max(Number(params.pagina), 1) : 1;
  const [regionId, categoryResult] = await Promise.all([
    region(),
    medusa<{ product_categories: Category[] }>("/product-categories?limit=30&fields=id,name,handle"),
  ]);
  const categories = categoryResult.product_categories;
  const category = categories.find((item) => item.handle === params.categoria);
  const query = new URLSearchParams({
    region_id: regionId, limit: String(pageSize), offset: String((page - 1) * pageSize),
    fields: "+metadata,*variants.calculated_price,+variants.inventory_quantity",
    order: "title",
  });
  if (category) query.set("category_id[]", category.id);
  if (search) query.set("q", search);
  const { products, count } = await medusa<{ products: Product[]; count: number }>(`/products?${query}`);
  return { products, total: count, categories, category: category?.handle || "", page, pages: Math.ceil(count / pageSize), search };
}

export type Catalog = Awaited<ReturnType<typeof catalog>>;
