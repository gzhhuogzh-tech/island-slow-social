// 模块：组件 · 头像（Avatar）
// 职责：有头像就显示图片，没有或加载失败退回「名字首字」；全站所有用户信息位置统一用它
// 说明：头像 URL 是 /api/users/avatar/...（公开可读）；相册照片另有带权限的读取组件

import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'

const SIZES = { xs: 22, sm: 28, md: 36, lg: 56, xl: 92 } as const

export type AvatarSize = keyof typeof SIZES

interface AvatarProps {
  src?: string | null
  name?: string | null
  size?: AvatarSize
  className?: string
  style?: CSSProperties
}

export function Avatar({ src, name, size = 'md', className = '', style }: AvatarProps) {
  const [broken, setBroken] = useState(false)

  useEffect(() => {
    setBroken(false)
  }, [src])

  const pixels = SIZES[size]
  const initial = (name ?? '').trim().slice(0, 1) || '岛'

  return (
    <span
      className={`avatar avatar--${size} ${className}`.trim()}
      style={{ width: pixels, height: pixels, ...style }}
      aria-hidden="true"
    >
      {src && !broken ? (
        <img src={src} alt="" loading="lazy" onError={() => setBroken(true)} />
      ) : (
        <span className="avatar__fallback">{initial}</span>
      )}
    </span>
  )
}
