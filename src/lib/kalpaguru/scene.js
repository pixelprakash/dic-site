// The Kalpaguru Temple experience.
//
// A web rebuild of DIC's Unity/Quest app: the temple at Kalabgur near Sangareddy, with
// its court, its platform and the pavilion of the Nandi. All of that is the app's photo
// scan, made about a tenth as heavy for the web.
//
// Different from the app: the grilles and the door of the porch, which the scan shows
// with holes, are drawn after the photographs. The land, the trees and the sky are new
// (see grounds.js). And there are signs to read (lib/outdoors/signs.js), which the app
// has not. The inside of the temple was never scanned.
//
// Loaded on demand by KalpaguruViewer, so none of this (or three.js) is part of an
// ordinary page visit. What it shares with other outdoor places is in lib/outdoors.
import { loadLettering } from '../boards'
import { loadPictures } from '../outdoors/files'
import { loadFloor } from '../outdoors/floor'
import { createVisit } from '../outdoors/visit'
import { createStage } from '../walkthrough'
import { builtAt } from './grounds'
import { loadLand } from './land'
import { buildScenery, SUN } from './scenery'

const DIR = '/models/kalpaguru/'
const MEDAK = '/models/medak/' // whose sheet of plants and blades of grass do here too
const MODEL_BYTES = 4.8e6 // for the progress bar when the server doesn't say
const START = { x: -16, z: 10, yaw: -0.79, pitch: 0.08 } // south-east of the temple, with the pavilion to the right

export async function createKalpaguruScene({ container, places, signal, on }) {
  const stage = createStage({ container, signal, fov: 68, far: 1200 })
  try {
    stage.camera.near = 0.08
    stage.camera.updateProjectionMatrix()
    const pictures = {
      light: `${DIR}light.ktx2`,
      grass: `${DIR}grass.ktx2`,
      court: `${DIR}court.ktx2`,
      courtTint: `${DIR}court-tint.webp`,
      tint: `${DIR}tint.webp`,
      plants: `${MEDAK}plants.ktx2`,
      blades: `${MEDAK}meadow.ktx2`,
    }
    const [gltf, floor, land, files] = await Promise.all([
      stage.loadModel(`${DIR}temple.glb`, MODEL_BYTES, on.progress),
      loadFloor(`${DIR}walk.bin`, signal, -1),
      loadLand(`${DIR}land.bin`, signal),
      loadPictures(stage, pictures, `${DIR}sky/`),
      loadLettering(),
    ])
    stage.stopIfClosed()
    const { wind } = buildScenery(stage, gltf.scene, files, land)
    const reach = (x, z) => Math.max(builtAt(x, z), floor.groundAt(x, z) ?? land.heightAt(x, z))
    return await createVisit(stage, {
      places,
      floor,
      topAt: (x, z) => reach(x, z) + 1.25, // a throw clears the platform's edge, and all that is no higher
      hides: (x, z, y) => reach(x, z) > y,
      start: START,
      upright: { yaw: -0.6, pitch: 0 }, // a narrow screen shows the temple alone
      edge: -0.2, // the far corner of the shrine on the left
      pace: { walkSpeed: 2.8, runSpeed: 6, throwSpeed: 9.5 },
      sun: SUN,
      wind,
      on,
    })
  } catch (err) {
    stage.dispose()
    throw err
  }
}
