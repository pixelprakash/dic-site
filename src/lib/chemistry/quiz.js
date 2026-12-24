// The quiz on the green board: its rules, with no drawing. As in the app: ten
// questions, twenty seconds each, and five wrong answers end it early.
import { QUIZ } from '../../data/chemistryQuiz'

const QUESTIONS = 10
const SECONDS = 20
const STRIKES = 5
const REVEAL = 3 // seconds the right answer stays up before the next question

/* changed(state) is called whenever something a visitor can see has changed:
   { phase: 'closed' | 'asking' | 'answered' | 'done', level, number, of, question,
     options, picked, right, strikes, score, seconds } */
export function createQuiz({ changed, sound }) {
  const closed = { phase: 'closed', level: null, number: 0, of: QUESTIONS, question: '', options: [], picked: null, right: null, strikes: 0, score: 0, seconds: null }
  let state = closed
  let left = [] // questions not asked yet
  let current = null
  let clock = 0 // seconds left to answer, or until the next question
  let timed = true

  const set = (next) => {
    state = { ...state, ...next }
    changed(state)
  }

  const ask = () => {
    current = left.splice(Math.floor(Math.random() * left.length), 1)[0]
    clock = SECONDS
    set({ phase: 'asking', number: state.number + 1, question: current.question, options: current.options, picked: null, right: null, seconds: timed ? SECONDS : null })
  }

  const settle = (picked) => {
    const good = picked === current.answer
    clock = REVEAL
    sound(good ? 'correct' : 'wrong')
    set({ phase: 'answered', picked, right: current.answer, score: state.score + (good ? 1 : 0), strikes: state.strikes + (good ? 0 : 1) })
  }

  return {
    get state() { return state },
    get running() { return state.phase === 'asking' || state.phase === 'answered' },
    start(level, withClock = true) {
      timed = withClock
      left = [...QUIZ[level]]
      state = { ...closed, level }
      ask()
    },
    answer(i) {
      if (state.phase === 'asking' && i < current.options.length) settle(i)
    },
    stop() {
      if (state.phase !== 'closed') set(closed)
    },
    tick(dt) {
      if (state.phase === 'asking' && timed) {
        clock -= dt
        const seconds = Math.max(0, Math.ceil(clock))
        if (clock <= 0) settle(null) // out of time counts as a wrong answer
        else if (seconds !== state.seconds) set({ seconds })
      } else if (state.phase === 'answered') {
        clock -= dt
        if (clock > 0) return
        if (state.number >= QUESTIONS || state.strikes >= STRIKES) set({ phase: 'done', seconds: null })
        else ask()
      }
    },
  }
}
