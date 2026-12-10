// 模块：组件 · 字标（Wordmark）
// 职责：ISLAND 像素字标（唯一使用像素字的品牌印记，不扩散到正文）

interface WordmarkProps {
  size?: 'sm' | 'md'
  className?: string
}

export function Wordmark({ size = 'md', className }: WordmarkProps) {
  return (
    <span className={`wordmark wordmark--${size} pixel ${className ?? ''}`} aria-label="岛屿 Island">
      ISLAND
    </span>
  )
}
