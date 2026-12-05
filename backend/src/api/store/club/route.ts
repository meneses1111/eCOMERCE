import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { Modules } from "@medusajs/framework/utils"

const groupName = "Club Rastro"

export async function POST(req: MedusaRequest<{ email?: string; consent?: boolean }>, res: MedusaResponse) {
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : ""
  if (req.body?.consent !== true || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: "Escribe un correo válido y acepta recibir novedades." })
  }
  const customer = req.scope.resolve(Modules.CUSTOMER)
  const lock = req.scope.resolve(Modules.LOCKING)
  await lock.execute("rastro:club-signup", async () => {
    const [existingGroup] = await customer.listCustomerGroups({ name: groupName })
    const group = existingGroup ?? await customer.createCustomerGroups({ name: groupName })
    const [existingMember] = await customer.listCustomers({ email, groups: { id: group.id } })
    if (existingMember) return
    const [existing] = await customer.listCustomers({ email })
    const member = existing ?? await customer.createCustomers({ email })
    await customer.addCustomerToGroup({ customer_id: member.id, customer_group_id: group.id })
  })
  return res.status(200).json({ registered: true })
}
