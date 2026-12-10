// 模块：基础 · 通用 hooks（Web）
// 职责：会话订阅、未读回声、同频海湾在线光点

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { apiBayLeave, apiBayPresence, apiUnreadCount } from './api'
import { getSession, subscribeSession, type SessionState } from './session'
import type { MoodCode } from './types'

export function useSession(): SessionState {
  return useSyncExternalStore(subscribeSession, getSession, getSession)
}

/** 回声未读数：登录态就绪后取一次，页面可手动 refetch */
export function useUnread(): { unread: number; refetch: () => void } {
  const session = useSession()
  const [unread, setUnread] = useState(0)
  const refetch = useCallback(() => {
    if (!session.token) return
    apiUnreadCount()
      .then((data) => setUnread(data.count ?? 0))
      .catch(() => {
        /* 静默：角标不是关键路径 */
      })
  }, [session.token])

  useEffect(() => {
    refetch()
  }, [refetch])

  return { unread, refetch }
}

/**
 * 同频海湾：网页也是一盏灯。
 * 进入后每 8 秒心跳，离开/隐藏时熄灭；返回此刻海上有几盏灯（含自己）。
 */
export function useBayPresence(moodCode: MoodCode | ''): number | null {
  const [count, setCount] = useState<number | null>(null)

  useEffect(() => {
    let alive = true
    let beat = 0
    const send = () => {
      apiBayPresence(moodCode)
        .then((data) => {
          if (alive) setCount(data.count)
        })
        .catch(() => {
          /* 静默：只是个氛围数字 */
        })
    }
    send()
    beat = window.setInterval(send, 8000)
    return () => {
      alive = false
      window.clearInterval(beat)
    }
  }, [moodCode])

  useEffect(() => {
    const leave = () => {
      apiBayLeave().catch(() => {})
    }
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') leave()
    }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', leave)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', leave)
      leave()
    }
  }, [])

  return count
}

/** 键盘 Esc 触发（弹层/沉浸态用） */
export function useEscape(active: boolean, onEscape: () => void): void {
  const handler = useRef(onEscape)
  handler.current = onEscape
  useEffect(() => {
    if (!active) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') handler.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [active])
}

/** 点击外部关闭（弹层用） */
export function useClickOutside<T extends HTMLElement>(active: boolean, onOutside: () => void) {
  const ref = useRef<T | null>(null)
  const handler = useRef(onOutside)
  handler.current = onOutside
  useEffect(() => {
    if (!active) return
    const onDown = (event: PointerEvent) => {
      const node = ref.current
      if (node && !node.contains(event.target as Node)) handler.current()
    }
    window.addEventListener('pointerdown', onDown)
    return () => window.removeEventListener('pointerdown', onDown)
  }, [active])
  return ref
}
