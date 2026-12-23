import { useRef } from 'react'
import { ScrollTrigger, useGSAP } from '../scene/useScene'
import { magnet } from '../data/experience'
import { BYTES, bytes, bytesUsed, container, marksLeft, pipeline, SOURCE_AT } from './graphics'

const WORK = [
  {
    id: 'pipeline',
    title: 'One telemetry pipeline',
    draw: pipeline,
    alt: 'Seventy-seven tangled lines, one for each source, merging into a single line.',
    text: [
      'When something breaks at two in the morning, you want one place to look. The flagship product’s logs, metrics and traces came from Kubernetes clusters, Lambda functions, containers and the network edge. I designed and led its move to OpenTelemetry, and now all of it arrives through one pipeline.',
      'It cut the projected cost of indexing logs by about 64%. The part that collects from firewalls, load balancers and API Gateway handles about 3.4 TB a month, with 100% verified delivery.',
    ],
  },
  {
    id: 'bytes',
    title: 'Room to deploy',
    draw: bytes,
    read: (p) => `${Math.round((bytesUsed(p) / BYTES) * 100)}% of 4 KB used`,
    alt: 'A grid of 4,096 cells, one for each byte, going from 96% full to 37% full.',
    text: [
      'AWS gives each Lambda function 4 KB for its settings. Each square here is one byte, and our fullest function had used 96% of them, so there was almost no room to add another setting.',
      'I moved 58 functions to AWS AppConfig using Terraform, Terragrunt and TypeScript. A settings change now goes live in about 45 seconds, with no redeploy.',
    ],
  },
  {
    id: 'container',
    title: 'Smaller containers',
    draw: container,
    read: (p) => `${marksLeft(p)} executables`,
    alt: 'A box of 320 marks. All but 20 disappear, and the box shrinks by 65%.',
    text: [
      'Six of our production Node.js services each shipped inside an image with about 320 programs in it. I rebuilt those images from scratch, starting with nothing and adding only what the service needs to run.',
      'That came to about 20 programs each, and images up to 65% smaller.',
    ],
  },
]

export default function Magnet() {
  return (
    <article className="magnet" data-from={magnet.to} data-to={magnet.from} aria-labelledby="magnet-title">
      <header>
        <h3 id="magnet-title" className="big">{magnet.company}</h3>
        <p className="role-line">{magnet.title}, {magnet.dates}, {magnet.location}</p>
        <p className="lead">
          Magnet makes the software that police and companies use to investigate digital evidence. I spent the fall of
          2026 on the team that keeps its flagship product running. These are the three pieces of work I’m proudest of.
        </p>
      </header>
      {WORK.map((w) => <Work key={w.id} work={w} />)}
    </article>
  )
}

function Work({ work }) {
  const ref = useRef(null)
  const canvas = useRef(null)
  const reading = useRef(null)

  useGSAP(() => {
    const el = canvas.current
    const ctx = el.getContext('2d')
    const calm = document.documentElement.classList.contains('calm')
    let p = calm ? 1 : 0
    const paint = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, el.width, el.height)
      const k = el.width / el.clientWidth
      ctx.scale(k, k)
      work.draw(ctx, el.clientWidth, el.clientHeight, p)
      if (reading.current) reading.current.textContent = work.read(p)
    }
    const fit = () => {
      const k = Math.min(devicePixelRatio, 2)
      el.width = Math.round(el.clientWidth * k)
      el.height = Math.round(el.clientHeight * k)
      if (el.width) paint()
    }
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    if (!calm) {
      ScrollTrigger.create({
        trigger: ref.current,
        start: 'top 30%',
        end: 'bottom 108%',
        onUpdate: (self) => {
          p = self.progress
          paint()
        },
        onRefresh: (self) => {
          p = self.progress
          if (el.width) paint()
        },
      })
    }
    return () => ro.disconnect()
  }, { scope: ref })

  return (
    <section ref={ref} className="work" aria-labelledby={`${work.id}-title`}>
      <div className="work-pin">
        <div className="work-text">
          <h4 id={`${work.id}-title`}>{work.title}</h4>
          {work.text.map((t) => <p key={t}>{t}</p>)}
        </div>
        <figure className={`work-graphic work-${work.id}`}>
          <canvas ref={canvas} role="img" aria-label={work.alt} />
          {work.id === 'pipeline' && SOURCE_AT.map((s) => (
            <span key={s.name} className="source" style={{ top: `${s.middle * 100}%` }} aria-hidden="true">{s.name}</span>
          ))}
          {work.read && <figcaption ref={reading} aria-hidden="true">{work.read(1)}</figcaption>}
        </figure>
      </div>
    </section>
  )
}
