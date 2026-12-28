import { NavLink, Route, Routes } from 'react-router'
import { Icon } from './components/Icon'
import { TimerButton } from './components/TimerButton'
import type { StudyRepository } from './data/repository'
import { StudyProvider } from './data/StudyProvider'
import { DashboardPage } from './pages/dashboard/DashboardPage'
import { EmptyPage } from './pages/EmptyPage'
import { SubjectPage } from './pages/SubjectPage'
import { SubjectsPage } from './pages/SubjectsPage'

const sections = [
  { to: '/', label: 'Painel', icon: 'dashboard' },
  { to: '/trilhas', label: 'Trilhas', icon: 'trails' },
  { to: '/biblioteca', label: 'Biblioteca', icon: 'library' },
  { to: '/notas', label: 'Notas', icon: 'notes' },
] as const

interface Props {
  userName: string
  repository: StudyRepository
  onSignOut: () => void
}

export function App({ userName, repository, onSignOut }: Props) {
  return (
    <div className="shell">
      <nav aria-label="Seções">
        <strong>Studylog</strong>
        {sections.map(({ to, label, icon }) => (
          <NavLink key={to} to={to} end={to === '/'}>
            <Icon name={icon} />
            {label}
          </NavLink>
        ))}
      </nav>
      <main>
        <StudyProvider repository={repository}>
          <TimerButton />
          <Routes>
            <Route index element={<DashboardPage userName={userName} onSignOut={onSignOut} />} />
            <Route path="trilhas" element={<SubjectsPage />} />
            <Route path="trilhas/:subjectId" element={<SubjectPage />} />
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
        </StudyProvider>
      </main>
    </div>
  )
}
