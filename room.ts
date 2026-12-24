import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { paint, rand, wood, quotation, floor, rug } from './art'
import { bakeContacts } from './occlusion'
import { skyline } from './skyline'
import { books, color } from './library'
export const bayX = (bay: number) => -1.67 + bay * 1.29
export const rowY = (row: number) => 2.126 - 0.51 * row
export const shelfZ = -1.61
export const binX = 3.05,
  binZ = -0.31
type Mat = string | T.Material
export function room(scene: T.Scene, renderer:T.WebGLRenderer, lowPower:boolean, invalidate: () => void) {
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
  const sky = skyline()
  const wall = '#a7b79e',
    rail = '#5e7e6c',
    trim = '#eee0bc'
  const planks = paint(2048,2048,floor).map
  const ground = cube(staticGroup, new T.MeshStandardMaterial({map:planks,bumpMap:planks,bumpScale:.006,roughness:.63}), 0, -.055,1.9,8,.11,8.3)
  ground.castShadow=false
  for (let i = 0; i < 4; i++) {
    const side = group(
      staticGroup,
      [0, -4, 4, 0][i],
      0,
      [-2.2, 1.88, 1.88, 5.96][i],
      [0, Math.PI / 2, -Math.PI / 2, Math.PI][i],
    )
    // Leave real openings in the shadow casters at both windows.
    if (i<2) {
      const center = i===0 ? -3.21 : 2.02
      const half = i===0 ? .675 : 1.44
      const left=center-half, right=center+half
      cube(side,wall,(left-4.1)/2,2.12,-.06,left+4.1,4.3,.12)
      cube(side,wall,(right+4.1)/2,2.12,-.06,4.1-right,4.3,.12)
      cube(side,wall,center,.4,-.06,2*half,.82,.12)
      cube(side,wall,center,3.71,-.06,2*half,1.12,.12)
    } else cube(side,wall,0,2.12,-.06,8.2,4.3,.12)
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
  }
  cube(staticGroup, ivory, 0, 3.64, 1.88, 8, 0.18, 8.2)
  function windowFrame(p: T.Group, w: number) {
    plane(p, sky, 0, 0, 0.025, w, 2.35).receiveShadow = false
    for (let j = -1; j <= 1; j++) {
      if (!j && w < 2) continue
      const x = (w * j) / 2
      cube(p, ivory, x, 0, 0.064, j ? 0.073 : 0.048, 2.41, 0.115, 0.009)
      cube(p, '#b39d7c', x - 0.02, 0, 0.123, 0.008, 2.37, 0.006)
    }
    for (const j of [-1, 1]) cube(p, ivory, 0, j * 1.17, 0.082, w + 0.13, 0.085, 0.116, 0.01)
    cube(p, trim, 0, 0.54, 0.074, w, 0.046, 0.09)
    cube(p, ivory, 0, -1.19, 0.108, w + 0.24, 0.115, 0.29, 0.018)
  }
  windowFrame(group(staticGroup, -3.21, 1.98, -2.19), 1.35)
  windowFrame(group(staticGroup, -3.99, 1.98, -0.14, Math.PI / 2), 2.88)
  for (const x of [-3.83, -2.61]) {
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
  const carpet = plane(staticGroup, paint(1536, 1024, rug), 0.04, 0.009, 0.96, 4.94, 3.05, true)
  for (let j = 0; j < 104; j++)
    for (const x of [-2.46, 2.54])
      cube(staticGroup, cream, x, 0.009, -0.54 + j * 0.029, 0.135 + r() * 0.035, 0.01, 0.015)
  carpet.receiveShadow = true

  // A shared vein texture on tapered, folded leaves. Each petiole starts on a branch.
  const foliage = ['#346648', '#668744', '#8da752'].map((color) => {
    const mat = paint(96, 192, (c) => {
      const g = c.createLinearGradient(0, 0, 96, 0)
      g.addColorStop(0, '#babba2')
      g.addColorStop(0.49, '#fffde7')
      g.addColorStop(0.51, '#dadfc2')
      g.addColorStop(1, '#a4b197')
      c.fillStyle = g
      c.fillRect(0, 0, 96, 192)
      c.strokeStyle = '#efefb496'
      c.lineWidth = 2
      c.beginPath()
      c.moveTo(48, 192)
      c.lineTo(48, 1)
      c.stroke()
      c.lineWidth = 1
      for (let y = 16; y < 192; y += 15)
        for (const x of [0, 96]) {
          c.beginPath()
          c.moveTo(48, y)
          c.quadraticCurveTo((x + 48) / 2, y - 5, x, y - 32)
          c.stroke()
        }
    })
    mat.color.set(color)
    mat.side = T.DoubleSide
    return mat
  })
  function plant(p: T.Group, s: number, count = 42) {
    const tall = s > 0.8,
      random = rand(count)
    p.scale.setScalar(s)
    if(s<.34) shade(p, 0, 0, 0.95, 0.84, 0.004)
    cyl(p, '#934427', 0, 0.026, 0, 0.256, 0.238, 0.052)
    cyl(p, '#b85d39', 0, 0.25, 0, 0.287, 0.192, 0.415)
    cyl(p, '#d67b4e', 0, 0.457, 0, 0.302, 0.299, 0.073)
    cyl(p, '#452c22', 0, 0.496, 0, 0.266, 0.266, 0.013)
    mesh(p, new T.TorusGeometry(0.284, 0.021, 8, 36), '#d67b4e', 0, 0.494, 0).rotation.x = Math.PI / 2
    const stems = tall ? 5 : 3
    for (let j = 0; j < stems; j++) {
      const a = j * 2.4,
        height = (tall ? 1.84 : 1.025) * (1 - 0.095 * j)
      const point = (t: number) =>
        new T.Vector3(
          Math.cos(a) * (0.031 + j * 0.065 * t * t) + Math.sin(t * 5) * 0.028,
          0.5 + height * t,
          Math.sin(a) * (0.035 + j * 0.071 * t * t) + Math.sin(t * 4) * 0.019,
        )
      for (let k = 0; k < 5; k++)
        pole(
          p,
          '#625336',
          point(k / 5).toArray(),
          point((k + 1) / 5).toArray(),
          0.024 - k * 0.004,
          0.02 - k * 0.004,
        )
      for (let i = j; i < count; i += stems) {
        const t = 0.25 + (0.75 * (i - j)) / (Math.floor((count - 1 - j) / stems) * stems)
        const direction = a + i * 2.4,
          length = (0.3 + random() * 0.14) * (1.09 - 0.16 * t)
        const start = point(t),
          base = start
            .clone()
            .add(new T.Vector3(0.069 * Math.sin(direction), 0.08, 0.069 * Math.cos(direction)))
        pole(p, '#698343', start.toArray(), base.toArray(), 0.008, 0.005)
        const blade = new T.PlaneGeometry(1, 1, 4, 9),
          pos = blade.attributes.position
        const lift = 0.45 * t + 0.45 * random(),
          twist = (random() - 0.5) * 0.5
        for (let k = 0; k < pos.count; k++) {
          const u = pos.getX(k) * 2,
            v = 0.5 - pos.getY(k)
          const profile = Math.pow(Math.sin(v * Math.PI), 0.7)
          const arch = lift * v + 0.2 * Math.sin(v * Math.PI) - 0.37 * v * v
          const curl = profile * (0.078 * Math.abs(u) + twist * u * v)
          pos.setXYZ(k, length * 0.32 * u * profile, length * (arch + curl), length * v)
        }
        blade.computeVertexNormals()
        const leaf = mesh(p, blade, foliage[t > 0.91 ? 2 : i % 2], base.x, base.y, base.z)
        leaf.rotation.y = direction
      }
    }
  }
  plant(group(staticGroup, -3.38, 0, -0.18), 0.97)
  plant(group(staticGroup, -1.92, 2.794, -1.92), 0.32, 17)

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
  // Hide each set of ornaments when its compartment fills up.
  const ornaments = Array.from({ length: 12 }, (_, i) =>
    group(scene, bayX(Math.floor(i / 4)), rowY(i % 4), -1.85),
  )
  const inset = paint(
    512,
    180,
    (c) => {
      const g = c.createLinearGradient(0, 0, 0, 180)
      g.addColorStop(0, '#190804b0')
      g.addColorStop(0.31, '#59210022')
      g.addColorStop(0.84, '#6a2d1610')
      g.addColorStop(1, '#14020399')
      c.fillStyle = g
      c.fillRect(0, 0, 512, 180)
      const sides = c.createLinearGradient(0, 0, 512, 0)
      sides.addColorStop(0, '#1708068c')
      sides.addColorStop(0.14, '#17060200')
      sides.addColorStop(0.86, '#17060200')
      sides.addColorStop(1, '#1708068c')
      c.fillStyle = sides
      c.fillRect(0, 0, 512, 180)
    },
    false,
  )
  inset.transparent = true
  inset.depthWrite = false
  const led = new T.MeshBasicMaterial({ color: '#ffdfa9' })
  const shelfGlow = paint(
    128,
    64,
    (c) => {
      const glow = c.createLinearGradient(0, 0, 0, 64)
      glow.addColorStop(0, '#ffb06080')
      glow.addColorStop(0.5, '#ff983022')
      glow.addColorStop(1, '#faab5100')
      c.fillStyle = glow
      c.fillRect(0, 0, 128, 64)
    },
    false,
  )
  shelfGlow.transparent = true
  shelfGlow.depthWrite = false
  for (const o of ornaments) {
    plane(staticGroup, inset, o.position.x, o.position.y + 0.22, -2.048, 1.21, 0.44)
    plane(staticGroup, shelfGlow, o.position.x, o.position.y + 0.226, -2.045, 1.2, 0.425)
    cube(staticGroup, led, o.position.x, o.position.y + 0.427, -1.705, 1.164, 0.008, 0.018).castShadow = false
  }
  function vase(p: T.Group, x: number, s: number, tint: string) {
    const g = group(p, x, 0, 0)
    g.scale.setScalar(s)
    const path = [
      [0, 0],
      [0.074, 0],
      [0.084, 0.014],
      [0.101, 0.06],
      [0.111, 0.119],
      [0.105, 0.164],
      [0.085, 0.202],
      [0.044, 0.237],
      [0.04, 0.28],
      [0.047, 0.286],
      [0.047, 0.294],
      [0.036, 0.294],
      [0.033, 0.272],
      [0.028, 0.23],
      [0, 0.185],
    ]
    mesh(
      g,
      new T.LatheGeometry(
        path.map(([a, b]) => new T.Vector2(a, b)),
        32,
      ),
      new T.MeshStandardMaterial({ color: tint, roughness: 0.31, side: T.DoubleSide }),
      0,
      0,
      0,
    )
    for (const y of [0.058, 0.068, 0.078])
      mesh(g, new T.TorusGeometry(0.101 + (y - 0.058) * 0.22, 0.002, 6, 32), brass, 0, y, 0).rotation.x =
        Math.PI / 2
    shade(g, 0, 0, 0.38, 0.27, 0.002)
  }
  vase(ornaments[0], -0.23, 1.12, '#38827b')
  vase(ornaments[0], 0.016, 0.73, '#ffe5bb')
  plant(group(ornaments[8], 0.21, 0, 0), 0.21, 17)
  vase(ornaments[8], -0.04, 0.75, '#386c7a')
  function archive(p: T.Group, x: number, w: number, tint: string) {
    cube(p, tint, x, 0.106, 0, w, 0.212, 0.33, 0.009)
    cube(p, tint, x, 0.223, 0, w + 0.018, 0.04, 0.344, 0.007)
    cube(p, brass, x, 0.13, 0.168, 0.137, 0.066, 0.007, 0.003)
    cube(p, ivory, x, 0.13, 0.173, 0.115, 0.046, 0.005)
    cube(p, dark, x, 0.071, 0.18, 0.105, 0.019, 0.022, 0.006)
  }
  archive(ornaments[3], -0.258, 0.476, '#344957')
  archive(ornaments[3], 0.256, 0.476, '#47746e')
  archive(ornaments[11], 0.2, 0.589, '#965238')
  const model = ornaments[10]
  cyl(model, walnut, 0, 0.024, 0, 0.15, 0.161, 0.048)
  const orbit = group(model, 0, 0.216, 0, -0.35)
  for (let j = 0; j < 3; j++)
    mesh(orbit, new T.TorusGeometry(0.162 - j * 0.012, 0.008, 8, 44), brass, 0, 0, 0).rotation.set(
      0.25 + j * 0.86,
      j * 0.65,
      0,
    )
  ball(orbit, green, 0, 0, 0, 0.079, 0.079, 0.079)
  pole(model, brass, [0, 0.035, 0], [0, 0.216, 0], 0.012)
  const stereo = ornaments[2]
  cube(stereo, walnut, -0.026, 0.14, 0, 0.611, 0.28, 0.28, 0.032)
  cube(stereo, '#f2c48a', -0.026, 0.14, 0.141, 0.558, 0.234, 0.013, 0.006)
  for (let j = 0; j < 19; j++)
    cube(stereo, '#433930', -0.266 + 0.016 * j, 0.14, 0.152, 0.009, 0.178, 0.01, 0.004)
  cube(stereo, '#1e3743', 0.145, 0.187, 0.15, 0.156, 0.064, 0.012)
  for (let a = 0; a < 10; a++)
    cube(stereo, cream, 0.082 + 0.014 * a, 0.188, 0.158, 0.004, a % 3 ? 0.014 : 0.034, 0.004)
  for (const x of [0.1, 0.195])
    cyl(stereo, brass, x, 0.089, 0.161, 0.031, 0.031, 0.033).rotation.x = Math.PI / 2
  function print(x: number, y: number, z: number, a: number, s: number, art: T.Material) {
    const frame = group(staticGroup, x, y, z, a)
    frame.scale.setScalar(s)
    cube(frame, dark, 0, 0, 0, 1.09, 1.38, 0.073, 0.014)
    cube(frame, brass, 0, 0, 0.037, 1.016, 1.306, 0.009, 0.004)
    plane(frame, art, 0, 0, 0.043, 1, 1.29)
  }
  print(
    2.65,
    2.53,
    -2.16,
    0,
    0.87,
    quotation('Warren Buffett', ['Our favorite', 'holding period', 'is forever.'], '#fff3d8', '#142d28'),
  )
  print(
    3.96,
    2.23,
    -0.33,
    -Math.PI / 2,
    0.93,
    quotation(
      'Steve Jobs',
      ['The only way', 'to do great work', 'is to love', 'what you do.'],
      '#163938',
      '#fff1d3',
    ),
  )
  print(
    0,
    2.13,
    5.92,
    Math.PI,
    1.35,
    quotation(
      'Benjamin Graham',
      ['Price is what', 'you pay.', 'Value is what', 'you get.'],
      '#f8e9cf',
      '#53301c',
    ),
  )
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
    }),
    0,
    0,
    0.061,
    0.48,
    0.48,
  ).material.alphaTest = 0.5
  mesh(clock, new T.TorusGeometry(0.25, 0.01, 10, 64), brass, 0, 0, 0.065)
  function hand(length: number, width: number, z: number, material: Mat) {
    const pivot = group(clock, 0, 0, z)
    cube(pivot, material, 0, length * 0.4, 0, width, length * 1.2, 0.004, 0.002).castShadow = false
    return pivot
  }
  const hours = hand(0.129, 0.018, 0.071, '#272019'),
    minutes = hand(0.195, 0.012, 0.078, '#272019'),
    seconds = hand(0.21, 0.006, 0.085, '#bb3520')
  ball(clock, brass, 0, 0, 0.094, 0.021, 0.021, 0.009)
  function updateClock(now: Date) {
    const m = now.getMinutes() + now.getSeconds() / 60
    seconds.rotation.z = (-now.getSeconds() * Math.PI) / 30
    minutes.rotation.z = (-m * Math.PI) / 30
    hours.rotation.z = (-((now.getHours() % 12) + m / 60) * Math.PI) / 6
  }
  for (let i of [-1, 1]) pole(clock, brass, [i * 0.173, -0.31, 0], [i * 0.11, -0.18, 0], 0.023)
  // Lounge chair and cushion
  const chair = group(staticGroup, -2.42, 0, .52, .37)
  for (const i of [-1, 1])
    for (const k of [-1, 1])
      pole(chair, dark, [i * 0.58, 0, k * 0.47], [i * 0.51, 0.39, k * 0.4], 0.045, 0.071)
  const fabric = new T.MeshStandardMaterial({color:'#b9572c',roughness:.76})
  const light = new T.MeshStandardMaterial({color:'#dd7841',roughness:.61})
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
  const pillow = group(chair, -0.15, 1.008, 0.036, -0.1)
  pillow.rotation.z = 0.12
  pillow.rotation.x = -0.37
  const linen = paint(512, 512, (c) => {
    c.fillStyle = '#f9e5c2'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 6; i++) {
      c.fillStyle = '#285151'
      c.fillRect(47 + i * 77, 0, 28, 512)
      c.fillStyle = '#b47646'
      c.fillRect(38 + i * 77, 0, 4, 512)
    }
    c.fillStyle = '#fff8e328'
    for (let x = 0; x < 512; x += 4) {
      c.fillRect(x, 0, 1, 512)
      c.fillRect(0, x, 512, 1)
    }
  })
  cube(pillow, linen, 0, 0, 0, 0.615, 0.558, 0.266, 0.124)
  for (const side of [-1, 1]) {
    const seam = new T.CatmullRomCurve3(
      [
        [-0.42, 0.999],
        [0.34, 1],
        [0.54, 0.81],
        [0.55, -0.8],
        [0.4, -1],
        [-0.41, -1],
        [-0.55, -0.8],
        [-0.55, 0.8],
      ].map(([u, v]) => new T.Vector3(u, v * 0.46, side * 0.05)),
      true,
      'catmullrom',
      0.14,
    )
    mesh(chair, new T.TubeGeometry(seam, 80, 0.007, 6, true), '#f2a460', 0, 0.61, 0.09).rotation.x =
      Math.PI / 2
  }
  const table = group(staticGroup, -.96, 0, .49)
  const tableTop=cyl(table, honey.clone(), 0, 0.668, 0, 0.406, 0.406, 0.071,64)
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
  stack(group(table, -0.1, 0.705, -0.096, -0.12), 2)
  const cup = group(table, 0.182, 0.705, 0.142)
  cyl(cup, ivory, 0, 0.091, 0, 0.089, 0.072, 0.182)
  cyl(cup, '#3a1d10', 0, 0.183, 0, 0.081, 0.081, 0.003)
  mesh(cup, new T.TorusGeometry(0.085, 0.005, 8, 36), ivory, 0, 0.184, 0).rotation.x = Math.PI / 2
  mesh(cup, new T.TorusGeometry(0.073, 0.002, 8, 36), '#aa784e', 0, 0.185, 0).rotation.x = Math.PI / 2
  mesh(cup, new T.TorusGeometry(0.056, 0.013, 8, 20), ivory, 0.085, 0.092, 0)
  // Brass standard lamp
  const lamp = group(staticGroup, -2.79, 0, -1.23)
  cyl(lamp, brass, 0, 0.035, 0, 0.226, 0.25, 0.07)
  cyl(lamp, brass, 0, 1, 0, 0.023, 0.028, 2)
  const shadeMat = new T.MeshLambertMaterial({
    color: '#ffd99a',
    emissive: '#ffb64b',
    emissiveIntensity: 0.18,
    side: T.DoubleSide,
  })
  mesh(lamp, new T.CylinderGeometry(0.234, 0.391, 0.446, 84, 1, true), shadeMat, 0, 1.938, 0)
  for (const [radius, y] of [
    [0.234, 2.161],
    [0.391, 1.715],
  ]) {
    mesh(lamp, new T.TorusGeometry(radius, 0.009, 6, 64), brass, 0, y, 0).rotation.x = Math.PI / 2
  }
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3
    pole(lamp, brass, [0, 2.13, 0], [0.234 * Math.cos(a), 2.16, 0.234 * Math.sin(a)], 0.005)
  }
  cyl(lamp, brass, 0, 2.055, 0, 0.014, 0.014, 0.21)
  ball(lamp, shadeMat, 0, 1.899, 0, 0.087, 0.127, 0.087)
  for (let j = 0; j < 42; j++) {
    const a = (j * Math.PI) / 21
    pole(
      lamp,
      shadeMat,
      [0.393 * Math.cos(a), 1.716, 0.393 * Math.sin(a)],
      [0.235 * Math.cos(a), 2.16, 0.235 * Math.sin(a)],
      0.005,
    )
  }
  ball(lamp, brass, 0, 2.17, 0, 0.042, 0.057, 0.042)
  // Writing desk
  const desk = group(staticGroup, 2.689, 0, -1.332, -0.092)
  const deskTop=cube(desk, honey.clone(), 0, 0.917, 0, 2.18, 0.108, 1.02, 0.027)
  cube(desk, edge, 0, 0.944, 0.499, 2.162, 0.035, 0.024)
  for (let i of [-1, 1]) pole(desk, walnut, [-0.958, 0, i * 0.384], [-0.903, 0.9, i * 0.378], 0.053, 0.065)
  cube(desk,dark,.707,.043,0,.54,.086,.795,.011)
  cube(desk, walnut, 0.707, 0.479, 0, 0.608, 0.789, 0.868, 0.023)
  for (let j = 0; j < 3; j++) {
    cube(desk, honey, 0.709, 0.23 + 0.251 * j, 0.449, 0.572, 0.232, 0.044, 0.013)
    ball(desk, brass, 0.709, 0.23 + 0.251 * j, 0.497, 0.038, 0.038, 0.042)
  }
  cube(desk, walnut, -0.271, 0.787, 0, 1.36, 0.162, 0.869)
  cube(desk, brass, -0.27, 0.789, 0.466, 0.245, 0.033, 0.033, 0.01)
  const pc = group(desk, -0.025, 0.973, -0.14, -0.08)
  const aluminum = new T.MeshStandardMaterial({ color: '#d3dfed', metalness: 0.24, roughness: 0.32 })
  cube(pc, aluminum, 0, 0.013, -0.012, 0.394, 0.026, 0.272, 0.012)
  cube(pc, aluminum, 0, 0.168, -0.073, 0.198, 0.315, 0.033, 0.012).rotation.x = -0.17
  const monitor = group(pc, 0, 0.478, 0)
  monitor.rotation.x = -0.073
  cube(monitor, aluminum, 0, 0, 0, 1.068, 0.694, 0.04, 0.019)
  cube(monitor, '#f6f8fb', 0, 0.042, 0.019, 1.055, 0.599, 0.009, 0.004)
  cube(monitor, '#8aa8c2', 0, -0.298, 0.022, 1.053, 0.09, 0.008, 0.003)
  ball(monitor, '#151c26', 0, 0.329, 0.026, 0.006, 0.006, 0.003)
  const display = paint(
    1024,
    576,
    (c) => {
      const grad = c.createLinearGradient(0, 0, 1024, 576)
      grad.addColorStop(0, '#224cb8')
      grad.addColorStop(0.5, '#9fb7fc')
      grad.addColorStop(1, '#e089b5')
      c.fillStyle = grad
      c.fillRect(0, 0, 1024, 576)
      c.fillStyle = '#f8f9ff'
      c.beginPath()
      c.roundRect(37, 26, 950, 514, 25)
      c.fill()
      ;['#ff6258', '#ffbc32', '#28c840'].forEach((col, i) => {
        c.fillStyle = col
        c.beginPath()
        c.arc(77 + 29 * i, 60, 9, 0, 7)
        c.fill()
      })
      c.fillStyle = '#162036'
      c.font = 'bold 49px Arial'
      c.fillText('Catalogue', 75, 145)
      c.fillStyle = '#647189'
      c.font = '27px Arial'
      c.fillText(books.length + ' books', 814, 142)
      books.slice(0, 5).forEach((b, i) => {
        const x = 76 + i * 179
        c.fillStyle = color(b)
        c.fillRect(x, 187, 154, 226)
        c.fillStyle = '#141d30'
        c.font = 'bold 19px Arial'
        c.fillText(b.title, x, 453, 157)
        c.fillStyle = '#69728a'
        c.font = '17px Arial'
        c.fillText(b.author, x, 481, 154)
        if (b.cover) {
          const image = new Image()
          image.onload = () => {
            c.drawImage(image, x, 187, 154, 226)
            display.map!.needsUpdate = true
            invalidate()
          }
          image.src = b.cover
        }
      })
    },
    false,
  )
  const screen = plane(monitor, display, 0, 0.041, 0.026, 1.015, 0.565) as T.Mesh<T.PlaneGeometry>

  // Key caps share a single texture and draw call. Dimensions are in key pitches.
  const keyboard = group(pc, -0.045, 0.016, 0.384)
  keyboard.rotation.x = 0.035
  cube(keyboard, aluminum, 0, 0, 0, 0.692, 0.021, 0.27, 0.01)
  cube(keyboard, '#b6bfc8', 0, 0.01, 0, 0.676, 0.003, 0.257, 0.001)
  const caps: T.BufferGeometry[] = []
  const keyMap = paint(1500, 570, (c) => {
    c.fillStyle = '#fcfcfe'
    c.fillRect(0, 0, 1500, 570)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#39414a'
    function key(label: string, x: number, z: number, w = 1, h = 1) {
      const cap = new RoundedBoxGeometry((w - 0.07) * 0.045, 0.009, (h - 0.07) * 0.045, 1, 0.004)
      cap.translate((x + w / 2 - 7.5) * 0.045, 0.016, (z + h / 2 - 2.85) * 0.045)
      const { position, uv } = cap.attributes
      for (let i = 0; i < position.count; i++)
        uv.setXY(i, position.getX(i) / 0.675 + 0.5, 0.5 - position.getZ(i) / 0.2565)
      caps.push(cap)
      c.font = (label.length > 1 || h < 1 ? '22px' : '32px') + ' "Segoe UI",Arial'
      c.fillText(label, 100 * (x + w / 2), 100 * (z + h / 2), w * 85)
    }
    function row(z: number, labels: (string | [string, number])[]) {
      let x = 0
      for (const item of labels) {
        const [label, w] = typeof item === 'string' ? ([item, 1] as const) : item
        key(label, x, z, w, z === 0 ? 0.7 : 1)
        x += w
      }
    }
    row(0, [['esc', 1.5], ...Array.from({ length: 12 }, (_, i) => 'F' + (i + 1)), ['◉', 1.5]])
    row(0.7, ['~', ...'1234567890-=', ['delete', 2]])
    row(1.7, [['tab', 1.5], ...'QWERTYUIOP[]', ['\\', 1.5]])
    row(2.7, [['caps lock', 1.75], ...'ASDFGHJKL;', "'", ['return', 2.25]])
    row(3.7, [['shift', 2.25], ...'ZXCVBNM,./', ['shift', 2.75]])
    row(4.7, ['fn', '⌃', '⌥', ['⌘', 1.25], ['', 5.5], ['⌘', 1.25], '⌥', '←'])
    key('↑', 13, 4.7, 1, 0.5)
    key('↓', 13, 5.2, 1, 0.5)
    key('→', 14, 4.7)
  })
  mesh(keyboard, mergeGeometries(caps), keyMap, 0, 0, 0)
  caps.forEach((cap) => cap.dispose())
  ball(pc, aluminum, 0.411, 0.021, 0.355, 0.059, 0.02, 0.105)
  ball(pc, '#f7faff', 0.411, 0.027, 0.355, 0.06, 0.028, 0.106)
  plant(group(desk, 0.802, 0.972, -0.187), 0.342, 21)
  stack(group(desk, 0.823, 0.972, 0.218, 0.07), 2)

  const banker = group(desk, -0.87, 0.973, -0.085)
  banker.scale.setScalar(0.88)
  cyl(banker, brass, 0, 0.038, 0, 0.176, 0.203, 0.076)
  cyl(banker, brass, 0, 0.205, 0, 0.019, 0.028, 0.288)
  const glass = new T.MeshStandardMaterial({ color: '#1a6148', roughness: 0.21, emissive: '#104929' })
  for (const sign of [-1, 1]) {
    pole(banker, brass, [0, 0.34, 0], [sign * 0.242, 0.434, 0], 0.012)
    pole(banker, brass, [sign * 0.242, 0.434, 0], [sign * 0.242, 0.582, 0.047], 0.012)
    cyl(banker, brass, sign * 0.233, 0.582, 0.047, 0.03, 0.03, 0.055).rotation.z = Math.PI / 2
  }
  cube(banker, glass, 0, 0.59, 0.047, 0.444, 0.211, 0.291, 0.094)
  cube(banker, glass, 0, 0.511, 0.047, 0.46, 0.044, 0.308, 0.021)
  cube(banker, shadeMat, 0, 0.488, 0.047, 0.416, 0.021, 0.266, 0.01)
  pole(banker, brass, [0.169, 0.488, 0.104], [0.169, 0.292, 0.104], 0.004)
  ball(banker, brass, 0.169, 0.29, 0.104, 0.012, 0.021, 0.012)
  const stool = group(staticGroup, 2.06, 0, -0.175, 0.24)
  for (let i of [-1, 1])
    for (let j of [-1, 1])
      pole(stool, dark, [i * 0.32, 0, j * 0.275], [i * 0.244, 0.568, j * 0.195], 0.034, 0.049)
  cyl(stool, walnut, 0, 0.562, 0, 0.39, 0.375, 0.081)
  cyl(stool, green, 0, 0.622, 0, 0.366, 0.39, 0.103)
  for (let i of [-1, 1]) pole(stool, walnut, [i * 0.26, 0.519, 0.212], [i * 0.26, 1.082, 0.33], 0.034)
  cube(stool, honey, 0, 1.012, 0.33, 0.774, 0.24, 0.085, 0.042).rotation.x = 0.19
  const bin = group(staticGroup, binX, 0, binZ)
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
  const merged: T.Mesh[] = []
  const batches = new Map<T.Material, T.BufferGeometry[]>()
  staticGroup.traverse((o) => {
    if (!(o instanceof T.Mesh) || !o.castShadow || !o.receiveShadow || o===deskTop) return
    const m = o.material
    const list = batches.get(m) || []
    list.push((o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld))
    batches.set(m, list)
    merged.push(o)
    o.geometry.dispose()
  })
  for (const o of merged) o.removeFromParent()
  for (const [m, list] of batches) {
    mesh(scene, mergeGeometries(list), m, 0, 0, 0)
    list.forEach((g) => g.dispose())
  }
  const contacts = [
    bakeContacts(renderer,scene,[ground,carpet],lowPower?768:1024,1.25),
    bakeContacts(renderer,scene,[deskTop],512,.26),
    bakeContacts(renderer,scene,[tableTop],256,.16)
  ]
  // Diffuse interior bounce plus direct light entering from the left window.
  const hemi=new T.HemisphereLight(0xfff6e7,0xffd1b3)
  const bounce=new T.DirectionalLight(0xffeed8)
  bounce.position.set(-.9,1.4,3)
  const sun=new T.DirectionalLight(0xffebc8)
  sun.position.set(-6,3.54,1.15)
  sun.target.position.set(0,1,.6)
  sun.castShadow=true
  sun.shadow.mapSize.setScalar(lowPower ? 1024:2048)
  sun.shadow.normalBias=.004
  sun.shadow.bias=-.00013
  sun.shadow.radius=lowPower ? 1.4:2.5
  Object.assign(sun.shadow.camera,{left:-4.9,right:4.9,top:4.25,bottom:-4.25,near:.25,far:15})
  sun.shadow.camera.updateProjectionMatrix()

  function lampBeam(fixture:T.Group, color:number, distance:number, angle:number, size:number) {
    const source=new T.SpotLight(color,0,distance,angle,.72)
    fixture.add(source,source.target)
    source.castShadow=true
    source.shadow.mapSize.setScalar(size)
    source.shadow.camera.near=.05
    source.shadow.normalBias=.0018
    source.shadow.bias=-.00012
    source.shadow.radius=2
    return source
  }
  const readingLight=lampBeam(lamp,0xffbe70,5.5,1.16,lowPower?512:1024)
  readingLight.position.set(0,1.78,0)
  readingLight.target.position.set(.56,0,.84)
  const shadeGlow=new T.PointLight(0xffb562,0,2.4)
  shadeGlow.position.set(0,1.96,0)
  lamp.add(shadeGlow)
  const taskLight=lampBeam(banker,0xffdc9e,2.1,1.28,512)
  taskLight.position.set(0,.468,.08)
  taskLight.target.position.set(.18,0,.24)
  // Only fixed objects can enter the short beam above the desktop.
  taskLight.shadow.autoUpdate=false
  taskLight.shadow.needsUpdate=true
  scene.add(hemi,bounce,sun,sun.target)
  return {
    actions,
    updateClock,
    ornaments,
    screen,
    dispose(){
      contacts.forEach(map=>map.dispose())
      for(const source of [sun,readingLight,taskLight]) source.shadow.dispose()
    },
    light(n:number) {
      hemi.intensity = 1.93 - 1.11 * n
      hemi.color.set(0xfff9eb).lerp(new T.Color(0x9eb7f6),n)
      hemi.groundColor.set(0xffd4ad).lerp(new T.Color(0xbb9384),n)
      bounce.intensity=1.04-.52*n
      bounce.color.set(0xfff4e6).lerp(new T.Color(0xffd2a1),n)
      sun.intensity=3.8-3.15*n
      sun.color.set(0xffe3b5).lerp(new T.Color(0x93baff),n)
      sky.uniforms.blend.value = n
      shadeMat.emissiveIntensity = 0.18 + n * 1.3
      shelfGlow.opacity = 0.08 + 0.52 * n
      led.color.set(0xffeac3).lerp(new T.Color(0xffb67b), n)
      glass.emissiveIntensity = 0.04 + 0.37 * n
      readingLight.intensity = 5.4 * n
      shadeGlow.intensity = .42 * n
      taskLight.intensity = 1.05 * n
    },
  }
}
