import { NavLink, Route, Routes } from 'react-router'
import { templates } from './content/templates'
import { EmptyPage } from './pages/EmptyPage'
import { SubjectPage } from './pages/SubjectPage'
import { SubjectsPage } from './pages/SubjectsPage'

const sections = [
  { to: '/', label: 'Painel' },
  { to: '/trilhas', label: 'Trilhas' },
  { to: '/biblioteca', label: 'Biblioteca' },
  { to: '/notas', label: 'Notas' },
]

export function App() {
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
        <Routes>
          <Route
            index
            element={<EmptyPage title="Painel" text="Meta, sequência e revisões do dia." />}
          />
          <Route path="trilhas" element={<SubjectsPage subjects={templates} />} />
          <Route path="trilhas/:subjectId" element={<SubjectPage subjects={templates} />} />
          <Route
            path="biblioteca"
            element={<EmptyPage title="Biblioteca" text="Livros e leitor de PDF." />}
          />
          <Route
            path="notas"
            element={<EmptyPage title="Notas" text="Resumos, dúvidas e trechos." />}
          />
          <Route
            path="*"
            element={<EmptyPage title="Página não encontrada" text="Confira o endereço." />}
          />
        </Routes>
      </main>
    </div>
  )
}
