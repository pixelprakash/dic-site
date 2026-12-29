import { useEffect, useRef, useState } from 'react'
import { Cross } from './PlaceModal'
import PlaceWelcome from './PlaceWelcome'
import WalkingPad from './WalkingPad'
import { usePlaceScene } from '../hooks/usePlaceScene'
import { PLACES } from '../data/medakPlaces'
import '../styles/GondMuseumViewer.css'
import '../styles/Place.css'

/* The page's side of Medak Cathedral: welcome card, the list of places to see, and a
   card with what the sign there says. The 3D side is lib/medak/scene.js, which is only
   fetched once this is on screen.

   `back` is PlaceModal's: a ref to a function that closes the topmost open layer. */
export default function MedakViewer({ back }) {
  const stageRef = useRef(null)
  const cardRef = useRef(null)
  const listRef = useRef(null)
  const listButton = useRef(null)
  const toCard = useRef(false) // whether the keyboard should follow into the card
  const [entered, setEntered] = useState(false)
  const [aim, setAim] = useState(null)
  const [chosen, setChosen] = useState(null)
  const [showList, setShowList] = useState(false)
  const [mouse] = useState(() => window.matchMedia('(hover: hover) and (pointer: fine)').matches)

  const { sceneRef, status, progress, canVR } = usePlaceScene(stageRef, async (stage) => {
    const { createMedakScene } = await import('../lib/medak/scene')
    return createMedakScene({
      ...stage,
      places: PLACES,
      on: {
        progress: stage.progress,
        aim: setAim,
        choose: (key) => setChosen(PLACES.find((p) => p.key === key) ?? null),
        enter: () => setEntered(true),
      },
    })
  })

  useEffect(() => {
    if (entered) sceneRef.current?.enter()
  }, [entered]) // eslint-disable-line react-hooks/exhaustive-deps

  const closeList = () => {
    setShowList(false)
    listButton.current?.focus()
  }

  // Escape closes one layer at a time: the list, then the card.
  useEffect(() => {
    back.current = () => {
      if (showList) {
        closeList()
        return true
      }
      return Boolean(sceneRef.current?.close())
    }
    return () => { back.current = null }
  }, [back, showList]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (showList) listRef.current?.querySelector('li button')?.focus()
  }, [showList])

  useEffect(() => {
    if (chosen && toCard.current) cardRef.current?.focus({ preventScroll: true })
    else if (!chosen && document.activeElement === document.body) listButton.current?.focus({ preventScroll: true })
    toCard.current = false
    if (cardRef.current) cardRef.current.scrollTop = 0
  }, [chosen])

  const visit = (key) => {
    setShowList(false)
    toCard.current = chosen?.key !== key
    if (!toCard.current) cardRef.current?.focus({ preventScroll: true }) // it is open already
    sceneRef.current?.visit(key)
  }

  const press = mouse ? 'Click' : 'Tap'

  return (
    <div className={`gond-viewer gond-viewer--fill place ${status === 'ready' ? 'has-view' : 'is-loading'} ${chosen ? 'has-card' : ''}`}>
      <div className="gond-viewer__stage" ref={stageRef}>
        {(status !== 'ready' || !entered) && (
          <PlaceWelcome title="Medak Cathedral" status={status} progress={progress} action="Enter the grounds" onEnter={() => setEntered(true)}>
            <dt>Look</dt>
            <dd>Drag the picture</dd>
            <dt>Walk</dt>
            <dd>{mouse ? 'W A S D or the arrow keys; hold Shift to go faster' : 'Use the round pad'}</dd>
            <dt>Read</dt>
            <dd>{press} a sign, or the dot above it, to walk there. Places to see lists all five</dd>
            {canVR && (
              <>
                <dt>In a headset</dt>
                <dd>Press Enter VR. Point at the ground or at a sign and pull the trigger to go there</dd>
              </>
            )}
          </PlaceWelcome>
        )}

        {entered && (
          <>
            <WalkingPad getStick={() => sceneRef.current?.stick} />
            <div className={`gond-viewer__reticle ${aim ? 'is-active' : ''}`} aria-hidden="true" />
            {aim && aim.key !== chosen?.key && <p className="gond-viewer__prompt" aria-hidden="true">{press} to {aim.does}</p>}
          </>
        )}

        {entered && chosen && (
          <section className="place-card" aria-labelledby="medak-card-title" ref={cardRef} tabIndex={-1}>
            <div className="place-card__head">
              <h3 id="medak-card-title">{chosen.title}</h3>
              <button type="button" className="place-card__close" onClick={() => sceneRef.current?.close()} aria-label={`Close ${chosen.title}`}>
                <Cross />
              </button>
            </div>
            {chosen.text.map((para) => <p key={para}>{para}</p>)}
          </section>
        )}
      </div>

      {entered && (
        <div className="place-menu" role="group" aria-label="Medak Cathedral">
          <button type="button" aria-expanded={showList} ref={listButton} onClick={() => setShowList((v) => !v)}>Places to see</button>
        </div>
      )}

      {showList && (
        <div className="gond-modal__docs-panel place-panel" role="dialog" aria-label="Places to see" ref={listRef}>
          <div className="gond-modal__docs-header">
            <div>
              <h3>Places to see</h3>
              <p className="gond-modal__docs-subtitle">Choose one to go straight to it</p>
            </div>
            <button type="button" className="gond-modal__docs-panel-close" onClick={closeList} aria-label="Close the list of places to see">
              <Cross size={18} />
            </button>
          </div>
          <div className="place-list">
            <ul className="gond-modal__docs-list">
              {PLACES.map((p) => (
                <li key={p.key}>
                  <button type="button" onClick={() => visit(p.key)}>{p.title}</button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}
