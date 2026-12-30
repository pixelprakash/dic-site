import * as THREE from 'three'

/* Loads pictures of the ground, plants and colours, by name; and the sky, from a folder
   with its six sides. */
export async function loadPictures(stage, urls, sky) {
  const images = new THREE.TextureLoader()
  const names = Object.keys(urls)
  const [box, ...loaded] = await Promise.all([
    new THREE.CubeTextureLoader().setPath(sky).loadAsync(['px.webp', 'nx.webp', 'py.webp', 'ny.webp', 'pz.webp', 'nz.webp']),
    ...names.map((n) => (urls[n].endsWith('.ktx2') ? stage.ktx2 : images).loadAsync(urls[n])),
  ])
  for (const t of loaded) {
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
    t.flipY = false // they go with the models' own pictures
  }
  stage.undo(() => [box, ...loaded].forEach((t) => t.dispose()))
  return { sky: box, ...Object.fromEntries(loaded.map((t, i) => [names[i], t])) }
}
