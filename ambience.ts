import { useEffect, useRef, useState } from 'react'

export type Sound = 'Off' | 'Rain' | 'Fireplace'

// Layer a filtered noise bed with independent short taps or ember crackles.
// The buffer is created only on demand and loops without a silent interval.
function texture(ctx: AudioContext, sound: Sound) {
  const rain = sound === 'Rain'
  const rate = ctx.sampleRate
  const buffer = ctx.createBuffer(2, rate * 16, rate)
  const noise = () => Math.random() * 2 - 1
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c)
    let low = 0,
      mid = 0
    for (let i = 0; i < data.length; i++) {
      const white = noise()
      low += 0.021 * (white - low)
      mid += 0.26 * (white - mid)
      data[i] = rain ? low * 0.46 + mid * 0.21 + white * 0.022 : low * 0.73 + mid * 0.02
    }
    for (let n = 0; n < (rain ? 1750 : 165); n++) {
      const start = Math.floor(Math.random() * data.length)
      const len = Math.floor(rate * (rain ? 0.022 : 0.004 + Math.random() * 0.039))
      const pitch = ((rain ? 680 + Math.random() * 1750 : 260 + Math.random() * 540) * Math.PI * 2) / rate
      const level = rain ? 0.025 + Math.random() * 0.054 : 0.05 + Math.random() ** 3 * 0.27
      for (let i = 0; i < len; i++) {
        const t = i / len
        const sample = rain
          ? Math.sin(pitch * i * (1 + 0.45 * t)) + noise() * 0.45
          : noise() + 0.36 * Math.sin(pitch * i)
        data[(start + i) % data.length] += sample * level * Math.exp(-6 * t)
      }
    }
  }
  return buffer
}

export function useAmbience() {
  const [sound, select] = useState<Sound>('Off')
  const [volume, setVolume] = useState(35)
  const audio = useRef<{ ctx: AudioContext; gain: GainNode } | undefined>(undefined)
  function stop() {
    const prev = audio.current
    audio.current = undefined
    if (!prev) return
    prev.gain.gain.setTargetAtTime(0, prev.ctx.currentTime, 0.03)
    window.setTimeout(() => void prev.ctx.close(), 180)
  }
  useEffect(() => stop, [])
  async function play(value: Sound) {
    stop()
    select(value)
    if (value === 'Off') return
    try {
      const ctx = new AudioContext()
      const gain = ctx.createGain()
      audio.current = { ctx, gain }
      await ctx.resume()
      if (audio.current?.ctx !== ctx) return
      const source = ctx.createBufferSource()
      source.buffer = texture(ctx, value)
      source.loop = true
      gain.gain.value = 0
      gain.gain.setTargetAtTime(volume / 100, ctx.currentTime, 0.18)
      source.connect(gain).connect(ctx.destination)
      source.start()
    } catch {
      stop()
      select('Off')
      throw new Error('Audio unavailable')
    }
  }
  function adjust(n: number) {
    setVolume(n)
    const current = audio.current
    if (current) current.gain.gain.setTargetAtTime(n / 100, current.ctx.currentTime, 0.03)
  }
  return { sound, volume, play, adjust }
}
