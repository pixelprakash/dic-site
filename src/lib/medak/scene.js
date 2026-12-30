// The Medak Cathedral experience.
//
// A web rebuild of DIC's Unity/Quest app: a walk up the garden path to the cathedral at
// Medak and all the way round it. The church is the app's photo scan, made about a tenth
// as heavy for the web, and visitors start and may walk where they do in the app.
//
// Different from the app: holes that the scan had in porches, roofs and pillars are
// closed. The garden, the path, the steps and the walls round the court are drawn anew,
// because the app's come from kits that can't be passed on over the web; so is the sky.
// And there are signs to read (see lib/outdoors/signs.js), which the app has not.
//
// Loaded on demand by MedakViewer, so none of this (or three.js) is part of an ordinary
// page visit. What it shares with other outdoor places is in lib/outdoors.
import { loadLettering } from '../boards'
import { loadPictures } from '../outdoors/files'
import { loadFloor } from '../outdoors/floor'
import { createVisit } from '../outdoors/visit'
import { createStage } from '../walkthrough'
import { buildScenery, SUN } from './scenery'

const DIR = '/models/medak/'
const MODEL_BYTES = 6.7e6 // for the progress bar when the server doesn't say
const START = { x: 0, z: -42, yaw: Math.PI, pitch: 0.2 } // on the path, facing the church, as in the app

export async function createMedakScene({ container, places, signal, on }) {
  const stage = createStage({ container, signal, fov: 68, far: 900 })
  try {
    stage.camera.near = 0.1 // nothing comes closer, and far things are told apart better
    stage.camera.updateProjectionMatrix()
    const pictures = { light: 'light.ktx2', plants: 'plants.ktx2', meadow: 'meadow.ktx2', tint: 'tint.webp' }
    const [gltf, floor, files] = await Promise.all([
      stage.loadModel(`${DIR}medak.glb`, MODEL_BYTES, on.progress),
      loadFloor(`${DIR}walk.bin`, signal),
      loadPictures(stage, Object.fromEntries(Object.entries(pictures).map(([k, f]) => [k, DIR + f])), `${DIR}sky/`),
      loadLettering(),
    ])
    stage.stopIfClosed()
    const { wind } = buildScenery(stage, gltf.scene, files, floor)
    // a thrown pointer passes over plants, but not over the church
    const topAt = (x, z) => (floor.groundAt(x, z) ?? (Math.abs(x) < 24 && z > 12 && z < 91 ? 60 : 0)) + 1.4
    return await createVisit(stage, {
      places,
      floor,
      topAt,
      hides: (x, z) => topAt(x, z) > 20,
      start: START,
      upright: { pitch: 0.125 }, // all of the tower above the welcome card
      pace: { walkSpeed: 3.2, runSpeed: 8, throwSpeed: 11 }, // it is a long way round
      sun: SUN,
      wind,
      on,
    })
  } catch (err) {
    stage.dispose()
    throw err
  }
}
