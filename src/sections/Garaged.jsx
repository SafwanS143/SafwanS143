import { useCallback, useEffect, useRef, useState } from 'react'
import Phone from '../garaged/Phone'
import { drawFlatDoor } from '../garaged/flatDoor'
import { HOPS, start, TOTAL_MS } from '../garaged/machine'
import { useDoor } from '../garaged/useDoor'
import { stage } from '../scene/stage'
import { useScene } from '../scene/useScene'

const FACTS = [
  ['It knows where the door really is.', 'Magnetic switches at both ends of the track confirm every move, so “Closed” in the app means the door is shut, even if someone used the wall button.'],
  ['You can look before you press.', 'The app opens on live video from the garage at 15 frames a second, sent over WebRTC.'],
  ['Nothing on the internet can connect to it.', 'The Raspberry Pi only makes outgoing connections. It accepts none from outside.'],
  ['A late command does nothing.', 'Each one expires after 10 seconds, so a phone coming out of a dead zone can’t move the door by surprise.'],
  ['It takes a reversal seriously.', 'If the door goes back up on its own, closing by voice stays off until someone has checked what was in the way.'],
  ['It’s cheap to leave running.', 'AWS costs about US$0.10 to 0.20 a month.'],
]

export default function Garaged() {
  const stageRef = useRef(null)
  const pin = useRef(null)
  const feed = useRef(null)
  const flat = useRef(null)
  const phone = useRef(null) // moves the phone's own drawing of the door
  const touched = useRef(false)
  const [auto, setAuto] = useState(false)
  const { door, sending, note, send, signal, moved } = useDoor()
  useScene(stageRef, 'garage')

  // The phone's live video is the scene behind it, cropped.
  useEffect(() => {
    // `door` is where the opening is in the picture: its middle and size.
    stage.onFrame = (canvas, door, size) => {
      const el = feed.current
      if (!el?.clientWidth) return
      const shape = el.clientHeight / el.clientWidth
      if (Math.abs(el.height / el.width - shape) > 0.01) el.height = Math.round(el.width * shape)
      const w = Math.min(size.width, Math.max(door.w * 1.3, (door.h * 1.3) / shape))
      const h = w * shape
      const x = Math.max(0, Math.min(size.width - w, door.x - w / 2))
      const y = Math.max(0, door.y - h / 2)
      const k = canvas.width / size.width
      el.getContext('2d').drawImage(canvas, x * k, y * k, w * k, h * k, 0, 0, el.width, el.height)
    }
    const draw = (d) => {
      phone.current?.(d)
      if (document.documentElement.classList.contains('scene-ready')) return
      if (feed.current) drawFlatDoor(feed.current, d.open)
      if (flat.current) drawFlatDoor(flat.current, d.open)
    }
    moved.current = draw
    draw(start)
    return () => {
      stage.onFrame = null
      moved.current = null
    }
  }, [moved])

  // Left alone, the phone presses Close itself, once.
  useEffect(() => {
    if (document.documentElement.classList.contains('calm')) return
    let wait = 0
    let tap = 0
    const io = new IntersectionObserver(([e]) => {
      clearTimeout(wait)
      if (!e.isIntersecting || touched.current) return
      wait = setTimeout(() => {
        if (touched.current) return
        touched.current = true
        setAuto(true)
        tap = setTimeout(() => {
          setAuto(false)
          send()
        }, 650)
      }, 1800)
    }, { threshold: 0.85 })
    io.observe(pin.current)
    return () => {
      io.disconnect()
      clearTimeout(wait)
      clearTimeout(tap)
    }
  }, [send])

  const press = useCallback(() => {
    touched.current = true
    send()
  }, [send])

  return (
    <section id="garaged" aria-labelledby="garaged-title">
      <div className="indoors garaged-open">
        <h2 id="garaged-title" className="big">The door you came in through is real. I built the system that opens it.</h2>
        <p className="lead">
          It’s called garaged. My family uses it to open and close our garage from a phone, by asking Siri, or through
          Google Home. A Raspberry Pi presses the opener’s button for us. This one is a simulation with
          the same rules, so go ahead and press it. Nothing here is connected to our house.{' '}
          <a className="link whitespace-nowrap" href="#garaged-facts">How it works</a>
        </p>
      </div>

      <div ref={stageRef} className="scene garage-stage">
        <div ref={pin} className="pin">
          <canvas ref={flat} className="garage-flat" width="960" height="720" aria-hidden="true" />
          <div className="garage-window" data-garage-window="" aria-hidden="true" />
          <div onPointerDown={() => { touched.current = true }} className="phone-spot">
            <Phone door={door} sending={sending} note={note} onPress={press} feed={feed} auto={auto} follow={phone} />
          </div>
          <figure className="signal">
            <p className="signal-total"><strong><span data-total="">{TOTAL_MS}</span> ms</strong> from request to door moving</p>
            <div className="signal-track" aria-hidden="true">
              <div className="signal-run" ref={signal} />
              {HOPS.map((h) => <i key={h.id} style={{ flexGrow: h.ms }} />)}
            </div>
            <ol className="signal-hops">
              {HOPS.map((h) => (
                <li key={h.id} className={`hop-${h.id}`} style={{ flexGrow: h.ms }}>
                  <span>{h.long && <span className="long">{h.long} </span>}{h.name}</span> <b>{h.label}</b>
                </li>
              ))}
            </ol>
            <figcaption>
              Measured on one Siri close, December 17, 2026. The bar is to scale and plays 5 times slower. The door runs
              3 times faster than the real one, which takes about 13 seconds.
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  )
}

/** The rest of the story, for whoever wants it, after the work history. */
export function GaragedFacts() {
  return (
    <section id="garaged-facts" className="indoors garaged-facts" aria-labelledby="facts-title">
      <h2 id="facts-title" className="big">How the garage door works</h2>
      <dl>
        {FACTS.map(([t, d]) => (
          <div key={t}>
            <dt>{t}</dt>
            <dd>{d}</dd>
          </div>
        ))}
      </dl>
      <p className="lead">
        I built it with a Raspberry Pi 5, Python, Go, TypeScript, Terraform and AWS. And if the internet goes down, the
        door doesn’t care: the app switches to home Wi-Fi and talks straight to the Pi. When I unplugged the internet to
        test it, the relay clicked within 75 ms of every tap.{' '}
        <a className="link" href="https://github.com/SafwanS143/garaged" target="_blank" rel="noreferrer">Read the code on GitHub</a>
      </p>
    </section>
  )
}
