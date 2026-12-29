import { useRef } from 'react'
import PlaceModal, { latePlace } from './PlaceModal'

const MedakViewer = latePlace(() => import('./MedakViewer'))

export default function MedakModal({ isOpen, onClose }) {
  const back = useRef(null)
  return (
    <PlaceModal isOpen={isOpen} onClose={onClose} label="Medak Cathedral" exitLabel="Exit Medak Cathedral" back={back}>
      <MedakViewer back={back} />
    </PlaceModal>
  )
}
