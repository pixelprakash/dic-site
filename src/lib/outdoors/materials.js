// What the outdoor places are painted with.
//
// Nothing in them is lit by a lamp. Buildings are shown as they were photographed, in
// daylight; the light on the ground, with every shadow, was worked out ahead of time and
// is a picture too, seen from above. The pieces of shader code here read those pictures.
import * as THREE from 'three'

/* Changes a material's shader. `key` tells programs apart that come out of the same
   function. */
export function patch(material, key, change) {
  material.onBeforeCompile = change
  material.customProgramCacheKey = () => `outdoors ${key}`
  return material
}

/* Hands on where in the place a point is, as vPlace. */
export const place = (shader) => {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vPlace;')
    .replace('#include <project_vertex>', '#include <project_vertex>\nvPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;')
}

/* lightAt(): the light on the ground. `lit` is what its picture covers, in metres; the
   open ground beyond gets `open`. */
export const lightCode = ({ x, z, width, depth, open = [0.99, 0.99, 0.99] }) => `
uniform sampler2D light;
vec3 lightAt(vec2 at) {
  vec2 p = (at - vec2(${x.toFixed(1)}, ${z.toFixed(1)})) / vec2(${width.toFixed(1)}, ${depth.toFixed(3)});
  vec2 rim = smoothstep(vec2(0.0), vec2(0.03, 0.02), p) * smoothstep(vec2(0.0), vec2(0.03, 0.02), 1.0 - p);
  return mix(vec3(${open.map((n) => n.toFixed(3)).join(', ')}), texture2D(light, clamp(p, 0.002, 0.998)).rgb * 1.02, rim.x * rim.y);
}`
export const sunCode = (sun) => `const vec3 SUN = vec3(${sun.toArray().map((n) => n.toFixed(4)).join(', ')});\n`

/* Stone close to: the pictures of a building have a pixel every centimetre or two, so
   near by a fine grain is laid over them, from the side that a wall faces most. */
export const GRAIN = `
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
}`

/* A small picture of specks, for the grain. */
export function specks({ undo }) {
  const values = new Uint8Array(256 * 256 * 4)
  for (let i = 0, seed = 7; i < values.length; i += 1) {
    seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff
    values[i] = seed >> 16
  }
  const grain = new THREE.DataTexture(values, 256, 256)
  Object.assign(grain, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, needsUpdate: true })
  undo(() => grain.dispose())
  return grain
}

/* A photographed building. Its photographs come as two pictures: how bright, large and
   compressed, and what colour (`tint`), at half the size or less. Compressed in one, soft
   greys turn lilac and green. */
export const photographed = (map, tint, grain) =>
  patch(new THREE.MeshBasicMaterial({ map }), 'photographed', (shader) => {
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
