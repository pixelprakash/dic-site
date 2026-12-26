// What is written on the lab's boards. In a headset these are the whole interface;
// on a screen the page repeats what they say (ChemistryViewer), so nothing depends
// on reading them. The boards themselves are in lib/boards.js.
import { fit, font, INK, PAPER, plate } from '../boards'

export const KINDS = { Nonmetal: '#ffc84f', Metal: '#1f9a51', Metalloid: '#cb8ae2' } // the tiles' own colours
const DOTS = { proton: '#0048ff', neutron: '#ff1900', electron: '#1fc200' }

const dot = (g, colour, x, y, r) => {
  g.fillStyle = colour
  g.beginPath()
  g.arc(x, y, r, 0, 2 * Math.PI)
  g.fill()
}

export const paintNothingChosen = (g, button, w, h) => {
  plate(g, 0, 0, w, h, { fill: PAPER, radius: 16 })
  g.fillStyle = INK
  g.textAlign = 'center'
  font(g, 76, 700)
  g.fillText('Choose an element', w / 2, h / 2 - 20)
  font(g, 50)
  g.fillText('Its atom appears beside this board', w / 2, h / 2 + 62)
}

/* The easel beside the big atom. */
export const paintElement = ({ number, symbol, name, kind, neutrons, mass, shells }) => (g, button, w, h) => {
  plate(g, 0, 0, w, h, { fill: PAPER, radius: 16 })
  plate(g, 48, 44, 150, 150, { fill: KINDS[kind], radius: 8 })
  g.fillStyle = '#000000'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  font(g, symbol.length > 1 ? 88 : 104, 700)
  g.fillText(symbol, 123, 124)
  g.textAlign = 'left'
  g.textBaseline = 'alphabetic'
  g.fillStyle = INK
  font(g, 92, 700)
  g.fillText(name, 232, 124, w - 280)
  font(g, 50)
  g.fillText(kind, 234, 186)
  const rows = [['Atomic number', number], ['Protons', number, DOTS.proton], ['Neutrons', neutrons, DOTS.neutron], ['Electrons', number, DOTS.electron], ['Atomic mass', mass]]
  rows.forEach(([label, value, colour], i) => {
    const y = 276 + i * 66
    font(g, 50)
    if (colour) dot(g, colour, 66, y - 17, 18)
    g.fillText(label, colour ? 98 : 48, y)
    font(g, 52, 700)
    g.fillText(value, 460, y)
  })
  font(g, 50)
  g.fillText('Electrons in each shell', 690, 276)
  font(g, 60, 700)
  g.fillText(shells.join(', '), 690, 350, w - 740)
  const [bw, y, bh] = [(w - 96 - 60) / 4, h - 122, 84]
  ;[['before', 'Previous'], ['after', 'Next'], ['say', 'Hear the name'], ['close', 'Close']].forEach(([id, label], i) => button(id, label, 48 + i * (bw + 20), y, bw, bh, { colour: INK, size: 42 }))
}

/* The easel beside the atom bench. */
export const paintBench = ({ counts, atom, target, score, verdict, hint }) => (g, button, w, h) => {
  plate(g, 0, 0, w, h, { fill: PAPER, radius: 16 })
  g.fillStyle = INK
  font(g, 46)
  g.fillText('Build this atom', 44, 72)
  g.textAlign = 'right'
  g.fillText(`Built so far: ${score}`, w - 44, 72)
  g.textAlign = 'left'
  font(g, 84, 700)
  g.fillText(`${target.name} (${target.symbol})`, 44, 160, w - 88)
  font(g, 46)
  g.fillText(`Atomic number ${target.number}, atomic mass ${target.mass}`, 44, 220)
  g.fillStyle = INK
  g.fillRect(44, 252, w - 88, 3)
  const col = (w - 88) / 3
  ;[['Protons', counts.proton, DOTS.proton], ['Neutrons', counts.neutron, DOTS.neutron], ['Electrons', counts.electron, DOTS.electron]].forEach(([label, value, colour], i) => {
    const x = 44 + i * col
    dot(g, colour, x + 18, 303, 18)
    g.fillStyle = INK
    font(g, 42)
    g.fillText(label, x + 46, 319)
    const after = x + 46 + g.measureText(label).width + 14
    font(g, 52, 700)
    g.fillText(value, after, 320)
  })
  font(g, 46)
  g.fillText('You have', 44, 398)
  g.fillText('Charge', 44, 456)
  g.fillText('Stability', 44, 514)
  font(g, 46, 700)
  g.fillText(atom.name, 260, 398, w - 300)
  g.fillText(atom.charge, 260, 456)
  g.fillText(atom.stability, 260, 514)
  if (verdict === 'built') {
    g.fillStyle = '#12683a'
    font(g, 46, 700)
    fit(g, `Correct: that is ${target.name.toLowerCase()}.`, w - 380, 46, 700, 2).lines.forEach((l, i) => g.fillText(l, 44, h - 82 + i * 50))
    button('next', 'Next atom', w - 324, h - 142, 280, 96, { colour: PAPER, fill: INK, line: INK })
    return
  }
  if (hint) {
    g.fillStyle = '#a31405'
    const { size, lines } = fit(g, hint, w - 400, 40, 700, 3)
    lines.forEach((l, i) => g.fillText(l, 44, h - 128 + (3 - lines.length) * size * 0.6 + i * size * 1.2))
  }
  button('submit', 'Submit', w - 324, h - 142, 280, 96, { colour: PAPER, fill: INK, line: INK })
}

/* The green board. Chalk white on its green, laid out as in the app: strikes down
   the left, the question above four boxes. */
const CHALK = '#ffffff'
const LEFT = 190
export const QUESTION = { left: LEFT, top: 128, height: 84, rows: 3 }

const strike = (g, x, y, size, crossed) => {
  plate(g, x, y, size, size, { line: CHALK, stroke: 6, radius: 4 })
  if (!crossed) return
  g.strokeStyle = '#ff5a47'
  g.lineWidth = 13
  g.lineCap = 'round'
  g.beginPath()
  g.moveTo(x + 16, y + 16)
  g.lineTo(x + size - 16, y + size - 16)
  g.moveTo(x + size - 16, y + 16)
  g.lineTo(x + 16, y + size - 16)
  g.stroke()
}

export const paintQuizMenu = (timed) => (g, button, w) => {
  g.fillStyle = CHALK
  font(g, 108, 700)
  g.fillText('Quiz', LEFT, 150)
  font(g, 56)
  g.fillText('Ten questions about the periodic table.', LEFT, 250)
  g.fillText('Five wrong answers end it early.', LEFT, 322)
  const bw = (w - LEFT * 2 - 40) / 2
  button('basic', 'Basic', LEFT, 390, bw, 140, { colour: CHALK, size: 64 })
  button('advanced', 'Advanced', LEFT + bw + 40, 390, bw, 140, { colour: CHALK, size: 64 })
  button('timed', timed ? 'Time limit: on, 20 seconds a question' : 'Time limit: off', LEFT, 570, bw * 2 + 40, 110, { colour: CHALK, size: 50, weight: 400 })
}

export const paintQuestion = (q) => (g, button, w, h) => {
  const size = 78
  for (let i = 0; i < 5; i += 1) strike(g, 56, 128 + i * (size + 22), size, i < q.strikes)
  g.fillStyle = CHALK
  font(g, 46)
  g.fillText(`Question ${q.number} of ${q.of}`, LEFT, 78)
  g.textAlign = 'center'
  g.fillText(`Score ${q.score}`, w / 2 + 60, 78)
  g.textAlign = 'left'
  const bw = (w - LEFT - 56 - 36) / 2
  const answered = q.phase === 'answered'
  q.options.forEach((option, i) => {
    const look = { colour: CHALK, size: 54, align: 'left', off: answered }
    if (answered && i === q.right) Object.assign(look, { fill: '#96eb94', line: '#96eb94', colour: INK })
    else if (answered && i === q.picked) Object.assign(look, { fill: '#a31405', line: '#a31405' })
    button(i, option, LEFT + (i % 2) * (bw + 36), h - 316 + Math.floor(i / 2) * 146, bw, 122, look)
  })
  // last, so that the font is still set for typing it
  const { size: s, lines } = fit(g, q.question, w - LEFT - 60, 68, 700, QUESTION.rows)
  g.fillStyle = CHALK
  g.textAlign = 'left'
  g.textBaseline = 'alphabetic'
  lines.forEach((l, i) => g.fillText(l, LEFT, QUESTION.top + (i + 0.76) * QUESTION.height))
  return { lines, size: s }
}

export const paintResult = (q) => (g, button, w) => {
  for (let i = 0; i < 5; i += 1) strike(g, 56, 128 + i * 100, 78, i < q.strikes)
  g.fillStyle = CHALK
  font(g, 108, 700)
  g.fillText(`${q.score} out of ${q.of}`, LEFT, 190)
  font(g, 56)
  g.fillText(q.strikes >= 5 ? 'Five wrong answers, so the quiz stops here.' : q.score === q.of ? 'Every one right.' : 'That was the last question.', LEFT, 290)
  const bw = (w - LEFT * 2 - 40) / 2
  button('again', 'Retake the quiz', LEFT, 400, bw, 140, { colour: CHALK, size: 60 })
  button('menu', 'Choose a level', LEFT + bw + 40, 400, bw, 140, { colour: CHALK, size: 60 })
}

export const paintClock = (seconds) => (g, button, w, h) => {
  if (seconds === null) return
  g.fillStyle = seconds <= 5 ? '#ffd0c8' : CHALK
  g.textAlign = 'right'
  g.textBaseline = 'middle'
  font(g, 60, 700)
  g.fillText(`${seconds} s`, w - 4, h / 2)
}

/* The wall while the periodic table is covered. */
export const paintCovered = (g, button, w, h) => {
  plate(g, 0, 0, w, h, { fill: PAPER, radius: 16 })
  g.fillStyle = INK
  g.textAlign = 'center'
  font(g, 64, 700)
  g.fillText('The periodic table is covered', w / 2, 110)
  g.fillText('during the quiz', w / 2, 186)
  button('stop', 'Stop the quiz', w / 2 - 230, h - 150, 460, 100, { colour: INK, size: 48 })
}

export const paintTitle = (g, button, w, h) => {
  g.fillStyle = '#ffffff'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  font(g, 150, 700)
  g.fillText('Periodic Table', w / 2, h / 2)
}

/* What the colours of the tiles mean. */
export const paintKey = (g, button, w, h) => {
  const each = h / 3
  ;[['Non-metals', KINDS.Nonmetal], ['Metals', KINDS.Metal], ['Metalloids', KINDS.Metalloid]].forEach(([label, colour], i) => {
    plate(g, 0, i * each + 12, w, each - 24, { fill: colour, radius: 14 })
    g.fillStyle = '#000000'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    font(g, 66, 700)
    g.fillText(label, w / 2, (i + 0.5) * each + 4)
  })
}

/* The name plates on the bench's boxes. */
export const paintPlate = (label, colour) => (g, button, w, h) => {
  plate(g, 0, 0, w, h, { fill: '#ffffff', radius: 14 })
  g.fillStyle = colour
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  font(g, h * 0.6, 700)
  g.fillText(label, w / 2, h / 2 + h * 0.04)
}
