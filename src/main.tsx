import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { neonFileStore } from './data/fileStore'
import { createNeon, isConfigured } from './data/neon'
import { neonRepository } from './data/neonRepository'
import { Root } from './Root'
import './styles.css'

const root = createRoot(document.getElementById('root')!)

if (isConfigured) {
  const client = createNeon()
  const repository = neonRepository(client)
  const files = neonFileStore(client)
  root.render(
    <StrictMode>
      <BrowserRouter>
        <Root client={client} repository={repository} files={files} />
      </BrowserRouter>
    </StrictMode>,
  )
} else {
  root.render(
    <main>
      <h1>Falta configurar</h1>
      <p>Copie .env.example para .env e preencha os endereços do Neon.</p>
    </main>,
  )
}
