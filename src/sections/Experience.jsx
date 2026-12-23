import { useRef } from 'react'
import { magnet, monthAt, MONTHS, roles, YEARS } from '../data/experience'
import { gsap, ScrollTrigger, useGSAP } from '../scene/useScene'
import Magnet from './Magnet'

const top = (month) => `${((MONTHS - month) / MONTHS) * 100}%`
const [wolf, fintech, glocal, inilabs] = roles

export default function Experience() {
  const ref = useRef(null)
  const ruler = useRef(null)
  const trolley = useRef(null)
  const date = useRef(null)

  // The trolley runs along the rail to the month you're reading about.
  useGSAP(() => {
    let stops = []
    let length = 0
    const measure = () => {
      length = ruler.current.clientHeight
      const base = ref.current.getBoundingClientRect().top
      stops = [...ref.current.querySelectorAll('[data-from]')].flatMap((el) => {
        const r = el.getBoundingClientRect()
        return [[r.top - base, +el.dataset.from], [r.bottom - base, +el.dataset.to]]
      })
    }
    const calm = document.documentElement.classList.contains('calm')
    const move = calm ? (y) => gsap.set(trolley.current, { y }) : gsap.quickTo(trolley.current, 'y', { duration: 0.35, ease: 'power3' })
    const marks = [...ref.current.querySelectorAll('[data-role]')]
    const place = (self) => {
      if (!stops.length) return
      const y = self.scroll() - self.start + innerHeight * 0.45
      let i = stops.findIndex((s) => s[0] > y)
      if (i < 0) i = stops.length - 1
      const [y1, m1] = stops[Math.max(0, i - 1)]
      const [y2, m2] = stops[i]
      const t = y2 > y1 ? Math.min(1, Math.max(0, (y - y1) / (y2 - y1))) : 1
      const month = m1 + (m2 - m1) * t
      move(((MONTHS - month) / MONTHS) * length)
      date.current.textContent = monthAt(month - 0.001)
      marks.forEach((m) => m.classList.toggle('on', month >= +m.dataset.start && month <= +m.dataset.end))
    }
    ScrollTrigger.create({
      trigger: ref.current,
      start: 'top top',
      end: 'bottom bottom',
      onRefreshInit: measure,
      onRefresh: (self) => {
        measure()
        place(self)
      },
      onUpdate: place,
    })
  }, { scope: ref })

  return (
    <section ref={ref} id="experience" className="indoors experience" aria-labelledby="experience-title">
      <div className="rail" data-rail="" aria-hidden="true" />
      <div className="ruler-col" aria-hidden="true">
        <div ref={ruler} className="ruler">
          {YEARS.map((y) => <span key={y.label} className="year" style={{ top: top(y.at) }}>{y.label}</span>)}
          {[magnet, ...roles].map((r) => (
            <div key={r.id} data-role="" data-start={r.from} data-end={r.to} className={`span span-${r.id}`} style={{ top: top(r.to), height: `${((r.to - r.from) / MONTHS) * 100}%` }}>
              <span>{r.company}</span>
            </div>
          ))}
          <div ref={trolley} className="trolley"><span ref={date}>Dec 2026</span></div>
        </div>
      </div>

      <div className="experience-body">
        <h2 id="experience-title" className="sr-only">Experience</h2>
        <Magnet />
        <div className="roles">
          <Role role={wolf} />
          <div className="roles-pair" data-from={fintech.to} data-to={fintech.from}>
            <Role role={fintech} nested />
            <Role role={glocal} nested />
          </div>
          <Role role={inilabs} />
        </div>
      </div>
    </section>
  )
}

function Role({ role, nested }) {
  const span = nested ? {} : { 'data-from': role.to, 'data-to': role.from }
  return (
    <article className="role" {...span}>
      <h3>{role.company}</h3>
      <p className="role-line">{role.title}, {role.dates}, {role.location}</p>
      <p>{role.text}</p>
      <p className="role-tech"><span className="sr-only">Built with </span>{role.tech}</p>
    </article>
  )
}
