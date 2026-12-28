import { Link } from 'react-router'
import { usePageTitle } from '../components/usePageTitle'

interface Props {
  title: string
  /** Para onde ir a partir daqui. */
  to: string
  section: string
}

export function EmptyPage({ title, to, section }: Props) {
  usePageTitle(title)
  return (
    <div className="empty-page">
      <h1>{title}</h1>
      <p className="muted">O endereço pode estar errado, ou o conteúdo foi excluído.</p>
      <Link className="button primary" to={to}>
        Ir para {section}
      </Link>
    </div>
  )
}
