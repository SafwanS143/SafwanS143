import { Component, lazy, Suspense, useEffect, useState } from 'react'
import { onView } from './stage'

const GarageCanvas = lazy(() => import('./GarageCanvas'))
const html = () => document.documentElement

/** If the 3D can't load or run, the flat door stays and the page reads the same. */
class Flat extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    html().classList.remove('gl', 'scene-ready')
    window.dispatchEvent(new Event('resize'))
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

/** The one 3D scene, fixed behind the page. Sections without a door cover it. */
export default function Backdrop() {
  const [load, setLoad] = useState(false)
  const [seen, setSeen] = useState(true)

  useEffect(() => {
    if (!html().classList.contains('gl')) return
    // After the page has painted and settled, or as soon as someone scrolls.
    const go = () => setLoad(true)
    const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 200))
    const whenIdle = () => idle(go, { timeout: 1500 })
    if (document.readyState === 'complete') whenIdle()
    else window.addEventListener('load', whenIdle, { once: true })
    window.addEventListener('scroll', go, { once: true, passive: true })
    return () => {
      window.removeEventListener('load', whenIdle)
      window.removeEventListener('scroll', go)
    }
  }, [])

  useEffect(() => onView((view) => setSeen(view !== null)), [])

  return (
    <div className="backdrop" aria-hidden="true" style={{ visibility: seen ? 'visible' : 'hidden' }}>
      {load && (
        <Flat>
          <Suspense fallback={null}>
            <GarageCanvas />
          </Suspense>
        </Flat>
      )}
    </div>
  )
}
