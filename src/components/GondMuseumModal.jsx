import { useRef } from 'react'
import PlaceModal, { latePlace } from './PlaceModal'

const GondMuseumViewer = latePlace(() => import('./GondMuseumViewer'))

export default function GondMuseumModal({ isOpen, onClose }) {
  const back = useRef(null)
  return (
    <PlaceModal isOpen={isOpen} onClose={onClose} label="Gond Virtual Museum" exitLabel="Exit the Gond Virtual Museum" back={back}>
      <GondMuseumViewer back={back} />
    </PlaceModal>
  )
}
