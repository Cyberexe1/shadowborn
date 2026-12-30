import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { garment, quads } from './uniform.js'
import { drawCut, reaction, cutTime } from './capture.js'
import { headPoints, headQuads } from './portrait.js'
import { jab } from './strike.js'
import { bendLeg, footCycle } from './motion'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import {
  floors,
  passages,
  knifeDuration,
  knifeContact,
  sites,
  clear,
  dist,
  point,
  homes,
  shadowEnd,
  touches,
} from './mission.js'
const pi = Math.PI
const box = new T.BoxGeometry(),
  cyl = new T.CylinderGeometry(0.5, 0.5, 1, 10),
  ball = new T.SphereGeometry(0.5, 10, 7)
const padded = new RoundedBoxGeometry(1, 1, 1, 1, 0.16)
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
  if (group.isBone && geo === box && Math.min(w, h, d) > 0.025) geo = padded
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
const clothMaterial = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.72,
  metalness: 0.08,
})
function batch(root) {
  const buckets = new Map()
  for (const o of [...root.children]) {
    if (!o.isMesh || o.material.transparent || o.material.map) continue
    o.updateMatrix()
    const geo = o.geometry.clone().applyMatrix4(o.matrix)
    let material = o.material
    if (material.isMeshStandardMaterial && !material.vertexColors) {
      const count = geo.attributes.position.count,
        colors = new Float32Array(count * 3)
      for (let i = 0; i < count; i++) material.color.toArray(colors, 3 * i)
      geo.setAttribute('color', new T.BufferAttribute(colors, 3))
      material = clothMaterial
    }
    if (!buckets.has(material)) buckets.set(material, [])
    buckets.get(material).push(geo)
    root.remove(o)
  }
  for (const [material, geos] of buckets) {
    for (const g of geos)
      if (!g.index)
        g.setIndex(
          Array.from({ length: g.attributes.position.count }, (_, i) => i),
        )
    const geo = mergeGeometries(geos)
    root.add(new T.Mesh(geo, material))
  }
}
function groundTexture(forest = false) {
  const can = document.createElement('canvas')
  can.width = can.height = 512
  const c = can.getContext('2d')
  c.fillStyle = forest ? '#909675' : '#66757b'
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
  if (!forest) c.strokeRect(0, 0, 512, 512)
  else {
    // Wrap the leaf layer across tile boundaries.
    const leaves = ['#50452988', '#ccac5d99', '#38442788', '#d3c97d88']
    for (let j = 0; j < 2400; j++) {
      const x = Math.random() * 512,
        y = Math.random() * 512,
        angle = Math.random() * Math.PI
      c.fillStyle = leaves[j % 4]
      for (const dx of [0, x < 256 ? 512 : -512])
        for (const dy of [0, y < 256 ? 512 : -512]) {
          if (
            (dx && Math.min(x, 512 - x) > 8) ||
            (dy && Math.min(y, 512 - y) > 8)
          )
            continue
          c.beginPath()
          c.ellipse(
            x + dx,
            y + dy,
            2 + (j % 6),
            1 + (j % 2),
            angle,
            0,
            2 * Math.PI,
          )
          c.fill()
        }
    }
  }
  const tex = new T.CanvasTexture(can)
  tex.colorSpace = T.SRGBColorSpace
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.repeat.set(14, 14)
  tex.anisotropy = 4
  return tex
}
// Elliptical sections allow a fitted silhouette with separate joints and clothing.
function profile(parent, color, rows) {
  const pos = [],
    uv = [],
    index = [],
    n = parent.position.y === 1.5 ? 32 : 18
  rows.forEach(([y, w, d, z = 0], i) => {
    for (let j = 0; j < n; j++) {
      const a = (j * 2 * pi) / n
      pos.push(Math.sin(a) * w, y, z + Math.cos(a) * d)
      uv.push(j / n, i / rows.length)
      const k = i * n + j,
        l = i * n + ((j + 1) % n)
      if (i) index.push(k - n, l - n, k, k, l - n, l)
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return part(parent, color, 0, 0, 0, 1, 1, 1, g)
}
// Project a tiled twill weave in bind space so it moves with the fabric.
function fieldMaterial(camouflage) {
  const n = 256,
    data = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4
      const u = ((x >> 3) * pi) / 16,
        v = ((y >> 3) * pi) / 16
      const patch =
        Math.cos(u * 4 + Math.sin(v * 5)) +
        Math.sin(v * 6 + Math.cos(u * 3)) +
        Math.sin((v - u) * 9) * 0.47
      const weave =
        188 + ((x + y) % 4 < 2 ? 17 : -17) + 10 * Math.sin(x * 57 + y * 19)
      const tint = camouflage
        ? patch > 0.84
          ? [0.6, 0.66, 0.69]
          : patch < -0.51
            ? [1.14, 1.19, 1.12]
            : [0.93, 0.93, 0.86]
        : [1, 1, 1]
      for (let c = 0; c < 3; c++) data[i + c] = weave * tint[c]
      data[i + 3] = 255
    }
  data.fill(255, 0, 4)
  const fabric = new T.DataTexture(data, n, n)
  fabric.wrapS = fabric.wrapT = T.RepeatWrapping
  fabric.generateMipmaps = true
  fabric.minFilter = T.LinearMipmapLinearFilter
  fabric.magFilter = T.LinearFilter
  fabric.needsUpdate = true
  const material = clothMaterial.clone()
  material.map = fabric
  return material
}
const fieldKit = fieldMaterial(true),
  plainKit = fieldMaterial(false)

function tailoredMesh(bones, slots, coat, pants) {
  const geometry = new T.BufferGeometry()
  const pos = [],
    color = [],
    uv = [],
    index = [],
    weights = [],
    faces = []
  const fabrics = [new T.Color(pants), new T.Color(coat)]
  for (let n = 0; n < garment.length; n += 7) {
    const x = garment[n] / 10000,
      y = garment[n + 1] / 10000,
      z = garment[n + 2] / 10000
    const a = garment[n + 3],
      b = garment[n + 4],
      w = garment[n + 5] / 255
    const limb = a >= 2 || b >= 2
    const fold = Math.sin(y * 110 + z * 19 + x * 9)
    const tension = limb
      ? Math.exp(-(((y - (y < 0.8 ? 0.49 : 1.06)) / 0.135) ** 2))
      : 0
    pos.push(x, y, z + fold * tension * 0.006)
    uv.push((x + 0.53 * z) * 1.9, y * 1.9)
    const shade = fabrics[garment[n + 6]]
      .clone()
      .multiplyScalar(
        1.65 + fold * tension * 0.24 + 0.065 * Math.sin(131 * x + 54 * z),
      )
    color.push(shade.r, shade.g, shade.b)
    index.push(bones.indexOf(slots[a]), bones.indexOf(slots[b]), 0, 0)
    weights.push(1 - w, w, 0, 0)
  }
  for (let n = 0; n < quads.length; n += 4) {
    const [a, b, c, d] = quads.subarray(n, n + 4)
    faces.push(a, b, c, a, c, d)
  }
  geometry.setIndex(faces)
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(index, 4))
  geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  geometry.computeVertexNormals()
  return geometry
}

function bindRig(root, body, spine, joints, coat, pants, guard) {
  root.updateMatrixWorld(true)
  const bones = [],
    parts = []
  body.traverse((n) => {
    if (n.isBone) bones.push(n)
  })
  bones.forEach((b, i) => {
    for (const mesh of [...b.children]) {
      if (!mesh.isMesh || mesh.material !== clothMaterial) continue
      const geo = mesh.geometry.applyMatrix4(mesh.matrixWorld)
      const pos = geo.attributes.position
      for (let k = 0; k < pos.count; k++) {
        geo.attributes.uv.setXY(k, 0.5 / 256, 0.5 / 256)
      }
      const index = new Uint16Array(pos.count * 4),
        weight = new Float32Array(pos.count * 4)
      const jaw = bones.indexOf(b.children.find((c) => c.name === 'jaw'))
      const parent = bones.indexOf(b.parent)
      const hinge =
        parent >= 0 && (b.position.y === -0.427 || b.position.y === -0.318)
      for (let n = 0; n < pos.count; n++) {
        const mix = hinge
          ? 0.32 *
            (1 -
              T.MathUtils.smoothstep(
                Math.abs(pos.getY(n) - b.matrixWorld.elements[13]),
                0,
                0.074,
              ))
          : 0
        index[n * 4] = i
        index[n * 4 + 1] = Math.max(0, parent)
        weight[n * 4] = 1 - mix
        weight[n * 4 + 1] = mix
        if (jaw >= 0 && pos.getZ(n) > 0.035) {
          const flex =
            (1 - T.MathUtils.smoothstep(pos.getY(n), 1.546, 1.561)) *
            T.MathUtils.smoothstep(pos.getZ(n), 0.035, 0.09)
          index[n * 4 + 1] = jaw
          weight[n * 4] = 1 - flex
          weight[n * 4 + 1] = flex
        }
      }
      geo.setAttribute('skinIndex', new T.BufferAttribute(index, 4))
      geo.setAttribute('skinWeight', new T.BufferAttribute(weight, 4))
      parts.push(geo)
      b.remove(mesh)
    }
  })
  parts.push(
    tailoredMesh(
      bones,
      [body, spine, ...joints.flatMap((j) => [j.upper, j.lower])],
      coat,
      pants,
    ),
  )
  const mesh = new T.SkinnedMesh(
    mergeGeometries(parts),
    guard ? fieldKit : plainKit,
  )
  root.add(mesh)
  mesh.bind(new T.Skeleton(bones))
  mesh.boundingSphere = new T.Sphere(new T.Vector3(0, 0.9, 0), 2.5)
}
// Bind a cropped anatomical mesh to the existing neck and head joint.
function portrait(head, skin, id, beard, shadow) {
  const g = new T.BufferGeometry(),
    triangles = [],
    colors = []
  const p = Float32Array.from(headPoints, (v) => v / 100000)
  const skinColor = new T.Color(skin),
    lip = new T.Color('#863e35'),
    stubble = new T.Color('#2a2021')
  for (let i = 0; i < p.length; i += 3) {
    const x = Math.abs(p[i]),
      y = p[i + 1],
      z = p[i + 2]
    const jaw = T.MathUtils.smoothstep(0.136 - y, 0, 0.12)
    p[i] *= 1 + jaw * [0.095, -0.055, 0.035][id % 3]
    const c = skinColor.clone()
    if (!shadow) {
      const lips = Math.exp(-(((y - 0.059) / 0.009) ** 2 + (x / 0.027) ** 4))
      const socket = Math.exp(
        -(((y - 0.133) / 0.017) ** 2 + ((x - 0.036) / 0.024) ** 2),
      )
      const blush = Math.exp(
        -(((y - 0.098) / 0.017) ** 2 + ((x - 0.051) / 0.022) ** 2),
      )
      if (z > 0.06)
        c.lerp(lip, 0.79 * lips + 0.17 * blush).multiplyScalar(
          1 - 0.47 * socket,
        )
      if (beard) {
        const chin = T.MathUtils.smoothstep(0.052 + 0.79 * x - y, 0, 0.034)
        const moustache = Math.exp(
          -(((y - 0.074 + x * 0.15) / 0.007) ** 2 + (x / 0.032) ** 4),
        )
        c.lerp(stubble, Math.max(chin * 0.81, moustache * 0.73) * (1 - lips))
      }
      c.multiplyScalar(
        (0.96 + 0.045 * Math.sin(i * 72)) *
          (0.7 + 0.3 * T.MathUtils.smoothstep(y, 0.016, 0.045)),
      )
    }
    colors.push(c.r, c.g, c.b)
  }
  for (let i = 0; i < headQuads.length; i += 4) {
    const [a, b, c, d] = headQuads.subarray(i, i + 4)
    triangles.push(a, b, c, a, c, d)
  }
  g.setIndex(triangles)
  g.setAttribute('position', new T.BufferAttribute(p, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute(
    'uv',
    new T.BufferAttribute(new Float32Array((p.length / 3) * 2), 2),
  )
  g.computeVertexNormals()
  head.add(new T.Mesh(g, clothMaterial))
}

// Map captured bone directions onto the two downward-pointing arm chains.
// Blend at both ends so the same clip can start from either weapon pose.
function strikePose(joints, spine, head, progress, clip = jab) {
  const frame = progress * (clip.length - 1),
    i = Math.min(clip.length - 2, Math.floor(frame))
  const row = clip[i].map((v, k) =>
    T.MathUtils.lerp(v, clip[i + 1][k], frame - i),
  )
  const blend = T.MathUtils.smoothstep(
    Math.min(progress, 1 - progress),
    0,
    0.23,
  )
  if (clip === drawCut) {
    spine.rotation.x += row[15] * blend * 0.43
    spine.rotation.z -= row[13] * blend * 0.32
  }
  spine.rotation.y += row[0] * blend * (clip === jab ? 1 : 0.48)
  head.rotation.y -= row[0] * blend * (clip === jab ? 0.8 : 0.38)
  for (const [arm, k] of [
    [joints[3], 1],
    [joints[2], 7],
  ]) {
    const down = new T.Vector3(0, -1, 0)
    const align = (offset) =>
      new T.Quaternion().setFromUnitVectors(
        down,
        new T.Vector3().fromArray(row, offset).normalize(),
      )
    const upper = align(k),
      lower = upper
        .clone()
        .invert()
        .multiply(align(k + 3))
    const amount =
      blend *
      (clip === drawCut
        ? k === 7
          ? 0.91
          : 0.27
        : clip === reaction
          ? 0.63
          : 1)
    arm.upper.quaternion.slerp(upper, amount)
    arm.lower.quaternion.slerp(lower, amount)
  }
}

function human(type, id = 0) {
  const root = new T.Group(),
    body = new T.Bone()
  root.add(body)
  const guard = type === 'guard',
    civil = type === 'civil',
    shadow = type === 'shadow',
    hero = type === 'player'
  const skin = shadow ? '#362159' : ['#bd7a54', '#985638', '#d79a73'][id % 3]
  const coat = shadow
    ? '#34165d'
    : guard
      ? '#463d39'
      : civil
        ? ['#c48035', '#448592', '#a8584a', '#47745d'][id % 4]
        : '#172d38'
  const trim = shadow
    ? '#5b3095'
    : guard
      ? '#272e33'
      : civil
        ? '#493842'
        : '#344958'
  const pants = shadow ? '#24133e' : civil ? '#344153' : '#1b2630'
  const leather = shadow ? '#1c1032' : '#191c22',
    hair = shadow ? '#1c1032' : id % 3 === 1 ? '#49291f' : '#211b20'
  const accent = shadow
    ? '!#d298ff'
    : guard
      ? '!#ff6653'
      : civil
        ? '#edc89a'
        : '!#72ecd1'
  const oval = (o, c, x, y, z, w, h, d) => part(o, c, x, y, z, w, h, d, ball)
  oval(body, skin, 0, 1.485, 0, 0.148, 0.195, 0.156)
  // A separate head pivot keeps the gaze independent of the shoulders.
  const head = new T.Bone()
  body.add(head)
  head.position.y = 1.5
  const mandible = new T.Bone()
  mandible.name = 'jaw'
  mandible.position.set(0, 0.093, 0.01)
  head.add(mandible)
  const face = (c, x, y, z, w, h, d) => oval(head, c, x, y, z, w, h, d)
  const lids = new T.Group()
  head.add(lids)
  lids.position.y = 0.131
  portrait(head, skin, id, hero || (guard && id % 2), shadow)
  for (const s of [-1, 1]) {
    const x = s * 0.035
    face(shadow ? accent : '#c6b7a7', x, 0.131, 0.077, 0.037, 0.036, 0.037)
    if (!shadow) {
      face('#35241c', x, 0.131, 0.095, 0.013, 0.014, 0.003)
      face('#100e10', x, 0.131, 0.096, 0.007, 0.008, 0.002)
      face('!#ffead5', x - 0.002, 0.133, 0.097, 0.002, 0.002, 0.001)
      oval(lids, skin, x, 0, 0.094, 0.035, 0.016, 0.007)
      face(hair, x, 0.149, 0.103, 0.047, 0.007, 0.009).rotation.z = s * 0.09
      face(hair, s * 0.059, 0.148, 0.096, 0.023, 0.005, 0.008).rotation.z =
        -s * 0.34
    }
    face(hair, s * 0.089, 0.157, 0.024, 0.018, 0.087, 0.05).rotation.x = 0.22
  }
  batch(lids)
  face(hair, 0, 0.167, -0.047, 0.207, 0.195, 0.166)
  face(hair, 0, 0.218, -0.006, 0.203, 0.108, 0.225)
  // Layered locks follow a side part.
  for (let i = -12; i <= 12; i++) {
    const q = i / 12
    const lock = face(
      i % 3 === 0 && !shadow ? '#302427' : hair,
      q * 0.086,
      0.231 - 0.034 * q * q + 0.005 * Math.sin(i * 1.9),
      0.041 - 0.012 * q * q,
      0.029,
      0.069,
      0.14,
    )
    lock.rotation.z = -0.63 + q * 0.17 + 0.18 * Math.sin(i * 2.77)
    lock.rotation.x = 0.24 + 0.11 * q
  }
  if (civil && id % 2 === 0) {
    face(hair, 0, 0.084, -0.095, 0.195, 0.24, 0.114)
    face(hair, 0, 0.175, -0.145, 0.123, 0.113, 0.116)
  }
  if (guard) {
    face(trim, 0, 0.218, 0, 0.23, 0.117, 0.253)
    for (const side of [-1, 1]) {
      part(
        head,
        leather,
        0.078 * side,
        0.211,
        0.083,
        0.041,
        0.044,
        0.065,
      ).rotation.y = side * 0.42
      part(
        head,
        trim,
        0.085 * side,
        0.15,
        0.057,
        0.012,
        0.088,
        0.013,
      ).rotation.x = 0.3
    }
    face(leather, 0, 0.177, 0.107, 0.202, 0.02, 0.15)
    part(head, accent, 0, 0.208, 0.126, 0.063, 0.012, 0.009)
  }
  if (guard || hero) {
    // Radio headset with ear cups, band and microphone.
    for (const side of [-1, 1]) {
      face(leather, side * 0.111, 0.112, -0.008, 0.045, 0.09, 0.079)
      face(trim, side * 0.126, 0.112, -0.008, 0.023, 0.067, 0.056)
      part(head, trim, side * 0.107, 0.176, -0.012, 0.014, 0.088, 0.029)
    }
    part(head, leather, -0.106, 0.084, 0.05, 0.009, 0.009, 0.121).rotation.y =
      0.19
    part(head, leather, -0.076, 0.084, 0.108, 0.052, 0.01, 0.014)
    face(trim, -0.047, 0.084, 0.111, 0.029, 0.019, 0.02)
  }
  const visor = new T.Group()
  if (guard && id === 8) {
    head.add(visor)
    part(visor, '#19222d', 0, 0.129, 0.098, 0.222, 0.083, 0.063)
    part(visor, '!#fa4346', 0, 0.134, 0.132, 0.188, 0.015, 0.009)
    part(visor, '#323849', 0, 0.065, 0.109, 0.107, 0.083, 0.067)
    for (const sign of [-1, 1])
      part(
        visor,
        '#100f16',
        sign * 0.061,
        0.062,
        0.125,
        0.04,
        0.052,
        0.048,
        cyl,
      )
    batch(visor)
  }
  batch(head)
  if (hero || shadow) {
    // Zipper, stitched shoulder panels, utility belt and a folded neck wrap.
    part(body, leather, 0, 1.22, 0.133, 0.022, 0.403, 0.021)
    part(body, '#9daab3', 0, 1.228, 0.146, 0.006, 0.388, 0.006)
    part(body, '#929e9d', 0, 1.364, 0.154, 0.014, 0.037, 0.012)
    for (const s of [-1, 1]) {
      const x = 0.092 * s
      part(body, trim, x, 1.245, 0.128, 0.127, 0.119, 0.032).rotation.y =
        s * 0.22
      part(body, leather, x, 1.294, 0.148, 0.124, 0.018, 0.014).rotation.y =
        s * 0.22
      part(body, '#748187', s * 0.12, 1.294, 0.15, 0.019, 0.02, 0.008)
      for (let j = 0; j < 3; j++)
        part(body, trim, s * 0.11, 1.135 - j * 0.034, -0.116, 0.12, 0.015, 0.02)
      part(
        body,
        leather,
        s * 0.136,
        1.38,
        -0.127,
        0.052,
        0.151,
        0.038,
      ).rotation.z = -s * 0.32
    }
    part(body, '#6c8188', 0, 1.01, 0.148, 0.103, 0.054, 0.023)
    part(body, leather, 0, 1.01, 0.163, 0.073, 0.028, 0.009)
    for (let j = 0; j < 3; j++) {
      const fold = oval(
        body,
        j === 1 ? coat : trim,
        0,
        1.438 + j * 0.024,
        -0.005,
        0.33 - j * 0.03,
        0.078,
        0.31 - j * 0.009,
      )
      fold.rotation.z = (j - 1) * 0.115
    }
  }
  for (const s of [-1, 1]) {
    if (!civil) {
      for (const v of [-1, 1])
        part(
          body,
          leather,
          s * 0.131,
          1.284,
          v * 0.107,
          0.047,
          0.33,
          0.041,
        ).rotation.z = -s * 0.16
      part(body, trim, s * 0.164, 1.02, 0.06, 0.092, 0.129, 0.108)
    }
  }
  if (hero || shadow) {
    profile(body, trim, [
      [1.384, 0.167, 0.146],
      [1.437, 0.192, 0.175, -0.025],
      [1.488, 0.144, 0.148, -0.019],
      [1.51, 0.094, 0.098],
    ])
    oval(body, coat, 0, 1.35, -0.146, 0.343, 0.284, 0.14)
    part(body, leather, 0, 1.226, -0.143, 0.262, 0.176, 0.084)
    for (let row = 0; row < 3; row++) {
      part(body, trim, 0, 1.161 + 0.037 * row, -0.186, 0.223, 0.019, 0.013)
      for (const side of [-1, 1])
        part(
          body,
          coat,
          side * 0.073,
          1.161 + 0.037 * row,
          -0.195,
          0.021,
          0.024,
          0.009,
        )
    }
    for (const s of [-1, 1])
      part(
        body,
        accent,
        s * 0.038,
        1.323,
        -0.217,
        0.017,
        0.11,
        0.011,
      ).rotation.z = s * -0.72
    profile(body, coat, [
      [0.81, 0.213, 0.162, -0.056],
      [0.89, 0.206, 0.159, -0.024],
      [0.99, 0.188, 0.14],
    ])
    part(body, accent, 0, 1.455, 0.151, 0.101, 0.014, 0.012)
  }
  if (guard) {
    part(body, trim, 0, 1.243, -0.122, 0.311, 0.29, 0.091)
    part(body, accent, 0, 1.29, -0.173, 0.201, 0.024, 0.012)
  }
  if (!civil) part(body, leather, 0, 1.01, 0, 0.399, 0.067, 0.287, cyl)
  if (guard || hero) {
    for (const side of [-1, 1]) {
      part(
        body,
        leather,
        side * 0.137,
        1.325,
        -0.112,
        0.047,
        0.271,
        0.045,
      ).rotation.z = side * 0.14
      part(body, trim, side * 0.137, 1.35, -0.14, 0.055, 0.035, 0.02)
      part(body, trim, side * 0.154, 1.01, -0.102, 0.095, 0.13, 0.078)
      part(body, leather, side * 0.154, 1.03, -0.144, 0.099, 0.047, 0.019)
    }
    part(body, leather, 0.149, 1.19, -0.139, 0.068, 0.157, 0.071)
    part(body, trim, 0.169, 1.38, -0.147, 0.009, 0.259, 0.009, cyl)
    for (let j = 0; j < 4; j++)
      part(body, trim, 0.148, 1.22 - j * 0.016, -0.179, 0.05, 0.006, 0.007)
  }
  const optic = new T.Group()
  if (guard) {
    head.add(optic)
    for (const side of [-1, 1]) {
      part(optic, leather, 0.046 * side, 0.137, 0.112, 0.078, 0.047, 0.055)
      part(optic, '!#efc452', 0.046 * side, 0.137, 0.142, 0.036, 0.022, 0.009)
    }
    batch(optic)
  }
  const insignia = new T.Group()
  if (guard) {
    body.add(insignia)
    for (const side of [-1, 1])
      for (let j = 0; j < 2; j++)
        part(
          insignia,
          '!#ffce66',
          side * 0.032,
          1.36 + j * 0.04,
          -0.179,
          0.075,
          0.016,
          0.014,
        ).rotation.z = -side * 0.4
    batch(insignia)
  }
  let gun, muzzle
  let blade
  const joints = []
  for (let i = 0; i < 4; i++) {
    const leg = i < 2,
      s = i % 2 ? 1 : -1,
      upper = new T.Bone(),
      lower = new T.Bone()
    body.add(upper)
    upper.add(lower)
    upper.position.set(s * (leg ? 0.096 : 0.219), leg ? 0.927 : 1.374, 0)
    lower.position.y = leg ? -0.427 : -0.318
    const cloth = leg ? pants : coat
    // Reinforced shoulder and knee panels sit above the continuous garment.
    if (!leg) {
      profile(upper, cloth, [
        [-0.335, 0.047, 0.05],
        [-0.23, 0.061, 0.063],
        [-0.14, 0.071, 0.076],
        [0.01, 0.065, 0.073],
      ])
      oval(lower, cloth, 0, 0, 0, 0.11, 0.11, 0.11)
      profile(lower, cloth, [
        [-0.275, 0.044, 0.044],
        [-0.114, 0.056, 0.06],
        [0, 0.05, 0.049],
      ])
    }
    if (!civil && leg) oval(lower, cloth, 0, 0, 0, 0.139, 0.135, 0.151)
    let ankle
    if (!civil) {
      for (let k = 0; k < 3; k++) {
        const cuff = oval(
          upper,
          cloth,
          0,
          -0.245 - k * 0.022,
          0,
          leg ? 0.17 : 0.129,
          0.038,
          leg ? 0.176 : 0.147,
        )
        cuff.rotation.z = s * (k % 2 ? -0.14 : 0.14)
      }
    }
    if (leg) {
      ankle = new T.Bone()
      lower.add(ankle)
      ankle.position.y = -0.397
      oval(ankle, leather, 0, 0, 0, 0.13, 0.163, 0.151)
      oval(ankle, leather, 0, -0.036, 0.055, 0.139, 0.119, 0.27)
      part(ankle, leather, 0, -0.082, 0.056, 0.14, 0.037, 0.255)
    } else {
      upper.rotation.z = s * 0.09
      part(upper, accent, 0, -0.168, 0, 0.151, 0.024, 0.166, cyl)
      oval(lower, civil ? skin : leather, 0, -0.311, 0.017, 0.086, 0.151, 0.103)
      oval(
        lower,
        civil ? skin : leather,
        -s * 0.036,
        -0.289,
        0.054,
        0.045,
        0.077,
        0.052,
      )
    }
    if (!civil) {
      if (leg) {
        part(upper, leather, s * 0.087, -0.19, 0, 0.047, 0.159, 0.159)
        part(upper, trim, s * 0.095, -0.141, 0, 0.053, 0.046, 0.171)
        oval(lower, leather, 0, -0.018, 0.066, 0.126, 0.178, 0.059)
        oval(lower, trim, 0, -0.018, 0.089, 0.099, 0.126, 0.03)
        for (const y of [-0.135, -0.254])
          part(lower, leather, 0, y, 0, 0.132, 0.023, 0.142, cyl)
        for (let j = 0; j < 4; j++)
          part(
            ankle,
            '#515256',
            0,
            0.045 - j * 0.019,
            0.071 + 0.011 * j,
            0.105,
            0.008,
            0.013,
          )
      } else {
        part(lower, leather, 0, -0.212, 0, 0.116, 0.065, 0.123, cyl)
        part(lower, trim, 0, -0.13, 0.038, 0.092, 0.081, 0.044)
        oval(upper, trim, 0, -0.019, 0, 0.171, 0.185, 0.198)
        for (let j = 0; j < 4; j++)
          oval(
            lower,
            leather,
            s * 0.023,
            -0.286 - j * 0.018,
            0.042,
            0.052,
            0.022,
            0.063,
          )
      }
    }
    if (hero && !leg && s === -1) {
      const knife = (blade = new T.Group())
      lower.add(knife)
      knife.position.set(-0.018, -0.314, 0.031)
      knife.rotation.z = -0.48
      knife.rotation.y = 0.52
      knife.rotation.x = -0.6
      part(knife, '#14171a', 0, 0, 0, 0.037, 0.155, 0.038, cyl)
      for (let j = 0; j < 6; j++)
        part(knife, '#505157', 0, 0.054 - j * 0.021, 0, 0.039, 0.008, 0.04, cyl)
      part(knife, '#889196', 0, -0.081, 0, 0.09, 0.015, 0.032)
      part(knife, '#849095', 0, 0.081, 0, 0.045, 0.016, 0.044, cyl)
      profile(knife, '!#b9d2de', [
        [-0.332, 0.0005, 0.0005],
        [-0.279, 0.017, 0.003],
        [-0.233, 0.027, 0.005],
        [-0.091, 0.027, 0.006],
      ])
      part(knife, '!#d9f7fa', -0.025, -0.165, 0.002, 0.003, 0.144, 0.006)
      part(knife, '#53676f', 0.006, -0.171, 0.006, 0.006, 0.127, 0.002)
      batch(knife)
    }
    if ((guard || hero) && !leg && s === -1) {
      gun = new T.Group()
      lower.add(gun)
      gun.position.set(0, -0.315, 0.02)
      part(gun, '#151b24', 0, 0, 0, 0.051, 0.164, 0.062).rotation.x = -0.15
      part(gun, '#424953', 0, 0.084, 0.095, 0.067, 0.079, 0.32)
      part(gun, '#161c24', 0, 0.045, 0.13, 0.062, 0.04, 0.199)
      part(
        gun,
        '#11171d',
        0,
        0.087,
        0.262,
        0.044,
        0.044,
        0.04,
        cyl,
      ).rotation.x = pi / 2
      part(gun, '!#ff804e', 0, 0.128, 0.2, 0.012, 0.013, 0.025)
      muzzle = new T.Group()
      muzzle.position.set(0, 0.09, 0.288)
      gun.add(muzzle)
      batch(gun)
    }
    batch(upper)
    batch(lower)
    if (ankle) batch(ankle)
    joints.push({ upper, lower, s, leg, ankle })
  }
  batch(body)
  // Pivot the torso at the waist independently from the stride.
  const spine = new T.Bone()
  spine.position.y = 0.96
  for (const child of [...body.children]) {
    if (joints.some((j) => j.leg && j.upper === child)) continue
    child.position.y -= 0.96
    spine.add(child)
  }
  body.add(spine)
  bindRig(root, body, spine, joints, coat, pants, guard)
  const shade = part(
    root,
    new T.MeshBasicMaterial({
      color: '#020508',
      transparent: true,
      opacity: 0.62,
    }),
    0,
    0.025,
    0,
    0.7,
    0.012,
    0.43,
    cyl,
  )
  let lastPose,
    phase = 0,
    gait = 0,
    duck = 0,
    run = 0,
    forward = 1,
    sideways = 0
  const cycle = {},
    angles = {}
  const inverseHip = new T.Quaternion(),
    foot = new T.Vector3()

  return {
    root,
    body,
    muzzle,
    pose(p, t, moving, crouch = false) {
      const delta = lastPose ? Math.max(0, Math.min(0.12, t - lastPose)) : 0
      lastPose = t
      const distance = Math.hypot(p.x - root.position.x, p.z - root.position.z)
      const yaw = p.yaw || 0
      const blend = 1 - Math.exp(-delta * 16)
      const same =
        distance < 1.5 &&
        !p.preview &&
        !p.dead &&
        (!p.firing || p.controlled) &&
        !p.attack &&
        !p.punch
      root.rotation.y = same
        ? root.rotation.y +
          Math.atan2(
            Math.sin(yaw - root.rotation.y),
            Math.cos(yaw - root.rotation.y),
          ) *
            blend
        : yaw
      const dx = p.x - root.position.x,
        dz = p.z - root.position.z
      root.position.set(p.x, p.y || 0, p.z)
      const speed = delta && same ? Math.min(7, distance / delta) : 0
      gait += ((moving ? Math.min(1, speed / 1.1) : 0) - gait) * blend
      duck += ((crouch ? 1 : 0) - duck) * blend
      if (p.dead || p.preview) {
        duck = run = gait = sideways = 0
        forward = 1
      }
      if (same && moving && distance > 1e-5) {
        const theta = root.rotation.y
        forward +=
          ((dx * Math.sin(theta) + dz * Math.cos(theta)) / distance - forward) *
          blend
        sideways +=
          ((dx * Math.cos(theta) - dz * Math.sin(theta)) / distance -
            sideways) *
          blend
      }
      run += (T.MathUtils.smoothstep(speed, 3.9, 6.2) - run) * blend
      const sprint = run * gait
      const stride =
        (1.43 + 0.7 * run - 0.32 * duck - 0.27 * Math.abs(sideways)) *
        (guard && speed < 2 ? 0.82 : 1)
      if (same && moving)
        phase = (phase + (distance * 2 * pi) / stride) % (2 * pi)
      const wave = Math.sin(phase) * gait,
        airborne = Math.min(1, (p.y || 0) * 3)
      body.position.y =
        0.007 * Math.sin(t * 2.7) * (1 - gait) +
        (0.029 + 0.021 * sprint) * Math.abs(wave) -
        duck * 0.225
      body.rotation.x = 0.29 * duck + 0.06 * gait + 0.14 * sprint
      body.rotation.y = 0.105 * wave
      for (const { upper, lower, s, leg } of joints) {
        const swing = s * wave
        upper.rotation.y = lower.rotation.y = lower.rotation.z = 0
        upper.rotation.x = leg
          ? -0.13 -
            0.9 * duck +
            swing * (0.47 + 0.26 * sprint) -
            airborne * (s > 0 ? 0.9 : 0.15)
          : 0.15 - swing * (0.46 + 0.18 * sprint)
        lower.rotation.x = leg
          ? 0.19 +
            1.22 * duck +
            Math.max(0, s * Math.cos(phase)) * gait * (0.76 + 0.36 * sprint) +
            airborne * 0.58
          : -0.33 - 0.43 * gait - 0.45 * sprint
      }
      // Approach, wind up, make contact, then let go and recover.
      const beat = p.attack ? knifeDuration - p.attack : 0
      const ease = (a, b, x) => T.MathUtils.smoothstep(x, a, b)
      const reach = ease(0, 0.32, beat) * (1 - ease(0.66, knifeDuration, beat))
      const wind = ease(0, 0.21, beat) * (1 - ease(0.25, 0.42, beat))
      const strike = ease(0.24, 0.4, beat) * (1 - ease(0.53, 0.82, beat))
      const pull = ease(0.4, 0.6, beat) * (1 - ease(0.64, 0.96, beat))
      const plant = ease(0, 0.17, beat) * (1 - ease(0.17, 0.34, beat))
      const recover = ease(0.44, 0.58, beat) * (1 - ease(0.58, 0.79, beat))
      if (blade) {
        blade.rotation.set(
          -0.6 - 0.95 * wind + 0.46 * strike - 0.45 * pull,
          0.52 - 0.9 * strike,
          -0.48 + 0.8 * wind + 0.55 * strike,
        )
      }
      const knife = p.weapon === 'knife' && p.droppedAt == null
      const elapsed = p.dead ? p.fall - (knife ? knifeContact : 0) : -1
      const buckle = ease(0, 0.29, elapsed) * (1 - ease(0.29, 0.65, elapsed))
      const fall = ease(0.16, 0.72, elapsed)
      head.rotation.y = hero ? 0.115 * Math.sin(t * 1.32) : 0.06 * Math.sin(t)
      head.rotation.x =
        -body.rotation.x * 0.65 + 0.025 * Math.sin(t * 1.7) + strike * 0.24
      body.rotation.x += 0.045 * reach + 0.04 * strike - 0.16 * buckle
      body.rotation.y +=
        -0.34 * wind + 0.25 * strike - 0.12 * pull + 0.37 * buckle
      body.position.z = 0.035 * strike + 0.13 * buckle
      const impact = Math.sin(fall * pi)
      body.rotation.z = fall * fall * (3 - 2 * fall) * 1.53 + 0.035 * wave
      body.rotation.x += 0.32 * impact
      body.position.y -= 0.18 * impact + 0.21 * buckle + 0.055 * reach
      if (hero) {
        gun.visible = !!p.armed && !p.attack && !p.punch
        blade.visible = !gun.visible && !p.punch
      }
      if (guard || gun?.visible) {
        const arm = joints[2]
        const kick = p.firing ? Math.max(0, 1 - p.shotAge * 4) : 0
        arm.upper.rotation.x =
          (p.firing ? -1.32 : -0.48 - 0.12 * wave) - kick * 0.22 + fall * 0.92
        arm.lower.rotation.x = p.firing ? -0.25 : -0.68
        if (p.loading) {
          arm.upper.rotation.x = -0.36
          arm.lower.rotation.x = -1.36
          joints[3].upper.rotation.x = -0.82
          joints[3].lower.rotation.x = -0.94
        }
        gun.rotation.x = 1.57
      }
      body.position.y += fall * 0.18
      body.position.x = 0.26 * fall - 0.085 * reach + 0.045 * plant
      for (const { upper, lower, s, leg } of joints) {
        if (!leg) {
          upper.rotation.z = s * (0.12 + 0.18 * fall + 0.25 * buckle)
          if (hero) {
            if (s === -1) {
              upper.rotation.x += 0.64 * wind - 1.08 * strike - 0.24 * pull
              upper.rotation.z +=
                -0.13 - 0.53 * wind + 0.29 * strike - 0.54 * pull
              lower.rotation.x -= 1.66 * wind + 0.39 * strike + 1.18 * pull
            } else {
              upper.rotation.x -= 1.35 * reach
              lower.rotation.x -= 0.28 * reach
              upper.rotation.z -= 0.23 * reach
            }
          }
          if (p.preview && s === -1) {
            upper.rotation.x = -0.31
            lower.rotation.x = -1.12
          }
        } else {
          const lift = s < 0 ? plant : recover
          upper.rotation.x -= 0.63 * lift
          lower.rotation.x += 0.81 * lift
          lower.rotation.x +=
            fall * 0.68 +
            impact * 0.83 +
            1.17 * buckle +
            reach * (s < 0 ? 0.23 : 0.48)
          upper.rotation.x -=
            fall * 0.42 + 0.61 * buckle + reach * (s < 0 ? 0.48 : 0.04)
        }
      }
      if (p.punch) {
        const drive = Math.sin((Math.PI * p.punch) / 0.36)
        body.rotation.x += drive * 0.12
        body.position.z += drive * 0.18
      }
      const alive = !p.dead && !p.attack && !p.preview
      optic.visible = !!p.elite
      insignia.visible = !!p.commander
      visor.visible = !!p.boss
      mandible.rotation.x = p.speaking
        ? 0.045 + 0.075 * Math.abs(Math.sin(t * 13) * Math.sin(t * 4))
        : 0
      const blink = (t + 1.3 + id * 0.751) % 4.3
      lids.visible = !shadow && (p.dead || blink < 0.165)
      if (lids.visible)
        lids.scale.y = p.dead ? 1 : Math.sin((blink * pi) / 0.165)
      if (p.preview) head.rotation.y += 0.12 * Math.sin(0.72 * t)

      const breath = alive
        ? Math.sin(t * 2.55 + id) * (0.012 + 0.015 * sprint)
        : 0
      spine.rotation.set(
        breath + 0.075 * sprint,
        alive ? -0.21 * wave : 0,
        alive ? -0.055 * wave : 0,
      )
      if (alive) {
        head.rotation.y +=
          0.095 * wave +
          (guard && !p.firing ? 0.24 * Math.sin(t * 1.2 + id) * (1 - gait) : 0)
        head.rotation.x -= breath
        body.position.x += 0.031 * wave
      }
      if (p.attack) {
        const progress = cutTime(beat, knifeContact, knifeDuration)
        strikePose(joints, spine, head, progress, drawCut)
        blade.rotation.x += 0.96 * strike
      } else if (knife && elapsed > 0 && elapsed < 0.72) {
        strikePose(joints, spine, head, elapsed / 0.72, reaction)
      }
      if (p.punch && !p.attack && !p.dead)
        strikePose(joints, spine, head, 1 - p.punch / 0.36)
      if (p.stagger > 0 && p.stagger <= 0.38 && !p.dead) {
        const hit = Math.sin((pi * p.stagger) / 0.38)
        spine.rotation.x -= hit * 0.41
        head.rotation.x -= hit * 0.28
        spine.rotation.z += hit * 0.17
      }
      const grounded = alive && !p.y && !p.punch
      if (grounded) {
        // Bend at the waist instead of rotating the entire model around the boots.
        spine.rotation.x += body.rotation.x
        body.rotation.x = 0
        body.rotation.z *= 0.45
        body.position.y =
          -0.012 -
          0.218 * duck -
          gait * (0.079 + 0.035 * sprint) * Math.sin(phase + 1.45) ** 2
        body.position.z = -0.088 * duck
        inverseHip.copy(body.quaternion).invert()
      }
      for (const j of joints) {
        if (!j.ankle) continue
        j.upper.rotation.z = 0
        j.ankle.rotation.z = 0
        if (grounded) {
          footCycle(phase / (2 * pi), j.s, stride, sprint, cycle)
          const step = cycle.z * gait
          foot.set(
            j.s * (0.103 + 0.032 * duck) + sideways * step,
            0.105 + cycle.lift * gait,
            forward * step + j.s * (0.035 + 0.065 * duck) * (1 - gait),
          )
          foot
            .sub(body.position)
            .applyQuaternion(inverseHip)
            .sub(j.upper.position)
          bendLeg(-foot.y, foot.z, foot.x, angles)
          j.upper.rotation.set(angles.hip, 0, angles.roll, 'ZXY')
          j.lower.rotation.x = angles.knee
          j.ankle.rotation.set(
            -angles.hip - angles.knee + cycle.toe * gait,
            0,
            -angles.roll - body.rotation.z,
            'XYZ',
          )
          continue
        }
        const toe = Math.max(0, j.s * Math.cos(phase)) * gait
        j.ankle.rotation.x = alive
          ? -(j.upper.rotation.x + j.lower.rotation.x + body.rotation.x) +
            toe * (0.39 + sprint * 0.22) +
            airborne * 0.3
          : 0
      }
      shade.position.z = body.position.z
      shade.visible = !p.y && !p.dead
    },
  }
}
// Pooled impact particles use simulation time, so pause freezes the entire effect.
class ImpactEffects {
  constructor(scene) {
    this.drops = new T.InstancedMesh(
      ball,
      new T.MeshBasicMaterial({ color: 0xb51d32 }),
      300,
    )
    this.drops.frustumCulled = false
    this.pools = new T.InstancedMesh(
      cyl,
      new T.MeshBasicMaterial({ color: 0x661322 }),
      10,
    )
    this.pools.frustumCulled = false
    this.flash = part(scene, '!#ffe498', 0, 0, 0, 0.24, 0.24, 0.28, ball)
    this.light = new T.PointLight(0xff9b42, 0, 5)
    this.tracer = part(scene, '!#ffd491', 0, 0, 0, 0.012, 0.012, 1)
    this.tmp = new T.Object3D()
    scene.add(this.drops, this.pools, this.light)
  }
  draw(m, guards, f, hero) {
    const death = m.death,
      age = death?.age ?? Infinity
    const shot = death ? null : m.counter || m.shot
    const shotAge =
      m.counter?.age ??
      (shot ? m.time - shot.time : death?.shooter ? age : Infinity)
    this.light.intensity = shotAge < 0.15 ? 15 * (1 - shotAge / 0.15) : 0
    this.flash.visible = this.tracer.visible = shotAge < 0.135
    if (this.flash.visible) {
      const muzzle =
        shot?.shooter === m.body
          ? hero.muzzle
          : guards[m.guards.indexOf(shot?.shooter || death.shooter)].muzzle
      const from = muzzle.getWorldPosition(this.flash.position)
      const target = shot?.hit || m.body
      const hit = new T.Vector3(target.x, 1.19 + (target.y || 0), target.z)
      this.light.position.copy(from)
      this.tracer.position.lerpVectors(from, hit, 0.5)
      this.tracer.scale.z = from.distanceTo(hit)
      this.tracer.lookAt(hit)
    }
    const t = this.tmp
    let drops = 0,
      pools = 0
    for (const p of [...m.guards, m.body]) {
      if (
        !p.dead ||
        p.f !== f ||
        p === m.host ||
        (p.droppedAt != null && p !== m.counter?.hit)
      )
        continue
      const a =
        p === m.counter?.hit
          ? m.counter.age
          : p === m.body
            ? age
            : m.time -
              p.deadAt +
              (death?.age || 0) -
              (p.weapon === 'knife' ? knifeContact : 0)
      if (a < 0) continue
      if (a > 0.38) {
        const r = Math.min(0.84, (a - 0.38) * 0.8)
        t.position.set(
          p.x - 0.55 * Math.cos(p.yaw),
          0.066,
          p.z + 0.55 * Math.sin(p.yaw),
        )
        t.scale.set(r, 0.009, r * 0.72)
        t.updateMatrix()
        this.pools.setMatrixAt(pools++, t.matrix)
      }
      if (a > 1.05) continue
      for (let i = 0; i < 28; i++) {
        const angle = i * 2.4,
          v = 0.4 + (i % 8) * 0.23
        const y =
          1.18 +
          (p === m.body ? death.height : 0) +
          a * ((i % 7) * 0.35 - 0.3) -
          5 * a * a
        if (y < 0.05) continue
        const r = 0.028 + 0.012 * (i % 4)
        t.position.set(
          p.x + Math.sin(angle) * v * a,
          y,
          p.z + Math.cos(angle) * v * a,
        )
        t.scale.set(r, r * (1 + 2 * a), r)
        t.updateMatrix()
        this.drops.setMatrixAt(drops++, t.matrix)
      }
    }
    this.pools.count = pools
    this.drops.count = drops
    this.pools.instanceMatrix.needsUpdate =
      this.drops.instanceMatrix.needsUpdate = true
  }
}

function district(g, f, walls, texture) {
  const dark = '#273340',
    wood = '#683d31',
    stone = '#8d8981',
    gold = '!#ffbc72'
  const slab = (c, x, y, z, w, h, d) => part(g, c, x, y, z, w, h, d)
  const surface = new T.MeshStandardMaterial({
    map: texture,
    color: '#899297',
    roughness: 0.57,
  })
  if (f === 3) {
    slab(surface, 0, -0.1, 4, 44, 0.2, 42)
    for (const s of [-1, 1]) {
      slab('#64676b', s * 12.7, 0.006, 5, 15.6, 0.03, 40)
      slab(stone, s * 4.95, 0.035, 5, 0.18, 0.087, 40)
      for (let z = -12; z < 20; z += 3) {
        slab('#ced2bd', s * 2.8, 0.018, z, 0.08, 0.014, 1.55)
      }
      for (let z of [-3, 7, 17]) {
        part(g, dark, s * 4.8, 2.1, z, 0.1, 4.2, 0.1, cyl)
        slab(dark, s * 4.18, 4.12, z, 1.4, 0.09, 0.15)
        slab(gold, s * 3.72, 4, z, 0.67, 0.13, 0.3)
      }
      {
        slab('!#90ffbe', s * 2.5, 0.048, 21, 0.075, 0.02, 5)
        slab('!#90ffbe', 0, 0.048, 21 + s * 2.5, 5, 0.02, 0.075)
      }
    }
    for (let x = -3; x <= 3; x++)
      slab('#afb1a5', x, 0.022, 16, 0.54, 0.02, 1.38)
    for (const [i, { x, z }] of homes.entries()) {
      const stucco = [
        '#ba886a',
        '#577985',
        '#ae7060',
        '#ceaa79',
        '#778f84',
        '#657890',
      ][i]
      const front = z + 3
      slab('#805746', x, 0.028, z, 8.9, 0.032, 5.9)
      for (const b of walls.filter(
        (b) =>
          Math.abs(b.x - x) < 4.6 &&
          Math.abs(b.z - z) < 3.1 &&
          b.type === 'wall',
      ))
        slab(stucco, b.x, 1.65, b.z, b.w, 3.3, b.d)
      slab(stucco, x, 3.05, front, 2.25, 0.5, 0.32)
      slab(stucco, x, 4.87, z, 9.32, 3.26, 6.32)
      slab(wood, x, 3.3, z, 9.68, 0.21, 6.6)
      slab(stone, x, 6.52, z, 9.79, 0.23, 6.75)
      for (const s of [-1, 1]) {
        const slope = slab(
          i % 2 ? '#733c36' : '#33475a',
          x,
          7.25,
          z + s * 1.72,
          9.87,
          0.19,
          3.95,
        )
        slope.rotation.x = 0.38 * s
        for (let j = 0; j < 10; j++)
          slab(
            '#3b3740',
            x,
            7.95 - j * 0.14,
            z + s * j * 0.35,
            9.89,
            0.054,
            0.09,
          )
        slab(wood, x + s * 1.06, 1.4, front + 0.19, 0.139, 2.8, 0.16)
        for (const h of [1.6, 4.84]) {
          const wx = x + s * 2.89
          slab(dark, wx, h, front + 0.19, 1.68, 1.77, 0.14)
          slab(
            i + s + h > 5 ? gold : '!#89b9c0',
            wx,
            h,
            front + 0.27,
            1.43,
            1.52,
            0.06,
          )
          slab(wood, wx, h, front + 0.32, 0.082, 1.58, 0.08)
          slab(wood, wx, h + 0.17, front + 0.32, 1.48, 0.092, 0.08)
          slab(stone, wx, h - 0.88, front + 0.3, 1.93, 0.115, 0.37)
          for (const a of [-1, 1]) {
            const side = x + s * 4.69
            slab(dark, side, h, z + a * 1.45, 0.17, 1.7, 1.4)
            slab(
              (i + a) % 2 ? gold : '#405965',
              side + s * 0.1,
              h,
              z + a * 1.45,
              0.072,
              1.48,
              1.17,
            )
            slab(wood, side + s * 0.16, h, z + a * 1.45, 0.05, 0.08, 1.21)
            slab(wood, side + s * 0.16, h, z + a * 1.45, 0.05, 1.5, 0.07)
          }
        }
      }
      slab(wood, x, 2.84, front + 0.26, 2.4, 0.17, 0.54)
      slab(gold, x, 2.72, front + 0.32, 0.62, 0.043, 0.17)
      slab(dark, x, 4.57, front + 0.2, 1.63, 2.35, 0.13)
      slab('#db9768', x, 4.68, front + 0.28, 1.37, 1.93, 0.07)
      slab(stone, x, 3.43, front + 0.72, 3.92, 0.16, 1.26)
      slab(dark, x, 4.33, front + 1.33, 3.94, 0.09, 0.08)
      for (let j = -7; j <= 7; j++)
        slab(dark, x + j * 0.27, 3.87, front + 1.32, 0.044, 0.9, 0.05)
      slab('#24303c', x, 3.06, front + 0.45, 2.1, 0.38, 0.08)
      label(
        g,
        ['BANYAN', 'KIRAN', 'LOTUS', 'INDIGO', 'SAFFRON', 'MONSOON'][i],
        x,
        3.05,
        front + 0.5,
        1.65,
        '#ffdfab',
      )
      // Recessed shelves and woven rugs keep the walking lanes clear.
      const cloth = [
        '#944f46',
        '#43707a',
        '#995835',
        '#65537c',
        '#416858',
        '#764b54',
      ][i]
      slab(cloth, x, 0.051, z + 0.56, 3.6, 0.012, 2.6)
      for (const side of [-1, 1]) {
        slab('#d7b789', x + side * 1.66, 0.06, z + 0.56, 0.055, 0.009, 2.44)
        slab('#d7b789', x, 0.06, z + 0.56 + side * 1.15, 3.32, 0.009, 0.055)
        for (let j = -3; j <= 3; j++)
          slab(
            '#bc996b',
            x + j * 0.42,
            0.065,
            z + 0.56 + side * 0.93,
            0.13,
            0.01,
            0.13,
          ).rotation.y = 0.785
      }
      for (let j = 0; j < 3; j++) {
        slab(wood, x - 2.84, 1.37 + j * 0.47, z - 2.61, 2.35, 0.065, 0.39)
        for (let k = 0; k < 9; k++) {
          const h = 0.18 + ((i + j + k * 3) % 5) * 0.045
          slab(
            [cloth, '#d7ad6a', '#495565', '#6f3a36'][(k + i + j) % 4],
            x - 3.78 + k * 0.155,
            1.405 + j * 0.47 + h / 2,
            z - 2.6,
            0.132,
            h,
            0.23,
          )
        }
      }
      for (let j = 0; j < 5; j++)
        slab(
          '#427579',
          x + 0.24 * j - 0.5,
          1.67,
          z - 2.66,
          0.24,
          0.31 + j * 0.076,
          0.03,
        )
      part(g, '!#f6ce7c', x + 0.48, 1.96, z - 2.65, 0.32, 0.32, 0.045, ball)
      slab('#253641', x + 2.3, 0.78, z - 1.21, 0.66, 0.045, 0.43)
      slab('#243040', x + 2.3, 0.996, z - 1.42, 0.66, 0.45, 0.046)
      slab(
        i % 2 ? '!#8ad9be' : '!#e6bb72',
        x + 2.3,
        0.996,
        z - 1.39,
        0.586,
        0.371,
        0.018,
      )
      for (let j = 0; j < 3; j++)
        slab(
          '#314a58',
          x + 2.22,
          1.08 - j * 0.066,
          z - 1.378,
          0.36 - j * 0.055,
          0.023,
          0.009,
        )
      // A table, cushions, a framed print and an interior lamp.
      slab(wood, x + 2.8, 0.69, z - 1.3, 1.94, 0.12, 1)
      for (const side of [-1, 1])
        slab(wood, x + 2.8 + side * 0.77, 0.35, z - 1.3, 0.12, 0.7, 0.85)
      slab(gold, x + 3, 0.99, z - 1.4, 0.3, 0.45, 0.3)
      slab('#c4a07a', x, 1.7, z - 2.78, 2.32, 1.42, 0.07)
      slab('#345966', x, 1.7, z - 2.71, 2.09, 1.23, 0.07)
      slab('#ba805c', x + 3, 7.35, z - 1, 0.72, 2.25, 0.78)
    }
  } else {
    for (const s of [-1, 1]) {
      slab(surface, s * 10.5, -0.12, 2, 11, 0.24, 26)
      for (const z of [-5.5, 9.5]) slab(dark, s * 5, 0.45, z, 0.15, 0.9, 11)
      for (const z of [-7, 10]) {
        part(g, '#455769', s * 14, 1.1, z, 1.74, 2.2, 1.74, cyl)
        for (const h of [0.2, 1.75, 2.21])
          part(g, dark, s * 14, h, z, 1.85, 0.108, 1.85, cyl)
      }
      for (const z of [0, 4]) {
        slab(dark, 0, 0.55, z, 10, 1.1, 0.12)
        slab('!#79ede1', 0, 1.12, z, 10, 0.06, 0.12)
      }
    }
    for (let j = 0; j < 40; j++)
      slab(wood, j * 0.25 - 4.875, -0.07, 2, 0.242, 0.14, 4)
    for (const b of walls.filter((b) => b.type === 'wall'))
      slab(stone, b.x, 0.52, b.z, b.w, 1.04, b.d)
  }
  for (const b of walls.filter((b) => b.type === 'crate')) {
    slab(dark, b.x, 0.62, b.z, b.w, 1.24, b.d)
    slab('#6d8991', b.x, 1.23, b.z, b.w + 0.04, 0.08, b.d + 0.04)
    for (let h of [0.2, 1])
      slab('#957448', b.x, h, b.z, b.w + 0.03, 0.06, b.d + 0.03)
  }
  for (const x of [-7, 7]) {
    for (const s of [-1, 1])
      slab('!#86faff', x + s * 0.55, 1.59, 12.66, 0.06, 3.18, 0.06)
    for (let h = 0.26; h < 3; h += 0.31)
      slab('#86a2ae', x, h, 12.66, 1.1, 0.071, 0.08)
    label(g, f === 3 ? 'ROOF' : 'DOWN', x, 3.2, 12.75, 1.55)
  }
  for (const site of sites.filter((o) => o.f === f && o.type !== 'lift')) {
    slab(dark, site.x, 0.64, site.z, 0.5, 1.28, 0.46)
    slab('!#ffab62', site.x, 1.3, site.z, 0.52, 0.15, 0.48)
  }
  for (let i = 0; i < 36; i++) {
    const side = i % 4,
      x = side < 2 ? (side ? 26 : -26) : ((i % 9) - 4) * 6,
      z = side < 2 ? ((i % 9) - 4) * 6 : side === 2 ? -19 : 31
    const h = 8 + ((i * 13) % 21) - (f === 4 ? 6 : 0)
    slab('#223044', x, h / 2 - 4, z, 5.8, h + 8, 5.8)
    for (let j = 0; j < h - 1; j += 2.2)
      for (let k = -2; k <= 2; k++)
        if (Math.sin(i * k + j) > -0.2)
          slab(
            k % 2 ? '!#ab9277' : '!#82a7be',
            x + (side < 2 ? -Math.sign(x) * 2.93 : k),
            j,
            z + (side < 2 ? k : -Math.sign(z) * 2.93),
            side < 2 ? 0.1 : 0.54,
            0.87,
            side < 2 ? 0.57 : 0.1,
          )
  }
  batch(g)
  return g
}
function castShadow() {
  const o = new T.Group()
  const ink = new T.MeshBasicMaterial({ color: 0x100f19 })
  for (const s of [-1, 1]) {
    part(o, ink, s * 0.098, 0, 0.233, 0.126, 0.009, 0.52, ball).rotation.y =
      -0.16 * s
    part(o, ink, s * 0.212, 0, 0.575, 0.084, 0.009, 0.37, ball).rotation.y =
      -0.31 * s
  }
  part(o, ink, 0, 0, 0.614, 0.412, 0.01, 0.44, ball)
  part(o, ink, 0, 0, 0.887, 0.253, 0.01, 0.213, ball)
  batch(o)
  return { o, ink }
}

const districtFog = { 5: '#244539', 6: '#55413a', 7: '#264749', 8: '#352952' }
function frontier(g, f, walls, texture) {
  const slab = (...args) => part(g, ...args)
  const tint = ['!#a9efbc', '!#ffb775', '!#97ece6', '!#d994ff'][f - 5]
  const steel = '#263546'
  slab(
    new T.MeshStandardMaterial({
      map: texture,
      color: ['#455d4d', '#88755e', '#91b4b5', '#45506b'][f - 5],
    }),
    0,
    -0.12,
    4,
    48,
    0.24,
    44,
  )
  // Uneven branch tips with a high, open canopy along the playable trail.
  const crowns = Array.from({ length: 4 }, (_, layer) => {
    const geo = new T.ConeGeometry(0.5, 1, 24, 2, true)
    const v = geo.attributes.position
    for (let k = 0; k < v.count; k++) {
      const angle = Math.atan2(v.getX(k), v.getZ(k))
      const r =
        1 + 0.15 * Math.cos(angle * 12) + 0.1 * Math.sin(angle * 5 + layer)
      v.setXYZ(
        k,
        v.getX(k) * r,
        v.getY(k) + 0.16 * Math.cos(angle * 12) * (0.5 - v.getY(k)),
        v.getZ(k) * r,
      )
    }
    geo.computeVertexNormals()
    return geo
  })
  function pine(x, z, h) {
    slab('#48362a', x, h * 0.375, z, 0.68, h * 0.75, 0.68, cyl)
    const trail = Math.abs(x) < 17 && z >= -12 && z < 22
    for (let j = 0; j < 4; j++) {
      const w = h * (0.51 - j * 0.08)
      const crown = slab(
        ['#162f2b', '#26463b', '#285043', '#345f4a'][j],
        x,
        h * ((trail ? 0.61 : 0.46) + j * 0.115),
        z,
        w,
        h * 0.37,
        w,
        crowns[j],
      )
      crown.rotation.y = x + z + j * 0.83
    }
    if (trail)
      for (let j = 0; j < 6; j++) {
        const a = j * 1.047
        const branch = slab(
          '#574234',
          x + 0.4 * Math.sin(a),
          h * 0.47 + j * 0.14,
          z + 0.4 * Math.cos(a),
          0.085,
          0.075,
          1.3,
        )
        branch.rotation.order = 'YXZ'
        branch.rotation.set(-0.23, a, 0)
      }
  }
  if (f === 5) {
    for (let j = 0; j < 24; j++)
      for (const side of [-1, 1]) {
        pine(
          side * (21 + Math.cos(j) * 1.2),
          j * 2 - 16,
          6 + 3 * Math.sin(j * 31),
        )
        pine(j * 2 - 22, side * 23 + 6, 7 + 2 * Math.cos(j))
      }
    for (let j = 0; j < 160; j++) {
      const x = Math.sin(j * 77) * 18,
        z = Math.cos(j * 19) * 17 + 4
      if (Math.abs(x) > 1.3)
        for (let k = -1; k < 2; k++)
          slab('#527556', x + 0.09 * k, 0.11, z, 0.04, 0.28, 0.035).rotation.z =
            -0.48 * k
      if (j % 13 === 0) slab('#465052', x, 0.035, z, 0.58, 0.36, 0.48, ball)
    }
    for (const side of [-1, 1])
      slab('!#70f8bc', side * 2.6, 0.04, 21, 0.08, 0.04, 5)
  } else {
    for (let z = -11; z < 24; z += 4) {
      slab(steel, 0, 0.008, z, 30, 0.012, 0.038)
      for (const side of [-1, 1]) {
        slab(steel, side * 14.6, 2.7, z, 0.45, 5.4, 0.55)
        slab(tint, side * 14.32, 2.5, z, 0.05, 3.2, 0.08)
        slab(tint, side * 3, 0.022, z, 0.12, 0.02, 1.6)
        if (f === 6) {
          slab(steel, side * 12.7, 4.8, z, 0.15, 2.2, 0.16)
          for (let j = 0; j < 5; j++) {
            slab(
              '#ebb364',
              side * (4 + j * 0.36),
              0.021,
              z,
              0.15,
              0.014,
              0.86,
            ).rotation.y = side * 0.46
          }
          slab('#ad5241', side * 12.1, 5.4, z, 1.2, 0.65, 0.05)
        }
      }
      if (f !== 6) {
        slab(steel, 0, 5, z, 30, 0.4, 0.6)
        slab(tint, 0, 4.78, z, 5, 0.06, 0.26)
      }
    }
    if (f !== 6) slab('#2a3646', 0, 5.5, 4, 31, 0.35, 42)
    for (const z of [-12, 23]) slab(steel, 0, 2.55, z, 32, 5.1, 0.35)
  }
  for (const b of walls) {
    const { x, z, w, d, type } = b
    if (type === 'pine') {
      pine(x, z, 7 + Math.sin(z))
      continue
    }
    if (type === 'bed') {
      slab(steel, x, 0.44, z, w, 0.25, d)
      slab('#c3d8ce', x, 0.69, z, w, 0.26, d)
      slab('#347e83', x - 0.41, 0.84, z, 1.6, 0.12, d)
      slab('#eeeddf', x + 0.82, 0.91, z, 0.57, 0.2, 1.13, ball)
      for (const a of [-1, 1]) slab(steel, x + a * 1.13, 0.45, z, 0.08, 0.91, d)
      slab(steel, x + 1, 1.22, z - 0.61, 0.04, 2.45, 0.05)
      slab(steel, x + 1, 1.55, z - 0.6, 0.62, 0.38, 0.1)
      const pulse = [0, 0, 0.028, -0.05, 0.12, -0.07, 0, 0, 0.025, 0]
      pulse.forEach((v, i) => {
        const slope = v - (pulse[i - 1] || 0)
        slab(
          tint,
          x + 0.76 + i * 0.053,
          1.55 + v - slope / 2,
          z - 0.54,
          Math.hypot(0.053, slope),
          0.014,
          0.01,
        ).rotation.z = Math.atan2(slope, 0.053)
      })
      slab('#8aaba9', x + 1, 2.12, z - 0.61, 0.26, 0.46, 0.14)
    } else if (type === 'pod') {
      slab('#465c83', x, 1.55, z, 1.53, 3.1, 1.53, cyl)
      for (const h of [0.3, 1.32, 2.7])
        slab(tint, x, h, z, 1.68, 0.095, 1.68, cyl)
      slab(steel, x, 0.2, z, w, 0.4, d)
      for (let i = 0; i < 8; i++) {
        const a = (i * pi) / 4
        slab(
          steel,
          x + 0.78 * Math.sin(a),
          1.53,
          z + 0.78 * Math.cos(a),
          0.075,
          2.95,
          0.075,
          cyl,
        )
      }
      slab(steel, x, 3.15, z, w, 0.4, d)
    } else {
      const h = type === 'wall' ? 5 : type === 'bunker' ? 2.45 : 1.45
      slab(type === 'bunker' ? '#6a6857' : steel, x, h / 2, z, w, h, d)
      for (const side of [-1, 1]) {
        slab('#14212b', x, h * 0.72, z + side * d * 0.51, w * 0.89, 0.31, 0.06)
        slab(tint, x, h * 0.72, z + side * d * 0.54, w * 0.65, 0.05, 0.02)
      }
    }
  }
  for (const a of sites.filter((a) => a.f === f)) {
    if (a.type === 'core') {
      slab(steel, a.x, 1, a.z, 1, 2, 0.8)
      slab('!#ff5362', a.x, 1.65, a.z, 1.07, 0.43, 0.96)
    } else {
      for (const sign of [-1, 1])
        slab(tint, a.x + sign * 1.53, 1.72, a.z, 0.15, 3.44, 0.19)
      slab(tint, a.x, 3.44, a.z, 3.21, 0.11, 0.2)
      for (let j = 0; j < 3; j++)
        slab(
          tint,
          a.x,
          0.05,
          a.z + (a.to > f ? 1 : -1) * j * 0.47,
          1.65 - 0.28 * j,
          0.03,
          0.13,
        )
    }
  }
  batch(g)
  return g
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
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)')
    this.scene.fog = new T.FogExp2('#193341', 0.032)
    this.scene.add(new T.HemisphereLight(0xb5e5ff, 0x697c8e, 1.75))
    this.moon = new T.DirectionalLight(0x9ed7ff, 2.15)
    this.moon.position.set(-9, 18, 8)
    this.rim = new T.DirectionalLight(0x91bfff, 1.05)
    this.rim.position.set(4, 3, -6)
    this.scene.add(this.rim)
    this.scene.add(this.moon)
    this.torch = new T.PointLight(0xbaffec, 22, 9)
    this.scene.add(this.torch)
    this.light = new T.PointLight(0xff7440, 58, 12)
    this.scene.add(this.light)
    this.scout = new T.Group()
    this.scene.add(this.scout)
    const lens = new T.MeshBasicMaterial({
      color: 0xffba72,
      transparent: true,
      opacity: 0.115,
      depthWrite: false,
    })
    part(
      this.scout,
      lens,
      0,
      2.1,
      0,
      1,
      1,
      1,
      new T.CylinderGeometry(0.08, 2.4, 4.1, 28, 1, true),
    )
    part(
      this.scout,
      '!#ffac6b',
      0,
      0.08,
      0,
      1,
      1,
      1,
      new T.RingGeometry(2.32, 2.4, 48),
    ).rotation.x = -pi / 2
    part(this.scout, '#202931', 0, 4.35, 0, 1.38, 0.42, 0.74, ball)
    part(this.scout, '!#ff9d47', 0, 4.16, 0, 0.44, 0.16, 0.44, cyl)
    for (const s of [-1, 1])
      for (const d of [-1, 1]) {
        part(
          this.scout,
          '#333441',
          s * 0.67,
          4.36,
          d * 0.42,
          0.94,
          0.12,
          0.14,
        ).rotation.y = -s * d * 0.46
        part(
          this.scout,
          '!#ff6948',
          s * 0.98,
          4.36,
          d * 0.62,
          0.16,
          0.12,
          0.16,
          cyl,
        )
        part(
          this.scout,
          '#1b2529',
          s * 0.98,
          4.49,
          d * 0.62,
          0.8,
          0.05,
          0.8,
          cyl,
        )
      }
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

    this.levels = Array(floors.length).fill(null)
    this.makeLevel = (f) => {
      const walls = floors[f]
      const g = new T.Group()
      this.scene.add(g)
      if (f >= 5)
        return frontier(g, f, walls, f === 5 ? groundTexture(true) : texture)
      if (f > 2) return district(g, f, walls, texture)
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
    }
    this.hatches = passages.map((pair) =>
      pair.map((a) => {
        const hatch = new T.Group()
        hatch.position.set(a.x, 0.088, a.z)
        part(hatch, '#1a2631', 0, 0, 0, 1.45, 0.05, 1.45)
        for (let i = -4; i <= 4; i++)
          part(hatch, '#4f626c', i * 0.142, 0.035, 0, 0.09, 0.05, 1.27)
        for (const side of [-1, 1]) {
          part(hatch, '!#ff85cc', side * 0.69, 0.05, 0, 0.04, 0.03, 1.4)
          part(hatch, '!#ff85cc', 0, 0.05, side * 0.69, 1.4, 0.03, 0.04)
        }
        batch(hatch)
        this.scene.add(hatch)
        return hatch
      }),
    )
    this.casts = Array.from({ length: 9 }, () => castShadow())
    this.casts.forEach(({ o }) => this.scene.add(o))
    this.walkers = Array.from({ length: 3 }, (_, i) => human('civil', i + 1))
    this.walkers.forEach((w) => this.scene.add(w.root))
    this.effects = new ImpactEffects(this.scene)
    this.human = human('player')
    this.spirit = human('shadow')
    this.double = human('shadow')
    this.enemy = human('shadow')
    this.enemy.root.scale.setScalar(1.16)
    this.scene.add(this.double.root, this.enemy.root)
    this.guards = Array.from({ length: 9 }, (_, i) => human('guard', i))
    this.civs = Array.from({ length: 3 }, (_, i) => human('civil', i))
    for (const a of [this.human, this.spirit, ...this.guards, ...this.civs])
      this.scene.add(a.root)
    this.rift = new T.Mesh(
      new T.RingGeometry(2.28, 2.4, 64),
      new T.MeshBasicMaterial({ color: 0xff694e, side: T.DoubleSide }),
    )
    this.sweepZone = new T.Mesh(
      new T.PlaneGeometry(2.7, 38),
      new T.MeshBasicMaterial({
        color: 0xff553d,
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    )
    this.rift.rotation.x = this.sweepZone.rotation.x = -pi / 2
    this.scene.add(this.rift, this.sweepZone)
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
    this.wave = new T.Mesh(
      new T.RingGeometry(0.978, 1, 80),
      new T.MeshBasicMaterial({
        color: 0xd7a1ff,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    )
    this.wave.rotation.x = -pi / 2
    this.scene.add(this.wave)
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
    const p = m.counter?.hit || m.actor,
      f = p.f,
      s = m.detached,
      c = this.camera
    if (!this.levels[f]) {
      const level = (this.levels[f] = this.makeLevel(f))
      level.updateMatrixWorld(true)
      level.traverse((node) => {
        node.matrixAutoUpdate = false
        node.matrixWorldAutoUpdate = false
      })
    }
    this.levels.forEach((v, i) => {
      if (v) v.visible = f === i
    })
    this.hatches.forEach((pair, i) =>
      pair.forEach((h) => (h.visible = i === f && m.access.has(i))),
    )
    const indoors =
      f === 3 &&
      homes.some((h) => Math.abs(p.x - h.x) < 4.5 && Math.abs(p.z - h.z) < 3)
    this.rain.visible = f === 5 || (f === 0 && p.z > 11) || (m.city && !indoors)
    this.rain.position.y = -((t * 7) % 9)
    this.light.position.set(
      m.city ? 3 : f ? 7 : -7,
      3.6,
      m.city ? 14 : f ? -6 : 16,
    )
    this.torch.position.set(
      menu ? 3.9 : p.x,
      menu ? 2.55 : 2.85,
      menu ? 20.6 : p.z + 1,
    )
    this.rim.color.set(
      f === 5 ? 0x78e6b4 : f === 6 ? 0xffc985 : f === 8 ? 0xc69dff : 0x91bfff,
    )
    this.rim.intensity = m.dark[f] > 0 ? 0.22 : menu ? 1.65 : 1.05
    this.torch.intensity = menu ? 12 : 22
    this.torch.color.set(s ? 0xbd86ff : menu ? 0xffdfb8 : 0xb3fff3)
    this.moon.intensity = s ? 1.15 : m.dark[f] > 0 ? 0.33 : 2.1
    this.scene.fog.color.set(
      s ? '#463462' : m.lockdown ? '#592731' : (districtFog[f] ?? '#193341'),
    )
    this.scene.background.set(m.lockdown ? '#48202b' : '#142633')
    this.moon.color.set(m.lockdown ? 0xff8866 : 0x9ed7ff)
    const drone = m.drone(f)
    this.scout.visible = !!drone
    if (drone) {
      this.scout.position.set(drone.x, 0, drone.z)
      this.scout.rotation.y = t * 0.73
      this.scene.background.set('#382f53')
      this.scene.fog.color.set(s ? '#493061' : '#473d61')
      this.moon.color.set(0xe4bdff)
    }
    this.beam.visible = m.lockdown && !m.dark[f]
    this.beam.position.z = m.sweep
    this.human.root.visible = m.body.f === f
    if (!menu && this.human.root.visible)
      this.human.pose(
        m.death
          ? { ...m.body, fall: m.death.age }
          : m.intro > 0 && m.intro < 4
            ? { ...m.body, speaking: m.intro > 0.48 }
            : m.armed && !s
              ? {
                  ...m.body,
                  armed: true,
                  controlled: true,
                  firing: !m.body.attack,
                  shotAge:
                    m.shot?.shooter === m.body ? m.time - m.shot.time : 1,
                }
              : m.body,
        t,
        (!s && m.walking) || !!m.command,
        s || m.crouch,
      )
    this.spirit.root.visible = s && !m.puppet && !m.host
    if (this.spirit.root.visible) this.spirit.pose(m.player, t, m.walking)
    this.double.root.visible = !!m.clone && m.clone.f === f && !menu
    if (this.double.root.visible) this.double.pose(m.clone, t, false)
    this.enemy.root.visible = !!m.rogue && m.rogue.f === f && !menu
    if (this.enemy.root.visible) this.enemy.pose(m.rogue, t, true)
    this.walkers.forEach((w, i) => {
      w.root.visible = !menu && f === 3
      if (w.root.visible) w.pose(m.walkers[i], t + i, true)
    })
    this.guards.forEach((o, i) => {
      const a = m.guards[i]
      o.root.scale.setScalar(a.boss ? 1.25 : 1)
      o.root.visible = !menu && a.f === f
      const { o: shade, ink } = this.casts[i]
      shade.visible = o.root.visible && !a.dead && a !== m.puppet
      if (!o.root.visible) return
      if (shade.visible) {
        const e = shadowEnd(a)
        shade.position.set(a.x, 0.059, a.z)
        shade.scale.z = dist(e, a)
        shade.rotation.y = Math.atan2(e.x - a.x, e.z - a.z)
        ink.color.set(
          s && !m.possessed
            ? touches(a, m.player)
              ? 0x8fffe1
              : a.hunter
                ? 0xff6262
                : 0xaa6aeb
            : 0x0b1019,
        )
      }
      o.pose(
        a === m.host
          ? {
              ...a,
              dead: false,
              controlled: true,
              firing: true,
              shotAge: m.shot ? m.time - m.shot.time : 1,
            }
          : a.dead
            ? {
                ...a,
                fall:
                  a === m.counter?.hit
                    ? m.counter.age
                    : m.time - (a.droppedAt ?? a.deadAt) + (m.death?.age || 0),
              }
            : a.aim > 0 || m.counter?.shooter === a
              ? { ...a, firing: true, shotAge: m.counter?.age ?? 1 }
              : m.death?.shooter === a
                ? { ...a, firing: true, shotAge: m.death.age }
                : a,
        t + i,
        a === m.host
          ? m.walking
          : !a.dead && a.freeze <= 0 && (!a.sees || dist(a, m.body) > 1),
      )
    })
    this.civs.forEach((o, i) => {
      const a = m.civs[i]
      o.root.visible = !menu && a.f === f && a.state !== 'safe'
      if (!o.root.visible) return
      o.pose(a, t, a.state === 'following' && m.walking, a.state === 'waiting')
    })
    const pulse = m.pulse,
      age = pulse ? m.time - pulse.at : 2
    this.wave.visible = age < 1 && pulse.f === f && pulse.cause === 'Echo'
    if (this.wave.visible) {
      this.wave.position.set(pulse.x, 0.14, pulse.z)
      this.wave.scale.setScalar(pulse.radius * Math.sqrt(age))
      this.wave.material.opacity = 1 - age
    }
    this.rift.visible = !!m.trap && !m.trap.lane && f === 8 && !menu
    this.sweepZone.visible = !!m.trap && m.trap.lane && f === 8 && !menu
    if (m.trap) {
      this.rift.position.set(m.trap.x, 0.074, m.trap.z)
      this.sweepZone.position.set(m.trap.x, 0.074, 5)
      this.sweepZone.material.opacity =
        0.24 + 0.27 * Math.max(0, 1 - (m.trap.until - m.time) / 2)
      this.rift.material.color.set(
        m.trap.until - m.time < 0.65 ? 0xff2929 : 0xffac44,
      )
    }
    this.ring.visible = m.ping > 0
    this.ring.position.set(p.x, 0.11, p.z)
    this.ring.scale.setScalar(12 * (1 - Math.min(1, m.ping)) + 0.4)
    if (menu) {
      const mobile = c.aspect < 1
      this.human.pose(
        {
          x: mobile ? 3.16 : 3.65,
          z: mobile ? 18.22 : 18.96,
          yaw: 0.16,
          preview: true,
        },
        t,
        false,
      )
      c.position.set(4.65 + 0.15 * Math.sin(t * 0.33), 1.38, 20.6)
      c.lookAt(mobile ? 1.65 : -1.7, mobile ? 1.9 : 1.62, 16)
    } else {
      const target = new T.Vector3(p.x, 1.42 + (p.y || 0), p.z)
      // Orbit toward the knife hand before testing the camera path for cover.
      const phase = m.body.attack && !s ? knifeDuration - m.body.attack : 0
      const focus = this.reduced.matches
        ? 0
        : T.MathUtils.smoothstep(phase, 0, 0.37) *
          (1 - T.MathUtils.smoothstep(phase, 0.59, knifeDuration))
      const side = Math.PI - p.yaw - 1.18 - yaw
      yaw += focus * Math.atan2(Math.sin(side), Math.cos(side))
      pitch += focus * (0.14 - pitch)
      let reach = 4.2 - focus * (c.aspect < 1 ? 0.45 : 1.29)
      for (let r = 0.25; r <= reach; r += 0.16) {
        const x = p.x - Math.sin(yaw) * r,
          z = p.z + Math.cos(yaw) * r
        if (
          floors[f].some(
            (b) =>
              Math.abs(x - b.x) < b.w / 2 + 0.21 &&
              Math.abs(z - b.z) < b.d / 2 + 0.21 &&
              !(s && !m.host && b.type === 'crate'),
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
      if (focus && reach > 1.3) {
        c.translateZ(-Math.min(1.25, reach * 0.36) * focus)
        const center = 0.33
        const aim = new T.Vector3(
          p.x + center * Math.sin(p.yaw),
          1.04,
          p.z + center * Math.cos(p.yaw),
        )
        const normal = new T.Vector3(
          target.x + Math.sin(yaw) * 1.4,
          target.y + 0.17,
          target.z - Math.cos(yaw) * 1.4,
        )
        c.lookAt(normal.lerp(aim, focus))
      }
      if (reach < 1)
        (m.puppet || m.host || m.counter
          ? this.guards[m.guards.indexOf(p)]
          : s
            ? this.spirit
            : this.human
        ).root.visible = false
    }
    if (m.death) {
      const k = Math.min(1, m.death.age / 1.1)
      c.position.y += k * 0.8
      c.lookAt(
        p.x - 0.45 * k * Math.cos(p.yaw),
        1.17 - 0.99 * k,
        p.z + 0.45 * k * Math.sin(p.yaw),
      )
      this.human.root.visible = true
    }
    if (!menu && m.intro > 0) {
      const u = this.reduced.matches
        ? 0.5
        : (m.intro > 4 ? m.intro - 4 : m.intro) / 4
      if (m.intro > 8) {
        const pan = this.reduced.matches ? 0 : (m.intro - 10) * 0.35
        c.position.set(p.x + pan, 0.47, p.z + 2.45)
        c.lookAt(p.x, 0.97, p.z - 0.6)
        this.torch.intensity = 8
        this.torch.color.set(0xff976b)
      } else if (m.intro > 4) {
        c.position.set(p.x + 1.6 + u * 1.4, 2.5 + u * 1.5, p.z + 2.25)
        c.lookAt(p.x, 1, p.z - Math.min(2, c.aspect * 0.8))
      } else {
        this.torch.position.set(p.x - 1.3, 2.55, p.z - 1.95)
        this.torch.color.set(0xffdfc2)
        this.torch.intensity = 14
        c.position.set(p.x + 0.48, 1.58, p.z - 1.38 - u * 0.34)
        c.lookAt(p.x + (c.aspect > 1 ? 0.5 : 0), 1.34, p.z)
      }
    }
    this.effects.draw(m, this.guards, f, this.human)
    this.renderer.render(this.scene, c)
  }
  project(p, y = 2.3) {
    const a = new T.Vector3(p.x, y, p.z).project(this.camera)
    if (a.z > 1 || a.z < -1 || Math.abs(a.x) > 1 || Math.abs(a.y) > 1)
      return null
    return [((1 + a.x) * innerWidth) / 2, ((1 - a.y) * innerHeight) / 2]
  }
}
