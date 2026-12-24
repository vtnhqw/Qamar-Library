import * as T from 'three'
import { type Book, seed, ink, color } from './library'

export type C = CanvasRenderingContext2D
export function paint(w: number, h: number, draw: (c: C) => void, lit = true) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  draw(el.getContext('2d')!)
  const map = new T.CanvasTexture(el)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return lit ? new T.MeshLambertMaterial({ map }) : new T.MeshBasicMaterial({ map })
}
export function rand(n: number) {
  return () => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0
    return n / 4294967296
  }
}
export function grain(c: C, amount = 20000) {
  const r = rand(103)
  for (let i = 0; i < amount; i++) {
    c.fillStyle = r() > 0.5 ? '#fff5d11a' : '#2f070817'
    c.fillRect(r() * c.canvas.width, r() * c.canvas.height, r() * 3 + 1, 1.8)
  }
}
export function wood(c: C) {
  const r = rand(589)
  c.fillStyle = '#fff0d8'
  c.fillRect(0, 0, 512, 128)
  for (let i = 0; i < 180; i++) {
    c.strokeStyle = r() > 0.45 ? '#77240011' : '#ffffff33'
    c.lineWidth = r() * 2
    const y = r() * 128
    c.beginPath()
    c.moveTo(0, y)
    c.bezierCurveTo(130, y + r() * 11 - 5, 350, y + r() * 11 - 5, 512, y)
    c.stroke()
  }
}
export function floor(c: C) {
  const r = rand(81)
  for (let i = 0; i < 32; i++)
    for (let j = -1; j < 5; j++) {
      const x = 420 * j + ((i * 135) % 420),
        y = i * 64
      c.fillStyle = '#694129'
      c.fillRect(x, y, 420, 64)
      c.fillStyle = 'hsl(' + (24 + r() * 6) + ' 53% ' + (49 + r() * 13) + '%)'
      c.fillRect(x + 1, y + 1, 418, 62)
      c.fillStyle = '#ffe89c68'
      c.fillRect(x + 1, y + 1, 418, 2)
      for (let k = 0; k < 54; k++) {
        c.fillStyle = r() > 0.5 ? '#6b240812' : '#fff3c715'
        c.fillRect(x + r() * 250, y + r() * 62, r() * 165, r() * 2)
      }
    }
  grain(c, 65000)
}
export function rug(c: C) {
  const cream = '#ffdfaa',
    navy = '#223f47',
    red = '#a63e27',
    orange = '#e18445',
    sage = '#839a81'
  function diamond(x: number, y: number, r: number, col: string) {
    c.fillStyle = col
    c.beginPath()
    c.moveTo(x - r, y)
    c.lineTo(x, y - r)
    c.lineTo(x + r, y)
    c.lineTo(x, y + r)
    c.fill()
  }
  function star(x: number, y: number, r: number, col: string) {
    c.save()
    c.translate(x, y)
    diamond(0, 0, r, col)
    c.rotate(Math.PI / 4)
    diamond(0, 0, r, col)
    diamond(0, 0, r * 0.5, col === cream ? red : cream)
    diamond(0, 0, r * 0.24, navy)
    c.restore()
  }
  ;[red, cream, navy, cream, red, orange, navy, cream, navy, red].forEach((col, i) => {
    const n = [0, 9, 14, 23, 29, 96, 102, 116, 124, 132][i]
    c.fillStyle = col
    c.fillRect(n, n, 1536 - 2 * n, 1024 - 2 * n)
  })
  for (let i = 0; i < 2; i++) {
    c.save()
    if (i) {
      c.translate(1536, 1024)
      c.rotate(Math.PI)
    }
    for (let x = 64; x < 1500; x += 64) star(x, 62, 27, x % 128 === 0 ? cream : navy)
    for (let y = 126; y < 946; y += 64) star(62, y, 27, y % 128 === 62 ? cream : navy)
    for (let x = 165; x < 1450; x += 44) diamond(x, 111, 8, orange)
    c.restore()
  }
  for (let i = -5; i <= 5; i++)
    for (let j = -3; j <= 3; j++) {
      const x = 768 + i * 112,
        y = 512 + j * 103
      if (Math.abs(i) + Math.abs(j) < 4) continue
      star(x, y, (i + j) % 2 ? 35 : 22, [sage, cream, orange, navy][Math.abs(i + j) % 4])
      diamond(x - 46, y + 38, 10, cream)
    }
  c.save()
  c.translate(768, 512)
  c.scale(1.38, 1)
  ;[cream, orange, navy, cream, navy, red, cream].forEach((col, i) =>
    diamond(0, 0, [363, 346, 323, 229, 215, 194, 165][i], col),
  )
  star(0, 0, 127, navy)
  for (let i = 0; i < 4; i++) {
    star(0, 272, 39, orange)
    star(133, 132, 31, sage)
    c.rotate(Math.PI / 2)
  }
  c.restore()
  for (let y = 0; y < 1024; y += 4) {
    c.fillStyle = '#34091522'
    c.fillRect(0, y, 1536, 1)
  }
  grain(c, 68000)
}
export function poster(c: C) {
  c.fillStyle = '#f9e9bd'
  c.fillRect(0, 0, 480, 620)
  c.save()
  c.beginPath()
  c.roundRect(36, 38, 408, 480, [204, 204, 0, 0])
  c.clip()
  c.fillStyle = '#f6cf86'
  c.fillRect(0, 0, 480, 620)
  c.fillStyle = '#e85e2e'
  c.beginPath()
  c.arc(273, 196, 80, 0, 7)
  c.fill()
  ;['#dd8344', '#b44826', '#5c7961', '#214947'].forEach((col, i) => {
    c.fillStyle = col
    c.beginPath()
    c.moveTo(0, 610)
    for (let x = 0; x < 485; x++)
      c.lineTo(x, 286 + 58 * i + 49 * Math.sin(x / 107 + i * 2) + 12 * Math.sin(x / 40 + i))
    c.lineTo(480, 610)
    c.fill()
  })
  c.restore()
  c.fillStyle = '#24403c'
  c.font = 'bold 36px Georgia'
  c.textAlign = 'center'
  c.fillText('A T L A S', 240, 579)
  grain(c)
}
export function sceneOutside(c: C) {
  const g = c.createLinearGradient(0, 0, 0, 768)
  g.addColorStop(0, '#8bceef')
  g.addColorStop(0.6, '#fffae5')
  g.addColorStop(1, '#d2d998')
  c.fillStyle = g
  c.fillRect(0, 0, 768, 768)
  const r = rand(98)
  for (let i = 0; i < 5; i++) {
    c.fillStyle = ['#fffef4', '#c4d6ae', '#8bb78a', '#689875', '#4f8059'][i]
    for (let j = 0; j < 60; j++) {
      let x = r() * 768,
        y = i === 0 ? 180 + Math.sin(x / 132) * 43 : 360 + i * 78 + Math.sin(x / 119 + i) * 66 + r() * 70
      c.beginPath()
      c.arc(x, y, 18 + r() * 56, 0, 7)
      c.fill()
    }
  }
}
export function spine(b: Book) {
  return paint(128, 512, (c) => {
    const h = seed(b)
    c.fillStyle = color(b)
    c.fillRect(0, 0, 128, 512)
    c.fillStyle = ink(b)
    const style = h % 5
    for (const y of [20, 475]) {
      c.fillRect(0, y, 128, 4)
      if (style !== 1) c.fillRect(0, y + 11, 128, 2)
    }
    if (style === 1 || style === 2) {
      c.fillRect(0, 66, 128, 334)
      c.fillStyle = color(b)
    }
    c.textAlign = 'center'
    c.font = 'bold 44px Georgia'
    c.fillText(style % 2 ? '✦' : '❖', 64, 456)
    c.translate(64, 231)
    c.rotate(Math.PI / 2)
    c.font = 'bold 36px Georgia'
    const lines = b.title.length > 15 ? b.title.split(/ (?=[^ ]*(?: [^ ]*)?$)/) : [b.title]
    const first = lines.length > 1 ? lines.slice(0, -1).join(' ') : lines[0]
    c.fillText(first, 0, lines.length > 1 ? -7 : 11, 306)
    if (lines.length > 1) c.fillText(lines.at(-1)!, 0, 31, 302)
    c.resetTransform()
    const g = c.createLinearGradient(0, 0, 128, 0)
    g.addColorStop(0, '#21090066')
    g.addColorStop(0.16, '#fff3d82b')
    g.addColorStop(0.47, '#ffffff00')
    g.addColorStop(0.91, '#20060033')
    g.addColorStop(1, '#10020077')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 512)
    grain(c, 1100)
  })
}
export function cover(b: Book, onLoad: () => void) {
  const mat = paint(384, 560, (c) => {
    c.fillStyle = color(b)
    c.fillRect(0, 0, 384, 560)
    c.strokeStyle = c.fillStyle = ink(b)
    for (const n of [14, 20]) c.strokeRect(n, n, 384 - 2 * n, 560 - 2 * n)
    c.textAlign = 'center'
    c.font = 'bold 37px Georgia'
    const words = b.title.split(' '),
      lines: string[] = []
    let line = ''
    for (const w of words) {
      if (line && c.measureText(line + ' ' + w).width > 300) {
        lines.push(line)
        line = ''
      }
      line = (line + ' ' + w).trim()
    }
    lines.push(line)
    lines.forEach((l, i) => c.fillText(l, 192, 147 + (i - lines.length / 2) * 43, 320))
    c.save()
    c.translate(192, 322)
    for (let j = 0; j < 16; j++) {
      c.rotate(Math.PI / 8)
      c.beginPath()
      c.ellipse(0, 38, 18, 55, 0, 0, Math.PI * 2)
      c.stroke()
    }
    c.restore()
    c.font = 'italic 26px Georgia'
    c.fillText(b.author, 192, 483, 315)
    grain(c, 4600)
  })
  if (b.cover) {
    new T.TextureLoader().load(b.cover, (t) => {
      t.colorSpace = T.SRGBColorSpace
      mat.map?.dispose()
      mat.map = t
      mat.needsUpdate = true
      onLoad()
    })
  }
  return mat
}
