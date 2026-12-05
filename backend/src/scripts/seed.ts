import { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules, ProductStatus } from "@medusajs/framework/utils"
import {
  createApiKeysWorkflow,
  createInventoryLevelsWorkflow,
  createProductsWorkflow,
  createRegionsWorkflow,
  createSalesChannelsWorkflow,
  createShippingOptionsWorkflow,
  createShippingProfilesWorkflow,
  createStockLocationsWorkflow,
  linkSalesChannelsToApiKeyWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
  updateStoresWorkflow,
} from "@medusajs/medusa/core-flows"

const catalog = [
  { title: "Bruma Runner", handle: "bruma-runner", category: "Zapatillas", option: "Talla EU", sizes: ["EU 38", "EU 39", "EU 40", "EU 41", "EU 42"], price: 219900, description: "Malla marfil, paneles en gamuza y suela de caucho." },
  { title: "Asfalto Low", handle: "asfalto-low", category: "Zapatillas", option: "Talla EU", sizes: ["EU 39", "EU 40", "EU 41", "EU 42", "EU 43"], price: 249900, description: "Perfil bajo, contraste negro y crema y suela plana." },
  { title: "Ámbar 01", handle: "ambar-01", category: "Lociones", option: "Presentación", sizes: ["1,7 oz", "3,4 oz"], price: 139900, description: "Fragancia cálida con notas de ámbar, cedro y vainilla." },
  { title: "Bosque 02", handle: "bosque-02", category: "Lociones", option: "Presentación", sizes: ["1,7 oz", "3,4 oz"], price: 149900, description: "Fragancia fresca con notas verdes, bergamota y vetiver." },
]

export default async function seed({ container }: ExecArgs) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const link = container.resolve(ContainerRegistrationKeys.LINK)
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const storeService = container.resolve(Modules.STORE)
  const fulfillment = container.resolve(Modules.FULFILLMENT)
  const auth = container.resolve(Modules.API_KEY)

  const [existingKey] = await auth.listApiKeys({ title: "Rastro Storefront", type: "publishable" })
  if (existingKey) {
    logger.info(`MEDUSA_PUBLISHABLE_KEY=${existingKey.token}`)
    return
  }

  const [store] = await storeService.listStores()
  const { result: [channel] } = await createSalesChannelsWorkflow(container).run({
    input: { salesChannelsData: [{ name: "Tienda en línea" }] },
  })
  await updateStoresWorkflow(container).run({
    input: {
      selector: { id: store.id },
      update: {
        name: "Rastro",
        default_sales_channel_id: channel.id,
        supported_currencies: [{ currency_code: "cop", is_default: true }],
      },
    },
  })
  const { result: [region] } = await createRegionsWorkflow(container).run({
    input: { regions: [{
      name: "Colombia", currency_code: "cop", countries: ["co"],
      automatic_taxes: false,
      payment_providers: [process.env.WOMPI_PUBLIC_KEY ? "pp_wompi_checkout" : "pp_system_default"],
    }] },
  })
  const { result: [location] } = await createStockLocationsWorkflow(container).run({
    input: { locations: [{ name: "Bodega de demostración", address: { city: "Cali", country_code: "CO", address_1: "Bodega de muestra" } }] },
  })
  await linkSalesChannelsToStockLocationWorkflow(container).run({
    input: { id: location.id, add: [channel.id] },
  })
  await link.create({
    [Modules.STOCK_LOCATION]: { stock_location_id: location.id },
    [Modules.FULFILLMENT]: { fulfillment_provider_id: "manual_manual" },
  })
  const { result: [profile] } = await createShippingProfilesWorkflow(container).run({
    input: { data: [{ name: "Envíos Colombia", type: "default" }] },
  })
  const set = await fulfillment.createFulfillmentSets({
    name: "Envíos nacionales",
    type: "shipping",
    service_zones: [{ name: "Colombia", geo_zones: [{ country_code: "co", type: "country" }] }],
  })
  await link.create({
    [Modules.STOCK_LOCATION]: { stock_location_id: location.id },
    [Modules.FULFILLMENT]: { fulfillment_set_id: set.id },
  })
  await createShippingOptionsWorkflow(container).run({
    input: [{
      name: "Envío nacional", price_type: "flat", provider_id: "manual_manual",
      service_zone_id: set.service_zones[0].id, shipping_profile_id: profile.id,
      type: { label: "Estándar", description: "Entrega nacional", code: "standard-co" },
      prices: [{ currency_code: "cop", amount: 12000 }, { region_id: region.id, amount: 12000 }],
      rules: [
        { attribute: "enabled_in_store", value: "true", operator: "eq" },
        { attribute: "is_return", value: "false", operator: "eq" },
      ],
    }],
  })
  await createProductsWorkflow(container).run({
    input: { products: catalog.map((product) => ({
      title: product.title, handle: product.handle, description: product.description,
      thumbnail: `/catalogo/${product.handle}.webp`,
      status: ProductStatus.PUBLISHED, shipping_profile_id: profile.id,
      sales_channels: [{ id: channel.id }],
      metadata: { category: product.category },
      options: [{ title: product.option, values: product.sizes }],
      variants: product.sizes.map((size, index) => ({
        title: size, sku: `${product.handle.toUpperCase()}-${index + 1}`,
        options: { [product.option]: size }, manage_inventory: true, allow_backorder: false,
        prices: [{ currency_code: "cop", amount: product.price + (product.category === "Lociones" && index === 1 ? 50000 : 0) }],
      })),
    })) },
  })
  const { data: inventory } = await query.graph({ entity: "inventory_item", fields: ["id"] })
  await createInventoryLevelsWorkflow(container).run({
    input: { inventory_levels: inventory.map((item) => ({
      inventory_item_id: item.id, location_id: location.id, stocked_quantity: 12,
    })) },
  })
  const { result: [key] } = await createApiKeysWorkflow(container).run({
    input: { api_keys: [{ title: "Rastro Storefront", type: "publishable", created_by: "" }] },
  })
  await linkSalesChannelsToApiKeyWorkflow(container).run({ input: { id: key.id, add: [channel.id] } })
  logger.info(`MEDUSA_PUBLISHABLE_KEY=${key.token}`)
}
