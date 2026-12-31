import test from 'node:test'
import assert from 'node:assert/strict'
import { advance, arrive, HOPS, press, start, step, TRAVEL_S, view } from './machine.js'

const run = (door, s) => {
  for (let t = 0; t < s; t += 0.05) door = advance(door, 0.05)
  return door
}

test('a full close and open', () => {
  let d = press(start)
  assert.equal(d.state, 'CLOSING')
  d = run(d, TRAVEL_S + 0.1)
  assert.deepEqual([d.state, d.open], ['CLOSED', 0])
  d = run(press(d), TRAVEL_S + 0.1)
  assert.deepEqual([d.state, d.open], ['OPEN', 1])
})

test('a press while opening stops it, and the next one closes it', () => {
  let d = run(press({ state: 'CLOSED', open: 0, last: 'down' }), 5)
  d = press(d)
  assert.equal(d.state, 'PARTIAL')
  const at = d.open
  assert.equal(run(d, 5).open, at)
  assert.equal(press(d).state, 'CLOSING')
})

test('a press while closing sends it back up, never stops it', () => {
  let d = run(press(start), 5)
  d = press(d)
  assert.equal(d.state, 'OPENING')
  assert.equal(run(d, TRAVEL_S).state, 'OPEN')
})

test('Stop or Reverse that arrives after the door got there does nothing', () => {
  assert.deepEqual(arrive({ state: 'OPEN', open: 1, last: 'up' }, 'OPENING'), { state: 'OPEN', open: 1, last: 'up' })
  assert.deepEqual(arrive({ state: 'CLOSED', open: 0, last: 'down' }, 'CLOSING'), { state: 'CLOSED', open: 0, last: 'down' })
})

test('any other press does what the button said', () => {
  for (const state of ['OPEN', 'CLOSED', 'OPENING', 'CLOSING', 'PARTIAL']) {
    const door = { state, open: 0.5, last: 'up' }
    assert.deepEqual(arrive(door, state), press(door), state)
  }
})

test('the button says what the app says', () => {
  const button = (state) => view({ state, open: 0.5 }).button
  assert.equal(button('CLOSED'), 'Open')
  assert.equal(button('OPEN'), 'Close')
  assert.equal(button('OPENING'), 'Stop')
  assert.equal(button('CLOSING'), 'Reverse')
  assert.equal(button('PARTIAL'), 'Press the button')
})

test('without motion a press jumps to the end of the run', () => {
  assert.equal(step(start).open, 0)
  assert.equal(step(step(start)).open, 1)
})

test('the hops add up to the measured press', () => {
  assert.ok(Math.abs(HOPS.reduce((n, h) => n + h.ms, 0) - 314.5) < 1)
})
