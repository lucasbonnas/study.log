import { useEffect, useState, type RefObject } from 'react'
import { Icon } from '../components/Icon'
import { headingsOf } from '../domain/headings'

/** Folga acima da seção ao pular para ela, em pixels. */
const MARGIN = 28

interface Props {
  text: string
  article: RefObject<HTMLElement | null>
}

/** As seções principais do resumo. Em telas largas, acompanha a leitura ao lado do texto. */
export function SummaryOutline({ text, article }: Props) {
  const { level, titles } = headingsOf(text)
  const [open, setOpen] = useState(false)
  const [current, setCurrent] = useState(0)

  useEffect(() => {
    const onScroll = () => {
      const sections = [...(article.current?.querySelectorAll(`h${level}`) ?? [])]
      const above = sections.findLastIndex(
        (section) => section.getBoundingClientRect().top <= MARGIN + 60,
      )
      setCurrent(Math.max(0, above))
    }
    document.addEventListener('scroll', onScroll, { passive: true })
    return () => document.removeEventListener('scroll', onScroll)
  }, [article, level])

  if (titles.length < 3) return null

  function go(index: number) {
    setOpen(false)
    const section = article.current?.querySelectorAll(`h${level}`)[index]
    if (!section) return
    // Espera a lista fechar, que no celular muda a posição do texto.
    requestAnimationFrame(() =>
      window.scrollTo({
        top: window.scrollY + section.getBoundingClientRect().top - MARGIN,
        behavior: 'smooth',
      }),
    )
  }

  return (
    <nav className={`summary-outline ${open ? 'open' : ''}`} aria-label="Seções do resumo">
      <button className="outline-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
        Neste resumo
        <Icon name="down" />
      </button>
      <ol>
        {titles.map((title, index) => (
          <li key={index}>
            <button aria-current={index === current || undefined} onClick={() => go(index)}>
              {title}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  )
}
