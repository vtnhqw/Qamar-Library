import * as T from 'three'
import { rand } from './art'

export function finishes(invalidate: () => void) {
  const loader = new T.TextureLoader()
  function surface(name: string, roughness: number, bumpScale: number) {
    const map = loader.load('/room/' + name + '.webp', invalidate)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    map.wrapS = map.wrapT = T.MirroredRepeatWrapping
    return new T.MeshStandardMaterial({
      map,
      roughness,
      bumpMap: map,
      bumpScale,
    })
  }
  const grain = loader.load('/room/walnut.webp', invalidate)
  grain.anisotropy = 4
  grain.wrapS = grain.wrapT = T.MirroredRepeatWrapping
  const plaster = surface('plaster', 0.94, 0.25)
  const linen = surface('linen', 0.88, 0.21)
  // Pale oak keeps the grain as relief, without the dark walnut pigment.
  const oak = new T.MeshStandardMaterial({
    color: '#d8c5a5',
    roughness: 0.72,
    bumpMap: grain,
    bumpScale: 0.006,
  })
  const textile = linen.clone()
  textile.color.set('#e2e2da')
  textile.bumpScale = 0.012
  const flatweave = linen.clone()
  flatweave.color.set('#b7bcb8')
  flatweave.bumpScale = 0.008
  flatweave.map = linen.map!.clone()
  flatweave.map.repeat.set(8, 5)
  const variations = rand(515)

  // Sample a different strip of the veneer on each board. Orient the long
  // grain along the stile or rail and keep the pores to scale on narrow edges.
  function dressBox(g: T.BoxGeometry, m: T.Material, w: number, h: number, d: number) {
    if (!(m instanceof T.MeshStandardMaterial)) return
    const wood = m.bumpMap === grain
    const scale = wood ? 1.42 : m.map === linen.map ? 0.64 : m.bumpMap === plaster.bumpMap ? 2.25 : 0
    if (!scale) return
    const uv = g.attributes.uv
    const x = variations(),
      y = variations()
    for (let i = 0; i < uv.count; i++) {
      const face = Math.floor((3 * i) / uv.count)
      const u = (uv.getX(i) * (face === 0 ? d : w)) / scale
      const v = (uv.getY(i) * (face === 1 ? d : h)) / scale
      const vertical = wood && h > w && face !== 1
      uv.setXY(i, x + (vertical ? v : u), y + (vertical ? u : v))
    }
  }
  return { oak, textile, flatweave, plaster, linen, dressBox }
}

// One continuous mesh with independent UVs per plank, paired with the floor
// occlusion map. The narrow bevels catch reflections along the board joints.
export function floorboards() {
  const r = rand(391)
  const vertices: number[] = [],
    coords: number[] = [],
    shades: number[] = []
  const rows = 36,
    pitch = 8.3 / rows
  for (let j = 0; j < rows; j++) {
    const z = -4.15 + j * pitch
    let x = -4
    while (x < 4) {
      const end = Math.min(4, x + (x === -4 ? 0.4 : 1.41) + 1.11 * r())
      const u = r(),
        v = r(),
        tint = 0.94 + r() * 0.09
      function quad(a: number, b: number, c: number, d: number, y0: number, y1: number) {
        for (const k of [0, 1, 2, 2, 1, 3]) {
          const px = k & 2 ? b : a,
            pz = k & 1 ? d : c
          const height = k & 1 ? y1 : y0
          vertices.push(px, height, pz)
          coords.push(u + (px - x) / 1.65, v + (pz - z) / 1.65)
          const l = height < 0 ? 0.21 : tint
          shades.push(l, l, l)
        }
      }
      quad(x, end, z, z + 0.003, -0.002, 0)
      quad(x, end, z + 0.003, z + pitch - 0.003, 0, 0)
      quad(x, end, z + pitch - 0.003, z + pitch, 0, -0.002)
      x = end
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(coords, 2))
  g.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
  g.computeVertexNormals()
  return g
}

// A small HDR reflection probe for the window, ceiling fixture and warm
// woodwork. Three prefilters this once for all the different surface finishes.
export function reflectionProbe() {
  const w = 256,
    h = 128,
    pixels = new Uint16Array(w * h * 4)
  for (let i = 0; i < w * h; i++) {
    const azimuth = ((i % w) / w - 0.5) * Math.PI * 2
    const altitude = (Math.floor(i / w) / h - 0.5) * Math.PI
    const x = Math.cos(azimuth) * Math.cos(altitude)
    const y = Math.sin(altitude)
    const z = Math.sin(azimuth) * Math.cos(altitude)
    let color = y < -0.3 ? [0.24, 0.125, 0.064] : [0.18, 0.16, 0.13]
    if (y > 0.56) color = [0.55, 0.47, 0.37]
    if (x < -0.69 && y > -0.18 && y < 0.45 && Math.abs(z) > 0.025) color = [5.8, 6.4, 7.9]
    if (z < -0.67 && Math.abs(y) < 0.47 && Math.abs((y + 0.6) % 0.19) < 0.02) color = [2.9, 1.27, 0.5]
    if (y > 0.93) color = [9, 6.5, 4]
    for (let k = 0; k < 4; k++) pixels[4 * i + k] = T.DataUtils.toHalfFloat(color[k] ?? 1)
  }
  const probe = new T.DataTexture(pixels, w, h, T.RGBAFormat, T.HalfFloatType)
  probe.mapping = T.EquirectangularReflectionMapping
  probe.needsUpdate = true
  return probe
}
