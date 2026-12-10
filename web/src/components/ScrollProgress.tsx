// 模块：组件 · 阅读进度（ScrollProgress）
// 职责：页面右侧一条细进度线 + 百分比；首页/篝火这类长页面给一点「走到哪了」的反馈

import { useEffect, useRef } from 'react'

export function ScrollProgress() {
  const fillRef = useRef<HTMLSpanElement | null>(null)
  const labelRef = useRef<HTMLSpanElement | null>(null)

  useEffect(() => {
    let raf = 0
    let ticking = false
    const update = () => {
      ticking = false
      const max = document.documentElement.scrollHeight - window.innerHeight
      const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
      if (fillRef.current) fillRef.current.style.transform = `scaleY(${ratio.toFixed(3)})`
      if (labelRef.current) labelRef.current.textContent = `${Math.round(ratio * 100)}`
    }
    const onScroll = () => {
      if (ticking) return
      ticking = true
      raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  return (
    <div className="scroll-progress" aria-hidden="true">
      <span className="scroll-progress__track">
        <span className="scroll-progress__fill" ref={fillRef} />
      </span>
      <span className="scroll-progress__label mono">
        <span ref={labelRef}>0</span>%
      </span>
    </div>
  )
}
