export const dist = (a, b) =>
  Math.hypot(a.x - b.x, a.z - b.z, ((a.f || 0) - (b.f || 0)) * 4.8)
export const point = (x, z, f = 0) => ({ x, z, f })
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const rooms = ['Intake', 'Laboratory', 'Archive']
export const spawn = () => point(0, 20)
export const exit = point(0, 21)
export const routes = [
  [-11, 9, -11, 1],
  [3, 1, 3, -7],
  [9, -5, 14, -5],
  [-13, -5, -8, -5],
  [-2, -7, -2, 6],
  [11, 8, 11, 1],
  [-12, -8, -12, -5],
  [2, 7, 2, -6],
  [7, 5, 14, 5],
]
export function building(f) {
  const blocks = [],
    add = (x, z, w, d, type = 'wall') => blocks.push({ x, z, w, d, f, type })
  add(-16, 0, 0.5, 22)
  add(16, 0, 0.5, 22)
  add(0, -11, 32, 0.5)
  if (f) add(0, 11, 32, 0.5)
  else {
    for (let x of [-13.95, 13.95]) add(x, 11, 4.1, 0.5)
    for (let x of [-5.5, 5.5]) add(x, 11, 8.1, 0.5)
  }
  for (let x of [-5, 5]) {
    add(x, 0, 0.4, 8)
    for (let z of [-9, 9]) add(x, z, 0.4, 4)
  }
  for (let x of [-9, 9]) {
    add(x, 0, 5, 0.8)
    add(x * 1.46, 2.5, 2, 1.5, 'crate')
    add(x * 1.5, -3, 2, 1.4, 'crate')
  }
  add(0, 0, 3, 1.5, 'crate')
  for (let x of [-3.6, 3.6]) add(x, 3, 1.6, 1.3, 'crate')
  if (!f) {
    for (let x of [-6, 6]) add(x, 16, 3, 1.8, 'crate')
    add(-12, 19, 3.1, 5.4, 'van')
    add(13, 17, 3.1, 5.4, 'van')
  }
  return blocks
}
export const floors = [0, 1, 2].map(building)
export function inside(p, b, r) {
  return Math.abs(p.x - b.x) < b.w / 2 + r && Math.abs(p.z - b.z) < b.d / 2 + r
}
export function solid(p, shadow = false, r = 0.31) {
  if (Math.abs(p.x) > 19.5 || p.z > 24 || p.z < -13) return true
  if (p.f && (Math.abs(p.x) > 15.65 || Math.abs(p.z) > 10.65)) return true
  return floors[p.f].some(
    (b) => inside(p, b, r) && !(shadow && b.type === 'crate'),
  )
}
export function clear(a, b) {
  if (a.f !== b.f) return false
  const dx = b.x - a.x,
    dz = b.z - a.z
  return !floors[a.f].some((o) => {
    let lo = 0,
      hi = 1
    for (const [v, k, width] of [
      [dx, 'x', o.w],
      [dz, 'z', o.d],
    ]) {
      let mid = o[k] - a[k]
      if (Math.abs(v) < 1e-6) {
        if (Math.abs(mid) > width / 2) return false
        continue
      }
      const m = mid / v,
        w = width / 2 / Math.abs(v)
      lo = Math.max(lo, m - w)
      hi = Math.min(hi, m + w)
    }
    return hi >= lo
  })
}
function move(p, dx, dz, shadow = false) {
  for (let i of ['x', 'z']) {
    const before = p[i]
    p[i] += i === 'x' ? dx : dz
    if (solid(p, shadow)) p[i] = before
  }
}
export const sites = [0, 1, 2].flatMap((f) => [
  { ...point(0, -8.5, f), type: 'lift', name: 'West lift' },
  { ...point(14, 8.4, f), type: 'lift', name: 'East lift' },
  { ...point(-7, 5.7, f), type: 'lure', name: 'Intercom' },
  { ...point(7, -6, f), type: 'lure', name: 'Intercom' },
  { ...point(-1.8, 7.6, f), type: 'memory', name: 'Memory trace' },
  { ...point(1.8, -5, f), type: 'lights', name: 'Light relay' },
])
export const notes = [
  'Intake log • “Mira hid in the northwest records bay.”',
  'Lab log • “Dev is waiting by the southeast emergency lift.”',
  'Archive log • “Noor is behind the northeast partition.”',
]
export class Mission {
  constructor(lockdown = false) {
    this.lockdown = lockdown
    this.deadline = 240
    this.unlocked = [!lockdown, !lockdown, !lockdown]
    this.air = 0
    this.body = spawn()
    this.body.yaw = Math.PI
    this.player = this.body
    this.civs = [point(-14, -8), point(10, 8, 1), point(14, -8, 2)].map(
      (p, i) => ({
        ...p,
        name: ['Mira', 'Dev', 'Noor'][i],
        state: 'waiting',
        known: false,
      }),
    )
    if (lockdown) {
      this.civs = [point(10, 8), point(-14, -8, 1), point(-10, 8, 2)].map(
        (p, i) => ({
          ...p,
          name: ['Ira', 'Kabir', 'Zoya'][i],
          state: 'waiting',
          known: false,
        }),
      )
    }
    const patrols = lockdown
      ? routes
          .with(3, [-13, 6, -7, 6])
          .with(5, [9, -5, 14, -5])
          .with(6, [-12, -6, -8, -6])
      : routes
    this.guards = patrols.map(([x, z, a, b], i) => ({
      ...point(x, z, Math.floor(i / 3)),
      path: [point(x, z, Math.floor(i / 3)), point(a, b, Math.floor(i / 3))],
      to: 1,
      yaw: Math.atan2(a - x, b - z),
      tag: 0,
      freeze: 0,
      alert: 0,
      search: 0,
    }))
    this.charges = 3
    this.left = 0
    this.scans = 0
    this.uses = 0
    this.swapped = false
    this.possessed = false
    this.puppet = null
    this.timer = 0
    this.heat = 0
    this.dark = [0, 0, 0]
    this.time = 0
    this.outcome = ''
    this.known = new Set()
    this.trail = []
    this.alarm = 0
    this.command = null
    this.crouch = false
    this.hint = ''
    this.noteTime = 0
    this.walking = false
    this.lures = [null, null, null]
    this.ping = 0
  }
  get sweep() {
    return 5.7 + 2.7 * Math.sin(this.time * 0.95)
  }
  get remaining() {
    return Math.max(0, this.deadline - this.time)
  }
  unlock(manual) {
    const f = this.player.f
    if (!this.unlocked[f] && manual) this.deadline -= 20
    this.unlocked[f] = true
    this.civs[f].known = true
    this.say(
      (manual ? 'Override −20s' : 'Memory decoded') +
        ' • ' +
        this.civs[f].name +
        ' marked on radar',
      5,
    )
    if (this.remaining <= 0) this.outcome = 'Lockdown'
  }
  get detached() {
    return this.player !== this.body
  }
  get team() {
    return this.civs.filter((c) => c.state === 'following')
  }
  get safe() {
    return this.civs.filter((c) => c.state === 'safe').length
  }
  get actor() {
    return this.puppet || this.player
  }
  say(t, seconds = 3) {
    this.hint = t
    this.noteTime = seconds
  }
  toggle() {
    if (this.detached) {
      this.recall()
      return
    }
    if (!this.charges) return this.say('No charges left. Finish in human form.')
    this.player = { ...this.body }
    this.charges--
    this.known.clear()
    this.left = 30
    this.scans = 5
    this.uses = 2
    this.say('Unseen • F scans nearby guards and civilians')
  }
  recall() {
    this.release()
    this.command = null
    this.left = 0
    this.player = this.body
    this.say('Recalled • Body under your control')
  }
  release() {
    if (this.puppet) {
      this.puppet.freeze = 3
      this.puppet = null
      this.timer = 0
    }
  }
  scan() {
    if (!this.detached || this.puppet)
      return this.say('Detach with Q to use shadow sight.')
    this.ping = 1
    const range = (o) => this.player.f === o.f && dist(this.player, o) < 12
    let tags = 0,
      found = 0
    for (const c of this.civs.filter(range))
      if (c.state === 'waiting') {
        c.known = true
        found++
      }
    for (const g of this.guards
      .filter(range)
      .sort((a, b) => dist(a, this.player) - dist(b, this.player))) {
      if (!this.known.has(g) && this.scans < 1) continue
      if (!this.known.has(g)) {
        this.scans--
        this.known.add(g)
      }
      g.tag = this.time + 60
      tags++
    }
    this.say(tags + ' patrols marked • ' + found + ' civilians located', 2)
  }
  possess() {
    if (this.puppet) {
      this.release()
      return
    }
    if (!this.detached || this.possessed)
      return this.say(this.possessed ? 'Possession spent' : 'Detach first.')
    const g = this.guards.find(
      (g) => dist(g, this.player) < 3 && clear(g, this.player),
    )
    if (!g) return this.say('Move within 3 m of a visible guard.')
    this.puppet = g
    this.timer = 10
    this.possessed = true
    g.tag = this.time + 60
    g.alert = 0
    this.say('Possessed • Lead the guard away. R releases.')
  }
  exchange() {
    if (!this.detached || this.puppet || this.swapped)
      return this.say('Exchange requires a free shadow.')
    if (solid(this.player) || this.guards.some((g) => dist(g, this.player) < 1))
      return this.say('Destination blocked.')
    if (this.team.length) return this.say('Escort active. Stay with your team.')
    Object.assign(this.body, this.player)
    this.charges = 0
    this.swapped = true
    this.recall()
    this.say('Position exchanged • Shadow energy depleted')
  }
  target() {
    if (this.puppet) return null
    const p = this.player
    const opts = [
      ...sites,
      ...this.civs
        .filter((c) => c.state === 'waiting')
        .map((c) => ({ ...c, type: 'civilian', ref: c })),
      { ...exit, type: 'exit', name: 'Extraction' },
    ]
    return (
      opts
        .filter(
          (o) =>
            o.f === p.f &&
            dist(o, p) < (o.type === 'exit' ? 3 : 2.15) &&
            clear(p, o),
        )
        .sort((a, b) => dist(a, p) - dist(b, p))[0] || null
    )
  }
  memory() {
    if (!this.detached || this.puppet)
      return this.say('Detach before reading memories.')
    const p = this.player
    if (!sites.some((o) => o.type === 'memory' && dist(o, p) < 3))
      return this.say('Find a violet memory trace near the central entrance.')
    this.civs[p.f].known = true
    if (this.lockdown) this.unlock(false)
    else this.say(notes[p.f], 6)
    this.ping = 3
  }
  interact(direction = 1) {
    const t = this.target()
    if (!t) return this.say('Move closer to a marker. Open the map with Tab.')
    const p = this.player
    if (t.type === 'lift') {
      const next = p.f + direction
      if (next < 0 || next > 2)
        return this.say(
          next < 0 ? 'Ground floor • E goes up' : 'Top floor • C goes down',
        )
      p.f = next
      if (!this.detached) {
        this.trail = []
        this.team.forEach((c) =>
          Object.assign(c, point(p.x, p.z, p.f), { steps: 0 }),
        )
      }
      this.say('0' + (next + 1) + ' • ' + rooms[next])
      return
    }
    if (t.type === 'memory') {
      if (this.lockdown && !this.detached) return this.unlock(true)
      return this.memory()
    }
    if (t.type === 'civilian') {
      t.ref.known = true
      if (!this.unlocked[p.f])
        return this.say(
          'Tracker active • Decode the violet terminal on this floor.',
        )
      if (this.detached)
        return this.say('Located ' + t.name + '. Return in person to escort.')
      t.ref.state = 'following'
      Object.assign(t.ref, point(p.x, p.z, p.f))
      t.ref.steps = 0
      this.say(t.name + ' follows you. Reach the green extraction zone.')
      return
    }
    if (t.type === 'exit') {
      if (this.detached) return this.say('Recall to extract.')
      if (!this.safe)
        return this.say('Find a civilian first. One waits on each floor.')
      return 'extract'
    }
    if (this.detached && !this.uses)
      return this.say('Both shadow interactions spent.')
    if (this.detached) this.uses--
    if (t.type === 'lights') {
      this.dark[p.f] = 25
      this.say('Blackout • Reduced guard vision for 25 s')
    }
    if (t.type === 'lure') {
      this.lures[p.f] = { ...t, until: this.time + 13 }
      this.say('Intercom active • Patrols diverted')
    }
  }
  update(dt, dx, dz, fast, crouch) {
    if (this.outcome) return
    this.time += dt
    if (this.lockdown && this.remaining <= 0) {
      this.outcome = 'Lockdown'
      return
    }
    this.noteTime -= dt
    this.ping -= dt
    this.alarm -= dt
    this.dark = this.dark.map((x) => Math.max(0, x - dt))
    if (this.detached) {
      this.left -= dt
      if (this.left < 1e-8) this.recall()
      if (this.puppet && (this.timer -= dt) <= 0) this.release()
    }
    const a = this.actor,
      b = this.body
    this.air = Math.max(0, this.air - dt)
    b.y = 8 * this.air * (0.68 - this.air)
    this.crouch = crouch && !this.detached
    const speed = this.puppet
      ? 3
      : this.detached
        ? 6.6
        : crouch
          ? 2.15
          : fast
            ? 6.2
            : 3.95
    const len = Math.hypot(dx, dz)
    this.walking = len > 0.1
    if (this.walking) {
      a.yaw = Math.atan2(dx, dz)
      move(
        a,
        (dx / len) * dt * speed,
        (dz / len) * dt * speed,
        this.detached && !this.puppet,
      )
    }
    if (this.detached && this.command) {
      const q = this.command
      move(b, q.x * dt * 2, q.z * dt * 2)
      if ((q.left -= dt) <= 0) this.command = null
    }
    if (!this.detached || this.command) {
      if (!this.trail.length || dist(this.trail[0], b) > 0.14) {
        this.trail.unshift({ ...b })
        for (const c of this.team) c.steps = (c.steps || 0) + 1
      }
      this.trail.length = Math.min(42, this.trail.length)
      this.team.forEach((c, i) => {
        const q =
          this.trail[Math.min(this.trail.length - 1, c.steps || 0, (i + 1) * 7)]
        if (dist(c, q) < 0.09) return
        c.yaw = Math.atan2(q.x - c.x, q.z - c.z)
        const k = Math.min(1, (dt * 7) / Math.max(0.01, dist(c, q)))
        c.x += (q.x - c.x) * k
        c.z += (q.z - c.z) * k
      })
      if (dist(b, exit) < 2.7 && this.team.length) {
        for (const c of this.team) c.state = 'safe'
        this.say('Evacuated • ' + this.safe + ' / 3 safe')
        if (this.safe === 3) this.outcome = 'All signals home'
      }
    }
    const hit =
      this.lockdown &&
      !this.dark[b.f] &&
      Math.abs(b.x) < 4.8 &&
      Math.abs(b.z - this.sweep) < 0.42 &&
      b.y < 0.55
    let exposure = hit ? 50 : 0
    if (hit) this.alarm = 4
    for (const g of this.guards) {
      g.freeze -= dt
      if (g === this.puppet || g.freeze > 0) {
        g.sees = false
        continue
      }
      const d = dist(b, g),
        angle = Math.atan2(b.x - g.x, b.z - g.z)
      const range =
        (this.dark[g.f] ? (this.lockdown ? 2.4 : 4) : 8.5) *
        (this.crouch ? 0.62 : 1)
      g.sees =
        d < range && (d < 1.15 || Math.cos(angle - g.yaw) > 0.65) && clear(g, b)
      if (g.sees) {
        g.alert = 3
        g.last = { ...b }
        exposure += d < 2 ? 48 : 27
        this.alarm = 4
      } else g.alert = Math.max(0, g.alert - dt)
      const l = this.lures[g.f]
      const goal =
        g.alert > 0 ? g.last : l && l.until > this.time ? l : g.path[g.to]
      if (dist(g, goal) < 0.35) {
        if (goal === g.path[g.to]) g.to = 1 - g.to
        else g.yaw += dt
      } else {
        g.yaw = Math.atan2(goal.x - g.x, goal.z - g.z)
        const v = dt * (g.alert ? 2.45 : 1.08)
        move(g, Math.sin(g.yaw) * v, Math.cos(g.yaw) * v)
      }
    }
    this.heat = clamp(
      this.heat + (exposure ? Math.min(exposure, 60) : -17) * dt,
      0,
      100,
    )
    if (this.heat >= 100 && !this.outcome) this.outcome = 'Signal lost'
  }
}
