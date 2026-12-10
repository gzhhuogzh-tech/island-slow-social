// 模块：组件 · 星野（StarField）
// 职责：封面/引导页的星空 Canvas：星星呼吸、指针视差、偶尔一颗流星；可选远岛与灯塔剪影
// 纪律：页面隐藏暂停 rAF；reduced-motion 只画静态一帧

import { useEffect, useRef } from 'react'

interface StarFieldProps {
  /** 星星密度基准（按面积换算） */
  density?: number
  /** 底部是否画远岛 + 灯塔 */
  horizon?: boolean
  reduceMotion?: boolean
  className?: string
}

interface Star {
  x: number
  y: number
  r: number
  base: number
  phase: number
  speed: number
  depth: number
}

interface Meteor {
  x: number
  y: number
  len: number
  progress: number
  speed: number
  angle: number
}

export function StarField({ density = 1, horizon = true, reduceMotion = false, className }: StarFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = 0
    let height = 0
    let dpr = 1
    let stars: Star[] = []
    let meteors: Meteor[] = []
    let raf = 0
    let running = true
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      width = Math.max(1, Math.round(rect.width))
      height = Math.max(1, Math.round(rect.height))
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const count = Math.max(60, Math.round((width * height) / 7600 * density))
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height * (horizon ? 0.82 : 1),
        r: Math.random() * 1.3 + 0.3,
        base: Math.random() * 0.5 + 0.35,
        phase: Math.random() * Math.PI * 2,
        speed: 0.4 + Math.random() * 1.4,
        depth: 0.25 + Math.random() * 0.9,
      }))
      meteors = []
    }

    const drawRidge = (t: number) => {
      const base = height
      const ridgeTop = height * 0.88
      const gradient = ctx.createLinearGradient(0, ridgeTop - 40, 0, base)
      gradient.addColorStop(0, 'rgba(4, 8, 20, 0)')
      gradient.addColorStop(0.55, 'rgba(4, 8, 20, 0.85)')
      gradient.addColorStop(1, '#040814')
      ctx.fillStyle = gradient
      ctx.beginPath()
      ctx.moveTo(0, base)
      ctx.lineTo(0, ridgeTop + 24)
      ctx.bezierCurveTo(width * 0.18, ridgeTop - 6, width * 0.3, ridgeTop + 18, width * 0.46, ridgeTop + 6)
      ctx.bezierCurveTo(width * 0.6, ridgeTop - 4, width * 0.72, ridgeTop + 14, width * 0.86, ridgeTop - 10)
      ctx.bezierCurveTo(width * 0.93, ridgeTop - 20, width * 0.98, ridgeTop - 6, width, ridgeTop + 2)
      ctx.lineTo(width, base)
      ctx.closePath()
      ctx.fill()

      // 灯塔：一点会呼吸的暖光
      const towerX = width * 0.86
      const towerTop = ridgeTop - 26
      ctx.fillStyle = 'rgba(3, 6, 16, 0.95)'
      ctx.fillRect(towerX, towerTop, Math.max(1.5, width * 0.0012), 30)
      const blink = 0.55 + 0.45 * Math.sin(t * 0.0009)
      const light = ctx.createRadialGradient(towerX, towerTop, 0, towerX, towerTop, height * 0.035)
      light.addColorStop(0, `rgba(255, 217, 138, ${0.6 + blink * 0.35})`)
      light.addColorStop(1, 'rgba(255, 217, 138, 0)')
      ctx.fillStyle = light
      ctx.beginPath()
      ctx.arc(towerX, towerTop, height * 0.035, 0, Math.PI * 2)
      ctx.fill()
    }

    const drawMeteor = (meteor: Meteor) => {
      const p = meteor.progress
      const x = meteor.x + Math.cos(meteor.angle) * meteor.len * p
      const y = meteor.y + Math.sin(meteor.angle) * meteor.len * p
      const tailX = x - Math.cos(meteor.angle) * meteor.len * 0.35
      const tailY = y - Math.sin(meteor.angle) * meteor.len * 0.35
      const alpha = Math.sin(Math.PI * Math.min(1, p)) * 0.8
      const gradient = ctx.createLinearGradient(tailX, tailY, x, y)
      gradient.addColorStop(0, 'rgba(255, 248, 230, 0)')
      gradient.addColorStop(1, `rgba(255, 248, 230, ${alpha})`)
      ctx.strokeStyle = gradient
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.moveTo(tailX, tailY)
      ctx.lineTo(x, y)
      ctx.stroke()
    }

    let meteorTimer = 0
    let last = performance.now()

    const frame = (now: number) => {
      if (!running) return
      const delta = Math.min(64, now - last)
      last = now
      pointer.x += (pointer.tx - pointer.x) * 0.045
      pointer.y += (pointer.ty - pointer.y) * 0.045

      ctx.clearRect(0, 0, width, height)

      for (const star of stars) {
        const twinkle = 0.55 + 0.45 * Math.sin(now * 0.0012 * star.speed + star.phase)
        const px = star.x + pointer.x * 14 * star.depth
        const py = star.y + pointer.y * 10 * star.depth
        ctx.globalAlpha = Math.max(0, star.base * twinkle)
        ctx.fillStyle = '#f4efe2'
        ctx.beginPath()
        ctx.arc(px, py, star.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1

      meteorTimer += delta
      if (meteorTimer > 5200 + Math.random() * 4200) {
        meteorTimer = 0
        meteors.push({
          x: Math.random() * width * 0.7,
          y: Math.random() * height * 0.4,
          len: Math.min(width, 900) * (0.35 + Math.random() * 0.3),
          progress: 0,
          speed: 0.0006 + Math.random() * 0.0004,
          angle: Math.PI * (0.12 + Math.random() * 0.1),
        })
      }
      meteors = meteors.filter((meteor) => {
        meteor.progress += delta * meteor.speed
        if (meteor.progress >= 1) return false
        drawMeteor(meteor)
        return true
      })

      if (horizon) drawRidge(now)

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
      ctx.clearRect(0, 0, width, height)
      for (const star of stars) {
        ctx.globalAlpha = star.base
        ctx.fillStyle = '#f4efe2'
        ctx.beginPath()
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
      if (horizon) drawRidge(0)
    } else {
      startLoop()
    }

    let resizeTimer = 0
    const onResize = () => {
      window.clearTimeout(resizeTimer)
      resizeTimer = window.setTimeout(() => {
        resize()
        if (reduceMotion) startLoop()
      }, 160)
    }
    const onPointer = (event: PointerEvent) => {
      pointer.tx = (event.clientX / window.innerWidth) * 2 - 1
      pointer.ty = (event.clientY / window.innerHeight) * 2 - 1
    }
    const onVisibility = () => {
      if (document.hidden) stopLoop()
      else startLoop()
    }

    window.addEventListener('resize', onResize)
    window.addEventListener('pointermove', onPointer, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      stopLoop()
      window.clearTimeout(resizeTimer)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('pointermove', onPointer)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [density, horizon, reduceMotion])

  return <canvas ref={canvasRef} className={className} aria-hidden="true" />
}

