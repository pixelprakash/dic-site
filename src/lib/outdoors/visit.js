// What a visitor does in an outdoor place: walk about, look, and go to its signs. On a
// screen they are walked to a sign, or put down in front of it, and what it says opens
// as a card; in a headset they are put down there and read the sign itself.
//
// Walking, looking and the headset's controls are in lib/walkthrough.js.
import * as THREE from 'three'
import { createControls, createVeil } from '../walkthrough'
import { createSigns } from './signs'

const FADE = 0.35 // seconds, when a visitor is put down somewhere out of reach
const GLIDE = 30 // metres; up to here they are walked there, if nothing is in the way
const [READING, LEFT] = [4, 7] // metres from a sign: close enough to read it, gone from it

/* places      the signs, see data/medakPlaces.js
   floor       see floor.js
   topAt       how high whatever stands at x, z reaches, for a thrown pointer
   hides(x, z, y) whether something is built there, as high as y, that no sign can be
               chosen through
   start       { x, z, yaw, pitch } where and which way the visitor first stands
   upright     { yaw, pitch }, or one of them, to begin with instead on a narrow screen,
               where the welcome card lies below the picture
   edge        the yaw at which, from the start, what there is to see begins on the left;
               a small window looks that much further left that the card ends there
   pace        { walkSpeed, runSpeed, throwSpeed }, metres a second
   sun         which way the sun is
   wind        { value }, for the plants */
export async function createVisit(stage, { places, floor, topAt, hides, start, upright, edge, pace, sun, wind, on }) {
  const { container, scene, camera, calm, dispose } = stage
  places.forEach(({ sign }) => floor.shut(sign.x, sign.z, 0.45, 0.45, true))
  const signs = createSigns(stage, places, floor.groundAt)
  // only for the signs' frames and the headset's hands; everything else has its light in it
  const lamp = new THREE.DirectionalLight(0xfff1dc, 2.4)
  lamp.position.copy(sun)
  scene.add(lamp, new THREE.HemisphereLight(0xe6f0ff, 0x8f8468, 1.9))
  const veil = createVeil(scene, FADE)

  // ── Going to a sign ──
  const targets = places.map((place, i) => ({ i, place }))
  let chosen = null // the target whose card is open
  let reading = false // whether the visitor has been near enough to read it
  let jump = null // where to be once it is dark
  const close = () => {
    if (!chosen) return false
    chosen = null
    on.choose(null)
    return true
  }
  // whether something is so anywhere on the straight line between two places
  const anywhere = (from, to, is) => {
    const far = Math.hypot(to.x - from.x, to.z - from.z)
    const at = (k, d) => from[k] + ((to[k] - from[k]) * d) / far
    for (let d = 0; d < far; d += 0.3) if (is(at('x', d), at('z', d), at('y', d))) return true
    return false
  }
  const noFloor = (x, z) => floor.floorAt(x, z) === null
  const choose = (target) => {
    const to = target.place.view
    if (controls.inHeadset) {
      controls.putDown(to)
      return
    }
    const from = controls.view()
    const far = Math.hypot(to.x - from.x, to.z - from.z)
    if (calm || (far < GLIDE && !anywhere(from, to, noFloor))) controls.glideTo(to, THREE.MathUtils.clamp(far / 7, 0.9, 3.6))
    else {
      jump = to
      veil.dim()
    }
    chosen = target
    reading = false
    on.choose(target.place.key)
  }

  // a sign behind a building can't be chosen through it
  const targetUnder = (ray, hit) => {
    const i = signs.under(ray, hit)
    return i === null || anywhere(ray.origin, hit, hides) ? null : targets[i]
  }

  // Before a visitor enters, what there is to see stands clear of the welcome card: beside
  // it or, on a screen held upright, above it (Place.css has the same three sizes). The
  // picture is shifted for that, not turned, or towers would lean.
  let entered = false
  let aside = 0 // how far to the right, as a part of the picture's width
  const half = (w, h) => (w <= 700 ? 0 : h <= 480 ? 220 : 270) // of what the card takes, in pixels
  const shiftPicture = (dt) => {
    const { clientWidth: w, clientHeight: h } = container
    if (!entered) aside = half(w, h) / w
    else aside = calm || aside < 0.002 ? 0 : aside * Math.exp(-dt * 4)
    if (aside) camera.setViewOffset(camera.aspect, 1, -aside * camera.aspect, 0, camera.aspect, 1)
    else camera.clearViewOffset()
  }

  const controls = createControls(stage, {
    start,
    ...pace,
    floorAt: floor.floorAt,
    topAt,
    targetUnder,
    choose,
    aimed: (t) => {
      signs.light(t ? t.i : null)
      on.aim(t ? { key: t.place.key, does: `read about ${t.place.about}` } : null)
    },
    pointAlways: true,
    session: (started) => {
      if (!started) return
      entered = true
      close()
      on.enter()
    },
    frame: (dt, now) => {
      if (!calm) wind.value = now * 1.5
      if (!entered || aside) shiftPicture(dt)
      veil.fade(dt)
      if (jump && veil.isDark) {
        controls.putDown(jump)
        jump = null
        veil.clear()
      }
      camera.getWorldPosition(controls.eye)
      signs.move(controls.eye)
      if (!chosen) return
      const { x, z } = chosen.place.sign
      const far = Math.hypot(controls.eye.x - x, controls.eye.z - z)
      if (far < READING) reading = true
      else if (reading && far > LEFT) close()
    },
  })

  const { clientWidth: w, clientHeight: h } = container
  if (w <= 700) controls.look(upright)
  else if (edge !== undefined) {
    // how far left of the picture's middle the card ends, as an angle
    const card = Math.atan(((w - 2 * half(w, h)) / h) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)))
    controls.look({ yaw: Math.max(start.yaw, edge - card) })
  }
  const canVR = await controls.begin()
  on.progress(100)

  return {
    canVR,
    stick: controls.stick,
    enter: () => {
      entered = true
      controls.enter()
      if (!controls.inHeadset) controls.glideTo({ yaw: start.yaw, pitch: start.pitch }, 1.2)
    },
    visit: (key) => choose(targets.find((t) => t.place.key === key)),
    close,
    dispose,
  }
}
