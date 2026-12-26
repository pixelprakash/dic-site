// The roof's sounds: a light wind, and the taxis' doors. The app has none here; both
// are made for this. The flight's own sound is part of its film.
const DIR = '/audio/dragonfly/'
const WIND = 0.5

export function createSounds({ listen, renderer }) {
  const wind = new Audio()
  wind.loop = true
  wind.volume = WIND
  const door = new Audio()
  door.volume = 0.45
  let begun = false
  let on = true
  let away = false // in the air
  const settle = () => {
    const left = document.hidden && !renderer.xr.isPresenting // for another tab
    if (begun && on && !away && !left) wind.play().catch(() => {}) // blocked by the browser: the roof is simply quiet
    else wind.pause()
  }
  listen(document, 'visibilitychange', settle)
  return {
    /* Browsers allow sound only after a click, so this waits for the visitor to enter. */
    begin() {
      if (begun) return
      begun = true
      wind.src = `${DIR}wind.m4a`
      door.src = `${DIR}door.m4a`
      settle()
    },
    door(opens) {
      if (!begun || !on) return
      door.playbackRate = opens ? 1 : 0.92
      door.currentTime = 0
      door.play().catch(() => {})
    },
    quiet(value) {
      away = value
      settle()
    },
    setOn(value) {
      on = value
      settle()
    },
    dispose() {
      for (const a of [wind, door]) {
        a.pause()
        a.removeAttribute('src')
        a.load() // lets go of the download too
      }
    },
  }
}
