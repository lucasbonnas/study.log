import { GAP, MAX_WIDTH } from './layout'

/** `auto` limita a largura para a linha não ficar longa demais. Um número é a escala real. */
export type Zoom = 'auto' | 'width' | 'page' | number

export const ZOOM_LABEL = {
  auto: 'Automático',
  width: 'Largura da tela',
  page: 'Página inteira',
} as const

export const SCALES = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 4]
const SMALLEST = SCALES[0]!
const LARGEST = SCALES.at(-1)!

interface Space {
  width: number
  height: number
}

/** Largura da página em 100%, e altura dividida pela largura. */
interface PageShape {
  natural: number
  aspect: number
}

export function widthFor(zoom: Zoom, space: Space, { natural, aspect }: PageShape): number {
  const available = space.width - 2 * GAP
  const wanted = {
    auto: Math.min(MAX_WIDTH, available),
    width: available,
    page: Math.min(available, (space.height - 2 * GAP) / aspect),
  }
  return Math.max(200, typeof zoom === 'number' ? natural * zoom : wanted[zoom])
}

export const clampScale = (scale: number) => Math.min(LARGEST, Math.max(SMALLEST, scale))

/** O próximo degrau acima ou abaixo da escala que está na tela. */
export function nextScale(scale: number, direction: 1 | -1): number {
  const steps = direction > 0 ? SCALES : SCALES.toReversed()
  // A folga evita parar em um degrau igual ao atual por causa de arredondamento.
  return steps.find((step) => (step - scale) * direction > 0.01) ?? clampScale(scale)
}

export function parseZoom(value: string | null): Zoom {
  if (value && value in ZOOM_LABEL) return value as keyof typeof ZOOM_LABEL
  const scale = Number(value)
  return scale ? clampScale(scale) : 'auto'
}
