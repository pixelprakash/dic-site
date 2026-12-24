// The Ramappa Temple experience.
//
// A web rebuild of DIC's Unity/Quest app. The models, textures, sky, ground,
// sounds and the numbers that drive the interactions (how long a gaze has to
// rest, how far a figure floats from you, how it sways) all come from that app;
// see src/data/ramappaSculptures.js for the texts. Differences from the app are
// noted where they occur. Walking, looking and the headset's controls are in
// lib/walkthrough.js.
//
// Loaded on demand by RamappaViewer, so none of this (or three.js) is part of an
// ordinary page visit.
import * as THREE from 'three'
import { createControls, createStage, EYE_HEIGHT, smooth } from './walkthrough'

const DIR = '/models/ramappa/'
const MODEL_BYTES = 28.7e6 // for the progress bar when the server doesn't say

const START = { x: -0.63, z: -33.62, yaw: Math.PI, pitch: 0.06 } // the app's XR Origin, facing the temple (+z)

// from the app's StatueGazeInteractable
const GAZE_TIME = 1.5
const GAZE_DISTANCE = 25
const COPY_DISTANCE = 2.5
const COPY_POP = 0.5
const COPY_FLOAT = 0.1
const COPY_SWAY = THREE.MathUtils.degToRad(10)

const FACING = { front: [0, -1], left: [-1, 0], right: [1, 0] } // x, z

const outBack = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2

/* The floor map: for every 12.5cm of ground, how high a visitor stands there, or
   nothing where they can't. Worked out ahead of time from the app's collision
   meshes, so stairs, doorways and pillars cost one array lookup, not a raycast
   against the temple. */
async function loadFloor(signal) {
  const res = await fetch(`${DIR}walk.bin`, { signal })
  if (!res.ok) throw new Error(`walk.bin: ${res.status}`)
  const buf = await res.arrayBuffer()
  const head = new DataView(buf)
  const nx = head.getUint16(4, true)
  const nz = head.getUint16(6, true)
  const [x0, z0, cell, unit] = [8, 12, 16, 20].map((o) => head.getFloat32(o, true))
  const runs = new Uint8Array(buf, 24)
  const cells = new Uint8Array(nx * nz)
  for (let i = 0, at = 0; i < runs.length; i += 2) {
    cells.fill(runs[i], at, at + runs[i + 1])
    at += runs[i + 1]
  }
  return (x, z) => {
    const i = Math.floor((x - x0) / cell)
    const j = Math.floor((z - z0) / cell)
    const v = i < 0 || j < 0 || i >= nx || j >= nz ? 0 : cells[j * nx + i]
    return v ? (v - 1) * unit : null
  }
}

function glowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  r.addColorStop(0, 'rgba(255,255,255,1)')
  r.addColorStop(0.12, 'rgba(255,236,190,0.95)')
  r.addColorStop(0.35, 'rgba(255,196,96,0.32)')
  r.addColorStop(1, 'rgba(255,170,60,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 128, 128)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/* The panel read inside a headset, where the page's own card can't be seen. */
async function drawPanel(texture, item, stillWanted) {
  const images = await Promise.all(
    item.photos.map(
      (src) =>
        new Promise((resolve) => {
          const img = new Image()
          img.onload = () => resolve(img)
          img.onerror = () => resolve(null)
          img.src = src
        })
    )
  )
  if (!stillWanted()) return
  const c = texture.image
  const g = c.getContext('2d')
  g.clearRect(0, 0, c.width, c.height)
  g.fillStyle = 'rgba(12,11,10,0.93)'
  g.beginPath()
  if (g.roundRect) g.roundRect(0, 0, c.width, c.height, 36)
  else g.rect(0, 0, c.width, c.height) // Safari 15
  g.fill()
  g.fillStyle = '#ffffff'
  g.textBaseline = 'top'
  g.font = '700 50px system-ui, sans-serif'
  g.fillText(item.title, 48, 42, c.width - 96)
  let x = 48
  const shown = images.filter(Boolean)
  shown.forEach((img, i) => {
    const w = 300
    const h = Math.min(390, (w * img.height) / img.width)
    g.drawImage(img, 48, 130 + i * 405, w, h)
  })
  if (shown.length) x = 392
  const width = c.width - x - 48
  const lines = (size) => {
    g.font = `400 ${size}px system-ui, sans-serif`
    const out = []
    item.text.forEach((para, i) => {
      if (i) out.push('')
      let line = ''
      for (const word of para.split(' ')) {
        const next = line ? `${line} ${word}` : word
        if (g.measureText(next).width > width && line) {
          out.push(line)
          line = word
        } else line = next
      }
      out.push(line)
    })
    return out
  }
  let size = 38
  let text = lines(size)
  while (text.length * size * 1.36 > c.height - 220 && size > 22) text = lines((size -= 1))
  g.fillStyle = 'rgba(255,255,255,0.92)'
  text.forEach((line, i) => g.fillText(line, x, 128 + i * size * 1.36))
  g.fillStyle = 'rgba(255,255,255,0.6)'
  g.font = '400 26px system-ui, sans-serif'
  g.fillText('Point here and pull the trigger to close', 48, c.height - 52)
  texture.needsUpdate = true
}

export async function createRamappaScene({ container, items, signal, on }) {
  const stage = createStage({ container, signal, far: 260 })
  const { phone, calm, undo, dispose, stopIfClosed, scene, camera, rig, renderer, ktx2 } = stage
  try {
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.shadowMap.autoUpdate = false // nothing that casts a shadow moves far: drawn once

    // ── Files ──
    const images = new THREE.TextureLoader()
    const tiled = (t, srgb = true) => {
      t.wrapS = t.wrapT = THREE.RepeatWrapping
      t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
      return t
    }
    const [gltf, floorAt, sand, turf, painted, grassMap, grassSpots, sky] = await Promise.all([
      stage.loadModel(`${DIR}ramappa.glb`, MODEL_BYTES, on.progress),
      loadFloor(signal),
      ktx2.loadAsync(`${DIR}sand.ktx2`).then((t) => tiled(t)),
      ktx2.loadAsync(`${DIR}grass.ktx2`).then((t) => tiled(t)),
      images.loadAsync(`${DIR}ground.png`),
      images.loadAsync(`${DIR}grass.webp`),
      fetch(`${DIR}grass.bin`, { signal }).then((r) => r.arrayBuffer()).then((b) => new Uint16Array(b)),
      new THREE.CubeTextureLoader().setPath(`${DIR}sky/`).loadAsync(['px.webp', 'nx.webp', 'py.webp', 'ny.webp', 'pz.webp', 'nz.webp']),
    ])
    undo(() => [sand, turf, painted, grassMap, sky].forEach((t) => t.dispose()))
    stopIfClosed()

    // ── Sky and sun, as in the app ──
    scene.background = sky
    scene.backgroundIntensity = 1.3
    scene.backgroundRotation.y = THREE.MathUtils.degToRad(314)
    scene.add(new THREE.HemisphereLight(0xe8eeff, 0xe3d3bd, 2.5))
    const sun = new THREE.DirectionalLight(0xfff3e2, 3.9)
    sun.position.set(-54, 26, -20)
    sun.target.position.set(-3, 0, -5)
    sun.castShadow = true
    sun.shadow.mapSize.setScalar(phone ? 2048 : 4096)
    Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 34, bottom: -34, near: 1, far: 130 })
    sun.shadow.normalBias = 0.06
    sun.shadow.bias = -0.0004
    undo(() => sun.dispose())
    scene.add(sun, sun.target)

    // ── Ground: 150m of sand and grass, mixed by the app's painted map ──
    const groundMaterial = new THREE.MeshLambertMaterial({ map: sand })
    groundMaterial.onBeforeCompile = (shader) => {
      shader.uniforms.turf = { value: turf }
      shader.uniforms.painted = { value: painted }
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vGround;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = (modelMatrix * vec4(position, 1.0)).xz;')
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vGround;\nuniform sampler2D turf;\nuniform sampler2D painted;')
        .replace(
          '#include <map_fragment>',
          `vec2 at = vec2(77.8 - vGround.x, vGround.y + 74.3);
           float green = clamp(texture2D(painted, at / 150.0).b, 0.0, 1.0);
           diffuseColor *= mix(texture2D(map, at / 20.0), texture2D(turf, at / 20.0), green);`
        )
    }
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(150, 150).rotateX(-Math.PI / 2), groundMaterial)
    ground.position.set(2.8, 0, 0.7)
    ground.receiveShadow = true
    scene.add(ground)

    // ── The temples ──
    const model = gltf.scene
    scene.add(model)
    model.updateMatrixWorld(true)
    const lambert = new Map()
    const bushes = []
    model.traverse((o) => {
      if (!o.isMesh) return
      if (!lambert.has(o.material)) {
        const { map, alphaTest, side } = o.material
        if (map) map.anisotropy = 4
        // leaves are cut out of flat cards; the extra coverage step softens their edges
        lambert.set(o.material, new THREE.MeshLambertMaterial({ map, alphaTest, alphaToCoverage: alphaTest > 0, side: alphaTest ? THREE.DoubleSide : side }))
        o.material.dispose()
      }
      o.material = lambert.get(o.material)
      o.castShadow = o.receiveShadow = true
      if (o.name.startsWith('wallBush')) bushes.push(o)
    })
    if (bushes.length) {
      const hedge = new THREE.InstancedMesh(bushes[0].geometry, bushes[0].material, bushes.length)
      bushes.forEach((b, i) => {
        hedge.setMatrixAt(i, b.matrixWorld)
        b.removeFromParent()
      })
      hedge.castShadow = true // but not onto itself, which left it almost black
      undo(() => hedge.dispose())
      scene.add(hedge)
    }

    // ── Grass and flowers, where the app has them ──
    grassMap.colorSpace = THREE.SRGBColorSpace
    const grassMaterial = new THREE.MeshLambertMaterial({ map: grassMap, alphaTest: 0.35, alphaToCoverage: true, side: THREE.DoubleSide })
    const wind = { value: 0 }
    grassMaterial.onBeforeCompile = (shader) => {
      shader.uniforms.wind = wind
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float wind;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           transformed.x += position.y * 0.07 * sin(wind + instanceMatrix[3].x * 0.6 + instanceMatrix[3].z * 0.4);`
        )
      // both faces of a blade take the ground's light
      shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;')
    }
    const tufts = Math.floor((grassSpots.length / 4) * (phone ? 0.35 : 1))
    const grass = [0, 1].map((kind) => {
      const blade = (turn) => {
        const p = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0).rotateY(turn)
        const uv = p.attributes.uv
        for (let i = 0; i < uv.count; i += 1) uv.setX(i, (uv.getX(i) + kind) / 2)
        p.attributes.normal.array.forEach((_, i, a) => { a[i] = i % 3 === 1 ? 1 : 0 }) // lit like the ground
        return p
      }
      const [a, b] = [blade(0), blade(Math.PI / 2)]
      const g = new THREE.BufferGeometry()
      for (const n of ['position', 'normal', 'uv']) {
        g.setAttribute(n, new THREE.BufferAttribute(new Float32Array([...a.attributes[n].array, ...b.attributes[n].array]), a.attributes[n].itemSize))
      }
      g.setIndex([...a.index.array, ...[...b.index.array].map((i) => i + 4)])
      const spots = []
      for (let i = 0; i < tufts; i += 1) if (grassSpots[i * 4 + 2] === kind && (kind === 0 || i % 5 === 0)) spots.push(i)
      const mesh = new THREE.InstancedMesh(g, grassMaterial, spots.length)
      const [healthy, dry] = kind ? [0xffffff, 0xf2e6c8] : [0x9dc07a, 0xcdb877]
      const [m, q, up, p, s, c] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(0, 1, 0), new THREE.Vector3(), new THREE.Vector3(), new THREE.Color()]
      spots.forEach((spot, i) => {
        const r = grassSpots[spot * 4 + 3] / 65535
        p.set((grassSpots[spot * 4] / 65535) * 160 - 80, 0, (grassSpots[spot * 4 + 1] / 65535) * 160 - 80)
        s.set(0.7 + r * 0.6, 0.28 + ((r * 7) % 1) * 0.4, 0.7 + r * 0.6)
        mesh.setMatrixAt(i, m.compose(p, q.setFromAxisAngle(up, r * 6.28), s))
        mesh.setColorAt(i, c.setHex(healthy).lerp(new THREE.Color(dry), (r * 13) % 1))
      })
      mesh.receiveShadow = true
      undo(() => mesh.dispose())
      scene.add(mesh)
      return mesh
    })

    // ── The Nandi, woken by the bell at its neck ──
    const nandi = model.getObjectByName('Nandi_animation')
    nandi?.traverse((o) => { if (o.isSkinnedMesh) o.frustumCulled = false })
    const mixer = new THREE.AnimationMixer(model)
    const wakes = gltf.animations[0] ? mixer.clipAction(gltf.animations[0]) : null
    wakes?.setLoop(THREE.LoopOnce)
    const bell = model.getObjectByName('bell')
    const bellRest = bell?.quaternion.clone()
    const bellSound = new Audio('/audio/ramappa/bell.m4a')
    let rung = -Infinity
    const ringBell = () => {
      rung = controls.now
      if (soundOn) {
        bellSound.currentTime = 0
        bellSound.play().catch(() => {})
      }
      if (wakes && !wakes.isRunning()) wakes.reset().play()
    }

    // ── Guiding lights: at the bell, and by the four figures over the entrance ──
    const glow = glowTexture()
    undo(() => glow.dispose())
    const lights = [[-0.97, 0.98, -28.62, 0.32], [1.57, 5.46, -15.72, 0.6], [2.97, 5.46, -15.72, 0.6], [-2.64, 5.46, -15.72, 0.6], [-4.09, 5.46, -15.72, 0.6]].map(([x, y, z, size]) => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, depthWrite: false }))
      s.position.set(x, y, z)
      s.scale.setScalar(size)
      s.userData = { y, size, reach: size > 0.5 ? 0.2 : 0.02 }
      scene.add(s)
      return s
    })

    // ── What can be chosen ──
    const outlineMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.BackSide })
    const outlineWidth = { value: 0 }
    outlineMaterial.onBeforeCompile = (shader) => {
      shader.uniforms.width = outlineWidth
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float width;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normal * width / length(modelMatrix[1].xyz);')
    }
    const targets = items.map((item) => {
      const mesh = model.getObjectByName(item.node)
      if (!mesh) return null
      const box = new THREE.Box3().setFromObject(mesh)
      const centre = box.getCenter(new THREE.Vector3())
      const outline = new THREE.Mesh(mesh.geometry, outlineMaterial)
      outline.visible = false
      mesh.add(outline)
      return { kind: 'figure', key: item.node, item, mesh, box: box.expandByScalar(0.08), centre, outline, facing: FACING[item.side], reach: item.side ? GAZE_DISTANCE : 10 }
    }).filter(Boolean)
    if (bell) {
      const box = new THREE.Box3().setFromObject(bell).expandByScalar(0.14)
      targets.push({ kind: 'bell', key: 'bell', box, centre: box.getCenter(new THREE.Vector3()), reach: 6 })
    }

    const spot = new THREE.Vector3()
    const targetUnder = (ray, hit) => {
      if (panel.visible) {
        aim.ray.copy(ray)
        const onPanel = aim.intersectObject(panel, false)[0]
        if (onPanel) {
          hit.copy(onPanel.point)
          return PANEL
        }
      }
      let found = null
      let best = Infinity
      for (const t of targets) {
        if (!ray.intersectBox(t.box, spot)) continue
        const d = ray.origin.distanceTo(spot)
        if (d > t.reach || d > best) continue
        // the figures look outwards: from behind, the temple is in the way
        if (t.facing && (ray.origin.x - t.centre.x) * t.facing[0] + (ray.origin.z - t.centre.z) * t.facing[1] < 0.6) continue
        best = d
        found = t
        hit.copy(spot)
      }
      return found
    }

    // ── A chosen figure: a full-size copy floats out to the visitor ──
    const panelCanvas = document.createElement('canvas')
    panelCanvas.width = 1280
    panelCanvas.height = 1000
    const panelTexture = new THREE.CanvasTexture(panelCanvas)
    panelTexture.colorSpace = THREE.SRGBColorSpace
    panelTexture.anisotropy = 4
    const PANEL = { kind: 'panel' }
    const aim = new THREE.Raycaster()
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.25), new THREE.MeshBasicMaterial({ map: panelTexture, transparent: true, depthTest: false }))
    panel.renderOrder = 10
    panel.visible = false
    scene.add(panel)
    undo(() => panelTexture.dispose())

    let chosen = null // { target, copy, from, to, age, leaving }
    const leaving = [] // copies on their way back

    const close = () => {
      if (!chosen) return false
      if (chosen.copy) {
        chosen.leaving = 0
        chosen.from = chosen.copy.position.clone()
        leaving.push(chosen)
      }
      chosen = null
      panel.visible = false
      on.choose(null)
      return true
    }

    const makeCopy = (target) => {
      const { mesh, facing } = target
      const position = new THREE.Vector3()
      const tilt = new THREE.Quaternion()
      const scale = new THREE.Vector3()
      mesh.matrixWorld.decompose(position, tilt, scale)
      const m = mesh.material
      const inner = new THREE.Mesh(mesh.geometry, new THREE.MeshLambertMaterial({ map: m.map, emissive: 0xffffff, emissiveMap: m.map, emissiveIntensity: 0.22 }))
      // stand it upright, front to the visitor, turning about its own middle
      inner.scale.copy(scale)
      mesh.geometry.computeBoundingBox()
      const middle = mesh.geometry.boundingBox.getCenter(new THREE.Vector3()).multiply(scale)
      inner.position.copy(middle).negate()
      const face = new THREE.Group()
      face.rotation.y = -Math.atan2(facing[0], facing[1])
      face.add(inner)
      const copy = new THREE.Group()
      copy.add(face)
      copy.userData.material = inner.material
      return copy
    }

    const clearAhead = (dirX, dirZ, want) => {
      const here = floorAt(eye.x, eye.z) ?? rig.position.y
      let d = 1.2
      while (d < want) {
        const f = floorAt(eye.x + dirX * (d + 0.4), eye.z + dirZ * (d + 0.4))
        if (f === null || f > here + 1) break
        d += 0.1
      }
      return d
    }

    const choose = (target) => {
      if (target.kind === 'panel') {
        close()
        return
      }
      if (target.kind === 'bell') {
        ringBell()
        return
      }
      if (chosen?.target === target) {
        close()
        return
      }
      close()
      camera.getWorldPosition(eye)
      camera.getWorldDirection(forward).setY(0).normalize()
      const { inHeadset } = controls
      const right = new THREE.Vector3(-forward.z, 0, forward.x)
      chosen = { target, copy: null, age: 0 }
      if (target.facing) {
        const d = clearAhead(forward.x, forward.z, COPY_DISTANCE)
        // beside the page's card on a wide screen, beside the panel in a headset
        const aside = inHeadset ? -0.45 : container.clientWidth > 900 ? 0.55 : 0
        chosen.copy = makeCopy(target)
        chosen.from = target.centre.clone()
        chosen.to = eye.clone().addScaledVector(forward, d).addScaledVector(right, aside)
        // on a phone the card has the lower half of the screen, the figure the upper
        chosen.to.y += !inHeadset && container.clientWidth <= 700 ? 0.7 : -0.1
        chosen.yaw = Math.atan2(eye.x - chosen.to.x, eye.z - chosen.to.z)
        scene.add(chosen.copy)
      }
      if (inHeadset) {
        const mine = chosen
        panel.position.copy(eye).addScaledVector(forward, 2).addScaledVector(right, target.facing ? 1.15 : 0)
        panel.lookAt(eye)
        drawPanel(panelTexture, target.item, () => chosen === mine).then(() => { panel.visible = chosen === mine })
      } else if (target.facing) controls.glideTo({ pitch: 0 }, 0.7) // level again after looking up
      on.choose(target.key)
    }
    undo(() => [chosen, ...leaving].forEach((c) => c?.copy?.userData.material.dispose()))

    // ── Moving and looking ──
    let soundOn = true
    let gazed = null
    let gazeFor = 0
    const gazeRing = new THREE.Mesh(new THREE.RingGeometry(0.02, 0.027, 48, 1, Math.PI / 2, -Math.PI * 2), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, side: THREE.DoubleSide }))
    gazeRing.position.z = -1.7
    gazeRing.renderOrder = 11
    gazeRing.visible = false
    camera.add(gazeRing)

    const direction = new THREE.Vector3()
    const gaze = new THREE.Ray()
    const controls = createControls(stage, {
      start: START,
      floorAt,
      targetUnder,
      choose,
      aimed: (t, before) => {
        if (before?.outline) before.outline.visible = false
        if (t?.outline && t.facing) t.outline.visible = true
        on.aim(t && t.key ? { key: t.key, action: t.kind === 'bell' ? 'ring the bell' : `look closer: ${t.item.title}` } : null)
      },
      teleport: () => close(),
      session: (started) => {
        close()
        if (started) on.enter()
        else gazeRing.visible = false
      },
      // touching the bell rings it
      hand: (hand) => {
        if (!bell) return
        hand.controller.getWorldPosition(direction)
        const touching = targets.at(-1).box.containsPoint(direction)
        if (touching && !hand.touching) {
          ringBell()
          hand.pulse(0.7, 120)
        }
        hand.touching = touching
      },
      // As in the app: rest your eyes on a figure, or point and pull the trigger.
      headset: (dt) => {
        gaze.set(eye, camera.getWorldDirection(direction))
        const seen = targetUnder(gaze, spot)
        const figure = seen?.kind === 'figure' ? seen : null
        if (figure !== gazed) {
          gazed = figure
          gazeFor = 0
        } else if (figure && gazeFor < GAZE_TIME) {
          gazeFor += dt
          if (gazeFor >= GAZE_TIME && chosen?.target !== figure) choose(figure)
        }
        gazeRing.visible = Boolean(gazed) && gazeFor < GAZE_TIME
        if (gazeRing.visible) gazeRing.geometry.setDrawRange(0, Math.ceil((gazeFor / GAZE_TIME) * 48) * 6)
        controls.point(gazed)
        if (chosen && eye.distanceTo(chosen.to ?? chosen.target.centre) > 9) close()
      },
      frame: (dt, now) => frame(dt, now),
    })
    const { eye, forward } = controls

    // Take the visitor to a figure and open it (used by the list of sculptures).
    const visit = (key) => {
      const t = targets.find((c) => c.key === key)
      if (!t || controls.inHeadset) return
      close()
      const [x, z] = t.item.from
      controls.look({ x, z, yaw: Math.atan2(x - t.centre.x, z - t.centre.z) })
      controls.look({ pitch: Math.atan2(t.centre.y - controls.footing - EYE_HEIGHT, Math.hypot(x - t.centre.x, z - t.centre.z)) })
      choose(t)
    }

    // ── Every frame ──
    const frame = (dt, now) => {
      if (chosen && !controls.inHeadset) {
        camera.getWorldPosition(eye)
        if (eye.distanceTo(chosen.to ?? chosen.target.centre) > (chosen.to ? 7 : 12)) close()
      }
      if (chosen?.copy) {
        const c = chosen
        c.age += dt
        const t = Math.min(1, c.age / COPY_POP)
        c.copy.position.lerpVectors(c.from, c.to, smooth(t))
        c.copy.scale.setScalar(Math.max(0.01, outBack(t)))
        if (!calm) c.copy.position.y += Math.sin(c.age * 2) * COPY_FLOAT * t
        c.copy.rotation.y = c.yaw + (calm ? 0 : Math.sin(c.age) * COPY_SWAY)
      }
      for (let i = leaving.length - 1; i >= 0; i -= 1) {
        const c = leaving[i]
        c.leaving += dt * 2.5
        const t = Math.min(1, c.leaving)
        c.copy.position.lerpVectors(c.from, c.target.centre, smooth(t))
        c.copy.scale.setScalar(Math.max(0.01, 1 - t * 0.6))
        if (t === 1) {
          c.copy.removeFromParent()
          c.copy.userData.material.dispose()
          leaving.splice(i, 1)
        }
      }

      if (!calm || !outlineWidth.value) outlineWidth.value = 0.014 + (calm ? 0 : 0.006 * Math.sin(now * 4))
      if (bell) {
        const since = now - rung
        if (since < 3) bell.quaternion.setFromAxisAngle(direction.set(0, 0, 1), Math.sin(since * 9) * 0.42 * Math.exp(-since * 1.6)).multiply(bellRest)
      }
      mixer.update(dt)
      lights.forEach((s, i) => {
        const { y, size, reach } = s.userData
        s.position.y = y + (calm ? 0 : Math.sin(now * 2 + i) * reach)
        s.scale.setScalar(size * (calm ? 1 : 0.92 + 0.08 * Math.sin(now * 3.1 + i * 2)))
      })
      if (!calm) wind.value = now * 1.7
    }

    renderer.shadowMap.needsUpdate = true
    const canVR = await controls.begin()
    on.progress(100)

    return {
      canVR,
      stick: controls.stick,
      visit,
      close,
      enter: controls.enter,
      setSound: (v) => { soundOn = v },
      dispose,
    }
  } catch (err) {
    dispose()
    throw err
  }
}
