import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { paint, rand, wood, poster, floor, rug, sceneOutside } from './art'
export const bayX = (bay: number) => -1.67 + bay * 1.29
export const rowY = (row: number) => 2.126 - 0.51 * row
export const shelfZ = -1.61
export const binX = 3.05,
  binZ = -0.31
type Mat = string | T.Material
export function room(scene: T.Scene) {
  const staticGroup = new T.Group()
  scene.add(staticGroup)
  const materials = new Map<string, T.Material>(),
    r = rand(207)
  function matte(m: Mat) {
    if (typeof m !== 'string') return m
    if (!materials.has(m)) materials.set(m, new T.MeshLambertMaterial({ color: m }))
    return materials.get(m)!
  }
  function mesh(p: T.Object3D, g: T.BufferGeometry, m: Mat, x: number, y: number, z: number) {
    const o = new T.Mesh(g, matte(m))
    o.position.set(x, y, z)
    o.castShadow = o.receiveShadow = true
    p.add(o)
    return o
  }
  function cube(
    p: T.Object3D,
    m: Mat,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    b = 0,
  ) {
    return mesh(p, b ? new RoundedBoxGeometry(w, h, d, 2, b) : new T.BoxGeometry(w, h, d), m, x, y, z)
  }
  function group(p: T.Object3D, x: number, y: number, z: number, a = 0) {
    const o = new T.Group()
    p.add(o)
    o.position.set(x, y, z)
    o.rotation.y = a
    return o
  }
  function cyl(
    p: T.Object3D,
    m: Mat,
    x: number,
    y: number,
    z: number,
    t: number,
    b: number,
    h: number,
    n = 32,
  ) {
    return mesh(p, new T.CylinderGeometry(t, b, h, n), m, x, y, z)
  }
  function ball(p: T.Object3D, m: Mat, x: number, y: number, z: number, w: number, h: number, d: number) {
    const o = mesh(p, new T.SphereGeometry(1, 18, 14), m, x, y, z)
    o.scale.set(w, h, d)
    return o
  }
  function pole(p: T.Object3D, m: Mat, a: number[], b: number[], rad: number, end = rad) {
    const start = new T.Vector3(...a),
      finish = new T.Vector3(...b),
      dir = finish.clone().sub(start)
    const mid = start.lerp(finish, 0.5)
    const o = cyl(p, m, mid.x, mid.y, mid.z, end, rad, dir.length(), 12)
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize())
    return o
  }
  function plane(
    p: T.Object3D,
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    flat = false,
  ) {
    const o = mesh(p, new T.PlaneGeometry(w, h), m, x, y, z)
    o.castShadow = false
    if (flat) o.rotation.x = -Math.PI / 2
    return o
  }
  const shadow = paint(
    128,
    128,
    (c) => {
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
      g.addColorStop(0, '#230e06af')
      g.addColorStop(0.58, '#22090457')
      g.addColorStop(1, '#27110100')
      c.fillStyle = g
      c.fillRect(0, 0, 128, 128)
    },
    false,
  )
  shadow.transparent = true
  shadow.depthWrite = false
  function shade(p: T.Object3D, x: number, z: number, w: number, d: number, y = 0.018) {
    plane(p, shadow, x, y, z, w, d, true)
  }
  function timber(color: string) {
    const m = paint(512, 128, wood)
    m.color.set(color)
    return m
  }
  const honey = timber('#b8723f'),
    edge = timber('#df9e60'),
    dark = timber('#774123'),
    walnut = timber('#98562f')
  const cream = '#fce5b7',
    ivory = '#fff1d6',
    brass = new T.MeshStandardMaterial({ color: '#efa947', roughness: 0.32, metalness: 0.33 }),
    green = '#2b6353'
  const sky = paint(768, 768, sceneOutside, false)
  const wall = '#a7b79e',
    rail = '#5e7e6c',
    trim = '#eee0bc'
  cube(staticGroup, paint(2048, 2048, floor), 0, -0.055, 1.9, 8, 0.11, 8.3).castShadow = false
  for (let i = 0; i < 4; i++) {
    const side = group(
      staticGroup,
      [0, -4, 4, 0][i],
      0,
      [-2.2, 1.88, 1.88, 5.96][i],
      [0, Math.PI / 2, -Math.PI / 2, Math.PI][i],
    )
    cube(side, wall, 0, 2.12, -0.06, 8.2, 4.3, 0.12).castShadow = false
    cube(side, rail, 0, 0.414, 0.01, 8.2, 0.83, 0.055)
    for (let j = -4; j <= 4; j += 0.46) cube(side, '#678775', j, 0.43, 0.047, 0.035, 0.73, 0.028)
    for (const [y, h, d] of [
      [0.07, 0.14, 0.09],
      [0.82, 0.06, 0.1],
      [0.87, 0.038, 0.13],
      [3.49, 0.14, 0.17],
      [3.39, 0.05, 0.11],
    ])
      cube(side, y > 0.85 ? trim : rail, 0, y, 0.045, 8.14, h, d)
    if (i === 3)
      for (let j = -2; j < 3; j++) plane(side, paint(480, 620, poster), j * 1.4, 2, 0.02, 0.88, 1.15)
  }
  cube(staticGroup, ivory, 0, 3.64, 1.88, 8, 0.18, 8.2).castShadow = false
  function windowFrame(p: T.Group, w: number) {
    plane(p, sky, 0, 0, 0.025, w, 2.35).receiveShadow = false
    for (let j = -2; j <= 2; j++)
      cube(p, ivory, (w * j) / 4, 0, 0.064, j % 2 === 0 ? 0.078 : 0.036, 2.45, 0.115)
    for (let j = -1; j <= 1; j++) cube(p, ivory, 0, j * 1.17, 0.082, w + 0.13, 0.085, 0.116)
    cube(p, trim, 0, 0.68, 0.074, w, 0.036, 0.09)
    cube(p, ivory, 0, -1.19, 0.108, w + 0.24, 0.115, 0.29, 0.018)
  }
  windowFrame(group(staticGroup, -3.21, 1.98, -2.19), 1.35)
  windowFrame(group(staticGroup, -3.99, 1.98, -0.14, Math.PI / 2), 2.88)
  for (const x of [-3.94, -2.52]) {
    for (let j = 0; j < 6; j++) {
      const o = cyl(
        staticGroup,
        j % 2 ? '#ebd6b3' : '#fff4d4',
        x + (j - 3) * 0.047,
        1.77,
        -1.97 + Math.sin(j * 2) * 0.035,
        0.053,
        0.086,
        2.98,
      )
      o.rotation.z = (j - 3) * 0.022
    }
  }
  pole(staticGroup, brass, [-4, 3.26, -1.96], [-2.33, 3.26, -1.96], 0.025)
  ball(staticGroup, brass, -2.33, 3.26, -1.96, 0.057, 0.057, 0.057)
  // Cabinetry
  const casework = group(staticGroup, -0.38, 0, -1.89)
  cube(casework, dark, 0, 1.36, -0.22, 3.91, 2.64, 0.11)
  for (const x of [-1.935, -0.645, 0.645, 1.935]) {
    cube(casework, walnut, x, 1.35, 0, 0.083, 2.64, 0.53)
    cube(casework, honey, x, 1.36, 0.278, 0.099, 2.61, 0.052, 0.01)
    cube(casework, edge, x - 0.028, 1.38, 0.309, 0.011, 2.52, 0.012)
  }
  for (let i = 0; i < 5; i++) {
    const y = rowY(i - 1) - 0.035
    cube(casework, walnut, 0, y, 0, 3.93, 0.07, 0.55)
    cube(casework, honey, 0, y, 0.277, 3.91, 0.065, 0.04, 0.01)
    cube(casework, edge, 0, y + 0.023, 0.302, 3.92, 0.014, 0.012)
  }
  for (const [y, h, w, m] of [
    [2.69, 0.12, 4.04, honey],
    [2.774, 0.054, 4.16, edge],
    [2.631, 0.032, 3.99, dark],
    [0.075, 0.15, 3.97, walnut],
    [0.155, 0.037, 4.01, honey],
  ] as const)
    cube(casework, m, 0, y, 0, w, h, 0.67, 0.012)
  for (let j = 0; j < 6; j++) {
    const x = (j - 2.5) * 0.645
    cube(casework, honey, x, 0.349, 0.06, 0.629, 0.34, 0.43, 0.012)
    cube(casework, walnut, x, 0.35, 0.28, 0.54, 0.249, 0.018, 0.008)
    cube(casework, honey, x, 0.35, 0.292, 0.516, 0.224, 0.014, 0.008)
    cube(casework, brass, x, 0.38, 0.323, 0.16, 0.074, 0.033, 0.012)
    cube(casework, cream, x, 0.384, 0.343, 0.12, 0.038, 0.005)
    pole(casework, brass, [x - 0.066, 0.31, 0.36], [x + 0.066, 0.31, 0.36], 0.012)
    for (const a of [-0.065, 0.065]) pole(casework, brass, [x + a, 0.31, 0.3], [x + a, 0.31, 0.36], 0.013)
  }
  shade(casework, 0, 0.2, 5, 1.6)
  const carpet = plane(staticGroup, paint(1536, 1024, rug), 0.04, 0.009, 0.96, 4.94, 3.05, true)
  for (let j = 0; j < 104; j++)
    for (const x of [-2.46, 2.54])
      cube(staticGroup, cream, x, 0.009, -0.54 + j * 0.029, 0.135 + r() * 0.035, 0.01, 0.015)
  carpet.receiveShadow = true
  function plant(p: T.Group, s: number, count = 32) {
    p.scale.setScalar(s)
    cyl(p, '#b05432', 0, 0.235, 0, 0.285, 0.19, 0.47)
    cyl(p, '#d67647', 0, 0.444, 0, 0.305, 0.305, 0.093)
    cyl(p, '#5c3420', 0, 0.499, 0, 0.27, 0.27, 0.02)
    shade(p, 0, 0, 1, 0.86)
    for (let i = 0; i < count; i++) {
      const a = i * 2.39,
        t = 0.65 + r() * 0.94,
        X = Math.sin(a) * (0.14 + r() * 0.34),
        Z = Math.cos(a) * (0.14 + r() * 0.34)
      pole(p, '#435935', [0, 0.44, 0], [X, t, Z], 0.01)
      const leaf = ball(
        p,
        ['#37643b', '#749543', '#508247', '#95aa52', '#265842'][i % 5],
        X * 1.15,
        t + 0.075,
        Z * 1.15,
        0.103,
        0.255,
        0.025,
      )
      leaf.rotation.order = 'YXZ'
      leaf.rotation.y = a
      leaf.rotation.x = 0.46 + r() * 0.99
    }
  }
  plant(group(staticGroup, -3.34, 0, -0.92), 1.27)
  plant(group(staticGroup, -1.92, 2.794, -1.92), 0.33, 17)
  function stack(p: T.Group, n: number) {
    for (let i = 0; i < n; i++) {
      const book = group(p, 0, 0.035 + i * 0.073, 0, r() * 0.36 - 0.18),
        m = [green, '#bc4c30', '#d39739', '#2a4654'][i % 4]
      cube(book, cream, 0, 0, 0, 0.39, 0.057, 0.25)
      for (const y of [-0.03, 0.03]) cube(book, m, 0, y, 0, 0.42, 0.012, 0.278)
      cube(book, m, 0, 0, 0.136, 0.42, 0.069, 0.025, 0.01)
      cube(book, cream, 0.04, 0, 0.15, 0.21, 0.009, 0.005)
    }
  }
  stack(group(staticGroup, 1.08, 2.795, -1.91), 3)
  // Framed art
  function print(x: number, y: number, z: number, a: number, s: number) {
    const frame = group(staticGroup, x, y, z, a)
    frame.scale.setScalar(s)
    cube(frame, dark, 0, 0, 0, 1.08, 1.37, 0.073, 0.014)
    plane(frame, paint(480, 620, poster), 0, 0, 0.039, 1, 1.29)
  }
  print(2.63, 2.29, -2.125, 0, 0.94)
  print(3.93, 2.17, -0.33, -Math.PI / 2, 0.81)
  // Clock
  const clock = group(staticGroup, -0.36, 3.097, -1.91)
  cyl(clock, dark, 0, 0, 0, 0.268, 0.268, 0.12).rotation.x = Math.PI / 2
  plane(
    clock,
    paint(256, 256, (c) => {
      c.fillStyle = '#fff0c4'
      c.beginPath()
      c.arc(128, 128, 126, 0, 7)
      c.fill()
      c.translate(128, 128)
      c.fillStyle = '#433426'
      for (let i = 0; i < 12; i++) {
        c.rotate(Math.PI / 6)
        c.fillRect(-3, -111, 6, 18)
      }
      c.rotate(1.05)
      c.fillRect(-4, -87, 8, 100)
      c.rotate(-2.03)
      c.fillRect(-6, -66, 12, 76)
    }),
    0,
    0,
    0.061,
    0.48,
    0.48,
  ).material.alphaTest = 0.5
  for (let i of [-1, 1]) pole(clock, brass, [i * 0.173, -0.31, 0], [i * 0.11, -0.18, 0], 0.023)
  // Lounge chair and cushion
  const chair = group(staticGroup, -2.31, 0, 0.48, 0.58)
  shade(chair, 0, 0, 2.08, 1.53)
  for (const i of [-1, 1])
    for (const k of [-1, 1])
      pole(chair, dark, [i * 0.58, 0, k * 0.47], [i * 0.51, 0.39, k * 0.4], 0.045, 0.071)
  const fabric = '#cc632b',
    light = '#ed8a3c'
  cube(chair, fabric, 0, 0.398, 0, 1.41, 0.31, 1.12, 0.13)
  cube(chair, light, 0, 0.606, 0.09, 1.13, 0.253, 1.04, 0.118)
  cube(chair, fabric, 0, 0.967, -0.459, 1.39, 1.19, 0.36, 0.17).rotation.x = -0.18
  cube(chair, light, 0, 1.115, -0.288, 1.122, 0.884, 0.32, 0.15).rotation.x = -0.19
  for (const i of [-1, 1]) {
    cube(chair, fabric, i * 0.626, 0.655, 0.045, 0.26, 0.61, 1.137, 0.125)
    cube(chair, light, i * 0.63, 0.929, 0.046, 0.246, 0.11, 1.088, 0.052)
    for (const y of [1.06, 1.33])
      ball(chair, fabric, i * 0.23, y, -0.128 - (y - 1.06) * 0.19, 0.033, 0.033, 0.018)
  }
  const pillow = group(chair, -0.219, 1, 0.02, -0.1)
  pillow.rotation.z = 0.24
  pillow.rotation.x = -0.26
  cube(pillow, cream, 0, 0, 0, 0.626, 0.568, 0.265, 0.125)
  for (let i = -2; i <= 2; i++) cube(pillow, green, i * 0.095, 0, 0.132, 0.042, 0.443, 0.006, 0.002)
  const table = group(staticGroup, -1.17, 0, 0.163)
  shade(table, 0, 0, 0.98, 0.78)
  cyl(table, honey, 0, 0.668, 0, 0.406, 0.406, 0.071)
  cyl(table, walnut, 0, 0.613, 0, 0.356, 0.356, 0.046)
  for (let a = 0; a < 6; a += 2.0944)
    pole(
      table,
      walnut,
      [0.32 * Math.sin(a), 0, 0.32 * Math.cos(a)],
      [0.202 * Math.sin(a), 0.615, 0.202 * Math.cos(a)],
      0.029,
      0.046,
    )
  stack(group(table, -0.086, 0.705, -0.04, -0.25), 2)
  const cup = group(table, 0.154, 0.705, 0.161)
  cyl(cup, ivory, 0, 0.091, 0, 0.089, 0.072, 0.182)
  cyl(cup, dark, 0, 0.184, 0, 0.081, 0.081, 0.003)
  mesh(cup, new T.TorusGeometry(0.056, 0.013, 8, 20), ivory, 0.085, 0.092, 0)
  // Brass standard lamp
  const lamp = group(staticGroup, -2.76, 0, -0.76)
  cyl(lamp, brass, 0, 0.035, 0, 0.226, 0.25, 0.07)
  cyl(lamp, brass, 0, 1, 0, 0.023, 0.028, 2)
  const shadeMat = new T.MeshLambertMaterial({
    color: '#ffd99a',
    emissive: '#ffb64b',
    emissiveIntensity: 0.18,
    side: T.DoubleSide,
  })
  cyl(lamp, shadeMat, 0, 1.938, 0, 0.234, 0.391, 0.446, 48)
  for (let j = 0; j < 42; j++) {
    const a = (j * Math.PI) / 21
    pole(
      lamp,
      '#edc988',
      [0.393 * Math.cos(a), 1.716, 0.393 * Math.sin(a)],
      [0.235 * Math.cos(a), 2.16, 0.235 * Math.sin(a)],
      0.005,
    )
  }
  ball(lamp, brass, 0, 2.17, 0, 0.042, 0.057, 0.042)
  // Writing desk
  const desk = group(staticGroup, 2.689, 0, -1.332, -0.092)
  shade(desk, 0, 0, 2.96, 1.62)
  cube(desk, honey, 0, 0.917, 0, 2.18, 0.108, 1.02, 0.027)
  cube(desk, edge, 0, 0.944, 0.499, 2.162, 0.035, 0.024)
  for (let i of [-1, 1]) pole(desk, walnut, [-0.958, 0, i * 0.384], [-0.903, 0.9, i * 0.378], 0.053, 0.065)
  cube(desk, walnut, 0.707, 0.479, 0, 0.608, 0.789, 0.868, 0.023)
  for (let j = 0; j < 3; j++) {
    cube(desk, honey, 0.709, 0.23 + 0.251 * j, 0.449, 0.572, 0.232, 0.044, 0.013)
    ball(desk, brass, 0.709, 0.23 + 0.251 * j, 0.497, 0.038, 0.038, 0.042)
  }
  cube(desk, walnut, -0.271, 0.787, 0, 1.36, 0.162, 0.869)
  cube(desk, brass, -0.27, 0.789, 0.466, 0.245, 0.033, 0.033, 0.01)
  const pc = group(desk, -0.18, 0.973, -0.085, -0.087)
  cube(pc, trim, 0, 0.096, 0, 0.746, 0.19, 0.542, 0.032)
  cube(pc, ivory, 0, 0.472, 0, 0.731, 0.603, 0.54, 0.061)
  cube(pc, '#625846', 0, 0.482, 0.27, 0.624, 0.462, 0.036, 0.017)
  const display = paint(
    512,
    352,
    (c) => {
      c.fillStyle = '#163f37'
      c.fillRect(0, 0, 512, 352)
      c.fillStyle = '#fbe6ab'
      for (let i = 0; i < 2; i++) {
        c.save()
        c.translate(256, 124)
        c.scale(i ? 1 : -1, 1)
        for (let j = 0; j < 8; j++) c.fillRect(j * 10 + 5, -14 + Math.round(9 * Math.cos(j / 2)), 10, 75)
        c.restore()
      }
      c.font = 'bold 60px Georgia'
      c.textAlign = 'center'
      c.fillText('Qalam', 256, 276)
      for (let y = 0; y < 352; y += 4) {
        c.fillStyle = '#0a251d44'
        c.fillRect(0, y, 512, 1)
      }
    },
    false,
  )
  plane(pc, display, 0, 0.48, 0.291, 0.564, 0.397)
  cube(pc, '#302a20', 0.166, 0.101, 0.272, 0.285, 0.022, 0.004)
  cube(pc, '#92c459', -0.286, 0.102, 0.272, 0.039, 0.019, 0.008)
  cube(pc, trim, 0, 0.025, 0.423, 0.681, 0.048, 0.24, 0.015)
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 4; j++)
      cube(pc, ivory, (i - 5.5) * 0.052, 0.056, 0.337 + 0.051 * j, 0.046, 0.022, 0.043)
  stack(group(desk, 0.676, 0.973, -0.057, 0.13), 3)
  plant(group(desk, 0.703, 1.19, -0.075), 0.412, 18)
  const banker = group(desk, -0.821, 0.973, 0.027)
  cyl(banker, brass, 0, 0.038, 0, 0.176, 0.203, 0.076)
  cyl(banker, brass, 0, 0.327, 0, 0.019, 0.028, 0.594)
  cube(banker, green, 0, 0.588, 0.047, 0.444, 0.24, 0.291, 0.104)
  cube(banker, shadeMat, 0, 0.491, 0.047, 0.4, 0.064, 0.25, 0.03)
  pole(banker, brass, [0.169, 0.507, 0.069], [0.169, 0.292, 0.069], 0.006)
  const stool = group(staticGroup, 2.06, 0, -0.175, 0.24)
  shade(stool, 0, 0, 1.29, 0.93)
  for (let i of [-1, 1])
    for (let j of [-1, 1])
      pole(stool, dark, [i * 0.32, 0, j * 0.275], [i * 0.244, 0.568, j * 0.195], 0.034, 0.049)
  cyl(stool, walnut, 0, 0.562, 0, 0.39, 0.375, 0.081)
  cyl(stool, green, 0, 0.622, 0, 0.366, 0.39, 0.103)
  for (let i of [-1, 1]) pole(stool, walnut, [i * 0.26, 0.519, 0.212], [i * 0.26, 1.082, 0.33], 0.034)
  cube(stool, honey, 0, 1.012, 0.33, 0.774, 0.24, 0.085, 0.042).rotation.x = 0.19
  const bin = group(staticGroup, binX, 0, binZ)
  shade(bin, 0, 0, 0.91, 0.74)
  mesh(
    bin,
    new T.CylinderGeometry(0.257, 0.176, 0.476, 36, 1, true),
    new T.MeshLambertMaterial({ color: '#885128', side: T.DoubleSide }),
    0,
    0.239,
    0,
  )
  for (let j = 0; j < 26; j++) {
    const a = (j * Math.PI) / 13
    pole(
      bin,
      honey,
      [0.175 * Math.sin(a), 0.02, 0.175 * Math.cos(a)],
      [0.262 * Math.sin(a), 0.477, 0.262 * Math.cos(a)],
      0.012,
    )
  }
  for (let j = 0; j < 12; j++)
    mesh(
      bin,
      new T.TorusGeometry(0.18 + j * 0.0077, 0.013, 6, 32),
      j % 2 ? edge : honey,
      0,
      0.025 + j * 0.04,
      0,
    ).rotation.x = Math.PI / 2
  cyl(bin, dark, 0, 0.016, 0, 0.18, 0.18, 0.032)
  const actions: Record<string, T.Group> = { chair, pc, lamp, banker, bin, table, clock }
  // Batch non-interactive meshes by material to keep the room cheap to draw.
  for (const o of Object.values(actions)) scene.attach(o)
  staticGroup.updateMatrixWorld(true)
  const batches = new Map<T.Material, T.BufferGeometry[]>()
  staticGroup.traverse((o) => {
    if (!(o instanceof T.Mesh) || !o.castShadow || !o.receiveShadow) return
    const m = o.material
    const list = batches.get(m) || []
    list.push((o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld))
    batches.set(m, list)
    o.visible = false
    o.geometry.dispose()
  })
  for (const [m, list] of batches) {
    mesh(scene, mergeGeometries(list), m, 0, 0, 0)
    list.forEach((g) => g.dispose())
  }
  const hemi = new T.HemisphereLight(0xfff6e7, 0xffdac5, 1.73)
  const sun = new T.DirectionalLight(0xffeed5, 2.14)
  sun.position.set(-4.6, 6.1, 3.8)
  sun.target.position.set(0, 1, -1)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.009
  sun.shadow.bias = -0.00019
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 4, bottom: -4, near: 0.5, far: 18 })
  sun.shadow.camera.updateProjectionMatrix()
  const lights = [new T.PointLight(0xffae54, 1, 5), new T.PointLight(0xffc568, 1, 4)]
  lights[0].position.set(-2.66, 1.69, -0.64)
  lights[1].position.set(1.92, 1.43, -1.01)
  scene.add(hemi, sun, sun.target, ...lights)
  return {
    actions,
    sun,
    light(n: number) {
      hemi.intensity = 1.73 - n * 0.89
      hemi.color.set(0xfff6e7).lerp(new T.Color(0x93adff), n)
      sun.intensity = 2.14 - 1.67 * n
      sun.color.set(0xffeed5).lerp(new T.Color(0xa3baff), n)
      sky.color.set(0xffffff).lerp(new T.Color(0x314d85), n)
      shadeMat.emissiveIntensity = 0.18 + n * 1.3
      lights[0].intensity = 0.34 + n * 6
      lights[1].intensity = 0.17 + n * 3.4
    },
  }
}
