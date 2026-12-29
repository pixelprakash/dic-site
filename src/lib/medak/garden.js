// What grows round Medak Church, and where.
//
// The app's garden comes from a paid plant kit that can't be passed on over the web,
// so this is a new one in the same places: tall trees in rows and clipped hedges along
// the path, beds of flowers by kind and colour round the church, a wide meadow with
// low hills beyond. The plants themselves are in plants.js.
//
// Plain numbers and no three.js: the tool that worked out the light on the ground
// ahead of time read the same list, which is why the shadows lie under the trees.

/* The same row of chances every time, so that the garden never changes. */
export function chances(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const inside = (outline, x, z) => {
  let yes = false
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i, i += 1) {
    const [ax, az] = outline[i]
    const [bx, bz] = outline[j]
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) yes = !yes
  }
  return yes
}
const along = (from, to, v) => { // 0 before `from`, 1 after `to`, easing between
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

/* ── The lie of the land ── */
// The path runs at height 0 from z = -146 up to the steps at z = -8; the court with
// the church stands 4.26 m higher, held up by a wall.
export const PATH = { half: 8.62, from: -146, to: -8.1 }
export const COURT = 4.26
const PAVING = [[5.56, 5.35], [23.56, 28], [23.36, 30], [22.86, 79], [18.96, 79], [17.76, 86.5], [16.16, 89.7], [-16.34, 89.7], [-19.34, 86.5], [-19.34, 79], [-23.14, 79], [-23.64, 30], [-23.74, 26.3], [-5.44, 5.35]]

/* Whether a place is on the court: a rectangle with a round bay on either side.
   `margin` counts inwards from the walkway's outer edge. */
export const onCourt = (x, z, margin = 0) =>
  (x > -39.8 + margin && x < 39.44 - margin && z > 3.21 + margin && z < 105.43 - margin) ||
  Math.hypot(x + 39.94, z - 61.2) < 20.85 - margin ||
  Math.hypot(x - 39.6, z - 61.2) < 20.65 - margin

/* The meadow round it all, rising to low hills. */
export function meadowAt(x, z) {
  const besidePath = Math.max(Math.abs(x) - 13, 0, -147 - z)
  const besideCourt = Math.max(0, Math.hypot(Math.max(0, Math.abs(x) - 40), Math.max(0, 3 - z, z - 105)) - 8)
  const near = along(0, 14, z < 0 ? besidePath : besideCourt)
  const far = along(24, 360, Math.hypot(Math.max(0, Math.abs(x) - 44), Math.max(0, -150 - z, z - 112)))
  const swell = Math.sin(x * 0.11 + 1) * Math.cos(z * 0.09) + Math.sin(x * 0.043 - z * 0.057)
  const hills = 13 + 9 * Math.sin(x * 0.0113 + 1.3) * Math.cos(z * 0.0127 + 0.4) + 5 * Math.sin(x * 0.021 + z * 0.0163)
  return -0.05 + near * 0.16 * swell + far * hills
}

/* ── Trees, hedges and shrubs ── */
// Each is { x, z, size, turn }; heights come from the ground they stand on.
const place = (chance, x, z, size) => ({ x, z, size, turn: chance() * Math.PI * 2 })

function avenue() {
  const chance = chances(11)
  const trees = []
  for (const x of [-38.6, -16.6, 16.6, 36.4])
    for (let z = -141; z < -3; z += 8.4)
      trees.push(place(chance, x + (chance() - 0.5) * 1.1, z + (chance() - 0.5) * 1.4, 0.84 + chance() * 0.34))
  return trees
}

function scattered() {
  const chance = chances(23)
  const near = []
  const far = []
  const taken = []
  for (let tries = 0; tries < 5000 && taken.length < 210; tries += 1) {
    const way = chance() * Math.PI * 2
    const r = 52 + chance() ** 0.8 * 300
    const [x, z] = [Math.sin(way) * r, 10 + Math.cos(way) * r]
    if (onCourt(x, z, -9) || (Math.abs(x) < 46 && z > -152 && z < 4)) continue
    if (taken.some((t) => Math.hypot(t.x - x, t.z - z) < 9 + r * 0.03)) continue
    const tree = place(chance, x, z, 0.8 + chance() * 0.55)
    taken.push(tree)
    ;(Math.min(Math.hypot(x, z + 60), Math.hypot(x, z - 60)) < 95 ? near : far).push(tree)
  }
  return { near, far }
}

function hedges() {
  const chance = chances(5)
  const list = []
  for (const x of [-10.35, 10.35])
    for (let z = PATH.from + 2; z < PATH.to - 1.5; z += 4) list.push({ x, z, size: 0.97 + chance() * 0.07, turn: chance() < 0.5 ? 0 : Math.PI })
  return list
}

// [x, z, how many, how far apart, whether they have purple leaves]
const CLUMPS = [
  [31.5, 12, 6, 2.6], [32, 30.5, 5, 2.4], [29.7, 97, 6, 2.6], [-30.3, 97, 6, 2.6], [-28.6, 79.5, 4, 2.2], [-32.3, 11, 5, 2.4],
  [-31, 34, 13, 4.6, true],
]
function shrubs() {
  const chance = chances(31)
  const green = []
  const purple = []
  for (const [x, z, many, spread, dark] of CLUMPS)
    for (let i = 0; i < many; i += 1) {
      const way = i * 2.4
      const r = spread * Math.sqrt(i / many)
      ;(dark ? purple : green).push(place(chance, x + Math.sin(way) * r * 1.15, z + Math.cos(way) * r, 0.7 + chance() * 0.45))
    }
  // the low hedge behind the church
  const low = []
  for (let x = -16.4; x < 20; x += 2.84) low.push({ x, z: 92, size: 0.72, turn: Math.PI / 2 })
  // and the golden ones on either side of it, in pieces of GOLDEN.long metres
  const golden = []
  for (const x of [-20.18, 19.92])
    for (const z of [34.87, 38.12, 41.37, 45.72, 48.97, 52.22, 55.47]) golden.push({ x, z, size: 0.96 + chance() * 0.08, turn: chance() < 0.5 ? 0 : Math.PI })
  return { green, purple, low, golden }
}
export const GOLDEN = { wide: 0.92, tall: 0.86, long: 3.25 }

export const AVENUE = avenue()
export const WOODS = scattered()
export const HEDGES = hedges()
export const SHRUBS = shrubs()

/* Where nobody can walk because something thick stands there: [x, z, radius]. */
export const THICK = [...SHRUBS.green, ...SHRUBS.purple].map(({ x, z, size }) => [x, z, size * 1.05])

/* ── Flowers and grass ── */
// Kinds are cells of the picture sheet, see plants.js.
const [GRASS, DRY, CLOVER, SHORT, POPPY, MAUVE, BLUE, WHITE, YELLOW, GOLD, RED, SPIKE] = [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]
const box = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
// [kinds, metres between plants, outline]
const BEDS = [
  // in front, towards +x: bands that follow the paving
  [[GOLD, YELLOW], 0.5, [[7.4, 6.2], [11.6, 6.2], [27.4, 26], [27.4, 29.5], [24.2, 29.5], [24.3, 27.6]]],
  [[CLOVER, CLOVER, WHITE], 0.62, [[12.2, 6.2], [15.4, 6.2], [30, 24.6], [28.2, 27]]],
  [[BLUE, BLUE, SPIKE], 0.52, [[16.2, 6.2], [24.6, 6.2], [36.4, 21], [36.4, 27], [31, 25]]],
  // beside the church, towards +x
  [[POPPY, POPPY, RED], 0.52, box(24.6, 36, 30.7, 88)],
  [[MAUVE, SPIKE], 0.54, [[31.8, 38], [38, 43], [44, 47], [46, 61], [44, 75], [38, 79], [31.8, 84]]],
  // behind it
  [[YELLOW, GOLD], 0.56, box(-22, 95.4, 21.5, 102.6)],
  // in front, towards -x
  [[POPPY, RED], 0.5, [[-7.2, 6.2], [-12.6, 6.2], [-28, 25.6], [-28, 28], [-24.6, 28], [-24.6, 25.8]]],
  [[WHITE], 0.54, [[-14.2, 6.2], [-29, 6.2], [-35.6, 16], [-35.6, 24.6], [-28.8, 24.6]]],
  // beside it, towards -x
  [[POPPY], 0.52, box(-37, 41.5, -24.4, 48.5)],
  [[MAUVE, SPIKE], 0.52, box(-30.4, 50, -24.4, 76)],
  [[GOLD, YELLOW], 0.54, [[-31.6, 50], [-41, 47.5], [-47, 54], [-48, 62], [-46, 70], [-40, 77.5], [-31.6, 79]]],
  [[POPPY, RED], 0.54, box(-36.8, 83, -20.6, 92)],
]
const BEDS_AND_ALL = [...BEDS.map((b) => b[2]), PAVING]

/* Lists of plants, each { x, z, kind, size, turn }. `few` leaves out some of them, for
   phones and headsets, and makes the rest a little bigger. */
export function sow(few = 1) {
  const chance = chances(47)
  const wider = 1 / Math.sqrt(few)
  const grow = 1 + (wider - 1) * 0.35
  const flowers = []
  const lawn = []
  const meadow = []
  const scatter = (outline, every, keep) => {
    const xs = outline.map((p) => p[0])
    const zs = outline.map((p) => p[1])
    for (let x = Math.min(...xs) + every / 2; x < Math.max(...xs); x += every)
      for (let z = Math.min(...zs) + every / 2; z < Math.max(...zs); z += every) {
        const [px, pz] = [x + (chance() - 0.5) * every * 0.95, z + (chance() - 0.5) * every * 0.95]
        if (inside(outline, px, pz)) keep(px, pz)
      }
  }
  const plant = (list, x, z, kinds, least, most) =>
    list.push({ x, z, kind: kinds[Math.floor(chance() * kinds.length)], size: (least + chance() * (most - least)) * grow, turn: chance() * Math.PI })

  for (const [kinds, every, outline] of BEDS) scatter(outline, every * wider, (x, z) => plant(flowers, x, z, kinds, 0.8, 1.2))
  const shrub = (x, z) => THICK.some(([sx, sz, r]) => Math.hypot(x - sx, z - sz) < r)
  scatter(box(-59, 5.6, 59, 103.6), 0.72 * wider, (x, z) => {
    if (!onCourt(x, z, 2.35) || BEDS_AND_ALL.some((b) => inside(b, x, z)) || shrub(x, z)) return
    plant(lawn, x, z, [SHORT, SHORT, SHORT, GRASS, CLOVER], 0.55, 0.95)
  })
  for (const side of [-1, 1])
    scatter(side < 0 ? box(-48, -150, -11.9, 2.4) : box(11.9, -150, 48, 2.4), 0.86 * wider, (x, z) => {
      // drifts of taller, drier grass and of flowers
      const drift = Math.sin(x * 0.21 + 2) * Math.cos(z * 0.13) + Math.sin(x * 0.09 + z * 0.17)
      const kinds = drift > 0.75 ? [DRY, DRY, GRASS] : drift < -0.95 ? [GRASS, WHITE, YELLOW] : [GRASS, GRASS, GRASS, SHORT]
      plant(meadow, x, z, kinds, 0.85, 1.35)
    })
  return { flowers, lawn, meadow }
}
