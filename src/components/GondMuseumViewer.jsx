import { useEffect, useRef, useState } from 'react'
import '../styles/GondMuseumViewer.css'

const EYE_HEIGHT = 1.6
const MODEL_SCALE = 2
// Entrance end of the hall (the tiger panels are the far wall), centred on the walkway.
const SPAWN = { x: -0.4, z: -16.2 }
const WALK_SPEED = 2.4 // m/s
const RUN_SPEED = 4.6 // m/s, Shift held
const LOOK_SENSITIVITY = 0.0035 // radians per pixel of drag
const PITCH_LIMIT = Math.PI / 2 - 0.05

// Each name matches a node in the glTF export (confirmed still present post
// gltf-transform optimize — the mesh-merge pass combines draw calls but
// keeps named empties). Sound files are the APK's own bundled SFX,
// extracted from its FMOD bank — see the extraction notes in this repo's
// session history — and named for their subject in the original project
// (Hindi/Marathi animal names, matched to the exhibit they were clearly
// authored for: ghoda=horse, hathi=elephant, hiran=deer, machali=fish,
// morpakshi=peacock, waghoba=tiger). "Kachoba" and "Tavij" don't have an
// unambiguous mesh name to key off of — KasoPen/Medicall are this build's
// best phonetic/thematic match (tortoise totem; medicine-man's amulet) but
// that pairing is a guess, not something recovered from the original
// scene's own trigger logic (not present in this APK's extracted data).
// `title`/`description` are placards written for this rebuild — the
// original app had no extracted curatorial text to recover, so these are
// deliberately general (the animal's role in Gond belief, the Dhokra
// casting technique) rather than invented specifics about any one piece.
const EXHIBITS = [
  {
    node: '07_Hourse_01',
    file: '/audio/gond/ghoda.mp3',
    title: 'Horse (Ghoda)',
    description: 'A cast bronze horse in the Dhokra tradition — the lost-wax metal-casting craft practiced by Gond and other tribal communities of central India.',
  },
  { node: '08_Hourse_02', file: '/audio/gond/ghoda.mp3', title: 'Horse (Ghoda)', description: 'A second cast horse, in the same Dhokra lost-wax tradition.' },
  {
    node: '13_Elephant',
    file: '/audio/gond/hathi.mp3',
    title: 'Elephant (Hathi)',
    description: 'The elephant is a recurring figure in Gond folk art, often associated with strength and prosperity.',
  },
  {
    node: '10_Deer_01',
    file: '/audio/gond/hiran.mp3',
    title: 'Deer (Hiran)',
    description: 'Forest animals like the deer are central to Gond visual storytelling, reflecting a close relationship with the surrounding woodland.',
  },
  { node: '12_Dear_02', file: '/audio/gond/hiran.mp3', title: 'Deer (Hiran)', description: 'A second deer figure, cast in the same Dhokra tradition.' },
  {
    node: '14_Fish',
    file: '/audio/gond/machali.mp3',
    title: 'Fish (Machali)',
    description: 'A motif tied to rivers and water bodies significant to Gond settlements, common across the region’s folk and tribal art.',
  },
  { node: '16_Fish', file: '/audio/gond/machali.mp3', title: 'Fish (Machali)', description: 'A second fish figure from the collection.' },
  {
    node: '06_Bird',
    file: '/audio/gond/morpakshi.mp3',
    title: 'Peacock (Mor)',
    description: 'The peacock appears widely across Gond art as a decorative and symbolic motif.',
  },
  {
    node: 'Tiger_01',
    file: '/audio/gond/waghoba.mp3',
    title: 'Tiger (Waghoba)',
    description: 'Waghoba, the tiger deity, is worshipped across Gond and neighbouring tribal communities as a guardian spirit of the forest.',
  },
  {
    node: '02_KasoPen',
    file: '/audio/gond/kachoba.mp3',
    title: 'Kaso Pen',
    description: 'A totemic figure from Gond ancestral/clan-deity (Pen) tradition — the exact identity of this particular piece wasn’t recoverable from the source material.',
  },
  { node: '01_RajulPen', title: 'Rajul Pen', description: 'A figure from the Gond Pen (clan-deity) tradition.' },
  { node: '03_Nagoba', title: 'Nagoba', description: 'Nagoba is the snake deity of the Mesram clan of the Gonds, honoured at the annual Nagoba Jatra festival.' },
  {
    node: '17_Medicall',
    file: '/audio/gond/tavij.mp3',
    title: 'Healing Figure',
    description: 'Associated with traditional Gond medicinal and protective practice — this piece’s specific narrative wasn’t recoverable from the source material.',
  },
  {
    node: '11_Diya',
    file: '/audio/gond/dhupli_lamp.mp3',
    title: 'Diya (Lamp)',
    description: 'An oil lamp, used across Indian traditions in ritual and everyday lighting alike.',
  },
  {
    node: '09_Dog',
    title: 'Dog',
    description: 'A cast figure recovered from the project’s Blender source file — absent from the original Unity/Oculus build, added here for the first time.',
  },
  { node: '04_Pipeblower', title: 'Pipe and Pipe-blower', description: 'A blowing pipe used in the metal-casting craft.' },
  { node: '05_More', title: 'More' },
  { node: '15_Jar', title: 'Measuring Jar' },
  { node: '18_Bell', title: 'Bell' },
  { node: '19_Dec_01', title: 'Decorative Motif' },
  { node: '20_Dec_02', title: 'Decorative Motif' },
  ...[1, 2, 3, 4].map((n) => ({ node: `Bell_0${n}`, title: 'Hand Bell', description: 'A cast bell hung on chains — Dhokra bell-metal casting is one of the craft’s best-known products.' })),
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({ node: `RoundBell_0${n}`, title: 'Round Bell', description: 'A small cast bell hung on chains.' })),
]
const INFO_RADIUS = 2.4 // metres — standing this close shows an artefact's card
const LISTEN_RADIUS = 7 // metres — clicking an artefact from further does nothing
const WALL_GAP = 0.4 // metres — how close to a wall a visitor can walk
const mouseUser = () => typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches
// The background music heard through the original experience: a field
// recording of about six and a half minutes, looped. It is streamed by an
// <audio> element rather than decoded whole, which would take some 140 MB.
const MUSIC_FILE = '/audio/gond/zoom0084_lr.mp3'
const MUSIC_VOLUME = 0.3
const MUSIC_DUCKED = 0.08 // while an artefact's sound plays
const EXHIBIT_VOLUME = 0.85
const VIDEO_PREVIEW_RADIUS = 6 // metres — screens only decode/play (muted) once you're this close
const VIDEO_INTERACT_RADIUS = 9 // metres — clicking a screen from further than this does nothing
const CLICK_MAX_MOVEMENT = 6 // px — a pointer down→up further than this counts as a look-drag, not a click
const CLICK_MAX_DURATION = 400 // ms

// The Gond Virtual Museum experience — a glTF export of the DIC's Gond folk-art
// museum diorama (originally a Unity/Oculus build), with a WebXR "Enter VR"
// button layered on top. Unlike Model3DViewer's on-demand rendering (which
// only repaints on pointer/wheel events to save battery on a static object
// viewer), WebXR requires the renderer to drive its own loop via
// renderer.setAnimationLoop — a session's frames are scheduled by the XR
// device, not by page events — so this component renders continuously for as
// long as it's mounted.
//
// Movement is a hand-rolled first-person walker rather than OrbitControls —
// OrbitControls orbits the camera *around* a fixed target point (so dragging
// just spins you in place, and there's no way to translate through the room
// at all, which is the actual complaint this replaces). Look is yaw/pitch
// from pointer drag; movement is WASD/arrow keys (desktop) or an on-screen
// joystick (touch, but it works with a mouse too), both feeding the same
// forward/right vectors derived from yaw alone — pitch is deliberately left
// out of the movement basis so looking up/down doesn't tilt your walking
// direction into the floor or ceiling, same as any FPS-style walk control.
// None of that keyboard/joystick input exists once a headset is actually on,
// though — an earlier version of this file left VR sessions able to look
// around via head tracking but with no way to move at all. VR locomotion is
// real controller-based teleport instead (see the controller setup and
// teleportTo below): hold a trigger to aim a ray at the floor, release to
// teleport there — matching the "Teleportation Ray"/"Reticle" objects found
// on the source app's own XR Origin rig, i.e. this was thumbstick/trigger
// teleport originally, not smooth walking. Aiming at a video screen instead
// of the floor and releasing opens it, the VR equivalent of the desktop
// click-a-screen interaction.
export default function GondMuseumViewer({ src, fill = false, duckAudio = false, musicOn = true, documentaries = [], onOpenVideo }) {
  const stageRef = useRef(null)
  const joystickBaseRef = useRef(null)
  const joystickKnobRef = useRef(null)
  const reticleRef = useRef(null)
  const cleanupRef = useRef(null)
  const musicRef = useRef(null)
  const speakingRef = useRef(null) // the artefact whose sound is playing
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [progress, setProgress] = useState(0)
  const [activeExhibit, setActiveExhibit] = useState(null) // { title, description, key, hasSound } | null
  const [entered, setEntered] = useState(false) // past the welcome card
  const [aim, setAim] = useState(null) // what a click would do right now
  const [speaking, setSpeaking] = useState(null) // key of the artefact sounding
  const [vrReady, setVrReady] = useState(false)
  const [mouse] = useState(mouseUser)
  const playRef = useRef(null) // plays an artefact's sound by key (the card's button)

  // ── Background music ──
  // Starts as soon as the experience opens (the click that opened it is the
  // gesture browsers require); if the browser still refuses, the first touch of
  // the room starts it. It stops while a documentary plays and when switched off.
  const duckAudioRef = useRef(duckAudio)
  const musicOnRef = useRef(musicOn)
  useEffect(() => {
    const music = new Audio(MUSIC_FILE)
    music.loop = true
    music.volume = MUSIC_VOLUME
    musicRef.current = music
    const start = () => {
      if (musicOnRef.current && !duckAudioRef.current && music.paused) music.play().catch(() => {})
    }
    start()
    window.addEventListener('pointerdown', start)
    window.addEventListener('keydown', start)
    return () => {
      window.removeEventListener('pointerdown', start)
      window.removeEventListener('keydown', start)
      music.pause()
      music.removeAttribute('src')
      musicRef.current = null
    }
  }, [])

  useEffect(() => {
    duckAudioRef.current = duckAudio
    musicOnRef.current = musicOn
    const music = musicRef.current
    if (duckAudio && speakingRef.current?.isPlaying) speakingRef.current.stop()
    if (!music) return
    if (duckAudio || !musicOn) music.pause()
    else music.play().catch(() => {})
  }, [duckAudio, musicOn])

  // onOpenVideo is a fresh arrow function from the parent on every render —
  // read through a ref inside the load effect instead of listing it as a
  // dependency, so a parent re-render (e.g. opening the documentaries menu)
  // doesn't tear down and reload the whole three.js scene.
  const onOpenVideoRef = useRef(onOpenVideo)
  useEffect(() => {
    onOpenVideoRef.current = onOpenVideo
  }, [onOpenVideo])

  useEffect(() => {
    let cancelled = false
    const container = stageRef.current
    if (!container) return undefined

    ;(async () => {
      try {
        const [THREE, { GLTFLoader }, { MeshoptDecoder }, { VRButton }, { XRControllerModelFactory }] = await Promise.all([
          import('three'),
          import('three/addons/loaders/GLTFLoader.js'),
          import('three/addons/libs/meshopt_decoder.module.js'),
          import('three/addons/webxr/VRButton.js'),
          import('three/addons/webxr/XRControllerModelFactory.js'),
        ])
        if (cancelled) return

        const scene = new THREE.Scene()
        scene.background = new THREE.Color('#1a1714')

        // 50° read as a narrow "peephole" on a flat desktop screen — a
        // headset's own effective FOV is much wider than that, so this was
        // actively working against the "feels like the real thing" ask.
        // 75° is a common approximation for a VR-like field of view on a
        // regular monitor without fisheye distortion creeping in.
        const camera = new THREE.PerspectiveCamera(
          75,
          container.clientWidth / container.clientHeight,
          0.05,
          500
        )
        camera.rotation.order = 'YXZ'

        const renderer = new THREE.WebGLRenderer({ antialias: true })
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
        renderer.setSize(container.clientWidth, container.clientHeight)
        renderer.outputColorSpace = THREE.SRGBColorSpace
        renderer.xr.enabled = true
        // 'local-floor' reports headset height relative to the real floor
        // (the default 'local' space can leave you floating or sunk into
        // the ground depending on the device) — matches how the original
        // Quest build would have tracked a standing/room-scale player.
        renderer.xr.setReferenceSpaceType('local-floor')
        container.appendChild(renderer.domElement)
        renderer.domElement.classList.add('gond-viewer__canvas')

        // Offered only where it works: elsewhere the button just read
        // "VR NOT SUPPORTED".
        let vrButton = null
        const canVR = await navigator.xr?.isSessionSupported('immersive-vr').catch(() => false)
        if (cancelled) return
        if (canVR) {
          vrButton = VRButton.createButton(renderer)
          vrButton.classList.add('gond-viewer__vr-button')
          container.appendChild(vrButton)
          setVrReady(true)
        }

        // ── VR controllers: models + aim rays + teleport locomotion ──
        // The previous version of this viewer only ever moved the camera
        // via keyboard/joystick — which don't exist once a headset is on,
        // so putting one on left you able to look around but completely
        // unable to move. The source Unity scene's own XR Origin rig had
        // "Left/Right Teleportation Ray" and "Reticle" objects under each
        // hand — i.e. the original was thumbstick/trigger teleport, the
        // standard comfort-locomotion pattern for Quest, not smooth
        // walking. This reproduces that: hold a controller's trigger to
        // aim a ray at the floor, release to teleport there; aiming at a
        // video screen and releasing opens it instead of teleporting.
        const controllerModelFactory = new XRControllerModelFactory()
        const RAY_LENGTH = 8
        const rayGeometry = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0, 0, -RAY_LENGTH),
        ])
        const reticleGeometry = new THREE.RingGeometry(0.18, 0.24, 32).rotateX(-Math.PI / 2)
        const reticleMaterial = new THREE.MeshBasicMaterial({ color: 0xe0533d, transparent: true, opacity: 0.9 })

        const controllers = [0, 1].map((i) => {
          const controller = renderer.xr.getController(i)
          const ray = new THREE.Line(rayGeometry, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 }))
          ray.name = 'ray'
          ray.visible = false
          controller.add(ray)
          scene.add(controller)

          const grip = renderer.xr.getControllerGrip(i)
          grip.add(controllerModelFactory.createControllerModel(grip))
          scene.add(grip)

          const reticle = new THREE.Mesh(reticleGeometry, reticleMaterial)
          reticle.visible = false
          scene.add(reticle)

          const state = { controller, grip, ray, reticle, selecting: false, floorHit: null, screenHit: null, artefactHit: null }

          const onSelectStart = () => { state.selecting = true }
          const onSelectEnd = () => {
            state.selecting = false
            ray.visible = false
            reticle.visible = false
            if (state.screenHit) {
              onOpenVideoRef.current?.(state.screenHit.doc)
              state.screenHit = null
            } else if (state.artefactHit) {
              choose(state.artefactHit)
              state.artefactHit = null
              state.floorHit = null
            } else if (state.floorHit) {
              teleportTo(state.floorHit.x, state.floorHit.z)
              state.floorHit = null
            }
          }
          controller.addEventListener('selectstart', onSelectStart)
          controller.addEventListener('selectend', onSelectEnd)
          state.dispose = () => {
            controller.removeEventListener('selectstart', onSelectStart)
            controller.removeEventListener('selectend', onSelectEnd)
          }
          return state
        })

        // Moves the player within a live XR session by offsetting the
        // reference space — the canonical WebXR teleport technique (see
        // three.js's own webxr_vr_teleport example). This can't just set
        // camera.position the way desktop movement does: while presenting,
        // three.js overwrites the camera's transform every frame from the
        // real headset pose, so anything written to it directly would be
        // discarded on the next frame.
        const teleportTo = (x, z) => {
          const baseSpace = renderer.xr.getReferenceSpace()
          if (!baseSpace || typeof XRRigidTransform === 'undefined') return
          const dx = x - camera.position.x
          const dz = z - camera.position.z
          const transform = new XRRigidTransform({ x: -dx, y: 0, z: -dz })
          renderer.xr.setReferenceSpace(baseSpace.getOffsetReferenceSpace(transform))
        }

        // Reused every frame for controller-aim raycasts, rather than
        // allocating fresh objects per frame.
        const controllerAimMatrix = new THREE.Matrix4()
        const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
        const floorHitPoint = new THREE.Vector3()

        // Colors here are pulled from the original lighting rig recovered
        // from the design's Blender source file (Gond_Musium_with_Light2.blend):
        // 61 real spotlights, all pure white (1,1,1), plus 26 point lights
        // in a warm amber accent tone (~0xffa36d) for lamp/diya glow. That
        // file's full rig isn't reproduced as real lights here — the room's
        // textures are Unity-baked lightmaps (lighting already painted into
        // the diffuse maps), so 87 additional dynamic lights on top would
        // double-light everything for a real performance cost. What's used
        // instead is just the *palette* it revealed: the key light was
        // previously a guessed warm off-white — swapped to actual neutral
        // white to match the real spotlights, with the amber now carried by
        // the fill light instead of also being neutral.
        // Bumped up from the first pass (0.5/1.1/0.45) — the room's own
        // textures are Unity-baked lightmaps already painted quite dark
        // (mood-lit museum spotlighting), and stacking a subtle add-on
        // read as barely-lit on an SDR desktop monitor rather than
        // atmospheric. This keeps the same palette (neutral key, warm
        // amber fill) just turned up enough to actually see the room.
        scene.add(new THREE.AmbientLight(0xffffff, 1.1))
        const key = new THREE.DirectionalLight(0xffffff, 1.8)
        key.position.set(2, 4, 2)
        scene.add(key)
        const fillLight = new THREE.DirectionalLight(0xffa36d, 0.75)
        fillLight.position.set(-2, 2, -2)
        scene.add(fillLight)

        const loader = new GLTFLoader()
        loader.setMeshoptDecoder(MeshoptDecoder)

        const gltf = await new Promise((resolve, reject) => {
          loader.load(
            src,
            resolve,
            (evt) => {
              if (evt.total) setProgress(Math.round((evt.loaded / evt.total) * 100))
            },
            reject
          )
        })
        if (cancelled) return

        const model = gltf.scene

        // The export's own coordinate space (Unity meters, floor near y=0)
        // is kept as-is rather than recentered/rescaled like the FBX viewer —
        // this scene is a walkable room, not a single inspectable object, so
        // its real-world scale is exactly what a "stand inside it" VR view
        // needs.
        // The source file is at half the scale the museum was built to (the
        // elephant is exactly 0.5x its size in the original Unity build), so
        // artefacts would sit on 0.6m pedestals under a 1.6m-tall visitor.
        model.scale.setScalar(MODEL_SCALE)
        scene.add(model)
        // A freshly-added object's matrixWorld isn't computed until the
        // renderer's next render pass — calling getWorldPosition() on any of
        // its children before that returns each one's stale default
        // (effectively ~(0,0,0), not its real place in the room). Every
        // exhibit below was resolving to nearly the same wrong point, right
        // next to the spawn position — meaning all of them read as "in
        // range" simultaneously the moment the experience opened, and every
        // clip fired at once (staggered only by how long each one took to
        // download/decode, which is exactly the "one after another in the
        // background" symptom this fixes).
        model.updateMatrixWorld(true)

        // ── Audio: each artefact's own sound, played when it is chosen ──
        // (The background music is separate, above.)
        const listener = new THREE.AudioListener()
        camera.add(listener)
        const audioLoader = new THREE.AudioLoader()

        const exhibitTriggers = EXHIBITS.map(({ node, file, title, description }) => {
          const target = model.getObjectByName(node)
          if (!target) return null
          const worldPos = new THREE.Vector3()
          target.getWorldPosition(worldPos)

          let audio = null
          if (file) {
            audio = new THREE.PositionalAudio(listener)
            audio.setRefDistance(1.5)
            audio.setRolloffFactor(2)
            audio.setVolume(EXHIBIT_VOLUME)
            audioLoader.load(file, (buffer) => audio.setBuffer(buffer))
            const anchor = new THREE.Object3D()
            anchor.position.copy(worldPos)
            anchor.add(audio)
            scene.add(anchor)
          }
          // what a click has to land on: the artefact itself, a little generously
          const box = new THREE.Box3().setFromObject(target)
          if (box.isEmpty()) box.setFromCenterAndSize(worldPos, new THREE.Vector3(0.6, 0.6, 0.6))
          box.expandByScalar(0.08)
          return { key: node, position: worldPos, box, audio, hasSound: Boolean(audio), title, description }
        }).filter(Boolean)

        // ── In-world documentary video screens ──
        // Each screen is a plane textured with a live <video> element via
        // THREE.VideoTexture. The video elements are never attached to the
        // DOM (three.js only needs them as a frame source) and start with
        // preload="none" — nothing downloads until a visitor actually walks
        // close enough for the proximity check below to call .play(). See
        // gondDocumentaries.js for why these positions are a curatorial
        // choice rather than a recovered original layout.
        const videoScreens = documentaries
          .filter((doc) => doc.screenPosition)
          .map((doc) => {
            const videoEl = document.createElement('video')
            videoEl.src = doc.file
            videoEl.loop = true
            videoEl.muted = true // in-world preview is silent; opening it via onOpenVideo plays the real thing with sound
            videoEl.playsInline = true
            videoEl.preload = 'none'

            const texture = new THREE.VideoTexture(videoEl)
            texture.colorSpace = THREE.SRGBColorSpace

            const screenMesh = new THREE.Mesh(
              new THREE.PlaneGeometry(2.4, 1.35),
              new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide })
            )
            const bezel = new THREE.Mesh(
              new THREE.PlaneGeometry(2.7, 1.6),
              new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.7, side: THREE.DoubleSide })
            )
            bezel.position.z = -0.02
            screenMesh.add(bezel)

            const [x, y, z] = doc.screenPosition
            screenMesh.position.set(x, y, z)
            // Face the room's central north–south corridor (the x=0 line)
            // at the same height/z — material is DoubleSide specifically so
            // this doesn't need to fight lookAt's forward-axis convention.
            screenMesh.lookAt(0, y, z)

            scene.add(screenMesh)
            return { mesh: screenMesh, video: videoEl, doc }
          })
        const raycaster = new THREE.Raycaster()

        // The side walls curve, and a flat screen hung at one fixed distance
        // had part of itself inside them: only part of its film showed. Each
        // screen is brought towards the middle of the hall until the whole of
        // it, frame included, is in front of the nearest point of wall.
        const wall = model.getObjectByName('WALL')
        if (wall) {
          const from = new THREE.Vector3()
          const towards = new THREE.Vector3()
          for (const { mesh } of videoScreens) {
            const side = Math.sign(mesh.position.x) || 1
            let nearest = Math.abs(mesh.position.x)
            for (let i = 0; i <= 8; i += 1) {
              for (const dy of [-0.8, -0.4, 0, 0.4, 0.8]) {
                from.set(0, mesh.position.y + dy, mesh.position.z - 1.35 + (i * 2.7) / 8)
                raycaster.set(from, towards.set(side, 0, 0))
                const hit = raycaster.intersectObject(wall, true)[0]
                if (hit && hit.distance > 2) nearest = Math.min(nearest, hit.distance)
              }
            }
            mesh.position.x = side * (nearest - 0.08)
            mesh.updateMatrixWorld(true)
          }
        }
        const screenMeshes = videoScreens.map((s) => s.mesh)

        // Soft wander limit, not real collision (no per-frame raycasting
        // against ~900k triangles here) — just keeps a stray drag+hold from
        // walking someone straight out of the room and into the far dark.
        // Padded a couple of metres past the model's own extent so it never
        // clips visible geometry.
        const bounds = new THREE.Box3().setFromObject(model)
        bounds.expandByScalar(2)

        // The source Unity scene's own "XR Origin" rig (the VR play-area
        // spawn point) sits at the world origin facing +Z — using that
        // instead of a bounding-box guess opens the same way the original
        // headset experience did.
        camera.position.set(SPAWN.x, EYE_HEIGHT, SPAWN.z)
        let yaw = Math.PI // faces +Z
        let pitch = 0
        camera.rotation.set(pitch, yaw, 0)

        // ── Artefacts: one sound at a time, only when chosen ──
        const hitPoint = new THREE.Vector3()
        const exhibitUnder = (ray) => {
          let found = null
          let best = LISTEN_RADIUS
          for (const trigger of exhibitTriggers) {
            if (!ray.intersectBox(trigger.box, hitPoint)) continue
            const dist = ray.origin.distanceTo(hitPoint)
            if (dist < best) {
              best = dist
              found = trigger
            }
          }
          return found
        }
        let chosen = null // its card stays up until the visitor walks away
        const choose = (trigger) => {
          const was = speakingRef.current
          const silencing = was === trigger.audio && was?.isPlaying // chosen again
          if (was?.isPlaying) was.stop()
          chosen = trigger
          speakingRef.current = null
          if (!silencing && trigger.audio?.buffer) {
            trigger.audio.play()
            speakingRef.current = trigger.audio
          }
        }
        playRef.current = (key) => {
          const trigger = exhibitTriggers.find((t) => t.key === key)
          if (!trigger) return
          if (listener.context.state === 'suspended') listener.context.resume()
          choose(trigger)
        }

        // ── Walking: walls are solid ──
        const wallRay = new THREE.Raycaster()
        const heading = new THREE.Vector3()
        const clear = (dx, dz) => {
          const length = Math.hypot(dx, dz)
          if (!wall || length < 1e-5) return true
          wallRay.set(camera.position, heading.set(dx / length, 0, dz / length))
          wallRay.far = length + WALL_GAP
          return wallRay.intersectObject(wall, true).length === 0
        }

        // ── What would a click do? (the pointer, or the centre on touch) ──
        const pointer = new THREE.Vector2(0, 0)
        const aimRay = new THREE.Raycaster()
        let lastAim = null
        let lastSpoken = null
        let frame = 0
        const lookForTarget = () => {
          aimRay.setFromCamera(pointer, camera)
          const hit = screenMeshes.length ? aimRay.intersectObjects(screenMeshes, true)[0] : null
          let next = null
          if (hit) {
            if (camera.position.distanceTo(hit.point) <= VIDEO_INTERACT_RADIUS) {
              const screen = videoScreens.find((s) => s.mesh === hit.object || s.mesh === hit.object.parent)
              if (screen) next = { action: 'watch', name: screen.doc.title }
            }
          } else {
            const artefact = exhibitUnder(aimRay.ray)
            if (artefact) next = { action: artefact.hasSound ? 'hear' : 'see', name: artefact.title }
          }
          const id = next ? `${next.action}:${next.name}` : null
          if (id !== lastAim) {
            lastAim = id
            setAim(next)
            renderer.domElement.classList.toggle('is-target', Boolean(next))
          }
        }

        // ── Look: pointer-drag anywhere on the canvas (yaw/pitch) ──
        // A pointer down→up with barely any movement is treated as a click
        // on whatever's under it (a video screen, via raycast) rather than
        // a look-drag — same gesture, disambiguated by how far it travelled.
        let looking = false
        let lastX = 0
        let lastY = 0
        let downX = 0
        let downY = 0
        let downTime = 0
        const onPointerDown = (e) => {
          // Belt-and-suspenders for autoplay policy: the "Launch" click is
          // several `await`s removed from where the AudioContext is created,
          // which some browsers (Safari especially) no longer count as the
          // same user gesture — leaving audio silently suspended. The first
          // real interaction with the scene itself is a safe second chance.
          if (listener.context.state === 'suspended') listener.context.resume()
          looking = true
          lastX = e.clientX
          lastY = e.clientY
          downX = e.clientX
          downY = e.clientY
          downTime = performance.now()
          renderer.domElement.setPointerCapture?.(e.pointerId)
        }
        const onPointerMove = (e) => {
          if (e.pointerType === 'mouse') {
            const r = renderer.domElement.getBoundingClientRect()
            pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
          }
          if (!looking) return
          const dx = e.clientX - lastX
          const dy = e.clientY - lastY
          lastX = e.clientX
          lastY = e.clientY
          yaw -= dx * LOOK_SENSITIVITY
          pitch -= dy * LOOK_SENSITIVITY
          pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, pitch))
        }
        const onPointerUp = (e) => {
          looking = false
          renderer.domElement.releasePointerCapture?.(e.pointerId)

          const moved = Math.hypot(e.clientX - downX, e.clientY - downY)
          const elapsed = performance.now() - downTime
          if (moved > CLICK_MAX_MOVEMENT || elapsed > CLICK_MAX_DURATION) return

          const rect = renderer.domElement.getBoundingClientRect()
          const ndc = new THREE.Vector2(
            ((e.clientX - rect.left) / rect.width) * 2 - 1,
            -((e.clientY - rect.top) / rect.height) * 2 + 1
          )
          raycaster.setFromCamera(ndc, camera)
          const hit = raycaster.intersectObjects(screenMeshes, true)[0]
          if (!hit) {
            const artefact = exhibitUnder(raycaster.ray)
            if (artefact) choose(artefact)
            return
          }
          const screen = videoScreens.find((s) => s.mesh === hit.object || s.mesh === hit.object.parent)
          if (screen && camera.position.distanceTo(screen.mesh.position) <= VIDEO_INTERACT_RADIUS) {
            onOpenVideoRef.current?.(screen.doc)
          }
        }
        renderer.domElement.addEventListener('pointerdown', onPointerDown)
        renderer.domElement.addEventListener('pointermove', onPointerMove)
        renderer.domElement.addEventListener('pointerup', onPointerUp)
        renderer.domElement.addEventListener('pointercancel', onPointerUp)

        // ── Move: WASD / arrow keys ──
        const keys = new Set()
        const MOVE_CODES = new Set([
          'KeyW', 'KeyA', 'KeyS', 'KeyD',
          'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
          'ShiftLeft', 'ShiftRight',
        ])
        const onKeyDown = (e) => {
          if (MOVE_CODES.has(e.code)) {
            keys.add(e.code)
            e.preventDefault()
          }
        }
        const onKeyUp = (e) => {
          keys.delete(e.code)
        }
        window.addEventListener('keydown', onKeyDown)
        window.addEventListener('keyup', onKeyUp)

        // ── Move: on-screen joystick (bottom-left; works with mouse too) ──
        const joyBase = joystickBaseRef.current
        const joyKnob = joystickKnobRef.current
        const joystick = { x: 0, y: 0 } // x: strafe (-1..1), y: forward (-1..1)
        let joyPointerId = null
        const JOY_RADIUS = 56 // must track .gond-viewer__joystick's size in the CSS
        const setKnob = (dx, dy) => {
          if (joyKnob) joyKnob.style.transform = `translate(${dx}px, ${dy}px)`
        }
        const onJoyDown = (e) => {
          if (listener.context.state === 'suspended') listener.context.resume()
          joyPointerId = e.pointerId
          joyBase?.setPointerCapture?.(e.pointerId)
          updateJoy(e)
          e.preventDefault()
          e.stopPropagation()
        }
        const updateJoy = (e) => {
          if (!joyBase) return
          const rect = joyBase.getBoundingClientRect()
          const cx = rect.left + rect.width / 2
          const cy = rect.top + rect.height / 2
          let dx = e.clientX - cx
          let dy = e.clientY - cy
          const dist = Math.hypot(dx, dy)
          if (dist > JOY_RADIUS) {
            dx = (dx / dist) * JOY_RADIUS
            dy = (dy / dist) * JOY_RADIUS
          }
          setKnob(dx, dy)
          joystick.x = dx / JOY_RADIUS
          joystick.y = -dy / JOY_RADIUS // up on the stick = forward
        }
        const onJoyMove = (e) => {
          if (joyPointerId === null || e.pointerId !== joyPointerId) return
          updateJoy(e)
          e.preventDefault()
          e.stopPropagation()
        }
        const onJoyUp = (e) => {
          if (joyPointerId === null || e.pointerId !== joyPointerId) return
          joyPointerId = null
          joystick.x = 0
          joystick.y = 0
          setKnob(0, 0)
        }
        joyBase?.addEventListener('pointerdown', onJoyDown)
        joyBase?.addEventListener('pointermove', onJoyMove)
        joyBase?.addEventListener('pointerup', onJoyUp)
        joyBase?.addEventListener('pointercancel', onJoyUp)

        const clock = new THREE.Clock()
        let lastInfoKey = null // which exhibit's info card is currently shown, if any
        const reticleEl = reticleRef.current
        let lastHovering = false

        renderer.setAnimationLoop(() => {
          const dt = Math.min(clock.getDelta(), 0.1) // clamp so a tab-switch stall doesn't teleport the walker

          // Keyboard input, combined with the joystick — both feed the same
          // -1..1 forward/right axes so they can be used interchangeably or
          // together.
          let forwardInput = joystick.y
          let rightInput = joystick.x
          if (keys.has('KeyW') || keys.has('ArrowUp')) forwardInput += 1
          if (keys.has('KeyS') || keys.has('ArrowDown')) forwardInput -= 1
          if (keys.has('KeyD') || keys.has('ArrowRight')) rightInput += 1
          if (keys.has('KeyA') || keys.has('ArrowLeft')) rightInput -= 1
          forwardInput = Math.max(-1, Math.min(1, forwardInput))
          rightInput = Math.max(-1, Math.min(1, rightInput))

          if (!renderer.xr.isPresenting && (forwardInput !== 0 || rightInput !== 0)) {
            const running = keys.has('ShiftLeft') || keys.has('ShiftRight')
            const speed = running ? RUN_SPEED : WALK_SPEED
            // Movement basis from yaw only (not pitch) — see file header.
            const forwardX = -Math.sin(yaw)
            const forwardZ = -Math.cos(yaw)
            const rightX = Math.cos(yaw)
            const rightZ = -Math.sin(yaw)
            const step = speed * dt
            let nx = camera.position.x + (forwardX * forwardInput + rightX * rightInput) * step
            let nz = camera.position.z + (forwardZ * forwardInput + rightZ * rightInput) * step
            nx = Math.max(bounds.min.x, Math.min(bounds.max.x, nx))
            nz = Math.max(bounds.min.z, Math.min(bounds.max.z, nz))
            const dx = nx - camera.position.x
            const dz = nz - camera.position.z
            if (clear(dx, dz)) {
              camera.position.x = nx
              camera.position.z = nz
            } else if (clear(dx, 0)) {
              camera.position.x = nx // slide along the wall
            } else if (clear(0, dz)) {
              camera.position.z = nz
            }
          }

          if (!renderer.xr.isPresenting) {
            camera.rotation.set(pitch, yaw, 0)
          }

          // VR controller aim: while a trigger is held, cast a ray from
          // that controller and show either a highlighted video screen or
          // a floor reticle — whichever it's over — so releasing knows
          // whether to open a documentary or teleport there (see
          // selectend, above, and teleportTo).
          if (renderer.xr.isPresenting) {
            for (const state of controllers) {
              if (!state.selecting) {
                state.ray.visible = false
                state.reticle.visible = false
                state.floorHit = null
                state.screenHit = null
                state.artefactHit = null
                continue
              }
              state.ray.visible = true
              controllerAimMatrix.identity().extractRotation(state.controller.matrixWorld)
              raycaster.ray.origin.setFromMatrixPosition(state.controller.matrixWorld)
              raycaster.ray.direction.set(0, 0, -1).applyMatrix4(controllerAimMatrix)

              const screenHit = screenMeshes.length ? raycaster.intersectObjects(screenMeshes, true)[0] : null
              state.artefactHit = screenHit ? null : exhibitUnder(raycaster.ray)
              if (state.artefactHit) {
                state.screenHit = null
                state.floorHit = null
                state.reticle.visible = false
              } else if (screenHit && raycaster.ray.origin.distanceTo(screenHit.point) <= VIDEO_INTERACT_RADIUS) {
                const screen = videoScreens.find((s) => s.mesh === screenHit.object || s.mesh === screenHit.object.parent)
                state.screenHit = screen ? { doc: screen.doc } : null
                state.floorHit = null
                state.reticle.visible = false
              } else if (raycaster.ray.intersectPlane(floorPlane, floorHitPoint)) {
                state.screenHit = null
                const fx = Math.max(bounds.min.x, Math.min(bounds.max.x, floorHitPoint.x))
                const fz = Math.max(bounds.min.z, Math.min(bounds.max.z, floorHitPoint.z))
                state.floorHit = { x: fx, z: fz }
                state.reticle.position.set(fx, 0.01, fz)
                state.reticle.visible = true
              } else {
                state.screenHit = null
                state.floorHit = null
                state.reticle.visible = false
              }
            }
          }

          // The info card: the artefact the visitor chose while still near it,
          // otherwise the nearest one. Walking up to something plays nothing.
          let nearest = null
          let nearestDist = INFO_RADIUS
          for (const trigger of exhibitTriggers) {
            const dist = camera.position.distanceTo(trigger.position)
            if (dist < nearestDist) {
              nearestDist = dist
              nearest = trigger
            }
          }
          if (chosen && camera.position.distanceTo(chosen.position) > LISTEN_RADIUS) chosen = null
          if (chosen) nearest = chosen
          // the music steps back while an artefact is speaking
          if (musicRef.current) musicRef.current.volume = speakingRef.current?.isPlaying ? MUSIC_DUCKED : MUSIC_VOLUME

          const nearestKey = nearest ? nearest.key : null
          if (nearestKey !== lastInfoKey) {
            lastInfoKey = nearestKey
            setActiveExhibit(
              nearest
                ? { key: nearest.key, title: nearest.title, description: nearest.description, hasSound: nearest.hasSound }
                : null
            )
          }

          // Video screens: only decode/play (muted) once a visitor is close
          // enough to plausibly be looking at one — five clips all decoding
          // at once from across the room would be pure waste. All pause
          // while the fullscreen documentary overlay is open (`duckAudio`
          // doubles as that signal here) so nothing decodes twice at once.
          for (const screen of videoScreens) {
            const dist = camera.position.distanceTo(screen.mesh.position)
            const shouldPlay = !duckAudioRef.current && dist < VIDEO_PREVIEW_RADIUS
            if (shouldPlay && screen.video.paused) {
              screen.video.play().catch(() => {})
            } else if (!shouldPlay && !screen.video.paused) {
              screen.video.pause()
            }
          }

          // Name what is under the pointer (a few times a second is plenty),
          // and light the centre dot that touch visitors aim with.
          frame += 1
          if (!renderer.xr.isPresenting && frame % 6 === 0) {
            lookForTarget()
            const hovering = lastAim !== null
            if (reticleEl && hovering !== lastHovering) {
              lastHovering = hovering
              reticleEl.classList.toggle('is-active', hovering)
            }
          }
          const spoken = speakingRef.current?.isPlaying
            ? exhibitTriggers.find((t) => t.audio === speakingRef.current)?.key ?? null
            : null
          if (spoken !== lastSpoken) {
            lastSpoken = spoken
            setSpeaking(spoken)
          }

          renderer.render(scene, camera)
        })

        setStatus('ready')

        const handleResize = () => {
          if (!container) return
          camera.aspect = container.clientWidth / container.clientHeight
          camera.updateProjectionMatrix()
          renderer.setSize(container.clientWidth, container.clientHeight)
        }
        window.addEventListener('resize', handleResize)

        cleanupRef.current = () => {
          renderer.setAnimationLoop(null)
          setActiveExhibit(null)
          controllers.forEach((state) => state.dispose())
          speakingRef.current = null
          exhibitTriggers.forEach(({ audio }) => {
            if (audio?.isPlaying) audio.stop()
          })
          videoScreens.forEach(({ video }) => {
            video.pause()
            video.removeAttribute('src')
            video.load() // releases the decoder — clearing src alone leaves it held on some browsers
          })
          window.removeEventListener('resize', handleResize)
          window.removeEventListener('keydown', onKeyDown)
          window.removeEventListener('keyup', onKeyUp)
          renderer.domElement.removeEventListener('pointerdown', onPointerDown)
          renderer.domElement.removeEventListener('pointermove', onPointerMove)
          renderer.domElement.removeEventListener('pointerup', onPointerUp)
          renderer.domElement.removeEventListener('pointercancel', onPointerUp)
          joyBase?.removeEventListener('pointerdown', onJoyDown)
          joyBase?.removeEventListener('pointermove', onJoyMove)
          joyBase?.removeEventListener('pointerup', onJoyUp)
          joyBase?.removeEventListener('pointercancel', onJoyUp)
          scene.traverse((obj) => {
            obj.geometry?.dispose?.()
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
            mats.forEach((m) => {
              m?.map?.dispose?.()
              m?.dispose?.()
            })
          })
          renderer.dispose()
          vrButton?.parentNode?.removeChild(vrButton)
          renderer.domElement.parentNode?.removeChild(renderer.domElement)
        }
      } catch (err) {
        console.error('GondMuseumViewer: load failed', err)
        if (!cancelled) setStatus('error')
      }
    })()

    return () => {
      cancelled = true
      cleanupRef.current?.()
    }
  }, [src])

  return (
    <div className={`gond-viewer ${fill ? 'gond-viewer--fill' : ''}`}>
      <div className="gond-viewer__stage" ref={stageRef}>
        {(status !== 'ready' || !entered) && (
          <div className="gond-viewer__overlay">
            {status === 'error' ? (
              <span className="gond-viewer__status">Couldn&rsquo;t load the museum experience. Please try again later.</span>
            ) : (
              <div className="gond-viewer__welcome">
                <h2>Gond Virtual Museum</h2>
                <dl>
                  <dt>Look</dt>
                  <dd>Drag the picture</dd>
                  <dt>Walk</dt>
                  <dd>{mouse ? 'W A S D or the arrow keys' : 'Use the round pad'}</dd>
                  <dt>Listen</dt>
                  <dd>{mouse ? 'Click' : 'Tap'} an artefact</dd>
                  <dt>Watch</dt>
                  <dd>{mouse ? 'Click' : 'Tap'} a film screen</dd>
                  {vrReady && (
                    <>
                      <dt>In a headset</dt>
                      <dd>Press Enter VR; point and pull the trigger</dd>
                    </>
                  )}
                </dl>
                {status === 'ready' ? (
                  <button type="button" className="gond-viewer__enter" onClick={() => setEntered(true)} autoFocus>
                    Enter the museum
                  </button>
                ) : (
                  <div className="gond-viewer__progress" role="status">
                    <span className="gond-viewer__status">Loading{progress > 0 ? `… ${progress}%` : '…'}</span>
                    <div className="gond-viewer__progress-track">
                      <div className="gond-viewer__progress-fill" style={{ width: `${progress}%` }} />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
        {/* Always mounted (not gated on `status`) so its ref exists before the
            load effect wires up its pointer handlers — the loading overlay
            sits on top and visually hides it until the model is ready. */}
        <div className="gond-viewer__joystick" ref={joystickBaseRef} aria-hidden="true">
          <div className="gond-viewer__joystick-knob" ref={joystickKnobRef} />
        </div>
        <div className="gond-viewer__reticle" ref={reticleRef} aria-hidden="true" />
        {entered && aim && (
          <p className="gond-viewer__prompt" aria-hidden="true">
            {aim.action !== 'see' && `${mouse ? 'Click' : 'Tap'} to ${aim.action}: `}
            {aim.name}
          </p>
        )}
        {entered && activeExhibit && (
          <div className="gond-viewer__info-card" role="status">
            <h4>{activeExhibit.title}</h4>
            {activeExhibit.description && <p>{activeExhibit.description}</p>}
            {activeExhibit.hasSound && (
              <button type="button" className="gond-viewer__listen" onClick={() => playRef.current?.(activeExhibit.key)}>
                {speaking === activeExhibit.key ? 'Stop sound' : 'Play sound'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
