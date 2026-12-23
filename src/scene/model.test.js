import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildGarage, HEADER_Z, SPRINGS } from './model.js'
import { DOOR, doorPose } from '../door/pose.js'

// The door's face flexes as it starts and stops. If its back doesn't bend at
// the same places, it comes through the face and covers the lettering.
test('the back of the door never comes through its face', async () => {
  for (const W of [1.8, 4.88]) {
    const { root } = await buildGarage(W, null)
    const meshes = []
    root.traverse((o) => o.isMesh && o.material.defines?.FLEX !== undefined && meshes.push(o))
    const across = (mesh, keep) => {
      const p = mesh.geometry.attributes.position
      const xs = new Set()
      for (let i = 0; i < p.count; i++) if (keep(p.getZ(i))) xs.add(p.getX(i).toFixed(3))
      return [...xs].sort()
    }
    const faces = meshes.filter((m) => m.material.uniforms.uMap)
    const backs = meshes.filter((m) => !m.material.uniforms.uMap)
    assert.equal(faces.length, 4)
    assert.equal(backs.length, 4)
    // The skin right behind the face is the part that could show.
    for (const b of backs) assert.deepEqual(across(b, (z) => z > -0.01), across(faces[0], () => true))
  }
})

// Seen from inside, anything in the door's path shows through it as it opens.
test('the moving door clears the wall over it and the springs', () => {
  const flex = 0.0225 // the most the face bends
  const back = 0.085 // from the face to the outside of the struts
  for (let open = 0; open <= 1; open += 0.005) {
    for (const p of doorPose(open).panels) {
      for (let k = 0; k <= 1; k += 0.05) {
        const up = (k * DOOR.H) / DOOR.panels
        const at = (depth) => ({
          y: p.y + up * Math.cos(p.tilt) + depth * Math.sin(p.tilt),
          z: p.z + up * Math.sin(p.tilt) - depth * Math.cos(p.tilt),
        })
        const face = at(-flex)
        if (face.y > DOOR.H) assert.ok(face.z < HEADER_Z, `through the wall at ${open.toFixed(3)}`)
        for (const q of [face, at(0), at(back / 2), at(back)]) {
          const gap = Math.hypot(q.y - SPRINGS.y, q.z - SPRINGS.z)
          assert.ok(gap > SPRINGS.radius + 0.01, `into the springs at ${open.toFixed(3)}`)
        }
      }
    }
  }
})
