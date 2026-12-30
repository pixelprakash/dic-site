// The signs that stand in the grounds, and the dots above them that show from afar.
//
// The app has neither. A headset's visitor can't see the page's cards, so what there is
// to read stands in the place itself; on a screen the same words open as a card.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { createBoard, fit, font, INK, PAPER, plate } from '../boards'

const [WIDTH, HEIGHT] = [1.16, 0.78]
const MIDDLE = 1.12 // metres above the ground
const LEAN = 0.5 // radians, back from upright
const DOT = 0.026 // radians across
const NEAR = 4.5 // metres; a dot any closer is not needed

const paint = ({ title, text }) => (g, button, w, h) => {
  const side = 54
  plate(g, 0, 0, w, h, { fill: PAPER, radius: 6 })
  g.fillStyle = '#c8200d'
  g.fillRect(side, 50, 72, 8)
  g.fillStyle = INK
  font(g, 70, 700)
  g.fillText(title, side, 138)
  const room = w - side * 2
  const size = Math.min(...text.map((t) => fit(g, t, room, 41, 400, 6).size))
  let y = 206
  for (const paragraph of text) {
    const { lines } = fit(g, paragraph, room, size, 400, 6)
    lines.forEach((l, i) => g.fillText(l, side, y + i * size * 1.34))
    y += (lines.length + 0.5) * size * 1.34
  }
}

function dotPicture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')
  for (const [r, colour] of [[31, 'rgba(20,18,15,0.45)'], [27, '#ffffff'], [14, '#c8200d']]) {
    g.fillStyle = colour
    g.beginPath()
    g.arc(32, 32, r, 0, Math.PI * 2)
    g.fill()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export function createSigns(stage, places, heightAt) {
  const { scene, phone, undo } = stage
  const reach = DOT * (phone ? 1.25 : 0.75) // round a dot, to choose it: more for a finger
  const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z)
  const back = box(WIDTH + 0.05, HEIGHT + 0.05, 0.04, 0, 0, 0).rotateX(-LEAN).translate(0, MIDDLE, -0.02)
  const frame = mergeGeometries([back, box(0.05, MIDDLE, 0.05, -0.42, MIDDLE / 2, -0.07), box(0.05, MIDDLE, 0.05, 0.42, MIDDLE / 2, -0.07)])
  const frames = new THREE.InstancedMesh(frame, new THREE.MeshLambertMaterial({ color: 0x3a3733 }), places.length)
  scene.add(frames)
  const picture = dotPicture()
  undo(() => picture.dispose())

  const [m, q, one, up] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1), new THREE.Vector3(0, 1, 0)]
  const signs = places.map((place, i) => {
    const { sign, view } = place
    const foot = new THREE.Vector3(sign.x, heightAt(sign.x, sign.z), sign.z)
    const turn = Math.atan2(view.x - sign.x, view.z - sign.z) // towards whoever reads it
    frames.setMatrixAt(i, m.compose(foot, q.setFromAxisAngle(up, turn), one))
    const facing = new THREE.Vector3(Math.sin(turn) * Math.cos(LEAN), Math.sin(LEAN), Math.cos(turn) * Math.cos(LEAN))
    const at = foot.clone().addScaledVector(up, MIDDLE).addScaledVector(facing, 0.012)
    const board = createBoard(stage, { width: WIDTH, height: HEIGHT, sharp: 900, at, facing })
    board.draw(paint(place))
    const dot = new THREE.Sprite(new THREE.SpriteMaterial({ map: picture, sizeAttenuation: false, fog: false, depthWrite: false }))
    dot.position.copy(foot).addScaledVector(up, 2)
    scene.add(dot)
    return { board, dot }
  })
  frames.computeBoundingSphere()

  const [spot, to] = [new THREE.Vector3(), new THREE.Vector3()]
  let lit = null
  return {
    /* Which sign, or dot, a ray meets first, or null; sets `hit` to where. */
    under(ray, hit) {
      let found = null
      let best = Infinity
      signs.forEach(({ board, dot }, i) => {
        const on = board.under(ray, spot)
        let far = on ? on.distance : Infinity
        if (!on && dot.visible) {
          to.copy(dot.position).sub(ray.origin)
          if (ray.direction.angleTo(to) < reach) {
            far = to.length()
            spot.copy(dot.position)
          }
        }
        if (far >= best) return
        best = far
        found = i
        hit.copy(spot)
      })
      return found
    },
    light: (i) => { lit = i },
    /* Every frame: dots close by go away, the one pointed at grows. */
    move(eye) {
      signs.forEach(({ dot }, i) => {
        dot.visible = dot.position.distanceTo(eye) > NEAR
        dot.scale.setScalar(DOT * (i === lit ? 1.4 : 1))
      })
    },
  }
}
