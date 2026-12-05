import { AbstractPaymentProvider, MedusaError, PaymentSessionStatus } from "@medusajs/framework/utils"
import type { InitiatePaymentInput, UpdatePaymentInput, AuthorizePaymentInput } from "@medusajs/framework/types"
import { checkoutUrl, getTransaction } from "./gateway"

export default class WompiService extends AbstractPaymentProvider {
  static identifier = "wompi"

  constructor(container: Record<string, unknown>, options: Record<string, unknown>) {
    super(container, options)
  }

  async initiatePayment(input: InitiatePaymentInput) {
    const { session_id, trackingCode } = input.data || {}
    const cents = Math.round(Number(input.amount) * 100)
    if (typeof session_id !== "string" || typeof trackingCode !== "string" ||
        !/^cart_[A-Za-z0-9]+\.[a-f0-9]{64}$/.test(trackingCode) ||
        input.currency_code !== "cop" || !Number.isSafeInteger(cents) || cents <= 0) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "Datos de pago Wompi inválidos.")
    }
    return { id: session_id, data: { session_id, trackingCode, cents, checkoutUrl: checkoutUrl(session_id, cents, trackingCode) } }
  }

  async authorizePayment({ data, context }: AuthorizePaymentInput) {
    if (context?.idempotency_key && context.idempotency_key !== data?.session_id) {
      return { status: PaymentSessionStatus.ERROR, data }
    }
    if (typeof data?.transactionId !== "string") return { status: PaymentSessionStatus.PENDING_AUTHORIZATION, data }
    const transaction = await getTransaction(data.transactionId)
    if (transaction.reference !== data.session_id || transaction.amount_in_cents !== data.cents || transaction.currency !== "COP") {
      return { status: PaymentSessionStatus.ERROR, data }
    }
    const status = transaction.status === "APPROVED" ? PaymentSessionStatus.AUTHORIZED :
      transaction.status === "PENDING" ? PaymentSessionStatus.PENDING_AUTHORIZATION :
      PaymentSessionStatus.ERROR
    return { status, data }
  }

  async updatePayment(input: UpdatePaymentInput) {
    if (input.data?.transactionId &&
        (input.currency_code !== "cop" || Math.round(Number(input.amount) * 100) !== input.data.cents)) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "El importe de la transacción cambió.")
    }
    if (input.data?.transactionId) return { data: input.data }
    return this.initiatePayment(input)
  }

  async capturePayment({ data }: AuthorizePaymentInput) {
    const validated = await this.authorizePayment({ data })
    if (validated.status !== PaymentSessionStatus.AUTHORIZED) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Wompi todavía no confirma la captura.")
    }
    return { data }
  }

  async getPaymentStatus(input: AuthorizePaymentInput) { return this.authorizePayment(input) }
  async retrievePayment({ data }: AuthorizePaymentInput) { return { data } }
  async cancelPayment({ data }: AuthorizePaymentInput) { return { data } }
  async deletePayment({ data }: AuthorizePaymentInput) { return { data } }
  async refundPayment(): Promise<never> {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Los reembolsos Wompi no están implementados en esta versión.")
  }
  async getWebhookActionAndData() { return { action: "not_supported" as const } }
}
