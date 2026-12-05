const endpoint = process.env.MEDUSA_BACKEND_URL || "http://localhost:9000";

export class StoreError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function medusa<T>(path: string, body?: object): Promise<T> {
  const key = process.env.MEDUSA_PUBLISHABLE_KEY;
  if (!key) throw new StoreError(503, "El catálogo está temporalmente fuera de servicio.");
  const response = await fetch(`${endpoint}/store${path}`, {
    method: body ? "POST" : "GET",
    headers: { "x-publishable-api-key": key, ...(body ? { "content-type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  const result = await response.json();
  if (!response.ok) throw new StoreError(response.status, result.message || "Medusa rechazó la solicitud.");
  return result;
}

export async function region() {
  const { regions } = await medusa<{ regions: { id: string; currency_code: string }[] }>("/regions");
  const colombia = regions.find((item) => item.currency_code === "cop");
  if (!colombia) throw new StoreError(503, "La región Colombia no está configurada.");
  return colombia.id;
}
