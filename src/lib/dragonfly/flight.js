// The flight: a 360° film all around the visitor's head, and the fade to black on
// either side of it.
//
// The film is DIC's own, seen from a passenger's seat: take-off, a city, landing on
// another roof. It comes from the app with three things put right. Two of its three
// shots had been trimmed to 337.5° in editing, which left a cut down the seat behind
// the visitor; they are full circles again. The stretches of black at both ends are
// gone, since the page fades by itself. And its sound, which had been taken from
// someone else's news report, is replaced by one made for it.
import * as THREE from 'three'

const DIR = '/videos/dragonfly/'
const LARGE = { file: 'flight-4k.mp4', codecs: 'avc1.640033', width: 3840, height: 1920, bitrate: 5.4e6 }
const SMALL = { file: 'flight-2k.mp4' } // 2560 x 1280, for phones and slower computers
const RATE = 25 // pictures a second
const FADE = 0.8 // seconds
const FRONT = -Math.PI / 2 // turns the middle of the picture, the way the seat faces, to where yaw 0 looks

// The large film where it will play smoothly, the small one everywhere else.
async function pick(wanted) {
  if (!wanted || navigator.connection?.saveData) return SMALL
  const { codecs, width, height, bitrate } = LARGE
  const video = { contentType: `video/mp4; codecs="${codecs}"`, width, height, bitrate, framerate: RATE }
  const can = await navigator.mediaCapabilities?.decodingInfo({ type: 'file', video }).catch(() => null)
  return !can || (can.supported && can.smooth) ? LARGE : SMALL
}

/* `changed` is told { waiting, paused } whenever either changes; `failed` that the
   film can't be shown at all. */
export async function createFlight(stage, { large, changed, failed }) {
  const { undo, listen, scene } = stage
  let source = await pick(large)

  const video = document.createElement('video')
  video.playsInline = true
  video.preload = 'none'
  const texture = new THREE.VideoTexture(video)
  texture.colorSpace = THREE.SRGBColorSpace
  const film = new THREE.Mesh(
    new THREE.SphereGeometry(10, 96, 64).scale(-1, 1, 1), // inside out
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false })
  )
  film.visible = false
  film.frustumCulled = false

  const dark = { value: 0 }
  const veil = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: { dark },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', // over the whole picture, for either eye
      fragmentShader: 'uniform float dark;\nvoid main() { gl_FragColor = vec4(0.0, 0.0, 0.0, dark); }',
    })
  )
  veil.frustumCulled = false
  veil.renderOrder = 100
  veil.visible = false
  let closing = false
  scene.add(film, veil)

  let under = false // a flight is on, or about to be
  let shown = -1
  const say = () => changed({ waiting: under && (video.readyState < 3 || video.seeking), paused: under && video.paused })
  for (const type of ['waiting', 'playing', 'pause', 'canplay', 'seeked']) listen(video, type, say)

  const load = () => {
    if (video.src) return
    video.src = DIR + source.file
    video.preload = 'auto'
    video.load()
  }
  const play = () =>
    video.play().catch((err) => {
      if (err.name !== 'NotAllowedError' || video.muted) return // the 'error' event sees to the rest
      video.muted = true // no sound without a click the browser believes in
      video.play().catch(() => {})
    })
  listen(video, 'error', () => {
    if (!video.src) return // put away below
    const { currentTime } = video
    video.removeAttribute('src') // so that it is fetched afresh the next time
    if (source === LARGE) {
      source = SMALL
      load()
      if (!under) return
      video.currentTime = currentTime // carries on from where the large one broke off
      play()
    } else if (under) failed()
  })
  // Phones put their screens out after half a minute that nobody touches them.
  let awake = null
  const stayAwake = (on) => {
    awake?.then((lock) => lock?.release())
    awake = on ? navigator.wakeLock?.request('screen').catch(() => null) : null
  }
  listen(video, 'playing', () => stayAwake(true))
  listen(video, 'pause', () => stayAwake(false))
  // nobody wants to hear a flight from a tab they have left
  let left = false
  listen(document, 'visibilitychange', () => {
    if (!under || stage.renderer.xr.isPresenting) return
    if (document.hidden && !video.paused) {
      left = true
      video.pause()
    } else if (!document.hidden && left) {
      left = false
      play()
    }
  })
  undo(() => {
    under = false
    stayAwake(false)
    video.pause()
    video.removeAttribute('src')
    video.load() // lets go of the download too
  })

  return {
    load,
    /* Has to be called from a click or a trigger: only then may there be sound. */
    begin(sound) {
      under = true
      load()
      video.muted = !sound
      if (video.currentTime) video.currentTime = 0
      play()
      say()
    },
    end() {
      under = false
      video.pause()
      film.visible = false
      say()
    },
    toggle() {
      if (video.paused) play()
      else video.pause()
    },
    setSound: (on) => { video.muted = !on },
    /* Puts the visitor in the seat, facing the way they are looking. */
    show(yaw) {
      film.rotation.y = FRONT + yaw
      film.visible = true
    },
    follow(camera, inHeadset) {
      camera.getWorldPosition(film.position)
      // some browsers stop announcing a film's pictures while a headset is worn
      const picture = Math.floor(video.currentTime * RATE)
      if (!inHeadset || picture === shown) return
      shown = picture
      texture.needsUpdate = true
    },
    get running() { return !video.paused && video.readyState >= 3 && video.currentTime > 0 },
    get over() { return video.ended || video.duration - video.currentTime < FADE },

    // ── Fading to black and back ──
    dim: () => { closing = true },
    clear: () => { closing = false },
    get isDark() { return dark.value === 1 },
    fade(dt) {
      dark.value = THREE.MathUtils.clamp(dark.value + (closing ? dt : -dt) / FADE, 0, 1)
      veil.visible = dark.value > 0
    },
  }
}
