import { useRef } from 'react'
import PlaceModal, { latePlace } from './PlaceModal'

const KalpaguruViewer = latePlace(() => import('./KalpaguruViewer'))

export default function KalpaguruModal({ isOpen, onClose }) {
  const back = useRef(null)
  return (
    <PlaceModal isOpen={isOpen} onClose={onClose} label="Kalpaguru Temple" exitLabel="Exit Kalpaguru Temple" back={back}>
      <KalpaguruViewer back={back} />
    </PlaceModal>
  )
}
