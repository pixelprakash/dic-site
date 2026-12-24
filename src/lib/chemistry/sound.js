// The lab's sounds: five short effects and the spoken name of every element, all
// from the app.
const DIR = '/audio/chemistry/'
const EFFECTS = { hover: 0.25, select: 0.6, correct: 0.5, wrong: 0.35, teleport: 0.5 } // how loud each is played
// The app has no recording for aluminium, manganese, erbium, gold and thallium.
// The browser says those itself, if it can speak.
const UNRECORDED = new Set([13, 25, 68, 79, 81])

export function createSound() {
  let context = null
  let on = true
  let wanted = 0 // counts the names asked for, so that only the latest is heard
  let speaking = null
  const clips = new Map()

  const clip = (file) => {
    if (!clips.has(file)) {
      clips.set(
        file,
        fetch(`${DIR}${file}.m4a`)
          .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error(`${file}: ${res.status}`))))
          .then((bytes) => context.decodeAudioData(bytes))
          .catch(() => {
            clips.delete(file) // try again next time
            return null
          })
      )
    }
    return clips.get(file)
  }

  const start = (buffer, volume, place) => {
    const source = context.createBufferSource()
    const gain = context.createGain()
    source.buffer = buffer
    gain.gain.value = volume
    source.connect(gain)
    if (place) {
      const from = context.createPanner()
      from.panningModel = 'HRTF'
      from.refDistance = 2
      from.rolloffFactor = 0.4
      from.positionX.value = place.x
      from.positionY.value = place.y
      from.positionZ.value = place.z
      gain.connect(from).connect(context.destination)
    } else gain.connect(context.destination)
    if (context.state !== 'running') context.resume().catch(() => {}) // paused by the browser
    source.start()
    return source
  }

  const hush = () => {
    wanted += 1
    try { speaking?.stop() } catch { /* it had already finished */ }
    speaking = null
    window.speechSynthesis?.cancel()
  }

  const speak = (name) => {
    const synth = window.speechSynthesis
    if (!synth) return
    const line = new SpeechSynthesisUtterance(name)
    const voices = synth.getVoices()
    line.voice = ['en-IN', 'en-GB', 'en'].map((l) => voices.find((v) => v.lang.replace('_', '-').startsWith(l))).find(Boolean) ?? null
    line.lang = line.voice?.lang ?? 'en-IN'
    line.rate = 0.9
    synth.speak(line)
  }

  return {
    /* Browsers allow sound only after a click, so this waits for the visitor to enter. */
    begin() {
      if (context) return
      const Context = window.AudioContext ?? window.webkitAudioContext
      if (!Context) return
      context = new Context()
      context.resume().catch(() => {})
      Object.keys(EFFECTS).forEach(clip)
    },
    play(effect) {
      if (!context || !on) return
      clip(effect).then((buffer) => buffer && on && start(buffer, EFFECTS[effect]))
    },
    /* Says an element's name; in a headset, from where its atom is. Asked for, it is
       said even with the sound off. */
    say(element, place = null, asked = false) {
      if (!context || !(on || asked)) return
      hush()
      const mine = wanted
      if (UNRECORDED.has(element.number)) {
        speak(element.name)
        return
      }
      clip(`names/${element.number}`).then((buffer) => {
        if (buffer && context && mine === wanted) speaking = start(buffer, 1, place)
      })
    },
    hush,
    /* Where the visitor's ears are, for sounds that come from somewhere. */
    hearFrom({ elements: m }) {
      const ears = context?.listener
      if (!ears) return
      if (ears.positionX) {
        ears.positionX.value = m[12]
        ears.positionY.value = m[13]
        ears.positionZ.value = m[14]
        ears.forwardX.value = -m[8]
        ears.forwardY.value = -m[9]
        ears.forwardZ.value = -m[10]
        ears.upX.value = m[4]
        ears.upY.value = m[5]
        ears.upZ.value = m[6]
      } else {
        ears.setPosition(m[12], m[13], m[14])
        ears.setOrientation(-m[8], -m[9], -m[10], m[4], m[5], m[6])
      }
    },
    setOn(value) {
      on = value
      if (!on) hush()
    },
    dispose() {
      on = false
      hush()
      context?.close().catch(() => {})
      context = null
    },
  }
}
