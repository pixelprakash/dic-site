// Atoms: protons and neutrons packed into a nucleus, electrons on rings around it.
// Shared by the big atom beside the periodic table and the one built at the bench.
import * as THREE from 'three'

// The app's colours, also used by the page's legend (Chemistry.css).
const colour = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace)
export const COLOURS = { proton: colour(0, 0.284, 1), neutron: colour(1, 0.099, 0), electron: colour(0.126, 1, 0) }
const RING_COLOUR = colour(0.72, 0.74, 0.76)

export const outBack = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2

/* Where this many balls sit when pulled into a cluster, measured in ball widths
   from the middle: spread evenly to begin with, then drawn in and pushed apart
   until they touch. */
const packed = new Map()
export function pack(count) {
  if (packed.has(count)) return packed.get(count)
  const at = Array.from({ length: count }, (_, i) => {
    const r = 0.6 * Math.cbrt(i + 0.5)
    const up = 1 - 2 * ((i * 0.7548777 + 0.5) % 1)
    const round = 2 * Math.PI * ((i * 0.5698403 + 0.5) % 1)
    const flat = Math.sqrt(1 - up * up)
    return new THREE.Vector3(Math.cos(round) * flat, up, Math.sin(round) * flat).multiplyScalar(count === 1 ? 0 : r)
  })
  const gap = new THREE.Vector3()
  for (let step = 0; step < 50; step += 1) {
    for (const p of at) p.multiplyScalar(0.97)
    for (let a = 0; a < count; a += 1) {
      for (let b = a + 1; b < count; b += 1) {
        const d2 = gap.subVectors(at[a], at[b]).lengthSq()
        if (d2 >= 1 || d2 === 0) continue
        gap.multiplyScalar(0.5 / Math.sqrt(d2) - 0.5)
        at[a].add(gap)
        at[b].sub(gap)
      }
    }
  }
  packed.set(count, at)
  return at
}

/* Which of the balls in a nucleus are protons, mixed evenly through it. */
export const isProton = (i, protons, total) => Math.floor(((i + 1) * protons) / total) > Math.floor((i * protons) / total)

// Balls catch a little light at their edges, as in the app.
export function ballMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0 })
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `float edge = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);
       outgoingLight += diffuseColor.rgb * 0.22 + mix(diffuseColor.rgb, vec3(1.0), 0.45) * edge * 0.5;
       #include <opaque_fragment>`
    )
  }
  return m
}

export const ringMesh = (radius, tube) => new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 8, 128), new THREE.MeshStandardMaterial({ color: RING_COLOUR, roughness: 0.5 }))

/* ── The big atom ── */
const PLACE = new THREE.Vector3(5.97, 1.345, 3.52)
const SCALE = 0.447
const BALL = 0.0632
const RINGS = [0.927, 1.236, 1.545, 1.854, 2.163, 2.472, 2.781]
const LOOP = 12.5 // seconds, in which the electrons go round once
const TUMBLE = 6.25 // and each ring turns head over heels once, one after the other
const TUMBLE_LAG = 0.417
const TUMBLE_AXIS = [0, 90, 180, -90, -37, 41, 136].map((a) => new THREE.Vector3(Math.cos(THREE.MathUtils.degToRad(a)), Math.sin(THREE.MathUtils.degToRad(a)), 0))
const APPEAR = 0.5
const MOST_BALLS = 118 + 177
const MOST_IN_SHELL = 32

export function createAtom({ scene, calm }) {
  const group = new THREE.Group()
  group.position.copy(PLACE)
  group.rotation.y = Math.PI // its rings face the visitor, who stands on the -z side
  group.visible = false
  scene.add(group)

  const ball = new THREE.SphereGeometry(BALL, 18, 12)
  const material = ballMaterial()
  const at = new THREE.Matrix4()
  const nucleus = new THREE.InstancedMesh(ball, material, MOST_BALLS)
  nucleus.frustumCulled = false
  group.add(nucleus)
  const rings = RINGS.map((radius) => {
    const ring = new THREE.Group()
    const electrons = new THREE.InstancedMesh(ball, material, MOST_IN_SHELL)
    electrons.frustumCulled = false
    for (let i = 0; i < MOST_IN_SHELL; i += 1) electrons.setColorAt(i, COLOURS.electron)
    ring.add(ringMesh(radius, 0.0155), electrons)
    group.add(ring)
    return { ring, electrons, radius }
  })

  let age = 0
  const spin = new THREE.Quaternion()
  const Z = new THREE.Vector3(0, 0, 1)

  return {
    centre: PLACE,
    /* How far the atom of this element reaches from its middle, in metres. */
    reach: (element) => RINGS[element.shells.length - 1] * SCALE,
    show(element) {
      const { number, neutrons, shells } = element
      const total = number + neutrons
      const spots = pack(total)
      nucleus.count = total
      spots.forEach((p, i) => {
        nucleus.setMatrixAt(i, at.makeTranslation(p.x * BALL * 1.8, p.y * BALL * 1.8, p.z * BALL * 1.8))
        nucleus.setColorAt(i, isProton(i, number, total) ? COLOURS.proton : COLOURS.neutron)
      })
      nucleus.instanceMatrix.needsUpdate = true
      nucleus.instanceColor.needsUpdate = true
      rings.forEach(({ ring, electrons, radius }, s) => {
        ring.visible = s < shells.length
        electrons.count = shells[s] ?? 0
        for (let i = 0; i < electrons.count; i += 1) {
          const a = (i / electrons.count) * 2 * Math.PI + Math.PI / 2
          electrons.setMatrixAt(i, at.makeTranslation(Math.cos(a) * radius, Math.sin(a) * radius, 0))
        }
        electrons.instanceMatrix.needsUpdate = true
      })
      group.visible = true
      age = 0
    },
    hide() { group.visible = false },
    move(dt) {
      if (!group.visible) return
      age += dt
      group.scale.setScalar(SCALE * (calm ? 1 : Math.max(0.001, outBack(Math.min(1, age / APPEAR)))))
      const t = calm ? 0 : age % LOOP
      rings.forEach(({ ring }, i) => {
        const over = THREE.MathUtils.clamp((t - i * TUMBLE_LAG) / TUMBLE, 0, 1)
        ring.quaternion
          .setFromAxisAngle(TUMBLE_AXIS[i], over * over * (3 - 2 * over) * 2 * Math.PI)
          .multiply(spin.setFromAxisAngle(Z, (t / LOOP) * 2 * Math.PI))
      })
      if (!calm) nucleus.rotation.y = (t / LOOP) * 2 * Math.PI
    },
  }
}
