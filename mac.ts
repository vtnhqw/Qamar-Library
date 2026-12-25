import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { cataloguePreview, paint } from './art'

// All components share one millimetre scale, including the display camera.
function part<G extends T.BufferGeometry>(
  parent: T.Object3D,
  shape: G,
  material: T.Material,
  x = 0,
  y = 0,
  z = 0,
) {
  const mesh = new T.Mesh(shape, material)
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  parent.add(mesh)
  return mesh
}

// Corner radius and edge bevel are independent on a thin machined panel.
function panel(w: number, h: number, depth: number, radius: number, bevel: number) {
  const shape = new T.Shape()
  const x = w / 2 - radius,
    y = h / 2 - radius
  const quarter = Math.PI / 2
  ;[
    [x, y],
    [-x, y],
    [-x, -y],
    [x, -y],
  ].forEach(([cx, cy], i) => shape.absarc(cx, cy, radius - bevel, i * quarter, (i + 1) * quarter, false))
  return new T.ExtrudeGeometry(shape, {
    depth: depth - 2 * bevel,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
    curveSegments: 5,
  }).translate(0, 0, bevel - depth / 2)
}

export function iMac(pc: T.Group, host: HTMLCanvasElement, invalidate: () => void) {
  pc.scale.setScalar(0.00195)
  const silver = new T.MeshStandardMaterial({
    color: '#acb2bd',
    roughness: 0.4,
    metalness: 0.31,
    emissive: '#86888c',
  })
  part(pc, panel(130, 147, 5, 6, 1.1), silver, 0, 2.5, 3).rotation.x = -Math.PI / 2
  // The foot curves into the back of the upright in a single folded strip.
  const profile = new T.Shape()
  profile.moveTo(-14, 283)
  profile.lineTo(-70, 23)
  profile.quadraticCurveTo(-74, 0, -51, 0)
  profile.lineTo(-39, 0)
  profile.lineTo(-39, 4.95)
  profile.lineTo(-51, 4.95)
  profile.quadraticCurveTo(-68, 5, -65, 22)
  profile.lineTo(-9, 283)
  profile.closePath()
  const stem = new T.ExtrudeGeometry(profile, { depth: 129, bevelEnabled: false, curveSegments: 18 })
  stem.translate(0, 0, -64.5).rotateY(-Math.PI / 2)
  const { position } = stem.attributes
  const shades = []
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i)
    const shade = Math.max(0.1, Math.min(1, y / 14, 1.08 - 0.0067 * y))
    shades.push(shade, shade, shade)
  }
  stem.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
  const upright = silver.clone()
  upright.vertexColors = true
  part(pc, stem, upright)
  part(pc, new T.CylinderGeometry(10, 10, 120, 32), silver, 0, 286, -14).rotation.z = Math.PI / 2
  const monitor = new T.Group()
  pc.add(monitor)
  monitor.position.y = 274
  monitor.rotation.x = -0.055
  part(monitor, panel(547, 374, 11.5, 8.5, 0.65), silver)
  // A continuous flush front keeps the white glass and silver chin on the same edge.
  const face = paint(
    1641,
    1122,
    (c) => {
      c.scale(3, 3)
      const glass = c.createLinearGradient(0, 0, 530, 350)
      glass.addColorStop(0, '#f7f8fa')
      glass.addColorStop(0.52, '#edeef0')
      glass.addColorStop(1, '#f4f5f7')
      c.fillStyle = glass
      c.fillRect(0, 0, 547, 374)
      const chin = c.createLinearGradient(0, 319, 0, 374)
      chin.addColorStop(0, '#b9bcc0')
      chin.addColorStop(0.025, '#dadcdf')
      chin.addColorStop(1, '#caccd0')
      c.fillStyle = chin
      c.fillRect(0, 319, 547, 55)
      // The lens is printed inside the 13.5 mm top bezel, clear of the active area.
      const lens = c.createRadialGradient(273.1, 6.2, 0, 273.5, 6.7, 3.15)
      lens.addColorStop(0, '#4e6480')
      lens.addColorStop(0.4, '#131921')
      lens.addColorStop(0.82, '#101114')
      lens.addColorStop(1, '#41444b')
      c.fillStyle = lens
      c.beginPath()
      c.arc(273.5, 6.7, 3.15, 0, Math.PI * 2)
      c.fill()
    },
    false,
  )
  const front = panel(546.3, 373.3, 0.5, 8.2, 0.16)
  const { position: pos, uv } = front.attributes
  for (let i = 0; i < pos.count; i++) uv.setXY(i, 0.5 + pos.getX(i) / 547, 0.5 + pos.getY(i) / 374)
  part(monitor, front, face, 0, 0, 5.95).castShadow = false
  // 23.5-inch visible diagonal at 4480 x 2520.
  const w = (23.5 * 25.4) / Math.hypot(1, 9 / 16),
    h = (w * 9) / 16
  part(
    monitor,
    new T.PlaneGeometry(w + 1.8, h + 1.8),
    new T.MeshBasicMaterial({ color: '#22252b' }),
    0,
    27.5,
    6.35,
  ).castShadow = false
  const { display, redraw } = cataloguePreview(host, invalidate)
  const screen = part(monitor, new T.PlaneGeometry(w, h), display, 0, 27.5, 6.5)
  screen.castShadow = false
  magicKeyboard(pc)
  magicMouse(pc, silver)
  return {
    screen,
    redraw,
    light(n: number) {
      face.color.setRGB(1 - 0.19 * n, 1 - 0.18 * n, 1 - 0.14 * n)
    },
  }
}

function magicKeyboard(pc: T.Group) {
  const keyboard = new T.Group()
  pc.add(keyboard)
  keyboard.position.z = 182
  const slope = 6.8 / 114.9
  const tray = panel(278.9, 114.9, 3, 8, 0.55).rotateX(-Math.PI / 2)
  const { position } = tray.attributes
  for (let i = 0; i < position.count; i++) {
    const height = 5.5 - position.getZ(i) * slope
    position.setY(i, (position.getY(i) / 3 + 0.5) * height)
  }
  tray.computeVertexNormals()
  const deck = new T.MeshStandardMaterial({
    color: '#8c9197',
    emissive: '#585e65',
    metalness: 0.3,
    roughness: 0.54,
  })
  part(keyboard, tray, deck)
  const caps: T.BufferGeometry[] = []
  // US layout, 14.5 key widths, full function row and split up/down arrows.
  const pitch = 18.9,
    rowPitch = 18.5
  const keyMap = paint(2320, 960, (c) => {
    c.scale(1.6, 1.6)
    c.fillStyle = '#a4a8af'
    c.fillRect(0, 0, 1450, 600)
    c.fillStyle = '#41454a'
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    const functionIcons: Record<string, string> = {
      windows: 'M-14 -9H14V9H-14Z M-4 -9V9 M-4 0H14',
      search: 'M4 4L12 12 M6 -3A9 9 0 1 0 -12 -3A9 9 0 1 0 6 -3',
      dictate: 'M-5 -9A5 5 0 0 1 5 -9V0A5 5 0 0 1 -5 0Z M-9 0A9 9 0 0 0 9 0 M0 9V14',
      focus: 'M-2 -12A12 12 0 1 0 12 3Q-3 6 -2 -12Z',
      previous: 'M-14 0L0 -9V9Z M0 0L14 -9V9Z',
      play: 'M-11 -9L2 0L-11 9Z M7 -9V9 M13 -9V9',
      next: 'M14 0L0 -9V9Z M0 0L-14 -9V9Z',
      mute: 'M-9 -4H-4L3 -10V10L-4 4H-9Z',
      down: 'M-11 -4H-6L1 -10V10L-6 4H-11Z M6 -5Q10 0 6 5',
      up: 'M-13 -4H-8L-1 -10V10L-8 4H-13Z M4 -5Q8 0 4 5 M9 -9Q16 0 9 9',
    }
    function key(label: string, x: number, row: number, w = 1, h = 1) {
      const cap = panel(w * pitch - 2.25, h * rowPitch - (h === 1 ? 2.25 : 1.35), 2, 2.05, 0.38).rotateX(
        -Math.PI / 2,
      )
      cap.translate((x + w / 2 - 7.25) * pitch, 6.5, (row + h / 2 - 3) * rowPitch)
      const { position: p, uv } = cap.attributes
      for (let i = 0; i < p.count; i++) {
        const z = p.getZ(i)
        p.setY(i, p.getY(i) - z * slope)
        uv.setXY(i, 0.5 + p.getX(i) / (14.5 * pitch), 0.5 - z / (6 * rowPitch))
      }
      caps.push(cap)
      c.save()
      c.translate((x + w / 2) * 100, (row + h / 2) * 100)
      c.fillStyle = '#fcfdff'
      c.beginPath()
      c.roundRect(-w * 50 + 8, -h * 50 + 6, w * 100 - 16, h * 100 - 12, 10)
      c.fill()
      c.fillStyle = '#34363b'
      const text = (s: string, size: number, dx = 0, dy = 0) => {
        c.font = size + 'px "Segoe UI Symbol",Arial,sans-serif'
        c.fillText(s, dx, dy, w * 82)
      }
      if (label === 'touch') {
        c.strokeStyle = '#969da6'
        c.lineWidth = 2
        c.beginPath()
        c.arc(0, 0, 29, 0, Math.PI * 2)
        c.stroke()
        c.fillStyle = '#edeff2'
        c.fill()
      } else if (row === 0 && x > 0) {
        c.strokeStyle = '#42464a'
        c.lineWidth = 2.6
        c.lineCap = 'round'
        c.lineJoin = 'round'
        c.save()
        c.translate(0, -12)
        // Function glyphs are paths so their appearance does not depend on OS emoji fonts.
        if (label === 'dim' || label === 'bright') {
          if (label === 'dim') c.scale(0.76, 0.76)
          c.beginPath()
          c.arc(0, 0, 7, 0, Math.PI * 2)
          for (let i = 0; i < 8; i++) {
            c.rotate(Math.PI / 4)
            c.moveTo(11, 0)
            c.lineTo(14, 0)
          }
          c.stroke()
        } else {
          c.stroke(new Path2D(functionIcons[label]))
        }
        c.restore()
        text('F' + (x - 0.5), 16, 0, 21)
      } else if (row === 5 && label.includes(' ')) {
        const [symbol, name] = label.split(' ')
        text(symbol, 25, (x < 5 ? -1 : 1) * (w * 50 - 26), -18)
        text(name, 17, 0, 21)
      } else if (label.length === 2 && row < 5) {
        text(label[0], 23, 0, -17)
        text(label[1], 23, 0, 17)
      } else if (label.length > 1) {
        c.textAlign = x > 7 ? 'right' : 'left'
        text(label, 18, (x > 7 ? 1 : -1) * (w * 50 - 18), 21)
        if (label === 'caps lock') {
          c.beginPath()
          c.arc(-w * 50 + 21, -21, 4, 0, Math.PI * 2)
          c.fill()
        }
      } else text(label, row >= 5 ? 20 : 34)
      c.restore()
    }
    function row(n: number, items: (string | [string, number])[]) {
      let x = 0
      for (const item of items) {
        const [label, w] = typeof item === 'string' ? ([item, 1] as const) : item
        key(label, x, n, w)
        x += w
      }
    }
    row(0, [['esc', 1.5], 'dim', 'bright', ...Object.keys(functionIcons), 'touch'])
    row(1, ['~`', '!1', '@2', '#3', '$4', '%5', '^6', '&7', '*8', '(9', ')0', '_-', '+=', ['delete', 1.5]])
    row(2, [['tab', 1.5], ...'QWERTYUIOP', '{[', '}]', '|\\'])
    row(3, [['caps lock', 1.75], ...'ASDFGHJKL', ':;', '"\'', ['return', 1.75]])
    row(4, [['shift', 2.25], ...'ZXCVBNM', '<,', '>.', '?/', ['shift', 2.25]])
    row(5, [
      '◎ fn',
      '⌃ control',
      '⌥ option',
      ['⌘ command', 1.25],
      ['', 5],
      ['⌘ command', 1.25],
      '⌥ option',
      '◀',
    ])
    key('▲', 12.5, 5, 1, 0.5)
    key('▼', 12.5, 5.5, 1, 0.5)
    key('▶', 13.5, 5)
  })
  const keys = new T.MeshStandardMaterial({
    map: keyMap.map,
    emissiveMap: keyMap.map,
    emissive: '#c4c6ca',
    roughness: 0.54,
    color: '#87888b',
  })
  keyMap.dispose()
  part(keyboard, mergeGeometries(caps), keys)
  caps.forEach((cap) => cap.dispose())
}

function magicMouse(pc: T.Group, silver: T.Material) {
  const mouse = new T.Group()
  pc.add(mouse)
  mouse.position.set(195, 0, 173)
  mouse.rotation.y = 0.08
  // Each ring describes the width, centre height and drop towards the two ends.
  // The touch surface arches over the narrower aluminium base.
  function shell(rings: number[][], material: T.Material) {
    const vertices: number[] = [],
      indices: number[] = [],
      uvs: number[] = []
    const steps = 80
    const curve = (n: number) => Math.sign(n) * Math.pow(Math.abs(n), 0.63)
    rings.forEach(([r, y, drop], i) => {
      for (let j = 0; j < steps; j++) {
        const a = (j * 2 * Math.PI) / steps
        const u = r * curve(Math.cos(a)),
          v = r * curve(Math.sin(a))
        vertices.push(28.55 * u, y - drop * v * v, 56.75 * v)
        uvs.push(0.5 + u / 2, 0.5 - v / 2)
        const k = i * steps + j,
          next = i * steps + ((j + 1) % steps)
        if (i) indices.push(k - steps, next - steps, k, next - steps, next, k)
      }
    })
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    part(mouse, geometry, material)
  }
  const glass = paint(512, 1024, (c) => {
    const g = c.createLinearGradient(0, 0, 512, 0)
    g.addColorStop(0, '#bbc1ca')
    g.addColorStop(0.09, 'white')
    g.addColorStop(0.64, '#f7f8fb')
    g.addColorStop(0.98, '#d8dce4')
    c.fillStyle = g
    c.fillRect(0, 0, 512, 1024)
    c.translate(256, 744)
    c.fillStyle = '#a7acb2'
    c.fill(
      new Path2D(
        'M0 -26 C-40 -46 -57 -6 -35 29 Q-22 53 -10 46 Q0 41 11 46 Q26 53 40 18 C18 8 19 -13 35 -24 Q21 -39 0 -26 M0 -32 Q0 -54 22 -57 Q22 -37 0 -32',
      ),
    )
  })
  shell(
    [
      [0, 21.6, 15],
      [0.4, 21.2, 15],
      [0.7, 20.1, 14],
      [0.89, 18.6, 13],
      [0.97, 16.7, 12],
      [1, 14.5, 10],
      [1, 13.1, 9],
      [0.99, 12.7, 9],
    ],
    new T.MeshStandardMaterial({
      map: glass.map,
      emissiveMap: glass.map,
      emissive: '#bcc0c6',
      color: '#8d9096',
      roughness: 0.29,
    }),
  )
  glass.dispose()
  shell(
    [
      [0.99, 12.7, 9],
      [0.985, 12, 9],
    ],
    new T.MeshBasicMaterial({ color: '#515459' }),
  )
  shell(
    [
      [0.985, 12, 9],
      [0.93, 9, 7.4],
      [0.82, 4.5, 3],
      [0.69, 1.6, 0],
      [0, 1.6, 0],
    ],
    silver,
  )
  const foot = new T.MeshLambertMaterial({ color: '#303338' })
  for (const x of [-14, 14]) part(mouse, panel(4, 79, 2, 1.9, 0.5), foot, x, 1).rotation.x = -Math.PI / 2
}
