import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { floors, sites, clear, dist, point } from './mission.js'
const pi = Math.PI
const box = new T.BoxGeometry(),
  cyl = new T.CylinderGeometry(0.5, 0.5, 1, 10),
  ball = new T.SphereGeometry(0.5, 12, 10)
const mats = new Map()
function mat(color) {
  if (!mats.has(color))
    mats.set(
      color,
      color.startsWith('!')
        ? new T.MeshBasicMaterial({ color: color.slice(1) })
        : new T.MeshStandardMaterial({
            color,
            roughness: 0.64,
            metalness: 0.19,
          }),
    )
  return mats.get(color)
}
function part(group, color, x, y, z, w, h, d, geo = box) {
  const o = new T.Mesh(geo, typeof color === 'string' ? mat(color) : color)
  o.scale.set(w, h, d)
  o.position.set(x, y, z)
  group.add(o)
  return o
}
function label(group, str, x, y, z, w, color = '#afffe4', ry = 0) {
  const c = document.createElement('canvas')
  c.width = 768
  c.height = 144
  const ctx = c.getContext('2d')
  ctx.fillStyle = color
  ctx.font = 'bold 102px monospace'
  ctx.textAlign = 'center'
  ctx.fillText(str, 384, 110, 740)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  const obj = part(
    group,
    new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
    x,
    y,
    z,
    w,
    (w * 144) / 768,
    1,
    new T.PlaneGeometry(),
  )
  obj.rotation.y = ry
}
function batch(root) {
  const buckets = new Map()
  for (const o of [...root.children]) {
    if (!o.isMesh || o.material.transparent || o.material.map) continue
    o.updateMatrix()
    const geo = o.geometry.clone().applyMatrix4(o.matrix)
    if (!buckets.has(o.material)) buckets.set(o.material, [])
    buckets.get(o.material).push(geo)
    root.remove(o)
  }
  for (const [material, geos] of buckets) {
    const geo = mergeGeometries(
      geos.map((g) => (g.index ? g.toNonIndexed() : g)),
    )
    root.add(new T.Mesh(geo, material))
  }
}
function groundTexture() {
  const can = document.createElement('canvas')
  can.width = can.height = 512
  const c = can.getContext('2d')
  c.fillStyle = '#66757b'
  c.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 28000; i++) {
    c.fillStyle = Math.random() < 0.5 ? '#ffffff15' : '#00000024'
    c.fillRect(
      Math.random() * 512,
      Math.random() * 512,
      Math.random() * 8,
      Math.random() * 3,
    )
  }
  c.strokeStyle = '#121821aa'
  c.lineWidth = 3
  c.strokeRect(0, 0, 512, 512)
  const tex = new T.CanvasTexture(can)
  tex.colorSpace = T.SRGBColorSpace
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(14, 14)
  tex.anisotropy = 4
  return tex
}
function human(type) {
  const root = new T.Group(),
    body = new T.Group()
  root.add(body)
  const purple = type === 'shadow',
    guard = type === 'guard',
    civil = type === 'civil'
  const coat = purple
    ? '#361368'
    : guard
      ? '#352f32'
      : civil
        ? '#a47a39'
        : '#192832'
  const armor = purple
    ? '#57229c'
    : guard
      ? '#4c4c4a'
      : civil
        ? '#b39764'
        : '#2a3c43'
  const led = purple
    ? '!#cf96ff'
    : guard
      ? '!#ff4b36'
      : civil
        ? '!#f4df85'
        : '!#94ffdb'
  const boot = purple ? '#27104c' : '#0a131d'
  part(body, coat, 0, 1.19, 0, 0.5, 0.61, 0.34, cyl)
  part(body, armor, 0, 1.32, -0.01, 0.58, 0.36, 0.38, ball)
  part(body, boot, 0, 1.03, 0, 0.52, 0.09, 0.37)
  part(body, coat, 0, 1.58, 0, 0.24, 0.25, 0.23, cyl)
  part(body, guard ? armor : coat, 0, 1.75, -0.025, 0.44, 0.5, 0.45, ball)
  part(body, civil ? '#ad866a' : boot, 0, 1.73, 0.138, 0.31, 0.32, 0.18, ball)
  if (!civil) {
    part(body, led, 0, 1.76, 0.225, 0.215, 0.033, 0.02)
    part(body, armor, 0, 1.29, -0.206, 0.39, 0.43, 0.14)
    for (let i = -1; i <= 1; i++)
      part(body, led, i * 0.073, 1.34, -0.283, 0.041, 0.11, 0.012).rotation.z =
        -0.28
    for (const s of [-1, 1]) {
      part(body, boot, s * 0.19, 1.04, -0.218, 0.11, 0.14, 0.11)
      part(body, armor, s * 0.28, 1.425, 0, 0.2, 0.19, 0.36, ball)
    }
  }
  if (!guard && !civil) {
    part(body, coat, 0, 1.755, -0.067, 0.5, 0.54, 0.49, ball)
    part(body, armor, 0, 1.55, -0.055, 0.52, 0.18, 0.48, cyl)
    part(body, led, 0, 1.531, -0.054, 0.526, 0.025, 0.485, cyl)
    part(body, coat, 0, 0.91, -0.154, 0.57, 0.54, 0.17).rotation.x = -0.22
  }
  if (guard) part(body, armor, 0, 1.87, 0.05, 0.47, 0.16, 0.49, cyl)
  const limbs = []
  for (let i = 0; i < 4; i++) {
    const leg = i < 2,
      s = i % 2 ? 1 : -1,
      o = new T.Group()
    body.add(o)
    o.position.set(s * (leg ? 0.139 : 0.328), leg ? 0.96 : 1.417, 0)
    part(
      o,
      coat,
      0,
      leg ? -0.215 : -0.159,
      0,
      leg ? 0.215 : 0.16,
      leg ? 0.435 : 0.315,
      leg ? 0.242 : 0.18,
      cyl,
    )
    part(
      o,
      armor,
      0,
      leg ? -0.45 : -0.3,
      0.03,
      leg ? 0.195 : 0.149,
      0.18,
      0.19,
      ball,
    )
    part(
      o,
      boot,
      0,
      leg ? -0.65 : -0.46,
      leg ? -0.025 : 0.06,
      leg ? 0.17 : 0.135,
      leg ? 0.39 : 0.3,
      leg ? 0.186 : 0.14,
      cyl,
    )
    part(
      o,
      boot,
      0,
      leg ? -0.88 : -0.63,
      leg ? 0.05 : 0.11,
      leg ? 0.2 : 0.128,
      leg ? 0.16 : 0.15,
      leg ? 0.352 : 0.13,
    )
    if (!leg) part(o, led, 0, -0.23, 0, 0.169, 0.04, 0.188, cyl)
    batch(o)
    limbs.push(o)
  }
  batch(body)
  const shade = part(
    root,
    new T.MeshBasicMaterial({
      color: '#010507',
      transparent: true,
      opacity: 0.58,
    }),
    0,
    0.018,
    0,
    0.92,
    0.013,
    0.58,
    cyl,
  )
  return {
    root,
    body,
    pose(p, t, moving, crouch = false) {
      root.position.set(p.x, p.y || 0, p.z)
      root.rotation.y = p.yaw || 0
      body.position.y =
        (moving
          ? Math.abs(Math.sin(t * 10)) * 0.046
          : Math.sin(t * 3) * 0.012) - (crouch ? 0.25 : 0)
      body.rotation.x = crouch ? 0.33 : 0
      limbs.forEach(
        (l, i) =>
          (l.rotation.x =
            (i < 2 ? 1 : -1) *
              (i % 2 ? 1 : -1) *
              (moving ? 0.56 * Math.sin(t * 10) : 0.06) +
            (crouch && i < 2 ? -0.48 : 0)),
      )
      shade.visible = !p.y
    },
  }
}
export class View {
  constructor() {
    this.renderer = new T.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    })
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.45))
    document.querySelector('#world').append(this.renderer.domElement)
    this.camera = new T.PerspectiveCamera(62, 1, 0.065, 140)
    this.scene = new T.Scene()
    this.scene.background = new T.Color('#142633')
    this.scene.fog = new T.FogExp2('#193341', 0.032)
    this.scene.add(new T.HemisphereLight(0xb5e5ff, 0x697c8e, 1.75))
    this.moon = new T.DirectionalLight(0x9ed7ff, 2.15)
    this.moon.position.set(-9, 18, 8)
    this.scene.add(this.moon)
    this.torch = new T.PointLight(0xbaffec, 22, 9)
    this.scene.add(this.torch)
    this.light = new T.PointLight(0xff7440, 58, 12)
    this.scene.add(this.light)
    this.beam = new T.Group()
    this.scene.add(this.beam)
    part(this.beam, '!#ff3529', 0, 0.47, 0, 9.6, 0.05, 0.05)
    part(this.beam, '!#ff6b38', 0, 0.04, 0, 9.6, 0.02, 0.085)
    const glow = new T.MeshBasicMaterial({
      color: 0xff4028,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    })
    part(this.beam, glow, 0, 0.28, 0, 9.6, 0.55, 0.12)
    const texture = groundTexture()
    this.levels = floors.map((walls, f) => {
      const g = new T.Group()
      this.scene.add(g)
      const floor = new T.MeshStandardMaterial({
        map: texture,
        color: f ? '#94aaba' : '#748692',
        roughness: 0.34,
      })
      part(g, floor, 0, -0.1, 0, 56, 0.2, 56)
      const trim = ['!#7bfacf', '!#73cbff', '!#ffad64'][f]
      for (const b of walls) {
        const { x, z, w, d } = b
        if (b.type === 'wall') {
          part(g, '#364755', x, 2, z, w, 4, d)
          for (let h of [0.12, 3.7, 1.08])
            part(
              g,
              h === 1.08 ? '#647980' : '#1a2732',
              x,
              h,
              z,
              w + 0.028,
              0.135,
              d + 0.028,
            )
          if (d > 3)
            for (let j = -d / 2 + 0.25; j < d / 2; j += 2.4)
              part(g, '#172630', x, 2, z + j, w + 0.12, 4, 0.15)
        } else if (b.type === 'van') {
          part(g, '#26333b', x, 1, z, w, 1.7, d)
          part(g, '#131f2d', x, 2, z - 0.45, w - 0.3, 1.2, d - 1.2)
          part(g, '#405264', x, 2.67, z - 0.45, w - 0.2, 0.17, d - 1)
          for (let i of [-1, 1]) {
            part(g, '!#ff7443', x + i, 1.4, z + d * 0.5, 0.58, 0.16, 0.06)
            for (let k of [-1, 1])
              part(
                g,
                '#0a1118',
                x + 1.5 * i,
                0.55,
                z + 1.55 * k,
                1.15,
                0.38,
                1.15,
                cyl,
              ).rotation.z = pi / 2
          }
        } else {
          part(g, '#41545c', x, 0.91, z, w, 1.82, d)
          for (let s of [-1, 1])
            part(g, '#162129', x + s * w * 0.34, 0.93, z, 0.12, 1.9, d + 0.04)
          for (let h of [0.1, 1.65])
            part(g, '#1d2b30', x, h, z, w + 0.06, 0.11, d + 0.08)
          part(g, '#b39355', x, 1.42, z, w + 0.08, 0.1, d + 0.08)
        }
      }
      for (let x of [-10.8, 0, 10.8]) {
        part(g, '#152530', x, 4, -0.1, 0.15, 0.25, 22)
        for (let z of [-7, 0, 7]) {
          part(g, '#111d26', x, 3.87, z, 3, 0.13, 0.48)
          part(g, trim, x, 3.785, z, 2.85, 0.04, 0.35)
          for (let i = 0; i < 7; i++)
            part(g, '#56696d', x, -0.002, z + i * 0.22, 2.8, 0.01, 0.035)
        }
      }
      for (let x of [-14, -8, 8, 14]) {
        for (let i = 0; i < 4; i++)
          part(
            g,
            i % 2 ? trim : '#40606f',
            x + i * 0.45,
            2.45,
            -10.71,
            0.3,
            1.46,
            0.08,
          )
      }
      label(
        g,
        '0' + (f + 1) + ' / ' + ['INTAKE', 'LAB', 'ARCHIVE'][f],
        0,
        2.75,
        -10.68,
        6,
      )
      for (let x of [-4.1, 4.1, -6.1, 6.1])
        for (let z of [-6, 6]) part(g, trim, x, 0.015, z, 0.05, 0.02, 2.5)
      for (const s of sites.filter((s) => s.f === f)) {
        const color = {
          lift: '!#7befef',
          memory: '!#c988ff',
          lure: '!#ffd576',
          lights: '!#ffb55f',
        }[s.type]
        part(
          g,
          color,
          s.x,
          0.028,
          s.z,
          s.type === 'lift' ? 2 : 0.78,
          0.04,
          s.type === 'lift' ? 2 : 0.78,
          cyl,
        )
        part(
          g,
          '#112531',
          s.x,
          0.055,
          s.z,
          s.type === 'lift' ? 1.8 : 0.63,
          0.04,
          s.type === 'lift' ? 1.8 : 0.63,
          cyl,
        )
        if (s.type === 'lift') {
          for (const sign of [-1, 1])
            part(g, color, s.x + sign * 0.99, 1.47, s.z, 0.075, 2.95, 0.075)
          part(g, color, s.x, 2.94, s.z, 2.05, 0.09, 0.08)
          label(g, 'LIFT', s.x, 2.6, s.z, 1.6)
        } else {
          part(g, '#233841', s.x, 0.63, s.z, 0.38, 1.24, 0.38)
          part(g, color, s.x, 1.22, s.z, 0.45, 0.13, 0.45)
          part(g, color, s.x, 1.6, s.z, 0.19, 0.19, 0.19).rotation.z = 0.78
        }
      }
      if (f === 0) this.exterior(g)
      else part(g, '#23343c', 0, 4.2, 0, 33, 0.25, 23)
      batch(g)
      return g
    })
    this.human = human('player')
    this.spirit = human('shadow')
    this.guards = Array.from({ length: 9 }, () => human('guard'))
    this.civs = Array.from({ length: 3 }, () => human('civil'))
    for (const a of [this.human, this.spirit, ...this.guards, ...this.civs])
      this.scene.add(a.root)
    this.ring = part(
      this.scene,
      '!#dda7ff',
      0,
      0.08,
      0,
      1,
      1,
      1,
      new T.RingGeometry(0.98, 1, 60),
    )
    this.ring.rotation.x = -pi / 2
    const geo = new T.BufferGeometry(),
      rain = []
    for (let i = 0; i < 1400; i++) {
      const x = Math.random() * 46 - 23,
        y = Math.random() * 18,
        z = Math.random() * 16 + 10
      rain.push(x, y, z, x + 0.03, y - 0.27, z)
    }
    geo.setAttribute('position', new T.Float32BufferAttribute(rain, 3))
    this.rain = new T.LineSegments(
      geo,
      new T.LineBasicMaterial({
        color: 0xa4dfea,
        transparent: true,
        opacity: 0.25,
      }),
    )
    this.scene.add(this.rain)
    addEventListener('resize', () => this.resize())
    this.resize()
  }
  exterior(g) {
    for (let x of [-14, -5.5, 5.5, 14]) {
      const w = Math.abs(x) > 10 ? 4.2 : 8.2
      part(g, '#2b3b46', x, 6.8, 11, w, 7, 0.55)
      for (let z of [3.55, 7.15, 10.25])
        part(g, '#14232e', x, z, 11, w + 0.1, 0.23, 1.2)
    }
    part(g, '#1a2b39', 0, 7.06, 11, 32, 6.9, 0.55)
    for (let x = -15; x < 16; x += 1.25) {
      for (let y of [5.15, 8.63]) {
        part(g, '#101f2a', x, y, 11.31, 1.14, 2, 0.1)
        part(
          g,
          Math.random() < 0.38 ? '!#92e7db' : '#224153',
          x,
          y,
          11.39,
          1,
          1.45,
          0.06,
        )
        part(g, '#122532', x, y, 11.45, 1.1, 0.1, 0.05)
      }
    }
    part(g, '#101c22', 0, 4.77, 11.6, 10.9, 2.05, 0.28)
    label(g, 'BLACKSITE 09', 0, 4.87, 11.78, 9.4)
    for (const x of [-10.8, 0, 10.8]) {
      part(g, '#14232e', x, 3.48, 11.77, 4, 0.25, 2.6)
      part(g, '!#88ffdf', x, 3.31, 12.75, 3.5, 0.08, 0.14)
      for (let i of [-1, 1])
        part(g, '!#a6ffde', x + i * 1.42, 1.57, 11.5, 0.07, 3.14, 0.07)
    }
    for (let i = 0; i < 50; i++) {
      const x = Math.random() * 100 - 50,
        z = -13 - Math.random() * 32,
        h = 6 + Math.random() * 27
      part(g, '#152534', x, h * 0.5, z, 6, h, 7)
      for (let j = 0; j < 22; j++)
        part(
          g,
          Math.random() < 0.5 ? '!#91aab6' : '!#c7976b',
          x + Math.random() * 5 - 2.5,
          Math.floor((Math.random() * h) / 2) * 2,
          z + 3.52,
          0.65,
          0.45,
          0.06,
        )
    }
    for (let x of [-18, 18]) {
      part(g, '#16202b', x, 5, 2, 4, 10, 24)
      for (let j = -10; j <= 14; j += 4)
        part(g, '#2f404c', x, 4, j, 4.4, 8, 0.4)
    }
    for (let x of [-8, 8, -18, 18]) {
      part(g, '#1a2835', x, 3.2, 15, 0.14, 6.4, 0.14, cyl)
      part(g, '#162029', x, 6.4, 15, 1.6, 0.15, 0.5)
      part(g, '!#ffc083', x, 6.29, 15, 1.3, 0.06, 0.4)
    }
    for (let x of [-2.7, 2.7]) {
      for (let z = 11; z < 25; z += 1.9)
        part(g, '#e3c185', x, 0.018, z, 0.12, 0.015, 1)
    }
    for (let j = 0; j < 90; j++) {
      const z = 12 + Math.random() * 12
      part(
        g,
        Math.random() < 0.5 ? '#417379' : '#305768',
        Math.random() * 28 - 14,
        0.017,
        z,
        0.03 + Math.random() * 0.27,
        0.011,
        Math.random() * 1.7,
      )
    }
    for (let sign of [-1, 1]) {
      part(g, '!#78ffaf', sign * 2.5, 0.035, 21, 0.06, 0.028, 5)
      part(g, '!#78ffaf', 0, 0.035, 21 + sign * 2.5, 5, 0.028, 0.06)
    }
    for (let i = 0; i < 4; i++) {
      const x = -13 + i * 8
      part(g, '#19252a', x, 11.6, 10, 0.09, 2.7, 0.09)
      part(g, '!#ff4c49', x, 13, 10, 0.15, 0.15, 0.15)
    }
  }
  resize() {
    this.camera.aspect = innerWidth / innerHeight
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(innerWidth, innerHeight)
  }
  draw(m, t, yaw, pitch, menu) {
    const p = m.actor,
      f = p.f,
      s = m.detached,
      c = this.camera
    this.levels.forEach((v, i) => (v.visible = f === i))
    this.rain.visible = f === 0
    this.rain.position.y = -((t * 7) % 9)
    this.light.position.set(f ? 7 : -7, 3.6, f ? -6 : 16)
    this.torch.position.set(p.x, 2.85, p.z + 1)
    this.torch.color.set(s ? 0xbd86ff : 0xb3fff3)
    this.moon.intensity = s ? 1.15 : m.dark[f] > 0 ? 0.33 : 2.1
    this.scene.fog.color.set(s ? '#463462' : m.lockdown ? '#592731' : '#193341')
    this.scene.background.set(m.lockdown ? '#48202b' : '#142633')
    this.moon.color.set(m.lockdown ? 0xff8866 : 0x9ed7ff)
    this.beam.visible = m.lockdown && !m.dark[f]
    this.beam.position.z = m.sweep
    this.human.root.visible = m.body.f === f
    this.human.pose(m.body, t, (!s && m.walking) || !!m.command, s || m.crouch)
    this.spirit.root.visible = s && !m.puppet
    this.spirit.pose(m.player, t, m.walking)
    this.guards.forEach((o, i) => {
      const a = m.guards[i]
      o.root.visible = a.f === f
      o.pose(a, t + i, a.freeze <= 0 && (!a.sees || dist(a, m.body) > 1))
    })
    this.civs.forEach((o, i) => {
      const a = m.civs[i]
      o.root.visible = a.f === f && a.state !== 'safe'
      o.pose(a, t, a.state === 'following' && m.walking, a.state === 'waiting')
    })
    this.ring.visible = m.ping > 0
    this.ring.position.set(p.x, 0.11, p.z)
    this.ring.scale.setScalar(12 * (1 - Math.min(1, m.ping)) + 0.4)
    if (menu) {
      const mobile = c.aspect < 1
      this.human.pose({ x: 2.3, z: 18.4, yaw: 2.63 }, t, false)
      c.position.set(4.65 + 0.15 * Math.sin(t * 0.33), 1.38, 20.6)
      c.lookAt(mobile ? 1.65 : -1.7, mobile ? 1.9 : 1.72, 16)
    } else {
      const target = new T.Vector3(p.x, 1.42 + (p.y || 0), p.z)
      let reach = 4.2
      for (let r = 0.25; r <= 4.2; r += 0.16) {
        const x = p.x - Math.sin(yaw) * r,
          z = p.z + Math.cos(yaw) * r
        if (
          floors[f].some(
            (b) =>
              Math.abs(x - b.x) < b.w / 2 + 0.21 &&
              Math.abs(z - b.z) < b.d / 2 + 0.21 &&
              !(s && b.type === 'crate'),
          )
        ) {
          reach = Math.max(0.28, r - 0.19)
          break
        }
      }
      c.position.set(
        p.x - Math.sin(yaw) * reach,
        target.y + Math.sin(pitch) * reach,
        p.z + Math.cos(yaw) * reach,
      )
      c.lookAt(target)
      c.translateX(Math.min(0.35, reach * 0.13))
      c.lookAt(
        target.x + Math.sin(yaw) * 1.4,
        target.y + 0.17,
        target.z - Math.cos(yaw) * 1.4,
      )
      if (reach < 1)
        (m.puppet
          ? this.guards[m.guards.indexOf(p)]
          : s
            ? this.spirit
            : this.human
        ).root.visible = false
    }
    this.renderer.render(this.scene, c)
  }
  project(p, y = 2.3) {
    const a = new T.Vector3(p.x, y, p.z).project(this.camera)
    if (a.z > 1 || a.z < -1 || Math.abs(a.x) > 1 || Math.abs(a.y) > 1)
      return null
    return [((1 + a.x) * innerWidth) / 2, ((1 - a.y) * innerHeight) / 2]
  }
}
