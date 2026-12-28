export interface BulkLesson {
  title: string
  url: string | null
}

/** Uma aula por linha, com o link em qualquer posição: "Aula 1 | https://…". */
export function parseLessons(text: string): BulkLesson[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const url = line.match(/https:\/\/\S+/)?.[0] ?? null
      const title = (url ? line.replace(url, '') : line).replace(/^[\s|-]+|[\s|]+$/g, '')
      return { title: title || url!, url }
    })
}
