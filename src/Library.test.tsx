import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, it, vi } from 'vitest'
import { App } from './App'
import { withRemoved, withRestored } from './data/changes'
import { FileError } from './data/fileStore'
import type { Book } from './domain/types'
import { emptyData, makeBook, makeNote } from './test/fixtures'
import { memoryFiles } from './test/memoryFiles'
import { memoryRepository } from './test/memoryRepository'

// O leitor desenha em canvas, que o jsdom não tem.
vi.mock('./reader/ReaderPage', () => ({ default: () => <p>Leitor aberto</p> }))

function setup(path: string, books: Partial<Book>[] = []) {
  const repository = memoryRepository({ ...emptyData(), books: books.map(makeBook) })
  const saved = new Map([['arquivo', new ArrayBuffer(4)]])
  const files = memoryFiles(saved)
  render(
    <MemoryRouter initialEntries={[path]}>
      <App userName="Lucas" repository={repository} files={files} onSignOut={() => {}} />
    </MemoryRouter>,
  )
  return { repository, files, saved }
}

const click = async (name: string | RegExp) =>
  fireEvent.click(await screen.findByRole('button', { name }))
const choose = (content: string, name: string) =>
  fireEvent.change(screen.getByLabelText(/^PDF/), {
    target: { files: [new File([content], name, { type: 'application/pdf' })] },
  })

it('envia um PDF, sugere o título e abre o leitor', async () => {
  const { repository, saved } = setup('/biblioteca')
  await click('Adicionar')
  choose('%PDF-1.7 conteúdo', 'Meu_livro de_IA.pdf')
  await waitFor(() => expect(screen.getByLabelText('Título')).toHaveValue('Meu livro de IA'))
  await click('Salvar')
  expect(await screen.findByText('Leitor aberto')).toBeInTheDocument()
  expect(repository.data.books).toMatchObject([{ title: 'Meu livro de IA', fileId: 'arquivo-2' }])
  expect(saved.has('arquivo-2')).toBe(true)
})

it('recusa um arquivo que não é PDF', async () => {
  const { repository } = setup('/biblioteca')
  await click('Adicionar')
  choose('<html>', 'falso.pdf')
  expect(await screen.findByText('Este arquivo não é um PDF.')).toBeInTheDocument()
  fireEvent.change(screen.getByLabelText('Título'), { target: { value: 'X' } })
  await click('Salvar')
  expect(repository.data.books).toEqual([])
})

it('explica quando o envio falha e não cria o livro', async () => {
  const { repository, files } = setup('/biblioteca')
  files.upload = vi.fn().mockRejectedValue(new FileError('Sem armazenamento.'))
  await click('Adicionar')
  choose('%PDF-1.7', 'a.pdf')
  await waitFor(() => expect(screen.getByLabelText('Título')).toHaveValue('a'))
  await click('Salvar')
  expect(await screen.findByText('Sem armazenamento.')).toBeInTheDocument()
  expect(repository.data.books).toEqual([])
})

it('exclui o livro com o PDF, mas só se o PDF sair', async () => {
  const { repository, files, saved } = setup('/biblioteca', [{ fileId: 'arquivo' }])
  const { remove } = files
  files.remove = vi.fn().mockRejectedValueOnce(new Error('x')).mockImplementation(remove)
  await click('Editar Livro')
  await click('Excluir')
  await click('Confirmar exclusão')
  expect(await screen.findByText(/Não consegui excluir o PDF/)).toBeInTheDocument()
  expect(repository.data.books).toHaveLength(1)
  await click('Confirmar exclusão')
  await waitFor(() => expect(repository.data.books).toEqual([]))
  expect(saved.size).toBe(0)
})

it('continua aberta ao soltar fora um texto selecionado ou desistir do arquivo', async () => {
  setup('/biblioteca')
  await click('Adicionar')
  const dialog = screen.getByRole('dialog', { name: 'Adicionar livro' })
  const isOpen = () => screen.queryByRole('dialog', { name: 'Adicionar livro' }) !== null

  // O navegador manda o clique para a janela quando o botão desce no campo e sobe fora dela.
  fireEvent.pointerDown(screen.getByLabelText('Título'))
  fireEvent.click(dialog)
  expect(isOpen()).toBe(true)
  fireEvent(screen.getByLabelText(/^PDF/), new Event('cancel', { bubbles: true }))
  expect(isOpen()).toBe(true)

  fireEvent.pointerDown(dialog)
  fireEvent.click(dialog)
  expect(isOpen()).toBe(false)
  await click('Adicionar')
  fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))
  expect(isOpen()).toBe(false)
})

it('troca o PDF sem perder o resumo, e só depois apaga o antigo', async () => {
  const { repository, files, saved } = setup('/biblioteca', [
    { title: 'IA', fileId: 'arquivo', currentPage: 9, cover: 'data:image/jpeg;base64,AA==' },
  ])
  repository.data.notes = [makeNote({ kind: 'summary', bookId: 'b' })]
  const { upload } = files
  files.upload = vi.fn(upload).mockRejectedValueOnce(new Error('sem rede'))
  await click('Editar IA')
  fireEvent.change(screen.getByLabelText(/^Trocar o PDF/), {
    target: { files: [new File(['%PDF-1.7'], 'novo.pdf')] },
  })
  await screen.findByText('novo.pdf')
  await click('Salvar')
  expect(await screen.findByText(/O PDF não foi enviado/)).toBeInTheDocument()
  expect(saved.has('arquivo')).toBe(true)

  await click('Salvar')
  expect(await screen.findByText('Leitor aberto')).toBeInTheDocument()
  expect(repository.data.books).toMatchObject([
    { id: 'b', title: 'IA', fileId: 'arquivo-2', currentPage: 9, cover: null },
  ])
  expect(repository.data.notes).toMatchObject([{ bookId: 'b' }])
  expect([...saved.keys()]).toEqual(['arquivo-2'])
})

it('destaca o livro em andamento e filtra a estante pela trilha', async () => {
  const data = emptyData()
  const subject = { goal: '', color: '#0b6467' }
  data.subjects = [
    { ...subject, id: 'ia', title: 'IA', position: 1 },
    { ...subject, id: 'ops', title: 'MLOps', position: 2 },
    { ...subject, id: 'vazia', title: 'Vazia', position: 3 },
  ]
  data.books = [
    makeBook({
      id: 'a',
      title: 'Lendo',
      subjectId: 'ia',
      fileId: 'f',
      currentPage: 5,
      totalPages: 10,
      lastOpenedAt: '2026-12-20',
    }),
    makeBook({ id: 'b', title: 'Outro', subjectId: 'ops' }),
    makeBook({ id: 'c', title: 'Solto' }),
  ]
  render(
    <MemoryRouter initialEntries={['/biblioteca']}>
      <App
        userName="Lucas"
        repository={memoryRepository(data)}
        files={memoryFiles()}
        onSignOut={() => {}}
      />
    </MemoryRouter>,
  )
  const current = await screen.findByRole('region', { name: 'Lendo agora' })
  expect(current).toHaveTextContent('Página 5 de 10')
  const titles = () => [...document.querySelectorAll('main h2')].map((title) => title.textContent)
  expect(titles()).toEqual(['Lendo', 'Outro', 'Solto'])

  expect(screen.queryByRole('button', { name: 'Vazia' })).toBeNull()
  await click('MLOps')
  expect(titles()).toEqual(['Outro'])
  await click('Sem trilha')
  expect(titles()).toEqual(['Solto'])
  await click('IA')
  expect(titles()).toEqual(['Lendo'])
  expect(screen.queryByRole('region', { name: 'Lendo agora' })).toBeNull()
})

it('baixa o PDF com o título do livro', async () => {
  const { files } = setup('/biblioteca', [{ title: 'IA: do zero', fileId: 'arquivo' }])
  const { open } = files
  const bytes = new Uint8Array(5_000_000).fill(7)
  files.open = vi
    .fn(open)
    .mockRejectedValueOnce(new Error('sem rede'))
    .mockResolvedValueOnce({
      size: bytes.length,
      read: async (begin: number, end: number) => bytes.slice(begin, end),
    })
  const saved: { name: string; size: number }[] = []
  let size = 0
  URL.createObjectURL = (content) => {
    size = (content as Blob).size
    return 'blob:pdf'
  }
  URL.revokeObjectURL = () => {}
  const clicked = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    saved.push({ name: this.download, size })
  })

  await click('Editar IA: do zero')
  await click('Baixar PDF')
  expect(await screen.findByText(/Não consegui baixar o PDF/)).toBeInTheDocument()
  // Aos pedaços, vindo da nuvem.
  await click('Baixar PDF')
  await waitFor(() => expect(saved).toEqual([{ name: 'IA do zero.pdf', size: bytes.length }]))
  expect(screen.queryByText(/Não consegui baixar o PDF/)).toBeNull()
  // Inteiro, já guardado no aparelho.
  await click('Baixar PDF')
  await waitFor(() => expect(saved[1]).toEqual({ name: 'IA do zero.pdf', size: 4 }))
  clicked.mockRestore()
})

it('importa um resumo em Markdown, mostra formatado e permite editar', async () => {
  const { repository } = setup('/biblioteca', [{}])
  fireEvent.click(await screen.findByRole('link', { name: 'Resumo de Livro' }))
  await click('Criar resumo')
  fireEvent.change(screen.getByLabelText(/arquivo Markdown/), {
    target: { files: [new File(['# Ideia central\n\nTexto **forte**.'], 'livro.md')] },
  })
  await waitFor(() =>
    expect(screen.getByLabelText('Resumo em Markdown')).toHaveValue(
      '# Ideia central\n\nTexto **forte**.',
    ),
  )
  await click('Pronto')
  expect(await screen.findByRole('heading', { name: 'Ideia central' })).toBeInTheDocument()
  expect(repository.data.notes).toMatchObject([
    { kind: 'summary', bookId: 'b', page: null, title: 'Resumo: Livro', reviewDue: null },
  ])

  await click('Editar resumo')
  fireEvent.change(screen.getByLabelText('Resumo em Markdown'), { target: { value: 'Outro' } })
  await click('Pronto')
  await waitFor(() => expect(repository.data.notes).toMatchObject([{ body: 'Outro' }]))
})

it('abre o livro na página citada no resumo', async () => {
  const repository = memoryRepository({
    ...emptyData(),
    books: [makeBook({ fileId: 'arquivo' })],
    notes: [
      makeNote({ kind: 'summary', bookId: 'b', body: 'Atenção (p. 40-42) e `p. 7`, em etapa. 9.' }),
    ],
  })
  render(
    <MemoryRouter initialEntries={['/biblioteca/b/resumo']}>
      <App userName="Lucas" repository={repository} files={memoryFiles()} onSignOut={() => {}} />
    </MemoryRouter>,
  )
  const link = await screen.findByRole('link', { name: 'p. 40-42' })
  expect(link).toHaveAttribute('href', '/biblioteca/b?p=40')
  expect(screen.queryByRole('link', { name: /9|7/ })).toBeNull()
  fireEvent.click(link)
  expect(await screen.findByText('Leitor aberto')).toBeInTheDocument()
})

it('exclui o resumo sem recriar', async () => {
  const { repository } = setup('/biblioteca/b/resumo', [{}])
  await click('Criar resumo')
  fireEvent.change(screen.getByLabelText('Resumo em Markdown'), { target: { value: 'Texto' } })
  await click('Pronto')
  await click('Editar resumo')
  await click('Excluir')
  await click('Confirmar exclusão')
  expect(await screen.findByText('Este livro ainda não tem resumo')).toBeInTheDocument()
  await waitFor(() => expect(repository.data.notes).toEqual([]))
})

it('mostra no painel o livro começado', async () => {
  setup('/', [{ fileId: 'f', currentPage: 30, totalPages: 120, lastOpenedAt: '2026-12-20' }])
  expect(await screen.findByText('Página 30 de 120')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Continuar lendo' })).toHaveAttribute(
    'href',
    '/biblioteca/b',
  )
})

it('excluir um livro solta notas, sessões e cronômetro, e desfazer religa tudo', () => {
  const base = emptyData()
  const before = {
    ...base,
    books: [makeBook()],
    notes: [makeNote({ bookId: 'b' })],
    sessions: [{ id: 's', lessonId: null, bookId: 'b', studiedOn: '2026-12-27', minutes: 5 }],
    settings: { ...base.settings, timerBookId: 'b' },
  }
  const after = withRemoved(before, 'books', 'b')
  expect(after.notes[0]!.bookId).toBeNull()
  expect(after.sessions[0]!.bookId).toBeNull()
  expect(after.settings.timerBookId).toBeNull()
  expect(withRestored(before, after)).toEqual(before)
})

it('mostra a capa do PDF quando ela existe e a desenhada quando não', async () => {
  const cover = 'data:image/jpeg;base64,AA=='
  setup('/biblioteca', [
    { id: 'a', title: 'Com capa', cover },
    { id: 'b', title: 'Sem capa', author: 'Autora' },
  ])
  await screen.findByRole('heading', { name: 'Com capa' })
  expect(document.querySelector('img')).toHaveAttribute('src', cover)
  expect(document.querySelectorAll('.book-cover')).toHaveLength(2)
  expect(document.querySelector('div.book-cover')).toHaveTextContent('Sem capaAutora')
})
