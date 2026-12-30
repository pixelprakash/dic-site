// Flat boards inside a 3D place that are drawn on like paper and can have buttons.
// In a headset, where the page's own cards can't be seen, they stand in for them.
//
// Used by lib/chemistry (its easels and its green board), lib/gond (its labels and film
// screens), lib/dragonfly and lib/outdoors (its signs).
import * as THREE from 'three'

export const INK = '#1a1714' // --color-ink
export const PAPER = '#fff9f3' // --color-cream
const LETTER = 0.045 // seconds for each letter of a typed line

let family = 'sans-serif'
/* The page's own typeface, once it is there to draw with. */
export async function loadLettering() {
  family = getComputedStyle(document.documentElement).getPropertyValue('--font-body').trim() || family
  await Promise.all([400, 700].map((weight) => document.fonts.load(`${weight} 40px ${family}`))).catch(() => {})
}

/* ── Drawing helpers ── */
export const font = (g, size, weight = 400) => { g.font = `${weight} ${size}px ${family}` }

function wrap(g, text, width) {
  const lines = []
  let line = ''
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (line && g.measureText(next).width > width) {
      lines.push(line)
      line = word
    } else line = next
  }
  return [...lines, line]
}

// The largest size, no bigger than asked for, at which the text fits on so many lines.
export function fit(g, text, width, size, weight, rows = 1) {
  for (let s = size; ; s -= 2) {
    font(g, s, weight)
    const lines = wrap(g, text, width)
    if (s <= 20 || (lines.length <= rows && lines.every((l) => g.measureText(l).width <= width))) return { size: s, lines }
  }
}

export function plate(g, x, y, w, h, { fill, line, radius = 10, stroke = 5 } = {}) {
  g.beginPath()
  if (g.roundRect) g.roundRect(x, y, w, h, radius)
  else g.rect(x, y, w, h) // Safari 15
  if (fill) {
    g.fillStyle = fill
    g.fill()
  }
  if (line) {
    g.strokeStyle = line
    g.lineWidth = stroke
    g.stroke()
  }
}

/* A board `width` by `height` metres with `sharp` pixels to the metre. Paint it
   with draw((g, button, w, h) => …); button(id, label, x, y, w, h, look) draws a
   button there and makes it answer to pointers. */
export function createBoard(stage, { width, height, sharp, at, facing }) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width * sharp)
  canvas.height = Math.round(height * sharp)
  const g = canvas.getContext('2d')
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = Math.min(8, stage.renderer.capabilities.getMaxAnisotropy())

  // Letters appear one after another by uncovering them, which costs nothing;
  // drawing the board afresh for each would.
  const typed = { value: new THREE.Vector4(0, 1, 1e6, 0) } // first line's top, line height, line being written, how far along it
  const typedIn = { value: new THREE.Vector2() } // the lines' left edge and the last one's foot
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false })
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { typed, typedIn, size: { value: new THREE.Vector2(canvas.width, canvas.height) } })
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec4 typed;\nuniform vec2 typedIn;\nuniform vec2 size;')
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         vec2 px = vec2(vMapUv.x, 1.0 - vMapUv.y) * size;
         float row = floor((px.y - typed.x) / typed.y);
         if (px.x > typedIn.x && px.y < typedIn.y && row >= typed.z && (row > typed.z || px.x > typed.w)) diffuseColor.a = 0.0;`
      )
  }
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material)
  mesh.position.copy(at)
  mesh.lookAt(mesh.position.clone().add(facing))
  stage.scene.add(mesh)

  const shine = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.28, depthWrite: false }))
  shine.position.z = 0.004
  shine.visible = false
  mesh.add(shine)
  mesh.updateMatrixWorld(true)

  let buttons = []
  const button = (id, label, x, y, w, h, look = {}) => {
    const { colour = PAPER, fill, size = 44, align = 'center', weight = 700, off = false } = look
    plate(g, x, y, w, h, { fill, line: look.line ?? colour })
    const text = fit(g, label, w - 48, size, weight, h > size * 2.6 ? 2 : 1)
    g.fillStyle = colour
    g.textAlign = align
    g.textBaseline = 'middle'
    text.lines.forEach((l, i) => g.fillText(l, align === 'center' ? x + w / 2 : x + 24, y + h / 2 + (i - (text.lines.length - 1) / 2) * text.size * 1.15 + text.size * 0.04))
    if (!off) buttons.push({ type: 'button', board, id, x, y, w, h })
  }

  let letters = null // { from: when, ends: [[line, x], …] }
  const inverse = mesh.matrixWorld.clone().invert()
  const ray = new THREE.Ray()
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)
  const spot = new THREE.Vector3()

  const board = {
    mesh,
    /* Stands the board somewhere else, turned towards a point. */
    stand(at, towards) {
      mesh.position.copy(at)
      mesh.lookAt(towards)
      mesh.updateMatrixWorld(true)
      inverse.copy(mesh.matrixWorld).invert()
    },
    /* Draws it on top of whatever darkens the picture (up to a renderOrder of 100), or not. */
    raise(on) {
      mesh.renderOrder = on ? 101 : 4
      shine.renderOrder = on ? 102 : 5
    },
    draw(paint) {
      buttons = []
      letters = null
      typed.value.z = 1e6
      shine.visible = false
      g.clearRect(0, 0, canvas.width, canvas.height)
      g.textAlign = 'left'
      g.textBaseline = 'alphabetic'
      texture.needsUpdate = true
      return paint(g, button, canvas.width, canvas.height)
    },
    /* Writes the lines just drawn from x, top letter by letter. The font must still be set. */
    type(lines, x, top, lineHeight, now) {
      if (stage.calm) return
      const ends = lines.flatMap((l, row) => [...l].map((_, i) => [row, x + g.measureText(l.slice(0, i + 1)).width]))
      letters = { from: now, ends }
      typed.value.set(top, lineHeight, 0, 0)
      typedIn.value.set(x, top + lines.length * lineHeight)
    },
    move(now) {
      if (!letters) return
      const n = Math.floor((now - letters.from) / LETTER)
      const end = letters.ends[n]
      if (end) [typed.value.z, typed.value.w] = end
      else {
        typed.value.z = 1e6
        letters = null
      }
    },
    /* The button a ray points at, { target, distance }; elsewhere on the board the
       target is undefined. */
    under(from, hit) {
      if (!mesh.visible) return null
      ray.copy(from).applyMatrix4(inverse)
      if (ray.direction.z >= 0 || !ray.intersectPlane(plane, spot)) return null
      const x = (spot.x / width + 0.5) * canvas.width
      const y = (0.5 - spot.y / height) * canvas.height
      if (x < 0 || y < 0 || x > canvas.width || y > canvas.height) return null
      hit.copy(spot).applyMatrix4(mesh.matrixWorld)
      return { target: buttons.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h), distance: from.origin.distanceTo(hit) }
    },
    shine(b, colour = 0xffffff) {
      shine.visible = Boolean(b)
      if (!b) return
      shine.material.color.set(colour)
      shine.scale.set(b.w / sharp, b.h / sharp, 1)
      shine.position.x = (b.x + b.w / 2) / sharp - width / 2
      shine.position.y = height / 2 - (b.y + b.h / 2) / sharp
    },
  }
  board.raise(false)
  return board
}
