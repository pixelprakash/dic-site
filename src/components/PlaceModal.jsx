import { lazy, Suspense, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useDialogFocus } from '../hooks/useDialogFocus'
import '../styles/GondMuseumModal.css'
import '../styles/GondMuseumViewer.css'
import '../styles/Place.css'

const EXIT_DURATION = 320 // ms — must match .gond-modal's closing animation

export const Cross = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
)

const NotLoaded = () => (
  <div className="gond-viewer__overlay">
    <span className="gond-viewer__status">This couldn&rsquo;t be loaded. Please reload the page and try again.</span>
  </div>
)

/* What goes inside a PlaceModal, fetched when it is first opened: most visitors to
   the home page never open one. */
export const latePlace = (load) => lazy(() => load().catch(() => ({ default: NotLoaded })))

/* Full-viewport takeover for a walkable 3D place: it is mounted, animated in and, when it
   closes, animated out before it goes. Its styles are in GondMuseumModal.css.

   `back` is a ref to a function that closes the topmost open layer inside the
   place (a list, a card) and says whether there was one; Escape calls it first
   and leaves the place only when there is nothing left to close. */
export default function PlaceModal({ isOpen, onClose, label, exitLabel, back, children }) {
  const [mounted, setMounted] = useState(false)
  const [closing, setClosing] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setMounted(true)
      setClosing(false)
      return undefined
    }
    if (!mounted) return undefined
    setClosing(true)
    const t = setTimeout(() => {
      setMounted(false)
      setClosing(false)
    }, EXIT_DURATION)
    return () => clearTimeout(t)
  }, [isOpen]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!mounted) return undefined
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !back.current?.()) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = prevOverflow
    }
  }, [mounted, onClose, back])

  const dialogRef = useDialogFocus(mounted)

  if (!mounted) return null

  return createPortal(
    <div ref={dialogRef} className={`gond-modal ${closing ? 'is-closing' : 'is-open'}`} role="dialog" aria-modal="true" aria-label={label}>
      <button type="button" className="gond-modal__close" onClick={onClose} aria-label={exitLabel}>
        <Cross />
        <span>Exit</span>
      </button>
      <Suspense fallback={null}>{children}</Suspense>
    </div>,
    document.body
  )
}
