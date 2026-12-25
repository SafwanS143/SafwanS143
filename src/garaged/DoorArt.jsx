// The app's drawing of the door (garaged/web/src/components/Door.tsx): four
// panels that roll up behind the header, with the garage's light behind them.
import { useImperativeHandle, useRef } from 'react'
import { start } from './machine'

const H = 68 // the opening's height
const PANEL = H / 4
const LIFT = H - 4 // fully open, the bottom edge still shows, like the real one
const SHADE = 3 // under the door's bottom edge
const OVER = 2 // how far the door runs behind the frame, at the top and each side
const TALL = OVER + H + SHADE
const FOUR = [0, 1, 2, 3]
const lift = (open) => `translateY(${((-100 * LIFT * open) / TALL).toFixed(2)}%)`

/**
 * `ref.current(open)` moves it, once a frame, without a render. The two parts
 * that change are pictures of their own, so moving them doesn't redraw anything.
 */
export function DoorArt({ ref }) {
  const panels = useRef(null)
  const spill = useRef(null)
  useImperativeHandle(ref, () => (open) => {
    panels.current?.style.setProperty('transform', lift(open))
    spill.current?.style.setProperty('opacity', open.toFixed(3))
  }, [])

  return (
    <div className="app-art" aria-hidden="true">
      <svg ref={spill} className="app-spill" viewBox="0 0 112 12" style={{ opacity: start.open }}>
        <defs>
          <linearGradient id="app-spill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f5a524" stopOpacity="0.55" />
            <stop offset="1" stopColor="#f5a524" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M13 0h86l11 12H2z" fill="url(#app-spill)" />
      </svg>
      <svg viewBox="0 0 112 92">
        <defs>
          <linearGradient id="app-light" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffe6b5" />
            <stop offset="0.6" stopColor="#fbc86d" />
            <stop offset="1" stopColor="#e9a748" />
          </linearGradient>
        </defs>
        {/* a room: side walls, back wall, floor, and the opener's bulb */}
        <path d="M12 11h88v69H12z" fill="#dc9a3c" />
        <path d="M29 11h54v51H29z" fill="url(#app-light)" />
        <path d="M13 80l16-18h54l16 18z" fill="#8a561b" />
        <path d="M34 80l7-18h30l7 18z" fill="#a86b24" />
        <circle cx="56" cy="24" r="2.2" fill="#fff6e0" />
      </svg>
      <div className="app-opening">
        <svg ref={panels} className="app-panels" viewBox={`-2 -2 90 ${TALL}`} preserveAspectRatio="none" style={{ transform: lift(start.open) }}>
          <defs>
            <linearGradient id="app-panel" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#a49c8e" />
              <stop offset="1" stopColor="#867f72" />
            </linearGradient>
          </defs>
          <path d="M-2-2h90v3h-90z" fill="#a49c8e" />
          {FOUR.map((i) => (
            <g key={i} transform={`translate(0 ${i * PANEL})`}>
              <rect x="-2" width="90" height={PANEL} fill="url(#app-panel)" />
              <path d="M-2 .5h90" stroke="#c3bbac" />
              <path d={`M-2 ${PANEL - 0.5}h90`} stroke="#4b463e" />
              {FOUR.map((k) => (
                <g key={k} transform={`translate(${5 + k * 20} 4.5)`}>
                  <rect width="16" height="7" rx="1" fill="#6b655a" />
                  <path d="M.5 6.5h15" stroke="#b9b1a2" />
                </g>
              ))}
            </g>
          ))}
          <path d={`M-2 ${H}h90v${SHADE}h-90z`} fill="#0a0806" opacity="0.45" />
          <path d={`M-2 ${H - 0.5}h90v1.5h-90z`} fill="#4b463e" />
        </svg>
      </div>
      {/* The frame goes in front, over the door's edges, so no light gets round them. */}
      <svg viewBox="0 0 112 92">
        <path d="M5 80V9a5 5 0 0 1 5-5h92a5 5 0 0 1 5 5v71zM13 12v68h86V12z" fill="#292724" fillRule="evenodd" />
        <path d="M5.5 80V9A4.5 4.5 0 0 1 10 4.5h92a4.5 4.5 0 0 1 4.5 4.5v71" fill="none" stroke="#4a463f" />
        <path d="M13 12h86v3H13z" fill="#0a0806" opacity="0.4" />
        <path d="M2 80.5h108" stroke="#4a463f" strokeLinecap="round" />
      </svg>
    </div>
  )
}

/** The same door at icon size, for the list: closed, part-way or open. */
export function DoorGlyph({ open }) {
  const edge = open === 0 ? 20 : open === 1 ? 7.5 : 12.5 // where the bottom of the door is
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M2.5 20V5.5a2 2 0 0 1 2-2h15a2 2 0 0 1 2 2V20z" fill="#2c2a27" />
      <path d="M5 6h14v14H5z" fill={open ? '#f5a524' : '#968e80'} />
      <path d={`M5 6h14v${edge - 6}H5z`} fill="#968e80" />
      <path d={[9.5, 13, 16.5].filter((y) => y < edge).map((y) => `M5 ${y}h14`).join('')} stroke="#2c2a27" />
      <path d="M2.5 20V5.5a2 2 0 0 1 2-2h15a2 2 0 0 1 2 2V20M1.5 20.5h21" fill="none" stroke="#746d62" strokeLinecap="round" />
    </svg>
  )
}
