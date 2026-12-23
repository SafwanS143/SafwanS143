import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { DOOR, doorPose, trackPoint } from '../door/pose.js'
import { concrete, enamel, haze, plain, rail, shared, sky } from './materials.js'

const { H, r: R } = DOOR
const PANEL = H / DOOR.panels
const THICK = 0.045

export const ROOM = { depth: 7.4, ceiling: H + 0.78, railY: H + 0.62, openerZ: -5.6 }

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
const DRYWALL = hex('#f1f2ee')
const STEEL = hex('#a9afb0')
const DARK = hex('#3a4048')
const PALE = hex('#dfe2de')
const WALL = hex('#5a6492') // the garage's own siding, slate blue
const TRIM = hex('#8f98c6')

/** A pile of coloured boxes and cylinders that draws in one call. */
function pile() {
  const parts = []
  const add = (geometry, colour) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    const n = g.attributes.position.count
    const tint = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) tint.set(colour, i * 3)
    g.setAttribute('tint', new THREE.BufferAttribute(tint, 3))
    parts.push(g)
    return api
  }
  const api = {
    add,
    box(w, h, d, x, y, z, colour, rx = 0) {
      const g = new THREE.BoxGeometry(w, h, d)
      if (rx) g.rotateX(rx)
      return add(g.translate(x, y, z), colour)
    },
    tube(radius, length, x, y, z, colour, axis = 'x', top = radius) {
      const g = new THREE.CylinderGeometry(top, radius, length, 20)
      if (axis === 'x') g.rotateZ(Math.PI / 2)
      if (axis === 'z') g.rotateX(Math.PI / 2)
      return add(g.translate(x, y, z), colour)
    },
    mesh(options) {
      return new THREE.Mesh(mergeGeometries(parts), plain(options))
    },
  }
  return api
}

/** A flat strip following the track, `inset` metres into the room. */
function trackStrip(x, width, inset, colour, group) {
  const steps = [0, H * 0.5]
  for (let i = 0; i <= 14; i++) steps.push(H + (i / 14) * ((Math.PI * R) / 2))
  steps.push(H + (Math.PI * R) / 2 + 2.05)
  const pts = steps.map((s) => trackPoint(s))
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]
    const b = pts[i + 1]
    const len = Math.hypot(b.y - a.y, b.z - a.z)
    const tilt = Math.atan2(b.z - a.z, b.y - a.y)
    const g = new THREE.BoxGeometry(width, len + 0.004, 0.012)
    g.translate(0, len / 2, -inset)
    g.rotateX(tilt)
    g.translate(x, a.y, a.z)
    group.add(g, colour)
  }
}

function room(W) {
  const roomW = W + 1.5
  const { depth: D, ceiling: C, railY, openerZ } = ROOM
  const p = pile()
  const hw = W / 2

  // Inside: ceiling, side walls, back wall, the wall around the door
  // (starting a little behind the wall, so none of it shows from outside)
  const back = -D / 2 - 0.03
  p.box(roomW, 0.1, D - 0.06, 0, C + 0.05, back, DRYWALL)
  p.box(0.1, C, D - 0.06, -roomW / 2 - 0.05, C / 2, back, DRYWALL)
  p.box(0.1, C, D - 0.06, roomW / 2 + 0.05, C / 2, back, DRYWALL)
  p.box(roomW, C, 0.1, 0, C / 2, -D - 0.05, DRYWALL)
  const side = (roomW - W) / 2
  for (const s of [-1, 1]) {
    p.box(side, C, 0.04, s * (hw + side / 2), C / 2, -0.08, DRYWALL)
    p.box(0.09, 0.14, D - 0.06, s * (roomW / 2 - 0.01), 0.07, back, PALE)
  }
  p.box(W, C - H, 0.04, 0, H + (C - H) / 2, -0.08, DRYWALL)

  // Outside: a small detached garage with a flat roof
  const eave = H + 0.27
  const wallW = 0.27
  for (const s of [-1, 1]) {
    p.box(wallW, eave, 0.14, s * (hw + wallW / 2), eave / 2, 0.03, WALL)
    p.box(0.10, H + 0.1, 0.05, s * (hw + 0.05), (H + 0.1) / 2, 0.12, TRIM)
  }
  p.box(W, eave - H, 0.14, 0, H + (eave - H) / 2, 0.03, WALL)
  p.box(W + 0.2, 0.10, 0.05, 0, H + 0.05, 0.12, TRIM)
  p.box(W + wallW * 2 + 0.24, 0.07, 0.24, 0, eave + 0.035, 0.06, DARK)
  p.box(W + wallW * 2 + 0.20, 0.02, 0.2, 0, eave + 0.08, 0.06, WALL)
  for (let y = 0.24; y < eave; y += 0.24) {
    for (const s of [-1, 1]) p.box(wallW - 0.1, 0.008, 0.012, s * (hw + wallW / 2 + 0.05), y, 0.1, hex('#3c4574'))
  }

  // Tracks, hangers, and the shaft and springs over the door
  for (const s of [-1, 1]) {
    trackStrip(s * (hw + 0.045), 0.05, 0.085, STEEL, p)
    trackStrip(s * (hw + 0.07), 0.008, 0.06, STEEL, p)
    p.box(0.03, C - H - R, 0.03, s * (hw + 0.07), (C + H + R) / 2, -2.2, STEEL)
  }
  p.tube(0.013, W + 0.3, 0, H + 0.24, -0.17, STEEL)
  for (const s of [-1, 1]) {
    p.tube(0.06, 0.09, s * (hw + 0.06), H + 0.24, -0.17, STEEL)
    for (let i = 0; i < 26; i++) p.tube(0.034, 0.013, s * (0.12 + i * 0.021), H + 0.24, -0.17, i % 2 ? DARK : STEEL)
  }

  // Opener: hung at the far end of the rail
  p.box(0.34, 0.17, 0.46, 0, railY - 0.03, openerZ - 0.2, PALE)
  p.box(0.30, 0.05, 0.40, 0, railY - 0.14, openerZ - 0.2, [2, 1.96, 1.9])
  for (const s of [-1, 1]) p.box(0.02, 0.2, 0.02, s * 0.14, C - 0.08, openerZ - 0.2, STEEL)

  // Safety sensors by the floor, one each side
  for (const s of [-1, 1]) {
    p.box(0.05, 0.09, 0.05, s * (hw + 0.03), 0.15, -0.16, DARK)
    p.box(0.012, 0.012, 0.012, s * (hw + 0.03), 0.17, -0.19, s < 0 ? [1.3, 1.9, 1.4] : [2, 1.6, 1.15])
  }
  return p.mesh()
}

function things(W) {
  const roomW = W + 1.5
  const { depth: D } = ROOM
  const p = pile()
  // The back wall: a bench, and the parts cabinet that comes back later
  const bench = Math.min(2.4, roomW * 0.42)
  const bx = -roomW / 2 + bench / 2 + 0.25
  p.box(bench, 0.06, 0.62, bx, 0.92, -D + 0.34, hex('#b98f5d'))
  for (const s of [-1, 1]) p.box(0.07, 0.9, 0.5, bx + s * (bench / 2 - 0.08), 0.45, -D + 0.32, DARK)
  p.box(bench - 0.2, 0.04, 0.45, bx, 0.28, -D + 0.32, PALE)
  p.box(0.34, 0.2, 0.26, bx - bench * 0.25, 1.05, -D + 0.3, hex('#2f3f8f'))
  p.box(0.22, 0.13, 0.2, bx + bench * 0.05, 1.015, -D + 0.3, STEEL)
  const cw = Math.min(1.5, roomW * 0.32)
  const cx = roomW / 2 - cw / 2 - 0.35
  p.box(cw, 0.86, 0.36, cx, 1.5, -D + 0.18, hex('#2f3f8f'))
  for (let c = 0; c < 3; c++) {
    for (let q = 0; q < 2; q++) {
      const w = cw / 3
      const x = cx - cw / 2 + w * (c + 0.5)
      const y = 1.29 + q * 0.41
      p.box(w - 0.03, 0.37, 0.03, x, y, -D + 0.375, hex('#c9cdcb'))
      p.box(w * 0.5, 0.07, 0.012, x, y + 0.08, -D + 0.395, DRYWALL)
      p.box(w * 0.34, 0.03, 0.04, x, y - 0.06, -D + 0.4, DARK)
    }
  }
  // A ladder, bins and a pegboard, so it's a garage and not a box
  const lx = -roomW / 2 + 0.16
  for (const z of [-D + 1.5, -D + 1.92]) p.box(0.05, 2.1, 0.07, lx, 1.07, z, hex('#7d86b8'))
  for (let y = 0.3; y < 2.1; y += 0.3) p.box(0.04, 0.03, 0.42, lx, y, -D + 1.71, hex('#7d86b8'))
  p.box(bench - 0.1, 0.8, 0.03, bx, 1.75, -D + 0.02, hex('#d5cdbb'))
  for (let i = 0; i < 5; i++) {
    const x = bx - bench * 0.36 + i * bench * 0.18
    const l = [0.34, 0.26, 0.4, 0.3, 0.22][i]
    p.box(0.035, l, 0.03, x, 2.02 - l / 2, -D + 0.05, i % 2 ? DARK : hex('#2f3f8f'))
    if (i !== 3) p.box(0.13, 0.05, 0.035, x, 2.02, -D + 0.055, STEEL)
  }
  for (const [i, c] of ['#2f3f8f', '#8a93c4', '#dfe2de'].entries()) {
    p.box(0.5, 0.36, 0.42, cx - 0.55 + i * 0.55, 0.18, -D + 0.3, hex(c))
    if (i < 2) p.box(0.5, 0.36, 0.42, cx - 0.55 + i * 0.55, 0.55, -D + 0.3, hex(['#8a93c4', '#dfe2de'][i]))
  }
  return p.mesh()
}

function street() {
  const p = pile()
  // Across the street, for the view out from inside
  p.box(7, 3.0, 5, -7.5, 1.5, 27, hex('#39437a'))
  p.box(8.5, 4.4, 5, 5.5, 2.2, 29, hex('#333d72'))
  for (const [x, y, z] of [[-8.6, 1.5, 24.4], [-6.4, 1.5, 24.4], [3.4, 1.5, 26.4], [6.9, 3.3, 26.4]]) {
    p.box(0.9, 0.85, 0.05, x, y, z, [1.98, 1.78, 1.5])
  }
  return p.mesh()
}

/** The steel back of one panel: skin, uprights, a strut and hinges. */
function panelBack(W) {
  const p = pile()
  const L = PANEL
  p.box(W, L + 0.001, THICK - 0.004, 0, L / 2, -THICK / 2 - 0.002, hex('#e4e6e2'))
  const n = Math.max(2, Math.round(W / 1.1))
  for (let i = 0; i <= n; i++) {
    const x = -W / 2 + 0.05 + (i / n) * (W - 0.1)
    p.box(0.07, L - 0.05, 0.012, x, L / 2, -THICK - 0.006, hex('#b3babb'))
    p.box(0.06, 0.11, 0.02, x, 0.02, -THICK - 0.016, STEEL)
  }
  p.box(W - 0.02, 0.05, 0.035, 0, L - 0.09, -THICK - 0.018, hex('#bcc3c3'))
  return p
}

export function buildGarage(W, map) {
  const root = new THREE.Group()
  const { depth: D, ceiling: C, railY, openerZ } = ROOM
  shared.uW.value = W
  shared.uH.value = H
  shared.uDepth.value = D
  shared.uRoomW.value = W + 1.5
  shared.uCeil.value = C

  const dome = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 20), sky())
  dome.renderOrder = -1
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 60).rotateX(-Math.PI / 2).translate(0, 0, 30), concrete())
  const slab = new THREE.Mesh(new THREE.PlaneGeometry(W + 1.5, D).rotateX(-Math.PI / 2).translate(0, 0, -D / 2), ground.material)
  const props = things(W)
  root.add(dome, ground, slab, room(W), props, street())

  // The rail is 1 m wide here and scaled to match the page's rail on screen.
  const railLength = -openerZ - 0.1
  const railMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 0.05, railLength).translate(0, railY, -0.1 - railLength / 2), rail())
  root.add(railMesh)

  // Four panels, sharing geometry
  const face = new THREE.PlaneGeometry(W, PANEL, 16, 1).translate(0, PANEL / 2, 0)
  const back = panelBack(W).mesh({ defines: { FLEX: 1 } })
  const seal = pile().box(W, 0.03, 0.05, 0, -0.008, -THICK / 2, DARK).mesh()
  const roller = pile().tube(0.026, 0.022, W / 2 + 0.05, 0, -0.07, DARK).tube(0.026, 0.022, -W / 2 - 0.05, 0, -0.07, DARK)
    .tube(0.007, 0.09, W / 2 + 0.01, 0, -0.07, STEEL).tube(0.007, 0.09, -W / 2 - 0.01, 0, -0.07, STEEL).mesh()
  const panels = []
  const rollers = []
  for (let i = 0; i < DOOR.panels; i++) {
    const g = new THREE.Group()
    const front = new THREE.Mesh(face, enamel(map))
    front.material.uniforms.uPanel.value = PANEL
    front.material.uniforms.uv0.value = i
    g.add(front, i ? back.clone() : back)
    if (i === 0) g.add(seal)
    panels.push(g)
    root.add(g)
  }
  for (let i = 0; i <= DOOR.panels; i++) {
    const m = i ? roller.clone() : roller
    rollers.push(m)
    root.add(m)
  }

  const trolley = pile().box(0.07, 0.07, 0.2, 0, railY - 0.03, 0, DARK).mesh()
  const arm = pile().box(0.03, 1, 0.012, 0, 0.5, 0, STEEL).mesh()
  root.add(trolley, arm)

  const mist = new THREE.Mesh(new THREE.PlaneGeometry(W + 1.4, 2.6).translate(0, 1.3, 0.2), haze())
  mist.renderOrder = 5
  root.add(mist)

  function setDoor(openness, flex = 0) {
    const pose = doorPose(openness)
    shared.uGap.value = Math.max(0.014, pose.hinges[0].y)
    shared.uFlex.value = flex
    pose.panels.forEach((p, i) => {
      const g = panels[i]
      g.position.set(0, p.y, p.z)
      g.rotation.x = p.tilt
      g.children[0].material.uniforms.uTilt.value = p.tilt
    })
    pose.hinges.forEach((h, i) => {
      const next = pose.panels[Math.min(i, 3)]
      rollers[i].position.set(0, h.y, h.z)
      rollers[i].rotation.x = next.tilt
    })
    // The arm joins the top of the door to the trolley on the rail.
    const top = pose.hinges[4]
    const ty = railY - 0.06
    const ay = top.y - 0.06
    const reach = Math.max(ty - ay, 0.05)
    const dz = -Math.sqrt(Math.max(0.52 ** 2 - reach ** 2, 0))
    trolley.position.z = top.z + dz - 0.13
    arm.position.set(0, ay, top.z - 0.06)
    arm.rotation.x = Math.atan2(dz - 0.07, reach)
    arm.scale.y = Math.hypot(dz - 0.07, reach)
  }

  function dispose() {
    root.traverse((o) => {
      o.geometry?.dispose()
      o.material?.dispose()
    })
  }

  return { root, railMesh, mist, props, setDoor, dispose, W }
}
