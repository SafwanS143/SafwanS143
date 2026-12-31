import { ScrollTrigger } from './useScene'

const HANDS = ['wheel', 'touchstart', 'pointerdown', 'keydown']

/**
 * Open a link like /#garaged at its section. ScrollTrigger measures the page while
 * it loads by jumping to the top and back, which ends the browser's own smooth
 * scroll wherever it had got to. So go straight there, again after each measure,
 * until the page has loaded or someone scrolls it themselves.
 */
export function landOnLink() {
  // A reload, or Back from another site: the browser returns to where you were.
  if (performance.getEntriesByType('navigation')[0]?.type !== 'navigate') return
  let id
  try {
    id = decodeURIComponent(location.hash.slice(1))
  } catch {
    return // not something a link here would have
  }
  if (!id) return

  const land = () => document.getElementById(id)?.scrollIntoView({ behavior: 'instant' })
  const stop = () => {
    ScrollTrigger.removeEventListener('refresh', measured)
    HANDS.forEach((e) => removeEventListener(e, stop))
  }
  const measured = () => {
    land()
    if (document.readyState === 'complete') stop()
  }
  HANDS.forEach((e) => addEventListener(e, stop, { passive: true }))
  ScrollTrigger.addEventListener('refresh', measured)
  land()
}
