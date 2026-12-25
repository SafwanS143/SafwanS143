import { useEffect, useImperativeHandle, useRef, useState } from 'react'
import { DoorArt, DoorGlyph } from './DoorArt'
import { Icon } from './Icon'
import { view } from './machine'

const clock = () => new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
const RESTING = {
  OPEN: { title: 'Opened', open: 1 },
  CLOSED: { title: 'Closed', open: 0 },
  PARTIAL: { title: 'Stopped part-way', open: 0.5 },
}
const WHO = 'You, from the app'

/**
 * garaged's home screen, rebuilt from the app: same layout, colours and words.
 * `follow.current(door)` moves the drawn door and the progress bar, once a frame.
 */
export default function Phone({ door, sending, note, onPress, feed, auto, follow }) {
  const v = view(door)
  const [asking, setAsking] = useState(false)
  const [recent, setRecent] = useState([])
  const was = useRef(null)
  const button = useRef(null)
  const yes = useRef(null)
  const art = useRef(null)
  const bar = useRef(null)

  useImperativeHandle(follow, () => ({ state, open }) => {
    art.current?.(open)
    const done = state === 'OPENING' ? open : state === 'CLOSING' ? 1 - open : null
    if (done !== null) bar.current?.style.setProperty('transform', `scaleX(${done.toFixed(4)})`)
  }, [])

  useEffect(() => {
    if (was.current === door.state) return
    was.current = door.state
    setAsking(false)
    if (RESTING[door.state]) setRecent((r) => [{ ...RESTING[door.state], at: clock(), key: Date.now() }, ...r].slice(0, 2))
  }, [door.state])

  // Without preventScroll, focusing the sheet while it's still below the
  // screen would scroll the screen to it.
  useEffect(() => {
    if (asking) yes.current.focus({ preventScroll: true })
  }, [asking])

  const answer = (press) => {
    setAsking(false)
    button.current.focus({ preventScroll: true })
    if (press) onPress()
  }
  const tap = () => (door.state === 'PARTIAL' ? setAsking(true) : onPress())
  const face = sending ? 'Sending…' : v.button

  return (
    <div className="phone" role="group" aria-label="A simulation of the garaged app">
      <div className="app">
        <div className="app-top">
          <span className="app-title">Garage</span>
          <span className="app-online"><i /> Online</span>
        </div>

        <div className="app-camera">
          <canvas ref={feed} width="480" height="360" aria-hidden="true" />
          <span className="app-live"><i /> Live</span>
        </div>

        <div className={`app-door tone-${v.tone}`}>
          <div className="app-says">
            <p className={`app-state${v.label.length > 9 ? ' long' : ''}`} role="status">{v.label}</p>
            <p className="app-meta">{v.meta}</p>
            {/* The bar and the line share a place, so the button below never moves. */}
            <div className={`app-under${v.moving ? ' moving' : ''}`}>
              <p className="app-by">{recent[0] && `${WHO} · ${recent[0].at}`}</p>
              <div className="app-progress" aria-hidden="true"><i ref={bar} /></div>
            </div>
          </div>
          <DoorArt ref={art} />
        </div>

        <div className="app-actions">
          <button ref={button} type="button" className={`app-btn app-big app-${v.kind}${auto ? ' app-auto' : ''}${sending ? ' busy' : ''}`} aria-disabled={sending} onClick={() => !sending && tap()}>
            {/* A new label fades in. */}
            <span className="app-face" key={face}>
              {sending ? <i className="app-spinner" aria-hidden="true" /> : <Icon name={v.act} width={2.4} />}
              {face}
            </span>
          </button>
          {v.help ? <p className="app-help">{v.help}</p>
            : note && <p className="app-help app-note"><Icon name="check" width={2.6} /> {note}</p>}
        </div>

        <div className="app-recent">
          <p className="app-recent-h">Recent</p>
          <ul>
            {recent.map((r) => (
              <li key={r.key}>
                <DoorGlyph open={r.open} />
                <span><strong>{r.title}</strong> {WHO}</span>
                <time>{r.at}</time>
              </li>
            ))}
          </ul>
        </div>

        <div className="app-tabs" aria-hidden="true">
          <span className="on"><Icon name="home" />Home</span>
          <span><Icon name="clock" />Activity</span>
          <span><Icon name="sliders" />Settings</span>
        </div>

        <div className={`app-ask${asking ? ' asking' : ''}`} inert={!asking} onKeyDown={(e) => e.key === 'Escape' && answer(false)}>
          <div className="app-scrim" onClick={() => answer(false)} aria-hidden="true" />
          <div className="app-sheet" role="group" aria-label="Press the garage button?">
            <p className="app-sheet-h">Press the garage button?</p>
            <p>The door is stopped part-way. One press starts it moving, and it may go up or down. Make sure nothing is under it.</p>
            <button ref={yes} type="button" className="app-btn app-solid" onClick={() => answer(true)}><span className="app-face">Press the button</span></button>
            <button type="button" className="app-btn" onClick={() => answer(false)}><span className="app-face">Cancel</span></button>
          </div>
        </div>
      </div>
    </div>
  )
}
