// What the walkable 3D places on this site share: drawing, looking around, walking
// and clicking on a screen; pointing, teleporting and turning in a headset.
//
// Used by lib/ramappaScene.js, the scene.js of lib/chemistry, lib/dragonfly and
// lib/gond, and lib/outdoors.
// Loaded on demand along with them, so none of this (or three.js) is part of an
// ordinary page visit.
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { VRButton } from 'three/addons/webxr/VRButton.js'
import { XRControllerModelFactory } from 'three/addons/webxr/XRControllerModelFactory.js'

export const EYE_HEIGHT = 1.6
const LOOK_SENSITIVITY = 0.0035 // radians per pixel of drag
const PITCH_LIMIT = Math.PI / 2 - 0.05
const STEP_UP = 0.5 // metres, between neighbouring points of the floor
const STEP_DOWN = 0.7
const CLICK_MAX_MOVEMENT = 6 // px — a press that moves further is a look, not a click
const CLICK_MAX_DURATION = 400 // ms
const ARC = 48 // points in a headset pointer's line
const SLOW = 1 / 48 // seconds a frame; any longer and the picture gets fewer pixels
const FEWEST = 0.75 // pixels to a CSS pixel

const MOVE_CODES = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'])

export const smooth = (t) => t * t * (3 - 2 * t)

/* The empty stage: scene, camera, renderer and file loaders, plus the bookkeeping
   that lets dispose() take it all down again. */
export function createStage({ container, signal, fov = 72, far = 100 }) {
  const phone = window.matchMedia('(pointer: coarse)').matches
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const bin = [] // everything to undo, newest first
  const undo = (fn) => bin.unshift(fn)
  const dispose = () => bin.splice(0).forEach((fn) => fn())
  const listen = (target, type, fn, options) => {
    target.addEventListener(type, fn, options)
    undo(() => target.removeEventListener(type, fn, options))
  }
  const stopIfClosed = () => {
    if (signal.aborted) throw new DOMException('closed', 'AbortError')
  }

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(fov, container.clientWidth / container.clientHeight, 0.05, far)
  camera.rotation.order = 'YXZ'
  camera.position.y = EYE_HEIGHT
  // The visitor. On a screen the camera turns inside it; in a headset the
  // device moves the camera and walking moves this.
  const rig = new THREE.Group()
  rig.add(camera)
  scene.add(rig)

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, phone ? 1.5 : 1.75))
  renderer.setSize(container.clientWidth, container.clientHeight)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.xr.enabled = true
  renderer.xr.setReferenceSpaceType('local-floor')
  renderer.xr.setFoveation(1)
  const canvas = renderer.domElement
  canvas.classList.add('gond-viewer__canvas')
  container.appendChild(canvas)
  undo(() => {
    renderer.setAnimationLoop(null)
    renderer.xr.getSession()?.end().catch(() => {})
    renderer.dispose()
    canvas.remove()
  })
  undo(() =>
    scene.traverse((o) => {
      o.geometry?.dispose()
      if (o.isInstancedMesh) o.dispose()
      for (const m of [o.material].flat()) {
        if (!m) continue
        Object.values(m).forEach((v) => v?.isTexture && v.dispose())
        m.dispose()
      }
    })
  )

  // ── Keeping up ──
  // Where drawing takes too long, the picture gets fewer pixels, a step at a time.
  // If two steps running bring nothing, something else sets the pace (a phone that
  // saves its battery draws 30 times a second at most), and they are taken back.
  let [sum, count] = [0, 0]
  let trial = null // { ratio, mean, steps }: how it was before the steps that have yet to help
  let settled = false
  const keepUp = (dt) => {
    if (settled || dt >= 0.1) return // that long a frame means it was out of sight
    sum += dt
    count += 1
    if (count < 45) return
    const mean = sum / count
    sum = count = 0
    const ratio = renderer.getPixelRatio()
    if (trial && mean < trial.mean * 0.93) trial = null
    else if (trial && (trial.steps === 2 || ratio <= FEWEST)) {
      renderer.setPixelRatio(trial.ratio)
      settled = true
      return
    }
    if (mean < SLOW || ratio <= FEWEST) return
    trial ??= { ratio, mean, steps: 0 }
    trial.steps += 1
    renderer.setPixelRatio(Math.max(FEWEST, ratio * THREE.MathUtils.clamp(Math.sqrt(1 / 60 / mean), 0.75, 0.9)))
  }

  const ktx2 = new KTX2Loader().setTranscoderPath('/libs/basis/').detectSupport(renderer)
  undo(() => ktx2.dispose())
  const gltf = new GLTFLoader().setKTX2Loader(ktx2).setMeshoptDecoder(MeshoptDecoder)
  // `bytes` stands in for the size when the server doesn't give one
  const loadModel = (url, bytes, progress) =>
    new Promise((resolve, reject) => {
      gltf.load(url, resolve, (e) => progress(Math.min(99, Math.round((e.loaded / (e.total || bytes)) * 100))), reject)
    })

  return { container, phone, calm, undo, listen, dispose, stopIfClosed, scene, camera, rig, renderer, canvas, ktx2, loadModel, keepUp }
}

/* A black veil over the whole picture, for a change of place: dim() and clear() start
   it fading in and out over `seconds`, fade(dt) carries it on every frame. */
export function createVeil(scene, seconds) {
  const dark = { value: 0 }
  const veil = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: { dark },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', // over the whole picture, for either eye
      fragmentShader: 'uniform float dark;\nvoid main() { gl_FragColor = vec4(0.0, 0.0, 0.0, dark); }',
    })
  )
  veil.frustumCulled = false
  veil.renderOrder = 100
  veil.visible = false
  scene.add(veil)
  let closing = false
  return {
    dim: () => { closing = true },
    clear: () => { closing = false },
    get isDark() { return dark.value === 1 },
    fade(dt) {
      dark.value = THREE.MathUtils.clamp(dark.value + (closing ? dt : -dt) / seconds, 0, 1)
      veil.visible = dark.value > 0
    },
  }
}

/* Everything a visitor does with their hands and feet.

   place describes the surroundings:
     start            { x, z, yaw, pitch } where and which way the visitor first stands
     walkSpeed, runSpeed   metres a second
     turn             how far the right stick turns a headset visitor, in radians
     floorAt(x, z)    height of the floor, or null where nobody can stand
     topAt(x, z)      how high whatever stands there reaches; a thrown pointer passes over it
     throwSpeed       how hard it is thrown, in metres a second; 8.5 reaches some 8 m
     targetUnder(ray, hit)   what a ray points at (or null); sets `hit` to where
     choose(target)   a click, or the trigger let go
     aimed(target)    the thing being pointed at has changed; may be null
     frame(dt, now)   every frame, just before it is drawn
   and, for headsets, optionally:
     pointAlways      show the pointer whenever it finds something, not only while the trigger is held
     press(hand)      the trigger was pulled; return true to keep it, and release(hand) is called when it is let go
     squeeze(hand, held)     the grip button
     headset(dt)      every frame in a headset
     hand(hand, dt)   every frame, for each hand
     teleport()       the visitor is about to be moved
     session(started) a headset was put on or taken off */
export function createControls(stage, place) {
  const { container, listen, undo, stopIfClosed, scene, camera, rig, renderer, canvas } = stage
  const { floorAt, targetUnder, start, turn = Math.PI / 4, walkSpeed = 2.6, runSpeed = 5.2, throwSpeed = 8.5, aimEvery = 5 } = place
  const eye = new THREE.Vector3()
  const hit = new THREE.Vector3()
  const forward = new THREE.Vector3()
  const direction = new THREE.Vector3()

  // ── Moving ──
  let yaw = start.yaw
  let pitch = start.pitch ?? 0
  let now = 0
  let footing = 0
  let active = false // no walking behind the welcome card
  let glide = null // an eased change of view: { from, to, t, seconds }
  let strayed = false // the visitor has moved or looked elsewhere since the last glide or look

  // Moves the visitor's feet if the floor allows it; slides along what doesn't.
  const canStand = (x, z, from) => {
    const f = floorAt(x, z)
    return f !== null && f - from <= STEP_UP && from - f <= STEP_DOWN
  }
  const walk = (dx, dz) => {
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.1))
    camera.getWorldPosition(eye)
    let { x, z } = eye
    for (let i = 0; i < steps; i += 1) {
      const [sx, sz] = [dx / steps, dz / steps]
      if (canStand(x + sx, z + sz, footing)) { x += sx; z += sz } else if (canStand(x + sx, z, footing)) x += sx
      else if (canStand(x, z + sz, footing)) z += sz
      else break
      footing = floorAt(x, z)
    }
    rig.position.x += x - eye.x
    rig.position.z += z - eye.z
  }
  const placeAt = (x, z) => {
    camera.getWorldPosition(eye)
    rig.position.x += x - eye.x
    rig.position.z += z - eye.z
    footing = floorAt(x, z) ?? 0
    rig.position.y = footing
  }
  const applyLook = () => {
    camera.rotation.set(pitch, yaw, 0)
    rig.updateMatrixWorld(true)
  }
  const look = (view) => {
    glide = null
    strayed = false
    if (view.x !== undefined) placeAt(view.x, view.z)
    yaw = view.yaw ?? yaw
    pitch = view.pitch ?? pitch
    applyLook()
  }
  /* Which way the visitor faces, on a screen or in a headset. */
  const heading = () => {
    camera.getWorldDirection(forward)
    return Math.atan2(-forward.x, -forward.z)
  }
  /* Puts them down somewhere else at once, facing the way the view does. */
  const putDown = (view) => {
    if (!renderer.xr.isPresenting) {
      look(view)
      return
    }
    rig.rotation.y += view.yaw - heading()
    rig.updateMatrixWorld(true)
    placeAt(view.x, view.z)
  }
  const glideTo = (view, seconds) => {
    if (stage.calm) {
      look(view)
      return
    }
    camera.getWorldPosition(eye)
    const from = { x: eye.x, z: eye.z, yaw, pitch }
    const to = { ...from, ...view }
    to.yaw = from.yaw + Math.atan2(Math.sin(to.yaw - from.yaw), Math.cos(to.yaw - from.yaw)) // the short way round
    glide = { from, to, t: 0, seconds, moves: view.x !== undefined }
    strayed = false
  }
  const view = () => {
    camera.getWorldPosition(eye)
    return { x: eye.x, z: eye.z, yaw, pitch }
  }

  const keys = new Set()
  listen(window, 'keydown', (e) => {
    if (!active || !MOVE_CODES.has(e.code) || e.metaKey || e.ctrlKey || e.altKey) return
    // typing, or scrolling a card's text
    if (e.target.closest?.('input') || (e.code.startsWith('Arrow') && e.target.closest?.('.place-card, .place-panel'))) return
    keys.add(e.code)
    e.preventDefault()
  })
  listen(window, 'keyup', (e) => keys.delete(e.code))
  listen(window, 'blur', () => keys.clear())
  const stick = { x: 0, y: 0 } // the on-screen pad, set by WalkingPad

  // ── Looking and clicking ──
  const pointer = new THREE.Vector2()
  const aim = new THREE.Raycaster()
  const toNdc = (e) => {
    const r = canvas.getBoundingClientRect()
    return pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
  }
  let press = null
  listen(canvas, 'pointerdown', (e) => {
    if (press) return
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() }
    canvas.setPointerCapture?.(e.pointerId)
  })
  listen(canvas, 'pointermove', (e) => {
    if (e.pointerType === 'mouse') toNdc(e)
    if (press?.id !== e.pointerId) return
    yaw -= (e.clientX - press.x) * LOOK_SENSITIVITY
    pitch = THREE.MathUtils.clamp(pitch - (e.clientY - press.y) * LOOK_SENSITIVITY, -PITCH_LIMIT, PITCH_LIMIT)
    if (Math.hypot(e.clientX - press.x0, e.clientY - press.y0) > CLICK_MAX_MOVEMENT) {
      glide = null
      strayed = true
    }
    press.x = e.clientX
    press.y = e.clientY
  })
  const release = (e) => {
    if (press?.id !== e.pointerId) return
    const click = Math.hypot(e.clientX - press.x0, e.clientY - press.y0) <= CLICK_MAX_MOVEMENT && performance.now() - press.t <= CLICK_MAX_DURATION
    press = null
    if (!click || e.type === 'pointercancel') return
    aim.setFromCamera(toNdc(e), camera)
    const t = targetUnder(aim.ray, hit)
    if (t) place.choose(t)
    if (e.pointerType !== 'mouse') pointer.set(0, 0)
  }
  listen(canvas, 'pointerup', release)
  listen(canvas, 'pointercancel', release)

  let aimed = null
  const point = (t) => {
    if (t === aimed) return
    const before = aimed
    aimed = t
    canvas.classList.toggle('is-target', Boolean(t))
    place.aimed(t, before)
  }

  const screenFrame = (dt, frames) => {
    let ahead = stick.y
    let aside = stick.x
    if (keys.has('KeyW') || keys.has('ArrowUp')) ahead += 1
    if (keys.has('KeyS') || keys.has('ArrowDown')) ahead -= 1
    if (keys.has('KeyD') || keys.has('ArrowRight')) aside += 1
    if (keys.has('KeyA') || keys.has('ArrowLeft')) aside -= 1
    const push = Math.hypot(ahead, aside)
    if (active && push > 0.05) {
      glide = null
      strayed = true
      const run = keys.has('ShiftLeft') || keys.has('ShiftRight')
      const s = ((run ? runSpeed : walkSpeed) * dt) / Math.max(1, push)
      walk((-Math.sin(yaw) * ahead + Math.cos(yaw) * aside) * s, (-Math.cos(yaw) * ahead - Math.sin(yaw) * aside) * s)
    }
    if (glide) {
      glide.t = Math.min(1, glide.t + dt / glide.seconds)
      const { from, to } = glide
      const k = smooth(glide.t)
      yaw = from.yaw + (to.yaw - from.yaw) * k
      pitch = from.pitch + (to.pitch - from.pitch) * k
      if (glide.moves) placeAt(from.x + (to.x - from.x) * k, from.z + (to.z - from.z) * k)
      if (glide.t === 1) glide = null
    }
    camera.rotation.set(pitch, yaw, 0)
    if (glide) point(null) // things only sweep past
    else if (active && frames % aimEvery === 0) {
      rig.updateMatrixWorld(true)
      aim.setFromCamera(pointer, camera)
      point(targetUnder(aim.ray, hit))
    }
  }

  // ── In a headset ──
  // Point and pull the trigger to choose. A trigger pulled at the ground
  // teleports; the left stick walks and the right one turns in steps.
  const rayMaterial = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 })
  const spotMaterial = new THREE.MeshBasicMaterial({ color: 0xe0533d, transparent: true, opacity: 0.9 })
  const spotGeometry = new THREE.RingGeometry(0.2, 0.27, 40).rotateX(-Math.PI / 2)
  const modelFactory = new XRControllerModelFactory()
  const [origin, quat, at3] = [new THREE.Vector3(), new THREE.Quaternion(), new THREE.Vector3()]

  const aimHand = (hand) => {
    hand.controller.getWorldPosition(origin)
    hand.controller.getWorldQuaternion(quat)
    hand.ray.set(origin, direction.set(0, 0, -1).applyQuaternion(quat))
    const at = hand.arc.geometry.attributes.position
    hand.floor = null
    hand.target = hand.busy ? null : targetUnder(hand.ray, hand.hit)
    if (hand.target) {
      for (let i = 0; i < ARC; i += 1) {
        at3.copy(origin).lerp(hand.hit, i / (ARC - 1))
        at.setXYZ(i, at3.x, at3.y, at3.z)
      }
    } else if (hand.pressed && !hand.busy) {
      // a thrown arc, so that steps and platforms can be reached from below
      let n = 0
      for (; n < ARC; n += 1) {
        const t = n * 0.04
        at3.copy(origin).addScaledVector(direction, throwSpeed * t)
        at3.y -= 4.9 * t * t
        at.setXYZ(n, at3.x, at3.y, at3.z)
        const f = floorAt(at3.x, at3.z)
        const top = place.topAt ? place.topAt(at3.x, at3.z) : rig.position.y + 2.2
        if (f === null ? at3.y < top && n > 4 : at3.y <= f) {
          if (f !== null) {
            at3.y = f
            hand.floor = { x: at3.x, z: at3.z }
            hand.spot.position.set(at3.x, f + 0.02, at3.z)
          }
          break
        }
      }
      for (let i = n + 1; i < ARC; i += 1) at.setXYZ(i, at3.x, at3.y, at3.z)
    }
    hand.spot.visible = Boolean(hand.floor)
    hand.arc.visible = !hand.busy && (hand.pressed || Boolean(hand.target))
    at.needsUpdate = true
  }

  const hands = [0, 1].map((i) => {
    const controller = renderer.xr.getController(i)
    const grip = renderer.xr.getControllerGrip(i)
    grip.add(modelFactory.createControllerModel(grip))
    const arc = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(ARC * 3), 3)), rayMaterial)
    arc.frustumCulled = false
    arc.visible = false
    const spot = new THREE.Mesh(spotGeometry, spotMaterial)
    spot.visible = false
    rig.add(controller, grip)
    scene.add(arc, spot)
    const hand = {
      controller, grip, arc, spot,
      ray: new THREE.Ray(),
      hit: new THREE.Vector3(),
      pressed: false,
      busy: false, // the place has this hand doing something else (holding a flask, say)
      target: null,
      floor: null,
      source: null,
      pulse: (strength, ms) => hand.source?.gamepad?.hapticActuators?.[0]?.pulse?.(strength, ms),
    }
    let kept = false
    listen(controller, 'connected', (e) => { hand.source = e.data })
    listen(controller, 'disconnected', () => { hand.source = null })
    listen(controller, 'selectstart', () => {
      hand.pressed = true
      if (!place.press) return
      aimHand(hand)
      kept = place.press(hand) === true
    })
    listen(controller, 'selectend', () => {
      hand.pressed = false
      arc.visible = spot.visible = false
      if (kept) place.release(hand)
      else if (hand.target) place.choose(hand.target, hand)
      else if (hand.floor) {
        place.teleport?.()
        placeAt(hand.floor.x, hand.floor.z)
      }
      kept = false
      hand.target = hand.floor = null
    })
    listen(controller, 'squeezestart', () => place.squeeze?.(hand, true))
    listen(controller, 'squeezeend', () => place.squeeze?.(hand, false))
    return hand
  })

  let turned = false
  const headsetFrame = (dt) => {
    camera.getWorldPosition(eye)
    const under = floorAt(eye.x, eye.z)
    if (under !== null && Math.abs(under - footing) <= STEP_UP) footing = under // steps climbed on foot
    camera.getWorldDirection(forward).setY(0).normalize()
    for (const hand of hands) {
      if (hand.pressed || place.pointAlways) aimHand(hand)
      const axes = hand.source?.gamepad?.axes
      const [ax, ay] = axes?.length >= 4 ? [axes[2], axes[3]] : [0, 0]
      if (hand.source?.handedness === 'right') {
        if (Math.abs(ax) < 0.4) turned = false
        else if (!turned && Math.abs(ax) > 0.7) {
          turned = true
          const angle = -Math.sign(ax) * turn
          at3.copy(rig.position).sub(eye).applyAxisAngle(THREE.Object3D.DEFAULT_UP, angle)
          rig.position.set(eye.x + at3.x, rig.position.y, eye.z + at3.z)
          rig.rotation.y += angle
          rig.updateMatrixWorld(true)
        }
      } else if (Math.hypot(ax, ay) > 0.18) {
        const s = walkSpeed * dt
        walk((-ay * forward.x - ax * forward.z) * s, (-ay * forward.z + ax * forward.x) * s)
      }
      place.hand?.(hand, dt)
    }
    if (place.pointAlways) point((hands.find((h) => h.target) ?? hands[0]).target)
    place.headset?.(dt)
  }

  const resize = () => {
    if (renderer.xr.isPresenting || !container.clientHeight) return
    camera.aspect = container.clientWidth / container.clientHeight
    camera.updateProjectionMatrix()
    renderer.setSize(container.clientWidth, container.clientHeight)
  }
  listen(window, 'resize', resize)

  let onScreen = camera.fov // three.js leaves the headset's own angle behind
  listen(renderer.xr, 'sessionstart', () => {
    glide = null
    place.session?.(true)
    onScreen = camera.fov
    rig.rotation.y = yaw
    camera.rotation.set(0, 0, 0)
  })
  listen(renderer.xr, 'sessionend', () => {
    place.session?.(false)
    point(null)
    hands.forEach((h) => { h.arc.visible = h.spot.visible = h.pressed = h.busy = false })
    camera.getWorldPosition(eye)
    camera.getWorldDirection(forward)
    yaw = Math.atan2(-forward.x, -forward.z)
    pitch = 0
    rig.rotation.y = 0
    camera.position.set(0, EYE_HEIGHT, 0)
    camera.updateMatrixWorld(true)
    placeAt(eye.x, eye.z)
    camera.fov = onScreen
    resize()
  })

  // ── Every frame ──
  let last = performance.now()
  let frames = 0
  const tick = () => {
    const time = performance.now()
    const dt = Math.min((time - last) / 1000, 0.1)
    last = time
    now += dt
    frames += 1
    if (renderer.xr.isPresenting) headsetFrame(dt)
    else {
      if (active) stage.keepUp(dt)
      screenFrame(dt, frames)
    }
    rig.position.y += (footing - rig.position.y) * (1 - Math.exp(-12 * dt))
    place.frame(dt, now)
    renderer.render(scene, camera)
  }

  // Prepares everything drawn so far and starts the clock. Resolves to whether
  // there is a headset to offer.
  const begin = async () => {
    const canVR = await navigator.xr?.isSessionSupported('immersive-vr').catch(() => false)
    stopIfClosed()
    if (canVR) {
      const button = VRButton.createButton(renderer)
      button.classList.add('gond-viewer__vr-button')
      container.appendChild(button)
      undo(() => button.remove())
    }
    await renderer.compileAsync(scene, camera)
    stopIfClosed()
    last = performance.now()
    renderer.setAnimationLoop(tick)
    return Boolean(canVR)
  }

  rig.position.set(start.x, floorAt(start.x, start.z) ?? 0, start.z)
  footing = rig.position.y
  applyLook()

  return {
    eye,
    forward,
    hands,
    stick,
    point,
    placeAt,
    putDown,
    heading,
    look,
    glideTo,
    view,
    begin,
    tick,
    enter: () => { active = true },
    get strayed() { return strayed },
    get inHeadset() { return renderer.xr.isPresenting },
    get now() { return now },
    get pitch() { return pitch },
    get yaw() { return yaw },
    get footing() { return footing },
  }
}
