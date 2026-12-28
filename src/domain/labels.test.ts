import { expect, it } from 'vitest'
import { openLabel } from './labels'

it.each([
  ['course', 'https://www.alura.com.br/curso-online-docker-ml-producao', 'Abrir na Alura'],
  ['project', 'https://cursos.alura.com.br/course/projeto', 'Abrir na Alura'],
  ['video', 'https://youtu.be/VMj-3S1tku0', 'Abrir no YouTube'],
  ['reading', 'https://github.com/chiphuyen/aie-book', 'Abrir no GitHub'],
  ['course', 'https://docs.docker.com/get-started/', 'Abrir curso'],
  ['reading', 'https://genai.owasp.org/llm-top-10/', 'Ler no site'],
  ['course', 'https://alura.com.br.exemplo.com/curso', 'Abrir curso'],
] as const)('diz para onde o link leva: %s em %s', (kind, url, label) => {
  expect(openLabel({ kind, url })).toBe(label)
})
