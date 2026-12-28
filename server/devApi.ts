import type { Plugin } from 'vite'
import { handleFile } from './fileService'

/** Atende /api/files no `npm run dev`. Em produção, quem atende é a Vercel. */
export const devApi = (env: Record<string, string>): Plugin => ({
  name: 'studylog-dev-api',
  configureServer(server) {
    server.middlewares.use('/api/files', (request, response, next) => {
      const { authorization } = request.headers
      handleFile(
        new Request(`http://localhost${request.originalUrl}`, {
          method: request.method,
          headers: authorization ? { authorization } : {},
        }),
        env,
      )
        .then(async (result) => {
          response.writeHead(result.status, Object.fromEntries(result.headers))
          response.end(await result.text())
        })
        .catch(next)
    })
  },
})
