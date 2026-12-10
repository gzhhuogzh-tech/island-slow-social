// 模块：组件 · 海况天气（MoodWeather）
// 职责：全站天气层：晴朗微风=风带与飞絮，海雾=漂移雾团，暗流=水色涡流与沉光，暴风=雨与远处闪电
// 纪律：只做缓慢漂移；页面隐藏暂停 rAF；reduced-motion 只画静态一帧；pointer-events 永远为 none

import { useEffect, useRef } from 'react'
import { useMood } from '../lib/moodState'
import type { MoodCode } from '../lib/types'

type Theme = 'day' | 'night'

interface Particle {
  x: number
  y: number
  size: number
  speed: number
  drift: number
  phase: number
  alpha: number
}

interface FogBlob {
  x: number
  y: number
  radius: number
  speed: number
  phase: number
  alpha: number
}

interface RainDrop {
  x: number
  y: number
  length: number
  speed: number
  drift: number
  alpha: number
}

interface Caustic {
  y: number
  amplitude: number
  wavelength: number
  speed: number
  phase: number
  alpha: number
}

const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v))

export function MoodWeather({ theme }: { theme: Theme }) {
  const mood = useMood()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const moodRef = useRef<MoodCode | ''>(mood)
  const themeRef = useRef<Theme>(theme)
  moodRef.current = mood
  themeRef.current = theme

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = 0
    let height = 0
    let raf = 0
    let running = true
    let start = performance.now()

    let wind: Particle[] = []
    let dust: Particle[] = []
    let fog: FogBlob[] = []
    let rain: RainDrop[] = []
    let caustics: Caustic[] = []
    let motes: Particle[] = []
    let lightningAt = -1
    let lightningSeed = 0
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      width = Math.max(1, Math.round(rect.width))
      height = Math.max(1, Math.round(rect.height))
      const dpr = clamp(window.devicePixelRatio || 1, 1, 1.5)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      wind = Array.from({ length: 26 }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        size: 40 + Math.random() * 150,
        speed: 26 + Math.random() * 54,
        drift: 6 + Math.random() * 16,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.16 + Math.random() * 0.3,
      }))
      dust = Array.from({ length: 40 }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        size: 0.8 + Math.random() * 1.8,
        speed: 14 + Math.random() * 30,
        drift: 4 + Math.random() * 12,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.25 + Math.random() * 0.45,
      }))
      fog = Array.from({ length: 6 }, (_, index) => ({
        x: Math.random() * width,
        y: height * (0.25 + index * 0.11),
        radius: Math.min(width, 900) * (0.22 + Math.random() * 0.28),
        speed: (index % 2 === 0 ? 1 : -1) * (5 + Math.random() * 12),
        phase: Math.random() * Math.PI * 2,
        alpha: 0.1 + Math.random() * 0.14,
      }))
      rain = Array.from({ length: 140 }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        length: 12 + Math.random() * 26,
        speed: 520 + Math.random() * 420,
        drift: 70 + Math.random() * 60,
        alpha: 0.1 + Math.random() * 0.22,
      }))
      caustics = Array.from({ length: 5 }, (_, index) => ({
        y: height * (0.55 + index * 0.09),
        amplitude: 8 + Math.random() * 16,
        wavelength: width * (0.5 + Math.random() * 0.6),
        speed: 6 + Math.random() * 10,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.05 + Math.random() * 0.06,
      }))
      motes = Array.from({ length: 34 }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        size: 0.9 + Math.random() * 2,
        speed: 6 + Math.random() * 16,
        drift: -4 - Math.random() * 10,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.15 + Math.random() * 0.3,
      }))
    }

    const drawWind = (t: number) => {
      const warm = themeRef.current === 'night' ? '255, 236, 200' : '255, 250, 240'
      ctx.lineCap = 'round'
      for (const p of wind) {
        const x = (p.x + t * 0.001 * p.speed) % (width + 260) - 130
        const y = p.y + Math.sin(t * 0.0006 + p.phase) * p.drift
        const gradient = ctx.createLinearGradient(x, y, x + p.size, y - 6)
        gradient.addColorStop(0, `rgba(${warm}, 0)`)
        gradient.addColorStop(0.45, `rgba(${warm}, ${p.alpha * 0.9})`)
        gradient.addColorStop(1, `rgba(${warm}, 0)`)
        ctx.strokeStyle = gradient
        ctx.lineWidth = 1.1
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.quadraticCurveTo(x + p.size * 0.5, y - 10, x + p.size, y - 3)
        ctx.stroke()
      }
      for (const p of dust) {
        const x = (p.x + t * 0.001 * p.speed) % (width + 80) - 40
        const y = p.y + Math.sin(t * 0.0009 + p.phase) * p.drift
        ctx.fillStyle = `rgba(${warm}, ${p.alpha * 0.8})`
        ctx.beginPath()
        ctx.arc(x, y, p.size, 0, Math.PI * 2)
        ctx.fill()
      }
      // 偶尔一阵更明显的风：暖色弧线扫过画面
      const gust = Math.sin(t * 0.00022) * 0.5 + 0.5
      if (gust > 0.86) {
        const alpha = (gust - 0.86) * 0.9
        const gx = ((t * 0.05) % (width + 600)) - 300
        const line = ctx.createLinearGradient(gx, 0, gx + 320, 0)
        line.addColorStop(0, `rgba(${warm}, 0)`)
        line.addColorStop(0.5, `rgba(${warm}, ${alpha})`)
        line.addColorStop(1, `rgba(${warm}, 0)`)
        ctx.strokeStyle = line
        ctx.lineWidth = 1.4
        ctx.beginPath()
        ctx.moveTo(gx, height * 0.32)
        ctx.bezierCurveTo(gx + 120, height * 0.26, gx + 200, height * 0.4, gx + 340, height * 0.34)
        ctx.stroke()
      }
    }

    const drawFog = (t: number) => {
      for (const blob of fog) {
        const x = ((blob.x + t * 0.001 * blob.speed) % (width + blob.radius * 2)) - blob.radius
        const y = blob.y + Math.sin(t * 0.00035 + blob.phase) * 18
        const gradient = ctx.createRadialGradient(x, y, 0, x, y, blob.radius)
        gradient.addColorStop(0, `rgba(222, 232, 242, ${blob.alpha})`)
        gradient.addColorStop(0.6, `rgba(222, 232, 242, ${blob.alpha * 0.5})`)
        gradient.addColorStop(1, 'rgba(222, 232, 242, 0)')
        ctx.fillStyle = gradient
        ctx.beginPath()
        ctx.ellipse(x, y, blob.radius, blob.radius * 0.55, 0, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    const drawUndercurrent = (t: number) => {
      ctx.save()
      for (const caustic of caustics) {
        ctx.beginPath()
        for (let x = -20; x <= width + 20; x += 14) {
          const y =
            caustic.y +
            Math.sin((x / caustic.wavelength) * Math.PI * 2 + t * 0.0002 * caustic.speed + caustic.phase) *
              caustic.amplitude
          if (x === -20) ctx.moveTo(x, y)
          else ctx.lineTo(x, y)
        }
        ctx.strokeStyle = `rgba(120, 200, 210, ${caustic.alpha})`
        ctx.lineWidth = 1.2
        ctx.stroke()
      }
      for (const p of motes) {
        const x = p.x + Math.sin(t * 0.0004 + p.phase) * 10
        const y = (p.y + t * 0.001 * p.speed) % (height + 40) - 20
        ctx.fillStyle = `rgba(170, 220, 230, ${p.alpha * 0.6})`
        ctx.beginPath()
        ctx.arc(x, y, p.size, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    }

    const drawStorm = (t: number) => {
      ctx.save()
      ctx.lineCap = 'round'
      for (const drop of rain) {
        const y = (drop.y + t * 0.001 * drop.speed) % (height + 60) - 30
        const x = (drop.x + y * 0.16 + t * 0.001 * drop.drift) % (width + 80)
        ctx.strokeStyle = `rgba(200, 216, 240, ${drop.alpha})`
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x - 6, y + drop.length)
        ctx.stroke()
      }

      // 远处闪电：很轻的一下，不刺眼
      if (!reduceMotion) {
        if (lightningAt < 0 && t - lightningSeed > 9000) lightningSeed = t
        if (t - lightningSeed > 9000 + Math.random() * 99) {
          lightningAt = t
          lightningSeed = t
        }
        const since = t - lightningAt
        if (since >= 0 && since < 320) {
          const alpha = since < 80 ? 0.16 : since < 140 ? 0.05 : 0.1 * (1 - (since - 140) / 180)
          ctx.fillStyle = `rgba(190, 210, 255, ${alpha})`
          ctx.fillRect(0, 0, width, height)
        }
      }
      ctx.restore()
    }

    const render = (now: number) => {
      const t = now - start
      ctx.clearRect(0, 0, width, height)
      const current = moodRef.current
      if (current === 'sunny_breeze') drawWind(t)
      else if (current === 'sea_fog') drawFog(t)
      else if (current === 'undercurrent') drawUndercurrent(t)
      else if (current === 'storm') drawStorm(t)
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
    if (reduceMotion) {
      render(performance.now())
    } else {
      startLoop()
    }

    let resizeTimer = 0
    const onResize = () => {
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

    window.addEventListener('resize', onResize)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      stopLoop()
      window.clearTimeout(resizeTimer)
      window.removeEventListener('resize', onResize)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [theme])

  return (
    <>
      <div className="mood-weather-veil" data-mood={mood || 'none'} aria-hidden="true" />
      <canvas ref={canvasRef} className="mood-weather" aria-hidden="true" />
    </>
  )
}
