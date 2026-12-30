import test from 'node:test'
import assert from 'node:assert/strict'
import { Mission, point } from './mission.js'
import { train, bind, nodes, actions, esdf } from './training.js'
import { Comms } from './comms.js'
test('branch prerequisites, duplicate points and budget survive a reload', () => {
  assert.deepEqual(
    [
      ...train(
        ['focus', 'reach', 'reach', 'echo', 'focus', 'mark', 'focus'],
        300,
      ),
    ],
    ['reach', 'echo', 'mark'],
  )
  assert.equal(
    train(
      nodes.map((n) => n[0]),
      1200,
    ).size,
    12,
  )
  assert.equal(train(['reach', 'echo', 'focus'], 1200).has('focus'), false)
})
test('training ranks stack in a single run', () => {
  const m = new Mission()
  m.skills = train(
    nodes.map((n) => n[0]),
    1200,
  )
  m.toggle()
  assert.equal(m.left, 40)
  assert.equal(m.uses, 3)
  assert.ok(m.decoy())
  assert.equal(m.corruption, 8)
  assert.equal(m.clone.until, 14)
})
test('key conflicts swap and every action retains a unique binding', () => {
  const bindings = { ...esdf }
  assert.ok(bind(bindings, 'KeyQ', 'KeyE'))
  assert.equal(bindings.KeyW, 'KeyQ')
  assert.ok(!bind(bindings, 'KeyQ', 'Escape'))
  assert.equal(
    new Set(Object.keys(actions).map((k) => bindings[k] || k)).size,
    Object.keys(actions).length,
  )
})
test('an intercept plays once and subsequent radio alerts interrupt between lines', () => {
  const c = new Comms(0),
    m = new Mission()
  m.time = 5
  assert.equal(c.update(m)[0], 'Patrol')
  assert.equal(c.update(m), null)
  m.report = { until: 22, text: 'Commander' }
  m.time = 14
  assert.match(c.update(m)[1], /Split/)
  m.time = 20
  assert.match(c.update(m)[1], /Arun/)
})
test('Warden marks a fixed point and alternates circle and lane attacks', () => {
  const m = new Mission('end')
  Object.assign(m.body, point(0, -4, 8))
  const tick = (t) => {
    m.time = t
    m.wardenPattern()
  }
  tick(0)
  tick(3.1)
  assert.equal(m.trap.lane, false)
  m.body.z = -1
  tick(6)
  assert.equal(m.corruption, 0)
  tick(10)
  assert.equal(m.trap.lane, true)
  tick(13)
  assert.equal(m.corruption, 18)
  tick(17)
  assert.ok(m.trap)
  m.guards[8].armor = 0
  tick(18)
  assert.equal(m.trap, null)
})
test('tracker can hear steps beyond ordinary hearing range', () => {
  const m = new Mission('end')
  const g = m.guards[2]
  Object.assign(g, point(0, 12, 6))
  m.noise(point(0, 17, 6), 4, 'Footsteps')
  assert.equal(g.clue.cause, 'Footsteps')
})
