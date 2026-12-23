// The one thing the page and the 3D scene share. The page writes to it (scroll
// progress, the phone's door), the scene reads it when it draws. A plain
// object, so nothing re-renders in React while the door moves.

export const stage = {
  /** Which window onto the scene is on screen: 'hero' | 'garage' | 'contact' | null */
  view: null,
  hero: 0, // 0 outside with the door shut, 1 inside looking up at the rail
  contact: 0, // 0 open, 1 shut
  sim: 1, // how open the phone's door is
  ready: false,
  /** Set by the scene once it's running. */
  invalidate: null,
  /** Set by the phone: given the canvas after each frame it's in. */
  onFrame: null,
}

export function redraw() {
  stage.invalidate?.()
}

const readers = new Set()

export function setView(view, on) {
  const next = on ? view : stage.view === view ? null : stage.view
  if (next === stage.view) return
  stage.view = next
  readers.forEach((fn) => fn(next))
  redraw()
}

export function onView(fn) {
  readers.add(fn)
  return () => readers.delete(fn)
}
