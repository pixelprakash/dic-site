// The atom bench as it is seen and touched: three boxes of particles and the atom
// being built out of them. Its rules are in bench.js.
import * as THREE from 'three'
import { SHELLS, SUPPLY } from './bench'
import { ballMaterial, COLOURS, isProton, pack, ringMesh } from './atom'
import { createBoard } from '../boards'
import { paintPlate } from './boards'

const CENTRE = new THREE.Vector3(5.327, 1.262, -4.892)
const BALL = 0.05
const RINGS = [0.4, 0.525, 0.65, 0.775]
const TURN = 50 // seconds for the electrons to go round
const SPEED = 3 // metres a second, for particles in flight
const BOX = 0.4
const BOXES = {
  neutron: { at: [4.183, 0.722, -4.643], label: 'Neutrons', ink: '#c01300' },
  proton: { at: [4.183, 1.235, -4.643], label: 'Protons', ink: '#0038c7' },
  electron: { at: [4.183, 1.741, -4.643], label: 'Electrons', ink: '#0f6b00' },
}
const BOX_TURN = THREE.MathUtils.degToRad(23) // towards whoever stands at the bench
const REACH = 6
const NEAR = new THREE.Vector3(0.9, 0.9, 0.45) // let go this close to the atom, a particle joins it
const KINDS = Object.keys(BOXES)

export function createBenchtop(stage, bench) {
  const { scene, calm } = stage
  const [m4, v1, box, ray] = [new THREE.Matrix4(), new THREE.Vector3(), new THREE.Box3(), new THREE.Ray()]

  // ── The boxes: clear sides, bright edges and a name plate ──
  const edge = new THREE.BoxGeometry(1, 1, 1)
  const boxes = {}
  for (const kind of KINDS) {
    const { at, label, ink } = BOXES[kind]
    const group = new THREE.Group()
    group.position.set(...at)
    group.rotation.y = BOX_TURN
    const colour = COLOURS[kind]
    const sides = new THREE.Mesh(new THREE.BoxGeometry(BOX, BOX, BOX), new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide }))
    sides.renderOrder = 2
    const frame = new THREE.InstancedMesh(edge, new THREE.MeshBasicMaterial({ color: colour }), 12)
    const [h, t] = [BOX / 2, 0.009]
    let n = 0
    for (const a of [-h, h]) {
      for (const b of [-h, h]) {
        frame.setMatrixAt(n++, m4.makeScale(BOX + t, t, t).setPosition(0, a, b))
        frame.setMatrixAt(n++, m4.makeScale(t, BOX + t, t).setPosition(a, 0, b))
        frame.setMatrixAt(n++, m4.makeScale(t, t, BOX + t).setPosition(a, b, 0))
      }
    }
    group.add(sides, frame)
    scene.add(group)
    group.updateMatrixWorld(true)
    const front = new THREE.Vector3(Math.sin(BOX_TURN), 0, Math.cos(BOX_TURN))
    const plate = createBoard(stage, { width: 0.25, height: 0.058, sharp: 1024, at: group.position.clone().addScaledVector(front, h + 0.012).setY(at[1] - h + 0.045), facing: front })
    plate.draw(paintPlate(label, ink))
    boxes[kind] = { type: 'box', kind, sides, inverse: group.matrixWorld.clone().invert(), matrix: group.matrixWorld }
  }

  // ── The particles. Each kind's list starts with those in the atom; the rest are in the box ──
  const slot = (kind, i) => {
    const step = 0.115
    return v1.set(((i % 3) - 1) * step, -BOX / 2 + BALL + 0.012 + Math.floor(i / 9) * step, ((Math.floor(i / 3) % 3) - 1) * step).applyMatrix4(boxes[kind].matrix)
  }
  const balls = Object.fromEntries(KINDS.map((kind) => [kind, Array.from({ length: SUPPLY[kind] }, (_, i) => ({ type: 'particle', kind, at: slot(kind, SUPPLY[kind] - 1 - i).clone(), hand: null }))]))
  const all = KINDS.flatMap((k) => balls[k])
  const drawn = new THREE.InstancedMesh(new THREE.SphereGeometry(BALL, 20, 14), ballMaterial(), all.length)
  drawn.frustumCulled = false
  all.forEach((b, i) => drawn.setColorAt(i, COLOURS[b.kind]))
  scene.add(drawn)

  const rings = RINGS.map((radius) => {
    const ring = ringMesh(radius, 0.0075)
    ring.position.copy(CENTRE)
    ring.visible = false
    scene.add(ring)
    return ring
  })

  let round = 0
  let pulse = 1 // 0 → 1 while a finished atom is celebrated
  const goal = new THREE.Vector3()
  const nucleusSpot = (kind, i, { proton, neutron }) => {
    // the i-th proton (or neutron) in the nucleus's own order
    const total = proton + neutron
    let seen = -1
    for (let n = 0; n < total; n += 1) {
      if (isProton(n, proton, total) !== (kind === 'proton')) continue
      seen += 1
      if (seen === i) return pack(total)[n]
    }
    return pack(1)[0]
  }
  let spots = {} // kept until the numbers change
  const settle = ({ counts }) => {
    spots = { proton: [], neutron: [] }
    for (const kind of ['proton', 'neutron']) for (let i = 0; i < counts[kind]; i += 1) spots[kind].push(nucleusSpot(kind, i, counts))
  }

  const move = (dt) => {
    const { counts, atom } = bench.state
    if (!calm) round += (dt / TURN) * 2 * Math.PI
    pulse = Math.min(1, pulse + dt / 0.7)
    const swell = calm ? 1 : 1 + 0.22 * Math.sin(pulse * Math.PI)
    rings.forEach((r, i) => {
      r.visible = i < atom.shells.length
      r.scale.setScalar(swell)
    })
    all.forEach((b, n) => {
      const list = balls[b.kind]
      const i = list.indexOf(b)
      let speed = SPEED
      if (b.hand) {
        b.hand.controller.getWorldPosition(goal)
        b.hand.controller.getWorldDirection(v1) // points back along the hand
        goal.addScaledVector(v1, -0.09)
        speed = 12
      } else if (i >= counts[b.kind]) goal.copy(slot(b.kind, list.length - 1 - i))
      else if (b.kind === 'electron') {
        let [shell, seat] = [0, i]
        while (seat >= SHELLS[shell]) seat -= SHELLS[shell++]
        const a = round + (seat / atom.shells[shell]) * 2 * Math.PI + Math.PI / 2
        goal.set(Math.cos(a), Math.sin(a), 0).multiplyScalar(RINGS[shell] * swell).add(CENTRE)
      } else goal.copy(spots[b.kind][i]).multiplyScalar(BALL * 1.86 * swell).add(CENTRE)
      // quick across the room, gentle on arrival
      const far = b.at.distanceTo(goal)
      const step = Math.min(far, Math.min(speed, far * 9 + 0.05) * dt)
      if (far > 0) b.at.lerp(goal, calm ? 1 : step / far)
      drawn.setMatrixAt(n, m4.makeTranslation(b.at))
    })
    drawn.instanceMatrix.needsUpdate = true
  }

  /* What a ray meets: a particle in the atom, or a box to take one from. */
  const under = (from, hit) => {
    let target = null
    let best = REACH
    for (const kind of KINDS) {
      for (const b of balls[kind].slice(0, bench.state.counts[kind])) {
        const along = v1.subVectors(b.at, from.origin).dot(from.direction)
        if (along < 0 || along > best || from.distanceSqToPoint(b.at) > (BALL * 1.25) ** 2) continue
        best = along
        target = b
        hit.copy(b.at)
      }
      box.makeEmpty().expandByPoint(v1.setScalar(-BOX / 2)).expandByPoint(v1.setScalar(BOX / 2))
      if (!ray.copy(from).applyMatrix4(boxes[kind].inverse).intersectBox(box, v1)) continue
      const d = from.origin.distanceTo(v1.applyMatrix4(boxes[kind].matrix))
      if (d >= best) continue
      best = d
      target = boxes[kind]
      hit.copy(v1)
    }
    return target && { target, distance: best }
  }

  // Moves one particle to where the list says "last in the atom" or "first in the box".
  const shift = (b, to) => {
    const list = balls[b.kind]
    list.splice(list.indexOf(b), 1)
    list.splice(to, 0, b)
  }
  const add = (kind) => bench.change(kind, 1)
  const remove = (b) => {
    if (!bench.room(b.kind, -1) || bench.state.verdict === 'built') return false
    shift(b, bench.state.counts[b.kind] - 1)
    return bench.change(b.kind, -1)
  }

  settle(bench.state)

  return {
    under,
    move,
    settle,
    add,
    remove,
    celebrate: () => { pulse = 0 },
    highlight(t) {
      for (const kind of KINDS) boxes[kind].sides.material.opacity = t === boxes[kind] ? 0.34 : 0.13
    },
    /* In a headset: takes hold of a particle, out of a box or out of the atom. */
    grab(t, hand) {
      const { counts, verdict } = bench.state
      if (verdict === 'built') return null
      const b = t.type === 'particle' ? t : balls[t.kind].find((c, i) => i >= counts[t.kind] && !c.hand)
      if (!b || (t.type === 'particle' && !remove(b))) return null
      b.hand = hand
      return b
    },
    /* Lets go of it: it joins the atom if it is close, or if told to; otherwise it
       goes back to its box. */
    drop(b, join = Math.abs(b.at.x - CENTRE.x) < NEAR.x && Math.abs(b.at.y - CENTRE.y) < NEAR.y && Math.abs(b.at.z - CENTRE.z) < NEAR.z) {
      b.hand = null
      if (!join || !bench.room(b.kind, 1)) return
      shift(b, bench.state.counts[b.kind])
      add(b.kind)
    },
  }
}
