import { useEffect, useRef, useState } from 'react'

const PLACES = [
  { id: 'garaged', label: 'Garage door' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'about', label: 'About' },
  { id: 'contact', label: 'Contact' },
]

export default function Nav() {
  const [open, setOpen] = useState(false)
  const [over, setOver] = useState('night') // what's behind it: night (on the sky), dusk (moving) or page
  const button = useRef(null)

  useEffect(() => {
    const at = () => {
      const under = document.elementsFromPoint(innerWidth / 2, 28).find((el) => el.closest('main'))
      const scene = under?.closest('.hero, .contact')
      // It sits straight on the sky until the scene starts to move under it.
      const moved = scene?.classList.contains('hero') && -scene.getBoundingClientRect().top > innerHeight * 0.04
      const pinned = scene ? scene.offsetHeight - innerHeight : 0
      const indoors = moved && (pinned < 10 || -scene.getBoundingClientRect().top > pinned * 0.38)
      setOver(!scene || indoors ? 'page' : moved ? 'dusk' : 'night')
    }
    at()
    let queued = 0
    const onScroll = () => {
      if (!queued) queued = requestAnimationFrame(() => { queued = 0; at() })
    }
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(queued)
      removeEventListener('scroll', onScroll)
      removeEventListener('resize', onScroll)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false)
        button.current?.focus()
      }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [open])

  return (
    <header className={`nav nav-${over}${open ? ' nav-open' : ''}`}>
      <nav aria-label="Main">
        <a className="nav-home" href="#top" onClick={() => setOpen(false)}>Safwan Shiblee</a>
        <button ref={button} type="button" className="nav-toggle" aria-expanded={open} aria-controls="places" onClick={() => setOpen(!open)}>
          {open ? 'Close' : 'Menu'}
        </button>
        <ul id="places">
          {PLACES.map((p) => (
            <li key={p.id}>
              <a href={`#${p.id}`} onClick={() => setOpen(false)}>{p.label}</a>
            </li>
          ))}
          <li><a href="/resume.pdf" target="_blank" rel="noreferrer">Résumé</a></li>
        </ul>
      </nav>
    </header>
  )
}
