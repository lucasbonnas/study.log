import { formatMinutes } from './dates'
import type { Lesson, LessonKind, LessonStatus } from './types'

export const KIND_LABEL: Record<LessonKind, string> = {
  video: 'Vídeo',
  reading: 'Leitura',
  course: 'Curso',
  project: 'Projeto',
}

export const STATUS_LABEL: Record<LessonStatus, string> = {
  todo: 'A fazer',
  doing: 'Em andamento',
  done: 'Concluída',
}

export const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`

const SITES: Record<string, string> = {
  'alura.com.br': 'na Alura',
  'youtube.com': 'no YouTube',
  'youtu.be': 'no YouTube',
  'github.com': 'no GitHub',
}

const OPEN_LABEL: Record<LessonKind, string> = {
  video: 'Assistir no site',
  reading: 'Ler no site',
  course: 'Abrir curso',
  project: 'Abrir projeto',
}

/** Texto do botão que leva para fora do app: diz o destino quando o site é conhecido. */
export function openLabel({ kind, url }: Pick<Lesson, 'kind' | 'url'>): string {
  const host = url && URL.canParse(url) ? new URL(url).hostname : ''
  const site = Object.keys(SITES).find((name) => host === name || host.endsWith(`.${name}`))
  return site ? `Abrir ${SITES[site]}` : OPEN_LABEL[kind]
}

export const lessonFormat = ({ kind, minutes }: Lesson) =>
  minutes ? `${KIND_LABEL[kind]}, ${formatMinutes(minutes)}` : KIND_LABEL[kind]

export const lessonDetails = (lesson: Lesson) =>
  [lesson.source, lessonFormat(lesson)].filter(Boolean).join(', ')
