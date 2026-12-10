// 模块：组件 · 跑马灯（Marquee）
// 职责：一条缓慢滚动的句子带；hover 暂停；reduced-motion 时静态

import type { ReactNode } from 'react'

interface MarqueeProps {
  children: ReactNode
  speed?: number
  className?: string
}

export function Marquee({ children, speed = 42, className }: MarqueeProps) {
  return (
    <div className={`marquee ${className ?? ''}`} aria-hidden="true">
      <div className="marquee__track" style={{ animationDuration: `${speed}s` }}>
        <span className="marquee__group">{children}</span>
        <span className="marquee__group">{children}</span>
      </div>
    </div>
  )
}
