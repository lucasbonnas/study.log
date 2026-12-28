/** Minúsculas e sem acentos, com o mesmo número de caracteres do texto original. */
export const fold = (text: string): string =>
  text
    .normalize('NFC')
    .replace(/[^\0-\x7f]/g, (letter) => letter.normalize('NFD')[0]!)
    .toLowerCase()
