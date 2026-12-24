import { useRef } from 'react'

const RADIUS = 56 // must track .gond-viewer__joystick's size in the CSS

/* The round pad for walking on a touch screen. getStick() returns the scene's
   { x, y } to steer, or nothing while there is no scene. */
export default function WalkingPad({ getStick }) {
  const knob = useRef(null)
  const pointer = useRef(null)

  const steer = (e) => {
    const stick = getStick()
    if (!stick || pointer.current !== e.pointerId) return
    const pad = e.currentTarget.getBoundingClientRect()
    let x = (e.clientX - pad.left - pad.width / 2) / RADIUS
    let y = (e.clientY - pad.top - pad.height / 2) / RADIUS
    const reach = Math.max(1, Math.hypot(x, y))
    x /= reach
    y /= reach
    stick.x = x
    stick.y = -y // up on the pad is forwards
    knob.current.style.transform = `translate(${x * RADIUS}px, ${y * RADIUS}px)`
  }
  const grab = (e) => {
    if (pointer.current !== null) return
    pointer.current = e.pointerId
    e.currentTarget.setPointerCapture?.(e.pointerId)
    steer(e)
  }
  const letGo = (e) => {
    if (pointer.current !== e.pointerId) return
    pointer.current = null
    Object.assign(getStick() ?? {}, { x: 0, y: 0 })
    knob.current.style.transform = ''
  }

  return (
    <div
      className="gond-viewer__joystick"
      aria-hidden="true"
      onPointerDown={grab}
      onPointerMove={steer}
      onPointerUp={letGo}
      onPointerCancel={letGo}
    >
      <div className="gond-viewer__joystick-knob" ref={knob} />
    </div>
  )
}
