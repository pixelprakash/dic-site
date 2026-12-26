// The periodic table on the lab's wall: 118 tiles, cut from one picture.
import * as THREE from 'three'
import { ELEMENTS } from '../../data/chemistryElements'
import { createBoard } from '../boards'
import { paintKey, paintTitle } from './boards'

// The app lays the table out in units of its own, from the middle of the wall.
const WALL = 8.537
const place = (u, v, out = 0) => new THREE.Vector3(WALL - out, 2.025 + v * 0.00694, u * 0.00793)
const TILE = 42 * 0.00793 // metres square
const FACING = new THREE.Vector3(-1, 0, 0)
const REACH = 9

// The picture: 4096 pixels square, 11 tiles to a row, each in a 372 pixel cell
// with 5 pixels to spare around it.
const cell = (i) => [((i % 11) * 372 + 5) / 4096, (Math.floor(i / 11) * 372 + 5) / 4096, 362 / 4096]

/* Where an element sits: across and up, in the app's units. */
const PERIODS = [1, 3, 11, 19, 37, 55, 87]
function seat(z) {
  const row = PERIODS.findLastIndex((first) => z >= first)
  const series = z >= 58 && z <= 71 ? z - 58 : z >= 90 && z <= 103 ? z - 90 : -1
  if (series >= 0) return [-278.6 + 49 * series, row === 5 ? -184.4 : -240.2] // lanthanides and actinides, below
  const from = z - PERIODS[row]
  const width = [2, 8, 8, 18, 18, 32, 32][row]
  const column = width === 32 ? (from > 2 ? from - 14 : from) : from >= (width === 2 ? 1 : width === 8 ? 2 : 18) ? from + 18 - width : from
  return [-360.5 + 44.35 * column, 212.3 - 51.2 * row]
}

export function createTable(stage, picture) {
  const group = new THREE.Group()
  picture.colorSpace = THREE.SRGBColorSpace
  picture.anisotropy = Math.min(8, stage.renderer.capabilities.getMaxAnisotropy())
  const geometry = new THREE.PlaneGeometry(TILE, TILE).rotateY(-Math.PI / 2)
  geometry.setAttribute('cell', new THREE.InstancedBufferAttribute(new Float32Array(ELEMENTS.flatMap((_, i) => cell(i))), 3))
  const material = new THREE.MeshBasicMaterial({ map: picture })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 cell;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = cell.xy + vec2(uv.x, 1.0 - uv.y) * cell.z;')
  }
  const mesh = new THREE.InstancedMesh(geometry, material, ELEMENTS.length)
  mesh.frustumCulled = false
  group.add(mesh)
  stage.scene.add(group)

  const m4 = new THREE.Matrix4()
  const tiles = ELEMENTS.map((element) => ({ type: 'tile', element, at: place(...seat(element.number)), raised: 0 }))
  const lay = (t, i) => {
    const size = 1 + 0.16 * t.raised
    mesh.setMatrixAt(i, m4.makeScale(1, size, size).setPosition(t.at.x - 0.05 * t.raised, t.at.y, t.at.z))
  }
  tiles.forEach(lay)

  const title = createBoard(stage, { width: 4, height: 0.4, sharp: 512, at: place(0, 201.2, 0.002), facing: FACING })
  title.draw(paintTitle)
  const key = createBoard(stage, { width: 1.19, height: 0.9, sharp: 360, at: place(-535, 8, 0.002), facing: FACING })
  key.draw(paintKey)
  group.add(title.mesh, key.mesh)

  const wall = new THREE.Plane(FACING, WALL)
  const spot = new THREE.Vector3()
  let pointedAt = null
  let chosen = null

  return {
    group,
    under(ray, hit) {
      if (!group.visible || ray.direction.x <= 0 || !ray.intersectPlane(wall, spot)) return null
      const distance = ray.origin.distanceTo(spot)
      if (distance > REACH) return null
      const target = tiles.find((t) => Math.abs(spot.y - t.at.y) <= TILE / 2 && Math.abs(spot.z - t.at.z) <= TILE / 2)
      if (!target) return null
      hit.copy(spot)
      return { target, distance }
    },
    highlight(t) { pointedAt = t },
    choose(element) { chosen = element },
    /* The tile pointed at, and the one whose atom is showing, stand out from the wall. */
    move(dt) {
      tiles.forEach((t, i) => {
        const goal = t === pointedAt || t.element === chosen ? 1 : 0
        if (t.raised === goal) return
        t.raised = stage.calm ? goal : THREE.MathUtils.clamp(t.raised + Math.sign(goal - t.raised) * dt * 9, 0, 1)
        lay(t, i)
        mesh.instanceMatrix.needsUpdate = true
      })
    },
  }
}
