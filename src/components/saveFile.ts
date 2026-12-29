/** Tempo para o navegador começar a salvar antes de soltar o arquivo da memória. */
const RELEASE_AFTER = 60_000

/** Entrega um arquivo criado no app para o navegador baixar. */
export function saveFile(content: Blob, name: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(content)
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), RELEASE_AFTER)
}
