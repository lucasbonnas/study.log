import { App } from './App'
import { Splash } from './components/Splash'
import type { FileStore } from './data/fileStore'
import type { NeonClient } from './data/neon'
import type { StudyRepository } from './data/repository'
import { LoginPage } from './pages/LoginPage'

interface Props {
  client: NeonClient
  repository: StudyRepository
  files: FileStore
}

export function Root({ client, repository, files }: Props) {
  const session = client.auth.useSession()

  if (session.isPending) return <Splash text="Carregando seus estudos…" />
  if (!session.data?.user) return <LoginPage auth={client.auth} />

  const { id, name } = session.data.user
  // A chave recria o app ao trocar de conta: nada da pessoa anterior fica na memória.
  return (
    <App
      key={id}
      userName={name}
      repository={repository}
      files={files}
      onSignOut={async () => {
        await files.clearCache()
        await client.auth.signOut()
      }}
    />
  )
}
