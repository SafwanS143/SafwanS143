import { useRef } from 'react'
import DoorFront, { DuskFlat } from '../door/DoorFront'
import { gsap, ScrollTrigger, useGSAP, useScene } from '../scene/useScene'
import { EMAIL, LINKS } from '../data/links'

export default function Contact() {
  const ref = useRef(null)
  useScene(ref, 'contact', 'contact')

  useGSAP(() => {
    ScrollTrigger.create({ trigger: ref.current, start: '98% bottom', end: 'max', toggleClass: 'shut' })
  }, { scope: ref })

  // The real link sits on the door and takes over from the paint once it's shut.
  useGSAP(() => {
    gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
      if (!document.documentElement.classList.contains('gl')) return
      gsap.from('.contact-copy', {
        opacity: 0,
        ease: 'none',
        scrollTrigger: { trigger: ref.current, start: '74% bottom', end: '94% bottom', scrub: true },
      })
    })
  }, { scope: ref })

  const [user, host] = EMAIL.split('@')
  return (
    <section ref={ref} id="contact" className="scene contact" aria-labelledby="contact-title">
      <div className="pin">
        <DuskFlat />
        <DoorFront name="contact">
          <a className="lettering lettering-email" href={`mailto:${EMAIL}`} aria-label={`Email ${EMAIL}`}>
            <span data-paint="">{user}</span><span data-paint="">@{host}</span>
          </a>
        </DoorFront>
        <div className="driveway contact-copy">
          <h2 id="contact-title">If you’re hiring for 2027, I’d like to hear from you.</h2>
          <ul>
            <li><a href={`mailto:${EMAIL}`}>Email</a></li>
            {LINKS.map((l) => (
              <li key={l.label}>
                <a href={l.href} target="_blank" rel="noreferrer">{l.label}</a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
