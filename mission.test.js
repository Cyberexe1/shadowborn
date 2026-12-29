import test from 'node:test'
import assert from 'node:assert/strict'
import { Mission, point } from './mission.js'
function wait(m, s) {
  for (let i = 0; i < s * 60; i++) m.update(1 / 60, 0, 0, false, false)
}
test('automatic recall and three charges', () => {
  const m = new Mission()
  for (let i = 0; i < 3; i++) {
    m.toggle()
    wait(m, 29)
    assert.ok(m.detached)
    wait(m, 1)
    assert.equal(m.player, m.body)
  }
  m.toggle()
  assert.equal(m.detached, false)
})
test('shadow invisible, abandoned body vulnerable', () => {
  const m = new Mission()
  m.toggle()
  Object.assign(m.player, point(-11, 9))
  wait(m, 1)
  assert.equal(m.heat, 0)
  Object.assign(m.body, point(-11, 7.8))
  wait(m, 4)
  assert.equal(m.outcome, 'Signal lost')
})
test('five tags, two relay uses per trip', () => {
  const m = new Mission()
  m.toggle()
  for (const g of m.guards) {
    Object.assign(m.player, point(g.x, g.z, g.f))
    m.scan()
  }
  assert.equal(m.known.size, 5)
  Object.assign(m.player, point(1.8, -5))
  m.interact()
  m.interact()
  wait(m, 1)
  m.interact()
  assert.ok(m.dark[0] < 25)
  assert.equal(m.uses, 0)
})
test('possession expires and exchange burns all charges', () => {
  const m = new Mission()
  m.toggle()
  Object.assign(m.player, point(-11, 9))
  m.possess()
  assert.ok(m.puppet)
  wait(m, 10.1)
  assert.equal(m.puppet, null)
  Object.assign(m.player, point(0, 14))
  m.exchange()
  assert.equal(m.body.z, 14)
  assert.equal(m.charges, 0)
})
test('physical rescue on all floors after spending every charge', () => {
  const m = new Mission()
  for (let i = 0; i < 6; i++) m.toggle()
  function go(x, z) {
    for (let i = 0; i < 600; i++) {
      const a = m.actor
      if (Math.hypot(x - a.x, z - a.z) < 0.11 || m.safe === 3) return
      m.update(1 / 60, x - a.x, z - a.z, true, false)
    }
    assert.fail(JSON.stringify([x, z, m.body, m.outcome]))
  }
  go(0, 5.5)
  go(-2, 5.5)
  go(-2, -5.5)
  go(-14, -5.5)
  go(-14, -8)
  m.interact()
  wait(m, 6)
  go(-14, -5.5)
  go(0, -5.5)
  go(0, -8.5)
  m.interact()
  m.interact()
  go(0, -5.5)
  go(14, -5.5)
  go(14, -8)
  m.interact()
  wait(m, 6)
  go(14, -5.5)
  go(0, -5.5)
  go(0, -8.5)
  m.interact(-1)
  go(0, -5.5)
  go(2, -5.5)
  go(2, 5.5)
  go(10, 5.5)
  go(10, 8)
  m.interact()
  go(14, 8.4)
  m.interact(-1)
  go(11, 8.4)
  go(11, 13.4)
  go(0, 13.4)
  go(0, 21)
  assert.equal(m.outcome, 'All signals home')
})
