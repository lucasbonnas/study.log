import react from '@vitejs/plugin-react'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'
import { devApi } from './server/devApi'

export default defineConfig(({ mode }) => ({
  // Lê também as variáveis sem VITE_. Elas ficam no servidor e nunca entram no site.
  plugins: [react(), devApi(loadEnv(mode, process.cwd(), ''))],
  test: { environment: 'jsdom', setupFiles: './src/setupTests.ts' },
}))
