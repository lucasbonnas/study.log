import { useStudy } from '../data/StudyContext'

interface Props {
  collection: 'stages' | 'lessons'
  id: string
  siblings: { id: string; position: number }[]
}

export function MoveButtons({ collection, id, siblings }: Props) {
  const { update } = useStudy()
  const index = siblings.findIndex((sibling) => sibling.id === id)

  function move(offset: -1 | 1) {
    const order = siblings.map((sibling) => sibling.id)
    order.splice(index, 1)
    order.splice(index + offset, 0, id)
    order.forEach((siblingId, i) => {
      const current = siblings.find((sibling) => sibling.id === siblingId)!
      if (current.position !== i + 1) void update(collection, siblingId, { position: i + 1 })
    })
  }

  return (
    <div className="row start">
      <button type="button" disabled={index <= 0} onClick={() => move(-1)}>
        Subir
      </button>
      <button type="button" disabled={index === siblings.length - 1} onClick={() => move(1)}>
        Descer
      </button>
    </div>
  )
}
