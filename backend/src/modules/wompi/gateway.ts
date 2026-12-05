import { createHash, timingSafeEqual } from "node:crypto"

export const providerId = "pp_wompi_checkout"
export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex")
export const safeEqual = (a: string, b: string) => {
  const left = Buffer.from(a)
  const right = Buffer.from(b)
  return left.length === right.length && timingSafeEqual(left, right)
}

export type WompiTransaction = {
  id: string
  reference: string
  amount_in_cents: number
  currency: string
  status: "PENDING" | "APPROVED" | "DECLINED" | "VOIDED" | "ERROR"
}

export function wompiConfig() {
  const publicKey = process.env.WOMPI_PUBLIC_KEY
  const integrity = process.env.WOMPI_INTEGRITY_SECRET
  const events = process.env.WOMPI_EVENTS_SECRET
  if (!publicKey?.startsWith("pub_test_") || !integrity?.startsWith("test_integrity_") || !events?.startsWith("test_events_")) {
    throw new Error("Configura las tres llaves sandbox de Wompi.")
  }
  return { publicKey, integrity, events }
}

export function checkoutUrl(reference: string, cents: number, trackingCode: string) {
  const { publicKey, integrity } = wompiConfig()
  const redirect = new URL("/seguimiento", process.env.STOREFRONT_URL || "http://localhost:8000")
  redirect.searchParams.set("codigo", trackingCode)
  const url = new URL("https://checkout.wompi.co/p/")
  url.search = new URLSearchParams({
    "public-key": publicKey,
    currency: "COP",
    "amount-in-cents": String(cents),
    reference,
    "signature:integrity": sha256(`${reference}${cents}COP${integrity}`),
    "redirect-url": redirect.toString(),
  }).toString()
  return url.toString()
}

type Event = {
  event?: string
  environment?: string
  timestamp?: number
  signature?: { properties?: string[]; checksum?: string }
  data?: { transaction?: WompiTransaction }
}

export function verifiedEvent(body: unknown) {
  const event = body as Event | null
  const details = event?.data?.transaction
  const fields = event?.signature?.properties
  const checksum = event?.signature?.checksum
  if (event?.event !== "transaction.updated" || event.environment !== "test" || !details ||
      !Array.isArray(fields) || fields.length > 15 || typeof checksum !== "string" ||
      !Number.isSafeInteger(event.timestamp) ||
      !["transaction.id", "transaction.status", "transaction.amount_in_cents"].every((key) => fields.includes(key))) return null
  const values = fields.map((path) => {
    if (typeof path !== "string") return undefined
    return path.split(".").reduce<unknown>((value, key) =>
      value && typeof value === "object" && Object.prototype.hasOwnProperty.call(value, key) ? (value as Record<string, unknown>)[key] : undefined,
    event.data)
  })
  if (values.some((value) => typeof value !== "string" && typeof value !== "number")) return null
  const expected = sha256(`${values.join("")}${event.timestamp}${wompiConfig().events}`)
  return safeEqual(expected, checksum.toLowerCase()) ? details : null
}

export async function getTransaction(id: string) {
  if (!/^[A-Za-z0-9-]{5,100}$/.test(id)) throw new Error("Identificador de transacción inválido.")
  const response = await fetch(`https://sandbox.wompi.co/v1/transactions/${id}`, { signal: AbortSignal.timeout(8000) })
  if (!response.ok) throw new Error("Wompi no confirmó la transacción.")
  const { data } = await response.json() as { data: WompiTransaction }
  return data
}
