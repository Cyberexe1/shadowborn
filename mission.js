const rescueLines = {
  Mira: 'You came back. I knew you would.',
  Dev: 'Nine guards. I counted twice.',
  Noor: 'I kept the records dry.',
  Ira: 'That siren means the gates are closing.',
  Kabir: 'I can walk. Keep moving.',
  Zoya: 'I copied the address.',
  Asha: 'Every light in this street went out at once.',
  Ravi: 'I saw them on the bridge.',
  Leela: 'Watch the roofline.',
  Nila: 'I heard Sen on the radio.',
  Omar: 'That drone keeps circling back.',
  Sana: 'I can hear the pilot now.',
  Jai: 'The trees are thick enough to hide us.',
  Anya: 'They emptied the ward at dawn.',
  'Dr Sen': 'I owe you the truth, Arun.',
}
export const aimDelay = 1.35
export const knifeDuration = 1.12
export const knifeContact = 0.4
function stepProgress(remaining) {
  const u = clamp((knifeDuration - remaining) / 0.34, 0, 1)
  return u * u * (3 - 2 * u)
}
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
export const homes = [-10, 10].flatMap((x) =>
  [-8, 2, 12].map((z) => ({ x, z })),
)
const block = (f, x, z, w, d, type = 'wall') => ({ x, z, w, d, type, f })
const street = homes.flatMap(({ x, z }) => [
  block(3, x, z - 3, 9, 0.32),
  ...[-1, 1].flatMap((s) => [
    block(3, x + s * 4.5, z, 0.32, 6),
    block(3, x + s * 2.8, z + 3, 3.4, 0.32),
  ]),
  block(3, x - 3, z - 1.8, 2, 1, 'crate'),
  block(3, x + 2.8, z - 1.3, 1.94, 1, 'table'),
])
const roof = [block(4, 0, -11, 32, 0.4), block(4, 0, 15, 32, 0.4)]
for (const s of [-1, 1]) {
  for (const z of [-7, 10]) roof.push(block(4, s * 14, z, 1.72, 1.72, 'tank'))
  roof.push(block(4, s * 15.7, 2, 0.4, 26), block(4, s * 10, 2, 3, 3, 'crate'))
  for (const z of [-6, 6.5]) street.push(block(3, s * 3.8, z, 1.5, 2, 'crate'))
}
// The two terraces connect across a single footbridge.
roof.push(block(4, 0, -5.5, 10, 11, 'gap'), block(4, 0, 9.5, 10, 11, 'gap'))
floors.push(street, roof)
rooms.push('Lantern Row', 'Skybridge')
export const cityRoutes = [
  [-3, 14, -3, 8, 3],
  [2, -10, 2, 5, 3],
  [-16, 14, -16, -8, 3],
  [16, -9, 16, 14, 3],
  [-12, -2, 12, -2, 3],
  [4, 18, 12, 18, 3],
  [-12.4, -8, -12.4, 8, 4],
  [7, -8, 7, 10, 4],
  [-7, 2, 7, 2, 4],
]
export function shadowEnd(g) {
  const dir = g.path[0].x > 0 ? -1 : 1
  let end = point(g.x, g.z, g.f)
  for (let i = 1; i <= 12; i++) {
    const p = point(g.x + dir * i * 0.115, g.z + i * 0.16, g.f)
    if (solid(p, false, 0.06)) break
    end = p
  }
  return end
}
export function touches(g, p) {
  if (g.dead || g.f !== p.f || dist(g, p) > 2.8 || !clear(g, p)) return false
  const end = shadowEnd(g),
    dx = end.x - g.x,
    dz = end.z - g.z
  const k = clamp(
    ((p.x - g.x) * dx + (p.z - g.z) * dz) / (dx * dx + dz * dz || 1),
    0,
    1,
  )
  return Math.hypot(p.x - g.x - dx * k, p.z - g.z - dz * k) < 0.39
}

export function inside(p, b, r) {
  return Math.abs(p.x - b.x) < b.w / 2 + r && Math.abs(p.z - b.z) < b.d / 2 + r
}
export function solid(p, shadow = false, r = 0.31) {
  if (Math.abs(p.x) > 19.5 || p.z > 24 || p.z < -13) return true
  if (p.f === 4 && (Math.abs(p.x) > 15.65 || p.z > 15 || p.z < -11)) return true
  if (p.f && p.f < 3 && (Math.abs(p.x) > 15.65 || Math.abs(p.z) > 10.65))
    return true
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
for (const f of [3, 4])
  for (const x of [-7, 7])
    sites.push({
      ...point(x, 13, f),
      type: 'lift',
      name: f === 3 ? 'Roof access' : 'To street',
    })
sites.push(
  { ...point(-7, 10, 4), type: 'lights', name: 'Roof relay' },
  { ...point(-2, 17, 3), type: 'lights', name: 'Street relay' },
  { ...point(8, 7, 3), type: 'lure', name: 'Car alarm' },
)
rooms.push('Pine Ridge', 'Fort Nine', 'Mercy Ward', 'Deep Lab')
export const finalRoutes = [
  [-5, 14, -5, 1, 5],
  [7, -7, 7, 9, 5],
  [-3, 11, -3, -7, 6],
  [11, -6, 11, 9, 6],
  [-11, 12, -11, -7, 7],
  [4, -7, 4, 12, 7],
  [-13, 12, -13, -7, 8],
  [12, -8, 12, 10, 8],
  [0, -8, 0, 5, 8],
]
for (let f = 5; f <= 8; f++) {
  const terrain = []
  const add = (x, z, w, d, type) => terrain.push(block(f, x, z, w, d, type))
  for (const sign of [-1, 1]) {
    if (f === 5) {
      for (let i = 0; i < 11; i++)
        add(sign * (i % 2 ? 9.8 : 14.7), -10 + i * 3, 1, 1, 'pine')
      for (const z of [-6, 4, 12]) add(sign * 2.5, z, 1, 1, 'pine')
    } else {
      for (const z of [-5, 6, 14])
        add(
          sign * (f === 7 ? 7 : 6.8),
          z,
          f === 6 ? 4 : 2.5,
          1.55,
          f === 6 ? 'bunker' : f === 7 ? 'bed' : 'pod',
        )
      add(sign * 15, 4, 0.45, 29, 'wall')
      add(sign * 1.9, 10, 1.5, 2, 'crate')
    }
  }
  floors.push(terrain)
  if (f < 8)
    sites.push({
      ...point(0, -10, f),
      type: 'gate',
      to: f + 1,
      name: rooms[f + 1],
    })
  if (f > 5)
    sites.push({
      ...point(0, 20, f),
      type: 'gate',
      to: f - 1,
      name: rooms[f - 1],
    })
}
sites.push({ ...point(-9, 1, 8), type: 'core', name: 'Warden link' })
export const notes = [
  'Intake log • “Mira hid in the northwest records bay.”',
  'Lab log • “Dev is waiting by the southeast emergency lift.”',
  'Archive log • “Noor is behind the northeast partition.”',
]
// Routes are shared geometry. Clearance and recovered memories belong to a run.
export const passages = [
  ['Records chute', [-3, 18], [-13, -6]],
  ['Freight line', [-11, 6], [12, -6]],
  ['Archive tunnel', [-12, 6], [12, -6]],
  ['Storm drain', [-2, 19], [-11, -8]],
  ['Cable car', [-12, 12], [10, -6]],
  ...['Ranger cut', 'Supply duct', 'Service lift', 'Coolant tunnel'].map(
    (n) => [n, [-3, 17], [3, -8]],
  ),
].map(([name, ...ends], f) =>
  ends.map(([x, z], side) => ({
    ...point(x, z, f),
    side,
    name,
    type: 'passage',
  })),
)
const callSigns = [
  'Finch',
  'Kite',
  'Heron',
  'Rook',
  'Wren',
  'Owl',
  'Swift',
  'Ibis',
  'Lark',
]
const fragments = [
  'I heard knocking under the floor. Three taps, then silence.',
  'I had orders to erase the roster. I kept one copy.',
  'I left the service keys in my jacket. Nobody checked.',
  'The power failed at midnight. Someone was still inside.',
  'I saw a light under the door. I told them it was empty.',
  'They changed the watch twice. The old pass still worked.',
  'I promised to come back before the last siren.',
  'The commander knew we had lost the west checkpoint.',
  'Someone had drawn the way out on the back of my map.',
]
// Find a clear route around obstacles to a reported position. No tracking
// of players behind walls. The search only runs when the clue changes.
function searchRoute(start, end) {
  const f = start.f
  const open = (a, b) => {
    const steps = Math.ceil(dist(a, b) * 4)
    for (let i = 1; i <= steps; i++)
      if (
        solid(
          point(
            a.x + ((b.x - a.x) * i) / steps,
            a.z + ((b.z - a.z) * i) / steps,
            f,
          ),
        )
      )
        return false
    return true
  }
  if (open(start, end)) return []
  const queue = [{ ...point(start.x, start.z, f), parent: null }],
    seen = new Set()
  let best = queue[0]
  for (let i = 0; i < queue.length && i < 1600; i++) {
    const a = queue[i]
    if (dist(a, end) < dist(best, end)) best = a
    if (dist(a, end) < 3 && open(a, end)) {
      best = a
      break
    }
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const b = point(Math.round(a.x) + dx, Math.round(a.z) + dz, f)
      const key = b.x * 100 + b.z
      if (seen.has(key) || !open(a, b)) continue
      seen.add(key)
      queue.push({ ...b, parent: a })
    }
  }
  const path = []
  for (let a = best; a.parent; a = a.parent) path.push(point(a.x, a.z, f))
  return path.reverse()
}
export class Mission {
  constructor(lockdown = false, lethal = true) {
    this.finale = lockdown === 'end'
    this.corruption = 0
    this.rogue = null
    this.clone = null
    this.pulseAt = 0
    this.armed = false
    this.perk = ''
    this.checkpoint = 0
    this.intel = []
    this.access = new Set()
    this.lethal = lethal
    this.death = null
    this.host = null
    this.counter = null
    this.shot = null
    this.invulnerable = 0
    this.lives = 3
    this.airRaid = lockdown === 'air'
    this.city = this.airRaid || lockdown === 'city'
    lockdown = this.lockdown = lockdown === true
    this.exit = point(0, 21, this.city ? 3 : 0)
    this.walkers = []
    this.deadline = this.airRaid ? 180 : 240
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
    if (this.city) {
      this.body.f = 3
      this.unlocked.push(true, true)
      this.civs = [point(-10, 11, 3), point(10, 1, 3), point(12, -7, 4)].map(
        (p, i) => ({
          ...p,
          name: ['Asha', 'Ravi', 'Leela'][i],
          state: 'waiting',
          known: false,
        }),
      )
      this.walkers = [-18, -2, 7].map((x, i) => ({
        ...point(x, i === 0 ? 0 : 19, 3),
        yaw: 0,
      }))
    }
    if (this.airRaid) {
      this.unlocked[3] = this.unlocked[4] = false
      this.civs = [point(10, 11, 3), point(-10, 1, 3), point(-10, -7, 4)].map(
        (p, i) => ({
          ...p,
          name: ['Nila', 'Omar', 'Sana'][i],
          state: 'waiting',
          known: false,
        }),
      )
    }
    if (this.finale) {
      this.body.f = this.exit.f = 5
      this.unlocked = Array(9).fill(true)
      this.civs = [point(-10, 3, 6), point(10, 1, 7), point(8, -3, 8)].map(
        (p, i) => ({
          ...p,
          name: ['Jai', 'Anya', 'Dr Sen'][i],
          known: true,
          state: 'waiting',
        }),
      )
    }
    const patrols = this.finale
      ? finalRoutes
      : this.city
        ? cityRoutes
        : lockdown
          ? routes
              .with(3, [-13, 6, -7, 6])
              .with(5, [9, -5, 14, -5])
              .with(6, [-12, -6, -8, -6])
          : routes
    this.guards = patrols.map(([x, z, a, b, f], i) => ({
      serial: i,
      boss: this.finale && i === 8,
      elite: this.finale
        ? { 2: 'Tracker', 4: 'Marksman', 6: 'Tracker', 7: 'Marksman' }[i] || ''
        : '',
      armor: this.finale && i === 8 ? 2 : 0,
      commander: this.finale
        ? [1, 3, 5, 8].includes(i)
        : this.city
          ? i === 1 || i === 7
          : i % 3 === 1,
      hunter: this.finale
        ? i === 5 || i === 8
        : this.city && (i === 1 || i === 6),
      ...point(x, z, f ?? Math.floor(i / 3)),
      path: [
        point(x, z, f ?? Math.floor(i / 3)),
        point(a, b, f ?? Math.floor(i / 3)),
      ],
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
    this.radioUsed = false
    this.puppet = null
    this.timer = 0
    this.heat = 0
    this.dark = Array(floors.length).fill(0)
    this.time = 0
    this.outcome = ''
    this.known = new Set()
    this.trail = []
    this.calls = 0
    this.discoveries = 0
    this.nextStep = 0
    this.pulse = null
    this.alarm = 0
    this.command = null
    this.crouch = false
    this.hint = ''
    this.noteTime = 0
    this.walking = false
    this.lures = [null, null, null]
    this.ping = 0
  }
  snapshot() {
    // Checkpoints are always taken at extraction. Persist data, never active object references.
    return {
      v: 1,
      safe: this.civs.map((c) => c.state === 'safe'),
      intelFloors: this.intel.map((i) => i.f),
      intel: this.intel.map((i) => callSigns.indexOf(i.name)),
      guards: this.guards.map((g) => [
        g.dead || false,
        !!g.spent,
        g.armor,
        g.x,
        g.z,
        g.f,
        g.yaw,
      ]),
      stats: [
        this.time,
        this.deadline,
        this.charges,
        this.lives,
        this.corruption,
        this.body.mag || 0,
        this.body.reserve || 0,
        this.calls,
        this.discoveries,
      ],
      flags: [this.swapped, this.radioUsed, this.possessed, this.armed],
      unlocked: this.unlocked,
    }
  }
  restore(data) {
    if (
      data?.v !== 1 ||
      data.guards.length !== 9 ||
      data.safe.length !== 3 ||
      !data.stats.every(Number.isFinite)
    )
      throw Error('Checkpoint incompatible')
    const [
      time,
      deadline,
      charges,
      lives,
      corruption,
      mag,
      reserve,
      calls,
      discoveries,
    ] = data.stats
    Object.assign(this, {
      time,
      deadline,
      charges,
      lives,
      corruption,
      calls,
      discoveries,
      unlocked: data.unlocked.map(Boolean),
      invulnerable: 3,
    })
    ;[this.swapped, this.radioUsed, this.possessed, this.armed] =
      data.flags.map(Boolean)
    Object.assign(this.body, { mag, reserve })
    const validFloor = (f) =>
      Number.isInteger(f) &&
      (this.finale
        ? f >= 5 && f <= 8
        : this.city
          ? f === 3 || f === 4
          : f >= 0 && f <= 2)
    this.guards.forEach((g, i) => {
      const [dead, spent, armor, x, z, f, yaw] = data.guards[i]
      if (![armor, x, z, f, yaw].every(Number.isFinite) || !validFloor(f))
        throw Error('Invalid guard')
      Object.assign(g, { dead, spent, armor, x, z, f, yaw, deadAt: time - 3 })
      // Older saves can contain the west roof spawn inside the tank collider.
      if (this.city && i === 6 && f === 4 && x === -13 && z === -8)
        g.x = g.path[0].x
      if (!dead && g.path[0].f !== g.f) this.localPatrol(g)
    })
    this.civs.forEach((c, i) => {
      if (data.safe[i]) c.state = 'safe'
    })
    for (let i = data.intel.length - 1; i >= 0; i--) {
      const guard = this.guards[data.intel[i]]
      const f = data.intelFloors?.[i] ?? guard.f
      if (!validFloor(f)) throw Error('Invalid intelligence floor')
      this.recoverIntel(guard, f)
    }
    if (this.airRaid && this.unlocked[3])
      for (const c of this.civs) c.known = true
    this.checkpoint = this.safe
  }
  has(id) {
    return this.perk === id || !!this.skills?.has(id)
  }
  wardenPattern(dt) {
    const boss = this.guards[8]
    if (
      !this.finale ||
      this.actor.f !== 8 ||
      boss.dead ||
      boss.freeze > 0 ||
      !boss.armor ||
      this.puppet === boss
    ) {
      this.trap = null
      this.trapAt = 0
      return
    }
    if (!this.trapAt) this.trapAt = this.time + 3
    if (this.time < this.trapAt) return
    if (!this.trap) {
      const target = this.actor
      if (this.concealed || !clear(boss, target) || dist(boss, target) > 18)
        return
      const lane = (this.pattern || 0) % 2 === 1
      this.trap = {
        ...point(target.x, target.z, 8),
        lane,
        until: this.time + (boss.armor === 1 ? 1.65 : 2.2),
      }
      this.pattern = (this.pattern || 0) + 1
      this.say(
        lane
          ? 'Warden sweep • Step sideways'
          : 'Rift marked • Leave the circle',
        2,
      )
      return
    }
    const t = this.trap
    if (this.time < t.until) return
    this.trap = null
    this.trapAt = this.time + (boss.armor === 1 ? 2.1 : 3.5)
    const hit = t.lane
      ? Math.abs(this.actor.x - t.x) < 1.35
      : dist(t, this.actor) < 2.4
    if (
      !hit ||
      this.invulnerable > 0 ||
      this.concealed ||
      !clear(boss, this.actor)
    )
      return
    if (this.detached) this.recall()
    this.taint(t.lane ? 18 : 24)
    this.say('Rift hit • Corruption rising', 2)
  }
  melee() {
    if (
      this.death ||
      this.outcome ||
      this.detached ||
      this.body.attack ||
      this.body.punch ||
      this.air ||
      this.time < (this.nextMelee || 0)
    )
      return false
    const g = this.guards.find(
      (a) =>
        !a.dead && !a.armor && dist(this.body, a) < 1.7 && clear(this.body, a),
    )
    if (!g) return false
    this.body.yaw = Math.atan2(g.x - this.body.x, g.z - this.body.z)
    this.body.punch = 0.36
    this.body.stepIn = Math.max(0, dist(this.body, g) - 0.96)
    g.stagger = 0.56
    this.nextMelee = this.time + (this.has('stun') ? 2.5 : 4)
    g.freeze = 1.8
    this.noise(this.body, 5, 'Struggle')
    this.say('Stunned • Move behind or escape', 1.5)
    return true
  }
  get ending() {
    return this.corruption >= 75
      ? 'The Other Side • Your shadow takes your place on the transport.'
      : this.corruption >= 50
        ? 'Afterimage • You return, but the shadow keeps moving.'
        : 'Daybreak • The survivors see a single shadow at your feet.'
  }
  taint(n) {
    this.corruption = clamp(
      this.corruption + n - (n > 0 && this.has('calm') ? 6 : 0),
      0,
      100,
    )
    if (this.corruption < 100) {
      this.rogue = null
      return
    }
    if (!this.rogue) {
      if (this.detached) this.recall()
      this.rogue = {
        ...point(this.body.x, this.body.z, this.body.f),
        born: this.time,
        yaw: 0,
      }
      this.say('Shadow severed • Run to extraction or rescue someone', 4)
    }
  }
  decoy() {
    if (
      !this.detached ||
      this.puppet ||
      this.host ||
      !this.uses ||
      solid(this.player)
    )
      return false
    this.uses--
    this.clone = {
      ...this.player,
      until: this.time + (this.has('echo') ? 14 : 9),
    }
    this.lures[this.player.f] = this.clone
    this.taint(14)
    return true
  }
  blink(yaw) {
    if (!this.detached || this.host || this.puppet || !this.uses) return false
    const p = this.player
    let q
    for (let i = 1; i <= (this.has('blink') ? 32 : 24); i++) {
      const next = point(
        p.x + (Math.sin(yaw) * i) / 4,
        p.z - (Math.cos(yaw) * i) / 4,
        p.f,
      )
      if (solid(next, true)) break
      if (!solid(next)) q = next
    }
    if (!q) return false
    Object.assign(p, q)
    this.uses--
    this.taint(12)
    return true
  }
  get concealed() {
    return (
      this.detached &&
      !this.host &&
      !this.puppet &&
      this.guards.some(
        (g) => dist(g, this.player) > 0.65 && touches(g, this.player),
      )
    )
  }
  updatePowers(dt) {
    const p = this.gunner
    if (p?.loading) {
      p.loading = Math.max(0, p.loading - dt)
      if (!p.loading) {
        const n = Math.min(6 - p.mag, p.reserve)
        p.mag += n
        p.reserve -= n
      }
    }
    if (this.clone?.until <= this.time) this.clone = null
    if (this.rogue) {
      const r = this.rogue,
        b = this.body
      if (r.f !== b.f) {
        Object.assign(r, point(b.x, b.z, b.f))
        r.born = this.time
      }
      if (this.time - r.born > 2) {
        if (dist(b, this.exit) < 2.7) {
          this.taint(-35)
          this.say('Link stabilized')
          return
        }
        r.yaw = Math.atan2(b.x - r.x, b.z - r.z)
        r.x += Math.sin(r.yaw) * dt * 2.7
        r.z += Math.cos(r.yaw) * dt * 2.7
        if (dist(r, b) < 0.68) {
          this.taint(-40)
          this.shoot(null, 0)
        }
      }
    }
  }
  get sweep() {
    return 5.7 + 2.7 * Math.sin(this.time * 0.95)
  }
  drone(f) {
    if (!this.airRaid || this.dark[f]) return null
    return f === 3
      ? point(1.3 * Math.sin(this.time), 5 + 11 * Math.cos(this.time * 0.52), 3)
      : point(11 * Math.sin(this.time * 0.58), 2, 4)
  }
  recoverCodes(manual) {
    if (!this.airRaid || this.unlocked[3]) return
    if (manual) this.deadline -= 45
    this.unlocked[3] = this.unlocked[4] = true
    this.civs.forEach((c) => (c.known = true))
    this.say(
      manual
        ? 'Relay override −45s • Survivors marked'
        : 'Codes copied • R releases • Survivors marked',
      5,
    )
    if (!this.remaining) this.outcome = 'Transmission lost'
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
    if (this.body.punch) return
    if (this.detached) {
      this.recall()
      return
    }
    if (!this.charges) return this.say('No charges left. Finish in human form.')
    this.player = { ...this.body }
    this.charges--
    this.known.clear()
    this.left = this.has('reach') ? 40 : 30
    this.scans = 5
    this.uses = this.has('focus') ? 3 : 2
    this.say('F scans • Enter a violet shadow and press R to control')
  }
  recall() {
    if (this.host) {
      this.host.loading = 0
      for (const g of this.guards) {
        g.engaged = false
        g.aim = 0
      }
      this.host.droppedAt = this.time
      this.host = null
      this.shot = null
    }
    this.release()
    this.command = null
    this.left = 0
    this.player = this.body
    this.say('Recalled • Body under your control')
  }
  localPatrol(g) {
    // A released patrol must never chase waypoints on the old floor.
    const start = point(g.x, g.z, g.f)
    for (const radius of [4, 2, 1]) {
      for (const [dx, dz] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ]) {
        const end = point(g.x + dx * radius, g.z + dz * radius, g.f)
        if (solid(end) || !clear(start, end)) continue
        g.path = [start, end]
        g.to = 1
        return
      }
    }
    g.path = [start, start]
    g.to = 0
  }
  release() {
    if (this.puppet) {
      if (this.puppet.path[0].f !== this.puppet.f) this.localPatrol(this.puppet)
      this.puppet.freeze = 3
      this.puppet.alert = 0
      this.puppet = null
      this.timer = 0
    }
  }
  scan() {
    if (this.host) return false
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
      .filter((g) => !g.dead && range(g))
      .sort((a, b) => dist(a, this.player) - dist(b, this.player))) {
      if (!this.known.has(g) && this.scans < 1) continue
      if (!this.known.has(g)) {
        this.scans--
        this.known.add(g)
      }
      g.tag = this.time + (this.has('mark') ? 90 : 60)
      tags++
    }
    this.say(tags + ' patrols marked • ' + found + ' civilians located', 2)
  }
  // Interact only with a living patrol in the same unobstructed space.
  knifeTarget() {
    if (this.detached || this.air > 0 || this.outcome || this.body.attack > 0)
      return null
    const p = this.body
    let nearest = null,
      limit = 1.55
    for (const g of this.guards) {
      const r = dist(p, g)
      if (g.dead || r < 0.025 || r > limit || !clear(p, g)) continue
      const rear =
        ((g.x - p.x) * Math.sin(g.yaw) + (g.z - p.z) * Math.cos(g.yaw)) / r
      if (rear < 0.6) continue
      nearest = g
      limit = r
    }
    return nearest
  }
  // Investigations are tied to a location, never to a moving player.
  investigate(g, position, cause, seconds) {
    if (
      g.dead ||
      g.freeze > 0 ||
      g === this.puppet ||
      g.alert > 0 ||
      g.f !== position.f
    )
      return false
    if (g.clue?.until > this.time && cause === 'Footsteps') return false
    g.clue = {
      ...point(position.x, position.z, position.f),
      cause,
      until: this.time + seconds,
      start: this.time + (cause === 'Footsteps' ? 0.7 : 0.15),
    }
    return true
  }
  noise(p, radius, cause) {
    this.pulse = { ...point(p.x, p.z, p.f), radius, cause, at: this.time }
    let count = 0
    for (const g of this.guards) {
      if (
        dist(g, p) <= radius * (g.elite === 'Tracker' ? 1.6 : 1) &&
        clear(g, p) &&
        this.investigate(g, p, cause, cause === 'Echo' ? 7 : 3.5)
      )
        count++
    }
    return count
  }
  echo() {
    if (this.host) return false
    if (!this.detached || this.puppet) {
      this.say('Detach with Q to cast an echo.')
      return false
    }
    if (!this.uses) {
      this.say('Both shadow interactions spent.')
      return false
    }
    if (solid(this.player)) {
      this.say('Move out of cover to cast an echo.')
      return false
    }
    this.uses--
    const heard = this.noise(this.player, 10, 'Echo')
    this.say(
      'Echo • ' +
        heard +
        (heard === 1 ? ' patrol investigating' : ' patrols investigating'),
      2,
    )
    return true
  }
  // Report only a fixed observation. Responders cover different approaches
  // and watch the reported location, losing the assignment when the clue expires.
  radio(g, p, cause) {
    const origin = point(p.x, p.z, p.f)
    const axis = Math.atan2(g.z - p.z, g.x - p.x)
    const assigned = [origin]
    const responders = this.guards
      .filter(
        (a) =>
          a !== g &&
          a.f === p.f &&
          !a.dead &&
          !a.engaged &&
          a.freeze <= 0 &&
          a !== this.puppet &&
          !a.alert &&
          dist(a, g) < (g.commander ? 16 : 11),
      )
      .sort((a, b) => dist(a, p) - dist(b, p))
    for (const other of responders) {
      const choices = []
      for (const offset of [Math.PI / 2, -Math.PI / 2, Math.PI, 0.8, -0.8]) {
        for (const r of [3, 4.5, 2]) {
          const q = point(
            p.x + r * Math.cos(axis + offset),
            p.z + r * Math.sin(axis + offset),
            p.f,
          )
          if (
            solid(q) ||
            !clear(q, origin) ||
            assigned.some((a) => dist(q, a) < 1.9)
          )
            continue
          const spread = Math.min(...assigned.map((a) => dist(q, a)))
          choices.push({
            q,
            cost: dist(other, q) + (clear(other, q) ? 0 : 4) - spread * 0.22,
          })
        }
      }
      const post = choices.sort((a, b) => a.cost - b.cost)[0]?.q
      if (!post || !this.investigate(other, post, cause, 8)) continue
      other.clue.watch = origin
      assigned.push(post)
      if (assigned.length === 4) break
    }
    if (assigned.length > 1) {
      this.calls++
      this.report = {
        text: cause + ' • ' + (assigned.length - 1) + ' covering approaches',
        until: this.time + 3,
      }
    }
  }
  fallenTarget(preferred = null) {
    if (
      this.detached ||
      this.body.attack > 0 ||
      this.death ||
      this.outcome ||
      this.air
    )
      return null
    return (
      this.guards
        .filter(
          (g) =>
            g.dead &&
            (!preferred || preferred === g) &&
            !g.spent &&
            this.time - g.deadAt + 1e-8 >=
              (g.weapon === 'knife' ? knifeDuration : 0.72) &&
            dist(this.body, g) < 2.6 &&
            clear(this.body, g),
        )
        .sort((a, b) => dist(a, this.body) - dist(b, this.body))[0] || null
    )
  }
  queueControl() {
    if (!this.body.attack || this.death || this.outcome) return false
    this.body.queued = !this.body.queued
    return true
  }
  recoverIntel(g, f = g.f) {
    const leader = this.guards.find((a) => a.f === f && a.commander)
    const locals = this.civs.filter((c) => c.f === f)
    for (const c of locals) c.known = true
    if (this.airRaid) this.recoverCodes(false)
    if (this.lockdown && !this.unlocked[f]) this.unlock(false)
    this.access.add(f)
    const record = {
      name: callSigns[g.serial],
      fragment: fragments[g.serial],
      f,
      code:
        1000 +
        (((f + 2) * 1327 + (this.airRaid ? 321 : this.lockdown ? 762 : 191)) %
          9000),
      leader: leader ? callSigns[leader.serial] : 'Unknown',
      people: locals.map((c) => c.name).join(' · '),
      route: passages[f][0].name,
    }
    this.intel.unshift(record)
    // The patrol roster is temporary. The commander and hatch locations persist.
    for (const a of this.guards)
      if (a.f === f && !a.dead) a.tag = Math.max(a.tag, this.time + 15)
    this.say(record.name + ' • ' + record.route + ' unlocked • M for intel', 4)
  }
  passage() {
    const p = this.actor
    if (
      (this.detached && !this.puppet && !this.host) ||
      this.air ||
      p.attack ||
      p.punch ||
      !this.access.has(p.f)
    )
      return null
    return passages[p.f].find((a) => dist(a, p) < 1.45 && clear(a, p)) || null
  }
  controlFallen(preferred = null) {
    if (this.body.punch) return false
    if (this.host) {
      this.recall()
      return true
    }
    const g = this.fallenTarget(preferred)
    if (!g) {
      this.say('Stand beside a fallen guard in human form.')
      return false
    }
    g.spent = true
    this.player = this.host = g
    this.left = 60
    this.shot = null
    this.command = null
    g.mag ??= 6
    g.reserve ??= 6
    this.recoverIntel(g)
    this.taint(32)
    return true
  }
  // Prefer the patrol closest to firing, then the nearest visible target.
  focusTarget() {
    if (!this.gunner) return null
    const p = this.gunner
    return (
      this.guards
        .filter((g) => !g.dead && dist(p, g) <= 24 && clear(p, g))
        .sort(
          (a, b) => (b.aim || 0) - (a.aim || 0) || dist(a, p) - dist(b, p),
        )[0] || null
    )
  }
  aimTarget(yaw) {
    if (!this.gunner) return null
    const p = this.gunner
    let best = null,
      score = Infinity
    for (const g of this.guards) {
      if (g.dead || g.f !== p.f || !clear(p, g)) continue
      const d = dist(p, g)
      const off = Math.abs(
        Math.atan2(
          Math.sin(Math.atan2(g.x - p.x, p.z - g.z) - yaw),
          Math.cos(Math.atan2(g.x - p.x, p.z - g.z) - yaw),
        ),
      )
      if (d <= 24 && off < 0.18 && off + 0.004 * d < score) {
        best = g
        score = off + 0.004 * d
      }
    }
    return best
  }
  get gunner() {
    return this.host || (!this.detached && this.armed ? this.body : null)
  }
  loot() {
    const g = this.fallenTarget()
    if (!g || g.looted) return this.say('Stand near an unused fallen guard')
    g.spent = g.looted = true
    this.armed = true
    this.body.mag ??= 6
    this.body.reserve = Math.min(
      30,
      (this.body.reserve || 0) + (this.has('supply') ? 12 : 6),
    )
    this.say('Pistol taken • J fire • R reload')
  }
  reload() {
    const p = this.gunner
    if (!p || p.loading || !p.reserve || p.mag >= 6) return false
    p.loading = this.has('quick') ? 0.72 : 1.4
    return true
  }
  fire(yaw) {
    if (
      !this.gunner ||
      this.counter ||
      this.body.attack ||
      this.body.punch ||
      this.gunner.loading ||
      this.death ||
      this.outcome ||
      (this.shot && this.time - this.shot.time < 0.32)
    )
      return false
    const p = this.gunner,
      target = this.aimTarget(yaw)
    if (!p.mag) {
      this.say(p.reserve ? 'Empty • R reload' : 'Out of ammunition')
      return false
    }
    p.mag--
    let hit = target
    if (!hit) {
      hit = point(p.x, p.z, p.f)
      for (let i = 1; i <= 96; i++) {
        const candidate = point(
          p.x + Math.sin(yaw) * i * 0.25,
          p.z - Math.cos(yaw) * i * 0.25,
          p.f,
        )
        if (solid(candidate, false, 0.03)) break
        hit = candidate
      }
    }
    p.yaw = Math.atan2(hit.x - p.x, hit.z - p.z)
    this.shot = { shooter: p, time: this.time, hit }
    if (target?.armor) {
      target.armor--
      this.say(target.armor ? 'Plate broken' : 'Warden exposed')
    } else if (target) {
      this.defeat(target, 'pistol')
      this.say('Patrol down', 1)
    }
    this.noise(p, 14, 'Gunshot')
    if (!this.host) {
      const witness = this.guards.find(
        (a) =>
          a.clue?.cause === 'Gunshot' &&
          a.f === p.f &&
          !a.dead &&
          a.freeze <= 0 &&
          dist(a, p) <= 14 &&
          clear(a, p),
      )
      if (witness) this.radio(witness, p, 'Gunshot')
      return true
    }
    // Only patrols that can identify the shooter return fire. Witnesses
    // with sight of just the victim investigate the impact instead.
    for (const g of this.guards) {
      if (g.dead || g.freeze > 0 || g.f !== p.f) continue
      const witness = target && dist(g, target) <= 12 && clear(g, target)
      const bearing = Math.atan2(p.x - g.x, p.z - g.z)
      const noticed =
        dist(g, p) <= 14 || witness || Math.cos(bearing - g.yaw) > 0.65
      if (noticed && dist(g, p) <= 24 && clear(g, p)) {
        if (g.commander && !g.engaged) this.callFlank(g, p)
        g.engaged = true
        this.investigate(g, p, 'Gunshot', 6)
      } else if (witness && !g.engaged)
        this.investigate(g, target, 'Patrol down', 6)
    }
    return true
  }
  // A commander can send hidden reserves toward the last sighting. Split
  // responders onto opposite sides and prefer positions shielded by cover.
  callFlank(leader, source) {
    let sent = 0
    for (const a of this.guards) {
      if (
        a.dead ||
        a.freeze > 0 ||
        a.engaged ||
        a.f !== source.f ||
        dist(a, leader) > 16 ||
        clear(a, source)
      )
        continue
      const angle = Math.atan2(leader.z - source.z, leader.x - source.x)
      const side = sent % 2 === 0 ? 1 : -1
      const candidates = []
      for (const r of [3, 5, 7])
        for (const offset of [1.57, 1, 2]) {
          const q = point(
            source.x + r * Math.cos(angle + side * offset),
            source.z + r * Math.sin(angle + side * offset),
            source.f,
          )
          if (!solid(q)) candidates.push(q)
        }
      const end =
        candidates.find((q) => !clear(q, source) && clear(a, q)) ||
        candidates[0] ||
        source
      if (!this.investigate(a, end, 'Flanking', 10)) continue
      a.engaged = true
      sent++
      if (sent === 2) break
    }
    if (sent) {
      this.calls++
      this.report = {
        text: 'Commander called ' + sent + ' to flank',
        until: this.time + 5,
      }
    }
  }
  returnFire(g, dt) {
    const p = this.host
    if (!p || !g.engaged || dist(g, p) > 24 || !clear(g, p)) {
      g.aim = 0
      return false
    }
    g.yaw = Math.atan2(p.x - g.x, p.z - g.z)
    g.sees = false
    g.aim = (g.aim || 0) + dt
    g.clue = {
      ...point(p.x, p.z, p.f),
      cause: 'Gunshot',
      start: this.time,
      until: this.time + 5,
    }
    if (g.aim >= aimDelay - 1e-8) {
      this.recall()
      this.counter = { shooter: g, hit: p, age: 0 }
      this.walking = false
      this.say('Controlled guard down • Back in your body', 2.4)
    }
    return true
  }
  defeat(g, weapon) {
    g.aim = 0
    g.engaged = false
    g.clue = null
    g.dead = true
    g.weapon = weapon
    g.deadAt = this.time
    g.sees = false
    g.alert = g.tag = 0
  }
  respawn() {
    if (!this.restartDue || !this.lives) return false
    this.death = null
    this.armed = false
    this.body = this.player = { ...spawn(), f: this.exit.f, yaw: Math.PI }
    this.heat = this.air = this.alarm = 0
    this.trail = []
    this.shot = this.pulse = this.report = null
    this.invulnerable = 3
    for (const c of this.team) c.state = 'waiting'
    this.say(
      'Back at extraction • ' +
        this.lives +
        (this.lives === 1 ? ' life' : ' lives') +
        ' left',
      3,
    )
    return true
  }
  takedown() {
    if (this.body.punch) return false
    const g = this.knifeTarget()
    if (!g) {
      this.say(
        this.detached
          ? 'Recall first • Knife needs human form'
          : 'Move close behind a patrol',
        1.3,
      )
      return false
    }
    if (g.armor) {
      this.say('Armored • Disable the west link or shoot twice')
      return false
    }
    this.body.yaw = Math.atan2(g.x - this.body.x, g.z - this.body.z)
    this.body.attack = knifeDuration
    this.body.victim = g
    this.body.queued = false
    this.body.approach = dist(this.body, g) - 0.69
    g.yaw = this.body.yaw
    this.defeat(g, 'knife')
    this.noteTime = 0
    return true
  }
  possess() {
    if (this.host) return false
    if (this.puppet) {
      this.release()
      return
    }
    if (!this.detached || this.possessed)
      return this.say(this.possessed ? 'Possession spent' : 'Detach first.')
    const g = this.guards.find((g) => touches(g, this.player))
    if (!g) return this.say('Step into the violet shadow at a guard’s feet.')
    g.clue = null
    this.puppet = g
    this.timer = Math.min(10, this.left)
    this.possessed = true
    g.tag = this.time + (this.has('mark') ? 90 : 60)
    g.alert = 0
    this.say('Guard controlled • E travel or stand down • R releases.')
    this.recoverCodes(false)
    this.taint(25)
  }
  exchange() {
    if (this.host) return false
    if (!this.detached || this.puppet || this.swapped)
      return this.say('Exchange requires a free shadow.')
    if (
      solid(this.player) ||
      this.guards.some((g) => !g.dead && dist(g, this.player) < 1)
    )
      return this.say('Destination blocked.')
    if (this.team.length) return this.say('Escort active. Stay with your team.')
    Object.assign(this.body, this.player)
    this.charges = 0
    this.swapped = true
    this.recall()
    this.say('Position exchanged • Shadow energy depleted')
  }
  target() {
    const p = this.actor
    if (this.host || this.puppet) {
      return (
        sites.find(
          (o) =>
            (o.type === 'lift' || o.type === 'gate') &&
            o.f === p.f &&
            dist(o, p) < 2.15 &&
            clear(p, o),
        ) || this.passage()
      )
    }
    const hatch = this.passage()
    if (hatch) return hatch
    const opts = [
      ...sites,
      ...this.civs
        .filter((c) => c.state === 'waiting')
        .map((c) => ({ ...c, type: 'civilian', ref: c })),
      { ...this.exit, type: 'exit', name: 'Extraction' },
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
    if (this.host) return false
    if (this.city || this.finale)
      return this.say('F scans houses and rooftops while detached.')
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
    if (this.body.punch) return
    const t = this.target()
    if (this.host && !t)
      return this.say('Move closer to a lift, ladder or gate.')
    if (this.puppet && !t) {
      if (direction < 0 || this.radioUsed)
        return this.say('R to release control')
      this.radioUsed = true
      let count = 0
      for (const g of this.guards) {
        if (
          !g.dead &&
          g !== this.puppet &&
          g.f === this.puppet.f &&
          dist(g, this.puppet) < 12
        ) {
          g.alert = 0
          g.clue = null
          g.freeze = 8
          count++
        }
      }
      this.say(
        'Radio stand-down • ' +
          count +
          (count === 1
            ? ' nearby guard paused for 8s'
            : ' nearby guards paused for 8s'),
      )
      return
    }
    if (!t) return this.say('Move closer to a marker. Open the map with Tab.')
    const p = this.actor
    if (t.type === 'core') {
      if (this.detached) return this.say('Return in person to sever the link')
      this.guards[8].armor = 0
      this.guards[8].freeze = 7
      return this.say('Warden exposed • Seven seconds to strike', 4)
    }
    if (t.type === 'gate') {
      Object.assign(p, point(0, t.to > p.f ? 16 : -6, t.to))
      if (!this.detached) {
        this.trail = []
        for (const c of this.team)
          Object.assign(c, point(p.x, p.z, p.f), { steps: 0 })
      }
      return this.say(
        rooms[p.f] +
          ' • ' +
          (p.f === 8
            ? 'Sen: Cut the west link to stun the Warden.'
            : p.f === 7
              ? 'Anya: The lab is below us.'
              : p.f === 6
                ? 'Jai: I saw them take the doctor north.'
                : 'Return to the extraction square.'),
        4,
      )
    }
    if (t.type === 'passage') {
      const dest = passages[p.f][1 - t.side]
      if (this.guards.some((a) => !a.dead && dist(a, dest) < 1.3))
        return this.say('Exit blocked • Wait for the guard to move')
      Object.assign(p, point(dest.x, dest.z, dest.f))
      if (!this.detached) {
        this.trail = []
        for (const c of this.team)
          Object.assign(c, point(p.x, p.z, p.f), { steps: 0 })
      }
      this.say(t.name + ' • Passage crossed', 2)
      return
    }
    if (t.type === 'lift') {
      const next = this.city ? 7 - p.f : p.f + direction
      if (!this.city && (next < 0 || next > 2))
        return this.say(
          next < 0 ? 'Ground floor • E goes up' : 'Top floor • C goes down',
        )
      // A nearby landing can be inside a wall on the destination floor.
      if (
        solid(
          point(p.x, p.z, next),
          this.detached && !this.host && !this.puppet,
        )
      ) {
        Object.assign(p, point(t.x, t.z, next))
      } else p.f = next
      if (!this.detached) {
        this.trail = []
        this.team.forEach((c) =>
          Object.assign(c, point(p.x, p.z, p.f), { steps: 0 }),
        )
      }
      this.say(rooms[next])
      return
    }
    if (t.type === 'memory') {
      if (this.lockdown && !this.detached) return this.unlock(true)
      return this.memory()
    }
    if (t.type === 'civilian') {
      if (this.finale && t.ref.f === 8 && !this.guards[8].dead)
        return this.say('Defeat the Warden first • Link on the west side')
      t.ref.known = true
      if (this.airRaid && !this.unlocked[p.f])
        return this.say(
          'Possess a guard or override the street relay in person.',
        )
      if (!this.unlocked[p.f])
        return this.say(
          'Tracker active • Decode the violet terminal on this floor.',
        )
      if (this.detached)
        return this.say('Located ' + t.name + '. Return in person to escort.')
      t.ref.state = 'following'
      Object.assign(t.ref, point(p.x, p.z, p.f))
      t.ref.steps = 0
      this.say(
        t.name +
          ' · “' +
          rescueLines[t.name] +
          '” • Escort to green extraction.',
        4,
      )
      return
    }
    if (t.type === 'exit') {
      if (this.detached) return this.say('Recall to extract.')
      if (!this.safe)
        return this.say('Find a civilian and escort them here first.')
      return 'extract'
    }
    if (this.detached && !this.uses)
      return this.say('Both shadow interactions spent.')
    if (this.detached) this.uses--
    if (t.type === 'lights') {
      this.dark[p.f] = 25
      this.say('Blackout • Reduced guard vision for 25 s')
      if (!this.detached && p.f === 3) this.recoverCodes(true)
    }
    if (t.type === 'lure') {
      this.lures[p.f] = { ...t, until: this.time + 13 }
      this.say('Intercom active • Patrols diverted')
    }
  }
  shoot(g, angle) {
    if (this.outcome || this.death) return
    if (this.detached) this.recall()
    this.lives--
    if (g) g.yaw = angle
    this.walking = this.running = this.crouch = false
    this.body.attack = 0
    this.body.queued = false
    this.body.victim = null
    this.body.dead = true
    this.death = { shooter: g, age: 0, height: this.body.y || 0 }
    this.heat = 100
  }
  get restartDue() {
    return this.death !== null && this.death.age >= 3 - 1e-8
  }
  update(dt, dx, dz, fast, crouch, aimYaw = null) {
    if (this.counter) {
      this.counter.age += dt
      if (this.counter.age >= 0.8) {
        this.counter.hit.droppedAt = this.time - 0.8
        this.counter = null
      }
      return
    }
    if (this.death) {
      this.death.age += dt
      this.body.y = Math.max(0, this.death.height - 5 * this.death.age ** 2)
      return
    }
    if (this.outcome) return
    this.time += dt
    this.invulnerable = Math.max(0, this.invulnerable - dt)
    if (this.airRaid && !this.remaining) {
      this.outcome = 'Transmission lost'
      return
    }
    if (this.lockdown && this.remaining <= 0) {
      this.outcome = 'Lockdown'
      return
    }
    if (
      this.finale &&
      this.actor.f === 8 &&
      this.guards[8].armor &&
      !this.guards[8].dead
    ) {
      const w = this.guards[8]
      if (!this.pulseAt) this.pulseAt = this.time + 9
      if (this.time >= this.pulseAt) {
        this.pulseAt = this.time + 9
        if (this.detached && !this.concealed) {
          this.recall()
          this.say('Warden pulse • Shadow recalled')
        } else if (dist(this.body, w) < 8 && clear(this.body, w))
          this.investigate(w, this.body, 'Pulse', 4)
      }
    } else this.pulseAt = 0
    this.wardenPattern(dt)
    const punch = this.body.punch || 0
    this.body.punch = Math.max(0, punch - dt)
    if (punch > 0.18) {
      const stride = (this.body.stepIn * Math.min(dt, punch - 0.18)) / 0.18
      move(
        this.body,
        Math.sin(this.body.yaw) * stride,
        Math.cos(this.body.yaw) * stride,
      )
    }
    this.updatePowers(dt)
    if (this.death) return
    if (
      this.detached &&
      !this.host &&
      !this.puppet &&
      this.corruption >= (this.has('anchor') ? 90 : 75) &&
      this.time % 5 < 0.45 &&
      !this.concealed
    ) {
      dx = dz = 0
      this.say('Shadow resisting', 0.45)
    }
    this.noteTime -= dt
    this.ping -= dt
    this.alarm -= dt
    this.dark = this.dark.map((x) => Math.max(0, x - dt))
    if (this.detached) {
      this.left -= dt
      if (this.left < 1e-8) {
        this.recall()
        return
      }
      if (this.puppet && (this.timer -= dt) <= 0) this.release()
    }
    const a = this.actor,
      b = this.body
    if (b.attack > 0) {
      const before = b.attack
      b.attack = Math.max(0, before - dt)
      const stride =
        b.approach * (stepProgress(b.attack) - stepProgress(before))
      const gap = dist(b, b.victim) || 1
      move(
        b,
        ((b.victim.x - b.x) * stride) / gap,
        ((b.victim.z - b.z) * stride) / gap,
      )
      if (!b.attack) {
        const victim = b.victim
        b.victim = null
        if (b.queued) {
          b.queued = false
          this.controlFallen(victim)
          return
        }
      }
    }
    this.air = Math.max(0, this.air - dt)
    b.y = 8 * this.air * (0.68 - this.air)
    this.crouch = crouch && !this.detached
    const controlled = this.host || this.puppet
    const speed = controlled
      ? fast
        ? 6.2
        : 4.3
      : this.detached
        ? 6.6
        : crouch
          ? 2.15
          : fast
            ? 6.2
            : 3.95
    const len = Math.hypot(dx, dz)
    this.walking = len > 0.1 && !b.attack && !b.punch
    const firing = this.host && this.shot && this.time - this.shot.time < 0.18
    const aiming = controlled && aimYaw != null
    if (aiming && !firing) a.yaw = Math.PI - aimYaw
    const oldX = b.x,
      oldZ = b.z
    if (this.walking) {
      if (!aiming && !firing) a.yaw = Math.atan2(dx, dz)
      const stride = (dt * speed * (controlled ? Math.min(1, len) : 1)) / len
      const beforeX = a.x,
        beforeZ = a.z
      move(
        a,
        dx * stride,
        dz * stride,
        this.detached && !this.puppet && !this.host,
      )
      if (controlled) this.walking = a.x !== beforeX || a.z !== beforeZ
    }
    this.running =
      !this.detached &&
      fast &&
      !crouch &&
      !this.air &&
      (oldX !== b.x || oldZ !== b.z)
    if (this.running && this.time >= this.nextStep) {
      this.noise(b, this.has('silence') ? 2 : 4, 'Footsteps')
      this.nextStep = this.time + 0.52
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
      if (dist(b, this.exit) < 2.7 && this.team.length) {
        this.taint((this.has('rescue') ? -30 : -18) * this.team.length)
        this.checkpoint++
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
    this.walkers.forEach((w, i) => {
      const u = this.time * 0.38 + i * 2
      if (i === 0) w.z = 2 + 10 * Math.sin(u)
      else w.x = (i === 1 ? -9 : 9) + 5 * Math.sin(u)
      w.yaw = (i === 0 ? 0 : Math.PI / 2) + (Math.cos(u) < 0 ? Math.PI : 0)
    })
    const sheltered =
      this.invulnerable > 0 ||
      ((this.city || this.finale) &&
        b.f === this.exit.f &&
        Math.abs(b.x) <= 2.5 &&
        Math.abs(b.z - 21) <= 2.5)
    const drone = this.drone(b.f)
    const illuminated = drone && !sheltered && dist(b, drone) < 2.4
    let exposure = illuminated ? 39 : hit ? 50 : 0
    if (this.invulnerable > 0) exposure = 0
    if (hit) this.alarm = 4
    for (const g of this.guards) {
      if (g.dead) continue
      g.freeze -= dt
      if (g.stagger > 0) g.stagger = Math.max(0, g.stagger - dt)
      if (g === this.puppet || g.freeze > 0) {
        g.sees = false
        g.aim = 0
        continue
      }
      if (this.returnFire(g, dt)) {
        if (this.counter) return
        continue
      }
      const d = dist(b, g),
        angle = Math.atan2(b.x - g.x, b.z - g.z)
      const range =
        (this.dark[g.f] ? (this.lockdown || this.city ? 2.4 : 4) : 8.5) *
        (this.crouch ? 0.62 : 1) *
        (g.elite === 'Marksman' ? 1.32 : 1)
      g.sees =
        !sheltered &&
        d < range &&
        ((!this.lethal && d < (this.crouch ? 0.38 : 0.83)) ||
          Math.cos(angle - g.yaw) > (g.elite === 'Marksman' ? 0.86 : 0.65)) &&
        clear(g, b)
      if (g.sees && this.lethal && !this.outcome) {
        this.shoot(g, angle)
        return
      }
      if (g.clue?.until <= this.time) g.clue = null
      if (!g.sees && !g.alert) {
        const fallen = this.guards.find(
          (o) =>
            o.dead &&
            o !== this.host &&
            !o.reported &&
            this.time - o.deadAt > 0.9 &&
            dist(o, g) < range &&
            Math.cos(Math.atan2(o.x - g.x, o.z - g.z) - g.yaw) > 0.65 &&
            clear(g, o),
        )
        if (fallen) {
          fallen.reported = true
          this.discoveries++
          this.investigate(g, fallen, 'Body found', 8)
          this.radio(g, fallen, 'Body found')
          this.say('Body found • Patrols searching', 2)
        }
      }
      if (g.sees) {
        g.clue = null
        g.sighting = (g.sighting || 0) + dt
        if (g.sighting >= 0.8 && !g.called) {
          g.called = true
          this.radio(g, b, 'Radio alert')
        }
        g.alert = 3
        g.last = { ...b }
        exposure += d < 2 ? 48 : 27
        this.alarm = 4
      } else {
        g.sighting = 0
        g.alert = Math.max(0, g.alert - dt)
        if (!g.alert) g.called = false
      }
      const l = this.lures[g.f]
      const hunt =
        (g.hunter || this.corruption >= 50) &&
        !this.concealed &&
        !this.host &&
        this.detached &&
        !this.puppet &&
        !this.dark[g.f] &&
        dist(g, this.player) < 6 &&
        clear(g, this.player)
      if (hunt && dist(g, this.player) < 0.65) {
        this.recall()
        this.say('Hunter broke the link • Shadow recalled')
        continue
      }
      let goal = hunt
        ? this.player
        : g.alert > 0
          ? g.last
          : l && l.until > this.time
            ? l
            : g.clue && g.clue.start <= this.time
              ? g.clue
              : g.path[g.to]
      const investigating = goal === g.clue
      if (investigating) {
        const path = (goal.route ??= searchRoute(g, goal))
        while (path.length && dist(g, path[0]) < 0.15) path.shift()
        if (path.length) goal = path[0]
      }
      if (dist(g, goal) < (g.clue?.route?.[0] === goal ? 0.15 : 0.35)) {
        if (goal === g.path[g.to]) g.to = 1 - g.to
        else if (investigating && g.clue.watch) {
          const watch = g.clue.watch
          g.clue.arrival ??= this.time
          g.yaw =
            Math.atan2(watch.x - g.x, watch.z - g.z) +
            0.38 * Math.sin(Math.max(0, this.time - g.clue.arrival - 1.5) * 2.2)
        } else g.yaw += dt
      } else {
        g.yaw = Math.atan2(goal.x - g.x, goal.z - g.z)
        const v =
          dt *
          (hunt
            ? 2.9
            : g.alert
              ? 2.45
              : investigating
                ? g.elite === 'Tracker' || g.clue.cause === 'Flanking'
                  ? 2.55
                  : 1.8
                : 1.08)
        move(g, Math.sin(g.yaw) * v, Math.cos(g.yaw) * v)
      }
    }
    this.heat = clamp(
      this.heat + (exposure ? Math.min(exposure, 60) : -17) * dt,
      0,
      100,
    )
    if (this.heat >= 100 && !this.outcome) this.shoot(null, 0)
  }
}
