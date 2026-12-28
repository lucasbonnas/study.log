// O leitor precisa destes arquivos para fontes, acentos e imagens de alguns PDFs.
import { cpSync } from 'node:fs'

for (const folder of ['cmaps', 'standard_fonts', 'wasm', 'iccs'])
  cpSync(`node_modules/pdfjs-dist/${folder}`, `public/pdfjs/${folder}`, { recursive: true })
