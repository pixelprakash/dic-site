// The two film screens, where the app has them. Each goes through all five films.
//
// On a screen or a phone a film opens over the whole window (see GondMuseumViewer) and
// these show it silently to whoever comes near. In a headset, where the page can't be
// seen, they play it themselves, with sound.
import * as THREE from 'three'
import { createBoard, fit, PAPER } from '../boards'

const SCREENS = [
  { at: [0.43, 1.6, -15.37], facing: [0, 0, 1], first: 0 },
  { at: [2.41, 1.6, 11.15], facing: [-1, 0, 0], first: 2 },
]
const [WIDTH, HEIGHT] = [3.2, 1.8]
const BAR = 0.28 // metres high, with the film's name and the buttons
const RIM = 0.05
const DEEP = 0.17 // metres, back to the wall behind
const NEAR = 6.5 // metres from which a screen comes alive
const LEFT = 9 // metres; further away a film with sound stops

export async function loadStills(films, undo) {
  const loader = new THREE.TextureLoader()
  const stills = await Promise.all(films.map((f) => loader.loadAsync(f.still).catch(() => null)))
  undo(() => stills.forEach((t) => t?.dispose()))
  stills.forEach((t) => { if (t) t.colorSpace = THREE.SRGBColorSpace })
  return stills
}

/* watch(i) opens a film on the page; loud(on) says whether one plays here with sound. */
export function createFilms(stage, films, stills, { watch, loud }) {
  const { scene, undo, calm } = stage
  const picture = new THREE.PlaneGeometry(WIDTH, HEIGHT)
  const frame = new THREE.BoxGeometry(WIDTH + RIM * 2, HEIGHT + BAR + RIM * 2, DEEP).translate(0, -BAR / 2, 0.025 - DEEP / 2)
  const dark = new THREE.MeshBasicMaterial({ color: 0x0c0a08 })
  const [local, spot, inverse] = [new THREE.Ray(), new THREE.Vector3(), new THREE.Matrix4()]
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)
  let headset = false
  let hushed = false // a film is open on the page

  const screens = SCREENS.map(({ at, facing, first }) => {
    const video = document.createElement('video')
    video.playsInline = true
    video.muted = true
    video.preload = 'none'
    const texture = new THREE.VideoTexture(video)
    texture.colorSpace = THREE.SRGBColorSpace

    const back = new THREE.Mesh(frame, dark)
    back.position.set(...at)
    back.lookAt(back.position.clone().add(new THREE.Vector3(...facing)))
    const still = new THREE.Mesh(picture, new THREE.MeshBasicMaterial({ map: stills[first] }))
    still.position.z = 0.027
    const moving = new THREE.Mesh(picture, new THREE.MeshBasicMaterial({ map: texture }))
    moving.position.z = 0.029
    moving.visible = false
    back.add(still, moving)
    scene.add(back)
    back.updateMatrixWorld(true)

    const bar = createBoard(stage, {
      width: WIDTH,
      height: BAR,
      sharp: 320,
      at: back.localToWorld(new THREE.Vector3(0, -(HEIGHT + BAR) / 2, 0.028)),
      facing: new THREE.Vector3(...facing),
    })
    const screen = { i: first, back, still, moving, video, bar, near: false, sound: false }

    const drawBar = () =>
      bar.draw((g, button, w, h) => {
        const [bw, gap] = [156, 14]
        const top = 16
        const tall = h - top - 10
        const buttons = [['previous', 'Previous', {}], ['play', headset ? (screen.sound && !video.paused ? 'Pause' : 'Play') : 'Watch', { fill: '#c8200d', line: '#c8200d' }], ['next', 'Next', {}]]
        const x = w - buttons.length * (bw + gap)
        buttons.forEach(([id, label, look], n) => button(id, label, x + n * (bw + gap) + gap / 2, top, bw, tall, { size: 27, ...look }))
        const { size, lines } = fit(g, films[screen.i].short, x - 40, 36, 700)
        g.fillStyle = PAPER
        g.textAlign = 'left'
        g.textBaseline = 'middle'
        g.fillText(lines[0], 14, top + tall / 2 + size * 0.04)
      })
    screen.drawBar = drawBar

    const setSound = (on) => {
      if (screen.sound === on) return
      screen.sound = on
      video.muted = !on
      if (!on) loud(false)
    }
    const start = () => {
      const { file } = films[screen.i]
      if (video.dataset.file !== file) {
        video.dataset.file = file
        video.src = file
      }
      video.play().catch(() => {}) // asked to stop before it began
    }
    screen.show = (i) => {
      screen.i = (i + films.length) % films.length
      still.material.map = stills[screen.i]
      moving.visible = false
      if (screen.sound) loud(true)
      if (screen.near || screen.sound) start()
      else video.pause()
      drawBar()
    }
    screen.stop = () => {
      setSound(false)
      video.pause()
      screen.near = false // goes on silently, if someone is near
      drawBar()
    }
    screen.press = () => {
      if (!headset) {
        watch(screen.i)
        return
      }
      if (screen.sound && !video.paused) {
        video.pause()
        loud(false)
      } else {
        if (!screen.sound) video.currentTime = 0 // it was going silently
        screens.forEach((s) => { if (s !== screen && s.sound) s.stop() })
        setSound(true)
        loud(true)
        start()
      }
      drawBar()
    }
    const listen = (type, fn) => {
      video.addEventListener(type, fn)
      undo(() => video.removeEventListener(type, fn))
    }
    listen('playing', () => {
      moving.visible = true
      if (headset) drawBar()
    })
    listen('ended', () => screen.show(screen.i + 1))
    undo(() => {
      video.pause()
      video.removeAttribute('src')
      video.load() // lets go of the decoder; clearing src alone does not everywhere
    })
    drawBar()
    return screen
  })

  let lit = null
  return {
    /* What a ray meets on a screen, { target, distance }, or null. */
    under(ray, hit) {
      let found = null
      for (const screen of screens) {
        const on = screen.bar.under(ray, spot)
        if (on) {
          if (!on.target || (found && found.distance < on.distance)) continue
          found = { target: { type: 'film', screen, does: on.target.id, button: on.target }, distance: on.distance }
          hit.copy(spot)
          continue
        }
        local.copy(ray).applyMatrix4(inverse.copy(screen.back.matrixWorld).invert())
        if (local.direction.z >= 0 || !local.intersectPlane(plane, spot)) continue
        if (Math.abs(spot.x) > WIDTH / 2 || Math.abs(spot.y) > HEIGHT / 2) continue
        spot.applyMatrix4(screen.back.matrixWorld)
        const distance = ray.origin.distanceTo(spot)
        if (found && found.distance < distance) continue
        screen.whole ??= { type: 'film', screen, does: 'play' }
        found = { target: screen.whole, distance }
        hit.copy(spot)
      }
      return found
    },
    says: ({ screen, does }) => (does === 'play' ? `watch ${films[screen.i].short}` : `see the ${does} film`),
    light(target) {
      if (lit) lit.screen.bar.shine(null)
      lit = target
      if (lit?.button) lit.screen.bar.shine(lit.button)
    },
    choose({ screen, does }) {
      if (does === 'play') screen.press()
      else screen.show(screen.i + (does === 'next' ? 1 : -1))
      this.light(null) // the buttons have been drawn anew
    },
    /* Something else is about to be heard. */
    quiet: () => screens.forEach((s) => { if (s.sound) s.stop() }),
    /* While a film is open on the page these stand still. */
    hush: (on) => { hushed = on },
    setHeadset(on) {
      headset = on
      this.quiet()
      screens.forEach((s) => s.drawBar())
    },
    /* Every frame: only what is close enough to look at plays, and nothing by itself for
       visitors who asked for less movement. */
    move(eye) {
      for (const s of screens) {
        const far = Math.hypot(eye.x - s.back.position.x, eye.z - s.back.position.z)
        if (s.sound) {
          if (far > LEFT) s.stop()
          continue
        }
        const near = far < NEAR && !hushed && !calm
        if (near === s.near) continue
        s.near = near
        if (near) s.show(s.i)
        else s.video.pause()
      }
    },
  }
}
