import { useEffect, useRef, useState } from 'react'
import PlaceWelcome from './PlaceWelcome'
import WalkingPad from './WalkingPad'
import { BenchCard, ElementCard, ElementList, QuizCard } from './ChemistryCards'
import { usePlaceScene } from '../hooks/usePlaceScene'
import '../styles/GondMuseumViewer.css'
import '../styles/Place.css'
import '../styles/Chemistry.css'

/* The page's side of the Chemistry Lab: welcome card, menu, and a card for each
   of the three things to do there. The 3D side is lib/chemistry/scene.js, which
   is only fetched once this is on screen. Everything that can be done by pointing
   into the picture can also be done from here with the keyboard, except picking
   things up.

   `back` is PlaceModal's: a ref to a function that closes the topmost open layer. */
export default function ChemistryViewer({ back }) {
  const stageRef = useRef(null)
  const cardRef = useRef(null)
  const opener = useRef(null) // the menu button that opened the card, to go back to
  const toCard = useRef(false) // whether the keyboard should follow into it
  const [entered, setEntered] = useState(false)
  const [aim, setAim] = useState(null)
  const [doing, setDoing] = useState(null) // null | 'element' | 'quiz' | 'bench'
  const [element, setElement] = useState(null)
  const [quiz, setQuiz] = useState(null)
  const [bench, setBench] = useState(null)
  const [showList, setShowList] = useState(false)
  const [soundOn, setSoundOn] = useState(true)
  const [mouse] = useState(() => window.matchMedia('(hover: hover) and (pointer: fine)').matches)

  const { sceneRef, status, progress, canVR } = usePlaceScene(stageRef, async (stage) => {
    const { createChemistryScene } = await import('../lib/chemistry/scene')
    return createChemistryScene({
      ...stage,
      on: { progress: stage.progress, aim: setAim, doing: setDoing, element: setElement, quiz: setQuiz, bench: setBench, enter: () => setEntered(true) },
    })
  })
  const lab = () => sceneRef.current

  useEffect(() => {
    if (entered) lab()?.enter()
  }, [entered]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    lab()?.setSound(soundOn)
  }, [soundOn, status]) // eslint-disable-line react-hooks/exhaustive-deps

  // Escape closes one layer at a time: the list, then the card or whatever is held.
  useEffect(() => {
    back.current = () => {
      if (showList) {
        setShowList(false)
        opener.current?.focus()
        return true
      }
      return Boolean(lab()?.back())
    }
    return () => { back.current = null }
  }, [back, showList]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (doing && toCard.current) cardRef.current?.focus({ preventScroll: true })
    else if (!doing && document.activeElement === document.body) opener.current?.focus({ preventScroll: true })
    toCard.current = false
  }, [doing])

  const running = quiz?.phase === 'asking' || quiz?.phase === 'answered'

  // From the menu: opens something, or closes it if it is the one that is open.
  const visit = (what) => (e) => {
    setShowList(false)
    if (doing === what) {
      lab()?.leave()
      return
    }
    opener.current = e.currentTarget
    toCard.current = !mouse || e.detail === 0 // detail is 0 when a key did the clicking
    lab()?.visit(what)
  }
  const choose = (number) => {
    setShowList(false)
    toCard.current = true
    lab()?.showElement(number)
  }

  const scene = lab()
  const open = entered && scene ? doing : null // the card on show

  const press = mouse ? 'Click' : 'Tap'
  // With a mouse the green board is easy to use, so the quiz's card stays out of
  // sight until the keyboard reaches it.
  const quiet = open === 'quiz' && mouse

  return (
    <div className={`gond-viewer gond-viewer--fill place ${open && !quiet ? 'has-card' : ''} ${showList ? 'has-list' : ''}`}>
      <div className="gond-viewer__stage" ref={stageRef}>
        {(status !== 'ready' || !entered) && (
          <PlaceWelcome title="Chemistry Lab" status={status} progress={progress} action="Enter the lab" onEnter={() => setEntered(true)}>
            <dt>Look</dt>
            <dd>Drag the picture</dd>
            <dt>Walk</dt>
            <dd>{mouse ? 'W A S D or the arrow keys; hold Shift to go faster' : 'Use the round pad'}</dd>
            <dt>Discover</dt>
            <dd>{press} an element on the wall to see its atom and hear its name</dd>
            <dt>Try</dt>
            <dd>Build an atom of your own, or take the quiz</dd>
            <dt>Handle</dt>
            <dd>{press} anything on the tables to pick it up; drawers and cupboards open</dd>
            {canVR && (
              <>
                <dt>In a headset</dt>
                <dd>Press Enter VR. Point and pull the trigger, and keep it pulled to hold on to something</dd>
              </>
            )}
          </PlaceWelcome>
        )}

        <WalkingPad getStick={() => lab()?.stick} />
        <div className={`gond-viewer__reticle ${aim ? 'is-active' : ''}`} aria-hidden="true" />

        {entered && aim && <p className="gond-viewer__prompt" aria-hidden="true">{press} to {aim.does}</p>}

        {open === 'element' && element && <ElementCard element={element} ref={cardRef} onStep={scene.step} onSay={scene.say} onClose={() => scene.leave()} />}
        {open === 'bench' && <BenchCard state={bench} ref={cardRef} bench={scene.bench} onClose={() => scene.leave()} />}
        {open === 'quiz' && <QuizCard state={quiz} ref={cardRef} quiz={scene.quiz} quiet={quiet} onClose={() => scene.leave()} />}
      </div>

      {entered && (
        <div className="place-menu" role="group" aria-label="Chemistry Lab">
          <button type="button" aria-expanded={showList} disabled={running} onClick={(e) => { opener.current = e.currentTarget; setShowList((v) => !v) }}>Elements</button>
          <button type="button" aria-expanded={doing === 'bench'} disabled={running} onClick={visit('bench')}>Build an atom</button>
          <button type="button" aria-expanded={doing === 'quiz'} onClick={visit('quiz')}>{running ? 'Stop the quiz' : 'Quiz'}</button>
          <button type="button" onClick={() => setSoundOn((v) => !v)}>{soundOn ? 'Sound: on' : 'Sound: off'}</button>
        </div>
      )}
      {showList && !running && <ElementList onChoose={choose} onClose={() => { setShowList(false); opener.current?.focus() }} />}
    </div>
  )
}
