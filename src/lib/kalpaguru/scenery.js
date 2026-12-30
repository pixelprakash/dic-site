// The temple, its court and the land around, put together for drawing.
//
// Nothing here is lit by a lamp. The temple and the paving are shown as they were
// photographed, in late afternoon sun and with the shadows of that hour. The grass round
// them, woven from the photographs' own, and everything that grows there take the light
// of a picture worked out ahead of time (light.ktx2, seen from above), for the same sun.
import * as THREE from 'three'
import { GRAIN, lightCode, patch, photographed, specks } from '../outdoors/materials'
import { createPlanting } from '../outdoors/planting'
import { broad, BROAD_TRUNK, shrub, SHRUB_CORE, tuft, turned } from '../outdoors/plants'
import { SHRUBS, sow, WOODS } from './grounds'

export const SUN = new THREE.Vector3(-0.339, 0.326, -0.883).normalize() // where the photographs have it
const HAZE = new THREE.Color(0.82, 0.8, 0.76)
const LIT = { x: -60, z: -75, width: 120, depth: 140.625, open: [1, 1, 1] } // what light.ktx2 covers, in metres
const PAVED = { x: -15.5, z: -28, width: 31, depth: 44.2 } // what the picture of the paving covers
const GRASS = 10.9 // metres, across one picture of the grass
const TONE = { leaves: [[0.4, 0.44, 0.47], [0.98, 0.84, 0.58]], wood: [[0.36, 0.37, 0.38], [0.72, 0.6, 0.42]], sunny: [0.72, 0.95] }

/* The ground: grass, and where the paving is its photograph, as two pictures like the
   temple's. The lower half of `courtTint` says where there is paving. */
function groundMaterial({ grass, blades, court, courtTint, light }, grain) {
  const { x, z, width, depth } = PAVED
  return patch(new THREE.MeshBasicMaterial({ map: grass }), 'ground', (shader) => {
    Object.assign(shader.uniforms, { grain: { value: grain }, light: { value: light }, court: { value: court }, courtTint: { value: courtTint }, blades: { value: blades } })
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPlace;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform sampler2D court;\nuniform sampler2D courtTint;\nuniform sampler2D blades;\n${GRAIN}${lightCode(LIT)}`)
      .replace(
        '#include <map_fragment>',
        // Two layers of the same picture, turned, with single blades drawn over them near
        // by and large soft patches of greener and drier land far off.
        `vec2 at = vPlace.xz;
         float far = distance(cameraPosition, vPlace);
         vec3 dry = mix(texture2D(map, at / ${GRASS.toFixed(1)}).rgb, texture2D(map, mat2(0.8, 0.6, -0.6, 0.8) * at / ${(GRASS * 1.7).toFixed(1)}).rgb, 0.42);
         float blade = texture2D(blades, at / 1.7).g * 0.55 + texture2D(blades, mat2(0.6, -0.8, 0.8, 0.6) * at / 2.9).g * 0.45;
         dry *= mix(1.0, blade / 0.217, 0.62 * (1.0 - smoothstep(5.0, 45.0, far)));
         float patches = texture2D(grain, at / 7000.0).g * 0.5 + texture2D(grain, at / 2300.0).g * 0.3 + texture2D(grain, at / 700.0).g * 0.2;
         float beyond = smoothstep(28.0, 90.0, distance(at, vec2(0.0, -6.0)));
         dry *= mix(mix(vec3(0.92, 0.98, 0.84), vec3(0.62, 0.84, 0.52), beyond), vec3(1.08, 1.02, 0.98), smoothstep(0.36, 0.64, patches));
         dry *= lightAt(at) * grainAt(14.0);
         vec2 p = (at - vec2(${x.toFixed(1)}, ${z.toFixed(1)})) / vec2(${width.toFixed(1)}, ${depth.toFixed(1)});
         vec2 within = step(0.0, p) * step(p, vec2(1.0));
         p = clamp(p, 0.001, 0.999);
         vec3 colour = texture2D(courtTint, vec2(p.x, p.y * 0.5)).rgb;
         vec3 stone = colour / dot(colour, vec3(0.2126, 0.7152, 0.0722)) * texture2D(court, p).g * grainAt(22.0);
         float paved = texture2D(courtTint, vec2(p.x, 0.5 + p.y * 0.5)).g * within.x * within.y;
         diffuseColor.rgb *= mix(dry, stone, paved);`
      )
  })
}

/* The grilles, door and red frames of the porch, drawn after the photographs. Seen from
   close by, the edge between metal and gap is kept sharp. */
const grilleMaterial = (map) =>
  patch(new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }), 'grille', (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
       vec2 step_ = fwidth(vMapUv) * vec2(textureSize(map, 0));
       float small = max(step_.x, step_.y); // how many pixels of the picture go into one here
       float edge = diffuseColor.a;
       diffuseColor.a = mix(clamp((edge - 0.5) / max(fwidth(edge), 0.02) + 0.5, 0.0, 1.0), edge, smoothstep(0.4, 1.1, small));`
    )
  })

export function buildScenery(stage, model, files, land) {
  const { scene, phone } = stage
  const { sky, tint, grass, light } = files
  scene.background = sky
  scene.fog = new THREE.Fog(HAZE, 60, 600)
  for (const t of [grass, files.blades]) t.wrapS = t.wrapT = THREE.RepeatWrapping
  const grain = specks(stage)

  // ── The temple ──
  const made = { temple: (map) => photographed(map, tint, grain), grille: grilleMaterial }
  const materials = new Map()
  model.traverse((o) => {
    if (!o.isMesh) return
    const { material } = o
    if (!materials.has(material)) {
      material.map.anisotropy = phone ? 4 : 8
      materials.set(material, made[material.name](material.map))
      material.dispose()
    }
    o.material = materials.get(material)
  })
  scene.add(model)
  model.updateMatrixWorld(true)

  // ── The ground ──
  const { xs, zs, heights } = land
  const position = []
  const index = []
  zs.forEach((z, j) =>
    xs.forEach((x, i) => {
      const k = j * xs.length + i
      position.push(x, heights[k], z)
      if (i && j) index.push(k - xs.length - 1, k - 1, k, k - xs.length - 1, k, k - xs.length)
    })
  )
  const ground = new THREE.BufferGeometry()
  ground.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  ground.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((position.length / 3) * 2), 2))
  ground.setIndex(index)
  files.court.anisotropy = grass.anisotropy = phone ? 4 : 8
  scene.add(new THREE.Mesh(ground, groundMaterial(files, grain)))

  // ── What grows there ──
  const { wind, leaves, wood, geometry, many, inSquares } = createPlanting(stage, files, { lit: LIT, sun: SUN, tone: TONE, heightAt: land.heightAt })
  const dusty = (warm) => (t, i, colour) => {
    const k = (i * 0.61803) % 1
    return colour.setRGB(1.2 + k * 0.4 * warm, 0.94 + k * 0.14, 0.92 - k * 0.2)
  }
  const bark = (hex) => (t, i, colour) => colour.setHex(hex)
  many(geometry(broad(phone ? 170 : 300)), leaves, WOODS.near, dusty(1))
  many(geometry(broad(phone ? 48 : 76)), leaves, WOODS.far, dusty(1))
  many(geometry(turned(BROAD_TRUNK, 6)), wood, [...WOODS.near, ...WOODS.far], bark(0x7a6a58))
  many(geometry(shrub(false, phone ? 30 : 46)), leaves, SHRUBS, dusty(1.2))
  many(geometry(turned(SHRUB_CORE, 9)), wood, SHRUBS, bark(0x353a1c))
  // the sheet was drawn for a greener place: here the same tufts have dried
  const DRIED = { 4: [1.75, 1.12, 1.1], 5: [1.62, 1.2, 1.02], 7: [2.7, 1.28, 2.1] }
  const straw = (t, i, colour) => {
    const k = 0.84 + ((i * 0.61803) % 1) * 0.34
    const [r, g, b] = DRIED[t.kind]
    return colour.setRGB(r * k, g * k, b * k)
  }
  inSquares(sow(phone ? 0.42 : 1), geometry(tuft(2)), 24, straw)
  return { wind }
}
