import { useEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { DOOR } from '../door/pose'
import { buildGarage, ROOM } from './model'
import { shared } from './materials'
import { paintDoor } from './lettering'
import { stage } from './stage'

const { H } = DOOR
const FOV = 38
const html = () => document.documentElement
const calm = () => html().classList.contains('calm')

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const mix = (a, b, t) => a + (b - a) * t
const ramp = (x, a, b) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
/** Let the browser do anything it's waiting to do. */
const breathe = () => window.scheduler?.yield?.() ?? new Promise((r) => setTimeout(r))
const tanHalf = (deg) => Math.tan((deg * Math.PI) / 360)

/**
 * Compile the shaders one at a time. Sent all together, the page has to wait
 * for the graphics driver, which on a first visit takes long enough to notice.
 */
async function compile(gl, root, camera, scene) {
  const seen = new Set()
  const meshes = []
  root.traverse((o) => {
    if (!o.isMesh) return
    const key = o.material.fragmentShader + JSON.stringify(o.material.defines)
    if (!seen.has(key)) meshes.push(o)
    seen.add(key)
  })
  for (const mesh of meshes) {
    await gl.compileAsync(mesh, camera, scene)
    await breathe()
  }
}

/** A box on the page, relative to the pinned screen it sits in. */
function rectIn(el) {
  const pin = el.closest('.pin').getBoundingClientRect()
  const r = el.getBoundingClientRect()
  return { x: r.left - pin.left, y: r.top - pin.top, w: r.width, h: r.height }
}

/** The camera that puts the closed door exactly over a box on the page. */
function outsideCamera(rect, W, size) {
  const perPx = W / rect.w
  return {
    x: (size.width / 2 - (rect.x + rect.w / 2)) * perPx,
    y: H / 2 + (rect.y + rect.h / 2 - size.height / 2) * perPx,
    z: (size.height * perPx) / 2 / tanHalf(FOV),
  }
}

/** The camera up by the opener, where the real one is, looking back at the door. */
function insideCamera(window_, W, size) {
  const from = { x: 0.34, y: H - 0.12, z: -5.2 }
  const at = { x: 0, y: H * 0.47, z: 0 }
  const d = Math.hypot(from.y - at.y, from.z)
  const half = clamp((W * size.height) / (2 * d * window_.wide), tanHalf(26), tanHalf(84))
  return {
    ...from,
    half,
    wide: (W * size.height) / (2 * d * half), // the door's width on screen
    // Turned to the left, past the tools on the wall
    yaw: Math.PI - Math.atan2(from.x - at.x, at.z - from.z),
    pitch: -Math.atan2(from.y - at.y, Math.hypot(from.x - at.x, from.z - at.z)),
    shiftX: size.width / 2 - (window_.x + window_.w / 2),
    shiftY: size.height / 2 - (window_.y + window_.h / 2),
  }
}

function Scene() {
  const { gl, scene, camera, size, invalidate } = useThree()
  const [layout, setLayout] = useState(null)
  const built = useRef(null)
  const now = useRef({ view: undefined, p: 0, open: 0, speed: 0, flex: 0 })

  // Measure the page's flat doors and build ours to match. Again on resize.
  // It's done in short steps, with the shaders compiled off the main thread, so
  // the page stays responsive while it happens.
  useEffect(() => {
    let live = true
    const build = async () => {
      await document.fonts.ready
      await breathe()
      if (!live) return
      const hero = document.querySelector('[data-door="hero"]')
      const contact = document.querySelector('[data-door="contact"]') ?? hero
      const window_ = document.querySelector('[data-garage-window]') ?? hero
      const rect = rectIn(hero)
      const W = H * (rect.w / rect.h)
      const garage = rectIn(window_)
      // As wide as it can be without the door's height leaving its window
      garage.wide = Math.min(garage.w, garage.h * (W / H) * (size.width > size.height ? 1.1 : 0.88))
      const px = Math.min(2048, Math.round(rect.w * Math.min(devicePixelRatio, 2) * 1.25))
      const maps = []
      for (const door of [hero, contact]) {
        maps.push(paintDoor(door, px))
        await breathe()
      }
      const old = built.current
      const model = old && Math.abs(old.model.W - W) < 0.001 ? old.model : await buildGarage(W, maps[0], breathe)
      await breathe()
      if (model !== old?.model) await compile(gl, model.root, camera, scene)
      gl.initTexture(maps[0])
      await breathe()
      const next = { model, hero: rect, contact: rectIn(contact), garage, W, maps }
      if (!live) {
        maps.forEach((m) => m.dispose())
        if (model !== old?.model) model.dispose()
        return
      }
      built.current = next
      setLayout(next)
      old?.maps.forEach((m) => m.dispose())
      if (old && old.model !== model) old.model.dispose()
    }
    build()
    return () => {
      live = false
    }
  }, [size.width, size.height, gl, camera, scene])

  const garage = layout?.model
  useEffect(() => () => {
    built.current?.maps.forEach((m) => m.dispose())
    built.current?.model.dispose()
  }, [])

  useEffect(() => {
    stage.invalidate = invalidate
    invalidate()
    return () => {
      stage.invalidate = null
    }
  }, [invalidate, garage, layout])

  useFrame((_, dt) => {
    if (!garage || !layout) return
    const n = now.current
    if (stage.ready && !stage.view) {
      n.view = undefined // out of sight: don't draw, and start fresh next time
      return
    }
    const view = stage.view ?? 'hero'
    const still = calm()
    const goal = view === 'garage' ? 0 : still ? (view === 'hero' ? 0 : 1) : stage[view]
    const door =
      view === 'garage' ? stage.sim
        : view === 'contact' ? 1 - ramp(goal, 0.12, 0.86)
          : still ? 1
            : goal > 0.96 ? stage.sim // turned round: it's the phone's door from here
              : ramp(goal, 0.02, 0.5)

    let moving = false
    if (n.view !== view || n.layout !== layout) {
      // Arrived from somewhere else on the page: be there already.
      const map = layout.maps[view === 'contact' ? 1 : 0]
      garage.root.traverse((o) => {
        if (o.material?.uniforms.uMap) o.material.uniforms.uMap.value = map
      })
      Object.assign(n, { view, layout, p: goal, open: door, speed: 0, flex: 0 })
    } else {
      dt = Math.min(dt, 1 / 20)
      n.p += (goal - n.p) * (1 - Math.exp(-dt * 11))
      // The door hangs on springs: it lags a little, and settles at each end.
      const steps = 6
      const h = dt / steps
      const before = n.speed
      for (let i = 0; i < steps; i++) {
        n.speed += ((door - n.open) * 190 - n.speed * 19) * h
        n.open += n.speed * h
        if (n.open < 0) {
          n.open = 0
          n.speed *= -0.22
        }
      }
      const push = clamp((n.speed - before) / Math.max(dt, 0.001), -5, 5)
      n.flex += (-push * 0.0045 - n.flex) * (1 - Math.exp(-dt * 16))
      moving = Math.abs(goal - n.p) > 0.0002 || Math.abs(door - n.open) > 0.0002 || Math.abs(n.speed) > 0.001 || Math.abs(n.flex) > 0.0001
      if (!moving) Object.assign(n, { p: goal, open: door, speed: 0, flex: 0 })
    }
    garage.setDoor(n.open, n.flex)

    camera.clearViewOffset()
    camera.rotation.set(0, 0, 0, 'YXZ')
    camera.near = 0.05
    camera.far = 120
    garage.mist.visible = view !== 'garage' && !(view === 'hero' && n.p > 0.55)
    // Standing open for reduced motion, the name reads against a bare wall.
    garage.props.visible = !(still && view === 'hero')

    const inside = insideCamera(layout.garage, layout.W, size)
    let turned = 0 // 0 the way you came in, 1 looking back at the door
    if (view === 'garage') {
      turned = 1
      camera.position.set(inside.x, inside.y, inside.z)
      shared.uTungsten.value = 0.2
      shared.uLamp.value = 1.08
    } else {
      const a = outsideCamera(layout[view], layout.W, size)
      const p = n.p
      if (view === 'contact') {
        camera.position.set(a.x, a.y, a.z * mix(0.86, 1, ramp(p, 0, 0.9)))
        shared.uTungsten.value = 1
        shared.uLamp.value = 1
      } else {
        // In under the door, a look at the bench, then round to face the door
        // from exactly where the phone's section picks it up.
        turned = ramp(p, 0.58, 0.95)
        const back = ramp(p, 0.54, 0.95)
        camera.position.set(
          mix(a.x, inside.x, back),
          mix(mix(a.y, 1.42, ramp(p, 0.08, 0.46)), inside.y, back),
          mix(mix(a.z, -2.2, ramp(p, 0.04, 0.64)), inside.z, back),
        )
        shared.uTungsten.value = still ? 0.55 : mix(1, 0.2, ramp(p, 0.26, 0.52))
        shared.uLamp.value = mix(1, 1.08, ramp(p, 0.26, 0.52))
      }
    }
    camera.rotation.set(inside.pitch * turned, inside.yaw * turned, 0, 'YXZ')
    camera.fov = (Math.atan(mix(tanHalf(FOV), inside.half, turned)) * 360) / Math.PI
    if (turned) camera.setViewOffset(size.width, size.height, inside.shiftX * turned, inside.shiftY * turned, size.width, size.height)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    gl.render(scene, camera)
    if (view === 'garage') {
      const r = layout.garage
      stage.onFrame?.(gl.domElement, { x: r.x + r.w / 2, y: r.y + r.h / 2, w: inside.wide, h: (inside.wide * H) / layout.W }, size)
    }

    if (!stage.ready) {
      stage.ready = true
      html().classList.add('scene-ready')
    }
    if (moving) invalidate()
  }, 1)

  return garage ? <primitive object={garage.root} /> : null
}

export default function GarageCanvas() {
  const phone = window.matchMedia('(max-width: 760px)').matches
  return (
    <Canvas
      flat
      frameloop="demand"
      dpr={[1, phone ? 1.5 : 2]}
      gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
      resize={{ scroll: false }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', () => html().classList.remove('gl', 'scene-ready'))
      }}
    >
      <Scene />
    </Canvas>
  )
}
