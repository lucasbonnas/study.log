import type { CSSProperties } from 'react'

/** Define a cor do tema para tudo o que estiver dentro do elemento. */
export const themed = (color: string | undefined): CSSProperties =>
  color ? ({ '--subject': color } as CSSProperties) : {}
