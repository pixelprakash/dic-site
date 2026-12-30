import { useEffect, useRef, useState } from 'react'
import { Cross } from './PlaceModal'
import PlaceWelcome from './PlaceWelcome'
import WalkingPad from './WalkingPad'
import { usePlaceScene } from '../hooks/usePlaceScene'
import { DOCUMENTARIES } from '../data/gondDocumentaries'
import { BELLS, LABELLED, MORE, PIECES } from '../data/gondPieces'
import '../styles/GondMuseumViewer.css'
import '../styles/Place.css'

/* The page's side of the Gond Virtual Museum: welcome card, the lists of pieces and of
   films, a card with the chosen piece's label, and the film that plays over the whole
   window. The 3D side is lib/gond/scene.js, which is only fetched once this is on screen.

   `back` is PlaceModal's: a ref to a function that closes the topmost open layer. */
export default function GondMuseumViewer({ back }) {
  const stageRef = useRef(null)
  const cardRef = useRef(null)
  const listRef = useRef(null)
  const filmRef = useRef(null)
  const listButtons = { pieces: useRef(null), films: useRef(null) }
  const toCard = useRef(false) // whether the keyboard should follow into the card
  const [entered, setEntered] = useState(false)
  const [aim, setAim] = useState(null)
  const [chosen, setChosen] = useState(null)
  const [speaking, setSpeaking] = useState(null)
  const [music, setMusic] = useState(true)
  const [list, setList] = useState(null) // 'pieces' | 'films' | null
  const [film, setFilm] = useState(null)
  const [mouse] = useState(() => window.matchMedia('(hover: hover) and (pointer: fine)').matches)

  const { sceneRef, status, progress, canVR } = usePlaceScene(stageRef, async (stage) => {
    const { createGondScene } = await import('../lib/gond/scene')
    return createGondScene({
      ...stage,
      pieces: PIECES,
      bells: BELLS,
      films: DOCUMENTARIES,
      on: {
        progress: stage.progress,
        aim: setAim,
        choose: setChosen,
        speaking: setSpeaking,
        music: setMusic,
        watch: (i) => setFilm(DOCUMENTARIES[i]),
        enter: () => setEntered(true),
      },
    })
  })

  useEffect(() => {
    if (entered) sceneRef.current?.enter()
  }, [entered]) // eslint-disable-line react-hooks/exhaustive-deps

  const openList = (name) => setList((now) => (now === name ? null : name))
  const closeList = () => {
    listButtons[list]?.current?.focus()
    setList(null)
  }
  const closeFilm = () => {
    setFilm(null)
    listButtons.films.current?.focus({ preventScroll: true })
  }

  // Escape closes one layer at a time: the film, the list, then the card.
  useEffect(() => {
    back.current = () => {
      if (film) closeFilm()
      else if (list) closeList()
      else return Boolean(sceneRef.current?.close())
      return true
    }
    return () => { back.current = null }
  }, [back, film, list]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (list) listRef.current?.querySelector('li button')?.focus()
  }, [list])

  useEffect(() => {
    sceneRef.current?.setFilm(Boolean(film))
    if (film) filmRef.current?.focus()
  }, [film]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (chosen && toCard.current) cardRef.current?.focus({ preventScroll: true })
    else if (!chosen && document.activeElement === document.body) listButtons.pieces.current?.focus({ preventScroll: true })
    toCard.current = false
    if (cardRef.current) cardRef.current.scrollTop = 0
  }, [chosen]) // eslint-disable-line react-hooks/exhaustive-deps

  const visit = (key) => {
    setList(null)
    toCard.current = chosen?.key !== key
    if (!toCard.current) cardRef.current?.focus({ preventScroll: true }) // it is open already
    sceneRef.current?.visit(key)
  }

  const press = mouse ? 'Click' : 'Tap'

  return (
    <div className={`gond-viewer gond-viewer--fill place ${status === 'ready' ? 'has-view' : 'is-loading'} ${chosen ? 'has-card' : ''}`}>
      <div className="gond-viewer__stage" ref={stageRef}>
        {(status !== 'ready' || !entered) && (
          <PlaceWelcome title="Gond Virtual Museum" status={status} progress={progress} action="Enter the museum" onEnter={() => setEntered(true)}>
            <dt>Look</dt>
            <dd>Drag the picture</dd>
            <dt>Walk</dt>
            <dd>{mouse ? 'W A S D or the arrow keys; hold Shift to go faster' : 'Use the round pad'}</dd>
            <dt>Listen</dt>
            <dd>{press} a brass piece to go to it, read its label and hear its story</dd>
            <dt>Watch</dt>
            <dd>{press} one of the two film screens</dd>
            {canVR && (
              <>
                <dt>In a headset</dt>
                <dd>Press Enter VR. Point at a piece, a film screen or the ground and pull the trigger</dd>
              </>
            )}
          </PlaceWelcome>
        )}

        {entered && (
          <>
            <WalkingPad getStick={() => sceneRef.current?.stick} />
            <div className={`gond-viewer__reticle ${aim ? 'is-active' : ''}`} aria-hidden="true" />
            {aim && !(aim.thing && aim.thing === chosen) && <p className="gond-viewer__prompt" aria-hidden="true">{press} to {aim.does}</p>}
          </>
        )}

        {entered && chosen && (
          <section className="place-card" aria-labelledby="gond-card-title" ref={cardRef} tabIndex={-1}>
            <div className="place-card__head">
              <h3 id="gond-card-title">{chosen.title}</h3>
              <button type="button" className="place-card__close" onClick={() => sceneRef.current?.close()} aria-label={`Close ${chosen.title}`}>
                <Cross />
              </button>
            </div>
            {chosen.voice && (
              <button type="button" className="gond-viewer__listen" onClick={() => sceneRef.current?.talk()}>
                {speaking ? 'Stop sound' : 'Play sound'}
              </button>
            )}
            {chosen.text.map((para) => <p key={para}>{para}</p>)}
            {chosen.facts && (
              <dl className="gond-viewer__facts">
                {chosen.facts.map(([name, value]) => (
                  <div key={name}>
                    <dt>{name}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>
        )}
      </div>

      {entered && (
        <div className="place-menu" role="group" aria-label="Gond Virtual Museum">
          <button type="button" aria-expanded={list === 'pieces'} ref={listButtons.pieces} onClick={() => openList('pieces')}>Pieces to see</button>
          <button type="button" aria-expanded={list === 'films'} ref={listButtons.films} onClick={() => openList('films')}>Documentaries</button>
          {/* music that plays by itself needs a way to stop it (WCAG 1.4.2) */}
          <button type="button" onClick={() => sceneRef.current?.setMusic(!music)}>{music ? 'Music: on' : 'Music: off'}</button>
        </div>
      )}

      {list && (
        <div className="gond-modal__docs-panel place-panel" role="dialog" aria-label={list === 'films' ? 'Documentaries' : 'Pieces to see'} ref={listRef}>
          <div className="gond-modal__docs-header">
            <div>
              <h3>{list === 'films' ? 'Documentaries from the field' : 'Pieces to see'}</h3>
              <p className="gond-modal__docs-subtitle">
                {list === 'films' ? 'They also play on two screens in the museum' : 'Choose one to go straight to it'}
              </p>
            </div>
            <button type="button" className="gond-modal__docs-panel-close" onClick={closeList} aria-label="Close the list">
              <Cross size={18} />
            </button>
          </div>
          {list === 'films' ? (
            <ul className="gond-modal__docs-list gond-viewer__films">
              {DOCUMENTARIES.map((d) => (
                <li key={d.file}>
                  <button type="button" onClick={() => { setList(null); setFilm(d) }}>
                    <img src={d.still} alt="" width="96" height="54" />
                    {d.title}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="place-list">
              {[['With a label and a story', LABELLED], ['More pieces', MORE]].map(([heading, pieces]) => (
                <section key={heading}>
                  <h4>{heading}</h4>
                  <ul className="gond-modal__docs-list">
                    {pieces.map((p) => (
                      <li key={p.key}>
                        <button type="button" onClick={() => visit(p.key)}>{p.title}</button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>
      )}

      {film && (
        <div className="gond-modal__video-overlay" role="dialog" aria-label={film.title}>
          <button type="button" className="gond-modal__video-close" onClick={closeFilm} aria-label="Close the film" ref={filmRef}>
            <Cross />
          </button>
          {/* eslint-disable-next-line jsx-a11y/media-has-caption -- the footage has no caption track to attach */}
          <video key={film.file} src={film.file} poster={film.still} controls autoPlay playsInline className="gond-modal__video" />
          <p className="gond-modal__video-title">{film.title}</p>
        </div>
      )}
    </div>
  )
}
