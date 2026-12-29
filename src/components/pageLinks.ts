interface Node {
  type: string
  value?: string
  url?: string
  children?: Node[]
}

const PAGE = /\bpp?\. ?(\d+)(?:\s?[-–]\s?\d+)?/g

function split(value: string, linkTo: (page: number) => string): Node[] {
  const nodes: Node[] = []
  let end = 0
  for (const match of value.matchAll(PAGE)) {
    if (match.index > end) nodes.push({ type: 'text', value: value.slice(end, match.index) })
    const children = [{ type: 'text', value: match[0] }]
    nodes.push({ type: 'link', url: linkTo(Number(match[1])), children })
    end = match.index + match[0].length
  }
  if (end < value.length) nodes.push({ type: 'text', value: value.slice(end) })
  return nodes
}

/** Transforma "p. 40" e "p. 40-42" em links. Não mexe em código nem no que já é link. */
export const pageLinks = (linkTo: (page: number) => string) => () => (tree: Node) => {
  const visit = (node: Node) => {
    if (!node.children || node.type === 'link') return
    node.children = node.children.flatMap((child) =>
      child.type === 'text' ? split(child.value ?? '', linkTo) : [child],
    )
    node.children.forEach(visit)
  }
  visit(tree)
}
