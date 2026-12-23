import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { DOOR, doorPose, trackPoint } from '../door/pose.js'
import { concrete, enamel, haze, plain, rail, shade, shared, sky } from './materials.js'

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
const DUSK = hex('#2f3f8f')
const PERI = hex('#8a93c4')
const RUBBER = hex('#2b2f38')
const WOOD = hex('#b98f5d')
const OAK = hex('#96703f')
const CARD = hex('#c8a87c')
const LEAF = hex('#33465a')

// The door runs behind the wall over the opening and under its springs, clear of both.
export const HEADER_Z = 0.025
export const SPRINGS = { y: H + 0.52, z: -0.05, radius: 0.034 }

const BENDS = 16 // the door's face and back bend at the same places, or one shows through the other

/** A pile of coloured boxes and cylinders that draws in one call. */
function pile() {
  const parts = []
  const add = (geometry, colour) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    const n = g.attributes.position.count
    const tint = new Float32Array(n * 3)
    for (let i = 0; i < n * 3; i++) tint[i] = colour[i % 3]
    g.setAttribute('tint', new THREE.BufferAttribute(tint, 3))
    parts.push(g)
    return api
  }
  const api = {
    add,
    box(w, h, d, x, y, z, colour, rx = 0, bends = 1) {
      const g = new THREE.BoxGeometry(w, h, d, bends)
      if (rx) g.rotateX(rx)
      return add(g.translate(x, y, z), colour)
    },
    tube(radius, length, x, y, z, colour, axis = 'x', top = radius) {
      const g = new THREE.CylinderGeometry(top, radius, length, 20)
      if (axis === 'x') g.rotateZ(Math.PI / 2)
      if (axis === 'z') g.rotateX(Math.PI / 2)
      return add(g.translate(x, y, z), colour)
    },
    /** A round bar from one point to another. */
    rod(a, b, radius, colour) {
      const from = new THREE.Vector3(...a)
      const along = new THREE.Vector3(...b).sub(from)
      const g = new THREE.CylinderGeometry(radius, radius, along.length(), 8)
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.clone().normalize()))
      return add(g.translate(...from.addScaledVector(along, 0.5).toArray()), colour)
    },
    ring(radius, thick, x, y, z, colour, axis = 'z') {
      const g = new THREE.TorusGeometry(radius, thick, thick > 0.05 ? 16 : 8, 28)
      if (axis === 'x') g.rotateY(Math.PI / 2)
      if (axis === 'y') g.rotateX(Math.PI / 2)
      return add(g.translate(x, y, z), colour)
    },
    ball(rx, ry, rz, x, y, z, colour) {
      return add(new THREE.SphereGeometry(1, 14, 10).scale(rx, ry, rz).translate(x, y, z), colour)
    },
    /** A pitched roof, its ridge running left to right. */
    roof(w, h, d, x, y, z, colour) {
      const end = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)])
      const g = new THREE.ExtrudeGeometry(end, { depth: w, bevelEnabled: false })
      return add(g.translate(0, 0, -w / 2).rotateY(Math.PI / 2).translate(x, y, z), colour)
    },
    mesh(options) {
      return new THREE.Mesh(mergeGeometries(parts), plain(options))
    },
    shadow() {
      return new THREE.Mesh(mergeGeometries(parts), shade())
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

async function room(W, breathe) {
  const roomW = W + 1.5
  const { depth: D, ceiling: C, railY, openerZ } = ROOM
  const p = pile()
  const inner = pile() // never seen from outside, except through the opening
  const hw = W / 2

  // Inside: ceiling, side walls, back wall, the wall around the door
  const long = D + HEADER_Z
  const back = (HEADER_Z - D) / 2
  inner.box(roomW, 0.1, long, 0, C + 0.05, back, DRYWALL)
  inner.box(0.1, C, long, -roomW / 2 - 0.05, C / 2, back, DRYWALL)
  inner.box(0.1, C, long, roomW / 2 + 0.05, C / 2, back, DRYWALL)
  inner.box(roomW, C, 0.1, 0, C / 2, -D - 0.05, DRYWALL)
  const side = (roomW - W) / 2
  for (const s of [-1, 1]) {
    inner.box(side, C, 0.02, s * (hw + side / 2), C / 2, -0.045, DRYWALL)
    inner.box(0.09, 0.14, long, s * (roomW / 2 - 0.01), 0.07, back, PALE)
  }
  inner.box(roomW, C - H, 0.008, 0, (C + H) / 2, HEADER_Z + 0.004, DRYWALL)

  await breathe()

  // Outside: a small detached garage with a flat roof
  const eave = H + 0.27
  const wallW = 0.27
  for (const s of [-1, 1]) {
    p.box(wallW, H, 0.14, s * (hw + wallW / 2), H / 2, 0.03, WALL)
    p.box(0.10, H + 0.1, 0.05, s * (hw + 0.05), (H + 0.1) / 2, 0.12, TRIM)
  }
  p.box(W + wallW * 2, eave - H, 0.065, 0, (eave + H) / 2, 0.0675, WALL)
  p.box(W + 0.2, 0.10, 0.05, 0, H + 0.05, 0.12, TRIM)
  p.box(W, 0.032, 0.03, 0, H + 0.004, 0.045, DARK) // the seal along the top of the door
  p.box(W + wallW * 2 + 0.24, 0.07, 0.14, 0, eave + 0.035, 0.11, DARK)
  p.box(W + wallW * 2 + 0.20, 0.02, 0.12, 0, eave + 0.08, 0.1, WALL)
  for (let y = 0.24; y < eave; y += 0.24) {
    for (const s of [-1, 1]) p.box(wallW - 0.1, 0.008, 0.012, s * (hw + wallW / 2 + 0.05), y, 0.1, hex('#3c4574'))
  }

  await breathe()

  // Tracks, hangers, and the shaft and springs over the door
  for (const s of [-1, 1]) {
    trackStrip(s * (hw + 0.045), 0.05, 0.085, STEEL, p)
    trackStrip(s * (hw + 0.07), 0.008, 0.06, STEEL, p)
    p.box(0.03, C - H - R, 0.03, s * (hw + 0.07), (C + H + R) / 2, -2.2, STEEL)
  }
  inner.tube(0.013, W + 0.3, 0, SPRINGS.y, SPRINGS.z, STEEL)
  for (const s of [-1, 1]) {
    inner.tube(0.06, 0.09, s * (hw + 0.06), SPRINGS.y, SPRINGS.z, STEEL)
    for (let i = 0; i < 26; i++) inner.tube(SPRINGS.radius, 0.013, s * (0.12 + i * 0.021), SPRINGS.y, SPRINGS.z, i % 2 ? DARK : STEEL)
  }

  await breathe()

  // Opener: hung at the far end of the rail
  p.box(0.34, 0.17, 0.46, 0, railY - 0.03, openerZ - 0.2, PALE)
  p.box(0.30, 0.05, 0.40, 0, railY - 0.14, openerZ - 0.2, [2, 1.96, 1.9])
  for (const s of [-1, 1]) p.box(0.02, 0.2, 0.02, s * 0.14, C - 0.08, openerZ - 0.2, STEEL)

  // Safety sensors by the floor, one each side
  for (const s of [-1, 1]) {
    p.box(0.05, 0.09, 0.05, s * (hw + 0.03), 0.15, -0.16, DARK)
    p.box(0.012, 0.012, 0.012, s * (hw + 0.03), 0.17, -0.19, s < 0 ? [1.3, 1.9, 1.4] : [2, 1.6, 1.15])
  }
  const group = new THREE.Group()
  group.add(p.mesh(), inner.mesh({ defines: { INNER: 1 } }))
  return group
}

/** A bicycle seen side on, standing at (x, z). */
function bicycle(p, x, z) {
  const at = (u, y, dz = 0) => [x + u, y, z + dz]
  for (const u of [-0.52, 0.52]) {
    p.ring(0.32, 0.022, x + u, 0.342, z, RUBBER)
    p.ring(0.295, 0.009, x + u, 0.342, z, STEEL)
    p.tube(0.03, 0.09, x + u, 0.342, z, STEEL, 'z')
  }
  const rear = at(-0.52, 0.342)
  const crank = at(-0.09, 0.29)
  const seat = at(-0.22, 0.76)
  const head = at(0.33, 0.8)
  const neck = at(0.37, 0.66)
  for (const [a, b] of [[crank, seat], [seat, head], [crank, neck], [head, neck]]) p.rod(a, b, 0.019, DUSK)
  for (const [a, b] of [[rear, crank], [rear, seat]]) p.rod(a, b, 0.011, DUSK)
  p.rod(neck, at(0.52, 0.342), 0.014, STEEL)
  p.rod(seat, at(-0.245, 0.87), 0.013, STEEL)
  p.box(0.25, 0.04, 0.13, x - 0.23, 0.89, z, RUBBER)
  p.rod(head, at(0.31, 0.93), 0.014, STEEL)
  p.rod(at(0.33, 0.93, -0.24), at(0.33, 0.93, 0.24), 0.013, RUBBER)
  p.ring(0.085, 0.009, ...crank, STEEL)
  p.rod(at(-0.09, 0.29, 0.05), at(-0.02, 0.14, 0.05), 0.01, STEEL)
  p.box(0.1, 0.02, 0.08, x - 0.02, 0.135, z + 0.09, RUBBER)
}

/** What's kept in here. Still two draw calls: the things, and their shadows. */
async function things(W, breathe) {
  const roomW = W + 1.5
  const hr = roomW / 2
  const { depth: D } = ROOM
  const p = pile()
  const dark = pile()
  const flat = (w, d) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2)
  const onFloor = (w, d, x, z, k) => dark.add(flat(w, d).translate(x, 0.005, z), [k, 0, 0])
  const onBack = (w, h, x, y, k) => dark.add(new THREE.PlaneGeometry(w, h).translate(x, y, -D + 0.006), [k, 0, 0])
  const can = (x, y, z, r, h, colour) => p.tube(r, h, x, y + h / 2, z, colour, 'y').tube(r * 1.04, 0.012, x, y + h, z, STEEL, 'y')

  // The bench, with a vice, a toolbox and what's under it
  const bench = Math.min(2.4, roomW * 0.42)
  const bx = -hr + bench / 2 + 0.25
  const left = bx - bench / 2
  p.box(bench, 0.06, 0.62, bx, 0.92, -D + 0.34, WOOD)
  p.box(bench - 0.06, 0.11, 0.03, bx, 0.835, -D + 0.6, OAK)
  for (const s of [-1, 1]) for (const z of [0.1, 0.56]) p.box(0.08, 0.89, 0.08, bx + s * (bench / 2 - 0.08), 0.445, -D + z, OAK)
  p.box(bench - 0.12, 0.035, 0.5, bx, 0.28, -D + 0.33, WOOD)
  onFloor(bench + 0.5, 1.15, bx, -D + 0.42, 0.62)
  onBack(bench + 0.5, 1.5, bx, 0.45, 0.34)
  const tx = left + bench * 0.24
  p.box(0.4, 0.17, 0.22, tx, 1.035, -D + 0.32, DUSK).box(0.41, 0.05, 0.23, tx, 1.14, -D + 0.32, PERI)
  p.rod([tx - 0.1, 1.2, -D + 0.32], [tx + 0.1, 1.2, -D + 0.32], 0.012, DARK)
  for (const s of [-1, 1]) p.rod([tx + s * 0.1, 1.15, -D + 0.32], [tx + s * 0.1, 1.2, -D + 0.32], 0.01, DARK)
  const vx = left + bench * 0.86
  p.box(0.13, 0.06, 0.2, vx, 0.98, -D + 0.48, DARK).box(0.15, 0.09, 0.05, vx, 1.05, -D + 0.44, STEEL).box(0.15, 0.09, 0.05, vx, 1.05, -D + 0.56, STEEL)
  p.rod([vx, 1.02, -D + 0.56], [vx, 1.02, -D + 0.7], 0.014, STEEL).rod([vx - 0.08, 1.02, -D + 0.7], [vx + 0.08, 1.02, -D + 0.7], 0.008, STEEL)
  can(left + bench * 0.5, 0.95, -D + 0.22, 0.045, 0.1, PALE)
  for (const [i, dx] of [-0.012, 0.015, 0.004].entries()) p.rod([left + bench * 0.5 + dx, 0.96, -D + 0.22], [left + bench * 0.5 + dx * 3.4, 1.17 - i * 0.02, -D + 0.21], 0.006, i ? DARK : DUSK)
  for (const [i, c] of [PALE, DUSK, PERI].entries()) can(left + bench * (0.2 + i * 0.105), 0.3, -D + 0.32, 0.085, 0.2, c)
  p.box(bench * 0.28, 0.24, 0.34, left + bench * 0.72, 0.42, -D + 0.32, CARD).box(0.05, 0.242, 0.342, left + bench * 0.72, 0.42, -D + 0.32, PALE)

  await breathe()

  // Tools on the pegboard
  const wide = bench - 0.1
  const wall = -D + 0.05
  onBack(wide + 0.22, 1.02, bx, 1.71, 0.42)
  p.box(wide, 0.8, 0.03, bx, 1.75, -D + 0.02, hex('#d5cdbb'))
  for (const s of [-1, 1]) p.box(wide + 0.05, 0.035, 0.045, bx, 1.75 + s * 0.4, -D + 0.025, OAK).box(0.035, 0.83, 0.045, bx + s * (wide / 2 + 0.01), 1.75, -D + 0.025, OAK)
  const peg = (k) => bx - wide / 2 + wide * k
  // hammer
  p.box(0.032, 0.3, 0.026, peg(0.1), 1.84, wall, OAK).box(0.15, 0.05, 0.045, peg(0.1), 2.0, wall, DARK)
  // saw: a tapering blade and its handle
  const blade = new THREE.CylinderGeometry(0.03, 0.085, 0.4, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 0.06)
  p.add(blade.translate(peg(0.27), 1.72, wall), STEEL).box(0.13, 0.13, 0.03, peg(0.27), 1.97, wall, WOOD)
  // spanners, big to small
  for (let i = 0; i < 3; i++) {
    const l = 0.32 - i * 0.06
    p.box(0.024, l, 0.014, peg(0.42 + i * 0.06), 2.02 - l / 2, wall, STEEL).ring(0.024, 0.009, peg(0.42 + i * 0.06), 2.03, wall, STEEL).box(0.052, 0.04, 0.016, peg(0.42 + i * 0.06), 2.02 - l, wall, STEEL)
  }
  // screwdrivers
  for (let i = 0; i < 3; i++) p.tube(0.016, 0.1, peg(0.65 + i * 0.045), 1.99, wall, i === 1 ? PERI : DUSK, 'y').tube(0.006, 0.13, peg(0.65 + i * 0.045), 1.88, wall, STEEL, 'y')
  // a coil of extension cord, and a square
  for (const r of [0.13, 0.108, 0.086]) p.ring(r, 0.011, peg(0.89), 1.86, wall + 0.01, r > 0.12 ? DUSK : PERI)
  p.box(0.3, 0.035, 0.012, peg(0.55), 1.5, wall, STEEL).box(0.035, 0.12, 0.012, peg(0.55) - 0.13, 1.545, wall, STEEL)
  p.box(0.26, 0.05, 0.035, peg(0.16), 1.47, wall, PERI)

  await breathe()

  // The parts cabinet that comes back later, and the bins under it
  const cw = Math.min(1.5, roomW * 0.32)
  const cx = hr - cw / 2 - 0.35
  onBack(cw + 0.34, 1.2, cx + 0.02, 1.42, 0.5)
  p.box(cw, 0.86, 0.36, cx, 1.5, -D + 0.18, DUSK)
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
  can(cx - cw * 0.3, 1.93, -D + 0.18, 0.08, 0.18, PALE)
  can(cx - cw * 0.12, 1.93, -D + 0.2, 0.08, 0.18, PERI)
  p.box(cw * 0.36, 0.2, 0.28, cx + cw * 0.24, 2.03, -D + 0.18, CARD).box(0.045, 0.202, 0.282, cx + cw * 0.24, 2.03, -D + 0.18, PALE)
  const bin = Math.min(0.5, cw / 3)
  for (const [i, [c, up]] of [[DUSK, PERI], [PERI, PALE], [PALE, null]].entries()) {
    const x = cx + (i - 1) * (bin + 0.05)
    for (const [y, tint] of [[0.17, c], [0.55, up]]) {
      if (!tint) continue
      p.box(bin - 0.03, 0.31, 0.4, x, y, -D + 0.3, tint).box(bin, 0.045, 0.44, x, y + 0.17, -D + 0.3, tint === DUSK ? PERI : DUSK)
      p.box(0.12, 0.05, 0.012, x, y + 0.04, -D + 0.505, DRYWALL)
    }
  }
  onFloor(bin * 3 + 0.5, 0.95, cx, -D + 0.36, 0.6)

  await breathe()

  // Between them, when the garage is wide enough: a window, and a bicycle under it
  const gap = [left + bench, cx - cw / 2]
  if (gap[1] - gap[0] > 1.5) {
    const x = (gap[0] + gap[1]) / 2
    p.box(0.94, 0.74, 0.02, x, 1.72, -D + 0.012, DRYWALL)
    p.box(0.8, 0.6, 0.012, x, 1.72, -D + 0.022, [1.33, 1.4, 1.7])
    for (const s of [-1, 1]) p.box(0.94, 0.07, 0.05, x, 1.72 + s * 0.335, -D + 0.03, PALE).box(0.07, 0.74, 0.05, x + s * 0.435, 1.72, -D + 0.03, PALE)
    p.box(0.03, 0.6, 0.04, x, 1.72, -D + 0.03, PALE).box(0.8, 0.03, 0.04, x, 1.72, -D + 0.03, PALE).box(1.02, 0.035, 0.12, x, 1.335, -D + 0.06, PALE)
    bicycle(p, x, -D + 0.34)
    onFloor(1.95, 0.6, x, -D + 0.32, 0.5)
    onBack(1.6, 0.8, x + 0.03, 0.46, 0.2)
  }

  await breathe()

  // Left wall: a ladder, garden tools on hooks, and the other season's tyres
  const lx = -hr + 0.16
  const steps = hex('#7d86b8')
  for (const z of [-D + 1.5, -D + 1.92]) p.box(0.05, 2.1, 0.07, lx, 1.07, z, steps)
  for (let y = 0.3; y < 2.1; y += 0.3) p.box(0.04, 0.03, 0.42, lx, y, -D + 1.71, steps)
  onFloor(0.5, 0.8, lx, -D + 1.71, 0.45)
  const tools = -2.1 // near the door, so they're in the view from the opener too
  p.box(0.035, 0.09, 1.25, -hr + 0.03, 1.78, tools + 0.45, OAK)
  const hook = -hr + 0.075
  const tool = (z) => p.rod([hook, 0.55, z], [hook, 1.86, z], 0.014, WOOD)
  tool(tools)
  p.box(0.035, 0.38, 0.4, hook + 0.02, 0.4, tools, DUSK) // snow shovel
  tool(tools + 0.5)
  p.box(0.05, 0.05, 0.36, hook, 0.56, tools + 0.5, DARK) // rake
  for (let i = 0; i < 7; i++) p.box(0.03, 0.09, 0.012, hook + 0.01, 0.5, tools + 0.35 + i * 0.05, DARK)
  tool(tools + 0.9)
  p.box(0.07, 0.24, 0.26, hook + 0.01, 0.48, tools + 0.9, CARD) // broom
  const tz = -3.0
  for (let i = 0; i < 4; i++) p.ring(0.215, 0.092, -hr + 0.34, 0.1 + i * 0.185, tz, RUBBER, 'y').tube(0.15, 0.13, -hr + 0.34, 0.1 + i * 0.185, tz, STEEL, 'y')
  onFloor(1.05, 1.05, -hr + 0.38, tz, 0.6)

  await breathe()

  // Between the ladder and the tyres: a shelf, and the garden hose under it
  const hz = -4.15
  p.box(0.2, 0.03, 1.1, -hr + 0.1, 1.62, hz, WOOD)
  for (const s of [-1, 1]) p.box(0.16, 0.12, 0.025, -hr + 0.08, 1.55, hz + s * 0.42, OAK)
  for (const [i, c] of [PERI, PALE, DUSK].entries()) can(-hr + 0.11, 1.635, hz - 0.4 + i * 0.2, 0.075, 0.17, c)
  p.box(0.16, 0.2, 0.34, -hr + 0.1, 1.735, hz + 0.32, CARD)
  for (const [i, r] of [0.25, 0.222, 0.194, 0.235].entries()) p.ring(r, 0.014, -hr + 0.05 + (i % 2) * 0.026, 1.12, hz, i % 2 ? PERI : DUSK, 'x')
  p.box(0.1, 0.05, 0.12, -hr + 0.05, 1.34, hz, DARK).rod([-hr + 0.06, 0.9, hz + 0.1], [-hr + 0.06, 0.62, hz + 0.16], 0.014, DUSK)

  // Either side of the door: hockey sticks and a ball, and the button on the wall
  const jamb = W / 2 + 0.36
  for (const [i, x] of [-jamb, -jamb - 0.13].entries()) {
    p.rod([x - 0.06, 0.05, -0.36], [x + 0.03, 1.5, -0.13], 0.016, i ? DUSK : WOOD).box(0.27, 0.075, 0.025, x + 0.05, 0.05, -0.37, i ? PERI : RUBBER)
  }
  p.ball(0.12, 0.12, 0.12, -jamb - 0.2, 0.12, -0.66, OAK)
  onFloor(0.8, 0.7, -jamb - 0.05, -0.5, 0.5)
  p.box(0.09, 0.14, 0.03, jamb + 0.12, 1.35, -0.065, PALE).box(0.045, 0.05, 0.02, jamb + 0.12, 1.36, -0.085, DUSK)
  p.box(0.09, 0.14, 0.03, -jamb - 0.22, 1.35, -0.065, PALE).box(0.02, 0.045, 0.02, -jamb - 0.22, 1.35, -0.085, STEEL)

  await breathe()

  // Right wall: steel shelves
  const deep = Math.min(0.42, 0.24 + roomW * 0.03)
  const sx = hr - deep / 2 - 0.03
  const [z0, z1] = [-D + 2.3, -D + 4.1]
  const mid = (z0 + z1) / 2
  for (const z of [z0, z1]) for (const s of [-1, 1]) p.box(0.035, 1.95, 0.035, sx + s * (deep / 2 - 0.02), 0.975, z, DARK)
  const levels = [0.14, 0.76, 1.36, 1.93]
  for (const y of levels) p.box(deep, 0.035, z1 - z0 + 0.04, sx, y, mid, STEEL)
  const crate = (k, level, l, h, colour, tape) => {
    const z = z0 + (z1 - z0) * k
    p.box(deep * 0.8, h, l, sx, levels[level] + 0.018 + h / 2, z, colour)
    if (tape) p.box(deep * 0.805, h + 0.004, 0.05, sx, levels[level] + 0.018 + h / 2, z, tape)
  }
  crate(0.2, 0, 0.5, 0.38, DUSK)
  crate(0.52, 0, 0.42, 0.3, CARD, PALE)
  crate(0.8, 0, 0.44, 0.42, PERI)
  crate(0.19, 1, 0.46, 0.32, CARD, PALE)
  crate(0.75, 1, 0.62, 0.26, PALE)
  crate(0.75, 2, 0.5, 0.34, CARD, PALE)
  for (let i = 0; i < 4; i++) can(sx - 0.02, levels[2] + 0.018, z0 + 0.16 + i * 0.21, 0.08, 0.19, [PALE, PERI, DUSK, PALE][i])
  crate(0.3, 3, 0.7, 0.24, PERI)
  p.ball(0.12, 0.12, 0.12, sx, levels[1] + 0.138, z0 + 0.84, WOOD)
  onFloor(deep + 0.5, z1 - z0 + 0.6, sx - 0.05, mid, 0.6)

  // The opener's cord, along the ceiling to its socket
  const y = ROOM.ceiling - 0.02
  p.rod([0.1, y, ROOM.openerZ - 0.4], [0.1, y, -D + 0.02], 0.008, DARK).box(0.09, 0.13, 0.02, 0.1, ROOM.ceiling - 0.16, -D + 0.01, PALE)

  await breathe()

  const group = new THREE.Group()
  const shadows = dark.shadow()
  shadows.renderOrder = 1
  await breathe()
  group.add(p.mesh(), shadows)
  return group
}

function street() {
  const p = pile()
  // Across the street, for the view out from inside
  const lit = [1.98, 1.78, 1.5]
  const house = (x, z, w, h, body, trim) => {
    p.box(w, h, 5, x, h / 2, z, body).roof(w + 0.6, 1.7, 5.7, x, h, z, trim)
    p.box(0.55, 1.5, 0.55, x + w * 0.28, h + 1.3, z, trim)
    p.box(1.0, 2.1, 0.06, x + w * 0.1, 1.05, z - 2.52, trim).box(1.5, 0.12, 0.9, x + w * 0.1, 2.35, z - 2.9, trim)
  }
  const window_ = (x, y, z, on = true) => {
    p.box(1.12, 1.07, 0.04, x, y, z, hex('#59639c')).box(0.9, 0.85, 0.06, x, y, z - 0.01, on ? lit : hex('#232b5a'))
    p.box(0.05, 0.85, 0.08, x, y, z - 0.02, hex('#59639c')).box(0.9, 0.05, 0.08, x, y, z - 0.02, hex('#59639c'))
  }
  house(-7.5, 27, 7, 3.0, hex('#7580c4'), hex('#4a5494'))
  house(5.5, 29, 8.5, 4.6, hex('#6a75b8'), hex('#434d8a'))
  for (const [x, y, z, on] of [[-9.6, 1.6, 24.45, true], [-5.0, 1.6, 24.45, true], [2.6, 1.6, 26.45, true], [8.4, 1.6, 26.45, false], [2.6, 3.5, 26.45, false], [6.9, 3.5, 26.45, true]]) window_(x, y, z, on)
  // The kerb, and a street light
  p.box(60, 0.14, 0.3, 0, 0.07, 20.5, hex('#6f79ad')).box(60, 0.1, 0.3, 0, 0.05, 14, hex('#6f79ad'))
  p.rod([2.1, 0, 17], [2.1, 4.3, 17], 0.05, hex('#262a4a')).rod([2.1, 4.3, 17], [1.3, 4.45, 17], 0.035, hex('#262a4a')).box(0.42, 0.07, 0.18, 1.2, 4.41, 17, lit)
  // A clipped hedge either side of the garage
  const x0 = shared.uW.value / 2 + 1.55
  for (const s of [-1, 1]) p.box(1.9, 0.62, 0.5, s * x0, 0.31, 0.42, LEAF).box(1.86, 0.03, 0.46, s * x0, 0.63, 0.42, hex('#4b6478'))
  return p.mesh()
}

/** The steel back of one panel: skin, uprights, a strut and hinges. */
function panelBack(W) {
  const p = pile()
  const L = PANEL
  p.box(W, L + 0.001, THICK - 0.004, 0, L / 2, -THICK / 2 - 0.002, hex('#e4e6e2'), 0, BENDS)
  const n = Math.max(2, Math.round(W / 1.1))
  for (let i = 0; i <= n; i++) {
    const x = -W / 2 + 0.05 + (i / n) * (W - 0.1)
    p.box(0.07, L - 0.05, 0.012, x, L / 2, -THICK - 0.006, hex('#b3babb'))
    p.box(0.06, 0.11, 0.02, x, 0.02, -THICK - 0.016, STEEL)
  }
  p.box(W - 0.02, 0.05, 0.035, 0, L - 0.09, -THICK - 0.018, hex('#bcc3c3'), 0, BENDS)
  return p
}

/** Built in short steps, with `breathe` between them so the page stays responsive. */
export async function buildGarage(W, map, breathe = async () => {}) {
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
  const props = await things(W, breathe)
  await breathe()
  const walls = await room(W, breathe)
  await breathe()
  root.add(dome, ground, slab, walls, props, street())
  await breathe()

  const railLength = -openerZ - 0.1
  root.add(new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.05, railLength).translate(0, railY, -0.1 - railLength / 2), rail()))

  // Four panels, sharing geometry
  const face = new THREE.PlaneGeometry(W, PANEL, BENDS, 1).translate(0, PANEL / 2, 0)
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

  // The trolley, with the cord that lets the door go by hand
  const trolley = pile().box(0.07, 0.07, 0.2, 0, railY - 0.03, 0, DARK)
    .rod([0, railY - 0.06, -0.06], [0, railY - 0.34, -0.06], 0.005, PALE).box(0.09, 0.03, 0.03, 0, railY - 0.35, -0.06, DUSK).mesh()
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

  return { root, mist, props, setDoor, dispose, W }
}
