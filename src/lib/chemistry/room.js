// The chemistry lab's room: its furniture, the glassware and bottles that can be
// picked up, and the drawers and cupboards that open.
//
// The model (public/models/chemistry/lab.glb) holds each kind of thing once;
// lab.json says where every one of them stands.
import * as THREE from 'three'

// What the prompt calls the things that can be picked up.
const NAMES = {
  orange: 'the orange bottle',
  bottle: 'the bottle',
  canRed: 'the red can',
  canBlue: 'the blue can',
  flask: 'the flask of red liquid',
  flaskEmpty: 'the empty flask',
  jar: 'the glass jar',
  jarWater: 'the jar of red liquid',
  jarTall: 'the tall jar',
  tubeA: 'the test tube',
  tubeB: 'the test tube',
}
const TUBE = /^tube/

const REACH = 4.5 // metres, for anything that is picked up or opened
const HOLD_DISTANCE = 0.55 // in front of the eyes, on a screen
const DRAWER_TRAVEL = 0.3
const DOOR_SWING = THREE.MathUtils.degToRad(112)
const DROP = 0.6 // let go no higher than this above a surface, a thing stands on it

// Where furniture stands in the way of feet: x from, x to, z from, z to, height.
const MARGIN = 0.28
const ROOM = [-8.5, 8.5, -6.4, 6.4]
const FURNITURE = [
  [-1.11, 2.11, 1.07, 2.4, 1.1], [-1.11, 2.11, -2.7, -1.37, 1.1], [-5.33, -2.1, 1.07, 2.4, 1.1], [-5.33, -2.1, -2.7, -1.37, 1.1], // tables
  [-2.72, 1.42, 5.42, 6.43, 1.1], [-2.72, 1.42, -6.44, -5.38, 1.1], // wash tables
  [1.46, 2.81, -6.39, -5.55, 2.4], [1.46, 2.81, 5.65, 6.39, 2.4], [-6.19, -3.53, 5.98, 6.42, 2.6], // cupboards
  [-7.6, -7.19, 4.88, 6.22, 2.6], // shower
  [3.22, 4.59, 2.79, 4.05, 1.9], [6.25, 7.48, -5.74, -4.48, 1.9], // easels
  [3.92, 4.45, -4.91, -4.38, 2], // the atom bench's boxes
]

const inside = ([x0, x1, z0, z1], x, z, margin) => x > x0 - margin && x < x1 + margin && z > z0 - margin && z < z1 + margin
export const floorAt = (x, z) => (inside(ROOM, x, z, -MARGIN) && !FURNITURE.some((f) => inside(f, x, z, MARGIN)) ? 0 : null)
export const topAt = (x, z) => (inside(ROOM, x, z, 0) ? Math.max(0, ...FURNITURE.filter((f) => inside(f, x, z, 0)).map((f) => f[4])) : Infinity)

/* ── Materials ── */

// Glass: nearly clear face on, solid and faintly blue towards its edges.
function glassMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: 0xcfeef7, roughness: 0.06, metalness: 0, transparent: true, depthWrite: false })
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `float edge = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.4);
       outgoingLight = mix(outgoingLight, outgoingLight * 0.6 + vec3(0.36, 0.62, 0.68), edge * 0.6);
       diffuseColor.a = clamp(mix(0.07, 0.8, edge) + min(dot(totalSpecular, vec3(0.33)), 0.4), 0.0, 0.95);
       #include <opaque_fragment>`
    )
  }
  return m
}

// A liquid is the shape of the inside of its glass, cut off level at its surface
// however the glass is held. The far side seen through the cut stands in for the
// surface itself, as in the app.
function liquidMaterial({ pivot, level }) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { pivot: { value: pivot }, level: { value: level } },
    vertexShader: `
      attribute vec2 tilt;
      uniform vec3 pivot;
      uniform float level;
      varying float above;
      varying float edge;
      void main() {
        mat4 place = modelMatrix * instanceMatrix;
        vec4 at = place * vec4(position, 1.0);
        vec3 from = at.xyz - (place * vec4(pivot, 1.0)).xyz;
        above = from.y + dot(from.xz, tilt) - level;
        edge = 1.0 - abs(dot(normalize(mat3(place) * normal), normalize(cameraPosition - at.xyz)));
        gl_Position = projectionMatrix * viewMatrix * at;
      }`,
    fragmentShader: `
      varying float above;
      varying float edge;
      void main() {
        if (above > 0.0) discard;
        vec3 side = mix(vec3(0.42, 0.004, 0.006), vec3(0.13, 0.0, 0.004), edge * edge);
        side += vec3(0.3, 0.01, 0.01) * smoothstep(-0.006, 0.0, above);
        gl_FragColor = vec4(gl_FrontFacing ? side : vec3(0.7, 0.02, 0.02), 1.0);
        #include <colorspace_fragment>
      }`,
  })
}

// Drawn over whatever is being pointed at.
const haloMaterial = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying float edge;
      void main() {
        vec4 at = modelViewMatrix * vec4(position, 1.0);
        edge = 1.0 - abs(dot(normalize(normalMatrix * normal), normalize(-at.xyz)));
        gl_Position = projectionMatrix * at;
      }`,
    fragmentShader: `
      varying float edge;
      void main() {
        gl_FragColor = vec4(vec3(1.0), 0.16 + 0.7 * edge * edge);
      }`,
  })

function shadowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  r.addColorStop(0, 'rgba(0,0,0,0.62)')
  r.addColorStop(0.5, 'rgba(0,0,0,0.5)')
  r.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = r
  g.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(c)
}

/* model: the loaded glTF scene. data: lab.json. Adds everything to the stage and
   returns what the scene needs to point at things, pick them up and open them. */
export function furnish(stage, model, data) {
  const { scene, camera, renderer } = stage
  const IDENTITY = new THREE.Quaternion()
  const UP = THREE.Object3D.DEFAULT_UP
  const [m4, v1, v2, q1] = [new THREE.Matrix4(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Quaternion()]

  // ── The room: its light is already in its pictures, so most of it needs none ──
  const obstacles = [] // what blocks a pointer, and what things can be put down on
  const parts = {} // kind → [{ role, geometry, node }]
  const lamp = new THREE.MeshBasicMaterial()
  let solid = null
  for (const o of [...model.children]) {
    const [kind, ...rest] = o.name.split('_')
    const role = rest.join('_')
    if (kind !== 'room') {
      o.updateMatrix()
      if (role === 'solid') solid = o.material
      ;(parts[kind] ??= []).push({ role, geometry: o.geometry, node: o.matrix.clone() })
      continue
    }
    scene.add(o)
    o.updateMatrixWorld(true)
    o.matrixAutoUpdate = false
    if (role === 'lamp') o.material = lamp
    else if (role !== 'solid') {
      const { map } = o.material
      map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
      o.material = new THREE.MeshBasicMaterial({ map })
      if (/able|Almara|oard/.test(role)) obstacles.push(o)
    }
  }

  // Everything else is lit by the room itself, seen from its middle, with the
  // ceiling lamps as bright as lamps are.
  lamp.color.setScalar(7)
  const light = new THREE.PMREMGenerator(renderer)
  const surroundings = light.fromScene(scene, 0, 0.1, 40, { position: new THREE.Vector3(0, 1.7, 0) })
  light.dispose()
  lamp.color.setScalar(1)
  stage.undo(() => surroundings.dispose())
  scene.environment = surroundings.texture
  scene.environmentIntensity = 0.95

  // ── Loose things, drawers and doors: one drawing of each kind, many places ──
  const glass = glassMaterial()
  const things = []
  for (const [kind, places] of Object.entries(data.kinds)) {
    const box = new THREE.Box3()
    const meshes = parts[kind].map(({ role, geometry, node }) => {
      let material = role === 'glass' ? glass : solid
      if (role === 'liquid') {
        const { pivot, level } = data.liquids[kind]
        material = liquidMaterial({ level, pivot: new THREE.Vector3(...pivot).applyMatrix4(m4.copy(node).invert()) })
        geometry.setAttribute('tilt', new THREE.InstancedBufferAttribute(new Float32Array(places.length * 2), 2))
      }
      const mesh = new THREE.InstancedMesh(geometry, material, places.length)
      mesh.frustumCulled = false
      if (role === 'glass') mesh.renderOrder = 2
      scene.add(mesh)
      geometry.computeBoundingBox()
      box.union(geometry.boundingBox.clone().applyMatrix4(node))
      return { role, mesh, node }
    })
    places.forEach((n, index) => {
      const home = new THREE.Matrix4().set(n[0], n[3], n[6], n[9], n[1], n[4], n[7], n[10], n[2], n[5], n[8], n[11], 0, 0, 0, 1)
      const stands = box.clone().applyMatrix4(home) // its room when upright, at home
      const middle = stands.getCenter(new THREE.Vector3())
      const thing = { kind, index, meshes, box, home, middle, height: middle.y - stands.min.y, radius: Math.max(stands.max.x - stands.min.x, stands.max.z - stands.min.z) / 2, matrix: home.clone(), inverse: home.clone().invert() }
      if (NAMES[kind]) Object.assign(thing, { type: 'loose', name: NAMES[kind], at: middle.clone(), turn: new THREE.Quaternion(), hand: null, stand: { at: middle.clone(), turn: new THREE.Quaternion() }, moving: false, slosh: null })
      else {
        // Doors hang on the outer edge of their cupboard and drawers slide out
        // of their desk; both only answer from the side they open to.
        const door = kind.startsWith('door')
        const hinge = new THREE.Vector3(kind === 'doorLeft' ? -0.12 : 0.12, 1.072, 0).applyMatrix4(home)
        const front = door ? Math.sign(home.elements[14] - hinge.z) : 1
        Object.assign(thing, { type: door ? 'door' : 'drawer', name: door ? 'the cupboard' : 'the drawer', hinge, front, swing: kind === 'doorLeft' ? -DOOR_SWING : DOOR_SWING, open: false, opened: 0 })
      }
      for (const part of meshes) part.mesh.setMatrixAt(index, m4.multiplyMatrices(home, part.node))
      things.push(thing)
    })
  }
  const loose = things.filter((t) => t.type === 'loose')

  // A soft dark patch where each thing stands, so that nothing seems to float.
  const patches = loose.filter((t) => !TUBE.test(t.kind))
  const patch = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), patches.length)
  patch.frustumCulled = false
  patch.renderOrder = 1
  scene.add(patch)
  const layPatch = (t) => {
    const i = patches.indexOf(t)
    if (i < 0) return
    const size = t.moving ? 0 : t.radius * 2.9
    patch.setMatrixAt(i, m4.makeScale(size, 1, size).setPosition(t.stand.at.x, t.stand.at.y - t.height + 0.003, t.stand.at.z))
    patch.instanceMatrix.needsUpdate = true
  }
  patches.forEach(layPatch)

  // ── Pointing ──
  const halo = haloMaterial()
  const halos = [0, 1, 2].map(() => {
    const mesh = new THREE.Mesh(undefined, halo)
    mesh.matrixAutoUpdate = false
    mesh.frustumCulled = false
    mesh.renderOrder = 3
    mesh.visible = false
    scene.add(mesh)
    return mesh
  })
  let lit = null
  const highlight = (thing) => {
    lit = thing
    halos.forEach((h, i) => {
      const part = thing?.meshes[i]
      h.visible = Boolean(part) && part.role !== 'liquid'
      if (part) h.geometry = part.mesh.geometry
    })
  }

  const caster = new THREE.Raycaster()
  const local = new THREE.Ray()
  const blockedAt = (ray, far) => {
    caster.ray.copy(ray)
    caster.far = far
    return caster.intersectObjects(obstacles, false)[0]?.distance ?? Infinity
  }
  /* The nearest thing a ray meets, and how far away it is. */
  const under = (ray, hit) => {
    let target = null
    let best = REACH
    for (const t of things) {
      if (t.hand) continue
      if (t.type !== 'loose' && ray.direction.z * t.front > -0.05) continue
      local.copy(ray).applyMatrix4(t.inverse)
      if (!local.intersectBox(t.box, v1)) continue
      const d = ray.origin.distanceTo(v1.applyMatrix4(t.matrix))
      if (d < best) {
        best = d
        target = t
        hit.copy(v1)
      }
    }
    return target && { target, distance: best }
  }

  // ── Moving ──
  const draw = (t) => {
    t.inverse.copy(t.matrix).invert()
    for (const { mesh, node } of t.meshes) {
      mesh.setMatrixAt(t.index, m4.multiplyMatrices(t.matrix, node))
      mesh.instanceMatrix.needsUpdate = true
    }
  }
  const pose = (t) => {
    // its home position, turned about its middle, with the middle moved to `at`
    t.matrix.makeTranslation(-t.middle.x, -t.middle.y, -t.middle.z).multiply(t.home)
    t.matrix.premultiply(m4.makeRotationFromQuaternion(t.turn)).premultiply(m4.makeTranslation(t.at))
    draw(t)
  }

  // The liquid swings about when its glass is moved, and settles.
  const swish = (t, dt, now) => {
    const liquid = t.meshes.find((p) => p.role === 'liquid')
    if (!liquid || stage.calm) return
    const s = (t.slosh ??= { x: 0, z: 0, was: t.at.clone() })
    for (const a of ['x', 'z']) {
      s[a] += THREE.MathUtils.clamp(((t.at[a] - s.was[a]) / Math.max(dt, 0.001)) * 0.05, -0.05, 0.05)
      s[a] = THREE.MathUtils.clamp(s[a] * Math.exp(-2.35 * dt), -0.35, 0.35)
    }
    s.was.copy(t.at)
    const still = !t.moving && Math.hypot(s.x, s.z) < 0.004
    const wave = still ? 0 : Math.sin(now * 2 * Math.PI * 1.28)
    const tilt = liquid.mesh.geometry.attributes.tilt
    tilt.setXY(t.index, s.x * wave, s.z * wave)
    tilt.needsUpdate = true
    if (still) t.slosh = null
  }

  const take = (t, hand) => {
    t.hand = hand // 'eyes' on a screen; in a headset, the hand that holds it
    t.moving = true
    t.since = 0
    if (hand !== 'eyes') {
      hand.controller.getWorldQuaternion(q1)
      t.grip = q1.clone().invert().multiply(t.turn)
    }
    layPatch(t)
  }

  /* Lets go. In a headset, over a table, the thing stands there; otherwise it goes
     back to where it came from. */
  const letGo = (t) => {
    const hand = t.hand
    t.hand = null
    if (!hand) return
    t.stand = { at: t.middle.clone(), turn: IDENTITY.clone() }
    if (hand === 'eyes' || TUBE.test(t.kind)) return
    caster.ray.set(v1.copy(t.at), v2.set(0, -1, 0))
    caster.far = DROP + t.height
    const below = caster.intersectObjects(obstacles, false).find((h) => h.point.y > 0.5)
    if (!below) return
    v1.set(0, 0, 1).applyQuaternion(t.turn)
    t.stand.turn.setFromAxisAngle(UP, Math.atan2(v1.x, v1.z))
    t.stand.at.copy(below.point).setY(below.point.y + t.height)
  }

  const eye = new THREE.Vector3()
  const ahead = new THREE.Vector3()
  const move = (dt, now) => {
    for (const t of things) {
      if (t.type === 'loose') {
        if (!t.moving) {
          if (t.slosh) swish(t, dt, now)
          continue
        }
        let quick = 9
        if (t.hand === 'eyes') {
          camera.getWorldPosition(eye)
          camera.getWorldDirection(ahead)
          t.since += dt
          v1.copy(eye).addScaledVector(ahead, HOLD_DISTANCE + t.radius)
          v1.y -= 0.02
          q1.setFromAxisAngle(UP, stage.calm ? 0 : t.since * 0.6)
        } else if (t.hand) {
          t.since += dt
          quick = t.since < 0.25 ? 14 : 60 // flies to the hand, then stays in it
          t.hand.controller.getWorldPosition(v1)
          t.hand.controller.getWorldQuaternion(q1)
          v1.add(v2.set(0, 0, -0.05 - t.radius * 0.5).applyQuaternion(q1))
          q1.multiply(t.grip)
        } else {
          v1.copy(t.stand.at)
          q1.copy(t.stand.turn)
        }
        const k = 1 - Math.exp(-quick * dt)
        t.at.lerp(v1, k)
        t.turn.slerp(q1, k)
        if (!t.hand && t.at.distanceTo(v1) < 0.002) {
          t.at.copy(v1)
          t.turn.copy(q1)
          t.moving = false
          layPatch(t)
        }
        pose(t)
        swish(t, dt, now)
      } else {
        const goal = t.open ? 1 : 0
        if (t.opened === goal) continue
        t.opened = stage.calm ? goal : THREE.MathUtils.clamp(t.opened + Math.sign(goal - t.opened) * dt * (t.type === 'door' ? 1.5 : 2.4), 0, 1)
        const s = t.opened * t.opened * (3 - 2 * t.opened)
        if (t.type === 'drawer') t.matrix.makeTranslation(0, 0, s * DRAWER_TRAVEL).multiply(t.home)
        else t.matrix.makeTranslation(-t.hinge.x, 0, -t.hinge.z).multiply(t.home).premultiply(m4.makeRotationY(s * t.swing)).premultiply(m4.makeTranslation(t.hinge.x, 0, t.hinge.z))
        draw(t)
      }
    }
    if (lit) halos.forEach((h, i) => {
      const part = lit.meshes[i]
      if (part) h.matrixWorld.copy(h.matrix.copy(lit.matrix).multiply(part.node))
    })
  }

  return {
    things,
    obstacles,
    under,
    blockedAt,
    highlight,
    take,
    letGo,
    move,
    toggle: (t) => { t.open = !t.open },
  }
}
