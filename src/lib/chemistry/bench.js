// The atom bench: its rules, with no drawing. Protons, neutrons and electrons are
// moved between three boxes and an atom, and the atom is named as it changes.
import { ELEMENTS, STABLE_NEUTRONS } from '../../data/chemistryElements'

export const SHELLS = [2, 8, 8, 2] // electrons each ring takes, from the inside
// The app has 20 of each, which leaves argon (22 neutrons) impossible to build.
export const SUPPLY = { proton: 20, neutron: 22, electron: 20 }

/* What an atom with these particles is. */
function describe({ proton, neutron, electron }) {
  const element = ELEMENTS[proton - 1]
  if (!element) return { element: null, name: '-', charge: '-', stability: '-', stable: false, mass: neutron, shells: [] }
  const usual = neutron === element.neutrons
  const stable = STABLE_NEUTRONS[proton - 1].includes(neutron)
  const shells = []
  let rest = electron
  for (const room of SHELLS) {
    if (!rest) break
    shells.push(Math.min(rest, room))
    rest -= shells.at(-1)
  }
  return {
    element,
    name: `${element.name} (${element.symbol})`,
    charge: electron === proton ? 'Neutral' : proton > electron ? 'Positive ion' : 'Negative ion',
    stability: usual ? 'Stable' : stable ? 'Stable isotope' : 'Unstable',
    stable,
    mass: proton + neutron,
    shells,
  }
}

/* changed(state): { counts, atom, target, score, verdict, hint }. The verdict is
   null, 'wrong' or 'built'. */
export function createBench({ changed, sound }) {
  let score = 0
  let target = null
  let state = null

  const set = (next) => {
    state = { ...state, ...next }
    state.atom = describe(state.counts)
    changed(state)
  }

  // As in the app: easy elements first, and never the same one twice running.
  const pick = () => {
    const last = score < 2 ? 10 : score < 3 ? 12 : 18
    let z
    do z = 2 + Math.floor(Math.random() * (last - 1))
    while (z === target?.number)
    return ELEMENTS[z - 1]
  }

  const hint = () => {
    const { proton, neutron, electron } = state.counts
    if (proton !== target.number) return 'Check the protons: their number is the atomic number.'
    if (electron !== target.number) return 'Check the electrons: a neutral atom has as many as it has protons.'
    // A rarer isotope is still that element, so don't call it wrong.
    if (state.atom.stable) return `This is ${target.name.toLowerCase()}-${proton + neutron}, a rarer isotope. Build the most common one.`
    return 'Check the neutrons: protons and neutrons together make the atomic mass.'
  }

  target = pick()
  state = { counts: { proton: 1, neutron: 0, electron: 1 }, target, score, verdict: null, hint: null } // hydrogen
  state.atom = describe(state.counts)

  const room = (kind, by) => state.counts[kind] + by >= 0 && state.counts[kind] + by <= SUPPLY[kind]

  return {
    get state() { return state },
    room,
    change(kind, by) {
      if (state.verdict === 'built' || !room(kind, by)) return false
      set({ counts: { ...state.counts, [kind]: state.counts[kind] + by }, verdict: null, hint: null })
      return true
    },
    submit() {
      if (state.verdict === 'built') return
      const { proton, neutron, electron } = state.counts
      if (proton === target.number && electron === target.number && neutron === target.neutrons) {
        score += 1
        sound('correct')
        set({ score, verdict: 'built', hint: null })
      } else {
        sound('wrong')
        set({ verdict: 'wrong', hint: hint() })
      }
    },
    next() {
      if (state.verdict !== 'built') return
      target = pick()
      set({ target, verdict: null, hint: null })
    },
  }
}
