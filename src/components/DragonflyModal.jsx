import { useRef } from 'react'
import PlaceModal, { latePlace } from './PlaceModal'

const DragonflyViewer = latePlace(() => import('./DragonflyViewer'))

export default function DragonflyModal({ isOpen, onClose }) {
  const back = useRef(null)
  return (
    <PlaceModal isOpen={isOpen} onClose={onClose} label="Dragonfly Air Taxi" exitLabel="Exit the Dragonfly Air Taxi" back={back}>
      <DragonflyViewer back={back} />
    </PlaceModal>
  )
}
