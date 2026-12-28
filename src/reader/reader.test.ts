import { expect, it } from 'vitest'
import { makeNote } from '../test/fixtures'
import { highlightAt, toPageRects } from './highlights'
import { anchorAt, layoutPages, offsetOf, pageAt } from './layout'
import { matchIn } from './search'

it('acha a página pela rolagem, com páginas de tamanhos diferentes', () => {
  const layout = layoutPages(3, 100, 1, { 2: 2 })
  expect(layout.tops).toEqual([12, 124, 336])
  expect(layout.total).toBe(448)
  expect([0, 12, 123, 124, 335, 336, 9999].map((y) => pageAt(layout, y))).toEqual([
    1, 1, 1, 2, 2, 3, 3,
  ])
})

it('mantém o ponto da leitura ao mudar o zoom', () => {
  const anchor = anchorAt(layoutPages(5, 100, 1.4, {}), 400)
  const zoomed = layoutPages(5, 200, 1.4, {})
  expect(anchorAt(zoomed, offsetOf(zoomed, anchor))).toEqual({
    page: anchor.page,
    fraction: expect.closeTo(anchor.fraction, 6),
  })
})

const page = { left: 10, top: 20, width: 1000, height: 1000 }
const box = (left: number, top: number, width: number, height = 20) => ({
  left,
  top,
  width,
  height,
})

it('junta os retângulos de cada linha e ignora repetidos', () => {
  const rects = toPageRects(
    [box(110, 120, 100), box(110, 120, 100), box(215, 121, 95), box(110, 150, 50), box(0, 0, 0)],
    page,
  )
  expect(rects).toEqual([
    [0.1, 0.1, 0.2, 0.021],
    [0.1, 0.13, 0.05, 0.02],
  ])
})

it('não atravessa colunas, não sai da página nem marca a página inteira', () => {
  expect(toPageRects([box(110, 120, 100), box(600, 120, 100)], page)).toHaveLength(2)
  expect(toPageRects([box(-90, 120, 200)], page)).toEqual([[0, 0.1, 0.1, 0.02]])
  expect(toPageRects([box(10, 20, 1000, 1000)], page)).toEqual([])
})

it('acha o destaque tocado', () => {
  const note = makeNote({ highlightRects: [[0.1, 0.1, 0.2, 0.05]] })
  expect(highlightAt([note], 0.15, 0.12)).toBe(note)
  expect(highlightAt([note], 0.5, 0.12)).toBeUndefined()
})

it('busca sem acentos e mostra o texto original', () => {
  expect(matchIn(3, 'O mecanismo de Atenção é central', 'atencao')).toEqual({
    page: 3,
    before: 'O mecanismo de ',
    found: 'Atenção',
    after: ' é central',
  })
})

it('a busca não corta palavras nas pontas do trecho', () => {
  const words = 'palavra '.repeat(12)
  const match = matchIn(1, `${words}alvo ${words}fim`, 'alvo')!
  expect(match.before).toMatch(/^…(palavra )+$/)
  expect(match.after).toMatch(/^( palavra)+…$/)
})
