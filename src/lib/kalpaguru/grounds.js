// What stands and grows round Kalpaguru Temple, and where.
//
// The app has its own trees and grass, but they come from a paid kit that can't be
// passed on over the web. These are new, and made up: dry grass, a few shrubs and
// scattered trees, none of them nearer than the photographs show.
//
// Plain numbers and no three.js: the tool that worked out the light on the ground ahead
// of time read the same lists, which is why the shadows lie under the trees.
import { chances } from '../outdoors/chances'

/* The paving, as two boxes that cross: [x0, z0, x1, z1]. */
const PAVING = [[-7.5, -28, 6.8, 16.2], [-15.5, -20, 15.5, -5.4]]
/* How far a place is from the paving, in metres; 0 on it. */
export const offPaving = (x, z) =>
  Math.min(...PAVING.map(([x0, z0, x1, z1]) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1))))
const EDGE = 12.6 // metres from the paving: as far as visitors can walk

/* What is built, as boxes with the height they reach: the temple, and the parapets on
   either side inside the pavilion. */
const BUILT = [
  [-10.9, -15.2, 10.2, -10.3, 9], [-2.9, -23.2, 2.1, -4.4, 9], [-5.4, -17.6, 4.7, -8.1, 9],
  [-2.4, 3.9, -0.95, 12.7, 3.8], [1.2, 3.9, 2.8, 12.7, 3.8],
]
export const builtAt = (x, z) => BUILT.reduce((top, [x0, z0, x1, z1, h]) => (x > x0 && x < x1 && z > z0 && z < z1 ? Math.max(top, h) : top), -Infinity)

/* Which way shadows fall, and how long they are for each metre of height. */
const SHADOW = { x: 0.358, z: 0.934, long: 2.9 }

const spot = (chance, x, z, size) => ({ x, z, size, turn: chance() * Math.PI * 2 })

function trees() {
  const chance = chances(29)
  const near = []
  const far = []
  const taken = []
  for (let tries = 0; tries < 9000 && taken.length < 230; tries += 1) {
    const way = chance() * Math.PI * 2
    const r = 34 + chance() ** 0.75 * 330
    const [x, z] = [Math.sin(way) * r, -6 + Math.cos(way) * r]
    const off = offPaving(x, z)
    if (off < 22) continue
    // in groves, with open fields between
    if (Math.sin(x * 0.031 + 2.1) + Math.sin(z * 0.027 - x * 0.012 + 0.6) + chance() * 1.7 < 0.55) continue
    if (taken.some((t) => Math.hypot(t.x - x, t.z - z) < 6.5 + r * 0.02)) continue
    const tree = spot(chance, x, z, 0.62 + chance() * 0.62)
    // no shadow on the paving, where the photographs have shadows of their own
    let clear = true
    for (let d = 0; d < 9.6 * tree.size * SHADOW.long + 4; d += 2) if (offPaving(x + SHADOW.x * d, z + SHADOW.z * d) < 5) clear = false
    if (!clear) continue
    taken.push(tree)
    ;(r < 95 ? near : far).push(tree)
  }
  return { near, far }
}

function shrubs() {
  const chance = chances(83)
  const list = []
  for (let tries = 0; tries < 4000 && list.length < 54; tries += 1) {
    const [x, z] = [(chance() - 0.5) * 84, -6 + (chance() - 0.5) * 104]
    const off = offPaving(x, z)
    if (off < EDGE + 0.9 || off > 30) continue
    if (chance() > 1.15 - (off - EDGE) * 0.055) continue
    if (list.some((t) => Math.hypot(t.x - x, t.z - z) < 2.6)) continue
    list.push(spot(chance, x, z, 0.45 + chance() ** 1.6 * 0.75))
  }
  return list
}

export const WOODS = trees()
export const SHRUBS = shrubs()

/* ── Grass ── */
// Kinds are cells of the picture sheet, see lib/outdoors/plants.js.
const [GRASS, DRY, SHORT] = [4, 5, 7]

/* Tufts, each { x, z, kind, size, turn }: short and few by the paving, tall where the
   visitors' ground ends. `few` leaves out some of them, for phones and headsets, and
   makes the rest a little bigger. */
export function sow(few = 1) {
  const chance = chances(61)
  const wider = 1 / Math.sqrt(few)
  const grow = 1 + (wider - 1) * 0.35
  const list = []
  const every = 0.62 * wider
  for (let x = -46; x < 46; x += every)
    for (let z = -58; z < 46; z += every) {
      const [px, pz] = [x + (chance() - 0.5) * every, z + (chance() - 0.5) * every]
      const [pick, size, turn] = [chance(), chance(), chance() * Math.PI]
      const off = offPaving(px, pz)
      if (off < 0.9 || off > 29) continue
      const drift = Math.sin(px * 0.31 + 1.2) * Math.cos(pz * 0.23) + 0.7 * Math.sin(px * 0.13 - pz * 0.17)
      const tall = Math.min(1, Math.max(0, (off - EDGE + 1.6) / 2.4))
      const thick = off < EDGE - 1 ? 0.1 + 0.2 * Math.max(0, drift) + 0.012 * off : 0.62 - (off - EDGE) * 0.024
      if (pick > thick) continue
      const kind = tall > 0.3 ? (size < 0.86 ? DRY : GRASS) : drift > 0.4 && size > 0.5 ? DRY : SHORT
      list.push({ x: px, z: pz, kind, size: (0.24 + 0.3 * size + tall * (0.42 + 0.5 * size)) * grow, turn })
    }
  return list
}
