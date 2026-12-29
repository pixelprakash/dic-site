import { useEffect, useRef, useState } from 'react'
import PlaceWelcome from './PlaceWelcome'
import WalkingPad from './WalkingPad'
import { usePlaceScene } from '../hooks/usePlaceScene'
import '../styles/GondMuseumViewer.css'
import '../styles/Place.css'
import '../styles/Dragonfly.css'

/* The page's side of the Dragonfly air taxi: welcome card, the offer of a flight,
   and the controls during one. The 3D side is lib/dragonfly/scene.js, which is only
   fetched once this is on screen. Everything that can be done by pointing into the
   picture can also be done from here with the keyboard.

   `back` is PlaceModal's: a ref to a function that closes the topmost open layer. */
export default function DragonflyViewer({ back }) {
  const stageRef = useRef(null)
  const cardRef = useRef(null)
  const menuRef = useRef(null)
  const toCard = useRef(false) // whether the keyboard should follow into the card
  const [entered, setEntered] = useState(false)
  const [phase, setPhase] = useState('above') // see the scene
  const [aim, setAim] = useState(null)
  const [offer, setOffer] = useState(false)
  const [film, setFilm] = useState({ waiting: false, paused: false })
  const [trouble, setTrouble] = useState(false)
  const [soundOn, setSoundOn] = useState(true)
  const [mouse] = useState(() => window.matchMedia('(hover: hover) and (pointer: fine)').matches)

  const { sceneRef, status, progress, canVR } = usePlaceScene(stageRef, async (stage) => {
    const { createDragonflyScene } = await import('../lib/dragonfly/scene')
    return createDragonflyScene({
      ...stage,
      on: {
        progress: stage.progress,
        phase: setPhase,
        aim: setAim,
        offer: setOffer,
        film: setFilm,
        trouble: () => setTrouble(true),
        enter: () => setEntered(true),
      },
    })
  })
  const port = () => sceneRef.current

  useEffect(() => {
    if (entered) port()?.enter()
  }, [entered]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    port()?.setSound(soundOn)
  }, [soundOn, status]) // eslint-disable-line react-hooks/exhaustive-deps

  // Escape leaves the flight, or puts the card away.
  useEffect(() => {
    back.current = () => Boolean(port()?.back())
    return () => { back.current = null }
  }, [back]) // eslint-disable-line react-hooks/exhaustive-deps

  const flying = phase === 'boarding' || phase === 'flying' || phase === 'landing'

  const follow = () => {
    if (!toCard.current || !cardRef.current) return false
    toCard.current = false
    cardRef.current.focus({ preventScroll: true })
    return true
  }
  // The button that was just pressed may have gone with its card.
  useEffect(() => {
    if (flying) setTrouble(false)
    if (!follow() && entered && document.activeElement === document.body) menuRef.current?.querySelector('button')?.focus({ preventScroll: true })
  }, [offer, flying]) // eslint-disable-line react-hooks/exhaustive-deps

  // Said for as long as it takes to read, not for good.
  useEffect(() => {
    if (!trouble) return undefined
    const timer = setTimeout(() => setTrouble(false), 9000)
    return () => clearTimeout(timer)
  }, [trouble])

  const press = mouse ? 'Click' : 'Tap'
  const news = flying
    ? film.waiting && phase !== 'landing' && 'Loading the flight…'
    : trouble && 'The flight couldn’t be played. Please check your connection and try again.'

  return (
    <div className={`gond-viewer gond-viewer--fill place dragonfly ${status === 'ready' ? 'has-view' : 'is-loading'} ${flying ? 'is-flying' : ''}`}>
      <div className="gond-viewer__stage" ref={stageRef}>
        {(status !== 'ready' || !entered) && (
          <PlaceWelcome title="Dragonfly Air Taxi" status={status} progress={progress} action="Enter the vertiport" onEnter={() => setEntered(true)}>
            <dt>Look</dt>
            <dd>Drag the picture</dd>
            <dt>Walk</dt>
            <dd>{mouse ? 'W A S D or the arrow keys; hold Shift to go faster' : 'Use the round pad'}</dd>
            <dt>Board</dt>
            <dd>Walk up to an air taxi, or {press.toLowerCase()} one, and its door opens</dd>
            <dt>Fly</dt>
            <dd>One minute over a city, seen all around you from a passenger&rsquo;s seat</dd>
            {canVR && (
              <>
                <dt>In a headset</dt>
                <dd>Press Enter VR. Point and pull the trigger to move and to choose</dd>
              </>
            )}
          </PlaceWelcome>
        )}

        {phase === 'roof' && (
          <>
            <WalkingPad getStick={() => port()?.stick} />
            <div className={`gond-viewer__reticle ${aim ? 'is-active' : ''}`} aria-hidden="true" />
            {aim && !offer && !news && <p className="gond-viewer__prompt" aria-hidden="true">{press} to {aim.does}</p>}
          </>
        )}

        {offer && (
          <section className="place-card dragonfly-offer" aria-labelledby="dragonfly-offer-title" ref={cardRef} tabIndex={-1}>
            <h3 id="dragonfly-offer-title">Board this air taxi?</h3>
            <p>A one-minute flight: take-off, a city below, and landing on another roof. Drag the picture to look around the cabin.</p>
            <div className="dragonfly-offer__actions">
              <button type="button" className="is-main" onClick={() => port()?.board()}>Board</button>
              <button type="button" onClick={() => port()?.decline()}>Not now</button>
            </div>
          </section>
        )}

        <p role="status" className={news ? 'gond-viewer__prompt dragonfly-news' : 'sr-only'}>{news || ''}</p>
      </div>

      {entered && phase !== 'arriving' && (
        <div className="place-menu" role="group" aria-label="Dragonfly Air Taxi" ref={menuRef}>
          {flying ? (
            <>
              <button type="button" onClick={() => port()?.pause()}>{film.paused ? 'Play' : 'Pause'}</button>
              <button type="button" onClick={() => port()?.leave()}>Leave the flight</button>
            </>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                toCard.current = !mouse || e.detail === 0 // detail is 0 when a key did the clicking
                setTrouble(false)
                if (!follow()) port()?.visit() // it may be on show already
              }}
            >
              Take a flight
            </button>
          )}
          <button type="button" onClick={() => setSoundOn((v) => !v)}>{soundOn ? 'Sound: on' : 'Sound: off'}</button>
        </div>
      )}
    </div>
  )
}
