import { useEffect, useImperativeHandle, useRef, useState } from 'react'
import { Cross } from './PlaceModal'
import PlaceWelcome from './PlaceWelcome'
import WalkingPad from './WalkingPad'
import { usePlaceScene } from '../hooks/usePlaceScene'
import { SCULPTURES } from '../data/ramappaSculptures'
import '../styles/GondMuseumViewer.css'
import '../styles/Place.css'

/* The page's side of the Ramappa Temple: welcome card, what-am-I-pointing-at
   prompt and information card. The 3D side is lib/ramappaScene.js, which is only
   fetched once this is on screen. It shares the Gond museum's look (its
   gond-viewer__* styles), so the two feel like one family.

   `controls` hands the modal two actions: visit(key) and closeCard(). */
export default function RamappaViewer({ soundOn, onEnter, controls }) {
  const stageRef = useRef(null)
  const cardRef = useRef(null)
  const focusCard = useRef(false) // the card was opened from the list, not from the scene
  const [entered, setEntered] = useState(false)
  const [aim, setAim] = useState(null)
  const [chosen, setChosen] = useState(null)
  const [mouse] = useState(() => window.matchMedia('(hover: hover) and (pointer: fine)').matches)

  const { sceneRef, status, progress, canVR } = usePlaceScene(stageRef, async (stage) => {
    const { createRamappaScene } = await import('../lib/ramappaScene')
    return createRamappaScene({
      ...stage,
      items: SCULPTURES,
      on: {
        progress: stage.progress,
        aim: setAim,
        choose: (key) => setChosen(SCULPTURES.find((s) => s.node === key) ?? null),
        enter: () => setEntered(true),
      },
    })
  })

  useEffect(() => {
    if (!entered) return
    sceneRef.current?.enter()
    onEnter?.()
  }, [entered]) // eslint-disable-line react-hooks/exhaustive-deps

  // The app's own recording of the temple grounds, from the moment you step in.
  useEffect(() => {
    sceneRef.current?.setSound(soundOn)
    if (!entered || !soundOn) return undefined
    const ambience = new Audio('/audio/ramappa/ambience.m4a')
    ambience.loop = true
    ambience.volume = 0.6
    ambience.play().catch(() => {}) // blocked by the browser: the temple is simply quiet
    return () => {
      ambience.pause()
      ambience.removeAttribute('src')
      ambience.load() // lets go of the download too
    }
  }, [entered, soundOn]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (chosen && focusCard.current) cardRef.current?.focus({ preventScroll: true })
    focusCard.current = false
    if (cardRef.current) cardRef.current.scrollTop = 0
  }, [chosen])

  useImperativeHandle(controls, () => ({
    visit: (key) => {
      focusCard.current = true
      sceneRef.current?.visit(key)
    },
    closeCard: () => Boolean(sceneRef.current?.close()),
  }), []) // eslint-disable-line react-hooks/exhaustive-deps

  const press = mouse ? 'Click' : 'Tap'

  return (
    <div className={`gond-viewer gond-viewer--fill place ${chosen ? 'has-card' : ''}`}>
      <div className="gond-viewer__stage" ref={stageRef}>
        {(status !== 'ready' || !entered) && (
          <PlaceWelcome title="Ramappa Temple" status={status} progress={progress} action="Enter the temple" onEnter={() => setEntered(true)}>
            <dt>Look</dt>
            <dd>Drag the picture</dd>
            <dt>Walk</dt>
            <dd>{mouse ? 'W A S D or the arrow keys; hold Shift to go faster' : 'Use the round pad'}</dd>
            <dt>Discover</dt>
            <dd>{press} a figure above the doorways to bring it closer</dd>
            <dt>Ring</dt>
            <dd>{press} the glowing bell to wake the Nandi</dd>
            {canVR && (
              <>
                <dt>In a headset</dt>
                <dd>Press Enter VR. Rest your eyes on a figure, or point and pull the trigger</dd>
              </>
            )}
          </PlaceWelcome>
        )}

        <WalkingPad getStick={() => sceneRef.current?.stick} />
        <div className={`gond-viewer__reticle ${aim ? 'is-active' : ''}`} aria-hidden="true" />

        {entered && aim && aim.key !== chosen?.node && (
          <p className="gond-viewer__prompt" aria-hidden="true">{press} to {aim.action}</p>
        )}

        {entered && chosen && (
          <section className="place-card" aria-labelledby="ramappa-card-title" ref={cardRef} tabIndex={-1}>
            <div className="place-card__head">
              <h3 id="ramappa-card-title">{chosen.title}</h3>
              <button type="button" className="place-card__close" onClick={() => sceneRef.current?.close()} aria-label={`Close ${chosen.title}`}>
                <Cross />
              </button>
            </div>
            {chosen.photos.length > 0 && (
              <div className="place-card__photos">
                {chosen.photos.map((src, i) => (
                  <img key={src} src={src} alt={`${chosen.title}, photograph ${i + 1} of ${chosen.photos.length}`} />
                ))}
              </div>
            )}
            {chosen.text.map((para) => <p key={para}>{para}</p>)}
          </section>
        )}
      </div>
    </div>
  )
}
