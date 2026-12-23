import { useRef } from 'react'
import DoorFront, { DuskFlat } from '../door/DoorFront'
import { gsap, useGSAP, useScene } from '../scene/useScene'
import { LINKS } from '../data/links'

export default function Hero() {
  const ref = useRef(null)
  useScene(ref, 'hero', 'hero')

  // The words on the driveway leave as the light comes out over it.
  useGSAP(() => {
    gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
      if (!document.documentElement.classList.contains('gl')) return
      gsap.to('.hero-copy', {
        autoAlpha: 0,
        ease: 'none',
        scrollTrigger: { trigger: ref.current, start: 'top top-=4%', end: 'top top-=30%', scrub: true },
      })
    })
  }, { scope: ref })

  return (
    <section ref={ref} id="top" className="scene hero" aria-labelledby="name">
      <div className="pin">
        <DuskFlat />
        <DoorFront name="hero">
          <h1 id="name" className="lettering lettering-name">
            <span data-paint="">Safwan</span> <span data-paint="">Shiblee</span>
          </h1>
        </DoorFront>
        <div className="driveway hero-copy">
          <p>
            I’m a site reliability engineer studying Mechatronics at the University of Waterloo, and I’m looking for a
            2027 co-op.
          </p>
          <ul>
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
