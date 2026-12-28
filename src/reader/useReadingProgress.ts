import { useEffect, useRef } from 'react'
import { useStudy } from '../data/StudyContext'
import type { Book } from '../domain/types'

const IDLE = 1500

/** Guarda a página atual quando a leitura para um pouco, ao sair e ao trocar de aba. */
export function useReadingProgress(book: Book, page: number, totalPages: number | undefined) {
  const { update } = useStudy()
  const changed = book.currentPage !== page || (totalPages && book.totalPages !== totalPages)

  function save() {
    if (totalPages && changed) void update('books', book.id, { currentPage: page, totalPages })
  }

  const latest = useRef(save)
  useEffect(() => {
    latest.current = save
  })

  useEffect(() => {
    void update('books', book.id, { lastOpenedAt: new Date().toISOString() })
    const saveWhenHidden = () => {
      if (document.visibilityState === 'hidden') latest.current()
    }
    document.addEventListener('visibilitychange', saveWhenHidden)
    return () => {
      document.removeEventListener('visibilitychange', saveWhenHidden)
      latest.current()
    }
    // Só ao abrir o livro: as ações são estáveis e os dados mudam o tempo todo.
  }, [book.id, update])

  useEffect(() => {
    const timeout = setTimeout(() => latest.current(), IDLE)
    return () => clearTimeout(timeout)
  }, [page, totalPages])
}
