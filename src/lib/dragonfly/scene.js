// The Dragonfly air taxi experience.
//
// A web rebuild of DIC's Unity/Quest app: a rooftop vertiport with four air taxis.
// Walk up to one and its door slides open; board it, and a minute's flight plays all
// around you, seen from a passenger's seat. The aircraft, the building, where
// everything stands and the film are the app's, and so are the rules.
//
// Different from the app: it opens from the air, because the solar roof can't be
// seen over the parapet; the sun in the sky and the sun that casts the shadows are
// now the same one; and a flight can be paused or left. vertiport.js and flight.js
// note their own.
//
// Loaded on demand by DragonflyViewer, so none of this (or three.js) is part of an
// ordinary page visit. Walking, looking and the headset's controls are in
// lib/walkthrough.js.
import * as THREE from 'three'
import { createBoard, fit, font, INK, loadLettering, PAPER, plate } from '../boards'
import { createControls, createStage, EYE_HEIGHT, smooth } from '../walkthrough'
import { createFlight } from './flight'
import { createSounds } from './sounds'
import { buildVertiport, floorAt, MIDDLE, PADS, TAXIS, topAt } from './vertiport'

const DIR = '/models/dragonfly/'
const MODEL_BYTES = 1.73e6 // for the progress bar when the server doesn't say
const START = { x: 0.74, z: -5.79, yaw: -0.42, pitch: 0.03 } // the app's StartPoint, beside the lift, facing the nearest taxi

// On a pad, a taxi's door opens; a little further out it shuts again.
const [NEAR, FAR] = [7.6, 8.6]

// The sun: which way it is (radians from +z towards +x) and how high it stands. In
// the sky's picture it is at SUN_IN_SKY, so the sky is turned to match.
const SUN = { way: 0.72, height: 0.5 }
const SUN_IN_SKY = -0.641

// The view that greets the visitor, through a longer lens than the one they walk
// with: from which way, how steeply down (radians), how much is on show (metres
// across), and how high in the picture. `clear` is what the welcome card covers, in
// pixels, at the left of the picture; on a phone held upright it is at the bottom.
// Dragonfly.css has the same three.
const AIR = {
  way: -0.95,
  wide: { lens: 42, steep: 0.27, across: 88, above: -0.06, clear: 540 },
  low: { lens: 42, steep: 0.27, across: 88, above: -0.03, clear: 440 },
  tall: { lens: 70, steep: 0.3, across: 84, above: 0.25, clear: 0 },
}
const DESCENT = 4 // seconds
const NEARBY = 0.05 // metres; nothing closer is drawn

const QUIET = 5 // seconds the controls stay up in a headset

/* What a headset's board says. */
const paintOffer = (g, button, w, h) => {
  plate(g, 0, 0, w, h, { fill: PAPER, radius: 24 })
  g.fillStyle = INK
  font(g, 74, 700)
  g.fillText('Board this air taxi?', 56, 118)
  const { size, lines } = fit(g, 'A one-minute flight over a city. Look around you as you would in the cabin.', w - 112, 44, 400, 3)
  lines.forEach((l, i) => g.fillText(l, 56, 192 + i * size * 1.35))
  const each = (w - 112 - 32) / 2
  button('board', 'Board', 56, h - 168, each, 112, { colour: PAPER, fill: '#c1200f', line: '#c1200f', size: 50 })
  button('decline', 'Not now', 56 + each + 32, h - 168, each, 112, { colour: INK, size: 50 })
}
const paintControls = (paused) => (g, button, w, h) => {
  plate(g, 0, h * 0.42, w, h * 0.58, { fill: PAPER, radius: 24 })
  const each = (w - 112 - 32) / 2
  button('pause', paused ? 'Play' : 'Pause', 56, h - 168, each, 112, { colour: INK, size: 50 })
  button('leave', 'Leave the flight', 56 + each + 32, h - 168, each, 112, { colour: INK, size: 50 })
}
const LOADING = 'Loading the flight…'
const FAILED = 'The flight couldn’t be played.'
const paintNotice = (text) => (g, button, w, h) => {
  const tall = text === LOADING ? 318 : 200
  const top = (h - tall) / 2
  plate(g, 0, top, w, tall, { fill: PAPER, radius: 24 })
  g.fillStyle = INK
  g.textAlign = 'center'
  const { size } = fit(g, text, w - 112, 58, 700)
  g.fillText(text, w / 2, top + 100 + size * 0.36)
  if (text === LOADING) button('leave', 'Leave the flight', w / 2 - 240, top + 170, 480, 112, { colour: INK, size: 50 })
}

export async function createDragonflyScene({ container, signal, on }) {
  const stage = createStage({ container, signal, far: 200 })
  const { phone, calm, undo, listen, dispose, stopIfClosed, scene, camera, rig, renderer } = stage
  try {
    renderer.toneMapping = THREE.NeutralToneMapping // keeps white aircraft from burning out in the sun
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.shadowMap.autoUpdate = false // nothing that casts a shadow moves: drawn once

    const wearable = await navigator.xr?.isSessionSupported('immersive-vr').catch(() => false)
    const [gltf, sky, light, shade, flight] = await Promise.all([
      stage.loadModel(`${DIR}vertiport.glb`, MODEL_BYTES, on.progress),
      new THREE.CubeTextureLoader().setPath(`${DIR}sky/`).loadAsync(['px.webp', 'nx.webp', 'py.webp', 'ny.webp', 'pz.webp', 'nz.webp']),
      new THREE.TextureLoader().loadAsync(`${DIR}light.webp`),
      new THREE.TextureLoader().loadAsync(`${DIR}shade.png`),
      createFlight(stage, { large: !phone || wearable, changed: (film) => showFilm(film), failed: () => trouble() }),
      loadLettering(),
    ])
    undo(() => [sky, light, shade].forEach((t) => t.dispose()))
    stopIfClosed()

    // ── Sky and sun ──
    const turn = SUN.way - SUN_IN_SKY
    scene.background = sky
    scene.backgroundRotation.y = scene.environmentRotation.y = turn
    scene.backgroundIntensity = 1.1
    // the light comes from a small picture of its own: the same sky, over a grey roof
    light.mapping = THREE.EquirectangularReflectionMapping
    light.colorSpace = THREE.SRGBColorSpace
    scene.environment = light
    scene.environmentIntensity = 1.6
    const sun = new THREE.DirectionalLight(0xffead0, 3.1)
    sun.position.setFromSphericalCoords(70, Math.PI / 2 - SUN.height, SUN.way)
    sun.castShadow = true
    sun.shadow.mapSize.setScalar(phone ? 2048 : 4096)
    Object.assign(sun.shadow.camera, { left: -37, right: 37, top: 37, bottom: -37, near: 20, far: 125 })
    sun.shadow.normalBias = 0.04
    sun.shadow.bias = -0.0003
    undo(() => sun.dispose())
    scene.add(sun)

    const port = buildVertiport(gltf.scene, shade, { sky, turn, light: scene.backgroundIntensity })
    scene.add(port.group)
    const taxis = TAXIS.map((_, i) => ({ type: 'taxi', i }))

    const sounds = createSounds(stage)
    undo(() => sounds.dispose())
    let soundOn = true

    // ── What is going on ──
    // above: the view from the air, behind the welcome card; arriving: coming down;
    // roof: walking about; boarding: fading out; flying; landing: fading out again.
    let phase = 'above'
    let since = 0 // seconds
    let near = null // the taxi whose pad the visitor is on
    let declined = false
    let aboard = null
    let descent = null
    let jump = null // where to be once it is dark
    const change = (next) => {
      phase = next
      since = 0
      on.phase(next)
    }

    // ── The headset's board ──
    const board = createBoard(stage, { width: 0.96, height: 0.56, sharp: 1000, at: new THREE.Vector3(), facing: new THREE.Vector3(0, 0, 1) })
    board.mesh.material.toneMapped = false
    board.mesh.visible = false
    const at = new THREE.Vector3()
    let quietIn = 0
    const inFront = (paint, below) => {
      camera.getWorldPosition(eye)
      camera.getWorldDirection(forward).setY(0).normalize()
      board.draw(paint)
      board.stand(at.copy(eye).addScaledVector(forward, 1.3).setY(eye.y - below), eye)
      board.mesh.visible = true
    }
    // What the page says in words has to be said on the board to somebody in a headset.
    let notice = null
    let waited = 0 // seconds, for the film
    let sorry = 0 // seconds that it still says a flight went wrong
    const notify = (text) => {
      if (text === notice) return
      notice = text
      board.raise(Boolean(text)) // seen in the dark too
      if (text) inFront(paintNotice(text), 0.1)
      else board.mesh.visible = false
    }

    // ── Offering a flight ──
    const offering = () => phase === 'roof' && near !== null && !declined
    let offered = false
    const offer = () => {
      const now = offering()
      if (now === offered) return
      offered = now
      sorry = 0
      notify(null)
      if (now) board.draw(paintOffer)
      board.mesh.visible = now && controls.inHeadset
      on.offer(now)
    }
    const decline = () => {
      declined = true
      offer()
    }

    // ── The flight ──
    let paused = false
    let waiting = false
    const showFilm = (film) => {
      if (board.mesh.visible && !notice && phase === 'flying' && film.paused !== paused) board.draw(paintControls(film.paused))
      paused = film.paused
      waiting = film.waiting
      on.film(film)
    }
    const showControls = () => {
      notify(null)
      inFront(paintControls(paused), 0.42)
      quietIn = QUIET
    }
    // Has to be called from a click or a trigger, for the film's sound.
    const boardTaxi = () => {
      if (phase !== 'roof' || near === null) return
      aboard = near
      jump = null
      change('boarding')
      Object.assign(controls.stick, { x: 0, y: 0 }) // the walking pad goes away, perhaps with a finger on it
      offer()
      flight.begin(soundOn)
      flight.dim()
      sounds.quiet(true)
      if (!controls.inHeadset && !calm) controls.glideTo({ x: TAXIS[aboard].x, z: TAXIS[aboard].z, yaw: port.stands[aboard].yaw, pitch: 0.1 }, 1.8)
    }
    const leave = () => {
      if (phase !== 'flying' && phase !== 'boarding') return false
      change('landing')
      flight.dim()
      return true
    }
    const trouble = () => {
      if (!leave()) return
      sorry = QUIET
      on.trouble()
    }

    // ── Getting about ──
    const heading = () => {
      camera.getWorldDirection(forward)
      return Math.atan2(-forward.x, -forward.z)
    }
    const putDown = (view) => {
      if (!controls.inHeadset) {
        controls.look(view)
        return
      }
      rig.rotation.y += view.yaw - heading()
      rig.updateMatrixWorld(true)
      controls.placeAt(view.x, view.z)
    }
    const goTo = (i) => {
      if (jump) return // on the way somewhere already
      const to = port.stands[i]
      declined = false
      if (controls.inHeadset) {
        controls.placeAt(to.x, to.z)
        return
      }
      const from = controls.view()
      const far = Math.hypot(to.x - from.x, to.z - from.z)
      let open = true
      for (let d = 0; d < far; d += 0.4) open &&= floorAt(from.x + ((to.x - from.x) * d) / far, from.z + ((to.z - from.z) * d) / far) !== null
      if (open || calm) controls.glideTo({ x: to.x, z: to.z, yaw: to.yaw, pitch: to.pitch }, THREE.MathUtils.clamp(far / 6, 0.8, 3.6))
      else {
        jump = to // something is in the way
        flight.dim()
      }
    }
    /* To the nearest taxi, for whoever would rather not walk. */
    const visit = () => {
      if (phase !== 'roof') return
      if (near !== null) {
        declined = false
        offer()
        return
      }
      const { x, z } = controls.view()
      const [i] = TAXIS.map((t, n) => [n, Math.hypot(t.x - x, t.z - z)]).sort((a, b) => a[1] - b[1])[0]
      goTo(i)
    }

    const targetUnder = (ray, hit) => {
      const onBoard = board.under(ray, hit)
      if (onBoard) return onBoard.target ?? null
      const i = phase === 'roof' ? port.under(ray, hit) : null
      return i === null ? null : taxis[i]
    }
    const act = { board: boardTaxi, decline, pause: flight.toggle, leave }
    const choose = (t) => {
      if (t.type === 'button') act[t.id]()
      else if (t.i === near) boardTaxi()
      else goTo(t.i)
    }

    const controls = createControls(stage, {
      start: START,
      floorAt: (x, z) => (phase === 'flying' ? null : floorAt(x, z)),
      topAt,
      targetUnder,
      choose,
      aimed: (t) => {
        board.shine(t?.type === 'button' ? t : null, 0xc1200f)
        on.aim(t?.type === 'taxi' ? { does: t.i === near ? 'board this air taxi' : 'walk to this air taxi' } : null)
      },
      pointAlways: true,
      // In flight a pull at nothing in particular brings the controls to where the
      // visitor is looking; there is no ground to teleport to.
      press: (hand) => {
        if (phase === 'roof' || hand.target) return false
        if (phase === 'flying') showControls()
        hand.busy = true
        return true
      },
      release: (hand) => { hand.busy = false },
      session: (started) => {
        if (!started) {
          notify(null)
          board.mesh.visible = false
          return
        }
        if (phase === 'above' || phase === 'arriving') arrive()
        on.enter()
        board.mesh.visible = offered
      },
      headset: (dt) => {
        waited = waiting && (phase === 'flying' || (phase === 'boarding' && flight.isDark)) ? waited + dt : 0
        if (phase === 'roof' && sorry > 0) sorry -= dt
        if (phase !== 'landing') notify(waited > 1 ? LOADING : phase === 'roof' && sorry > 0 ? FAILED : null)
        if (!board.mesh.visible || notice) return
        if (phase === 'flying') {
          quietIn = controls.hands.some((h) => h.target) ? QUIET : quietIn - dt
          board.mesh.visible = quietIn > 0
        } else if (offered) {
          // between the visitor and the taxi, wherever they stand
          const { x, z } = TAXIS[near]
          const d = Math.hypot(eye.x - x, eye.z - z)
          const k = Math.min(4.1, d - 1.1) / d
          board.stand(at.set(x + (eye.x - x) * k, eye.y - 0.2, z + (eye.z - z) * k), eye)
        }
      },
      frame: (dt, now) => frame(dt, now),
    })
    const { eye, forward } = controls
    for (const hand of controls.hands) hand.arc.renderOrder = 103 // so that the board can be pointed at in the dark

    // With nothing to walk on, the arrow keys look about.
    const turning = new Set()
    listen(window, 'keydown', (e) => { if (phase === 'flying' && e.code.startsWith('Arrow')) turning.add(e.code) })
    listen(window, 'keyup', (e) => turning.delete(e.code))
    listen(window, 'blur', () => turning.clear())

    // ── From the air ──
    const { fov } = camera
    const airView = (t) => {
      const { clientWidth: w, clientHeight: h } = container
      const { lens, steep, across, above, clear } = AIR[w <= 700 ? 'tall' : h <= 480 ? 'low' : 'wide']
      const half = Math.tan(THREE.MathUtils.degToRad(lens / 2))
      const away = THREE.MathUtils.clamp((across * h) / (2 * half * Math.max(w - clear, w * 0.45)), 75, 140)
      const way = AIR.way + (calm ? 0 : 0.2 * Math.sin(t * 0.09))
      const flat = Math.cos(steep) * away
      return {
        x: MIDDLE.x + Math.sin(way) * flat,
        y: Math.sin(steep) * away,
        z: MIDDLE.z + Math.cos(way) * flat,
        yaw: way + Math.atan((clear / h) * half),
        pitch: -steep - above,
        lens,
      }
    }
    const setLens = (angle, nearest) => {
      camera.fov = angle
      camera.near = nearest
      camera.updateProjectionMatrix()
    }
    const hover = ({ x, y, z, yaw, pitch, lens }) => {
      rig.position.set(x, y - EYE_HEIGHT, z)
      camera.rotation.set(pitch, yaw, 0)
      setLens(lens, (NEARBY * y) / EYE_HEIGHT) // from high up, depth is measured more finely this way
    }

    const arrive = () => {
      setLens(fov, NEARBY)
      controls.look(START)
      controls.enter()
      change('roof')
    }

    // ── Every frame ──
    let spun = 0
    const frame = (dt, now) => {
      since += dt
      flight.fade(dt)
      if (phase === 'above') hover(airView(now))
      else if (phase === 'arriving') {
        // over the roof first and down last, which clears the lift
        const t = Math.min(1, since / DESCENT)
        const [along, down] = [smooth(Math.min(1, t * 1.4)), smooth(t)]
        const mix = (a, b, k) => a + (b - a) * k
        hover({
          x: mix(descent.x, START.x, along),
          y: mix(descent.y, EYE_HEIGHT, down),
          z: mix(descent.z, START.z, along),
          yaw: mix(descent.yaw, START.yaw, along),
          pitch: mix(descent.pitch, START.pitch, down),
          lens: mix(descent.lens, fov, down),
        })
        if (t === 1) arrive()
      } else if (phase === 'roof') {
        if (jump && flight.isDark) {
          putDown(jump)
          jump = null
          flight.clear()
        }
        camera.getWorldPosition(eye)
        const pad = PADS.findIndex((p, i) => Math.hypot(p.x - eye.x, p.z - eye.z) < (i === near ? FAR : NEAR))
        if ((pad < 0 ? null : pad) !== near) {
          near = pad < 0 ? null : pad
          declined = false
          sounds.door(near !== null)
          if (near !== null) flight.load() // a head start, while they make up their mind
        }
        offer()
      } else if (phase === 'boarding') {
        spun += dt * Math.min(24, since * 18)
        if (!calm) port.setRotors(aboard, spun)
        if (flight.isDark) port.group.visible = false
        if (flight.isDark && flight.running) {
          change('flying')
          scene.background = null
          if (!controls.inHeadset) controls.look({ pitch: -0.05 })
          flight.show(controls.inHeadset ? heading() : controls.yaw)
          flight.clear()
          if (controls.inHeadset) showControls()
        }
      } else if (phase === 'flying') {
        if (turning.size && !controls.inHeadset) {
          const push = (a, b) => (turning.has(a) ? 1 : 0) - (turning.has(b) ? 1 : 0)
          const limit = Math.PI / 2 - 0.05
          controls.look({
            yaw: controls.yaw + push('ArrowLeft', 'ArrowRight') * dt * 1.2,
            pitch: THREE.MathUtils.clamp(controls.pitch + push('ArrowUp', 'ArrowDown') * dt, -limit, limit),
          })
        }
        flight.follow(camera, controls.inHeadset)
        if (flight.over) leave()
      } else if (phase === 'landing') {
        flight.follow(camera, controls.inHeadset)
        if (flight.isDark) {
          flight.end()
          port.group.visible = true
          scene.background = sky
          notify(null)
          board.mesh.visible = false
          near = aboard = null
          change('roof')
          putDown(START)
          sounds.quiet(false)
          flight.clear()
        }
      }
      port.moveDoors(phase === 'boarding' ? aboard : near, dt)
    }

    renderer.shadowMap.needsUpdate = true
    listen(renderer.domElement, 'webglcontextrestored', () => { renderer.shadowMap.needsUpdate = true })
    const canVR = await controls.begin()
    on.progress(100)

    return {
      canVR,
      stick: controls.stick,
      enter: () => {
        sounds.begin()
        if (phase !== 'above') return
        if (calm) arrive()
        else {
          descent = airView(controls.now)
          change('arriving')
        }
      },
      visit,
      board: boardTaxi,
      decline,
      pause: flight.toggle,
      leave,
      /* Closes the topmost open thing; says whether there was one. */
      back: () => {
        if (leave() || phase === 'landing') return true
        if (!offered) return false
        decline()
        return true
      },
      setSound: (v) => {
        soundOn = v
        flight.setSound(v)
        sounds.setOn(v)
      },
      dispose,
    }
  } catch (err) {
    dispose()
    throw err
  }
}
