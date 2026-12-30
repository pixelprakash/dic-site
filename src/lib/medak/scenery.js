// The church, its court, the garden and the land around, put together for drawing.
//
// Nothing here is lit by a lamp. The church's pictures were taken in daylight and are
// shown as they are; the light on the ground, with the shadows of the church and of
// every tree, was worked out ahead of time and is a picture too (light.ktx2, seen from
// above); and the plants take what that picture says where they stand.
import * as THREE from 'three'
import { GRAIN, lightCode, patch, photographed, place, specks, sunCode } from '../outdoors/materials'
import { createPlanting } from '../outdoors/planting'
import { block, broad, BROAD_TRUNK, column, COLUMN_TRUNK, hedge, shrub, SHRUB_CORE, tuft, turned } from '../outdoors/plants'
import { AVENUE, COURT, GOLDEN, HEDGES, meadowAt, SHRUBS, sow, THICK, WOODS } from './garden'

export const SUN = new THREE.Vector3(-0.319, 0.767, -0.558).normalize() // where the shadows and the sky have it
const HAZE = new THREE.Color(0.8, 0.885, 0.965)
const LIT = { x: -72, z: -152, width: 144, depth: 262.125 } // what light.ktx2 covers, in metres
const TONE = { leaves: [[0.3, 0.345, 0.4], [0.9, 0.85, 0.74]], wood: [[0.3, 0.33, 0.37], [0.55, 0.52, 0.45]], sunny: [0.45, 0.9] }

/* What was never in the church's pictures (seen through a crack, or on a flat roof) gets
   courses of stone of its own. */
const COURSES = `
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

export function buildScenery(stage, model, files, { groundAt, shut }) {
  const { scene, phone } = stage
  const { light, meadow, sky, tint } = files
  const LIGHT = lightCode(LIT)
  const heightAt = (x, z) => groundAt(x, z) ?? meadowAt(x, z)
  THICK.forEach(([x, z, r]) => shut(x, z, r + 0.2, r + 0.2, true))
  SHRUBS.low.forEach(({ x, z }) => shut(x, z, 1.6, 1.2))
  SHRUBS.golden.forEach(({ x, z }) => shut(x, z, GOLDEN.wide / 2 + 0.25, GOLDEN.long / 2 + 0.1))

  scene.background = sky
  scene.fog = new THREE.Fog(HAZE, 70, 620)
  meadow.wrapS = meadow.wrapT = THREE.RepeatWrapping
  const grain = specks(stage)

  // ── Stone ──
  const plain = patch(new THREE.MeshBasicMaterial({ vertexColors: true }), 'plain', (shader) => {
    shader.uniforms.grain = { value: grain }
    place(shader)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${GRAIN}${COURSES}`)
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
        .replace('#include <common>', `#include <common>\nvarying vec3 vFacing;\n${sunCode(SUN)}${LIGHT}${GRAIN}${CORNERS}`)
        .replace(
          '#include <color_fragment>',
          `vec3 facing = normalize(vFacing);
           vec3 fall = vec3(0.28, 0.31, 0.36) * (0.75 + 0.25 * facing.y) + vec3(0.80, 0.75, 0.67) * max(dot(facing, SUN), 0.0);
           ${roof ? '' : 'fall = mix(fall, lightAt(vPlace.xz), smoothstep(0.55, 0.8, facing.y)) * cornersAt(facing);'}
           diffuseColor.rgb *= fall * grainAt(16.0);`
        )
    })
  const made = {
    church: ({ map }) => photographed(map, tint, grain),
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
  const { wind, leaves, wood, geometry, many, inSquares } = createPlanting(stage, files, { lit: LIT, sun: SUN, tone: TONE, heightAt })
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

  // flowers and grass
  const { flowers, lawn, meadow: wild } = sow(phone ? 0.42 : 1)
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
