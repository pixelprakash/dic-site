import { useEffect, useRef, useState } from 'react'

/* Builds a walkable 3D place when its viewer appears and takes it down again when
   it goes, even if it was still loading.

   make({ container, signal, progress }) resolves to the scene: an object with at
   least dispose() and canVR. */
export function usePlaceScene(stageRef, make) {
  const sceneRef = useRef(null)
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [progress, setProgress] = useState(0)
  const [canVR, setCanVR] = useState(false)

  useEffect(() => {
    const abort = new AbortController()
    let scene = null
    make({ container: stageRef.current, signal: abort.signal, progress: setProgress })
      .then((made) => {
        if (abort.signal.aborted) {
          made.dispose()
          return
        }
        scene = made
        sceneRef.current = made
        setCanVR(made.canVR)
        setStatus('ready')
      })
      .catch((err) => {
        if (abort.signal.aborted) return
        console.error('3D place: load failed', err)
        setStatus('error')
      })
    return () => {
      abort.abort()
      sceneRef.current = null
      scene?.dispose()
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return { sceneRef, status, progress, canVR }
}
