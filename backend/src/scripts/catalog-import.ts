import { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules, ProductStatus } from "@medusajs/framework/utils"
import {
  createInventoryLevelsWorkflow,
  createProductCategoriesWorkflow,
  createProductsWorkflow,
  updateProductsWorkflow,
} from "@medusajs/medusa/core-flows"
import reference from "./data/paisa-catalog.json"

const categories = [
  ["Zapatillas", "zapatillas"], ["Lociones", "lociones"], ["Sandalias", "sandalias"], ["Bolsos", "bolsos"],
]
const baseHandles = new Map([["bruma-runner", "Zapatillas"], ["asfalto-low", "Zapatillas"], ["ambar-01", "Lociones"], ["bosque-02", "Lociones"]])
const sku = (handle: string, size: number) => `REF-${handle.toUpperCase()}-${size || "U"}`

export default async function importCatalog({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const inventory = container.resolve(Modules.INVENTORY)
  const products = container.resolve(Modules.PRODUCT)
  const store = container.resolve(Modules.STORE)
  const fulfillment = container.resolve(Modules.FULFILLMENT)
  const locations = container.resolve(Modules.STOCK_LOCATION)
  const [shop] = await store.listStores()
  const [profile] = await fulfillment.listShippingProfiles({ name: "Envíos Colombia" }, { take: 1 })
  const [location] = await locations.listStockLocations({ name: "Bodega de demostración" }, { take: 1 })
  if (!shop?.default_sales_channel_id || !profile || !location) throw new Error("Ejecuta primero npm run seed.")
  const channelId = shop.default_sales_channel_id
  const existingCategories = await products.listProductCategories({ handle: categories.map(([, handle]) => handle) })
  const missingCategories = categories.filter(([, handle]) => !existingCategories.some((category) => category.handle === handle))
  if (missingCategories.length) {
    const { result } = await createProductCategoriesWorkflow(container).run({
      input: { product_categories: missingCategories.map(([name, handle]) => ({ name, handle, is_active: true })) },
    })
    existingCategories.push(...result)
  }
  const categoryIds = new Map(existingCategories.map((category) => [category.name, category.id]))
  const base = await products.listProducts({ handle: [...baseHandles.keys()] }, { relations: ["categories"] })
  const unclassified = base.filter((product) => !product.categories?.length)
  if (unclassified.length) await updateProductsWorkflow(container).run({
    input: { products: unclassified.map((product) => ({ id: product.id, categories: [{ id: categoryIds.get(baseHandles.get(product.handle!)!)! }] })) },
  })

  const demoStock = process.env.CATALOG_DEMO_STOCK === "true"
  let added = 0
  for (let offset = 0; offset < reference.length; offset += 18) {
    const batch = reference.slice(offset, offset + 18)
    const handles = batch.map((item) => `ref-${item.handle}`)
    const existing = await products.listProducts({ handle: handles }, { take: handles.length })
    const seen = new Set(existing.map((item) => item.handle))
    const pending = batch.filter((item) => !seen.has(`ref-${item.handle}`))
    if (pending.length) {
      await createProductsWorkflow(container).run({
        input: { products: pending.map((item) => {
          const option = item.sizes.length ? "Talla EU" : "Presentación"
          const sizes = item.sizes.length ? item.sizes : [0]
          const labels = sizes.map((size) => size ? `EU ${size}` : "Única")
          return {
            title: item.title, handle: `ref-${item.handle}`, status: ProductStatus.PUBLISHED,
            categories: [{ id: categoryIds.get(item.category)! }],
            shipping_profile_id: profile.id, sales_channels: [{ id: channelId }],
            metadata: { category: item.category, source_url: `https://www.paisasneakers.com/products/${item.handle}`, reference: true },
            options: [{ title: option, values: labels }],
            variants: sizes.map((size, index) => ({
              title: labels[index], sku: sku(item.handle, size), options: { [option]: labels[index] },
              manage_inventory: true, allow_backorder: false, prices: [{ currency_code: "cop", amount: item.price }],
            })),
          }
        }) },
      })
      added += pending.length
    }

    const quantities = new Map(batch.flatMap((item) => (item.sizes.length ? item.sizes : [0]).map((size) =>
      [sku(item.handle, size), demoStock && item.available ? 3 : 0] as const)))
    const stock = await inventory.listInventoryItems({ sku: [...quantities.keys()] }, { take: quantities.size })
    const levels = await inventory.listInventoryLevels({ inventory_item_id: stock.map((item) => item.id), location_id: location.id }, { take: stock.length })
    const stocked = new Set(levels.map((level) => level.inventory_item_id))
    const missing = stock.filter((item) => !stocked.has(item.id))
    if (missing.length) await createInventoryLevelsWorkflow(container).run({
      input: { inventory_levels: missing.map((item) => ({
        inventory_item_id: item.id, location_id: location.id, stocked_quantity: quantities.get(item.sku!) || 0,
      })) },
    })
  }
  logger.info(`Catálogo de referencia: ${reference.length} fichas, ${added} nuevas.`)
}
