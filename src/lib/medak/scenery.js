// The church, its court, the garden and the land around, put together for drawing.
//
// Nothing here is lit by a lamp. The church's pictures were taken in daylight and are
// shown as they are; the light on the ground, with the shadows of the church and of
// every tree, was worked out ahead of time and is a picture too (light.ktx2, seen from
// above); and the plants take what that picture says where they stand.
import * as THREE from 'three'
import { AVENUE, COURT, GOLDEN, HEDGES, meadowAt, SHRUBS, sow, THICK, WOODS } from './garden'
import { block, broad, BROAD_TRUNK, column, COLUMN_TRUNK, hedge, shrub, SHRUB_CORE, tuft, turned } from './plants'

export const DIR = '/models/medak/'
export const SUN = new THREE.Vector3(-0.319, 0.767, -0.558).normalize() // where the shadows and the sky have it
const HAZE = new THREE.Color(0.8, 0.885, 0.965)
const LIT = { x: -72, z: -152, width: 144, depth: 262.125 } // what light.ktx2 covers, in metres

/* The floor map: for every 25 cm, how high the ground is there, or nothing where
   there is only meadow or wall. Worked out ahead of time from the models. */
export async function loadFloor(places, signal) {
  const res = await fetch(`${DIR}walk.bin`, { signal })
  if (!res.ok) throw new Error(`walk.bin: ${res.status}`)
  const buf = await res.arrayBuffer()
  const head = new DataView(buf)
  const [nx, nz] = [4, 6].map((o) => head.getUint16(o, true))
  const [x0, z0, cell, unit] = [8, 12, 16, 20].map((o) => head.getFloat32(o, true))
  const runs = new Uint8Array(buf, 24)
  const cells = new Uint8Array(nx * nz)
  for (let i = 0, at = 0; i < runs.length; i += 2) {
    cells.fill(runs[i], at, at + runs[i + 1])
    at += runs[i + 1]
  }
  const at = (x, z) => {
    const i = Math.floor((x - x0) / cell)
    const j = Math.floor((z - z0) / cell)
    return i < 0 || j < 0 || i >= nx || j >= nz ? -1 : j * nx + i
  }
  const groundAt = (x, z) => {
    const v = cells[at(x, z)]
    return v ? (v - 1) * unit : null
  }
  // nobody walks through a shrub or a sign
  const open = cells.slice()
  const shut = (x, z, halfX, halfZ, round) => {
    for (let a = -halfX; a <= halfX; a += cell / 2)
      for (let b = -halfZ; b <= halfZ; b += cell / 2) if (!round || Math.hypot(a, b) <= halfX) open[at(x + a, z + b)] = 0
  }
  THICK.forEach(([x, z, r]) => shut(x, z, r + 0.2, r + 0.2, true))
  SHRUBS.low.forEach(({ x, z }) => shut(x, z, 1.6, 1.2))
  SHRUBS.golden.forEach(({ x, z }) => shut(x, z, GOLDEN.wide / 2 + 0.25, GOLDEN.long / 2 + 0.1))
  places.forEach(({ sign }) => shut(sign.x, sign.z, 0.45, 0.45, true))
  return {
    groundAt, // of everything that is there to walk on, shrubs or no shrubs
    floorAt: (x, z) => (open[at(x, z)] ? groundAt(x, z) : null),
    // a thrown pointer passes over plants, but not over the church
    topAt: (x, z) => (groundAt(x, z) ?? (Math.abs(x) < 24 && z > 12 && z < 91 ? 60 : 0)) + 1.4,
  }
}

/* ── Materials ── */
const LIGHT = `
uniform sampler2D light;
vec3 lightAt(vec2 at) {
  vec2 p = (at - vec2(${LIT.x.toFixed(1)}, ${LIT.z.toFixed(1)})) / vec2(${LIT.width.toFixed(1)}, ${LIT.depth.toFixed(3)});
  vec2 rim = smoothstep(vec2(0.0), vec2(0.03, 0.02), p) * smoothstep(vec2(0.0), vec2(0.03, 0.02), 1.0 - p);
  return mix(vec3(0.99), texture2D(light, clamp(p, 0.002, 0.998)).rgb * 1.02, rim.x * rim.y);
}`
const SUNNY = `const vec3 SUN = vec3(${SUN.toArray().map((n) => n.toFixed(4)).join(', ')});\n`

/* `key` tells programs apart that come out of the same function. */
function patch(material, key, change) {
  material.onBeforeCompile = change
  material.customProgramCacheKey = () => `medak ${key}`
  return material
}

/* Stone close to: the pictures of the church have a pixel every 2 cm, so near by a fine
   grain is laid over them, from the side that a wall faces most. What was never in the
   pictures (seen through a crack, or on a flat roof) gets courses of its own. */
const GRAIN = `
uniform sampler2D grain;
varying vec3 vPlace;
vec2 flatOn() {
  vec3 n = abs(normalize(cross(dFdx(vPlace), dFdy(vPlace))));
  return n.y > max(n.x, n.z) ? vPlace.xz : n.x > n.z ? vPlace.zy : vPlace.xy;
}
float grainAt(float far) {
  vec2 p = flatOn();
  float g = texture2D(grain, p * 1.1).r * 0.5 + texture2D(grain, p * 0.31 + 0.37).r * 0.5;
  return 1.0 + (g - 0.5) * 0.4 * (1.0 - smoothstep(3.0, far, distance(cameraPosition, vPlace)));
}
float coursesAt() {
  if (abs(normalize(cross(dFdx(vPlace), dFdy(vPlace))).y) > 0.7) return 0.98;
  vec2 p = flatOn() / vec2(0.52, 0.25);
  p.x += 0.5 * mod(floor(p.y), 2.0);
  vec2 joint = abs(fract(p) - 0.5) * vec2(0.52, 0.25);
  float edge = max(smoothstep(0.235, 0.255, joint.x), smoothstep(0.1, 0.12, joint.y));
  return 0.84 + 0.26 * texture2D(grain, (floor(p) + 0.5) / 256.0).g + 0.16 * edge;
}`
/* The steps up to the court, fifteen of them: less of the sky gets into their corners. */
const STEPS = { half: 8.6, from: -8.09, to: 3.2, rise: COURT / 15, tread: 11.3 / 14 }
const CORNERS = `
float cornersAt(vec3 facing) {
  if (abs(vPlace.x) > ${STEPS.half.toFixed(2)} || vPlace.z < ${(STEPS.from - 0.01).toFixed(2)} || vPlace.z > ${STEPS.to.toFixed(2)}) return 1.0;
  float up = fract(vPlace.y / ${STEPS.rise.toFixed(4)} + 0.002);
  float in_ = fract((vPlace.z - ${STEPS.from.toFixed(2)}) / ${STEPS.tread.toFixed(4)});
  float open = facing.y > 0.5 ? 1.0 - 0.34 * smoothstep(0.72, 1.0, in_) : 0.62 + 0.4 * smoothstep(0.0, 0.75, up);
  return mix(open, 0.9, smoothstep(45.0, 90.0, distance(cameraPosition, vPlace)));
}`
const place = (shader) => {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vPlace;')
    .replace('#include <project_vertex>', '#include <project_vertex>\nvPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;')
}

export function buildScenery(stage, model, files, { groundAt }) {
  const { scene, phone, undo } = stage
  const { light, plants, meadow, sky, tint } = files
  const heightAt = (x, z) => groundAt(x, z) ?? meadowAt(x, z)

  scene.background = sky
  scene.fog = new THREE.Fog(HAZE, 70, 620)

  // a small picture of specks, for the grain
  const specks = new Uint8Array(256 * 256 * 4)
  for (let i = 0, seed = 7; i < specks.length; i += 1) {
    seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff
    specks[i] = seed >> 16
  }
  const grain = new THREE.DataTexture(specks, 256, 256)
  Object.assign(grain, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, needsUpdate: true })
  undo(() => grain.dispose())

  // ── Stone ──
  // The photographs come as two pictures: how bright, large and compressed, and what
  // colour (`tint`), at half the size. Compressed in one, soft greys turn lilac and green.
  const photographed = patch(new THREE.MeshBasicMaterial(), 'photographed', (shader) => {
    Object.assign(shader.uniforms, { grain: { value: grain }, tint: { value: tint } })
    place(shader)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform sampler2D tint;\n${GRAIN}`)
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
         vec3 colour = texture2D(tint, vMapUv).rgb;
         diffuseColor.rgb *= colour / dot(colour, vec3(0.2126, 0.7152, 0.0722)) * grainAt(22.0);`
      )
  })
  const plain = patch(new THREE.MeshBasicMaterial({ vertexColors: true }), 'plain', (shader) => {
    shader.uniforms.grain = { value: grain }
    place(shader)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${GRAIN}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= grainAt(22.0) * coursesAt();')
  })
  // What lies under the sky gets the light worked out for it; upright sides, and roofs,
  // are lit by the way they face.
  const daylit = (map, roof) =>
    patch(new THREE.MeshBasicMaterial({ map }), `daylit ${roof}`, (shader) => {
      Object.assign(shader.uniforms, { light: { value: light }, grain: { value: grain } })
      place(shader)
      shader.vertexShader = shader.vertexShader
        .replace('varying vec3 vPlace;', 'varying vec3 vPlace;\nvarying vec3 vFacing;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvFacing = normal;')
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vFacing;\n${SUNNY}${LIGHT}${GRAIN}${CORNERS}`)
        .replace(
          '#include <color_fragment>',
          `vec3 facing = normalize(vFacing);
           vec3 fall = vec3(0.28, 0.31, 0.36) * (0.75 + 0.25 * facing.y) + vec3(0.80, 0.75, 0.67) * max(dot(facing, SUN), 0.0);
           ${roof ? '' : 'fall = mix(fall, lightAt(vPlace.xz), smoothstep(0.55, 0.8, facing.y)) * cornersAt(facing);'}
           diffuseColor.rgb *= fall * grainAt(16.0);`
        )
    })
  const made = {
    church: ({ map }) => Object.assign(photographed, { map }),
    inside: () => plain,
    plain: () => plain,
    door_main: ({ map }) => new THREE.MeshBasicMaterial({ map }),
    door_side: ({ map }) => new THREE.MeshBasicMaterial({ map }),
    roof: ({ map }) => daylit(map, true),
  }
  const materials = new Map()
  model.traverse((o) => {
    if (!o.isMesh) return
    const { material } = o
    if (!materials.has(material)) {
      if (material.map) material.map.anisotropy = phone ? 4 : 8
      materials.set(material, made[material.name]?.(material) ?? daylit(material.map, false))
      material.dispose()
    }
    o.material = materials.get(material)
  })
  scene.add(model)
  model.updateMatrixWorld(true)

  // ── The meadow ──
  const land = new THREE.BufferGeometry()
  {
    const [position, index] = [[], []]
    const rings = [0, 14, 26, 38, 48, 58, 70, 84, 100, 118, 138, 160, 185, 212, 242, 276, 316, 362, 416, 480, 560, 660]
    const sides = 96
    rings.forEach((r, j) => {
      for (let i = 0; i <= sides; i += 1) {
        const a = (i / sides) * Math.PI * 2
        const [x, z] = [Math.sin(a) * r, -20 + Math.cos(a) * r * (r < 200 ? 1 + 0.3 * (1 - r / 200) : 1)]
        position.push(x, meadowAt(x, z), z)
        if (j && i) {
          const k = j * (sides + 1) + i
          index.push(k - sides - 2, k - 1, k, k - sides - 2, k, k - sides - 1)
        }
      }
    })
    land.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
    land.setIndex(index)
  }
  const grassland = patch(new THREE.MeshBasicMaterial({ map: meadow }), 'meadow', (shader) => {
    Object.assign(shader.uniforms, { light: { value: light }, grain: { value: grain } })
    place(shader)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vPlace;\nuniform sampler2D grain;\n${LIGHT}`)
      .replace(
        '#include <map_fragment>',
        // two layers of the same picture, turned, and large soft patches of drier grass
        `vec2 at = vPlace.xz;
         vec3 near = mix(texture2D(map, at / 2.6).rgb, texture2D(map, mat2(0.8, 0.6, -0.6, 0.8) * at / 4.3).rgb, 0.45);
         float dry = texture2D(grain, at / 7000.0).g * 0.5 + texture2D(grain, at / 2300.0).g * 0.3 + texture2D(grain, at / 700.0).g * 0.2;
         diffuseColor.rgb *= near * mix(vec3(0.80, 1.02, 0.78), vec3(1.22, 1.06, 0.86), smoothstep(0.35, 0.65, dry));
         diffuseColor.rgb *= lightAt(at);`
      )
  })
  scene.add(new THREE.Mesh(land, grassland))

  // ── Plants ──
  const wind = { value: 0 }
  const leafy = (key, { sway, chosen = false, soft = 1 }) =>
    patch(new THREE.MeshBasicMaterial({ map: plants, alphaTest: 0.4, alphaToCoverage: true, side: THREE.DoubleSide }), key, (shader) => {
      Object.assign(shader.uniforms, { light: { value: light }, wind })
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\nattribute float shade;\n${chosen ? 'attribute vec2 cell;\n' : ''}uniform float wind;\nvarying vec3 vGlow;\n${SUNNY}${LIGHT}`)
        .replace('#include <uv_vertex>', `#include <uv_vertex>${chosen ? '\nvMapUv += cell;' : ''}`)
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           vec3 foot = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
           float gust = sin(wind + foot.x * 0.35 + foot.z * 0.27) + 0.5 * sin(wind * 2.3 + foot.x * 1.3 + position.x * 2.0 + position.y);
           transformed.xz += vec2(0.8, 0.6) * gust * position.y * ${sway.toFixed(4)};
           vec3 out_ = normalize(mat3(instanceMatrix) * normal);
           vec3 fall = lightAt(foot.xz);
           float sunny = ${chosen ? '1.0' : 'mix(0.35, 1.0, smoothstep(0.45, 0.9, fall.g))'};
           vGlow = ${chosen ? 'fall * 1.04' : `vec3(0.30, 0.345, 0.40) * (0.7 + 0.3 * out_.y) + vec3(0.90, 0.85, 0.74) * sunny * pow(clamp(dot(out_, SUN) * ${(0.5 * soft).toFixed(2)} + ${(1 - 0.5 * soft).toFixed(2)}, 0.0, 1.0), 1.5)`};
           vGlow *= shade;`
        )
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vGlow;')
        .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= vGlow;')
    })
  const wood = patch(new THREE.MeshBasicMaterial(), 'wood', (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vGlow;\n${SUNNY}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = vec3(0.30, 0.33, 0.37) + vec3(0.55, 0.52, 0.45) * max(dot(normalize(mat3(instanceMatrix) * normal), SUN), 0.0);')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGlow;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vGlow;')
  })
  const geometry = (s) => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(s.position, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(s.normal, 3))
    if (s.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(s.uv, 2))
    if (s.shade) g.setAttribute('shade', new THREE.Float32BufferAttribute(s.shade, 1))
    g.setIndex(s.index)
    return g
  }
  const [m, q, up, p, s, c] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Vector3(0, 1, 0), new THREE.Vector3(), new THREE.Vector3(), new THREE.Color()]
  /* Puts one shape in many places; tint(i) is the colour of each. */
  const many = (shape, material, spots, tint) => {
    const mesh = new THREE.InstancedMesh(shape, material, spots.length)
    spots.forEach((t, i) => {
      mesh.setMatrixAt(i, m.compose(p.set(t.x, heightAt(t.x, t.z) - 0.02, t.z), q.setFromAxisAngle(up, t.turn), s.setScalar(t.size)))
      if (tint) mesh.setColorAt(i, tint(t, i, c))
    })
    mesh.computeBoundingSphere()
    scene.add(mesh)
    return mesh
  }
  const leaves = leafy('leaves', { sway: 0.004 })
  const green = (warm) => (t, i, colour) => {
    const k = (i * 0.61803) % 1
    return colour.setRGB(0.94 + k * 0.2 * warm, 0.96 + k * 0.1, 0.9 - k * 0.14)
  }
  const bark = (hex) => (t, i, colour) => colour.setHex(hex)
  many(geometry(column(phone ? 150 : 230)), leaves, AVENUE, green(1))
  many(geometry(turned(COLUMN_TRUNK, 6)), wood, AVENUE, bark(0x7a6a58))
  many(geometry(broad(phone ? 170 : 300)), leaves, WOODS.near, green(1.4))
  many(geometry(broad(phone ? 48 : 76)), leaves, WOODS.far, green(1.4))
  many(geometry(turned(BROAD_TRUNK, 6)), wood, [...WOODS.near, ...WOODS.far], bark(0x6f604f))
  const clipped = [...HEDGES, ...SHRUBS.low]
  many(geometry(hedge(2.5, 1.05, phone ? 40 : 64)), leaves, clipped, green(0.6))
  many(geometry(block(2.3, 0.98, 4.02)), wood, clipped, bark(0x26361a))
  const { wide: across, tall, long } = GOLDEN
  many(geometry(hedge(across, tall, phone ? 56 : 90, long)), leaves, SHRUBS.golden, (t, i, colour) => colour.setRGB(6.2, 3.1, 0.42))
  many(geometry(block(across * 0.84, tall * 0.92, long + 0.04)), wood, SHRUBS.golden, bark(0x5c5512))
  const round = geometry(turned(SHRUB_CORE, 9))
  many(geometry(shrub(false, phone ? 30 : 46)), leaves, SHRUBS.green, green(0.8))
  many(round, wood, SHRUBS.green, bark(0x223016))
  many(geometry(shrub(true, phone ? 30 : 46)), leaves, SHRUBS.purple, green(0.3))
  many(round, wood, SHRUBS.purple, bark(0x24141a))

  // flowers and grass, in squares, so that what is behind the visitor isn't drawn
  const { flowers, lawn, meadow: wild } = sow(phone ? 0.42 : 1)
  const tufts = leafy('tufts', { sway: 0.05, chosen: true })
  const inSquares = (list, shape, side, tint) => {
    const squares = new Map()
    list.forEach((t) => {
      const key = `${Math.floor(t.x / side)},${Math.floor(t.z / side)}`
      if (!squares.has(key)) squares.set(key, [])
      squares.get(key).push(t)
    })
    squares.forEach((spots) => {
      const g = shape.clone()
      const cell = new Float32Array(spots.length * 2)
      spots.forEach((t, i) => cell.set([(t.kind % 4) / 4, Math.floor(t.kind / 4) / 4], i * 2))
      g.setAttribute('cell', new THREE.InstancedBufferAttribute(cell, 2))
      many(g, tufts, spots, tint)
    })
  }
  const three = geometry(tuft(3))
  const two = geometry(tuft(2))
  const fresh = (t, i, colour) => {
    const k = (i * 0.61803) % 1
    return colour.setRGB(0.9 + k * 0.2, 0.92 + k * 0.14, 0.86 + k * 0.1)
  }
  inSquares(flowers, phone ? two : three, 26, fresh)
  inSquares(lawn, two, 34, fresh)
  inSquares(wild, two, 30, fresh)

  return { wind }
}
