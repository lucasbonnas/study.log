import ReactMarkdown from 'react-markdown'
import { Link } from 'react-router'
import remarkGfm from 'remark-gfm'
import { pageLinks } from './pageLinks'

export interface MarkdownProps {
  text: string
  /** Endereço do livro no leitor. Com ele, "p. 40" vira um link para a página. */
  book?: string
}

/** O HTML escrito na nota aparece como texto e nunca é executado. */
export default function MarkdownContent({ text, book }: MarkdownProps) {
  const toPage = (page: number) => `${book}?p=${page}`
  return (
    <div className="markdown">
      <ReactMarkdown
        remarkPlugins={book ? [remarkGfm, pageLinks(toPage)] : [remarkGfm]}
        components={{
          a: ({ href, children }) =>
            book && href?.startsWith(`${book}?p=`) ? (
              <Link className="page-ref" to={href} title="Abrir o livro nesta página">
                {children}
              </Link>
            ) : (
              <a href={href} target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            ),
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  )
}
