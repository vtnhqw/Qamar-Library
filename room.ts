import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { paint, rand, quotation, doorGlass } from './art'
import { finishes, floorboards, reflectionProbe } from './finishes'
import { bakeContacts } from './occlusion'
import { iMac } from './mac'
import { cushion } from './upholstery'
import { skyline } from './skyline'
export const bayX = (bay: number) => -1.67 + bay * 1.29
export const rowY = (row: number) => 2.126 - 0.51 * row
export const shelfZ = -1.61
export const doorZ = 5.96
export const readingLamp = { x: -2.68, z: -1.14 }
export const floorPlant = { x: -3.53, z: 0.79 }
export const binX = 3.05,
  binZ = -0.31
type Mat = string | T.Material
export function room(scene: T.Scene, renderer: T.WebGLRenderer, lowPower: boolean, invalidate: () => void) {
  const staticGroup = new T.Group()
  scene.add(staticGroup)
  const finish = finishes(invalidate)
  const probe = renderer.extensions.has('EXT_color_buffer_float') ? reflectionProbe() : null
  scene.environment = probe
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
    const g = b
      ? new RoundedBoxGeometry(w, h, d, m === fabric || m === light ? 7 : 2, b)
      : new T.BoxGeometry(w, h, d)
    finish.dressBox(g, matte(m), w, h, d)
    return mesh(p, g, m, x, y, z)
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
  function timber(brightness: number) {
    const m = finish.walnut.clone()
    m.color.setScalar(brightness)
    return m
  }
  const honey = timber(1.38),
    edge = timber(1.94),
    dark = timber(0.62),
    walnut = finish.walnut
  const fabric = finish.leather,
    light = fabric.clone()
  fabric.color.set('#ba968a')
  light.color.setRGB(0.95, 0.92, 0.84)
  light.roughness = 0.53
  const cream = '#fce5b7',
    ivory = '#f8ebd7',
    brass = new T.MeshStandardMaterial({ color: '#efbc72', roughness: 0.24, metalness: 0.78 }),
    green = '#235447'
  const sky = skyline(invalidate)
  const wall = finish.plaster,
    rail = '#2d514b',
    trim = '#e5d9c2'
  wall.color.set('#92aea4')
  const ceilingPaint = wall.clone()
  ceilingPaint.color.set('#fff9ee')
  const planks = timber(1.5)
  planks.roughness = 0.29
  planks.vertexColors = true
  const ground = mesh(staticGroup, floorboards(), planks, 0, 0, 1.9)
  ground.castShadow = false
  // The rear wall and the entrance share an origin. Local +Z faces the shelves.
  const entrance = group(staticGroup, 0, 0, doorZ, Math.PI)
  const door = group(entrance, 0, 0, 0)
  const frame = group(door, 0, 0, 0)
  const hinge = group(door, -0.6, 0, -0.086)
  const leaf = group(hinge, 0.6, 0, 0.036)
  // Keep the doorway easy to tap even when the leaf is edge-on.
  const hitArea = plane(door, new T.MeshBasicMaterial({ visible: false }), 0, 1.3, 0, 1.2, 2.6)
  hitArea.receiveShadow = false
  const oak = timber(1.14)
  const bronze = '#60361c'
  const highlight = '#ffcf75'
  const casing = '#f4e7c9'
  const recess = '#392317'
  // Fit the jamb, fluted casings and plinths against the ends of the wainscot.
  for (const sign of [-1, 1]) {
    cube(frame, recess, sign * 0.614, 1.325, -0.052, 0.028, 2.65, 0.16)
    cube(frame, casing, sign * 0.665, 1.325, 0.043, 0.136, 2.65, 0.117, 0.008)
    for (const offset of [-0.044, 0.044])
      cube(frame, ivory, sign * 0.665 + offset, 1.325, 0.105, 0.022, 2.65, 0.046, 0.009)
    cube(frame, trim, sign * 0.665, 0.137, 0.062, 0.162, 0.274, 0.154, 0.008)
    cube(frame, ivory, sign * 0.665, 0.281, 0.068, 0.169, 0.033, 0.16, 0.007)
  }
  cube(frame, recess, 0, 2.626, -0.048, 1.23, 0.048, 0.16)
  cube(frame, casing, 0, 2.683, 0.041, 1.47, 0.17, 0.128, 0.008)
  cube(frame, ivory, 0, 2.618, 0.103, 1.47, 0.033, 0.055, 0.006)
  cube(frame, trim, 0, 2.766, 0.064, 1.547, 0.061, 0.17, 0.012)
  cube(frame, ivory, 0, 2.813, 0.082, 1.598, 0.044, 0.202, 0.008)
  cube(entrance, walnut, 0, 0.009, -0.047, 1.22, 0.018, 0.34, 0.007)
  cube(entrance, brass, 0, 0.019, 0.068, 1.19, 0.005, 0.018)
  cube(leaf, oak, 0, 1.31, 0, 1.184, 2.562, 0.072, 0.006)
  for (const y of [0.29, 1.31, 2.33]) cyl(leaf, brass, -0.597, y, -0.036, 0.016, 0.016, 0.128)
  // Raised panels, an arched light and a lever on each face.
  const pane = doorGlass()
  for (const turn of [0, Math.PI]) {
    const face = group(leaf, 0, 0, 0, turn)
    for (const x of [-0.238, 0.238]) {
      cube(face, recess, x, 0.589, 0.038, 0.412, 0.858, 0.013)
      cube(face, honey, x, 0.589, 0.047, 0.398, 0.842, 0.021, 0.01)
      cube(face, dark, x, 0.589, 0.059, 0.352, 0.793, 0.011)
      cube(face, oak, x, 0.589, 0.069, 0.333, 0.772, 0.025, 0.012)
    }
    plane(face, pane, 0, 1.802, 0.04, 0.864, 1.296).receiveShadow = false
    for (const [radius, width, material] of [
      [0.443, 0.026, dark],
      [0.461, 0.013, honey],
      [0.424, 0.007, brass],
    ] as const) {
      mesh(face, new T.TorusGeometry(radius, width, 8, 48, Math.PI), material, 0, 2.018, 0.053)
      for (const s of [-1, 1])
        pole(face, material, [s * radius, 1.15, 0.053], [s * radius, 2.018, 0.053], width)
    }
    cube(face, dark, 0, 1.135, 0.051, 0.946, 0.05, 0.062, 0.009)
    cube(face, honey, 0, 1.115, 0.066, 0.986, 0.033, 0.073, 0.008)
    const handle = group(face, turn ? -0.503 : 0.503, 1.064, 0.041)
    cube(handle, bronze, 0, -0.041, 0, 0.102, 0.269, 0.018, 0.009)
    cube(handle, brass, 0, -0.041, 0.012, 0.09, 0.251, 0.019, 0.008)
    for (const y of [0.065, -0.148]) ball(handle, highlight, 0, y, 0.022, 0.006, 0.006, 0.004)
    ball(handle, recess, 0, -0.093, 0.022, 0.014, 0.014, 0.005)
    cube(handle, recess, 0, -0.112, 0.023, 0.014, 0.028, 0.006)
    cyl(handle, brass, 0, 0, 0.036, 0.04, 0.045, 0.032).rotation.x = Math.PI / 2
    pole(handle, brass, [0, 0, 0.045], [0, 0, 0.111], 0.021)
    const end = turn ? 0.158 : -0.158
    pole(handle, brass, [0, 0, 0.111], [end, 0, 0.111], 0.023, 0.018)
    ball(handle, brass, 0, 0, 0.111, 0.024, 0.024, 0.024)
    ball(handle, brass, end, 0, 0.111, 0.019, 0.019, 0.019)
  }

  // Matching opal wall lights flank the rear doorway.
  const opal = new T.MeshStandardMaterial({ color: '#fff3ce', emissive: '#ffe0a1', roughness: 0.28 })
  const wallLights = [-1.36, 1.36].map((x) => {
    const fixture = group(entrance, x, 1.96, 0)
    cyl(fixture, bronze, 0, 0, 0.023, 0.122, 0.122, 0.046).rotation.x = Math.PI / 2
    cyl(fixture, brass, 0, 0, 0.05, 0.097, 0.104, 0.024).rotation.x = Math.PI / 2
    pole(fixture, brass, [0, 0, 0.05], [0, 0, 0.22], 0.023)
    cyl(fixture, brass, 0, 0.04, 0.22, 0.025, 0.025, 0.25)
    cyl(fixture, brass, 0, 0.144, 0.22, 0.104, 0.055, 0.066)
    ball(fixture, brass, 0, -0.086, 0.22, 0.039, 0.052, 0.039)
    ball(fixture, opal, 0, 0.291, 0.22, 0.143, 0.151, 0.143)
    const light = new T.PointLight(0xffcb82, 0, 1.64)
    light.position.set(0, 0.29, 0.32)
    fixture.add(light)
    return light
  })

  // A shallow landing beyond the threshold, enclosed on all sides.
  const landing = group(entrance, 0, 0, 0)
  cube(landing, walnut, 0, -0.052, -1.28, 3.2, 0.102, 2.56)
  cube(landing, trim, 0, 3.184, -1.32, 3.2, 0.12, 2.48)
  for (const [x, z, angle, width] of [
    [0, -2.5, 0, 3.2],
    [-1.55, -1.32, Math.PI / 2, 2.48],
    [1.55, -1.32, -Math.PI / 2, 2.48],
  ]) {
    const panel = group(landing, x, 0, z, angle)
    cube(panel, '#e8cfa6', 0, 1.6, -0.05, width, 3.2, 0.1)
    cube(panel, rail, 0, 0.44, 0.02, width, 0.88, 0.04)
    for (const y of [0.07, 0.88, 3.04]) cube(panel, trim, 0, y, 0.05, width, 0.084, 0.1)
  }
  const sconce = group(landing, 0, 2.29, -2.49)
  cube(sconce, dark, 0, 0, 0.04, 0.15, 0.4, 0.06, 0.02)
  pole(sconce, brass, [0, -0.16, 0.05], [0, -0.16, 0.24], 0.025)
  cyl(sconce, brass, 0, -0.132, 0.24, 0.098, 0.056, 0.08)
  ball(sconce, new T.MeshBasicMaterial({ color: '#fff4c2' }), 0, 0.045, 0.24, 0.17, 0.17, 0.17)
  const hallLight = new T.PointLight(0xffd394, 3.2, 2.48)
  hallLight.position.set(0, 0.02, 0.45)
  sconce.add(hallLight)
  // A soft pool of light from the landing across the threshold.
  const spill = paint(
    256,
    256,
    (c) => {
      const glow = c.createRadialGradient(128, 256, 0, 128, 256, 128)
      glow.addColorStop(0, '#ffb550')
      glow.addColorStop(0.4, '#ef8d2f69')
      glow.addColorStop(1, '#df7d2100')
      c.scale(1, 2)
      c.translate(0, -128)
      c.fillStyle = glow
      c.fillRect(0, 128, 256, 128)
    },
    false,
  )
  spill.blending = T.AdditiveBlending
  spill.transparent = true
  spill.depthWrite = false
  plane(entrance, spill, 0, 0.004, 0.86, 1.43, 1.72, true).rotation.z = Math.PI

  for (let i = 0; i < 4; i++) {
    const side = group(
      staticGroup,
      [0, -4, 4, 0][i],
      0,
      [-2.2, 1.88, 1.88, doorZ][i],
      [0, Math.PI / 2, -Math.PI / 2, Math.PI][i],
    )
    const entry = i === 3
    if (entry) {
      // A continuous wall around the doorway keeps the plaster above the casing seamless.
      const outline = new T.Shape()
      outline.moveTo(-4.1, 0)
      outline.lineTo(-0.618, 0)
      outline.lineTo(-0.618, 2.65)
      outline.lineTo(0.618, 2.65)
      outline.lineTo(0.618, 0)
      outline.lineTo(4.1, 0)
      outline.lineTo(4.1, 4.27)
      outline.lineTo(-4.1, 4.27)
      outline.closePath()
      mesh(side, new T.ExtrudeGeometry(outline, { depth: 0.12, bevelEnabled: false }), wall, 0, 0, -0.12)
    } else if (i < 2) {
      const [center, half] = i === 0 ? [-3.21, 0.705] : [1.5, 2.43]
      const left = center - half,
        right = center + half
      cube(side, wall, (left - 4.1) / 2, 2.12, -0.06, left + 4.1, 4.3, 0.12)
      cube(side, wall, (right + 4.1) / 2, 2.12, -0.06, 4.1 - right, 4.3, 0.12)
      cube(side, wall, center, 0.4, -0.06, 2 * half, 0.82, 0.12)
      cube(side, wall, center, 3.78, -0.06, 2 * half, 1.04, 0.12)
      windowFrame(group(side, center, 2.035, 0), 2 * half)
    } else cube(side, wall, 0, 2.12, -0.06, 8.2, 4.3, 0.12)
    // Stop all lower millwork at the casing, including the projecting chair rail.
    function moulding(m: Mat, y: number, z: number, h: number, depth: number) {
      const spans =
        entry && y < 1
          ? [
              [-4.1, -0.72],
              [0.72, 4.1],
            ]
          : [[-4.1, 4.1]]
      for (const [a, b] of spans) cube(side, m, (a + b) / 2, y, z, b - a, h, depth)
    }
    moulding(rail, 0.414, 0.01, 0.83, 0.055)
    for (let j = -4; j <= 4; j += 0.46)
      if (!entry || Math.abs(j) > 0.74) cube(side, '#3e6056', j, 0.43, 0.047, 0.035, 0.73, 0.028)
    for (const [y, h, d] of [
      [0.07, 0.14, 0.09],
      [0.82, 0.06, 0.1],
      [0.87, 0.038, 0.13],
      [3.49, 0.14, 0.17],
      [3.39, 0.05, 0.11],
    ])
      moulding(y > 0.85 ? trim : rail, y, 0.045, h, d)
  }
  cube(staticGroup, ceilingPaint, 0, 3.64, 1.88, 8, 0.18, 8.2)
  function windowFrame(p: T.Group, w: number) {
    const steel = new T.MeshStandardMaterial({ color: '#253333', metalness: 0.52, roughness: 0.34 })
    plane(p, sky, 0, 0, -0.028, w, 2.45).receiveShadow = false
    const posts = w > 2 ? [-w / 2, -0.18, w / 2] : [-w / 2, w / 2]
    for (const x of posts) {
      cube(p, steel, x, 0, 0.01, 0.059, 2.49, 0.139, 0.006)
      cube(p, brass, x - 0.017, 0, 0.082, 0.005, 2.42, 0.006)
    }
    for (const j of [-1, 1]) {
      cube(p, steel, 0, j * 1.21, 0.018, w + 0.059, 0.068, 0.14, 0.006)
      cube(p, walnut, 0, j * 1.263, 0.059, w + 0.115, 0.057, 0.19, 0.008)
    }
    cube(p, walnut, 0, -1.174, 0.094, w + 0.12, 0.068, 0.31, 0.012)
    cube(p, brass, 0, -1.18, 0.248, w + 0.1, 0.005, 0.004)
    // Outside the glass, a projecting sill hides the steep drop below the tower.
    cube(p, steel, 0, -1.198, -0.36, w + 0.08, 0.064, 0.76, 0.01)
  }
  // Continuous pleated linen with a fuller hem at the floor.
  const curtain = finish.linen
  curtain.side = T.DoubleSide
  curtain.map!.repeat.set(2, 10)
  function drape(parent: T.Group, x: number, w: number, folds: number) {
    const cloth = new T.PlaneGeometry(w, 3.24, 16 * folds, 28)
    const pos = cloth.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i) / w,
        v = 0.5 - pos.getY(i) / 3.24
      const a = 2 * Math.PI * folds * u + 0.29 * Math.sin(v * 4 + u * 8)
      const ripple = 0.064 * Math.sin(a) + 0.012 * Math.cos(2 * a)
      const fall = T.MathUtils.smoothstep(v, 0, 0.24)
      pos.setXYZ(
        i,
        u * w * (0.86 + 0.22 * v * v),
        pos.getY(i) + ripple * 0.24 * v,
        ripple + 0.116 * fall + 0.056 * v * v,
      )
    }
    cloth.computeVertexNormals()
    mesh(parent, cloth, curtain, x, 1.69, 0)
    for (let i = 0; i < folds; i++)
      mesh(
        parent,
        new T.TorusGeometry(0.039, 0.006, 6, 20),
        brass,
        x + ((i + 0.5) / folds - 0.5) * w * 0.86,
        3.32,
        0,
      ).rotation.y = Math.PI / 2
  }
  const frontRail = group(staticGroup, -3.2, 0, -1.984)
  pole(frontRail, brass, [-0.76, 3.32, 0], [0.84, 3.32, 0], 0.018)
  ball(frontRail, brass, 0.84, 3.32, 0, 0.043, 0.043, 0.043)
  drape(frontRail, 0.619, 0.36, 4)
  const leftRail = group(staticGroup, -3.807, 0, 0.38, Math.PI / 2)
  pole(leftRail, brass, [-2.55, 3.32, 0], [2.49, 3.32, 0], 0.018)
  drape(leftRail, -2.21, 0.58, 6)
  drape(leftRail, 2.31, 0.27, 3)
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
  const carpet = plane(staticGroup, finish.carpet, 0.04, 0.009, 0.96, 4.94, 3.05, true)
  for (let j = 0; j < 104; j++)
    for (const x of [-2.46, 2.54])
      cube(staticGroup, cream, x, 0.009, -0.54 + j * 0.029, 0.135 + r() * 0.035, 0.01, 0.015)
  carpet.receiveShadow = true

  // The scan's midrib follows each curved leaf from the stem to its tip.
  const leafMap = new T.TextureLoader().load('/room/leaf.webp', invalidate)
  leafMap.colorSpace = T.SRGBColorSpace
  leafMap.anisotropy = 4
  const foliage = [0.58, 0.96, 1.45].map((brightness) => {
    const m = new T.MeshStandardMaterial({
      map: leafMap,
      bumpMap: leafMap,
      bumpScale: 0.55,
      roughness: 0.51,
      side: T.DoubleSide,
      emissiveMap: leafMap,
      emissive: '#79925f',
      emissiveIntensity: 0.36,
    })
    m.color.setRGB(1.17, 0.95, 1.54).multiplyScalar(brightness)
    return m
  })
  const ceramic = new T.MeshStandardMaterial({ color: '#8e583e', roughness: 0.58 })
  function plant(p: T.Group, s: number, count = 42) {
    const tall = s > 0.8,
      random = rand(count)
    p.scale.setScalar(s)
    if (s < 0.34) shade(p, 0, 0, 0.95, 0.84, 0.004)
    cyl(p, '#934427', 0, 0.026, 0, 0.256, 0.238, 0.052)
    cyl(p, ceramic, 0, 0.25, 0, 0.287, 0.192, 0.415, 48)
    cyl(p, ceramic, 0, 0.457, 0, 0.302, 0.299, 0.073, 48)
    for (let y = 0.08; y < 0.42; y += 0.03)
      mesh(p, new T.TorusGeometry(0.186 + y * 0.229, 0.004, 4, 40), ceramic, 0, y, 0).rotation.x = Math.PI / 2
    cyl(p, '#452c22', 0, 0.496, 0, 0.266, 0.266, 0.013)
    mesh(p, new T.TorusGeometry(0.284, 0.021, 8, 36), ceramic, 0, 0.494, 0).rotation.x = Math.PI / 2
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
        const blade = new T.PlaneGeometry(1, 1, tall ? 10 : 6, tall ? 22 : 12),
          pos = blade.attributes.position
        const lift = 0.45 * t + 0.45 * random(),
          twist = (random() - 0.5) * 0.5
        for (let k = 0; k < pos.count; k++) {
          const u = pos.getX(k) * 2,
            v = 0.5 - pos.getY(k)
          const profile = Math.pow(Math.max(0, Math.sin(Math.PI * v)), 0.68) * (1.12 - 0.28 * v)
          const wave = Math.sin(17 * v + 2.5 * i) * 0.011 * u * u
          const roll = (0.058 * Math.abs(u) - 0.106 * u * u + twist * u * (v - 0.23) + wave) * profile
          const arch = lift * v + 0.205 * Math.sin(Math.PI * v) - 0.49 * v * v
          const bend = 0.049 * Math.sin(i * 5) * v * v
          pos.setXYZ(k, length * (0.302 * u * profile + bend), length * (arch + roll), length * v)
          blade.attributes.uv.setXY(k, 0.5 + 0.49 * u * profile, v)
        }
        blade.computeVertexNormals()
        const leaf = mesh(p, blade, foliage[t > 0.91 ? 2 : i % 2], base.x, base.y, base.z)
        leaf.rotation.y = direction
      }
    }
  }
  plant(group(landing, 0.96, 0, -1.86), 0.9, 19)
  plant(group(staticGroup, floorPlant.x, 0, floorPlant.z), 0.83)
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
      const glow = c.createRadialGradient(64, -11, 10, 64, -11, 75)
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
    cube(staticGroup, led, o.position.x, o.position.y + 0.431, -1.725, 1.14, 0.014, 0.021).castShadow = false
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
  // Small display pieces are removed along with their bay when books arrive.
  const cameraBody = group(ornaments[6], -0.025, 0.012, -0.02, -0.21)
  const enamel = new T.MeshStandardMaterial({ color: '#1b2429', roughness: 0.36, metalness: 0.32 })
  const lensGlass = new T.MeshStandardMaterial({ color: '#0b3642', roughness: 0.09, metalness: 0.58 })
  cube(cameraBody, enamel, 0, 0.118, 0, 0.418, 0.223, 0.166, 0.025)
  for (const y of [0.015, 0.22]) cube(cameraBody, brass, 0, y, 0, 0.418, 0.024, 0.168, 0.009)
  cube(cameraBody, enamel, 0, 0.25, 0, 0.162, 0.078, 0.154, 0.021)
  for (const x of [-0.14, 0.14]) {
    cyl(cameraBody, enamel, x, 0.247, 0, 0.044, 0.044, 0.033)
    cyl(cameraBody, brass, x, 0.266, 0, 0.044, 0.044, 0.006)
  }
  for (const [z, radius, depth, m] of [
    [0.085, 0.101, 0.023, brass],
    [0.134, 0.094, 0.092, enamel],
    [0.18, 0.096, 0.009, brass],
    [0.19, 0.091, 0.016, enamel],
    [0.201, 0.069, 0.012, lensGlass],
  ] as const)
    cyl(cameraBody, m, 0, 0.116, z, radius, radius, depth).rotation.x = Math.PI / 2
  for (const z of [0.128, 0.138, 0.148, 0.158])
    mesh(cameraBody, new T.TorusGeometry(0.094, 0.002, 5, 32), enamel, 0, 0.116, z)
  shade(ornaments[6], 0, 0, 0.67, 0.35, 0.003)
  stack(group(ornaments[4], -0.135, 0, 0, 0.1), 3)
  plant(group(ornaments[4], 0.235, 0, 0), 0.255, 18)
  cube(ornaments[7], dark, 0, 0.08, 0, 0.716, 0.16, 0.356, 0.017)
  cube(ornaments[7], honey, 0, 0.182, 0, 0.728, 0.046, 0.367, 0.012)
  for (const s of [-1, 1]) {
    cube(ornaments[7], brass, s * 0.27, 0.105, 0, 0.031, 0.214, 0.374, 0.006)
    cube(ornaments[7], brass, s * 0.081, 0.128, 0.182, 0.019, 0.068, 0.021, 0.003)
  }
  pole(ornaments[7], brass, [-0.081, 0.128, 0.199], [0.081, 0.128, 0.199], 0.009)
  shade(ornaments[7], 0, 0, 0.95, 0.48, 0.002)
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
    2.63,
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
    -3.96,
    2.13,
    3.56,
    Math.PI / 2,
    1.15,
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
  const chair = group(staticGroup, -2.42, 0, 0.52, 0.37)
  for (const i of [-1, 1])
    for (const k of [-1, 1])
      pole(chair, dark, [i * 0.58, 0, k * 0.47], [i * 0.51, 0.39, k * 0.4], 0.045, 0.071)
  cube(chair, fabric, 0, 0.398, 0, 1.41, 0.31, 1.12, 0.13)
  cube(chair, fabric, 0, 0.967, -0.459, 1.39, 1.19, 0.36, 0.17).rotation.x = -0.18
  for (const i of [-1, 1]) {
    cube(chair, fabric, i * 0.626, 0.655, 0.045, 0.26, 0.61, 1.137, 0.125)
    cube(chair, light, i * 0.63, 0.929, 0.046, 0.246, 0.11, 1.088, 0.052)
  }
  const pillow = group(chair, -0.152, 0.982, 0.087, -0.19)
  pillow.rotation.z = 0.16
  pillow.rotation.x = -0.33
  const weave = finish.linen.clone()
  weave.color.set('#266264')
  weave.side = T.FrontSide
  const seat = group(chair, 0, 0.611, 0.093)
  seat.rotation.x = -Math.PI / 2
  const backrest = group(chair, 0, 1.107, -0.28)
  backrest.rotation.x = -0.19
  for (const [parent, shape, material, cord] of [
    [seat, cushion(1.16, 1.074, 0.253, 'seat'), light, fabric],
    [backrest, cushion(1.188, 0.926, 0.333, 'back'), light, fabric],
    [pillow, cushion(0.639, 0.581, 0.288, 'pillow'), weave, '#c9a872'],
  ] as const) {
    mesh(parent, shape.shell, material, 0, 0, 0)
    mesh(parent, shape.welt, cord, 0, 0, 0)
    for (const p of shape.buttons) ball(parent, fabric, p.x, p.y, p.z, 0.023, 0.023, 0.012)
  }
  const table = group(staticGroup, -0.96, 0, 0.49)
  const tableTop = cyl(table, honey.clone(), 0, 0.668, 0, 0.406, 0.406, 0.071, 64)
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
  const cup = group(table, 0.182, 0.705, 0.142, 0.23)
  const porcelain = new T.MeshStandardMaterial({ color: '#f0e6cf', roughness: 0.25 })
  const profile = [
    [0, 0],
    [0.06, 0],
    [0.068, 0.005],
    [0.074, 0.016],
    [0.089, 0.174],
    [0.088, 0.182],
    [0.085, 0.184],
    [0.082, 0.181],
    [0.08, 0.174],
    [0.066, 0.033],
    [0, 0.027],
  ]
  mesh(
    cup,
    new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      48,
    ),
    porcelain,
    0,
    0,
    0,
  )
  const coffee = new T.MeshStandardMaterial({ color: '#281208', roughness: 0.16 })
  cyl(cup, coffee, 0, 0.157, 0, 0.079, 0.079, 0.003, 48)
  mesh(cup, new T.TorusGeometry(0.077, 0.0018, 6, 48), '#98633e', 0, 0.159, 0).rotation.x = Math.PI / 2
  mesh(cup, new T.TorusGeometry(0.056, 0.012, 10, 32, Math.PI * 1.26), porcelain, 0.09, 0.098, 0).rotation.z =
    -Math.PI * 0.63
  // Brass standard lamp
  const lamp = group(staticGroup, readingLamp.x, 0, readingLamp.z)
  cyl(lamp, brass, 0, 0.035, 0, 0.226, 0.25, 0.07)
  cyl(lamp, brass, 0, 1, 0, 0.023, 0.028, 2)
  // Subtle scallops in the linen catch the window light. The lamp's
  // emission falls off towards the two rolled edges of the shade.
  const shadeLight = paint(
    32,
    256,
    (c) => {
      const g = c.createLinearGradient(0, 0, 0, 256)
      g.addColorStop(0, '#935833')
      g.addColorStop(0.29, '#fbc285')
      g.addColorStop(0.62, '#fff6dd')
      g.addColorStop(0.96, '#d08a52')
      g.addColorStop(1, '#935833')
      c.fillStyle = g
      c.fillRect(0, 0, 32, 256)
    },
    false,
  )
  const shadeMat = new T.MeshStandardMaterial({
    map: curtain.map,
    emissiveMap: shadeLight.map,
    roughness: 0.86,
    color: '#e4d9bc',
    emissive: '#ffca81',
    emissiveIntensity: 0.18,
    side: T.DoubleSide,
  })
  const pleats = new T.CylinderGeometry(0.234, 0.391, 0.446, 252, 10, true)
  const cloth = pleats.attributes.position
  for (let i = 0; i < cloth.count; i++) {
    const edge = Math.sin(pleats.attributes.uv.getY(i) * Math.PI)
    const fold = 1 + 0.018 * Math.cos(pleats.attributes.uv.getX(i) * Math.PI * 84) * (0.55 + 0.45 * edge)
    cloth.setXYZ(i, cloth.getX(i) * fold, cloth.getY(i), cloth.getZ(i) * fold)
  }
  pleats.computeVertexNormals()
  mesh(lamp, pleats, shadeMat, 0, 1.938, 0)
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
  ball(lamp, opal, 0, 1.899, 0, 0.087, 0.127, 0.087)
  ball(lamp, brass, 0, 2.17, 0, 0.042, 0.057, 0.042)
  // Writing desk
  const desk = group(staticGroup, 2.689, 0, -1.332, -0.092)
  const deskTop = cube(desk, honey.clone(), 0, 0.917, 0, 2.18, 0.108, 1.02, 0.027)
  cube(desk, edge, 0, 0.944, 0.499, 2.162, 0.035, 0.024)
  for (let i of [-1, 1]) pole(desk, walnut, [-0.958, 0, i * 0.384], [-0.903, 0.9, i * 0.378], 0.053, 0.065)
  cube(desk, dark, 0.707, 0.043, 0, 0.54, 0.086, 0.795, 0.011)
  cube(desk, walnut, 0.707, 0.479, 0, 0.608, 0.789, 0.868, 0.023)
  for (let j = 0; j < 3; j++) {
    cube(desk, honey, 0.709, 0.23 + 0.251 * j, 0.449, 0.572, 0.232, 0.044, 0.013)
    ball(desk, brass, 0.709, 0.23 + 0.251 * j, 0.497, 0.038, 0.038, 0.042)
  }
  cube(desk, walnut, -0.271, 0.787, 0, 1.36, 0.162, 0.869)
  cube(desk, brass, -0.27, 0.789, 0.466, 0.245, 0.033, 0.033, 0.01)
  const pc = group(desk, -0.025, 0.973, -0.14, -0.08)
  const { screen, redraw, light: macLight } = iMac(pc, renderer.domElement, invalidate)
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
  // A wide flush mount lights the aisle and gives furniture a common shadow direction.
  const ceiling = group(staticGroup, -1.87, 3.55, -0.44)
  cyl(ceiling, brass, 0, -0.039, 0, 0.405, 0.417, 0.078, 64)
  cyl(ceiling, ivory, 0, -0.092, 0, 0.416, 0.398, 0.031, 64)
  const diffuser = new T.MeshBasicMaterial({ color: 0xfff2dc })
  ball(ceiling, diffuser, 0, -0.11, 0, 0.395, 0.058, 0.395)
  const actions: Record<string, T.Group> = { chair, pc, lamp, banker, bin, table, clock, door }
  // Batch non-interactive meshes by material to keep the room cheap to draw.
  for (const o of Object.values(actions)) scene.attach(o)
  function batch(root: T.Group) {
    root.updateWorldMatrix(true, true)
    const inverse = root.matrixWorld.clone().invert()
    const merged: T.Mesh[] = []
    const batches = new Map<T.Material, T.BufferGeometry[]>()
    root.traverse((o) => {
      if (!(o instanceof T.Mesh) || !o.castShadow || !o.receiveShadow || o === deskTop) return
      const list = batches.get(o.material) || []
      const local = new T.Matrix4().multiplyMatrices(inverse, o.matrixWorld)
      list.push((o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(local))
      batches.set(o.material, list)
      merged.push(o)
      o.geometry.dispose()
    })
    for (const o of merged) o.removeFromParent()
    for (const [m, list] of batches) {
      mesh(root, mergeGeometries(list), m, 0, 0, 0)
      list.forEach((g) => g.dispose())
    }
  }
  batch(staticGroup)
  batch(chair)
  for (const bay of ornaments) batch(bay)
  batch(frame)
  batch(leaf)
  // The moving leaf must not leave a permanent shadow on the floor.
  hinge.visible = false
  const contacts = [
    bakeContacts(renderer, scene, [ground, carpet], lowPower ? 768 : 1024, 1.25),
    bakeContacts(renderer, scene, [deskTop], 512, 0.26),
    bakeContacts(renderer, scene, [tableTop], 256, 0.16),
  ]
  hinge.visible = true
  // Diffuse interior bounce plus direct light entering from the left window.
  const hemi = new T.HemisphereLight()
  const skylight = new T.PointLight(0xffecdf, 0, 7.7)
  skylight.position.set(-4.34, 2.36, 0.44)
  const bounce = new T.DirectionalLight(0xffeed8)
  bounce.position.set(-0.9, 1.4, 3)
  const sun = new T.DirectionalLight(0xffebc8)
  sun.position.set(-6, 3.49, 4.1)
  sun.target.position.set(0, 1, 0.6)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(lowPower ? 1024 : 2048)
  sun.shadow.normalBias = 0.004
  sun.shadow.bias = -0.00013
  sun.shadow.radius = lowPower ? 2.1 : 3.9
  Object.assign(sun.shadow.camera, { left: -4.9, right: 4.9, top: 4.25, bottom: -4.25, near: 0.25, far: 15 })
  sun.shadow.camera.updateProjectionMatrix()

  function lampBeam(fixture: T.Group, color: number, distance: number, angle: number, size: number) {
    const source = new T.SpotLight(color, 0, distance, angle, 0.72)
    fixture.add(source, source.target)
    source.castShadow = !lowPower || fixture === ceiling
    source.shadow.mapSize.setScalar(size)
    source.shadow.camera.near = 0.05
    source.shadow.normalBias = 0.0018
    source.shadow.bias = -0.00012
    source.shadow.radius = 2
    return source
  }
  const overhead = lampBeam(ceiling, 0xfff3da, 9, 1.19, lowPower ? 1024 : 2048)
  overhead.position.set(0, -0.175, 0)
  overhead.target.position.set(1.55, -3, 0.53)
  overhead.penumbra = 0.58
  overhead.shadow.camera.near = 0.2
  overhead.shadow.radius = lowPower ? 2.7 : 4.8
  overhead.shadow.bias = -0.00018
  overhead.shadow.normalBias = 0.006
  const readingLight = lampBeam(lamp, 0xffbe70, 5.5, 1.16, lowPower ? 512 : 1024)
  readingLight.position.set(0.052, 1.72, 0.053)
  readingLight.target.position.set(0.56, 0, 0.84)
  const shadeGlow = new T.PointLight(0xffb562, 0, 2.4)
  shadeGlow.position.set(0, 1.96, 0)
  lamp.add(shadeGlow)
  const taskLight = lampBeam(banker, 0xffdc9e, 2.1, 1.28, 512)
  taskLight.position.set(0, 0.468, 0.08)
  taskLight.target.position.set(0.18, 0, 0.24)
  // Neither short lamp beam reaches the moving game or books.
  for (const source of [taskLight, readingLight]) {
    source.shadow.autoUpdate = false
    source.shadow.needsUpdate = true
  }
  scene.add(hemi, bounce, sun, sun.target, skylight)
  return {
    actions,
    hinge,
    updateClock,
    ornaments,
    screen,
    redraw,
    dispose() {
      shadeLight.map?.dispose()
      shadeLight.dispose()
      probe?.dispose()
      contacts.forEach((map) => map.dispose())
      for (const source of [sun, overhead, readingLight, taskLight]) source.shadow.dispose()
    },
    light(n: number) {
      macLight(n)
      opal.emissiveIntensity = 0.42 + n * 0.88
      for (const lamp of wallLights) lamp.intensity = 0.13 + 0.43 * n
      spill.opacity = 0.05 + n * 0.28
      scene.environmentIntensity = 0.33 - 0.19 * n
      hemi.intensity = 0.79 - 0.49 * n
      hemi.color.set(0xe3ecff).lerp(new T.Color(0x7596f7), n)
      hemi.groundColor.set(0xffc9a2).lerp(new T.Color(0xaf829b), n)
      bounce.intensity = 0.36 - 0.15 * n
      bounce.color.set(0xfff3de).lerp(new T.Color(0xbdc5ff), n)
      sun.intensity = 6.8 - 5.88 * n
      sun.color.set(0xffdfba).lerp(new T.Color(0x7c9aff), n)
      skylight.intensity = 7.8 - 1.3 * n
      skylight.color.set(0xc7e0ff).lerp(new T.Color(0x6c91ff), n)
      overhead.intensity = 3.6 + 4.6 * n
      overhead.color.set(0xffe8c7).lerp(new T.Color(0xffc18e), n)
      diffuser.color.copy(overhead.color).multiplyScalar(2.5)
      sky.uniforms.blend.value = n
      shadeMat.emissiveIntensity = 0.035 + n * 2.36
      shelfGlow.opacity = 0.04 + 0.395 * n
      led.color
        .set(0xffeac3)
        .lerp(new T.Color(0xffb67b), n)
        .multiplyScalar(0.54 + 1.95 * n)
      glass.emissiveIntensity = 0.19 + 0.69 * n
      readingLight.intensity = 0.72 + 5.95 * n
      shadeGlow.intensity = 0.04 + 0.52 * n
      taskLight.intensity = 0.32 + 1.14 * n
    },
  }
}
