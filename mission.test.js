import { bendLeg, footCycle } from './motion.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Mission, point, passages, solid, dist } from './mission.js'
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
test('Classic • shadow invisible, abandoned body vulnerable', () => {
  const m = new Mission(false, false)
  m.toggle()
  Object.assign(m.player, point(-11, 9))
  wait(m, 1)
  assert.equal(m.heat, 0)
  Object.assign(m.body, point(-11, 7.8))
  wait(m, 4)
  assert.equal(m.lives, 2)
  assert.ok(m.death)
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
test('Classic • physical rescue on all floors after spending every charge', () => {
  const m = new Mission(false, false)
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
test('lockdown blocks extraction until decoded, manual override charges once', () => {
  const m = new Mission(true)
  Object.assign(m.body, point(10, 8))
  m.interact()
  assert.equal(m.team.length, 0)
  Object.assign(m.body, point(-1.8, 7.6))
  m.interact()
  m.interact()
  assert.equal(m.remaining, 220)
  Object.assign(m.body, point(10, 8))
  m.interact()
  assert.equal(m.team.length, 1)
  m.time = 219.99
  wait(m, 1)
  assert.equal(m.outcome, 'Lockdown')
})
test('red sweep tracks body even when detached and loses power in blackout', () => {
  const m = new Mission(true)
  m.toggle()
  Object.assign(m.player, point(0, m.sweep))
  m.update(0.05, 0, 0, false, false)
  assert.equal(m.heat, 0)
  Object.assign(m.body, point(0, m.sweep))
  m.update(0.05, 0, 0, false, false)
  assert.ok(m.heat > 0)
  m.dark[0] = 25
  wait(m, 1)
  assert.equal(m.heat, 0)
})
test('Classic • complete lockdown via both lifts and three shadow decodes', () => {
  const m = new Mission(true, false)
  function go(x, z) {
    for (let i = 0; i < 600; i++) {
      const a = m.actor
      if (Math.hypot(x - a.x, z - a.z) < 0.11 || m.safe === 3) return
      m.update(1 / 60, x - a.x, z - a.z, true, false)
    }
    assert.fail(JSON.stringify([x, z, m.body, m.outcome, m.time]))
  }
  function decode() {
    m.toggle()
    if (!m.body.f) go(0, 8)
    if (m.body.x > 5) {
      go(10, 5.5)
      go(0, 5.5)
    }
    go(-1.8, 7.6)
    m.memory()
    go(1.8, -5)
    m.interact()
    m.toggle()
    assert.ok(m.unlocked[m.body.f])
  }
  decode()
  go(0, 5.5)
  go(10, 5.5)
  go(10, 8)
  m.interact()
  go(14, 8.4)
  wait(m, 3)
  m.interact()
  decode()
  go(10, 5.5)
  go(0, 5.5)
  go(-2, 5.5)
  go(-2, -5.5)
  go(-14, -5.5)
  go(-14, -8)
  m.interact()
  go(-14, -5.5)
  go(0, -5.5)
  go(0, -8.5)
  m.interact()
  decode()
  go(0, -5.5)
  go(-2, -5.5)
  go(-2, 5.5)
  go(-2, 5.5)
  go(-10, 5.5)
  go(-10, 8)
  m.interact()
  wait(m, 6)
  go(-10, 5.5)
  go(10, 5.5)
  go(14, 8.4)
  m.interact(-1)
  m.interact(-1)
  go(11, 8.4)
  go(11, 13.4)
  go(0, 13.4)
  go(0, 21)
  assert.equal(m.outcome, 'All signals home')
})
test('the cast shadow grants control, proximity alone does not', () => {
  const m = new Mission('city'),
    g = m.guards[0]
  m.toggle()
  Object.assign(m.player, point(-4, 14, 3))
  m.possess()
  assert.equal(m.puppet, null)
  Object.assign(m.player, point(-2.08, 15.28, 3))
  m.possess()
  assert.equal(m.actor, g)
  m.update(0.1, 1, 0, false, false)
  assert.ok(g.x > -3)
  m.possess()
  assert.equal(m.puppet, null)
  m.possess()
  assert.equal(m.puppet, null)
})
test('hunter intercepts a detached shadow', () => {
  const m = new Mission('city')
  m.toggle()
  Object.assign(m.player, point(2, -9.8, 3))
  m.update(0.01, 0, 0, false, false)
  assert.equal(m.detached, false)
  assert.equal(m.charges, 2)
})
test('Classic • Lantern Row rescue via the west rooftop ladder and bridge', () => {
  const m = new Mission('city', false)
  function go(x, z) {
    for (let i = 0; i < 540; i++) {
      const a = m.actor
      if (Math.hypot(x - a.x, z - a.z) < 0.11 || m.safe === 3) return
      m.update(1 / 60, x - a.x, z - a.z, true, false)
    }
    assert.fail(JSON.stringify([x, z, m.body, m.outcome, m.time]))
  }
  go(-2, 17)
  m.interact()
  go(-10, 17)
  go(-10, 11)
  m.interact()
  go(-7, 13)
  m.interact()
  assert.equal(m.body.f, 4)
  go(-7, 10)
  m.interact()
  go(-7, 2)
  go(7, 2)
  go(7, -7)
  go(12, -7)
  m.interact()
  go(7, -7)
  go(7, 2)
  go(7, 13)
  m.interact()
  assert.equal(m.body.f, 3)
  go(10, 13)
  go(10, 17)
  go(17, 17)
  go(17, 7)
  go(10, 7)
  go(10, 1)
  m.interact()
  go(10, 8.2)
  go(0, 8.2)
  go(0, 21)
  assert.equal(m.safe, 3)
})
test('stand-down is local, expires and cannot be repeated', () => {
  const m = new Mission('city')
  m.toggle()
  Object.assign(m.player, point(-2.08, 15.28, 3))
  m.possess()
  m.interact()
  assert.equal(m.guards[5].freeze, 8)
  assert.equal(m.guards[7].freeze, 0)
  wait(m, 1)
  m.interact()
  assert.ok(m.guards[5].freeze < 8)
  wait(m, 9.1)
  assert.ok(m.guards[5].freeze < 0)
  assert.equal(m.puppet, null)
})
test('Lantern Row extraction protects the body through a full scouting trip', () => {
  const m = new Mission('city')
  m.toggle()
  wait(m, 31)
  assert.equal(m.outcome, '')
  assert.equal(m.heat, 0)
  assert.equal(m.detached, false)
})
test('Dead Air requires codes, charges the manual penalty once and ends on timeout', () => {
  const m = new Mission('air')
  Object.assign(m.body, point(10, 11, 3))
  m.interact()
  assert.equal(m.team.length, 0)
  Object.assign(m.body, point(-2, 17, 3))
  m.interact()
  m.interact()
  assert.equal(m.remaining, 135)
  assert.equal(m.unlocked[4], true)
  assert.equal(m.drone(3), null)
  m.time = 134.999
  wait(m, 1)
  assert.equal(m.outcome, 'Transmission lost')
})
test('drone exposes the body while scouting and stops during blackout', () => {
  const m = new Mission('air')
  m.guards = []
  Object.assign(m.body, m.drone(3))
  m.toggle()
  m.update(0.1, 0, 0, false, false)
  assert.ok(m.heat > 0)
  m.dark[3] = 25
  wait(m, 1)
  assert.equal(m.heat, 0)
})
test('Classic • Dead Air rescue using a stolen guard code', () => {
  const m = new Mission('air', false)
  function go(x, z) {
    for (let i = 0; i < 600; i++) {
      const a = m.actor
      if (Math.hypot(x - a.x, z - a.z) < 0.11 || m.safe === 3) return
      m.update(1 / 60, x - a.x, z - a.z, true, false)
    }
    assert.fail(JSON.stringify([x, z, m.body, m.outcome, m.time]))
  }
  m.toggle()
  go(-2.08, 14.35)
  m.possess()
  assert.ok(m.puppet)
  assert.equal(m.deadline, 180)
  assert.ok(m.civs.every((c) => c.known))
  m.interact()
  m.toggle()
  go(-2, 17)
  m.interact()
  go(-10, 17)
  go(-10, 13)
  go(-7, 13)
  m.interact()
  go(-7, 10)
  m.interact()
  go(-7, -7)
  go(-10, -7)
  m.interact()
  go(-7, -7)
  go(-7, 13)
  m.interact()
  go(-10, 13)
  go(-10, 17)
  go(-17, 17)
  go(-17, 7)
  go(-10, 7)
  go(-10, 1)
  m.interact()
  go(-10, 8.2)
  go(0, 8.2)
  go(0, 17)
  go(10, 17)
  go(10, 11)
  m.interact()
  go(10, 17)
  go(0, 17)
  go(0, 21)
  assert.equal(m.safe, 3)
})

test('knife requires a clear rear approach in human form', () => {
  const m = new Mission()
  const guard = m.guards[0]
  m.guards = [guard]
  Object.assign(guard, point(0, 15), { yaw: 0 })
  for (const [x, z] of [
    [0, 16],
    [1, 15],
    [0, 13],
  ]) {
    Object.assign(m.body, point(x, z))
    assert.equal(m.takedown(), false)
  }
  Object.assign(m.body, point(0, 13.8))
  m.toggle()
  assert.equal(m.takedown(), false)
  m.toggle()
  m.air = 0.4
  assert.equal(m.takedown(), false)
  m.air = 0
  assert.equal(m.knifeTarget(), guard)
  assert.equal(m.takedown(), true)
  assert.equal(m.takedown(), false)
  assert.equal(guard.dead, true)
  assert.equal(
    m.civs.every((c) => c.state === 'waiting'),
    true,
  )
  wait(m, 3)
  assert.equal(guard.z, 15)
  assert.equal(m.heat, 0)
  m.toggle()
  Object.assign(m.player, point(0, 15))
  m.scan()
  assert.equal(m.scans, 5)
  m.possess()
  assert.equal(m.puppet, null)
})
test('walls, floors and civilians block invalid knife targets', () => {
  const m = new Mission()
  m.guards = [{ ...point(5.6, 1), yaw: Math.PI / 2 }]
  Object.assign(m.body, point(4.4, 1))
  assert.equal(m.takedown(), false)
  Object.assign(m.body, point(5.6, 1, 1))
  assert.equal(m.takedown(), false)
  m.guards = []
  Object.assign(m.body, point(-14, -9))
  assert.equal(m.takedown(), false)
  assert.equal(m.civs[0].state, 'waiting')
})
test('each operation supports a stealth takedown and a fresh restart', () => {
  for (const id of [false, true, 'city', 'air']) {
    const m = new Mission(id),
      g = m.guards[0]
    Object.assign(m.body, point(g.x, g.z + 1.2, g.f))
    assert.equal(m.takedown(), true)
    assert.ok(!new Mission(id).guards[0].dead)
  }
})
test('echo spends shared interactions, draws guards to a fixed point and expires', () => {
  const m = new Mission('city')
  assert.equal(m.echo(), false)
  m.toggle()
  assert.equal(m.echo(), true)
  const g = m.guards[0]
  assert.equal(g.clue.cause, 'Echo')
  assert.equal(m.uses, 1)
  m.player.x = 2
  assert.equal(g.clue.x, 0)
  assert.equal(m.echo(), true)
  assert.equal(m.echo(), false)
  assert.equal(m.uses, 0)
  wait(m, 2)
  assert.ok(g.z > 14)
  wait(m, 6)
  assert.equal(g.clue, null)
  assert.equal(m.heat, 0)
})
test('sound is blocked by walls, floors, distance and stand-down orders', () => {
  const m = new Mission()
  const origin = point(4, 1)
  for (const [i, x, z, f] of [
    [0, 6, 1, 0],
    [1, 3, 1, 1],
    [2, 3, 1, 0],
    [3, -10, 1, 0],
  ]) {
    Object.assign(m.guards[i], point(x, z, f))
  }
  m.guards[2].freeze = 8
  assert.equal(m.noise(origin, 10, 'Echo'), 0)
  m.guards[2].freeze = 0
  assert.equal(m.noise(origin, 10, 'Echo'), 1)
})
test('sprinting leaves an audible position, walking and crouching do not', () => {
  const m = new Mission('city')
  Object.assign(m.body, point(-3, 17, 3))
  m.update(0.02, 1, 0, false, false)
  m.update(0.02, 1, 0, true, true)
  assert.equal(m.pulse, null)
  m.update(0.02, 1, 0, true, false)
  assert.equal(m.guards[0].clue.cause, 'Footsteps')
  assert.equal(m.heat, 0)
})
test('a discovered patrol is reported once, nearby guards investigate', () => {
  const m = new Mission()
  const [fallen, observer, other] = m.guards
  Object.assign(fallen, point(0, 13), { dead: true, deadAt: -2 })
  Object.assign(observer, point(0, 15), { yaw: Math.PI })
  Object.assign(other, point(3, 14), { yaw: Math.PI })
  m.update(0.01, 0, 0, false, false)
  assert.equal(m.discoveries, 1)
  assert.equal(m.calls, 1)
  assert.equal(other.clue.cause, 'Body found')
  wait(m, 2)
  assert.equal(m.discoveries, 1)
  assert.equal(m.heat, 0)
})
test('Classic • brief glimpses stay local and sustained detection triggers a single radio call', () => {
  const m = new Mission(false, false)
  const [g, h] = m.guards
  Object.assign(g, point(0, 16), { yaw: 0 })
  Object.assign(h, point(9, 16), { yaw: Math.PI })
  h.path = [point(9, 16), point(9, 12)]
  wait(m, 0.5)
  assert.equal(m.calls, 0)
  wait(m, 0.5)
  assert.equal(m.calls, 1)
  assert.equal(h.clue.cause, 'Radio alert')
  const last = h.clue.z
  m.body.z = 21
  assert.equal(h.clue.z, last)
})
test('one clear sighting fires immediately, freezes play and schedules a respawn', () => {
  for (const id of [false, true, 'city', 'air']) {
    const m = new Mission(id)
    const g = m.guards[0]
    Object.assign(m.body, point(g.x, g.z - 2, g.f))
    m.update(1 / 60, 0, 0, false, false)
    assert.equal(m.death.shooter, g)
    assert.ok(m.body.dead)
    assert.ok(!m.restartDue)
    const z = m.body.z
    for (let i = 0; i < 179; i++) m.update(1 / 60, 1, 1, true, false)
    assert.equal(m.body.z, z)
    assert.ok(!m.restartDue)
    wait(m, 0.1)
    assert.ok(m.restartDue)
  }
})
test('shooting the unattended body ends the shadow link', () => {
  const m = new Mission()
  m.toggle()
  Object.assign(m.player, point(-11, 7))
  m.update(0.01, 0, 0, false, false)
  assert.equal(m.death, null)
  Object.assign(m.body, point(-11, 7))
  m.update(0.01, 0, 0, false, false)
  assert.equal(m.detached, false)
  assert.ok(m.death)
})
test('guards cannot shoot through cover or while under control, frozen or dead', () => {
  for (const status of ['wall', 'possessed', 'frozen', 'dead']) {
    const m = new Mission()
    const g = m.guards[0]
    m.guards = [g]
    Object.assign(g, point(4, 1), { yaw: Math.PI / 2 })
    Object.assign(m.body, point(status === 'wall' ? 6 : 4.6, 1))
    if (status === 'possessed') {
      m.toggle()
      m.puppet = g
      m.timer = 5
    }
    if (status === 'frozen') g.freeze = 2
    if (status === 'dead') {
      g.dead = true
      g.deadAt = 0
    }
    m.update(0.02, 0, 0, false, false)
    assert.equal(m.death, null)
  }
})

test('Lethal • complete Dead Air by timing the final crossing', () => {
  const m = new Mission('air')
  function go(x, z) {
    for (let i = 0; i < 600; i++) {
      assert.equal(m.death, null)
      const a = m.actor
      if (Math.hypot(x - a.x, z - a.z) < 0.11 || m.safe === 3) return
      m.update(1 / 60, x - a.x, z - a.z, true, false)
    }
    assert.fail(JSON.stringify([x, z, m.body, m.outcome, m.time]))
  }
  m.toggle()
  go(-2.08, 14.35)
  m.possess()
  assert.ok(m.puppet)
  assert.equal(m.deadline, 180)
  assert.ok(m.civs.every((c) => c.known))
  m.interact()
  m.toggle()
  go(-2, 17)
  m.interact()
  go(-10, 17)
  go(-10, 13)
  go(-7, 13)
  m.interact()
  go(-7, 10)
  m.interact()
  go(-7, -7)
  go(-10, -7)
  m.interact()
  go(-7, -7)
  go(-7, 13)
  m.interact()
  go(-10, 13)
  go(-10, 17)
  go(-17, 17)
  go(-17, 7)
  go(-10, 7)
  go(-10, 1)
  m.interact()
  go(-10, 8.2)
  go(0, 8.2)
  go(-2, 17)
  m.interact()
  go(0, 20)
  wait(m, 9)
  go(10, 20)
  go(10, 11)
  m.interact()
  go(10, 20)
  go(0, 20)
  go(0, 21)
  assert.equal(m.safe, 3)
  assert.equal(m.outcome, 'All signals home')
})
test('a guard facing away cannot fire from proximity alone', () => {
  const m = new Mission()
  const g = m.guards[0]
  Object.assign(m.body, point(g.x, g.z + 0.5))
  m.update(0.01, 0, 0, false, false)
  assert.equal(m.death, null)
  assert.equal(m.takedown(), true)
  wait(m, 1)
  assert.equal(m.death, null)
})

test('three lives, two protected respawns, then a full restart is required', () => {
  const m = new Mission('city')
  m.civs[0].state = 'safe'
  m.civs[1].state = 'following'
  m.charges = 1
  m.defeat(m.guards[0], 'knife')
  for (let remaining = 2; remaining >= 0; remaining--) {
    m.shoot(m.guards[1], 0)
    m.shoot(m.guards[1], 0)
    assert.equal(m.lives, remaining)
    assert.equal(m.respawn(), false)
    wait(m, 3)
    assert.equal(m.respawn(), remaining > 0)
    if (remaining) {
      assert.equal(m.invulnerable, 3)
      assert.equal(m.body.f, 3)
      assert.equal(m.player, m.body)
      assert.equal(m.safe, 1)
      assert.equal(m.civs[1].state, 'waiting')
      assert.equal(m.charges, 1)
      assert.ok(m.guards[0].dead)
      wait(m, 4)
    }
  }
})
function linked() {
  const m = new Mission('city')
  const g = m.guards[0]
  m.guards = [g]
  Object.assign(g, point(0, 19, 3), { yaw: Math.PI })
  assert.ok(m.takedown())
  assert.equal(m.controlFallen(), false)
  wait(m, 1.2)
  assert.ok(m.controlFallen())
  assert.equal(m.host, g)
  return m
}
test('fallen guard moves independently, expires after a minute and cannot be reused', () => {
  const m = linked()
  m.update(1 / 60, 1, 0, false, false)
  assert.ok(m.actor.x > 0)
  assert.equal(m.body.x, 0)
  wait(m, 59)
  assert.ok(m.host)
  wait(m, 1)
  assert.equal(m.actor, m.body)
  assert.equal(m.controlFallen(), false)
  assert.equal(m.charges, 3)
  assert.ok(!m.possessed)
})
test('pistol hits a visible patrol, respects cooldown and alerts nearby survivors', () => {
  const m = linked()
  const [g, h] = new Mission('city').guards
  Object.assign(g, point(0, 15, 3))
  Object.assign(h, point(2, 17, 3))
  m.guards.push(g, h)
  assert.equal(m.aimTarget(0), g)
  assert.ok(m.fire(0))
  assert.equal(g.weapon, 'pistol')
  assert.ok(g.dead)
  assert.equal(h.clue.cause, 'Gunshot')
  assert.equal(m.fire(0), false)
  wait(m, 0.35)
  assert.ok(m.fire(Math.PI))
  assert.ok(!h.dead)
  assert.equal(
    m.civs.every((c) => c.state === 'waiting'),
    true,
  )
  assert.ok(m.controlFallen())
  assert.ok(!m.host)
  assert.equal(m.fire(0), false)
})
test('pistol respects walls and floors, and the exposed body can still die', () => {
  const m = linked()
  const [g, h] = new Mission().guards
  Object.assign(m.host, point(4, 1))
  Object.assign(g, point(6, 1))
  Object.assign(h, point(4.2, 1, 1))
  m.guards.push(g, h)
  assert.equal(m.aimTarget(Math.PI / 2), null)
  m.fire(Math.PI / 2)
  assert.ok(!g.dead && !h.dead)
  Object.assign(m.body, point(6, 2))
  g.yaw = 0
  wait(m, 0.1)
  assert.ok(m.death)
  assert.equal(m.host, null)
  assert.equal(m.lives, 2)
})

test('knife step stays planted and queued control picks the struck guard', () => {
  const m = new Mission('city')
  const [g, other] = m.guards
  m.guards = [g, other]
  Object.assign(g, point(0, 18.6, 3), { yaw: Math.PI })
  Object.assign(other, point(0.2, 19.3, 3), { dead: true, deadAt: -3 })
  assert.ok(m.takedown())
  assert.ok(m.queueControl())
  wait(m, 0.45)
  const planted = m.body.z
  assert.ok(planted < 19.4 && planted > 19.2)
  assert.equal(m.host, null)
  wait(m, 0.7)
  assert.equal(m.host, g)
  assert.equal(m.body.z, planted)
  assert.ok(m.left > 59.9)
  assert.ok(!other.spent)
})
test('cancel or death during a knife strike clears the pending takeover', () => {
  for (const die of [true, false]) {
    const m = new Mission('city')
    const g = m.guards[0]
    m.guards = [g]
    Object.assign(g, point(0, 19, 3), { yaw: Math.PI })
    assert.ok(m.takedown())
    m.queueControl()
    if (die) {
      m.shoot(null, 0)
      wait(m, 3)
      assert.ok(m.respawn())
    } else m.queueControl()
    wait(m, 1.3)
    assert.equal(m.host, null)
    assert.ok(!g.spent)
    assert.equal(m.lives, die ? 2 : 3)
  }
})

test('host turns to walk, strafes while aiming and keeps analog speed', () => {
  const m = linked(),
    p = m.host
  const z = p.z
  m.update(0.1, 0.5, 0, false, false)
  assert.ok(Math.abs(p.x - 0.215) < 1e-7)
  assert.equal(p.yaw, Math.PI / 2)
  m.update(0.1, 1, 0, true, false, 0)
  assert.equal(p.yaw, Math.PI)
  assert.ok(Math.abs(p.x - 0.835) < 1e-7)
  assert.equal(p.z, z)
  assert.equal(m.body.x, 0)
  m.update(0.1, 0, 1, false, false)
  assert.equal(p.yaw, 0)
  assert.ok(p.z > z)
})
test('a witness shoots the controlled guard after the warning, preserving lives', () => {
  const m = linked()
  const [victim, witness] = new Mission('city').guards
  Object.assign(victim, point(0, 15, 3))
  Object.assign(witness, point(2, 17, 3))
  m.guards.push(victim, witness)
  const host = m.host
  wait(m, 0.2)
  assert.ok(!witness.aim)
  assert.ok(m.fire(0))
  assert.equal(victim.dead, true)
  wait(m, 1)
  assert.ok(witness.aim > 0)
  assert.equal(m.focusTarget(), witness)
  assert.equal(m.host, host)
  wait(m, 0.4)
  assert.equal(m.host, null)
  assert.equal(m.counter.shooter, witness)
  assert.equal(m.counter.hit, host)
  assert.equal(m.lives, 3)
  wait(m, 1)
  assert.equal(m.counter, null)
  assert.equal(m.actor, m.body)
  assert.ok(!witness.aim)
  assert.ok(host.spent)
})
test('breaking sight resets hostile aim and repeated shots do not postpone it', () => {
  const m = linked()
  const [g, h] = new Mission().guards
  Object.assign(m.host, point(4, 1))
  Object.assign(g, point(4, 2))
  Object.assign(h, point(6, 1))
  m.guards.push(g, h)
  m.fire(0)
  wait(m, 0.6)
  assert.ok(g.aim > 0.5 && !h.aim)
  m.fire(0)
  wait(m, 0.2)
  assert.ok(g.aim > 0.7)
  Object.assign(m.host, point(6, 1))
  wait(m, 0.1)
  assert.equal(g.aim, 0)
  assert.equal(m.counter, null)
  m.recall()
  assert.ok(!g.engaged)
})
test('eliminating an aiming patrol cancels its shot', () => {
  const m = linked()
  const g = new Mission('city').guards[0]
  Object.assign(g, point(0, 15, 3))
  m.guards.push(g)
  m.fire(Math.PI)
  wait(m, 0.5)
  assert.ok(g.aim > 0)
  m.fire(0)
  wait(m, 2)
  assert.ok(g.dead)
  assert.ok(m.host)
  assert.equal(m.lives, 3)
})

test('each mission recovers local intel and credentials without a time penalty', () => {
  for (const id of [false, true, 'city', 'air']) {
    const m = new Mission(id)
    const g = m.guards[0]
    Object.assign(m.body, point(g.x, g.z, g.f))
    m.defeat(g, 'pistol')
    m.time = 1
    const time = m.remaining
    assert.ok(m.controlFallen())
    assert.equal(m.intel[0].name, 'Finch')
    assert.equal(m.intel[0].leader, 'Kite')
    assert.ok(m.unlocked[g.f])
    assert.equal(m.remaining, time)
    assert.ok(m.guards[1].tag >= 16)
    assert.ok(m.civs.filter((c) => c.f === g.f).every((c) => c.known))
    if (id === 'air') assert.ok(m.unlocked[4])
    m.recall()
    m.shoot(null, 0)
    wait(m, 3)
    m.respawn()
    assert.ok(m.access.has(g.f))
    assert.equal(m.intel.length, 1)
    assert.equal(new Mission(id).intel.length, 0)
  }
})
test('all five passages work in both directions with escorts and require access', () => {
  for (const pair of passages) {
    const [start, end] = pair
    const m = new Mission(start.f >= 3 ? 'city' : false)
    m.guards = []
    assert.ok(!solid(start) && !solid(end))
    Object.assign(m.body, point(start.x, start.z, start.f))
    assert.equal(m.passage(), null)
    m.access.add(start.f)
    m.toggle()
    assert.equal(m.passage(), null)
    m.recall()
    m.civs[0].state = 'following'
    for (const dest of [end, start]) {
      assert.equal(m.target().type, 'passage')
      m.interact()
      assert.equal(dist(m.body, dest), 0)
      assert.equal(dist(m.civs[0], dest), 0)
      assert.equal(m.team.length, 1)
    }
  }
})
test('occupied passage exit prevents travel', () => {
  const m = new Mission()
  const [a, b] = passages[0]
  Object.assign(m.body, a)
  Object.assign(m.guards[0], b)
  m.access.add(0)
  m.interact()
  assert.equal(dist(a, m.body), 0)
  assert.match(m.hint, /blocked/)
})
test('a commander directs reserves around cover without revealing the hidden player position', () => {
  const m = linked()
  const [leader, backup] = new Mission().guards
  Object.assign(m.host, point(4, 1))
  Object.assign(leader, point(4, 2), { commander: true })
  Object.assign(backup, point(6, 1))
  m.guards.push(leader, backup)
  m.fire(0)
  assert.equal(backup.clue.cause, 'Flanking')
  assert.equal(m.calls, 1)
  const q = backup.clue
  wait(m, 0.2)
  assert.ok(!backup.aim)
  assert.ok(leader.aim > 0)
  assert.ok(!solid(q))
})
test('investigators route around a central crate to a fixed report', () => {
  const m = new Mission()
  const g = m.guards[0]
  m.guards = [g]
  Object.assign(g, point(-3, 0))
  const end = point(3, 0)
  m.investigate(g, end, 'Radio alert', 10)
  for (let i = 0; i < 360; i++) {
    m.update(1 / 60, 0, 0, false, false)
    assert.ok(!solid(g))
  }
  assert.ok(dist(g, end) < 0.4)
})

test('Last Light gates, Warden lock, doctor and full team extraction', () => {
  const m = new Mission('end')
  const go = (x, z) => {
    Object.assign(m.body, { x, z })
    assert.ok(!solid(m.body))
    m.interact()
  }
  assert.equal(m.body.f, 5)
  go(0, -10)
  assert.equal(m.body.f, 6)
  go(-10, 3)
  assert.equal(m.team.length, 1)
  go(0, -10)
  assert.equal(m.body.f, 7)
  go(10, 1)
  assert.equal(m.team.length, 2)
  go(0, -10)
  assert.equal(m.body.f, 8)
  go(8, -3)
  assert.equal(m.team.length, 2)
  const boss = m.guards[8]
  Object.assign(m.body, { x: 0, z: -9 })
  assert.equal(m.takedown(), false)
  go(-9, 1)
  assert.equal(boss.armor, 0)
  assert.ok(boss.freeze > 0)
  Object.assign(m.body, { x: 0, z: -9 })
  assert.ok(m.takedown())
  wait(m, 1.2)
  go(8, -3)
  assert.equal(m.team.length, 3)
  for (let f = 7; f >= 5; f--) {
    go(0, 20)
    assert.equal(m.body.f, f)
    assert.ok(m.team.every((c) => c.f === f))
  }
  Object.assign(m.body, { x: 0, z: 20 })
  wait(m, 0.1)
  assert.equal(m.outcome, 'All signals home')
})
test('forest extraction protects a body while the clone works and blink spends a use', () => {
  const m = new Mission('end')
  m.toggle()
  assert.ok(m.decoy())
  assert.ok(m.blink(0))
  wait(m, 1)
  assert.equal(m.death, null)
  assert.equal(m.uses, 0)
  assert.equal(m.corruption, 26)
  assert.ok(!m.blink(0))
  wait(m, 9)
  assert.equal(m.clone, null)
})
test('corruption creates a pursuer and the exit stabilizes it', () => {
  const m = new Mission()
  m.toggle()
  m.taint(100)
  assert.ok(m.rogue)
  assert.ok(!m.detached)
  wait(m, 2.1)
  assert.equal(m.rogue, null)
  assert.equal(m.corruption, 65)
  assert.match(m.ending, /Afterimage/)
  m.body.z = 16
  m.taint(35)
  wait(m, 2.3)
  assert.ok(m.death)
  assert.equal(m.lives, 2)
})
test('ammo, reload delay, ammo conservation and faster skill', () => {
  const m = linked()
  for (let i = 0; i < 6; i++) {
    assert.ok(m.fire(0))
    wait(m, 0.34)
  }
  assert.equal(m.fire(0), false)
  assert.ok(m.reload())
  wait(m, 1)
  assert.equal(m.fire(0), false)
  wait(m, 0.5)
  assert.equal(m.host.mag, 6)
  assert.equal(m.host.reserve, 0)
  assert.equal(m.reload(), false)
})
test('physical pistol and partial rescue checkpoint survive serialization', () => {
  const m = new Mission('city')
  Object.assign(m.guards[0], point(0, 19, 3))
  m.defeat(m.guards[0], 'knife')
  wait(m, 1.2)
  m.loot()
  assert.ok(m.armed)
  assert.equal(m.controlFallen(), false)
  assert.ok(m.fire(Math.PI))
  m.civs[0].state = 'following'
  wait(m, 0.1)
  const n = new Mission('city')
  n.restore(JSON.parse(JSON.stringify(m.snapshot())))
  assert.equal(n.safe, 1)
  assert.equal(n.body.mag, 5)
  assert.ok(n.armed && n.guards[0].spent)
  n.perk = 'quick'
  n.reload()
  wait(n, 0.8)
  assert.equal(n.body.mag, 6)
  assert.equal(n.body.reserve, 5)
})
test('Warden pulse severs a link until its core is disabled', () => {
  const m = new Mission('end')
  Object.assign(m.body, point(0, 16, 8))
  m.guards.forEach((g) => (g.freeze = 30))
  m.toggle()
  wait(m, 9.2)
  assert.equal(m.detached, false)
  Object.assign(m.body, point(-9, 1, 8))
  m.interact()
  m.toggle()
  wait(m, 1)
  assert.equal(m.pulseAt, 0)
})
test('reach and calm perks, corruption resistance and rescue reduction', () => {
  const m = new Mission()
  m.perk = 'reach'
  m.toggle()
  assert.equal(m.left, 40)
  m.perk = 'calm'
  m.taint(81)
  assert.equal(m.corruption, 75)
  m.update(0.1, 0, -1, false, false)
  assert.equal(m.player.z, 20)
  m.recall()
  m.civs[0].state = 'following'
  wait(m, 0.1)
  assert.equal(m.corruption, 57)
})

test('hip, knee and roll reach crouching, lateral and reverse foot targets', () => {
  for (const [drop, z, x] of [
    [0.59, 0.22, 0.09],
    [0.72, -0.25, -0.17],
    [0.78, 0, 0.12],
  ]) {
    const { hip, knee, roll } = bendLeg(drop, z, x)
    const v = 0.427 * Math.cos(hip) + 0.397 * Math.cos(hip + knee)
    assert.ok(Math.abs(v * Math.cos(roll) - drop) < 1e-6)
    assert.ok(Math.abs(v * Math.sin(roll) - x) < 1e-6)
    assert.ok(
      Math.abs(-0.427 * Math.sin(hip) - 0.397 * Math.sin(hip + knee) - z) <
        1e-6,
    )
  }
})
test('leg solver stays finite at full extension and folded poses', () => {
  for (const d of [0, 0.001, 0.824, 1.5])
    assert.ok(Object.values(bendLeg(d, 0, 0)).every(Number.isFinite))
})
test('alternating boots hold ground speed through stance and lift on return', () => {
  for (const run of [0, 1]) {
    const stride = 1.43 + 0.7 * run
    const sample = (p, s = 1) => footCycle(p, s, stride, run)
    assert.equal(sample(0.2).lift, 0)
    assert.ok(Math.abs(sample(0.1).z - sample(0.3).z - 0.2 * stride) < 1e-6)
    assert.ok(sample(0.25, -1).lift > 0.09)
    assert.deepEqual(sample(0.25, -1), sample(0.75))
    assert.deepEqual(sample(1), sample(0))
  }
})

test('stun closes distance until contact, blocks overlapping attacks and releases movement', () => {
  const m = new Mission()
  const g = m.guards[0]
  m.guards = [g]
  Object.assign(g, point(0, 18.45))
  assert.ok(m.melee())
  assert.ok(!m.takedown())
  m.toggle()
  assert.equal(m.detached, false)
  for (let i = 0; i < 12; i++) m.update(1 / 60, 1, 0, false, false)
  assert.ok(Math.abs(dist(g, m.body) - 0.96) < 0.001)
  assert.ok(g.stagger > 0 && g.stagger < 0.38)
  assert.ok(Math.abs(m.body.x) < 1e-8)
  wait(m, 0.45)
  assert.equal(g.stagger, 0)
  assert.ok(g.freeze > 0)
  assert.ok(!m.melee())
  m.update(0.02, 1, 0, false, false)
  assert.ok(m.body.x > 0)
})
test('a radio team spreads out, watches a snapshot and excludes unavailable patrols', () => {
  const m = new Mission()
  const [a, b, c, d, e, f] = m.guards
  m.guards = [a, b, c, d, e, f]
  for (const [i, g] of m.guards.entries()) Object.assign(g, point(i - 2, 16))
  d.freeze = 1
  e.dead = true
  f.f = 1
  const origin = point(0, 18)
  m.radio(a, origin, 'Body found')
  assert.ok(dist(b.clue, c.clue) >= 1.9)
  for (const g of [b, c]) {
    assert.ok(!solid(g.clue))
    assert.deepEqual(g.clue.watch, origin)
  }
  origin.z = 22
  assert.equal(b.clue.watch.z, 18)
  for (const g of [d, e, f]) assert.ok(!g.clue)
  assert.equal(m.calls, 1)
})
test('a human pistol shot sends backup to cover the report without targeting a host', () => {
  const m = new Mission()
  const [a, b] = m.guards
  m.guards = [a, b]
  Object.assign(a, point(2, 17))
  Object.assign(b, point(-3, 17))
  m.armed = true
  m.body.mag = 6
  assert.ok(m.fire(Math.PI))
  assert.equal(a.clue.cause, 'Gunshot')
  assert.deepEqual(b.clue.watch, point(0, 20))
  assert.ok(!b.engaged)
})

function controlledGuard(id, living) {
  const m = new Mission(id)
  const g = m.guards[0]
  Object.assign(g, point(0, 19, m.body.f))
  if (living) {
    m.toggle()
    Object.assign(m.player, point(g.x, g.z, g.f))
    m.possess()
  } else {
    m.defeat(g, 'knife')
    g.deadAt = -3
    assert.ok(m.controlFallen())
  }
  assert.equal(m.actor, g)
  m.invulnerable = 30
  return m
}
for (const living of [true, false]) {
  const mode = living ? 'living guard' : 'fallen guard'
  test(
    mode +
      ' can move left, ride lifts in both directions and save on another floor',
    () => {
      const m = controlledGuard(false, living)
      const g = m.actor
      m.update(0.1, -1, 0, false, false)
      assert.ok(g.x < 0)
      assert.equal(m.body.x, 0)
      const time = m.left
      Object.assign(g, point(0, -8.5))
      for (const [dir, f] of [
        [1, 1],
        [1, 2],
        [-1, 1],
      ]) {
        assert.equal(m.target().type, 'lift')
        m.interact(dir)
        assert.equal(g.f, f)
        assert.equal(m.actor, g)
        assert.equal(m.body.f, 0)
        assert.equal(m.left, time)
        assert.equal(m.radioUsed, false)
      }
      m.recall()
      if (living) assert.ok(g.path.every((p) => p.f === 1))
      const next = new Mission()
      next.restore(JSON.parse(JSON.stringify(m.snapshot())))
      assert.equal(next.guards[0].f, 1)
      if (!living) assert.ok(next.access.has(0) && !next.access.has(1))
    },
  )
  test(
    mode + ' uses both rooftop ladders and returns through the south gate',
    () => {
      const m = controlledGuard('city', living)
      for (const x of [-7, 7]) {
        Object.assign(m.actor, point(x, 13, 3))
        m.interact()
        assert.equal(m.actor.f, 4)
        m.interact()
        assert.equal(m.actor.f, 3)
      }
      const n = controlledGuard('end', living)
      Object.assign(n.actor, point(0, -10, 5))
      n.interact()
      assert.equal(n.actor.f, 6)
      n.actor.z = 20
      n.interact()
      assert.equal(n.actor.f, 5)
      assert.equal(n.body.z, 20)
    },
  )
}
test('away from lifts, stand-down still works and a host cannot extract', () => {
  const m = controlledGuard(false, true)
  m.interact()
  assert.ok(m.radioUsed)
  const n = controlledGuard('city', false)
  assert.equal(n.target(), null)
  n.interact()
  assert.ok(!n.outcome)
})
test('all patrol endpoints are walkable and old rooftop saves allow left movement', () => {
  for (const id of [false, true, 'city', 'air', 'end']) {
    const m = new Mission(id)
    for (const g of m.guards) for (const p of g.path) assert.ok(!solid(p))
    if (!m.city) continue
    const data = m.snapshot()
    data.guards[6][3] = -13
    m.restore(data)
    const g = m.guards[6]
    assert.ok(!solid(g))
    m.toggle()
    Object.assign(m.player, point(g.x, g.z, g.f))
    m.possess()
    assert.equal(m.actor, g)
    const x = g.x
    m.update(0.05, -1, 0, false, false)
    assert.ok(g.x < x)
  }
})
