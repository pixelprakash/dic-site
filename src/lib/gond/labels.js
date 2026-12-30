// The boards that stand beside a piece while a headset's visitor looks at it: its story on
// the left and, as in the app, a smaller one on the right with who made it, where and how.
// On a screen the same words open as a card on the page.
import * as THREE from 'three'
import { createBoard, fit, font, INK, PAPER, plate } from '../boards'

// metres: `away` is how far beside the piece the middle of a board is, `up` how high
const STORY = { width: 0.92, height: 0.8, away: 0.76, up: 1.5, letters: 1 }
const NOTE = { width: 0.64, height: 0.44, away: 0.6, up: 1.42, letters: 0.78 } // the few words of a piece without a story
const FACTS = { width: 0.52, height: 0.52, away: 0.56, up: 1.42 }
const RED = '#c8200d'

export function createLabels(stage, room) {
  const nowhere = { at: new THREE.Vector3(), facing: new THREE.Vector3(0, 0, 1) }
  const make = (size) => {
    const board = createBoard(stage, { ...size, sharp: 1000, ...nowhere })
    board.mesh.visible = false
    return Object.assign(board, { size })
  }
  const [story, note, facts] = [STORY, NOTE, FACTS].map(make)
  let shown = null
  let words = story // the board that is used for the piece

  const drawWords = ({ speaking, music }) =>
    words.draw((g, button, w, h) => {
      const k = words.size.letters
      const side = 48 * k
      const foot = h - 108 * k // where the buttons begin
      const top = 158 * k
      plate(g, 0, 0, w, h, { fill: PAPER, radius: 8 })
      g.fillStyle = RED
      g.fillRect(side, 42 * k, 64 * k, 7 * k)
      g.fillStyle = INK
      const title = fit(g, shown.title, w - side * 2, 62 * k, 700)
      g.fillText(title.lines[0], side, 60 * k + title.size)
      // the largest letters at which all of it fits
      let size = 36
      let paras = []
      for (; size > 20; size -= 1) {
        paras = shown.text.map((t) => fit(g, t, w - side * 2, size, 400, 40).lines)
        if ((paras.flat().length + (paras.length - 1) * 0.5) * size * 1.32 <= foot - top) break
      }
      font(g, size, 400)
      let y = top + size * 0.8
      for (const lines of paras) {
        lines.forEach((l, i) => g.fillText(l, side, y + i * size * 1.32))
        y += (lines.length + 0.5) * size * 1.32
      }
      const buttons = [
        ...(shown.voice ? [['voice', speaking ? 'Stop sound' : 'Play sound', { fill: RED, line: RED }]] : []),
        ['music', music ? 'Music: on' : 'Music: off', { colour: INK }],
        ['close', 'Close', { colour: INK }],
      ]
      const wide = 260 * k
      buttons.forEach(([id, label, look], i) => button(id, label, side + i * (wide + 22), foot + 10, wide, 66 * k, { size: 32 * k, ...look }))
    })
  const drawFacts = () =>
    facts.draw((g, button, w, h) => {
      const [side, column, size] = [40, 178, 30]
      plate(g, 0, 0, w, h, { fill: PAPER, radius: 8 })
      const rows = shown.facts.map(([name, value]) => ({ name, value: fit(g, value, w - side - column, size, 400, 2) }))
      const high = (row) => row.value.lines.length * row.value.size * 1.22
      const gap = (h - side * 2 - rows.reduce((sum, row) => sum + high(row), 0)) / (rows.length - 1)
      g.fillStyle = INK
      let y = side + size * 0.86
      for (const row of rows) {
        font(g, 27, 700)
        g.fillText(row.name, side, y)
        font(g, row.value.size, 400)
        row.value.lines.forEach((l, i) => g.fillText(l, column, y + i * row.value.size * 1.22))
        y += high(row) + gap
      }
    })

  // Beside the piece as seen from the visitor's eyes; where a wall is in the way, nearer
  // to them and smaller by as much, so that it looks the same.
  const [ahead, beside, at] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  const stand = (board, side, eye) => {
    const { width, away, up } = board.size
    const [x, z] = shown.at
    ahead.set(x - eye.x, 0, z - eye.z).normalize()
    beside.set(-ahead.z, 0, ahead.x)
    let k = 1
    for (; k > 0.5; k -= 0.05) {
      const free = [-0.5, 0, 0.5].every((part) => {
        at.set(x, up, z).addScaledVector(beside, side * (away + part * width)).sub(eye).multiplyScalar(k + 0.12).add(eye)
        return !room.hidden(eye, at)
      })
      if (free) break
    }
    at.set(x, up, z).addScaledVector(beside, side * away).sub(eye).multiplyScalar(k).add(eye)
    board.mesh.scale.setScalar(k)
    board.stand(at, eye)
    board.mesh.visible = true
  }

  const hide = () => {
    shown = null
    for (const board of [story, note, facts]) board.mesh.visible = false
  }
  return {
    show(piece, eye, state) {
      hide()
      shown = piece
      words = piece.voice ? story : note
      drawWords(state)
      stand(words, -1, eye)
      if (!piece.facts) return
      drawFacts()
      stand(facts, 1, eye)
    },
    /* The voice has begun or ended, or the music. */
    refresh: (state) => { if (shown) drawWords(state) },
    hide,
    /* The button a ray points at, { target, distance }; elsewhere on a board the target
       is undefined. */
    under: (ray, hit) => words.under(ray, hit) ?? facts.under(ray, hit),
    light: (button) => words.shine(button, 0x1a1714),
  }
}
