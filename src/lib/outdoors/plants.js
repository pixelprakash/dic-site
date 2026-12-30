// The plants of the outdoor places: how each kind is built out of flat cards that
// carry a picture of leaves, grass or flowers. Plain numbers only, no three.js: the tool
// that worked out the light on the ground ahead of time reads them too.
//
// The pictures are cells of one sheet, four by four, drawn for Medak. Each shape
// comes as { position, normal, uv, shade, index }; `shade` darkens what lies deep
// inside the leaves, and `normal` points out of the plant as a whole, so that a tree
// is lit like one rounded thing and not like a heap of cards.
import { chances } from './chances'

const CELLS = 4
const [LONG, SMALL, HEDGE, PURPLE] = [0, 1, 2, 3]

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (v) => {
  const l = Math.hypot(...v) || 1
  return v.map((n) => n / l)
}

function shape() {
  const s = { position: [], normal: [], uv: [], shade: [], index: [] }
  /* A card centred at `at` that looks towards `facing`, turned by `roll` in its own
     plane. `normal` lights it; shade runs from `low` at its foot to `high`. */
  s.card = (at, facing, roll, width, height, cell, normal, low, high) => {
    const f = unit(facing)
    let right = unit(cross([0, 1, 0], f))
    let up = cross(f, right)
    const [c, d] = [Math.cos(roll), Math.sin(roll)]
    ;[right, up] = [right.map((n, i) => n * c + up[i] * d), up.map((n, i) => n * c - right[i] * d)]
    const first = s.position.length / 3
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      for (let i = 0; i < 3; i += 1) s.position.push(at[i] + right[i] * (u - 0.5) * width + up[i] * (v - 0.5) * height)
      s.normal.push(...normal)
      s.uv.push(((cell % CELLS) + 0.004 + u * 0.992) / CELLS, (Math.floor(cell / CELLS) + 0.996 - v * 0.992) / CELLS)
      s.shade.push(v ? high : low)
    }
    s.index.push(first, first + 1, first + 2, first, first + 2, first + 3)
  }
  return s
}

/* A tall slender tree with hanging leaves, `cards` of them; about 10 m. */
export function column(cards) {
  const chance = chances(3)
  const s = shape()
  const size = 1.15 * Math.sqrt(230 / cards) ** 0.8
  for (let i = 0; i < cards; i += 1) {
    const t = (i + 0.5) / cards
    const high = 1 - Math.sqrt(1 - t * 0.985) // more of them low down, where it is wider
    const y = 0.9 + high * 8.9
    const wide = 1.18 * (1 - high) ** 0.72 * Math.min(1, 0.55 + high * 5) + 0.07
    const way = i * 2.39996 + chance() * 0.5
    const deep = i % 3 === 2 ? 0.45 : 0.84 + chance() * 0.2
    const out = [Math.sin(way), 0, Math.cos(way)]
    const k = size * (0.82 + chance() * 0.4) * (1 - high * 0.4)
    s.card(
      [out[0] * wide * deep, y, out[2] * wide * deep],
      [out[0] + (chance() - 0.5) * 0.7, 0.24, out[2] + (chance() - 0.5) * 0.7],
      (chance() - 0.5) * 0.4, k, k * 1.25, LONG,
      unit([out[0], 0.42 + high * 0.5, out[2]]),
      deep < 0.6 ? 0.34 : 0.66, deep < 0.6 ? 0.46 : 1
    )
  }
  return s
}
export const COLUMN_TRUNK = [[0.17, 0], [0.13, 1.2], [0.07, 6], [0.02, 8.5]] // [radius, height]

/* A broad tree: a few rounded heads of leaves on one trunk; about 9 m. */
const HEADS = [[0, 6.6, 0, 2.5], [2.1, 5.5, 0.7, 2.0], [-1.9, 5.7, 1.1, 1.95], [0.4, 5.3, -2.2, 1.95], [-1.5, 5.0, -1.4, 1.7], [0.9, 5.0, 2.1, 1.75]]
export function broad(cards) {
  const chance = chances(9)
  const s = shape()
  const all = HEADS.reduce((sum, h) => sum + h[3] ** 2, 0)
  const size = 1.75 * Math.sqrt(300 / cards) ** 0.85
  for (const [x, y, z, r] of HEADS) {
    const many = Math.round((cards * r * r) / all)
    for (let i = 0; i < many; i += 1) {
      const up = 1 - ((i + 0.5) / many) * 1.72 // the underside stays open
      const flat = Math.sqrt(Math.max(0, 1 - up * up))
      const way = i * 2.39996 + chance() * 0.6
      const out = [Math.sin(way) * flat, up, Math.cos(way) * flat]
      const deep = i % 4 === 3 ? 0.5 : 0.82 + chance() * 0.22
      const at = [x + out[0] * r * deep, y + out[1] * r * deep * 0.82, z + out[2] * r * deep]
      const k = size * (0.8 + chance() * 0.45)
      // lit as part of the whole crown, and a little as part of its own head
      const n = unit([out[0] * 0.8 + at[0] * 0.2, out[1] * 0.8 + 0.5, out[2] * 0.8 + at[2] * 0.2])
      const dark = (deep < 0.6 ? 0.4 : 0.72) + 0.28 * Math.max(0, up)
      s.card(at, [out[0] + (chance() - 0.5) * 0.9, out[1] + 0.35 + (chance() - 0.5) * 0.6, out[2] + (chance() - 0.5) * 0.9], chance() * 6.28, k, k, SMALL, n, dark * 0.92, dark)
    }
  }
  return s
}
export const BROAD_TRUNK = [[0.34, -0.2], [0.24, 0.7], [0.2, 2.6], [0.1, 5.2]]

/* A piece of clipped hedge, `wide` across, `tall` and `long`, along z. A block inside
   it keeps the light out. */
export function hedge(wide = 2.5, tall = 1.05, cards = 64, long = 4) {
  const chance = chances(17)
  const s = shape()
  const around = wide + tall * 2
  const leaf = Math.min(1, wide / 1.6) // smaller sprigs on a slim one
  for (let i = 0; i < cards; i += 1) {
    const z = (((i * 0.61803) % 1) - 0.5) * long
    const p = ((i + 0.5) / cards) * around - tall // from one foot, over the top, to the other
    const side = p < 0 ? -1 : p > wide ? 1 : 0
    const at = side ? [side * wide * 0.5, tall - (side < 0 ? -p : p - wide), z] : [p - wide / 2, tall, z]
    const edge = side ? at[1] / tall : 1
    const facing = side ? [side, 0.25, 0] : [(at[0] / wide) * 0.5, 1, 0]
    const k = (0.78 + chance() * 0.3) * leaf
    s.card(
      [at[0] * 0.98, Math.max(at[1], 0.3 * leaf) - 0.02, at[2]],
      [facing[0] + (chance() - 0.5) * 0.5, facing[1] + (chance() - 0.5) * 0.3, (chance() - 0.5) * 0.5 + 0.01],
      chance() * 6.28, k, k, HEDGE, unit([facing[0], facing[1] + 0.35, 0]), 0.5 + 0.5 * edge, 0.5 + 0.5 * edge
    )
  }
  // and both ends
  const many = Math.ceil((wide * tall * 4) / leaf ** 2)
  for (let i = 0; i < many * 2; i += 1) {
    const end = i % 2 ? 1 : -1
    const up = ((i >> 1) + 0.5) / many
    const k = (0.78 + chance() * 0.3) * leaf
    s.card(
      [((((i >> 1) * 0.61803) % 1) - 0.5) * wide * 0.86, Math.max(up * tall, 0.3 * leaf), (end * long) / 2],
      [(chance() - 0.5) * 0.4, 0.2, end], chance() * 6.28, k, k, HEDGE, unit([0, 0.4, end]), 0.5 + 0.5 * up, 0.5 + 0.5 * up
    )
  }
  return s
}

/* A round shrub about 2 m across. */
export function shrub(purple, cards = 46) {
  const chance = chances(purple ? 41 : 43)
  const s = shape()
  for (let i = 0; i < cards; i += 1) {
    const up = 1 - ((i + 0.5) / cards) * 1.15
    const flat = Math.sqrt(Math.max(0, 1 - up * up))
    const way = i * 2.39996
    const out = [Math.sin(way) * flat, up, Math.cos(way) * flat]
    const k = 0.78 + chance() * 0.34
    const light = 0.55 + 0.45 * Math.max(0, up)
    s.card(
      [out[0] * 0.86, 0.36 + out[1] * 0.84, out[2] * 0.86],
      [out[0] + (chance() - 0.5) * 0.7, out[1] + 0.2, out[2] + (chance() - 0.5) * 0.7],
      chance() * 6.28, k, k, purple ? PURPLE : HEDGE, unit([out[0], out[1] + 0.4, out[2]]), light * 0.9, light
    )
  }
  return s
}

/* A plant or a tuft of grass: cards that cross and lean a little outwards, so that it
   still has some body when seen from above. The cell is chosen for each one. */
export function tuft(cards) {
  const s = shape()
  for (let i = 0; i < cards; i += 1) {
    const way = (i / cards) * Math.PI
    const lean = 0.2
    const out = [Math.sin(way), 0, Math.cos(way)]
    s.card([out[0] * 0.06, 0.49, out[2] * 0.06], [out[0], lean, out[2]], 0, 1, 1, 0, [0, 1, 0], 0.42, 1.06)
  }
  return s
}

/* What a tapering trunk or a rounded box inside a hedge or shrub is made of: rings of
   [radius, height], `sides` round. */
export function turned(rings, sides, stretch = [1, 1]) {
  const s = { position: [], normal: [], index: [] }
  rings.forEach(([r, y], j) => {
    for (let i = 0; i <= sides; i += 1) {
      const a = (i / sides) * Math.PI * 2
      s.position.push(Math.sin(a) * r * stretch[0], y, Math.cos(a) * r * stretch[1])
      s.normal.push(Math.sin(a), 0.2, Math.cos(a))
      if (j && i) {
        const k = j * (sides + 1) + i
        s.index.push(k - sides - 2, k - sides - 1, k, k - sides - 2, k, k - 1)
      }
    }
  })
  return s
}

/* A plain block standing on the ground, for the inside of a hedge. */
export function block(w, h, d) {
  const s = { position: [], normal: [], index: [] }
  const face = (n, corners) => {
    const k = s.position.length / 3
    corners.forEach((c) => {
      s.position.push(...c)
      s.normal.push(...n)
    })
    s.index.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  const [x, z] = [w / 2, d / 2]
  face([0, 1, 0], [[-x, h, z], [x, h, z], [x, h, -z], [-x, h, -z]])
  face([1, 0, 0], [[x, 0, z], [x, 0, -z], [x, h, -z], [x, h, z]])
  face([-1, 0, 0], [[-x, 0, -z], [-x, 0, z], [-x, h, z], [-x, h, -z]])
  face([0, 0, 1], [[-x, 0, z], [x, 0, z], [x, h, z], [-x, h, z]])
  face([0, 0, -1], [[x, 0, -z], [-x, 0, -z], [-x, h, -z], [x, h, -z]])
  return s
}
export const SHRUB_CORE = [[0.5, 0], [0.74, 0.35], [0.66, 0.8], [0.34, 1.06], [0.01, 1.12]]
