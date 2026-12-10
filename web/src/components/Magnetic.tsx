// 模块：组件 · 磁吸（Magnetic）
// 职责：按钮/卡片跟随指针轻微偏移，松开回弹；触屏与 reduced-motion 不启用

import { useRef, type ReactNode } from 'react'

interface MagneticProps {
  children: ReactNode
  strength?: number
  className?: string
}

export function Magnetic({ children, strength = 14, className }: MagneticProps) {
  const ref = useRef<HTMLSpanElement | null>(null)

  const reset = () => {
    const node = ref.current
    if (node) node.style.transform = 'translate3d(0,0,0)'
  }

  const onMove = (event: React.PointerEvent<HTMLSpanElement>) => {
    if (event.pointerType === 'touch') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const node = ref.current
    if (!node) return
    const rect = node.getBoundingClientRect()
    const x = (event.clientX - rect.left - rect.width / 2) / (rect.width / 2)
    const y = (event.clientY - rect.top - rect.height / 2) / (rect.height / 2)
    node.style.transform = `translate3d(${(x * strength).toFixed(1)}px, ${(y * strength * 0.6).toFixed(1)}px, 0)`
  }

  return (
    <span ref={ref} className={`magnetic ${className ?? ''}`} onPointerMove={onMove} onPointerLeave={reset}>
      {children}
    </span>
  )
}
