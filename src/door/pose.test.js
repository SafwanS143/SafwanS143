import test from 'node:test'
import assert from 'node:assert/strict'
import { DOOR, doorPose, trackPoint } from './pose.js'

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} is not ${b}`)
const steps = Array.from({ length: 201 }, (_, i) => i / 200)

test('closed, the door is flat in the opening', () => {
  const { hinges, panels } = doorPose(0)
  hinges.forEach((h, i) => {
    near(h.y, (i * DOOR.H) / 4)
    near(h.z, 0)
  })
  panels.forEach((p) => near(p.tilt, 0))
})

test('panels stay rigid all the way up', () => {
  for (const o of steps) {
    const { hinges, length } = doorPose(o)
    for (let i = 0; i < 4; i++) {
      near(Math.hypot(hinges[i + 1].y - hinges[i].y, hinges[i + 1].z - hinges[i].z), length)
    }
  }
})

test('open, the opening is clear and the top of the door is along the ceiling', () => {
  const { hinges, panels } = doorPose(1)
  near(hinges[0].y, DOOR.H)
  near(hinges[4].y, DOOR.H + DOOR.r)
  near(panels[3].tilt, -Math.PI / 2)
})

test('the track is continuous through the bend', () => {
  const { H, r } = DOOR
  for (const s of [H, H + (Math.PI * r) / 2]) {
    const a = trackPoint(s - 1e-7)
    const b = trackPoint(s + 1e-7)
    near(a.y, b.y, 1e-6)
    near(a.z, b.z, 1e-6)
  }
})

test('every hinge moves smoothly and only one way', () => {
  let last = doorPose(0)
  for (const o of steps.slice(1)) {
    const now = doorPose(o)
    now.hinges.forEach((h, i) => {
      const ds = h.s - last.hinges[i].s
      assert.ok(ds > 0 && ds < (DOOR.H / 200) * 1.6, `hinge ${i} moved ${ds} at ${o}`)
    })
    last = now
  }
})
