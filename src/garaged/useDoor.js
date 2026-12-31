import { useCallback, useEffect, useRef, useState } from 'react'
import { redraw, stage } from '../scene/stage'
import { advance, arrive, HOPS, SPEED, start, step, TOTAL_MS } from './machine'

/** The signal is drawn this much slower than it really was, so you can see it. */
export const SLOWER = 5
const TOTAL = HOPS.reduce((n, h) => n + h.ms, 0)
const TO_RELAY = TOTAL - HOPS.at(-1).ms

/** Light up each hop's name as the signal gets to it, and count the time. */
function reach(run, ms) {
  let at = 0
  const total = run?.closest('.signal').querySelector('[data-total]')
  if (total) total.textContent = Math.round(Math.min(ms / TOTAL, 1) * TOTAL_MS)
  run?.closest('.signal').querySelectorAll('li').forEach((li, i) => {
    li.classList.toggle('hit', ms > at)
    at += HOPS[i].ms
  })
}

/**
 * The phone's door. `door` is React state that changes when the wording does;
 * the position between those moments goes straight to the 3D scene.
 */
export function useDoor() {
  const [door, setDoor] = useState(start)
  const [sending, setSending] = useState(false)
  const [note, setNote] = useState('')
  const live = useRef(start)
  const frame = useRef(0)
  const signal = useRef(null) // the element the pulse runs along
  const flight = useRef(null) // the last press on its way: { at, landed, asked }
  const moved = useRef(null) // called each frame with how open the door is

  const show = useCallback((next) => {
    const was = live.current
    live.current = next
    stage.sim = next.open
    redraw()
    moved.current?.(next)
    // Re-render once a second of door time at most, for "About 7 s to go".
    const tick = (d) => `${d.state} ${Math.round(d.open * 13)}`
    if (tick(was) !== tick(next)) setDoor(next)
  }, [])

  const loop = useCallback(() => {
    let last = performance.now()
    const run = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      let next = live.current
      if (flight.current) {
        const ms = (now - flight.current.at) / SLOWER
        // The opener stops or turns as the relay closes. From rest, it takes a moment to start.
        const rest = next.state === 'OPEN' || next.state === 'CLOSED' || next.state === 'PARTIAL'
        const shown = Math.min(ms / TOTAL, 1)
        signal.current?.style.setProperty('transform', `scaleX(${shown})`)
        reach(signal.current, ms)
        if (!flight.current.landed && ms >= (rest ? TOTAL : TO_RELAY)) {
          flight.current.landed = true
          next = arrive(next, flight.current.asked)
          setSending(false)
          setNote('Reached the garage in 0.15 s')
        }
        if (shown === 1) flight.current = null
      }
      show(advance(next, dt * SPEED))
      const s = live.current.state
      if (flight.current || s === 'OPENING' || s === 'CLOSING') frame.current = requestAnimationFrame(run)
      else frame.current = 0
    }
    if (!frame.current) frame.current = requestAnimationFrame(run)
  }, [show])

  const send = useCallback(() => {
    if (document.documentElement.classList.contains('calm')) {
      signal.current?.style.setProperty('transform', 'scaleX(1)')
      reach(signal.current, TOTAL)
      show(step(live.current))
      setNote('Reached the garage in 0.15 s')
      return
    }
    if (flight.current && !flight.current.landed) return
    flight.current = { at: performance.now(), landed: false, asked: live.current.state }
    setSending(true)
    setNote('')
    loop()
  }, [loop, show])

  useEffect(() => {
    stage.sim = live.current.open
    return () => cancelAnimationFrame(frame.current)
  }, [])

  return { door, sending, note, send, signal, moved }
}
