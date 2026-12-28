import { createClient } from '@neon/neon-js'
import { BetterAuthReactAdapter } from '@neon/neon-js/auth/react/adapters'

const authUrl = import.meta.env.VITE_NEON_AUTH_URL as string | undefined
const dataApiUrl = import.meta.env.VITE_NEON_DATA_API_URL as string | undefined

export const isConfigured = Boolean(authUrl && dataApiUrl)

export const createNeon = () =>
  createClient({
    auth: { url: authUrl!, adapter: BetterAuthReactAdapter() },
    dataApi: { url: dataApiUrl! },
  })

export type NeonClient = ReturnType<typeof createNeon>
