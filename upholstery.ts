import * as T from 'three'

// The front and back taper to one continuous welt. On the leather backrest
// the same four points that hold the buttons also pull the hide inwards.
export function cushion(width: number, height: number, depth: number, style: 'back' | 'seat' | 'pillow') {
  const linen = style === 'pillow'
  const segments = style === 'back' ? 72 : 44
  const shell = new T.BoxGeometry(width, height, depth, segments, segments, 1)
  const { position, uv } = shell.attributes
  const buttons = []
  if (style === 'back') {
    for (const x of [-0.23, 0.23]) for (const y of [-0.125, 0.135]) buttons.push(new T.Vector3(x, y, 0))
  }

  function outline(u: number, v: number) {
    const f = 1 - (linen ? 0.086 : 0.109) * Math.pow(u * v, 8)
    const pull = linen ? 0.065 : 0
    return new T.Vector3(
      0.5 * width * u * (f - pull * (1 - v * v)),
      0.5 * height * v * (f - pull * (1 - u * u)),
      0,
    )
  }

  for (let i = 0; i < position.count; i++) {
    // Keep the edge exactly on the seam even with Float32 vertex coordinates.
    const u = (Math.round((position.getX(i) / width) * segments) * 2) / segments,
      v = (Math.round((position.getY(i) / height) * segments) * 2) / segments
    const side = Math.sign(position.getZ(i))
    const p = outline(u, v)
    const taper = Math.max(0, (1 - u * u) * (1 - v * v))
    const volume = Math.pow(taper, linen ? 0.39 : 0.16)
    const tension = Math.exp(-6 * taper) * volume
    let z = 0.004 + depth * 0.5 * volume
    const crease = Math.sin(u * 34 + v * 8) * Math.sin(v * 26 + u * 12) + 0.5 * Math.sin(u * 15 - v * 46)
    z += (linen ? 0.027 : 0.009) * tension * crease
    if (side > 0) {
      for (const pin of buttons) {
        const x = p.x - pin.x,
          y = p.y - pin.y
        const angle = Math.atan2(y, x)
        const radius = Math.hypot(x, y)
        const pleat = Math.sin(6 * angle + radius * 23) * Math.sin(3 * angle + 0.7)
        z -= 0.048 * Math.exp((-radius * radius) / 0.0045) + 0.009 * pleat * Math.exp(-radius * 10)
      }
    }
    position.setXYZ(i, p.x, p.y, z * side)
    uv.setXY(i, (0.5 + 0.5 * u) * (linen ? 2 : width / 0.78), (0.5 + 0.5 * v) * (linen ? 1 : height / 0.78))
  }
  shell.computeVertexNormals()
  for (const pin of buttons) pin.z = depth * 0.5 - 0.043

  const loop = []
  for (const s of [1, -1]) {
    for (let i = 0; i < segments; i++) loop.push(outline(s * ((2 * i) / segments - 1), -s))
    for (let i = 0; i < segments; i++) loop.push(outline(s, s * ((2 * i) / segments - 1)))
  }
  const path = new T.CatmullRomCurve3(loop, true)
  const welt = new T.TubeGeometry(path, segments * 4, linen ? 0.005 : 0.007, 6, true)
  return { shell, welt, buttons }
}
