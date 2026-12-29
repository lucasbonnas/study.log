/** Os títulos do nível mais alto que aparece no texto, fora dos blocos de código. */
export function headingsOf(markdown: string): { level: number; titles: string[] } {
  const headings = markdown
    .replace(/^(`{3,}|~{3,})[\s\S]*?^\1`*$/gm, '')
    .matchAll(/^(#{1,6})\s+(.+?)\s*#*$/gm)
  const found = [...headings].map(([, marks, title]) => ({
    level: marks!.length,
    title: title!.replace(/\*\*|__|~~|`/g, ''),
  }))
  const levels = found.map(({ level }) => level)
  // Um único título no alto é o nome do texto, não uma seção.
  const level = Math.min(...levels.filter((l) => levels.filter((o) => o === l).length > 1), 6)
  return { level, titles: found.filter((h) => h.level === level).map(({ title }) => title) }
}
