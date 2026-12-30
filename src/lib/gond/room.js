// The museum's room, with its lamps, wall paintings and pedestals and the pieces on them.
//
// As in the app, all of its light was worked out beforehand: nothing here is lit while it
// is drawn. The model says for each material how bright it is and how often its picture
// repeats; what a glTF file calls the emissive picture is the light that falls there.
import * as THREE from 'three'

export const FLOOR = -0.02
const START = { x: 0, z: 0 } // somewhere that is certainly inside
const WALLS = 2.9 // metres high
const CELL = 0.05 // metres, on the ground plan
const BODY = 0.3 // metres a visitor keeps from walls and pedestals
const PEDESTAL = { half: 0.195, top: 1.19 }
const LIT = 1.55 // how much more light falls on a piece that is pointed at or looked at

/* The app's haze, mixed in linear light as Unity does it. Colours that come with the
   shapes are stored as square roots, so that the dark ones stay smooth. */
const finish = (shader) => {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying float vAway;')
    .replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_COLOR\n vColor.rgb *= vColor.rgb;\n#endif')
    .replace('#include <project_vertex>', '#include <project_vertex>\nvAway = -mvPosition.z;')
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying float vAway;')
    .replace(
      '#include <tonemapping_fragment>',
      `float thick = 0.015 * vAway;
       gl_FragColor.rgb = mix(vec3(0.6067, 0.4019, 0.2695), gl_FragColor.rgb, exp(-thick * thick));
       #include <tonemapping_fragment>`
    )
}

function paint(from, sharpness) {
  const { k, tile } = from.userData
  const m = new THREE.MeshBasicMaterial({
    name: from.name,
    map: from.map,
    vertexColors: from.vertexColors,
    side: from.side,
    transparent: from.transparent,
    depthWrite: !from.transparent,
  })
  if (tile) {
    m.map = from.map.clone() // the same picture, but it repeats differently elsewhere
    m.map.repeat.set(...tile)
  }
  if (m.map) m.map.anisotropy = sharpness
  if (from.emissiveMap) {
    m.lightMap = from.emissiveMap
    m.lightMapIntensity = Math.PI * k
  } else m.color.setScalar(k)
  m.onBeforeCompile = finish
  return m
}

/* Where a visitor can stand, worked out from the walls and the pedestals. */
function groundPlan(wall, stands) {
  const box = new THREE.Box3().setFromObject(wall)
  const [x0, z0] = [box.min.x - 1, box.min.z - 1]
  const nx = Math.ceil((box.max.x + 1 - x0) / CELL)
  const nz = Math.ceil((box.max.z + 1 - z0) / CELL)
  const cell = (x, z) => Math.floor((z - z0) / CELL) * nx + Math.floor((x - x0) / CELL)
  const solid = new Uint8Array(nx * nz) // 1 where there is wall
  const shut = new Uint8Array(nx * nz) // 1 a wall is too near, 2 a pedestal is

  const { index, attributes } = wall.geometry
  const [a, b] = [new THREE.Vector3(), new THREE.Vector3()]
  for (let i = 0; i < index.count; i += 1) {
    a.fromBufferAttribute(attributes.position, index.getX(i)).applyMatrix4(wall.matrixWorld)
    b.fromBufferAttribute(attributes.position, index.getX(i % 3 === 2 ? i - 2 : i + 1)).applyMatrix4(wall.matrixWorld)
    const steps = Math.ceil((Math.hypot(b.x - a.x, b.z - a.z) / CELL) * 2) || 1
    for (let s = 0; s <= steps; s += 1) solid[cell(a.x + ((b.x - a.x) * s) / steps, a.z + ((b.z - a.z) * s) / steps)] = 1
  }
  const reach = Math.ceil(BODY / CELL)
  const round = []
  for (let j = -reach; j <= reach; j += 1) for (let i = -reach; i <= reach; i += 1) if (i * i + j * j <= reach * reach) round.push(j * nx + i)
  solid.forEach((is, at) => is && round.forEach((d) => { shut[at + d] = 1 }))
  const room = PEDESTAL.half + BODY
  for (const [x, z] of stands) {
    for (let j = -room; j <= room; j += CELL) for (let i = -room; i <= room; i += CELL) shut[cell(x + i, z + j)] ||= 2
  }

  // only what can be reached on foot
  const open = new Uint8Array(nx * nz)
  const todo = [cell(START.x, START.z)]
  while (todo.length) {
    const at = todo.pop()
    if (open[at] || shut[at]) continue
    open[at] = 1
    todo.push(at - 1, at + 1, at - nx, at + nx)
  }

  // whether something is so anywhere on the straight line between two places
  const anywhere = (from, to, is, short = 0) => {
    const far = Math.hypot(to.x - from.x, to.z - from.z)
    for (let d = 0; d < far - short; d += CELL * 0.8) if (is(cell(from.x + ((to.x - from.x) * d) / far, from.z + ((to.z - from.z) * d) / far))) return true
    return false
  }
  return {
    floorAt: (x, z) => (open[cell(x, z)] ? FLOOR : null),
    topAt: (x, z) => (shut[cell(x, z)] === 2 ? PEDESTAL.top + 0.1 : WALLS),
    /* Whether one can walk straight from here to there. */
    clear: (from, to) => !anywhere(from, to, (at) => !open[at]),
    /* Whether a wall hides there from here; what hangs on a wall isn't hidden by it. */
    hidden: (from, to) => anywhere(from, to, (at) => solid[at], 0.25),
  }
}

export function buildRoom({ scene, renderer, undo }, model, pieces) {
  const sharpness = Math.min(8, renderer.capabilities.getMaxAnisotropy())
  const painted = new Map() // materials that several parts share
  const parts = new Map()
  model.updateMatrixWorld(true)
  model.traverse((o) => {
    if (!o.isMesh) return
    parts.set(o.name, o)
    const own = pieces.some((p) => p.key === o.name) // each piece can brighten by itself
    const from = o.material
    if (!painted.has(from.name) || own) painted.set(own ? o : from.name, paint(from, sharpness))
    o.material = painted.get(own ? o : from.name)
    if (o.name.startsWith('art')) o.renderOrder = 1
    undo(() => from.dispose())
  })
  scene.background = new THREE.Color(0x1a1714)
  scene.add(model)

  const plan = groundPlan(parts.get('wall'), pieces.map((p) => p.at))
  const boxes = new Map(
    pieces.map(({ key, at: [x, z] }) => {
      const box = new THREE.Box3().setFromObject(parts.get(key)).expandByScalar(0.03)
      box.union(new THREE.Box3(new THREE.Vector3(x - PEDESTAL.half, FLOOR, z - PEDESTAL.half), new THREE.Vector3(x + PEDESTAL.half, PEDESTAL.top, z + PEDESTAL.half)))
      return [key, box]
    })
  )
  const lamps = pieces.map(({ key }) => ({ key, material: parts.get(key).material, plain: parts.get(key).material.color.r, up: 1 }))
  return {
    ...plan,
    boxes, // what there is to point at for each piece: itself and its pedestal
    /* How far up the middle of a piece is. */
    middle: (key) => (PEDESTAL.top + boxes.get(key).max.y) / 2,
    /* Every frame: these pieces get more light than the others. */
    light(dt, ...keys) {
      for (const lamp of lamps) {
        const to = keys.includes(lamp.key) ? LIT : 1
        if (lamp.up === to) continue
        lamp.up += (to - lamp.up) * (1 - Math.exp(-9 * dt))
        if (Math.abs(to - lamp.up) < 0.005) lamp.up = to
        lamp.material.color.setScalar(lamp.plain * lamp.up)
      }
    },
  }
}
