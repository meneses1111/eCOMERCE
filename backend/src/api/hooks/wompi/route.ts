import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"
import { processPaymentWorkflow } from "@medusajs/medusa/core-flows"
import { getTransaction, providerId, verifiedEvent } from "../../../modules/wompi/gateway"

export async function POST(req: MedusaRequest, res: MedusaResponse) {
  if (!process.env.WOMPI_PUBLIC_KEY) return res.status(404).json({})
  const event = verifiedEvent(req.body)
  if (!event) return res.status(400).json({ message: "Firma inválida." })
  const transaction = await getTransaction(event.id)
  if (transaction.id !== event.id || !/^payses_[A-Za-z0-9]+$/.test(transaction.reference) || transaction.currency !== "COP") {
    return res.status(200).json({})
  }
  const payment = req.scope.resolve(Modules.PAYMENT)
  const [session] = await payment.listPaymentSessions({ id: transaction.reference, provider_id: providerId })
  if (!session || Number(session.amount) * 100 !== transaction.amount_in_cents ||
      (session.data?.transactionId && session.data.transactionId !== transaction.id && session.data.wompiStatus === "APPROVED")) {
    return res.status(200).json({})
  }
  if (transaction.status === "PENDING" || (session.data?.wompiStatus === "APPROVED" && transaction.status !== "APPROVED")) {
    return res.status(200).json({})
  }
  await payment.updatePaymentSession({
    id: session.id, amount: session.amount, currency_code: session.currency_code,
    data: { ...session.data, transactionId: transaction.id, wompiStatus: transaction.status },
  })
  if (transaction.status === "APPROVED") {
    await processPaymentWorkflow(req.scope).run({
      input: { action: "captured", data: { session_id: session.id, amount: session.amount } },
    })
  }
  return res.status(200).json({})
}
