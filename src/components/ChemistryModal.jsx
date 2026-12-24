import { useRef } from 'react'
import PlaceModal, { latePlace } from './PlaceModal'

const ChemistryViewer = latePlace(() => import('./ChemistryViewer'))

export default function ChemistryModal({ isOpen, onClose }) {
  const back = useRef(null)
  return (
    <PlaceModal isOpen={isOpen} onClose={onClose} label="Chemistry Lab" exitLabel="Exit the Chemistry Lab" back={back}>
      <ChemistryViewer back={back} />
    </PlaceModal>
  )
}
