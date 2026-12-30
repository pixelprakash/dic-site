// The Gond Virtual Museum.
//
// A web rebuild of DIC's Unity/Quest app: the room, its lamps, wall paintings and film
// screens, nine brass pieces with the labels and voices that go with them, and the haze
// in the air. The light is the app's own, taken out of its pictures.
//
// Different from the app: eleven more pieces and thirteen bells from the museum's 3D files
// stand and hang where the app has nothing, and thirteen more lamps light them. The light
// and the shadows were worked out anew for that, from the way the app's lamps shine. The
// roof's open ends are closed, and there is music.
//
// Loaded on demand by GondMuseumViewer, so none of this (or three.js) is part of an
// ordinary page visit. Walking, looking and the headset's controls are in lib/walkthrough.js.
import * as THREE from 'three'
import { loadLettering } from '../boards'
import { createControls, createStage, createVeil, EYE_HEIGHT } from '../walkthrough'
import { createFilms, loadStills } from './films'
import { createLabels } from './labels'
import { buildRoom, FLOOR } from './room'
import { createSounds } from './sounds'

const MODEL = '/models/gond/museum.glb'
const MODEL_BYTES = 12.6e6 // for the progress bar when the server doesn't say
const START = { x: 0, z: 0, yaw: Math.PI, pitch: 0 } // in the middle of the hall, looking down it, as in the app
const FADE = 0.35 // seconds, when a visitor is put down somewhere out of reach
const GLIDE = 18 // metres; up to here they are walked there, if nothing is in the way
const LEFT = 3.6 // metres from a piece; further away its card closes
const CARD = 448 // pixels that a piece's card and its margin take up on the left, see .place-card
const ARM = 1.6 // metres; a headset’s visitor this close to a piece can read its label and is left where they are

export async function createGondScene({ container, pieces, bells, films, signal, on }) {
  const stage = createStage({ container, signal, fov: 70, far: 60 })
  const { undo, dispose, stopIfClosed, scene, camera, calm } = stage
  try {
    // ── Files ──
    const [gltf, stills] = await Promise.all([
      stage.loadModel(MODEL, MODEL_BYTES, on.progress),
      loadStills(films, undo),
      loadLettering(),
    ])
    stopIfClosed()

    // ── The museum ──
    const room = buildRoom(stage, gltf.scene, pieces)
    const sounds = createSounds(stage, (voice) => {
      on.speaking(voice)
      labels.refresh(state())
    })
    const state = () => ({ speaking: Boolean(sounds.said), music: sounds.music })
    const labels = createLabels(stage, room)
    const screens = createFilms(stage, films, stills, { watch: on.watch, loud: sounds.setFilm })
    scene.add(new THREE.HemisphereLight(0xffe6cc, 0x4a3a2c, 2)) // only for the headset's hands
    const veil = createVeil(scene, FADE)

    // ── What there is to choose ──
    const upright = () => container.clientWidth <= 700 && !controls.inHeadset
    // How far to stand from a piece: further back than usual where its card leaves little of
    // the picture free, above it on a screen held upright, beside it on a narrow one. A
    // headset's boards, on both sides of the piece, want at least 1.1 m.
    const further = (far) => {
      if (controls.inHeadset) return Math.max(far, 1.1)
      if (upright()) return far * 1.3
      const free = Math.max(1, container.clientWidth - CARD) / container.clientHeight
      return far * THREE.MathUtils.clamp(0.58 / free, 1, 2)
    }
    const eyes = FLOOR + EYE_HEIGHT
    const looking = (x, z, turn, far, up) => ({ x: x + Math.sin(turn) * far, z: z + Math.cos(turn) * far, yaw: turn, pitch: Math.atan2(up - eyes, far) })
    const targets = [
      ...pieces.map((piece) => ({
        type: 'piece',
        thing: piece,
        box: room.boxes.get(piece.key),
        view: () => {
          const [x, z] = piece.at
          const from = (far) => looking(x, z, THREE.MathUtils.degToRad(piece.from), far, room.middle(piece.key))
          // as far back as wanted, or as the room allows
          for (let far = further(piece.far); far > piece.far; far -= 0.1) {
            const spot = from(far)
            if (room.floorAt(spot.x, spot.z) !== null && !room.hidden(spot, { x, z })) return spot
          }
          return from(piece.far)
        },
      })),
      ...bells.flatMap((bell) =>
        bell.at.map(([x, z]) => ({
          type: 'piece',
          thing: { ...bell, at: [x, z] },
          box: new THREE.Box3(new THREE.Vector3(x - bell.wide / 2, bell.low, z - bell.wide / 2), new THREE.Vector3(x + bell.wide / 2, bell.high, z + bell.wide / 2)),
          // from whichever free side of it is nearest to the visitor
          view: () => {
            const here = controls.view()
            const spots = Array.from({ length: 24 }, (_, i) => looking(x, z, (i / 12) * Math.PI, bell.far, (bell.low + bell.high) / 2))
            const free = spots.filter((s) => room.floorAt(s.x, s.z) !== null && !room.hidden(s, { x, z }))
            return free.sort((a, b) => Math.hypot(a.x - here.x, a.z - here.z) - Math.hypot(b.x - here.x, b.z - here.z))[0] ?? here
          },
        }))
      ),
    ]
    let chosen = null // the target whose card is open
    let pointed = null // the piece being pointed at
    let jump = null // where to be once it is dark

    const leave = () => {
      if (!chosen) return false
      chosen = null
      sounds.hush()
      labels.hide()
      on.choose(null)
      return true
    }
    const close = () => {
      if (!leave()) return false
      sounds.effect('close')
      return true
    }
    const visit = (target) => {
      const { thing } = target
      const to = target.view()
      sounds.effect('choose')
      screens.quiet()
      chosen = target
      if (controls.inHeadset) {
        camera.getWorldPosition(controls.eye)
        if (Math.hypot(controls.eye.x - thing.at[0], controls.eye.z - thing.at[1]) > ARM) controls.putDown(to)
        camera.getWorldPosition(controls.eye)
      } else {
        const from = controls.view()
        const far = Math.hypot(to.x - from.x, to.z - from.z)
        if (calm || (far < GLIDE && room.clear(from, to))) controls.glideTo(to, THREE.MathUtils.clamp(far / 4.5, 0.9, 3))
        else {
          jump = to
          veil.dim()
        }
      }
      on.choose(thing)
      if (thing.voice) sounds.say(thing.voice)
      else sounds.hush()
      if (controls.inHeadset) labels.show(thing, controls.eye, state())
    }
    const talk = () => {
      if (sounds.said) sounds.hush()
      else if (chosen?.thing.voice) sounds.say(chosen.thing.voice)
    }
    const setMusic = (wanted) => {
      sounds.setMusic(wanted)
      on.music(wanted)
      labels.refresh(state())
    }
    const choose = (target) => {
      if (target.type === 'piece') visit(target)
      else if (target.type === 'film') {
        sounds.effect('choose')
        screens.choose(target)
      } else if (target.id === 'close') close()
      else if (target.id === 'music') setMusic(!sounds.music)
      else talk()
    }

    const at = new THREE.Vector3()
    const targetUnder = (ray, hit) => {
      if (controls.inHeadset) {
        const label = labels.under(ray, hit)
        if (label) return label.target ?? null
      }
      const film = screens.under(ray, hit)
      let found = film?.target ?? null
      let best = film?.distance ?? Infinity
      for (const target of targets) {
        if (!ray.intersectBox(target.box, at)) continue
        const far = ray.origin.distanceTo(at)
        if (far >= best) continue
        best = far
        found = target
        hit.copy(at)
      }
      return found && !room.hidden(ray.origin, hit) ? found : null
    }

    // While a card covers part of the picture, what it is about moves into the part that
    // is left: to the right of it or, on a screen held upright, above it (the sizes are
    // those of the cards in GondMuseumViewer.css and Place.css). The picture is shifted
    // for that, not turned.
    let entered = false
    const shift = new THREE.Vector2()
    const wantedShift = new THREE.Vector2()
    const shiftPicture = (dt) => {
      const { clientWidth: w, clientHeight: h } = container
      wantedShift.set(0, 0)
      if (!controls.inHeadset) {
        if (!entered) wantedShift.set(upright() ? 0 : (h <= 480 ? 220 : 270) / w, upright() ? 0.2 : 0)
        else if (chosen) wantedShift.set(upright() ? 0 : CARD / 2 / w, upright() ? 0.17 : 0)
      }
      if (calm || controls.inHeadset || dt === 0) shift.copy(wantedShift)
      else shift.lerp(wantedShift, 1 - Math.exp(-5 * dt))
      if (shift.distanceTo(wantedShift) < 0.001) shift.copy(wantedShift)
      if (shift.lengthSq()) camera.setViewOffset(camera.aspect, 1, -shift.x * camera.aspect, shift.y, camera.aspect, 1)
      else if (camera.view?.enabled) camera.clearViewOffset()
    }

    const controls = createControls(stage, {
      start: START,
      walkSpeed: 2.4,
      runSpeed: 4.6,
      floorAt: room.floorAt,
      topAt: room.topAt,
      targetUnder,
      choose,
      aimed: (t) => {
        pointed = t?.type === 'piece' ? t.thing.key : null
        screens.light(t?.type === 'film' ? t : null)
        labels.light(t?.type === 'button' ? t : null)
        if (!t || t.type === 'button') on.aim(null)
        else on.aim(t.type === 'film' ? { does: screens.says(t) } : { thing: t.thing, does: `see the ${t.thing.title}` })
      },
      pointAlways: true,
      teleport: () => sounds.effect('teleport'),
      session: (started) => {
        leave()
        screens.setHeadset(started)
        if (!started) return
        entered = true
        sounds.start()
        on.enter()
      },
      frame: (dt) => {
        shiftPicture(dt)
        veil.fade(dt)
        sounds.frame(dt)
        room.light(dt, pointed, chosen?.thing.key)
        if (jump && veil.isDark) {
          controls.putDown(jump)
          jump = null
          veil.clear()
        }
        camera.getWorldPosition(controls.eye)
        if (entered) screens.move(controls.eye)
        if (!chosen || jump || !controls.strayed) return
        const [x, z] = chosen.thing.at
        if (Math.hypot(controls.eye.x - x, controls.eye.z - z) > LEFT) leave()
      },
    })

    shiftPicture(0)
    const canVR = await controls.begin()
    on.progress(100)

    return {
      canVR,
      stick: controls.stick,
      enter: () => {
        entered = true
        controls.enter()
        sounds.start()
      },
      visit: (key) => visit(targets.find((t) => t.thing.key === key)),
      close,
      talk,
      setMusic,
      /* A film is open over the page, or has been closed. */
      setFilm: (open) => {
        screens.hush(open)
        sounds.setFilm(open)
      },
      dispose,
    }
  } catch (err) {
    dispose()
    throw err
  }
}
