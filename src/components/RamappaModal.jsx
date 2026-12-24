import { useRef } from 'react'
import PlaceModal, { latePlace } from './PlaceModal'

const RamappaTemple = latePlace(() => import('./RamappaTemple'))

export default function RamappaModal({ isOpen, onClose }) {
  const back = useRef(null)
  return (
    <PlaceModal isOpen={isOpen} onClose={onClose} label="Ramappa Temple" exitLabel="Exit the Ramappa Temple" back={back}>
      <RamappaTemple back={back} />
    </PlaceModal>
  )
}
