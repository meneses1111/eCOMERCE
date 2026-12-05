import { NextRequest, NextResponse } from "next/server";
import { medusa, region, StoreError } from "../../../lib/medusa";
import type { Cart, PaymentSession } from "../../../lib/types";

const CART_COOKIE = "rastro_cart";
const CART_FIELDS = "?fields=+completed_at,*items,*payment_collection,*payment_collection.payment_sessions";
const cookieOptions = { httpOnly: true, sameSite: "lax" as const, path: "/", maxAge: 60 * 60 * 24 * 14 };

function errorResponse(error: unknown) {
  if (error instanceof StoreError && error.status < 500) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  console.error(error);
  return NextResponse.json({ error: "La tienda está temporalmente fuera de servicio." }, { status: 503 });
}

async function readCart(request: NextRequest) {
  const id = request.cookies.get(CART_COOKIE)?.value;
  if (!id || !/^cart_[A-Za-z0-9]+$/.test(id)) return null;
  try {
    const { cart } = await medusa<{ cart: Cart }>(`/carts/${id}${CART_FIELDS}`);
    return cart.completed_at ? null : cart;
  } catch (error) {
    if (error instanceof StoreError && error.status === 404) return null;
    throw error;
  }
}

function cartResponse(cart: Cart) {
  const outgoing = NextResponse.json({ cart: { items: cart.items, subtotal: cart.subtotal, shipping_total: cart.shipping_total, total: cart.total } });
  outgoing.cookies.set(CART_COOKIE, cart.id, { ...cookieOptions, secure: process.env.COOKIE_SECURE === "true" });
  return outgoing;
}

export async function GET(request: NextRequest) {
  try {
    const cart = await readCart(request);
    return cart ? cartResponse(cart) : NextResponse.json({ cart: null });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== (process.env.STOREFRONT_URL || new URL(request.url).origin)) {
    return NextResponse.json({ error: "Origen inválido." }, { status: 403 });
  }
  try {
    const body = await request.json();
    let cart = await readCart(request);
    if (body.action === "add") {
      if (typeof body.variant !== "string" || !/^variant_[A-Za-z0-9]+$/.test(body.variant)) {
        throw new StoreError(400, "Selecciona una variante válida.");
      }
      cart ??= (await medusa<{ cart: Cart }>("/carts", { region_id: await region() })).cart;
      const response = await medusa<{ cart: Cart }>(`/carts/${cart.id}/line-items`, { variant_id: body.variant, quantity: 1 });
      return cartResponse(response.cart);
    }
    if (!cart?.items.length) throw new StoreError(400, "Tu bolsa está vacía.");
    if (body.action === "quantity") {
      if (!cart.items.some((item) => item.id === body.item) || !Number.isInteger(body.quantity) || body.quantity < 0 || body.quantity > 20) {
        throw new StoreError(400, "La cantidad no es válida.");
      }
      if (body.quantity === 0) {
        return cartResponse(await deleteLine(cart.id, body.item));
      }
      const response = await medusa<{ cart: Cart }>(`/carts/${cart.id}/line-items/${body.item}`, { quantity: body.quantity });
      return cartResponse(response.cart);
    }
    if (body.action !== "checkout") throw new StoreError(400, "La acción no es válida.");

    const fields = ["email", "first_name", "last_name", "address_1", "city", "province", "postal_code", "phone"] as const;
    const input = Object.fromEntries(fields.map((field) => [field, typeof body[field] === "string" ? body[field].trim() : ""]));
    if (fields.some((field) => !input[field] || input[field].length > 160) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) {
      throw new StoreError(400, "Completa el correo y los datos de envío.");
    }
    const { email, ...address } = input;
    await medusa(`/carts/${cart.id}`, { email, shipping_address: { ...address, country_code: "co" } });
    const { shipping_options } = await medusa<{ shipping_options: { id: string }[] }>(`/shipping-options?cart_id=${cart.id}`);
    if (!shipping_options.length) throw new StoreError(400, "No hay un envío disponible para la dirección indicada.");
    await medusa(`/carts/${cart.id}/shipping-methods`, { option_id: shipping_options[0].id });
    const { code } = await medusa<{ code: string }>("/rastreo", { cartId: cart.id });
    const provider = process.env.PAYMENT_PROVIDER || "pp_system_default";
    const collection = cart.payment_collection ?? (await medusa<{ payment_collection: { id: string } }>("/payment-collections", { cart_id: cart.id })).payment_collection;
    const { payment_collection } = await medusa<{ payment_collection: { payment_sessions: PaymentSession[] } }>(
      `/payment-collections/${collection.id}/payment-sessions`,
      { provider_id: provider, data: { trackingCode: code } },
    );
    const trackingUrl = `/seguimiento?codigo=${encodeURIComponent(code)}`;
    let destination = trackingUrl;
    if (provider === "pp_wompi_checkout") {
      const session = payment_collection.payment_sessions.find((item) => item.provider_id === provider);
      const checkout = session?.data.checkoutUrl;
      if (!checkout || new URL(checkout).origin !== "https://checkout.wompi.co") {
        throw new StoreError(502, "No se obtuvo una sesión de Wompi.");
      }
      destination = checkout;
    } else {
      const completion = await medusa<{ type: string; error?: { message: string } }>(`/carts/${cart.id}/complete`, {});
      if (completion.type !== "order") throw new StoreError(409, completion.error?.message || "No se pudo confirmar el pedido.");
    }
    const outgoing = NextResponse.json({ destination });
    outgoing.cookies.delete(CART_COOKIE);
    return outgoing;
  } catch (error) {
    return errorResponse(error);
  }
}

async function deleteLine(cartId: string, itemId: string) {
  const response = await fetch(`${process.env.MEDUSA_BACKEND_URL || "http://localhost:9000"}/store/carts/${cartId}/line-items/${itemId}`, {
    method: "DELETE",
    headers: { "x-publishable-api-key": process.env.MEDUSA_PUBLISHABLE_KEY! },
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new StoreError(response.status, "No se pudo eliminar el producto.");
  const { parent } = await response.json();
  return parent as Cart;
}
