import { lazy, Suspense } from 'react'
import { NavLink, Route, Routes } from 'react-router'
import { Icon } from './components/Icon'
import { ScrollToTop } from './components/ScrollToTop'
import { TimerButton } from './components/TimerButton'
import { FileStoreContext, type FileStore } from './data/fileStore'
import type { StudyRepository } from './data/repository'
import { StudyProvider } from './data/StudyProvider'
import { DashboardPage } from './pages/dashboard/DashboardPage'
import { EmptyPage } from './pages/EmptyPage'
import { LessonPage } from './pages/LessonPage'
import { LibraryPage } from './pages/LibraryPage'
import { NotesPage } from './pages/NotesPage'
import { SubjectPage } from './pages/SubjectPage'
import { SubjectsPage } from './pages/SubjectsPage'

/** O leitor é pesado e só é baixado quando um PDF é aberto. */
const ReaderPage = lazy(() => import('./reader/ReaderPage'))

const sections = [
  { to: '/', label: 'Painel', icon: 'dashboard' },
  { to: '/trilhas', label: 'Trilhas', icon: 'trails' },
  { to: '/biblioteca', label: 'Biblioteca', icon: 'library' },
  { to: '/notas', label: 'Notas', icon: 'notes' },
] as const

interface Props {
  userName: string
  repository: StudyRepository
  files: FileStore
  onSignOut: () => void
}

export function App({ userName, repository, files, onSignOut }: Props) {
  return (
    <div className="shell">
      <nav className="sections" aria-label="Seções">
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
          <FileStoreContext value={files}>
            <ScrollToTop />
            <TimerButton />
            <Routes>
              <Route index element={<DashboardPage userName={userName} onSignOut={onSignOut} />} />
              <Route path="trilhas" element={<SubjectsPage />} />
              <Route path="trilhas/:subjectId" element={<SubjectPage />} />
              <Route path="trilhas/aula/:lessonId" element={<LessonPage />} />
              <Route path="biblioteca" element={<LibraryPage />} />
              <Route
                path="biblioteca/:bookId"
                element={
                  <Suspense fallback={<p role="status">Abrindo o leitor…</p>}>
                    <ReaderPage />
                  </Suspense>
                }
              />
              <Route path="notas" element={<NotesPage />} />
              <Route
                path="*"
                element={<EmptyPage title="Página não encontrada" text="Confira o endereço." />}
              />
            </Routes>
          </FileStoreContext>
        </StudyProvider>
      </main>
    </div>
  )
}
