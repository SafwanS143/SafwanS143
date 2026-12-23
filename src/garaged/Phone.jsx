import { useEffect, useRef, useState } from 'react'
import { Icon, Logo } from './Icon'
import { view } from './machine'

const clock = () => new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
const RESTING = {
  OPEN: { title: 'Opened', tone: 'amber', icon: 'open' },
  CLOSED: { title: 'Closed', tone: 'teal', icon: 'closed' },
  PARTIAL: { title: 'Stopped part-way', tone: 'amber', icon: 'partial' },
}

/** garaged's home screen, rebuilt from the app: same layout, colours and words. */
export default function Phone({ door, sending, note, onPress, feed, auto }) {
  const v = view(door)
  const [asking, setAsking] = useState(false)
  const [recent, setRecent] = useState([])
  const was = useRef(null)
  const button = useRef(null)

  useEffect(() => {
    if (was.current === door.state) return
    was.current = door.state
    setAsking(false)
    if (RESTING[door.state]) setRecent((r) => [{ ...RESTING[door.state], at: clock(), key: Date.now() }, ...r].slice(0, 2))
  }, [door.state])

  const answer = (yes) => {
    setAsking(false)
    button.current.focus({ preventScroll: true })
    if (yes) onPress()
  }
  const tap = () => (door.state === 'PARTIAL' ? setAsking(true) : onPress())

  return (
    <div className="phone" role="group" aria-label="A simulation of the garaged app">
      <div className="app">
        <div className="app-top">
          <span className="app-brand"><Logo /> Garage</span>
          <span className="app-chip"><i /> Online</span>
        </div>

        <div className="app-camera">
          <canvas ref={feed} width="480" height="360" aria-hidden="true" />
          <span className="app-live"><i /> LIVE</span>
        </div>

        <div className={`app-door tone-${v.tone}`}>
          <span className="app-tile"><Icon name={v.icon} size={24} /></span>
          <div>
            <p className="app-state" role="status">{v.label}</p>
            <p className="app-meta">{v.meta}</p>
          </div>
        </div>
        <div className="app-progress" style={{ visibility: v.progress === undefined ? 'hidden' : 'visible' }} aria-hidden="true">
          <i style={{ transform: `scaleX(${v.progress ?? 0})` }} />
        </div>

        <div className="app-actions">
          <button ref={button} type="button" className={`app-btn app-${v.kind}${auto ? ' app-auto' : ''}`} aria-disabled={sending} onClick={() => !sending && tap()}>
            <Icon name={v.act} size={22} width={2.4} />
            {sending ? 'Sending…' : v.button}
          </button>
          <p className="app-help">
            {v.help ?? (note && <><Icon name="check" size={14} width={2.6} /> {note}</>)}
          </p>
        </div>

        <div className="app-recent">
          <p className="app-recent-h">Recent</p>
          <ul>
            {recent.map((r) => (
              <li key={r.key} className={`tone-${r.tone}`}>
                <span className="app-tile"><Icon name={r.icon} size={16} /></span>
                <span><strong>{r.title}</strong> · You, from the app</span>
                <time>{r.at}</time>
              </li>
            ))}
          </ul>
        </div>

        <div className="app-tabs" aria-hidden="true">
          <span className="on"><Icon name="closed" />Home</span>
          <span><Icon name="clock" />Activity</span>
          <span><Icon name="sliders" />Settings</span>
        </div>

        {asking && (
          <div className="app-scrim" onKeyDown={(e) => e.key === 'Escape' && answer(false)}>
            <div className="app-sheet" role="group" aria-label="Press the garage button?">
              <p className="app-sheet-h">Press the garage button?</p>
              <p>The door is stopped part-way. One press starts it moving, and it may go up or down. Make sure nothing is under it.</p>
              <button type="button" className="app-btn app-solid" autoFocus onClick={() => answer(true)}>Press the button</button>
              <button type="button" className="app-btn app-secondary" onClick={() => answer(false)}>Cancel</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
