import { useEffect, useRef, useState } from 'react'
import { Cross } from './PlaceModal'
import RamappaViewer from './RamappaViewer'
import { SCULPTURES } from '../data/ramappaSculptures'

const GROUPS = [
  { title: 'Front entrance', items: SCULPTURES.filter((s) => s.side === 'front') },
  { title: 'Left entrance', items: SCULPTURES.filter((s) => s.side === 'left') },
  { title: 'Right entrance', items: SCULPTURES.filter((s) => s.side === 'right') },
  { title: 'Temple grounds', items: SCULPTURES.filter((s) => !s.side) },
]

/* Everything inside the takeover: the temple, its list of sculptures and the
   sound switch. */
export default function RamappaTemple({ back }) {
  const [inside, setInside] = useState(false) // past the welcome card
  const [showList, setShowList] = useState(false)
  const [soundOn, setSoundOn] = useState(true)
  const viewer = useRef(null)
  const listRef = useRef(null)

  // Escape closes one layer at a time: the list, then the open figure.
  useEffect(() => {
    back.current = () => {
      if (showList) {
        setShowList(false)
        return true
      }
      return Boolean(viewer.current?.closeCard())
    }
    return () => { back.current = null }
  }, [back, showList])

  useEffect(() => {
    if (showList) listRef.current?.querySelector('li button')?.focus()
  }, [showList])

  return (
    <>
      {inside && (
        <>
          <button type="button" className="gond-modal__docs-button" onClick={() => setShowList((v) => !v)} aria-expanded={showList}>
            Sculptures
          </button>
          {/* sound that plays by itself needs a way to stop it (WCAG 1.4.2) */}
          <button type="button" className="gond-modal__music" onClick={() => setSoundOn((v) => !v)} aria-pressed={soundOn}>
            {soundOn ? 'Sound: on' : 'Sound: off'}
          </button>
        </>
      )}

      <RamappaViewer controls={viewer} soundOn={soundOn} onEnter={() => setInside(true)} />

      {showList && (
        <div className="gond-modal__docs-panel place-panel" role="dialog" aria-label="Sculptures" ref={listRef}>
          <div className="gond-modal__docs-header">
            <div>
              <h3>Sculptures</h3>
              <p className="gond-modal__docs-subtitle">Choose one to go straight to it</p>
            </div>
            <button type="button" className="gond-modal__docs-panel-close" onClick={() => setShowList(false)} aria-label="Close the list of sculptures">
              <Cross size={18} />
            </button>
          </div>
          {GROUPS.map((group) => (
            <div className="place-list" key={group.title}>
              <h4>{group.title}</h4>
              <ul className="gond-modal__docs-list">
                {group.items.map((s) => (
                  <li key={s.node}>
                    <button type="button" onClick={() => { setShowList(false); viewer.current?.visit(s.node) }}>{s.title}</button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </>
  )
}
