// The museum's sounds, all from the app: the music, a voice for each story and the small
// sounds of choosing, closing and teleporting.
const DIR = '/audio/gond/'
const MUSIC = { file: 'zoom0084_lr', loud: 0.3, low: 0.08 } // a field recording of six and a half minutes; low while a voice speaks
const EFFECTS = { choose: 'selection_02', close: 'close_03', teleport: 'teleport_casual' }

export function createSounds({ undo, listen }, speaking) {
  const music = new Audio()
  music.loop = true
  music.preload = 'none' // streamed once it is wanted
  music.volume = MUSIC.loud
  const voice = new Audio()
  let said = null // the story being told
  let wanted = true // whether the visitor wants music
  let entered = false
  let film = false // a film is playing, with a sound of its own

  const tell = (name) => {
    if (name === said) return
    said = name
    speaking(name)
  }
  const hush = () => {
    voice.pause()
    tell(null)
  }
  listen(voice, 'ended', () => tell(null))
  listen(voice, 'error', () => tell(null))
  const play = () => {
    if (!entered || !wanted || film) {
      music.pause()
      return
    }
    if (!music.src) music.src = `${DIR}${MUSIC.file}.mp3`
    music.play().catch(() => {}) // not allowed yet, or closed in the meantime
  }
  undo(() => {
    for (const a of [music, voice]) {
      a.pause()
      a.removeAttribute('src')
      a.load()
    }
  })

  return {
    /* Browsers allow sound only after a click, so this waits for the visitor to enter. */
    start() {
      entered = true
      play()
    },
    get music() { return wanted },
    setMusic(on) {
      wanted = on
      play()
    },
    setFilm(on) {
      film = on
      if (on) hush()
      play()
    },
    get said() { return said },
    /* Tells a piece's story from the start. */
    say(name) {
      hush()
      voice.src = `${DIR}${name}.mp3`
      tell(name)
      voice.play().catch((err) => { if (err.name === 'NotAllowedError' && said === name) tell(null) })
    },
    hush,
    effect: (name) => { if (entered) new Audio(`${DIR}${EFFECTS[name]}.mp3`).play().catch(() => {}) },
    frame(dt) {
      music.volume += ((said ? MUSIC.low : MUSIC.loud) - music.volume) * (1 - Math.exp(-5 * dt))
    },
  }
}
