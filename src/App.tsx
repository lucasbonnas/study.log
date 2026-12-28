import { NavLink, Route, Routes } from 'react-router'
import type { StudyRepository } from './data/repository'
import { useSubjects } from './data/useSubjects'
import { DashboardPage } from './pages/DashboardPage'
import { EmptyPage } from './pages/EmptyPage'
import { SubjectPage } from './pages/SubjectPage'
import { SubjectsPage } from './pages/SubjectsPage'

const sections = [
  { to: '/', label: 'Painel' },
  { to: '/trilhas', label: 'Trilhas' },
  { to: '/biblioteca', label: 'Biblioteca' },
  { to: '/notas', label: 'Notas' },
]

interface Props {
  userName: string
  repository: StudyRepository
  onSignOut: () => void
}

export function App({ userName, repository, onSignOut }: Props) {
  const { subjects, error, reload, importSubject, setStatus } = useSubjects(repository)

  return (
    <div className="shell">
      <nav aria-label="Seções">
        <strong>Studylog</strong>
        {sections.map(({ to, label }) => (
          <NavLink key={to} to={to} end={to === '/'}>
            {label}
          </NavLink>
        ))}
      </nav>
      <main>
        {error && (
          <div role="alert" className="card notice">
            <p>{error}</p>
            <button onClick={() => void reload()}>Tentar de novo</button>
          </div>
        )}
        {!subjects ? (
          !error && <p role="status">Carregando seus estudos…</p>
        ) : (
          <Routes>
            <Route
              index
              element={
                <DashboardPage subjects={subjects} userName={userName} onSignOut={onSignOut} />
              }
            />
            <Route
              path="trilhas"
              element={<SubjectsPage subjects={subjects} onImport={importSubject} />}
            />
            <Route
              path="trilhas/:subjectId"
              element={<SubjectPage subjects={subjects} onStatusChange={setStatus} />}
            />
            <Route
              path="biblioteca"
              element={<EmptyPage title="Biblioteca" text="O leitor de PDF entra em breve." />}
            />
            <Route
              path="notas"
              element={<EmptyPage title="Notas" text="Resumos e dúvidas entram em breve." />}
            />
            <Route
              path="*"
              element={<EmptyPage title="Página não encontrada" text="Confira o endereço." />}
            />
          </Routes>
        )}
      </main>
    </div>
  )
}
