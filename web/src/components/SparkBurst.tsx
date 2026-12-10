// 模块：组件 · 互动粒子（SparkBurst）
// 职责：浪花 / 添柴 / 木匣 点击时散开的 8 颗小方块，620ms 消失（数值照鸿蒙端）
// 纪律：纯装饰，不拦截点击；reduced-motion 由全局媒体查询直接关掉

import type { CSSProperties } from 'react'

interface SparkBurstProps {
  /** 粒子色：浪花 rgba(191,220,211,.92) / 添柴 rgba(255,217,138,.95) / 木匣 rgba(224,164,106,.92) */
  color: string
  /** 每次爆破给一个新 key，重挂载才会重播 */
  burstKey: number
}

export function SparkBurst({ color, burstKey }: SparkBurstProps) {
  const particles = Array.from({ length: 8 }, (_, index) => index)
  return (
    <span className="sparkburst" aria-hidden="true" key={burstKey}>
      {particles.map((index) => (
        <i
          key={index}
          style={
            {
              '--spark-color': color,
              '--spark-angle': `${index * 45 + 14}deg`,
              '--spark-delay': `${index * 9}ms`,
              '--spark-size': index % 2 === 0 ? '5px' : '4px',
            } as CSSProperties
          }
        />
      ))}
    </span>
  )
}
