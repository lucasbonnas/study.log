import { App } from './App'
import type { NeonClient } from './data/neon'
import type { StudyRepository } from './data/repository'
import { LoginPage } from './pages/LoginPage'

export function Root({ client, repository }: { client: NeonClient; repository: StudyRepository }) {
  const session = client.auth.useSession()

  if (session.isPending)
    return (
      <main>
        <p role="status">Carregando…</p>
      </main>
    )
  if (!session.data?.user) return <LoginPage auth={client.auth} />

  const { id, name } = session.data.user
  // A chave recria o app ao trocar de conta: nada da pessoa anterior fica na memória.
  return (
    <App key={id} userName={name} repository={repository} onSignOut={() => client.auth.signOut()} />
  )
}
