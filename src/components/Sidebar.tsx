import { NavLink, useLocation } from 'react-router'
import { useStudy } from '../data/StudyContext'
import { lessonsOfSubject, progressOf, sortedSubjects } from '../domain/trails'
import { Icon } from './Icon'
import { Logo } from './Logo'
import { themed } from './theme'

const SECTIONS = [
  { to: '/', label: 'Painel', icon: 'dashboard' },
  { to: '/trilhas', label: 'Trilhas', icon: 'trails' },
  { to: '/biblioteca', label: 'Biblioteca', icon: 'library' },
  { to: '/notas', label: 'Notas', icon: 'notes' },
] as const

interface Props {
  userName: string
  onSignOut: () => void
}

/** Barra lateral no computador. No celular, só as seções, no rodapé da tela. */
export function Sidebar({ userName, onSignOut }: Props) {
  const { data } = useStudy()
  const { pathname } = useLocation()
  const subjects = sortedSubjects(data)

  /** Tocar na seção em que já se está volta ao topo, como nos apps do celular. */
  const backToTop = (to: string) => {
    if (pathname === to) window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <aside className="sidebar">
      <div className="brand">
        <Logo />
        study.log
      </div>
      <nav className="sections" aria-label="Seções">
        {SECTIONS.map(({ to, label, icon }) => (
          <NavLink key={to} to={to} end={to === '/'} onClick={() => backToTop(to)}>
            <Icon name={icon} />
            {label}
          </NavLink>
        ))}
      </nav>
      {subjects.length > 0 && (
        <nav className="shortcuts" aria-labelledby="shortcuts-title">
          <h2 id="shortcuts-title">Temas</h2>
          {subjects.map(({ id, title, color }) => (
            <NavLink key={id} to={`/trilhas/${id}`} style={themed(color)}>
              <span>{title}</span>
              <small>{progressOf(lessonsOfSubject(data, id)).percent}%</small>
            </NavLink>
          ))}
        </nav>
      )}
      <div className="account">
        <span className="avatar" aria-hidden="true">
          {userName.slice(0, 1).toUpperCase()}
        </span>
        <span className="account-name">{userName}</span>
        <button className="icon-button" aria-label="Sair" title="Sair" onClick={onSignOut}>
          <Icon name="sign-out" />
        </button>
      </div>
    </aside>
  )
}
