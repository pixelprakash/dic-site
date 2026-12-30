// Plants in an outdoor place: what they are painted with, and putting many of one kind
// in their places. How each kind is built is in plants.js.
import * as THREE from 'three'
import { lightCode, patch, sunCode } from './materials'

const vec = (c) => `vec3(${c.map((n) => n.toFixed(3)).join(', ')})`

/* `files` are the sheet with the plants and the light on the ground, `lit` what that
   covers, `sun` which way the sun is. `tone` is the light on leaves and on wood, each
   [in the shade, what the sun adds], and `sunny` from how much light on the ground a
   tree's foot counts as shaded and as being in the sun. */
export function createPlanting(stage, { plants, light }, { lit, sun, tone, heightAt }) {
  const { scene } = stage
  const [LIGHT, SUNNY] = [lightCode(lit), sunCode(sun)]
  const wind = { value: 0 }
  const leafy = (key, { sway, chosen = false }) =>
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
           float sunny = ${chosen ? '1.0' : `mix(0.35, 1.0, smoothstep(${tone.sunny.map((n) => n.toFixed(2)).join(', ')}, fall.g))`};
           vGlow = ${chosen ? 'fall * 1.04' : `${vec(tone.leaves[0])} * (0.7 + 0.3 * out_.y) + ${vec(tone.leaves[1])} * sunny * pow(clamp(dot(out_, SUN) * 0.5 + 0.5, 0.0, 1.0), 1.5)`};
           vGlow *= shade;`
        )
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vGlow;')
        .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= vGlow;')
    })
  const wood = patch(new THREE.MeshBasicMaterial(), 'wood', (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vGlow;\n${SUNNY}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvGlow = ${vec(tone.wood[0])} + ${vec(tone.wood[1])} * max(dot(normalize(mat3(instanceMatrix) * normal), SUN), 0.0);`)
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
  /* Puts one shape in many places, each { x, z, size, turn }; tint(spot, i, colour) sets
     the colour of each. */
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
  /* The same in squares, so that what is behind the visitor isn't drawn; `kind` says
     which cell of the sheet each one shows. */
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
  return { wind, leaves: leafy('leaves', { sway: 0.004 }), wood, geometry, many, inSquares }
}
