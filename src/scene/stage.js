// The one thing the page and the 3D scene share. The page writes to it (scroll
// progress, the phone's door), the scene reads it when it draws. A plain
// object, so nothing re-renders in React while the door moves.

export const stage = {
  /** Which window onto the scene is on screen: 'hero' | 'garage' | 'contact' | null */
  view: null,
  hero: 0, // 0 outside with the door shut, 1 inside, turned round to face it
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

const showing = new Set()

/** Two windows can be on screen at once; the one that came last is drawn. */
export function setView(view, on) {
  showing.delete(view)
  if (on) showing.add(view)
  const next = [...showing].at(-1) ?? null
  if (next === stage.view) return
  stage.view = next
  readers.forEach((fn) => fn(next))
  redraw()
}

export function onView(fn) {
  readers.add(fn)
  return () => readers.delete(fn)
}
