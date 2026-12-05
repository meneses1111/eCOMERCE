import { ModuleProvider, Modules } from "@medusajs/framework/utils"
import WompiService from "./service"

export default ModuleProvider(Modules.PAYMENT, { services: [WompiService] })
