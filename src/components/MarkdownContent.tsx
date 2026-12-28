import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

/** O HTML escrito na nota aparece como texto e nunca é executado. */
export default function MarkdownContent({ text }: { text: string }) {
  return (
    <div className="markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => (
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
