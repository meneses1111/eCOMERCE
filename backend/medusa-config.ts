import { loadEnv, defineConfig, Modules } from '@medusajs/framework/utils'

loadEnv(process.env.NODE_ENV || 'development', process.cwd())

function secret(name: "JWT_SECRET" | "COOKIE_SECRET") {
  const value = process.env[name]
  if (!value || value.length < 32) throw new Error(`Configura ${name} con al menos 32 caracteres.`)
  return value
}

module.exports = defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    http: {
      storeCors: process.env.STORE_CORS!,
      adminCors: process.env.ADMIN_CORS!,
      authCors: process.env.AUTH_CORS!,
      jwtSecret: secret("JWT_SECRET"),
      cookieSecret: secret("COOKIE_SECRET"),
    }
  },
  modules: [
    { resolve: "./src/modules/reviews" },
    ...(process.env.WOMPI_PUBLIC_KEY ? [{
      resolve: "@medusajs/medusa/payment",
      key: Modules.PAYMENT,
      options: { providers: [{ resolve: "./src/modules/wompi", id: "checkout" }] },
    }] : []),
  ],
})
