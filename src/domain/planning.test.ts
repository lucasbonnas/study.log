import { describe, expect, it } from 'vitest'
import { emptyData, makeBook, makeLesson, makeNote } from '../test/fixtures'
import { activityByDay, dailyPace } from './activity'
import { backupJson, backupName, backupNotes } from './backup'
import { bookLinkOf, chapterInProgress } from './books'
import { finishDay, formatForecast } from './dates'
import { headingsOf } from './headings'
import { lessonDetails } from './labels'
import { excerpt, searchAll } from './search'
import { elapsedSeconds, resumed } from './timer'
import { currentLesson, openSubjects, remainingMinutes } from './trails'
import type { StudyData } from './types'

const session = (lessonId: string, minutes: number) => ({
  id: `${lessonId}-${minutes}`,
  lessonId,
  bookId: null,
  studiedOn: '2026-12-01',
  minutes,
})

function twoTrails(): StudyData {
  const subject = { goal: '', color: '#0b6467' }
  return {
    ...emptyData(),
    subjects: [
      { ...subject, id: 'ia', title: 'AI Engineering', position: 1 },
      { ...subject, id: 'ops', title: 'MLOps', position: 2 },
    ],
    stages: [
      { id: 'a', subjectId: 'ia', title: 'A', goal: '', position: 1 },
      { id: 'b', subjectId: 'ops', title: 'B', goal: '', position: 1 },
    ],
    lessons: [
      makeLesson({ id: 'atencao', title: 'Atenção em Transformers', minutes: 60 }),
      makeLesson({ id: 'curso', stageId: 'b', title: 'Curso de Docker', minutes: 1200 }),
    ],
  }
}

describe('tempo das aulas concluídas', () => {
  const day = '2026-12-01'
  const chapter = makeLesson({
    id: 'cap',
    kind: 'reading',
    source: 'Livro, Autora',
    minutes: 78,
    status: 'done',
    completedOn: day,
  })
  const studied = (changes: Partial<StudyData>) =>
    activityByDay({ ...emptyData(), lessons: [chapter], ...changes }).get(day)?.minutes

  it('conta a duração quando não houve cronômetro', () => {
    expect(studied({})).toBe(78)
  })
  it('prefere o tempo registrado na aula', () => {
    expect(studied({ sessions: [session('cap', 40)] })).toBe(40)
  })
  it('não conta duas vezes o que foi cronometrado no livro', () => {
    const sessions = [{ ...session('x', 30), lessonId: null, bookId: 'b' }]
    expect(studied({ sessions, books: [makeBook()] })).toBe(78)
  })
  it('não põe um curso inteiro no dia em que ele terminou', () => {
    expect(studied({ lessons: [{ ...chapter, minutes: 1200 }] })).toBe(0)
  })
  it('acha o capítulo em andamento do livro', () => {
    const doing = { ...chapter, id: 'outro', status: 'doing' as const }
    expect(chapterInProgress([makeBook()], [chapter, doing], 'b')?.id).toBe('outro')
    expect(chapterInProgress([makeBook()], [chapter], 'b')).toBeUndefined()
  })
})

describe('trilha em foco', () => {
  it('mostra a trilha escolhida, mesmo com outra estudada depois', () => {
    const data = twoTrails()
    Object.assign(data.lessons[0]!, { status: 'doing', lastStudiedAt: '2026-12-20T10:00:00Z' })
    expect(currentLesson(data)?.id).toBe('atencao')
    data.settings.focusSubjectId = 'ops'
    expect(currentLesson(data)?.id).toBe('curso')
  })
  it('passa para as outras quando a escolhida termina', () => {
    const data = twoTrails()
    data.settings.focusSubjectId = 'ops'
    data.lessons[1]!.status = 'done'
    expect(currentLesson(data)?.id).toBe('atencao')
    expect(openSubjects(data).map(({ id }) => id)).toEqual(['ia'])
  })
})

describe('sumário do resumo', () => {
  it('usa o nível mais alto que se repete e ignora código', () => {
    const text = '# Livro\n\n## 1. **Um**\n\n### a\n\n```sh\n## não\n```\n\n## Dois'
    expect(headingsOf(text)).toEqual({ level: 2, titles: ['1. Um', 'Dois'] })
    expect(headingsOf('sem títulos').titles).toEqual([])
  })
})

describe('ritmo da meta', () => {
  it('divide o que falta pelos dias até domingo', () => {
    expect(dailyPace(300, '2026-12-28')).toBe(45)
    expect(dailyPace(50, '2027-01-03')).toBe(50)
  })
})

describe('previsão', () => {
  it('desconta o que já foi estudado, sem ficar negativo', () => {
    const data = twoTrails()
    data.sessions = [session('curso', 300), session('atencao', 90)]
    expect(remainingMinutes(data, data.lessons)).toBe(900)
  })
  it('calcula o dia do término pela meta da semana', () => {
    expect(finishDay(300, 300, '2026-12-28')).toBe('2027-01-04')
    expect(finishDay(0, 300, '2026-12-28')).toBe('2026-12-28')
  })
  it('só mostra o dia quando ele está perto', () => {
    expect(formatForecast('2027-01-04', '2026-12-28')).toBe('4 de janeiro')
    expect(formatForecast('2027-06-04', '2026-12-28')).toBe('junho de 2027')
  })
  it('mostra quanto do curso já foi estudado', () => {
    const course = makeLesson({ kind: 'course', minutes: 1200, status: 'doing' })
    expect(lessonDetails(course, 360)).toBe('Curso, 6h de 20h')
    expect(lessonDetails({ ...course, minutes: 0 }, 360)).toBe('Curso, 6h de estudo')
    expect(lessonDetails({ ...course, status: 'done' }, 360)).toBe('Curso, 20h')
  })
})

describe('cronômetro', () => {
  const start = Date.parse('2026-12-28T10:00:00Z')
  const minutes = (n: number) => start + n * 60_000
  const timer = {
    timerStartedAt: new Date(start).toISOString(),
    timerPausedAt: new Date(minutes(10)).toISOString(),
  }
  it('fica parado durante a pausa', () => {
    expect(elapsedSeconds(timer, minutes(50))).toBe(600)
  })
  it('continua de onde parou, sem contar a pausa', () => {
    const running = resumed(timer, minutes(50))
    expect(running.timerPausedAt).toBeNull()
    expect(elapsedSeconds(running, minutes(55))).toBe(15 * 60)
  })
})

describe('livro da aula', () => {
  const book = makeBook({ id: 'b', currentPage: 200 })
  const chapter = makeLesson({ url: 'https://exemplo.com/biblioteca/b?p=180' })
  it('abre no capítulo da aula', () => {
    expect(bookLinkOf(book, chapter)).toEqual({ to: '/biblioteca/b?p=180', own: true })
  })
  it('continua de onde parou quando o capítulo já começou', () => {
    expect(bookLinkOf(book, { ...chapter, status: 'doing' }).to).toBe('/biblioteca/b')
  })
  it('não confunde o link de outro site com o do livro', () => {
    const other = makeLesson({ url: 'https://exemplo.com/resumo?p=3' })
    expect(bookLinkOf(book, other)).toEqual({ to: '/biblioteca/b', own: false })
  })
})

describe('busca geral', () => {
  const data = {
    ...twoTrails(),
    books: [makeBook({ title: 'Redes neurais', author: 'Ana Transformers' })],
    notes: [
      makeNote({ id: 'corpo', title: 'Resumo', body: 'Fala de **atenção** no meio.' }),
      makeNote({ id: 'titulo', title: 'Atencao', updatedAt: '2025-01-01T00:00:00Z' }),
    ],
  }
  it('procura em tudo, sem diferenciar acentos', () => {
    const found = searchAll(data, 'transformers')
    expect(found?.lessons.map(({ id }) => id)).toEqual(['atencao'])
    expect(found?.books).toHaveLength(1)
    expect(searchAll(data, 'mlops')?.subjects.map(({ id }) => id)).toEqual(['ops'])
  })
  it('põe na frente quem tem a palavra no título', () => {
    expect(searchAll(data, 'ATENÇÃO')?.notes.map(({ id }) => id)).toEqual(['titulo', 'corpo'])
  })
  it('exige todas as palavras e pelo menos duas letras', () => {
    expect(searchAll(data, 'atenção docker')?.lessons).toEqual([])
    expect(searchAll(data, ' a ')).toBeNull()
  })
  it('mostra o trecho em volta da palavra', () => {
    const note = makeNote({ body: `${'começo '.repeat(30)}agulha ${'fim '.repeat(30)}` })
    expect(excerpt(note, 'agulha')).toMatch(/^….*agulha/)
  })
})

describe('cópia dos dados', () => {
  it('leva todos os registros', () => {
    const data = twoTrails()
    const copy = JSON.parse(backupJson(data, new Date('2026-12-28T12:00:00Z')))
    expect(copy).toMatchObject({ app: 'study.log', version: 1, ...data })
  })
  it('leva o texto das notas', () => {
    const notes = [makeNote({ title: 'Título', body: 'Texto' })]
    expect(backupNotes({ ...emptyData(), notes })).toContain('Texto')
    expect(backupName('2026-12-28', 'md')).toBe('studylog-2026-12-28.md')
  })
})
