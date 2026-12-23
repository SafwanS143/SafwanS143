import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildGarage } from './model.js'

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
