// What stands on the roof: the deck with its parapet and solar slopes, the lift,
// the painted pads and the four air taxis.
//
// Shapes, colours and places are the app's. The pictures on the surfaces and the
// lift with its steps are drawn here instead, because the app's came from bought 3D
// kits, and the taxis are the app's own model made light enough for a browser. The
// deck is at height 0, and a taxi's own zero is on the ground under its cabin.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { smooth } from '../walkthrough'

export const MIDDLE = { x: 0.28, z: 0.1 } // of the round roof, and of the lift
const EDGE = 32.3 // how far out a visitor can go: arm's length from the parapet
const LIFT = { reach: 3.15, height: 8.75 }
const STEPS = [[3.94, 0.13], [3.68, 0.26], [3.4, 0.39]] // round the lift: how far out each reaches, and its height
const CABIN = { reach: 2.5, height: 2.7, radius: 2.6 } // kept clear on the ground; and where to point at
const LAWN = 8.75 // its outer edge, where the concrete starts

// where the taxis stand (x, z, turn) and the pads they stand on
export const TAXIS = [[8.141, -23.3, 0], [25.58, 7.638, -1.5224], [-7.447, 23.182, -1.7004], [-22.501, -8.684, 1.1567]].map(([x, z, turn]) => ({ x, z, turn }))
export const PADS = [[8.99, -23.34, -0.3319], [24.1, 7.5, -1.866], [-8.6, 24.2, 2.816], [-22.677, -9.481, 1.2355]].map(([x, z, turn]) => ({ x, z, turn }))
// a pad's marking: a ring and a V, in metres from its middle
const RING = [6.11, 7.276]
const V = [[-3.9, 3.72], [-0.82, -4.56], [0.82, -4.56], [3.9, 3.72], [1.94, 3.72], [0, -2.01], [-1.94, 3.72]]
// the round white stones that lead to each
const STONES = [
  [3.59, -8.92], [4.17, -10.49], [4.86, -12.29], [5.45, -13.85], [6.04, -15.41],
  [9.5, 2.62], [11.08, 3.15], [12.91, 3.77], [14.49, 4.3], [16.07, 4.84],
  [-3.43, 9.7], [-3.99, 11.27], [-4.65, 13.08], [-5.21, 14.65], [-5.78, 16.22],
  [-8.28, -4.02], [-9.84, -4.61], [-11.64, -5.31], [-13.2, -5.9], [-14.76, -6.5],
]
const PAINT = 0.012 // above the deck

// the app's DroneDoorController: how far the door slides, seen from its taxi, and how long it takes
const SLIDE = new THREE.Vector3(1.077, 0.284, 0.518)
const SLIDE_SECONDS = 1

const out = (x, z) => Math.hypot(x - MIDDLE.x, z - MIDDLE.z)

/* The height a visitor stands at, or null where nobody can: past the parapet, in
   the lift or under a taxi. */
export function floorAt(x, z) {
  const r = out(x, z)
  if (r > EDGE || r < LIFT.reach || TAXIS.some((t) => Math.hypot(x - t.x, z - t.z) < CABIN.reach)) return null
  return STEPS.reduce((y, [reach, height]) => (r < reach ? height : y), 0)
}
export const topAt = (x, z) => (out(x, z) > EDGE ? 1.9 : out(x, z) < LIFT.reach ? LIFT.height : 6.3)

/* A band swept round the lift from one angle to another (degrees, from +x towards
   +z). `outline` is its cross section: [distance from the middle, height] pairs,
   counterclockwise. Round one way and flat the other, as turned metal is. */
function sweep(outline, from = 0, to = 360) {
  const steps = Math.max(1, Math.ceil((to - from) / 4))
  const at = (s) => {
    const a = THREE.MathUtils.degToRad(from + ((to - from) * s) / steps)
    return [Math.cos(a), Math.sin(a)]
  }
  const position = []
  const normal = []
  const index = []
  outline.forEach(([r0, y0], i) => {
    const [r1, y1] = outline[(i + 1) % outline.length]
    const length = Math.hypot(r1 - r0, y1 - y0)
    const [nr, ny] = [(y1 - y0) / length, (r0 - r1) / length]
    for (let s = 0; s <= steps; s += 1) {
      const [c, q] = at(s)
      const n = position.length / 3
      position.push(r0 * c, y0, r0 * q, r1 * c, y1, r1 * q)
      normal.push(nr * c, ny, nr * q, nr * c, ny, nr * q)
      if (s) index.push(n - 2, n - 1, n, n, n - 1, n + 1)
    }
  })
  if (to - from < 360) {
    for (const [s, way] of [[0, 1], [steps, -1]]) {
      const [c, q] = at(s)
      const n = position.length / 3
      for (const [r, y] of outline) {
        position.push(r * c, y, r * q)
        normal.push(q * way, 0, -c * way)
      }
      for (let i = 2; i < outline.length; i += 1) index.push(...(way > 0 ? [n, n + i, n + i - 1] : [n, n + i - 1, n + i]))
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3))
  g.setIndex(index)
  return g.translate(MIDDLE.x, 0, MIDDLE.z)
}
const box = (r0, r1, y0, y1) => [[r0, y0], [r1, y0], [r1, y1], [r0, y1]]

function buildLift() {
  const metal = mergeGeometries([
    sweep(box(2.7, 3.04, 0.2, 0.46)), // the rings at the foot and the top
    sweep(box(2.7, 3.04, 7.89, 8.18)),
    sweep(box(2.7, 3.04, 8.46, 8.75)),
    sweep(box(0.02, 2.75, 8.5, 8.66)), // a roof, which the app's lift hasn't got; it shows from the air
    sweep(box(2.72, 3.04, 0.46, 8.46), 58, 155), // the wall at the back
    sweep(box(2.72, 3.02, 0.46, 7.89), 240, 245), // the posts either side of the doors
    sweep(box(2.72, 3.02, 0.46, 7.89), 334, 339),
    sweep(box(2.76, 2.84, 0.46, 7.89), 289.2, 290.8), // where the doors meet
  ])
  const seams = mergeGeometries([
    ...[74, 90, 106.5, 123, 139].map((a) => sweep(box(3.03, 3.043, 0.46, 7.89), a - 0.18, a + 0.18)),
    ...[2.93, 5.41].map((y) => sweep(box(3.03, 3.043, y - 0.009, y + 0.009), 58, 155)),
  ])
  const outline = STEPS.flatMap(([reach, height], i) => [[reach, STEPS[i - 1]?.[1] ?? 0], [reach, height]])
  const lift = new THREE.Group()
  const solid = new THREE.Mesh(metal, new THREE.MeshStandardMaterial({ color: 0x7d8690, roughness: 0.42 }))
  const steps = new THREE.Mesh(sweep([[2.7, 0], ...outline, [2.7, STEPS.at(-1)[1]]]), new THREE.MeshStandardMaterial({ color: 0xc4c4c0, roughness: 0.75 }))
  solid.castShadow = solid.receiveShadow = steps.receiveShadow = true
  const floor = new THREE.Mesh(sweep(box(0.02, 2.72, 0.2, 0.4)), new THREE.MeshStandardMaterial({ color: 0xb9babb, roughness: 0.6 }))
  floor.receiveShadow = true
  const pane = new THREE.MeshStandardMaterial({ color: 0xc4ccd0, roughness: 0.06, transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide })
  const glass = new THREE.Mesh(sweep(box(2.78, 2.8, 0.46, 7.89), 155, 418), pane)
  lift.add(solid, steps, floor, glass, new THREE.Mesh(seams, new THREE.MeshStandardMaterial({ color: 0x3f454c, roughness: 0.8 })))
  return lift
}

/* Everything painted white: the rings, the Vs and the stones. */
function buildPaint() {
  const flat = (g, { x, z, turn = 0 }) => g.rotateX(-Math.PI / 2).rotateY(turn).translate(x, PAINT, z)
  const letter = new THREE.Shape(V.map(([x, y]) => new THREE.Vector2(x, y)))
  const paint = new THREE.Mesh(
    mergeGeometries([
      ...PADS.flatMap((pad) => [flat(new THREE.RingGeometry(...RING, 96), pad), flat(new THREE.ShapeGeometry(letter), pad)]),
      ...STONES.map(([x, z]) => flat(new THREE.CircleGeometry(0.595, 40), { x, z })),
    ]),
    new THREE.MeshStandardMaterial({ color: 0xe4e4e1, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })
  )
  paint.receiveShadow = true
  return paint
}

/* The deck's concrete: one small picture made to cover a 67 m circle without
   showing where it repeats, joints cut round and out from the lift, and a softer
   light where the parapet keeps the sky off. */
function finishDeck(material) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vDeck;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvDeck = (modelMatrix * vec4(position, 1.0)).xz - vec2(${MIDDLE.x}, ${MIDDLE.z});`)
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec2 vDeck;
         float joint(float away, float blur) { // 2 cm wide, fading rather than flickering in the distance
           return clamp(0.02 / blur, 0.0, 1.0) * (1.0 - smoothstep(0.0, max(blur, 0.012), away));
         }`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         float broad = texture2D(map, vMapUv * 0.13).g * 0.6 + texture2D(map, vMapUv.yx * 0.041).g * 0.4;
         diffuseColor.rgb *= 1.5 * clamp(1.0 + (broad - 0.18) * 2.6, 0.72, 1.3);
         float r = length(vDeck);
         float blur = length(fwidth(vDeck));
         float ring = abs(fract((r - ${LAWN}) / 6.1 + 0.5) - 0.5) * 6.1;
         float spoke = abs(fract(atan(vDeck.y, vDeck.x) / 6.2831853 * 24.0 + 0.5) - 0.5) / 24.0 * 6.2831853 * r;
         float joints = r > ${LAWN} + 0.05 ? max(joint(ring, blur), joint(spoke, blur)) : 0.0;
         diffuseColor.rgb *= 1.0 - 0.45 * joints;
         diffuseColor.rgb *= mix(0.72, 1.0, smoothstep(0.0, 2.4, 33.2 - r));`
      )
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular *= 0.4;') // no white glare towards the sun
  }
}

/* The building's foot disappears into the mist: further down, a surface takes on the
   very colour the sky has behind it. */
function sinkInMist(material, { sky, turn, light }) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      mist: { value: sky },
      mistLight: { value: light },
      mistTurn: { value: new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationY(turn)).transpose().premultiply(new THREE.Matrix3().set(-1, 0, 0, 0, 1, 0, 0, 0, 1)) }, // as three.js looks a sky up
    })
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPlace;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlace = (modelMatrix * vec4(position, 1.0)).xyz;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPlace;\nuniform samplerCube mist;\nuniform mat3 mistTurn;\nuniform float mistLight;')
      .replace(
        '#include <colorspace_fragment>', // the sky isn't tone mapped, so this comes after that
        `#include <colorspace_fragment>
         vec3 behind = textureCube(mist, mistTurn * (vPlace - cameraPosition)).rgb * mistLight;
         gl_FragColor.rgb = mix(linearToOutputTexel(vec4(behind, 1.0)).rgb, gl_FragColor.rgb, smoothstep(-8.6, -1.2, vPlace.y));`
      )
  }
}

/* How much of the sky each point of a taxi can see, worked out ahead of time, so
   that its hollows and the inside of its cabin are properly dim. Some light gets
   everywhere: the seats should show when a door opens. */
function shadeByHollows(material) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float _ao;\nvarying float vSky;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSky = _ao;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vSky;')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= mix(0.3, 1.0, vSky);\nreflectedLight.indirectSpecular *= smoothstep(0.0, 0.7, vSky);')
  }
}

export function buildVertiport(model, shade, mist) {
  const port = new THREE.Group()
  model.updateMatrixWorld(true)
  const homes = TAXIS.map(({ x, z, turn }) => new THREE.Matrix4().makeRotationY(turn).setPosition(x, 0, z))
  const m = new THREE.Matrix4()
  const parts = {}
  for (const mesh of [...model.children]) {
    const { name, geometry, material, matrixWorld } = mesh
    if (name.startsWith('roof_')) {
      mesh.receiveShadow = true
      mesh.castShadow = name === 'roof_wood' || name === 'roof_steps'
      for (const t of [material.map, material.normalMap]) if (t) t.anisotropy = 8
      if (name === 'roof_deck') finishDeck(material)
      if (['roof_solar', 'roof_ring', 'roof_steps'].includes(name)) sinkInMist(material, mist)
      port.add(mesh)
      continue
    }
    // four taxis from one, or sixteen rotors
    const moves = name === 'taxi_door' || name === 'taxi_rotor'
    const places = name === 'taxi_rotor' ? mesh.userData.places : [null]
    const all = new THREE.InstancedMesh(geometry, material, homes.length * places.length)
    all.castShadow = all.receiveShadow = !material.transparent
    shadeByHollows(material)
    if (!moves) homes.forEach((home, i) => all.setMatrixAt(i, m.multiplyMatrices(home, matrixWorld)))
    else all.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    parts[name] = { all, own: matrixWorld.clone(), places }
    port.add(all)
  }

  // ── Doors ──
  const { taxi_door: door, taxi_rotor: rotor } = parts
  const open = homes.map(() => 0) // 0 shut, 1 open
  const slide = new THREE.Matrix4()
  const setDoor = (i) => {
    const k = smooth(open[i])
    slide.makeTranslation(SLIDE.x * k, SLIDE.y * k, SLIDE.z * k)
    door.all.setMatrixAt(i, m.multiplyMatrices(homes[i], slide).multiply(door.own))
    door.all.instanceMatrix.needsUpdate = true
  }
  homes.forEach((_, i) => setDoor(i))

  // ── Rotors: one shape, put in the middle of each duct and turned there ──
  const hub = new THREE.Vector3(...rotor.places[0])
  const turned = new THREE.Matrix4()
  const setRotors = (i, angle) => {
    rotor.places.forEach((p, k) => {
      turned.makeRotationY(k % 2 ? -angle : angle).setPosition(...p)
      m.multiplyMatrices(homes[i], turned).multiply(slide.makeTranslation(-hub.x, -hub.y, -hub.z)).multiply(rotor.own)
      rotor.all.setMatrixAt(i * rotor.places.length + k, m)
    })
    rotor.all.instanceMatrix.needsUpdate = true
  }
  homes.forEach((_, i) => setRotors(i, i * 0.7))

  // ── The dimness under each taxi ──
  const dim = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(17, 17).rotateX(-Math.PI / 2).translate(0.615, PAINT * 2, 0.415),
    new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: shade, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    homes.length
  )
  homes.forEach((home, i) => dim.setMatrixAt(i, home))

  port.add(buildLift(), buildPaint(), dim)

  // ── Where to stand to look in at each door ──
  door.all.geometry.computeBoundingBox()
  const leaf = door.all.geometry.boundingBox.getCenter(new THREE.Vector3()).applyMatrix4(door.own)
  const stands = homes.map((home, i) => {
    const at = leaf.clone().applyMatrix4(home)
    const [dx, dz] = [at.x - TAXIS[i].x, at.z - TAXIS[i].z]
    const l = Math.hypot(dx, dz)
    const [x, z] = [TAXIS[i].x + (dx / l) * 5.2, TAXIS[i].z + (dz / l) * 5.2]
    return { x, z, yaw: Math.atan2(dx, dz), pitch: 0.12, door: at }
  })

  const spheres = TAXIS.map(({ x, z }) => new THREE.Sphere(new THREE.Vector3(x, CABIN.height, z), CABIN.radius))
  const spot = new THREE.Vector3()
  return {
    group: port,
    stands,
    /* The taxi a ray points at, as its number; `hit` is set to where. */
    under(ray, hit) {
      // the lift is in the way of what is behind it
      const [ox, oz, dx, dz] = [ray.origin.x - MIDDLE.x, ray.origin.z - MIDDLE.z, ray.direction.x, ray.direction.z]
      const flat = Math.hypot(dx, dz) || 1
      const along = -(ox * dx + oz * dz) / flat
      const blocked = along > 0 && Math.abs(ox * dz - oz * dx) / flat < LIFT.reach && ray.direction.y < 0.6 ? along : Infinity
      let found = null
      let best = Infinity
      spheres.forEach((s, i) => {
        if (!ray.intersectSphere(s, spot)) return
        const d = ray.origin.distanceTo(spot)
        if (d > best || d > blocked) return
        best = d
        found = i
        hit.copy(spot)
      })
      return found
    },
    /* Slides the doors: `wanted` is the taxi whose door should be open, or null. */
    moveDoors(wanted, dt) {
      open.forEach((v, i) => {
        const to = THREE.MathUtils.clamp(v + (i === wanted ? dt : -dt) / SLIDE_SECONDS, 0, 1)
        if (to === v) return
        open[i] = to
        setDoor(i)
      })
    },
    setRotors,
  }
}
