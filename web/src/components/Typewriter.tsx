// 模块：组件 · 终端逐行问候（Typewriter）
// 职责：首页 greet 的逐字符出现 + 光标；reduced-motion 下直接给完整一句

import { useEffect, useRef, useState } from 'react'

interface TypewriterProps {
  text: string
  /** 每字毫秒 */
  speed?: number
  /** 开始前延迟 */
  startDelay?: number
  /** 打完回调（可用来触发下一行淡入） */
  onDone?: () => void
  showCaret?: boolean
  className?: string
}

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return reduced
}

export function Typewriter({
  text,
  speed = 78,
  startDelay = 260,
  onDone,
  showCaret = true,
  className,
}: TypewriterProps) {
  const reduced = usePrefersReducedMotion()
  const [typed, setTyped] = useState(reduced ? text : '')
  const [done, setDone] = useState(reduced)
  const timerRef = useRef<number | null>(null)
  const doneRef = useRef(onDone)
  doneRef.current = onDone

  useEffect(() => {
    if (timerRef.current) window.clearInterval(timerRef.current)
    if (reduced) {
      setTyped(text)
      setDone(true)
      doneRef.current?.()
      return
    }
    setTyped('')
    setDone(false)
    let index = 0
    let interval = 0
    const start = window.setTimeout(() => {
      interval = window.setInterval(() => {
        index += 1
        setTyped(text.slice(0, index))
        if (index >= text.length) {
          window.clearInterval(interval)
          setDone(true)
          doneRef.current?.()
        }
      }, speed)
    }, startDelay)
    return () => {
      window.clearTimeout(start)
      window.clearInterval(interval)
    }
  }, [text, speed, startDelay, reduced])

  return (
    <span className={className} aria-label={text}>
      <span aria-hidden="true">{typed}</span>
      {showCaret && (
        <span
          className={`caret ${done ? 'caret--soft' : ''}`}
          aria-hidden="true"
          style={{ opacity: done && reduced ? 0 : undefined }}
        />
      )}
    </span>
  )
}
