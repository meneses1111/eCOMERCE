import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";

const store = new URL(process.env.STOREFRONT_URL || "http://localhost:8000");
const backend = new URL(process.env.MEDUSA_BACKEND_URL || "http://127.0.0.1:9000");
for (const url of [store, backend]) assert(["localhost", "127.0.0.1"].includes(url.hostname), "Usa una tienda de prueba local.");
const { MEDUSA_PUBLISHABLE_KEY: key, QA_STATE_FILE: stateFile, QA_ADMIN_EMAIL: email, QA_ADMIN_PASSWORD: password } = process.env;
assert(key && stateFile, "Configura la llave publicable y el archivo temporal de pruebas.");

let cookie = "";
const publishable = { "x-publishable-api-key": key };

async function request(origin, path, { body, status = 200, headers = {} } = {}) {
  const response = await fetch(new URL(path, origin), {
    method: body === undefined ? "GET" : "POST",
    headers: { ...(body === undefined ? {} : { "content-type": "application/json" }), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
  const raw = await response.text();
  assert.equal(response.status, status, `${path}: ${raw.slice(0, 250)}`);
  let data;
  try { data = JSON.parse(raw); } catch { data = raw; }
  return { response, data };
}

async function web(path, body, status = 200) {
  const { response, data } = await request(store, path, { body, status, headers: { origin: store.origin, ...(cookie ? { cookie } : {}) } });
  const setCookie = response.headers.get("set-cookie");
  if (setCookie) cookie = setCookie.split(";")[0];
  return data;
}

async function checkout() {
  const { response, data: html } = await request(store, "/");
  assert(html.includes("Una firma"));
  assert.equal(response.headers.get("x-frame-options"), "DENY");
  assert(!html.includes(key));
  const { data: { regions: [region] } } = await request(backend, "/store/regions", { headers: publishable });
  const fields = new URLSearchParams({ region_id: region.id, limit: "30", fields: "+metadata,*variants.calculated_price" });
  const { data: { products } } = await request(backend, `/store/products?${fields}&handle[]=bruma-runner&handle[]=ambar-01`, { headers: publishable });
  const shoe = products.find((item) => item.handle === "bruma-runner");
  const perfume = products.find((item) => item.handle === "ambar-01");
  assert(shoe && perfume);
  const shoeVariant = shoe.variants.find((item) => item.title === "EU 40");
  const perfumeVariant = perfume.variants.find((item) => item.title === "3,4 oz");
  assert(shoeVariant && perfumeVariant);

  await web("/api/tienda", { action: "add", variant: shoeVariant.id });
  const { cart } = await web("/api/tienda", { action: "add", variant: perfumeVariant.id });
  const item = cart.items.find((entry) => entry.variant_title === "3,4 oz");
  assert(item);
  const edited = await web("/api/tienda", { action: "quantity", item: item.id, quantity: 2 });
  assert.equal(edited.cart.items.find((entry) => entry.id === item.id).quantity, 2);
  const reduced = await web("/api/tienda", { action: "quantity", item: item.id, quantity: 0 });
  assert.equal(reduced.cart.items.length, 1);

  const result = await web("/api/tienda", {
    action: "checkout", first_name: "Cliente", last_name: "Pruebas",
    email: "compra-qa@example.test", phone: "3000000000", address_1: "Calle de prueba",
    city: "Cali", province: "Valle del Cauca", postal_code: "760001",
  });
  assert(result.destination.startsWith("/seguimiento?"), "El proceso necesita pagos simulados.");
  const code = new URL(result.destination, store).searchParams.get("codigo");
  assert(code);
  const tracking = await web("/api/seguimiento", { code });
  assert.equal(tracking.payment, "simulated");
  assert.equal(tracking.shipping, "received");
  const invalidCode = code.slice(0, -1) + (code.endsWith("0") ? "1" : "0");
  await web("/api/seguimiento", { code: invalidCode }, 404);
  await web("/api/resenas", { code, product: shoe.id, rating: 5 }, 403);
  await web("/api/club", { email: "club-qa@example.test", consent: false }, 400);
  await web("/api/club", { email: "club-qa@example.test", consent: true });
  await web("/api/club", { email: "club-qa@example.test", consent: true });
  await request(backend, "/admin/rastro-reviews", { status: 401 });
  writeFileSync(stateFile, JSON.stringify({ code, order: tracking.orderNumber, product: shoe.id, otherProduct: perfume.id }));
  console.log("Compra, tallas, oz, seguimiento firmado, club y restricciones de acceso verificados.");
}

async function reviews() {
  const { code, order, product, otherProduct } = JSON.parse(readFileSync(stateFile, "utf8"));
  const tracking = await web("/api/seguimiento", { code });
  assert.equal(tracking.shipping, "delivered");
  assert.equal(tracking.orderNumber, order);
  assert(tracking.labels.some((label) => label.number === "GUIA-QA-01"));
  assert.deepEqual(tracking.reviewable.map((item) => item.id), [product]);
  await web("/api/resenas", { code, product: otherProduct, rating: 5 }, 403);
  await web("/api/resenas", { code, product, rating: 6 }, 400);
  await web("/api/resenas", { code, product, rating: 5, comment: "Comentario de prueba automatizada." }, 201);
  await web("/api/resenas", { code, product, rating: 4 }, 409);
  assert.equal((await web(`/api/resenas?producto=${product}`)).reviews.length, 0);

  assert(email && password, "Configura el usuario local de moderación.");
  const { data: { token } } = await request(backend, "/auth/user/emailpass", { body: { email, password } });
  const headers = { authorization: `Bearer ${token}` };
  const { data: pending } = await request(backend, "/admin/rastro-reviews", { headers });
  const review = pending.reviews.find((item) => item.product_id === product && item.comment === "Comentario de prueba automatizada.");
  assert(review);
  await request(backend, "/admin/rastro-reviews", { body: { id: review.id, status: "published" }, headers });
  const published = (await web(`/api/resenas?producto=${product}`)).reviews.find((item) => item.id === review.id);
  assert(published);
  assert.deepEqual(Object.keys(published).sort(), ["comment", "created_at", "id", "rating"]);
  console.log("Entrega, compra verificada, duplicados, moderación y privacidad de reseñas verificados.");
}

if (process.argv[2] === "checkout") await checkout();
else if (process.argv[2] === "reviews") await reviews();
else throw new Error("Indica checkout o reviews.");
