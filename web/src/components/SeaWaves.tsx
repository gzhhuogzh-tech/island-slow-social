// 模块：组件 · 海水波动（SeaWaves）
// 职责：首页的活背景。Canvas 2D 多层谐波 + 月光反射柱 + 星野 + 雾带 + 远岛剪影
// 纪律：海况只改光与浪的脾气，不改布局；页面隐藏暂停 rAF；reduced-motion 降级为静态海面
// 实现备注：色值一律用 RGB 三元组做插值，不用字符串拼色（避免非法颜色导致渐变变黑）

import { useEffect, useRef } from 'react'
import { MOOD_MAP } from '../lib/moods'
import type { MoodCode } from '../lib/types'

type Theme = 'day' | 'night'
type RGB = [number, number, number]

interface Palette {
  skyTop: RGB
  skyMid: RGB
  skyBottom: RGB
  seaFar: RGB
  seaNear: RGB
  sun: RGB
  foam: RGB
  ridge: RGB
  fog: RGB
  star: RGB
}

const NIGHT: Palette = {
  skyTop: [3, 7, 26],
  skyMid: [10, 21, 51],
  skyBottom: [27, 44, 85],
  seaFar: [34, 51, 94],
  seaNear: [8, 15, 38],
  sun: [255, 226, 166],
  foam: [216, 230, 255],
  ridge: [3, 7, 18],
  fog: [168, 190, 226],
  star: [246, 243, 232],
}

const DAY: Palette = {
  skyTop: [143, 179, 200],
  skyMid: [182, 206, 219],
  skyBottom: [213, 227, 234],
  seaFar: [170, 196, 212],
  seaNear: [96, 126, 148],
  sun: [255, 246, 216],
  foam: [255, 255, 255],
  ridge: [88, 116, 138],
  fog: [240, 246, 250],
  star: [255, 255, 255],
}

interface WaveLayer {
  depth: number
  amp: number
  mix: [number, number, number]
  wave: [number, number, number]
  speed: [number, number, number]
  shade: number
}

const LAYERS: WaveLayer[] = [
  { depth: 0.016, amp: 0.003, mix: [1, 0.5, 0.3], wave: [0.92, 0.47, 0.26], speed: [0.35, 0.55, 0.8], shade: 0.05 },
  { depth: 0.045, amp: 0.005, mix: [1, 0.55, 0.28], wave: [0.78, 0.36, 0.19], speed: [0.5, 0.72, 0.95], shade: 0.16 },
  { depth: 0.105, amp: 0.011, mix: [1, 0.6, 0.32], wave: [0.58, 0.26, 0.14], speed: [0.62, 0.9, 1.2], shade: 0.3 },
  { depth: 0.2, amp: 0.018, mix: [1, 0.62, 0.34], wave: [0.42, 0.19, 0.095], speed: [0.75, 1.05, 1.45], shade: 0.5 },
  { depth: 0.34, amp: 0.026, mix: [1, 0.58, 0.3], wave: [0.34, 0.15, 0.075], speed: [0.9, 1.25, 1.7], shade: 0.72 },
]

const TAU = Math.PI * 2
const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v))

const rgba = (color: RGB, alpha: number): string =>
  `rgba(${color[0]},${color[1]},${color[2]},${clamp(alpha, 0, 1).toFixed(4)})`

const mix = (from: RGB, to: RGB, amount: number): RGB => {
  const t = clamp(amount, 0, 1)
  return [
    Math.round(from[0] + (to[0] - from[0]) * t),
    Math.round(from[1] + (to[1] - from[1]) * t),
    Math.round(from[2] + (to[2] - from[2]) * t),
  ]
}

const lighten = (color: RGB, amount: number): RGB => mix(color, [255, 255, 255], amount)

interface Star {
  x: number
  y: number
  r: number
  phase: number
  speed: number
}

interface Glint {
  dx: number
  dy: number
  w: number
  phase: number
  speed: number
}

interface Drop {
  x: number
  y: number
  len: number
  speed: number
  drift: number
}

interface Sparkle {
  dx: number
  dy: number
  phase: number
  speed: number
  size: number
}

interface Ripple {
  x: number
  dy: number
  w: number
  phase: number
  speed: number
  drift: number
}

interface MoodParams {
  amp: number
  speed: number
  warmth: number
  fog: number
  stars: number
  storm: number
}

function paramsOf(code: MoodCode | ''): MoodParams {
  if (!code) return { amp: 0.85, speed: 0.85, warmth: 0.7, fog: 0.3, stars: 0.85, storm: 0 }
  const mood = MOOD_MAP[code]
  return {
    amp: mood.amp,
    speed: mood.speed,
    warmth: mood.warmth,
    fog: mood.fog,
    stars: mood.stars,
    storm: code === 'storm' ? 1 : 0,
  }
}

interface SeaWavesProps {
  mood: MoodCode | ''
  theme: Theme
  /** 减少动态时只画一帧静态海面 */
  reduceMotion?: boolean
  /** 地平线位置（占视口高度比例）；首页按内容底边动态给，保证问候不会压到水面上 */
  horizonRatio?: number
  className?: string
}

export function SeaWaves({
  mood,
  theme,
  reduceMotion = false,
  horizonRatio = 0.66,
  className,
}: SeaWavesProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const moodRef = useRef(mood)
  const themeRef = useRef(theme)
  const pointerRef = useRef({ x: 0, y: 0, tx: 0, ty: 0 })
  const horizonRef = useRef(horizonRatio)
  const resizeRef = useRef<(() => void) | null>(null)

  moodRef.current = mood
  themeRef.current = theme
  horizonRef.current = horizonRatio

  useEffect(() => {
    resizeRef.current?.()
  }, [horizonRatio])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) return

    let width = 0
    let height = 0
    let horizon = 0
    let stars: Star[] = []
    let glints: Glint[] = []
    let drops: Drop[] = []
    let sparkles: Sparkle[] = []
    let ripples: Ripple[] = []
    let raf = 0
    let running = true
    let start = performance.now()

    const current = paramsOf(moodRef.current)
    const sunX = () => width * 0.7 + pointerRef.current.x * width * 0.01
    const sunY = () => horizon - height * 0.235
    const paletteOf = (): Palette => (themeRef.current === 'day' ? DAY : NIGHT)

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      width = Math.max(1, Math.round(rect.width))
      height = Math.max(1, Math.round(rect.height))
      const dpr = clamp(window.devicePixelRatio || 1, 1, 2)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      horizon = Math.round(height * clamp(horizonRef.current, 0.52, 0.84))
      const seaDepth = height - horizon

      const starCount = clamp(Math.round((width * horizon) / 9000), 40, 170)
      stars = Array.from({ length: starCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * (horizon - 30) + 10,
        r: Math.random() * 1.2 + 0.35,
        phase: Math.random() * TAU,
        speed: 0.35 + Math.random() * 1.1,
      }))

      glints = Array.from({ length: clamp(Math.round(width / 18), 30, 110) }, () => {
        const t = Math.pow(Math.random(), 1.9)
        return {
          dx: (Math.random() - 0.5) * (0.05 + t * 0.16),
          dy: t * seaDepth * 0.82,
          w: 3 + Math.random() * 30 * (0.35 + t * 1.1),
          phase: Math.random() * TAU,
          speed: 0.4 + Math.random() * 1.4,
        }
      })

      sparkles = Array.from({ length: 22 }, () => {
        const t = Math.pow(Math.random(), 2.2)
        return {
          dx: (Math.random() - 0.5) * (0.03 + t * 0.1),
          dy: t * seaDepth * 0.5,
          phase: Math.random() * TAU,
          speed: 0.8 + Math.random() * 2.2,
          size: 0.8 + Math.random() * 1.4,
        }
      })

      drops = Array.from({ length: 90 }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        len: 10 + Math.random() * 22,
        speed: 22 + Math.random() * 34,
        drift: 2.2 + Math.random() * 2,
      }))

      ripples = Array.from({ length: clamp(Math.round(width / 9), 40, 200) }, () => {
        const t = Math.pow(Math.random(), 1.25)
        return {
          x: Math.random() * width,
          dy: t * seaDepth * 0.96,
          w: 2 + Math.random() * 12,
          phase: Math.random() * TAU,
          speed: 0.4 + Math.random() * 1.6,
          drift: 0.3 + Math.random() * 1.4,
        }
      })
    }

    const drawSky = (palette: Palette, p: MoodParams) => {
      const sky = ctx.createLinearGradient(0, 0, 0, horizon + 2)
      sky.addColorStop(0, rgba(palette.skyTop, 1))
      sky.addColorStop(0.6, rgba(palette.skyMid, 1))
      sky.addColorStop(1, rgba(palette.skyBottom, 1))
      ctx.fillStyle = sky
      ctx.fillRect(0, 0, width, horizon + 2)

      const glowY = horizon - height * 0.015
      const glow = ctx.createRadialGradient(width * 0.7, glowY, 0, width * 0.7, glowY, width * 0.6)
      const glowStrength = themeRef.current === 'day' ? 0.62 : 0.28
      glow.addColorStop(0, rgba(palette.sun, glowStrength * (0.45 + p.warmth * 0.4)))
      glow.addColorStop(0.5, rgba(palette.sun, 0.05 * (0.4 + p.warmth)))
      glow.addColorStop(1, rgba(palette.sun, 0))
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, width, horizon + 2)
    }

    const drawSeaBase = (palette: Palette, p: MoodParams) => {
      const sea = ctx.createLinearGradient(0, horizon, 0, height)
      sea.addColorStop(0, rgba(mix(palette.seaFar, palette.seaNear, 0.22), 1))
      sea.addColorStop(0.3, rgba(mix(palette.seaFar, palette.seaNear, 0.6), 1))
      sea.addColorStop(1, rgba(palette.seaNear, 1))
      ctx.fillStyle = sea
      ctx.fillRect(0, horizon, width, height - horizon + 2)

      const line = ctx.createLinearGradient(0, 0, width, 0)
      line.addColorStop(0, rgba(palette.foam, 0.03))
      line.addColorStop(0.6, rgba(palette.foam, 0.07 + p.warmth * 0.06))
      line.addColorStop(0.7, rgba(palette.sun, 0.2 + p.warmth * 0.16))
      line.addColorStop(0.85, rgba(palette.foam, 0.05))
      line.addColorStop(1, rgba(palette.foam, 0.02))
      ctx.fillStyle = line
      ctx.fillRect(0, horizon - 0.5, width, 1.5)
    }

    const drawStars = (palette: Palette, p: MoodParams, t: number) => {
      if (p.stars <= 0.04) return
      ctx.save()
      for (const star of stars) {
        const twinkle = 0.55 + 0.45 * Math.sin(t * 0.0012 * star.speed + star.phase)
        ctx.globalAlpha = clamp(p.stars * twinkle * 0.85, 0, 1)
        ctx.fillStyle = rgba(palette.star, 1)
        ctx.beginPath()
        ctx.arc(star.x + pointerRef.current.x * 6, star.y + pointerRef.current.y * 3, star.r, 0, TAU)
        ctx.fill()
      }
      ctx.restore()
    }

    const drawSun = (palette: Palette, p: MoodParams, t: number) => {
      const cx = sunX()
      const cy = sunY()
      const radius = Math.max(13, height * (themeRef.current === 'day' ? 0.02 : 0.023))
      const breathe = 0.92 + 0.08 * Math.sin(t * 0.0004)

      const halo = ctx.createRadialGradient(cx, cy, radius * 0.6, cx, cy, radius * 10 * breathe)
      halo.addColorStop(0, rgba(palette.sun, 0.26 + p.warmth * 0.16))
      halo.addColorStop(0.25, rgba(palette.sun, 0.1 + p.warmth * 0.1))
      halo.addColorStop(0.6, rgba(palette.sun, 0.03))
      halo.addColorStop(1, rgba(palette.sun, 0))
      ctx.fillStyle = halo
      ctx.fillRect(cx - radius * 11, cy - radius * 11, radius * 22, radius * 22)

      ctx.beginPath()
      ctx.fillStyle = rgba(palette.sun, 0.5 + p.warmth * 0.4)
      ctx.arc(cx, cy, radius, 0, TAU)
      ctx.fill()

      const core = ctx.createRadialGradient(cx - radius * 0.2, cy - radius * 0.2, 0, cx, cy, radius)
      core.addColorStop(0, rgba([255, 255, 255], 0.9))
      core.addColorStop(0.65, rgba(palette.sun, 0.5))
      core.addColorStop(1, rgba(palette.sun, 0))
      ctx.fillStyle = core
      ctx.beginPath()
      ctx.arc(cx, cy, radius, 0, TAU)
      ctx.fill()
    }

    const drawIsland = (palette: Palette, p: MoodParams, t: number) => {
      const base = horizon + 1
      const night = themeRef.current === 'night'
      ctx.save()
      ctx.fillStyle = rgba(palette.ridge, night ? 0.92 : 0.42)
      ctx.beginPath()
      ctx.moveTo(width * 0.44, base)
      ctx.bezierCurveTo(width * 0.5, base - height * 0.03, width * 0.54, base - height * 0.008, width * 0.6, base - height * 0.02)
      ctx.bezierCurveTo(width * 0.64, base - height * 0.032, width * 0.68, base - height * 0.006, width * 0.72, base - height * 0.012)
      ctx.bezierCurveTo(width * 0.78, base - height * 0.026, width * 0.84, base - height * 0.004, width * 0.9, base)
      ctx.lineTo(width * 0.44, base)
      ctx.closePath()
      ctx.fill()

      const towerX = width * 0.665
      const towerTop = base - height * 0.05
      ctx.fillStyle = rgba(palette.ridge, night ? 0.95 : 0.5)
      ctx.fillRect(towerX, towerTop, Math.max(1.5, width * 0.0015), base - towerTop)

      const blink = 0.55 + 0.45 * Math.sin(t * 0.0009)
      const lightColor: RGB = night ? [255, 217, 138] : [255, 243, 210]
      const lightRadius = Math.max(10, height * 0.016)
      const light = ctx.createRadialGradient(towerX, towerTop, 0, towerX, towerTop, lightRadius * (0.9 + blink * 0.4))
      light.addColorStop(0, rgba(lightColor, 0.85 * p.warmth + 0.1))
      light.addColorStop(1, rgba(lightColor, 0))
      ctx.fillStyle = light
      ctx.beginPath()
      ctx.arc(towerX, towerTop, lightRadius * 1.25, 0, TAU)
      ctx.fill()
      ctx.beginPath()
      ctx.fillStyle = rgba(lightColor, 0.7 + blink * 0.3)
      ctx.arc(towerX, towerTop, 1.7, 0, TAU)
      ctx.fill()
      ctx.restore()
    }

    const waveHeight = (layer: WaveLayer, x: number, t: number, p: MoodParams, offset: number): number => {
      const amp = height * layer.amp * p.amp
      const tSec = t * 0.001 * p.speed
      const a = Math.sin((TAU / (width * layer.wave[0])) * x + tSec * layer.speed[0] + offset)
      const b = Math.sin((TAU / (width * layer.wave[1])) * x - tSec * layer.speed[1] + offset * 1.7 + 1.3)
      const c = Math.sin((TAU / (width * layer.wave[2])) * x + tSec * layer.speed[2] + offset * 2.4 + 4.1)
      const d = Math.sin((TAU / (width * 0.085)) * x - tSec * 2.1 + offset * 3.3)
      const e = Math.sin((TAU / (width * 0.043)) * x + tSec * 2.6 + offset * 4.7)
      const sum = a * layer.mix[0] + b * layer.mix[1] + c * layer.mix[2] + d * 0.26 + e * 0.14
      return horizon + height * layer.depth + (sum / 2.25) * amp
    }

    const drawLayer = (palette: Palette, layer: WaveLayer, index: number, t: number, p: MoodParams) => {
      const night = themeRef.current === 'night'
      const offset = index * 1.37
      const step = width < 720 ? 7 : 10
      const baseY = horizon + height * layer.depth
      const crest = mix(palette.seaFar, palette.seaNear, layer.shade)
      const deep = mix(palette.seaFar, palette.seaNear, Math.min(1, layer.shade + 0.24))

      ctx.beginPath()
      ctx.moveTo(-step, waveHeight(layer, -step, t, p, offset))
      for (let x = 0; x <= width + step; x += step) {
        ctx.lineTo(x, waveHeight(layer, x, t, p, offset))
      }
      ctx.lineTo(width + step, height + step)
      ctx.lineTo(-step, height + step)
      ctx.closePath()

      const fill = ctx.createLinearGradient(0, baseY - height * layer.amp * p.amp * 2.2, 0, height)
      fill.addColorStop(0, rgba(lighten(crest, night ? 0.06 : 0.12), 1))
      fill.addColorStop(0.35, rgba(crest, 1))
      fill.addColorStop(1, rgba(deep, 1))
      ctx.fillStyle = fill
      ctx.fill()

      // 波峰高光：断成一段段的碎光（连续一条线会像山脊）
      const dashAlpha = (0.13 + p.warmth * 0.17) * (0.55 + index * 0.16)
      ctx.beginPath()
      let drawing = false
      for (let x = 0; x <= width + step; x += step) {
        const y = waveHeight(layer, x, t, p, offset)
        const visible = 0.5 + 0.5 * Math.sin(x * 0.019 + t * 0.00045 * (0.6 + index * 0.35) + index * 2.3)
        if (visible > 0.58) {
          if (!drawing) {
            ctx.moveTo(x, y)
            drawing = true
          } else {
            ctx.lineTo(x, y)
          }
        } else {
          drawing = false
        }
      }
      ctx.strokeStyle = rgba(palette.foam, dashAlpha)
      ctx.lineWidth = 0.5 + index * 0.2
      ctx.stroke()

      // 太阳那一列的暖色波峰
      const cx = sunX()
      const spread = width * (0.1 + layer.shade * 0.06)
      const left = Math.max(0, cx - spread)
      const right = Math.min(width, cx + spread)
      if (right > left) {
        ctx.beginPath()
        let started = false
        for (let x = left; x <= right + step; x += step) {
          const y = waveHeight(layer, x, t, p, offset)
          if (!started) {
            ctx.moveTo(x, y)
            started = true
          } else {
            ctx.lineTo(x, y)
          }
        }
        ctx.strokeStyle = rgba(palette.sun, (0.06 + p.warmth * 0.22) * (0.4 + index * 0.2))
        ctx.lineWidth = 0.8 + index * 0.3
        ctx.stroke()
      }
    }

    const drawRipples = (palette: Palette, t: number, p: MoodParams) => {
      const seaDepth = height - horizon
      ctx.save()
      for (const ripple of ripples) {
        const fade = 1 - ripple.dy / (seaDepth * 1.12)
        const phase = Math.sin(t * 0.0009 * ripple.speed + ripple.phase)
        const alpha = clamp(fade * (0.05 + p.warmth * 0.06) * (0.55 + 0.45 * phase), 0, 0.16)
        if (alpha <= 0.008) continue
        const x = ripple.x + phase * 8 * ripple.drift
        const y = horizon + ripple.dy
        ctx.fillStyle = rgba(palette.foam, alpha)
        ctx.beginPath()
        ctx.ellipse(x, y, ripple.w, 0.9, 0, 0, TAU)
        ctx.fill()
      }
      ctx.restore()
    }

    const drawReflection = (palette: Palette, t: number, p: MoodParams) => {
      const cx = sunX()
      const seaDepth = height - horizon
      ctx.save()
      for (const glint of glints) {
        const x = cx + glint.dx * width
        const y = horizon + glint.dy
        const breathe = 0.5 + 0.5 * Math.sin(t * 0.0016 * glint.speed + glint.phase)
        const fade = 1 - glint.dy / (seaDepth * 0.92)
        const alpha = clamp(fade * (0.16 + p.warmth * 0.4) * breathe, 0, 0.8)
        if (alpha <= 0.012) continue
        ctx.fillStyle = rgba(palette.sun, alpha)
        ctx.beginPath()
        ctx.ellipse(x, y, glint.w, 1.1 + glint.dy * 0.0035, 0, 0, TAU)
        ctx.fill()
      }
      for (const sparkle of sparkles) {
        const alpha = 0.5 + 0.5 * Math.sin(t * 0.002 * sparkle.speed + sparkle.phase)
        if (alpha < 0.72) continue
        ctx.fillStyle = rgba([255, 255, 255], (alpha - 0.72) * 2.2 * (0.5 + p.warmth * 0.5))
        ctx.beginPath()
        ctx.arc(cx + sparkle.dx * width, horizon + sparkle.dy, sparkle.size, 0, TAU)
        ctx.fill()
      }

      // 灯塔脚下的一小列暖光：海面因此有第二个「活的」光源
      const towerX = width * 0.665
      const towerLight: RGB = themeRef.current === 'night' ? [255, 217, 138] : [255, 243, 210]
      for (let i = 0; i < 14; i += 1) {
        const f = i / 14
        const y = horizon + Math.pow(f, 1.5) * seaDepth * 0.26
        const alpha = (1 - f) * 0.34 * (0.55 + p.warmth * 0.5) * (0.6 + 0.4 * Math.sin(t * 0.0018 + i))
        ctx.fillStyle = rgba(towerLight, alpha)
        ctx.beginPath()
        ctx.ellipse(towerX + Math.sin(t * 0.001 + i * 0.7) * 3.2, y, 2 + f * 8, 0.9, 0, 0, TAU)
        ctx.fill()
      }
      ctx.restore()
    }

    const drawFog = (palette: Palette, t: number, p: MoodParams) => {
      if (p.fog <= 0.02) return
      const night = themeRef.current === 'night'
      const strength = night ? p.fog * 0.8 : p.fog * 0.55
      ctx.save()
      const bandTop = horizon - height * 0.055
      const band = ctx.createLinearGradient(0, bandTop, 0, horizon + height * 0.18)
      band.addColorStop(0, rgba(palette.fog, 0))
      band.addColorStop(0.4, rgba(palette.fog, strength))
      band.addColorStop(1, rgba(palette.fog, 0))
      ctx.fillStyle = band
      ctx.fillRect(0, bandTop, width, height * 0.24)

      for (let i = 0; i < 2; i += 1) {
        const speed = i === 0 ? 0.000018 : -0.000012
        const x = (((t * speed) % 1) + 1) % 1
        const fogX = x * width * 1.4 - width * 0.2
        const wisp = ctx.createRadialGradient(fogX, horizon + height * 0.01, 0, fogX, horizon + height * 0.01, width * 0.42)
        wisp.addColorStop(0, rgba(palette.fog, strength * (i === 0 ? 0.3 : 0.22)))
        wisp.addColorStop(1, rgba(palette.fog, 0))
        ctx.fillStyle = wisp
        ctx.fillRect(0, bandTop, width, height * 0.22)
      }
      ctx.restore()
    }

    const drawRain = (t: number, p: MoodParams) => {
      if (p.storm <= 0.02) return
      ctx.save()
      ctx.strokeStyle = `rgba(200,215,240,${(0.12 * p.storm).toFixed(3)})`
      ctx.lineWidth = 1
      ctx.beginPath()
      for (const drop of drops) {
        const y = ((drop.y + t * 0.001 * drop.speed * 12) % (height + 40)) - 20
        const x = (drop.x + y * 0.12 * drop.drift) % (width + 40)
        ctx.moveTo(x, y)
        ctx.lineTo(x - drop.drift, y + drop.len)
      }
      ctx.stroke()
      ctx.restore()
    }

    const render = (now: number) => {
      const t = now - start
      const p = current
      const tp = paramsOf(moodRef.current)
      const k = 0.035
      current.amp += (tp.amp - current.amp) * k
      current.speed += (tp.speed - current.speed) * k
      current.warmth += (tp.warmth - current.warmth) * k
      current.fog += (tp.fog - current.fog) * k
      current.stars += (tp.stars - current.stars) * k
      current.storm += (tp.storm - current.storm) * k

      pointerRef.current.x += (pointerRef.current.tx - pointerRef.current.x) * 0.05
      pointerRef.current.y += (pointerRef.current.ty - pointerRef.current.y) * 0.05

      const palette = paletteOf()
      ctx.save()
      drawSky(palette, p)
      drawStars(palette, p, t)
      drawSun(palette, p, t)
      drawSeaBase(palette, p)
      drawIsland(palette, p, t)
      drawFog(palette, t, p)
      for (let i = 0; i < LAYERS.length; i += 1) drawLayer(palette, LAYERS[i], i, t, p)
      drawRipples(palette, t, p)
      drawReflection(palette, t, p)
      drawRain(t, p)
      ctx.restore()
    }

    const frame = (now: number) => {
      if (!running) return
      render(now)
      raf = requestAnimationFrame(frame)
    }

    const startLoop = () => {
      if (raf || reduceMotion) return
      running = true
      raf = requestAnimationFrame(frame)
    }
    const stopLoop = () => {
      running = false
      if (raf) cancelAnimationFrame(raf)
      raf = 0
    }

    resize()
    resizeRef.current = () => {
      resize()
      if (reduceMotion) render(performance.now())
    }
    if (reduceMotion) {
      render(performance.now())
    } else {
      startLoop()
    }

    let resizeTimer = 0
    const scheduleResize = () => {
      window.clearTimeout(resizeTimer)
      resizeTimer = window.setTimeout(() => {
        resize()
        if (reduceMotion) render(performance.now())
      }, 160)
    }

    const onVisibility = () => {
      if (document.hidden) stopLoop()
      else startLoop()
    }

    const onPointer = (event: PointerEvent) => {
      pointerRef.current.tx = clamp((event.clientX / window.innerWidth) * 2 - 1, -1, 1)
      pointerRef.current.ty = clamp((event.clientY / window.innerHeight) * 2 - 1, -1, 1)
    }

    window.addEventListener('resize', scheduleResize)
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pointermove', onPointer, { passive: true })

    return () => {
      stopLoop()
      resizeRef.current = null
      window.clearTimeout(resizeTimer)
      window.removeEventListener('resize', scheduleResize)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pointermove', onPointer)
    }
  }, [theme, reduceMotion])

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />
}

