import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { redraw, setView, stage } from './stage'

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger, useGSAP)
  ScrollTrigger.config({ ignoreMobileResize: true })
}

/** Show a section's window onto the scene, and feed its scroll to `stage[key]`. */
export function useScene(ref, view, key) {
  useGSAP(() => {
    ScrollTrigger.create({
      trigger: ref.current,
      start: 'top bottom',
      end: 'bottom top',
      onToggle: (self) => setView(view, self.isActive),
    })
    if (!key) return
    ScrollTrigger.create({
      trigger: ref.current,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        stage[key] = self.progress
        redraw()
      },
      onRefresh: (self) => {
        stage[key] = self.progress
        redraw()
      },
    })
  }, { scope: ref })
}

export { gsap, ScrollTrigger, useGSAP }
