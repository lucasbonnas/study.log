/** Minúsculas e sem acentos, com o mesmo número de caracteres do texto original. */
export const fold = (text: string): string =>
  text
    .normalize('NFC')
    .replace(/[^\0-\x7f]/g, (letter) => letter.normalize('NFD')[0]!)
    .toLowerCase()

const WORDS_PER_MINUTE = 200

export const readingMinutes = (text: string) =>
  Math.max(1, Math.round(text.split(/\s+/).length / WORDS_PER_MINUTE))
