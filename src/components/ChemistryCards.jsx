import { forwardRef, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Cross } from './PlaceModal'
import { ELEMENTS } from '../data/chemistryElements'
import { SUPPLY } from '../lib/chemistry/bench'

/* The Chemistry Lab's cards. Each shows the state its part of the scene reports
   and calls that part's own actions; none keeps rules of its own. */

const Head = ({ title, close, onClose, children }) => (
  <div className="place-card__head">
    <div className="chem-title">
      {children}
      <h3 id="chem-card-title" aria-live="polite">{title}</h3>
    </div>
    <button type="button" className="place-card__close" onClick={onClose} aria-label={close}>
      <Cross />
    </button>
  </div>
)

/* Keeps the keyboard in a card when the button it was on goes away. */
function useKeptFocus(card) {
  const had = card.current?.contains(document.activeElement) // as it is before this change is on screen
  useLayoutEffect(() => {
    if (had && !card.current.contains(document.activeElement)) card.current.focus({ preventScroll: true })
  })
}

const Dot = ({ kind }) => <span className={`chem-dot chem-dot--${kind}`} aria-hidden="true" />

export const ElementCard = forwardRef(function ElementCard({ element, onStep, onSay, onClose }, ref) {
  const { number, symbol, name, kind, neutrons, mass, shells } = element
  return (
    <section className="place-card" aria-labelledby="chem-card-title" ref={ref} tabIndex={-1}>
      <Head title={name} close={`Close ${name}`} onClose={onClose}>
        <span className={`chem-tile chem-tile--${kind.toLowerCase()}`} aria-hidden="true">{symbol}</span>
      </Head>
      <dl className="chem-facts">
        <div><dt>Kind</dt><dd>{kind}</dd></div>
        <div><dt>Atomic number</dt><dd>{number}</dd></div>
        <div><dt><Dot kind="proton" />Protons</dt><dd>{number}</dd></div>
        <div><dt><Dot kind="neutron" />Neutrons</dt><dd>{neutrons}</dd></div>
        <div><dt><Dot kind="electron" />Electrons</dt><dd>{number}</dd></div>
        <div><dt>Atomic mass</dt><dd>{mass}</dd></div>
        <div className="is-wide"><dt>Electrons per shell</dt><dd>{shells.join(', ')}</dd></div>
      </dl>
      <div className="chem-actions">
        <button type="button" onClick={() => onStep(-1)}>Previous</button>
        <button type="button" onClick={() => onStep(1)}>Next</button>
        <button type="button" onClick={onSay}>Hear the name</button>
      </div>
    </section>
  )
})

const a = (kind) => `${kind === 'electron' ? 'an' : 'a'} ${kind}`
const PARTICLES = [['proton', 'Protons'], ['neutron', 'Neutrons'], ['electron', 'Electrons']]

export const BenchCard = forwardRef(function BenchCard({ state, bench, onClose }, ref) {
  const { counts, atom, target, score, verdict, hint } = state
  const built = verdict === 'built'
  return (
    <section className="place-card chem-bench" aria-labelledby="chem-card-title" ref={ref} tabIndex={-1}>
      <Head title={`Build ${target.name.toLowerCase()} (${target.symbol})`} close="Close the atom bench" onClose={onClose} />
      <p>Atomic number {target.number}, atomic mass {target.mass}</p>
      <div className="chem-counts">
        {PARTICLES.map(([kind, label]) => (
          <div key={kind} role="group" aria-label={label}>
            <span><Dot kind={kind} />{label}</span>
            <button type="button" aria-label={`Take out ${a(kind)}`} aria-disabled={built || counts[kind] === 0} onClick={() => bench.change(kind, -1)}>&minus;</button>
            <output>{counts[kind]}</output>
            <button type="button" aria-label={`Add ${a(kind)}`} aria-disabled={built || counts[kind] === SUPPLY[kind]} onClick={() => bench.change(kind, 1)}>+</button>
          </div>
        ))}
      </div>
      <div role="status">
        <p>{atom.element ? <><strong>{atom.name}</strong>: {atom.charge.toLowerCase()}, {atom.stability.toLowerCase()}</> : 'Add a proton to begin an atom.'}</p>
        {(built || hint) && <p className={`chem-verdict ${built ? 'is-right' : ''}`}>{built ? `Correct: that is ${target.name.toLowerCase()}.` : hint}</p>}
      </div>
      <div className="chem-actions">
        {built
          ? <button type="button" className="is-main" onClick={bench.next}>Next atom</button>
          : <button type="button" className="is-main" onClick={bench.submit}>Submit</button>}
        <span>Built so far: {score}</span>
      </div>
    </section>
  )
})

const LETTERS = ['A', 'B', 'C', 'D']

export const QuizCard = forwardRef(function QuizCard({ state, quiz, quiet, onClose }, ref) {
  const { phase, level, number, of, question, options, picked, right, strikes, score, seconds, timed } = state
  const answered = phase === 'answered'
  useKeptFocus(ref)
  return (
    <section className={`place-card ${quiet ? 'chem-quiet' : ''}`} aria-labelledby="chem-card-title" ref={ref} tabIndex={-1}>
      <Head
        title={phase === 'closed' ? 'Quiz' : phase === 'done' ? `${score} out of ${of}` : `Question ${number} of ${of}`}
        close={phase === 'asking' || answered ? 'Stop the quiz' : 'Close the quiz'}
        onClose={onClose}
      />
      {phase === 'closed' && (
        <>
          <p>Ten questions about the periodic table. Five wrong answers end it early.</p>
          <label className="chem-check">
            <input type="checkbox" checked={timed} onChange={(e) => quiz.setTimed(e.target.checked)} />
            20 seconds for each question
          </label>
          <div className="chem-actions">
            <button type="button" className="is-main" onClick={() => quiz.start('basic')}>Basic</button>
            <button type="button" className="is-main" onClick={() => quiz.start('advanced')}>Advanced</button>
          </div>
        </>
      )}
      {(phase === 'asking' || answered) && (
        <>
          <p className="chem-tally">
            <span>Score {score}</span>
            <span>Wrong {strikes} of 5</span>
            {seconds !== null && !answered && <span>{seconds} s</span>}
          </p>
          <p className="chem-question" aria-live="polite">{question}</p>
          <ol className="chem-options">
            {options.map((option, i) => {
              const mark = answered && i === right ? 'is-right' : answered && i === picked ? 'is-wrong' : ''
              return (
                <li key={LETTERS[i]}>
                  <button type="button" className={mark} aria-disabled={answered} onClick={() => quiz.answer(i)}>
                    {option}
                    {mark && <span className="sr-only">{mark === 'is-right' ? ' (right answer)' : ' (your answer, wrong)'}</span>}
                  </button>
                </li>
              )
            })}
          </ol>
          <p className="sr-only" role="status">
            {answered && (picked === right ? 'Right.' : `${picked === null ? 'Out of time.' : 'Wrong.'} The answer is ${options[right]}.`)}
          </p>
        </>
      )}
      {phase === 'done' && (
        <>
          <p role="status">{strikes >= 5 ? 'Five wrong answers, so the quiz stops here.' : score === of ? 'Every one right.' : 'That was the last question.'}</p>
          <div className="chem-actions">
            <button type="button" className="is-main" onClick={() => quiz.start(level)}>Retake the quiz</button>
            <button type="button" onClick={quiz.stop}>Choose a level</button>
          </div>
        </>
      )}
    </section>
  )
})

/* All 118 elements, for finding one by name, symbol or number. */
export function ElementList({ onChoose, onClose }) {
  const [text, setText] = useState('')
  const input = useRef(null)
  useEffect(() => { input.current?.focus() }, [])

  const wanted = text.trim().toLowerCase()
  const found = ELEMENTS.filter(({ number, symbol, name }) => !wanted || String(number) === wanted || symbol.toLowerCase() === wanted || name.toLowerCase().startsWith(wanted))
  return (
    <div className="gond-modal__docs-panel place-panel" role="dialog" aria-label="Elements">
      <div className="gond-modal__docs-header">
        <div className="chem-search">
          <label htmlFor="chem-search">Find an element</label>
          <input
            id="chem-search"
            type="search"
            ref={input}
            value={text}
            placeholder="Name, symbol or number"
            autoComplete="off"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && found.length) onChoose(found[0].number) }}
          />
        </div>
        <button type="button" className="gond-modal__docs-panel-close" onClick={onClose} aria-label="Close the list of elements">
          <Cross size={18} />
        </button>
      </div>
      <ul className="chem-elements">
        {found.map(({ number, symbol, name, kind }) => (
          <li key={symbol}>
            <button type="button" className={`chem-tile--${kind.toLowerCase()}`} onClick={() => onChoose(number)} aria-label={`${name}, number ${number}`}>
              <span>{number}</span>
              <strong>{symbol}</strong>
              <span>{name}</span>
            </button>
          </li>
        ))}
      </ul>
      {!found.length && <p className="chem-none">No element is called that.</p>}
    </div>
  )
}
