// The Medak Cathedral experience.
//
// A web rebuild of DIC's Unity/Quest app: a walk up the garden path to the cathedral at
// Medak and all the way round it. The church is the app's photo scan, made about a tenth
// as heavy for the web, and visitors start and may walk where they do in the app.
//
// Different from the app: holes that the scan had in porches, roofs and pillars are
// closed. The garden, the path, the steps and the walls round the court are drawn anew,
// because the app's come from kits that can't be passed on over the web; so is the sky.
// And there are signs to read (see signs.js), which the app has not.
//
// Loaded on demand by MedakViewer, so none of this (or three.js) is part of an ordinary
// page visit. Walking, looking and the headset's controls are in lib/walkthrough.js.
import * as THREE from 'three'
import { loadLettering } from '../boards'
import { createControls, createStage, createVeil } from '../walkthrough'
import { buildScenery, DIR, loadFloor, SUN } from './scenery'
import { createSigns } from './signs'

const MODEL_BYTES = 6.7e6 // for the progress bar when the server doesn't say
const START = { x: 0, z: -42, yaw: Math.PI, pitch: 0.2 } // on the path, facing the church, as in the app

const FADE = 0.35 // seconds, when a visitor is put down somewhere out of reach
const GLIDE = 30 // metres; up to here they are walked there, if nothing is in the way
const [READING, LEFT] = [4, 7] // metres from a sign: close enough to read it, gone from it

export async function createMedakScene({ container, places, signal, on }) {
  const stage = createStage({ container, signal, fov: 68, far: 900 })
  const { undo, dispose, stopIfClosed, scene, camera, ktx2, calm } = stage
  try {
    camera.near = 0.1 // nothing comes closer, and far things are told apart better
    camera.updateProjectionMatrix()

    // ── Files ──
    const images = new THREE.TextureLoader()
    const [gltf, floor, light, plants, meadow, tint, sky] = await Promise.all([
      stage.loadModel(`${DIR}medak.glb`, MODEL_BYTES, on.progress),
      loadFloor(places, signal),
      ktx2.loadAsync(`${DIR}light.ktx2`),
      ktx2.loadAsync(`${DIR}plants.ktx2`),
      ktx2.loadAsync(`${DIR}meadow.ktx2`),
      images.loadAsync(`${DIR}tint.webp`),
      new THREE.CubeTextureLoader().setPath(`${DIR}sky/`).loadAsync(['px.webp', 'nx.webp', 'py.webp', 'ny.webp', 'pz.webp', 'nz.webp']),
      loadLettering(),
    ])
    for (const t of [light, plants, meadow, tint]) {
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = 4
    }
    meadow.wrapS = meadow.wrapT = THREE.RepeatWrapping
    tint.flipY = false // it goes with the model's own pictures
    undo(() => [light, plants, meadow, tint, sky].forEach((t) => t.dispose()))
    stopIfClosed()

    // ── The place ──
    const { wind } = buildScenery(stage, gltf.scene, { light, plants, meadow, tint, sky }, floor)
    const signs = createSigns(stage, places, floor.groundAt)
    // only for the signs' frames and the headset's hands; everything else has its light in it
    const sun = new THREE.DirectionalLight(0xfff1dc, 2.4)
    sun.position.copy(SUN)
    scene.add(sun, new THREE.HemisphereLight(0xe6f0ff, 0x8f8468, 1.9))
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
      for (let d = 0; d < far; d += 0.3) if (is(from.x + ((to.x - from.x) * d) / far, from.z + ((to.z - from.z) * d) / far)) return true
      return false
    }
    const noFloor = (x, z) => floor.floorAt(x, z) === null
    const church = (x, z) => floor.topAt(x, z) > 20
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

    // a sign behind the church can't be chosen through it
    const targetUnder = (ray, hit) => {
      const i = signs.under(ray, hit)
      return i === null || anywhere(ray.origin, hit, church) ? null : targets[i]
    }

    // Before a visitor enters, the church stands clear of the welcome card: beside it or,
    // on a screen held upright, above it (Place.css has the same three sizes). The picture
    // is shifted for that, not turned, or the tower would lean.
    let entered = false
    let aside = 0 // how far to the right, as a part of the picture's width
    const shiftPicture = (dt) => {
      const { clientWidth: w, clientHeight: h } = container
      if (!entered) aside = w <= 700 ? 0 : (h <= 480 ? 220 : 270) / w
      else aside = calm || aside < 0.002 ? 0 : aside * Math.exp(-dt * 4)
      if (aside) camera.setViewOffset(camera.aspect, 1, -aside * camera.aspect, 0, camera.aspect, 1)
      else camera.clearViewOffset()
    }

    const controls = createControls(stage, {
      start: START,
      walkSpeed: 3.2,
      runSpeed: 8, // it is a long way round
      throwSpeed: 11,
      floorAt: floor.floorAt,
      topAt: floor.topAt,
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

    if (container.clientWidth <= 700) controls.look({ pitch: 0.125 }) // all of the tower above the card
    const canVR = await controls.begin()
    on.progress(100)

    return {
      canVR,
      stick: controls.stick,
      enter: () => {
        entered = true
        controls.enter()
        if (!controls.inHeadset) controls.glideTo({ pitch: START.pitch }, 1.2)
      },
      visit: (key) => choose(targets.find((t) => t.place.key === key)),
      close,
      dispose,
    }
  } catch (err) {
    dispose()
    throw err
  }
}
