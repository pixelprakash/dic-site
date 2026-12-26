// The Chemistry Lab experience.
//
// A web rebuild of DIC's Unity/Quest app. The room, its glassware, the element
// tiles, the sounds and the way the atoms move all come from that app; so do the
// quiz questions and the figures for each element, with its misprints put right
// (see src/data/chemistryElements.js and chemistryQuiz.js).
//
// Three things to do here: choose an element on the wall and see its atom, build
// an atom at the bench, and take the quiz on the green board. Besides those,
// anything on the tables can be picked up, and the drawers and cupboards open.
//
// Loaded on demand by ChemistryViewer, so none of this (or three.js) is part of an
// ordinary page visit. Walking, looking and the headset's controls are in
// lib/walkthrough.js.
import * as THREE from 'three'
import { ELEMENTS } from '../../data/chemistryElements'
import { createControls, createStage, EYE_HEIGHT } from '../walkthrough'
import { createAtom } from './atom'
import { createBench } from './bench'
import { createBenchtop } from './benchtop'
import * as boards from './boards'
import { createBoard, loadLettering } from '../boards'
import { createQuiz } from './quiz'
import { floorAt, furnish, topAt } from './room'
import { createSound } from './sound'
import { createTable } from './table'

const DIR = '/models/chemistry/'
const MODEL_BYTES = 7.5e6 // for the progress bar when the server doesn't say
const START = { x: 0, z: 0, yaw: -Math.PI / 2, pitch: 0.05 } // the app's XR Origin, facing the periodic table
const TABLE = { x: 8.537, z: 0.13, w: 3.25 }

const at = (x, y, z) => new THREE.Vector3(x, y, z)

// What there is to go to: its middle, half its width and height, the way a visitor
// faces to see it, and how much of a phone's screen its card takes (Chemistry.css).
const QUIZ = { x: -8.514, y: 2, z: 0, w: 2.6, h: 1.1, yaw: Math.PI / 2, card: 0.46 }
const BENCH = { x: 5.62, y: 1.27, z: -4.85, w: 1.85, h: 0.95, yaw: 0, card: 0.52 }
const BENCH_NARROW = { ...BENCH, x: 5.05, w: 1.2 } // on a phone the card stands in for the bench's easel

export async function createChemistryScene({ container, signal, on }) {
  const stage = createStage({ container, signal, far: 40 })
  const { undo, dispose, stopIfClosed, scene, camera, canvas } = stage
  try {
    const [gltf, places, picture] = await Promise.all([
      stage.loadModel(`${DIR}lab.glb`, MODEL_BYTES, on.progress),
      fetch(`${DIR}lab.json`, { signal }).then((res) => (res.ok ? res.json() : Promise.reject(new Error(`lab.json: ${res.status}`)))),
      stage.ktx2.loadAsync(`${DIR}tiles.ktx2`),
      loadLettering(),
    ])
    stopIfClosed()

    const sound = createSound()
    undo(() => sound.dispose())
    const room = furnish(stage, gltf.scene, places)
    const table = createTable(stage, picture)
    const atom = createAtom(stage)

    const easel = createBoard(stage, { width: 1.35, height: 0.68, sharp: 1066, at: at(3.912, 1.367, 3.196), facing: at(0.386, 0.067, -0.92) })
    const benchBoard = createBoard(stage, { width: 1.02, height: 0.68, sharp: 1040, at: at(6.857, 1.25, -4.888), facing: at(-0.489, 0.067, 0.87) })
    const greenBoard = createBoard(stage, { width: 4.9, height: 1.75, sharp: 418, at: at(-8.5, 1.985, 0), facing: at(1, 0, 0) })
    const clock = createBoard(stage, { width: 0.5, height: 0.18, sharp: 418, at: at(-8.498, 2.72, -2.05), facing: at(1, 0, 0) })
    const cover = createBoard(stage, { width: 2.4, height: 0.9, sharp: 418, at: at(8.53, 1.9, 0), facing: at(-1, 0, 0) })
    const drawnOn = [easel, benchBoard, greenBoard, cover]

    // ── Going places on a screen. In a headset the visitor moves; nothing moves them ──
    let doing = null // 'element' | 'quiz' | 'bench': what the page has a card open for
    let before = null // where the visitor stood when they opened it

    const travel = (view) => {
      if (controls.inHeadset) return
      const from = controls.view()
      const far = Math.hypot(view.x - from.x, view.z - from.z)
      let clear = true
      for (let t = 0; t < 1; t += 0.15 / Math.max(0.15, far)) clear &&= floorAt(from.x + (view.x - from.x) * t, from.z + (view.z - from.z) * t) !== null
      if (clear) controls.glideTo(view, THREE.MathUtils.clamp(0.6 + far * 0.16, 0.8, 2))
      else {
        // furniture in the way: a blink, rather than a walk through it
        if (!stage.calm) canvas.animate([{ opacity: 1 }, { opacity: 0, offset: 0.4 }, { opacity: 1 }], 400)
        setTimeout(() => controls.look(view), stage.calm ? 0 : 160)
      }
    }

    /* The nearest spot from which all of a thing is in view, in the part of the
       picture that its card leaves free. */
    const facing = ({ x, y, z, w, h, yaw, card }) => {
      const [wide, tall] = [container.clientWidth, container.clientHeight]
      const narrow = wide <= 700
      const up = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
      const side = (up * wide) / tall
      const covered = !card ? 0 : narrow ? card : Math.min(0.5, 460 / wide) // of the picture, by .place-card
      const left = Math.atan((narrow ? -0.95 : covered * 2 - 0.95) * side)
      const right = Math.atan(0.95 * side)
      const bottom = Math.atan((narrow ? covered * 2 - 0.95 : -0.9) * up)
      const top = Math.atan(0.82 * up) // clear of the buttons
      let away = 1.6
      let turn
      let tilt
      do {
        // for its ends to sit exactly on those edges, the view would have to be turned by
        const reach = Math.atan(w / away)
        turn = [left + reach, right - reach]
        tilt = [Math.atan((y + h - EYE_HEIGHT) / away) - top, Math.atan((y - h - EYE_HEIGHT) / away) - bottom]
        away += 0.05
      } while (away < 7.4 && (turn[0] > turn[1] || tilt[0] > tilt[1]))
      return { x: x + Math.sin(yaw) * away, z: z + Math.cos(yaw) * away, yaw: yaw + (turn[0] + turn[1]) / 2, pitch: (tilt[0] + tilt[1]) / 2 }
    }
    const isMouse = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const SPOTS = {
      quiz: () => facing(isMouse ? { ...QUIZ, card: 0 } : QUIZ), // with a mouse the board itself is the page
      bench: () => facing(container.clientWidth <= 700 ? BENCH_NARROW : BENCH),
    }

    /* Closes whatever has a card open. The visitor goes back to where they were,
       unless they have moved on by themselves. */
    const leave = (back = true) => {
      if (!doing) return false
      if (doing === 'element') {
        shown = null
        atom.hide()
        table.choose(null)
        easel.draw(boards.paintNothingChosen)
        sound.hush()
        on.element(null)
      }
      if (doing === 'quiz' && quiz.running) quiz.stop()
      doing = null
      on.doing(null)
      if (back && before && !controls.strayed) travel(before)
      before = null
      return true
    }
    const start = (what, view = null) => {
      putBack()
      const from = doing && !controls.strayed ? before : controls.view()
      leave(false)
      doing = what
      on.doing(what)
      if (!view) return
      before = from
      travel(view)
    }

    // ── Elements ──
    let shown = null
    const say = (asked = true) => shown && sound.say(shown, controls.inHeadset ? atom.centre : null, asked)
    const showElement = (element) => {
      if (quiz.running || element === shown) return
      const reach = Math.max(0.75, atom.reach(element) + 0.08)
      const view = facing({ ...atom.centre, w: reach, h: reach, yaw: Math.PI, card: 0.46 })
      if (doing === 'element') travel(view)
      else start('element', view)
      shown = element
      sound.play('select')
      say(false)
      atom.show(element)
      table.choose(element)
      easel.draw(boards.paintElement(element))
      on.element(element)
    }
    const step = (by) => showElement(ELEMENTS[(shown.number - 1 + by + ELEMENTS.length) % ELEMENTS.length])
    easel.draw(boards.paintNothingChosen)

    // ── The quiz ──
    let timed = true
    let drawn = null // the state the green board shows
    const showQuiz = (q) => {
      const fresh = !drawn || q.phase !== drawn.phase || q.number !== drawn.number || timed !== drawn.timed
      clock.draw(boards.paintClock(q.phase === 'asking' ? q.seconds : null))
      if (fresh) {
        if (q.phase === 'closed') greenBoard.draw(boards.paintQuizMenu(timed))
        else if (q.phase === 'done') greenBoard.draw(boards.paintResult(q))
        else {
          const { lines } = greenBoard.draw(boards.paintQuestion(q))
          const { left, top, height } = boards.QUESTION
          if (q.phase === 'asking') greenBoard.type(lines, left, top, height, controls.now)
        }
      }
      drawn = { ...q, timed }
      // As in the app, no looking up the answers during the quiz.
      table.group.visible = !quiz.running
      cover.mesh.visible = quiz.running
      on.quiz(drawn)
    }
    const quiz = createQuiz({ sound: sound.play, changed: showQuiz })
    const startQuiz = (level) => {
      if (doing !== 'quiz') start('quiz')
      quiz.start(level, timed)
    }
    const setTimed = (value) => {
      timed = value
      if (!quiz.running) showQuiz(quiz.state)
    }
    cover.draw(boards.paintCovered)

    // ── The atom bench ──
    const bench = createBench({
      sound: sound.play,
      changed: (b) => {
        benchtop.settle(b)
        if (b.verdict === 'built') benchtop.celebrate()
        benchBoard.draw(boards.paintBench(b))
        on.bench(b)
      },
    })
    const benchtop = createBenchtop(stage, bench)
    benchBoard.draw(boards.paintBench(bench.state))
    on.bench(bench.state)
    const atBench = () => {
      if (!controls.inHeadset && doing !== 'bench') start('bench')
    }

    // ── What can be pointed at, and what choosing it does ──
    const PUT_BACK = { type: 'put back' }
    let held = null // what is held up in front of the eyes, on a screen
    const spot = at(0, 0, 0)
    const targetUnder = (ray, hit) => {
      if (held) return PUT_BACK
      let best = null
      for (const source of [table, room, benchtop, ...drawnOn]) {
        const found = source.under(ray, spot)
        if (!found || (best && found.distance >= best.distance)) continue
        best = found
        hit.copy(spot)
      }
      if (!best?.target || room.blockedAt(ray, best.distance - 0.06) < Infinity) return null
      return best.target
    }

    const putBack = () => {
      if (!held) return false
      room.letGo(held)
      held = null
      return true
    }

    const pressed = ({ board, id }) => {
      sound.play('select')
      if (board === easel) ({ before: () => step(-1), after: () => step(1), say: () => say(), close: () => leave() })[id]()
      else if (board === benchBoard) {
        atBench()
        if (id === 'submit') bench.submit()
        else bench.next()
      } else if (board === cover) quiz.stop()
      else if (id === 'timed') setTimed(!timed)
      else if (id === 'again') startQuiz(quiz.state.level)
      else if (id === 'menu') quiz.stop()
      else if (typeof id === 'number') quiz.answer(id)
      else startQuiz(id)
    }

    const choose = (t) => {
      if (t.type === 'put back') putBack()
      else if (t.type === 'tile') {
        if (t.element === shown) leave()
        else showElement(t.element)
      } else if (t.type === 'loose') {
        if (controls.inHeadset) return // held for as long as the trigger is: see press
        held = t
        room.take(t, 'eyes')
      } else if (t.type === 'button') pressed(t)
      else if (t.type === 'box' || t.type === 'particle') {
        atBench()
        if (t.type === 'box' ? benchtop.add(t.kind) : benchtop.remove(t)) sound.play('hover')
      } else room.toggle(t)
    }

    const action = (t) => {
      if (t.type === 'tile') return `see an atom of ${t.element.name.toLowerCase()}`
      if (t.type === 'put back') return `put ${held.name} back`
      if (t.type === 'loose') return `pick up ${t.name}`
      if (t.type === 'box') return `add ${t.kind === 'electron' ? 'an' : 'a'} ${t.kind}`
      if (t.type === 'particle') return `take out the ${t.kind}`
      if (t.type === 'button') return null // it says so itself
      return `${t.open ? 'close' : 'open'} ${t.name}`
    }

    const GOOD = 0x96eb94
    const aimed = (t) => {
      table.highlight(t?.type === 'tile' ? t : null)
      room.highlight(t?.meshes ? t : null)
      benchtop.highlight(t)
      for (const b of drawnOn) b.shine(t?.board === b ? t : null, b === greenBoard ? GOOD : 0xf0301b)
      if (t?.type === 'tile' && (isMouse || controls.inHeadset)) sound.play('hover')
      const does = t && action(t)
      on.aim(does ? { does } : null)
    }

    // ── A headset's hands hold things for as long as the trigger or grip is pulled ──
    const TAP = 0.3 // seconds; a shorter pull at a box or particle just moves it across
    const grab = (hand) => {
      const t = hand.target
      if (hand.holds || !t) return false
      if (t.type === 'loose') {
        if (t.hand) return false
        room.take(t, hand)
        hand.holds = { drop: () => room.letGo(t) }
      } else if (t.type === 'box' || t.type === 'particle') {
        const ball = benchtop.grab(t, hand)
        if (!ball) return false
        const since = controls.now
        hand.holds = { drop: () => benchtop.drop(ball, controls.now - since < TAP ? t.type === 'box' : undefined) }
      } else return false
      hand.busy = true
      hand.pulse(0.5, 40)
      return true
    }
    const letGo = (hand) => {
      hand.holds?.drop()
      hand.holds = null
      hand.busy = false
    }

    // On a narrow screen the visitor starts further back, to have the whole table in view.
    const back = TABLE.x - TABLE.w / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect)
    const controls = createControls(stage, {
      start: back < START.x ? { ...START, x: Math.max(back, -7), z: TABLE.z } : START,
      floorAt,
      topAt,
      targetUnder,
      choose,
      aimed,
      aimEvery: 2,
      turn: Math.PI / 8, // as in the app
      pointAlways: true,
      press: grab,
      release: letGo,
      squeeze: (hand, held) => (held ? grab(hand) : letGo(hand)),
      teleport: () => sound.play('teleport'),
      session: (started) => {
        putBack()
        controls.hands.forEach(letGo)
        if (started) on.enter()
      },
      headset: () => sound.hearFrom(camera.matrixWorld),
      frame: (dt, now) => {
        quiz.tick(dt)
        greenBoard.move(now)
        table.move(dt)
        room.move(dt, now)
        atom.move(dt)
        benchtop.move(dt)
        if (!doing || controls.inHeadset) return
        // a card closes when its subject has been left behind
        const { x, z } = controls.view()
        const from = doing === 'element' ? atom.centre : doing === 'bench' ? BENCH : QUIZ
        if (Math.hypot(x - from.x, z - from.z) > (doing === 'quiz' ? 9.5 : 8.5) && !quiz.running && controls.strayed) leave(false)
      },
    })
    showQuiz(quiz.state)

    const canVR = await controls.begin()
    on.progress(100)

    return {
      canVR,
      stick: controls.stick,
      enter: () => {
        sound.begin()
        controls.enter()
      },
      setSound: sound.setOn,
      showElement: (number) => showElement(ELEMENTS[number - 1]),
      step,
      say: () => say(),
      visit: (what) => start(what, SPOTS[what]()),
      quiz: { start: startQuiz, answer: quiz.answer, stop: quiz.stop, setTimed },
      bench: { change: bench.change, submit: bench.submit, next: bench.next },
      leave,
      /* Closes the topmost open thing; says whether there was one. */
      back: () => leave() || putBack(),
      dispose,
    }
  } catch (err) {
    dispose()
    throw err
  }
}
