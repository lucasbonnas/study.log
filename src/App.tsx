import { lazy, Suspense, useState } from 'react'
import { Route, Routes } from 'react-router'
import { GlobalSearch } from './components/GlobalSearch'
import { ScrollToTop } from './components/ScrollToTop'
import { Sidebar } from './components/Sidebar'
import { TimerButton } from './components/TimerButton'
import { FileStoreContext, type FileStore } from './data/fileStore'
import type { StudyRepository } from './data/repository'
import { StudyProvider } from './data/StudyProvider'
import { BookSummaryPage } from './pages/BookSummaryPage'
import { DashboardPage } from './pages/dashboard/DashboardPage'
import { EmptyPage } from './pages/EmptyPage'
import { LessonPage } from './pages/LessonPage'
import { LibraryPage } from './pages/LibraryPage'
import { NotesPage } from './pages/NotesPage'
import { SubjectPage } from './pages/SubjectPage'
import { SubjectsPage } from './pages/SubjectsPage'

/** O leitor é pesado: só é baixado ao entrar na Biblioteca ou abrir um PDF. */
const ReaderPage = lazy(() => import('./reader/ReaderPage'))

interface Props {
  userName: string
  repository: StudyRepository
  files: FileStore
  onSignOut: () => void
}

export function App({ userName, repository, files, onSignOut }: Props) {
  const [searching, setSearching] = useState(false)
  const search = () => setSearching(true)

  return (
    <StudyProvider repository={repository}>
      <FileStoreContext value={files}>
        <div className="shell">
          <Sidebar userName={userName} onSignOut={onSignOut} onSearch={search} />
          <TimerButton />
          <GlobalSearch open={searching} onOpenChange={setSearching} />
          <ScrollToTop />
          <main>
            <Routes>
              <Route
                index
                element={
                  <DashboardPage userName={userName} onSignOut={onSignOut} onSearch={search} />
                }
              />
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
              <Route path="biblioteca/:bookId/resumo" element={<BookSummaryPage />} />
              <Route path="notas" element={<NotesPage />} />
              <Route
                path="*"
                element={<EmptyPage title="Página não encontrada" to="/" section="o Painel" />}
              />
            </Routes>
          </main>
        </div>
      </FileStoreContext>
    </StudyProvider>
  )
}
