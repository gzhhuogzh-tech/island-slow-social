// 模块：基础 · 昼夜模式（Web）
// 职责：19:00–06:00 自动星夜，可手动切；写 localStorage，挂在 <html data-theme>
// 对应鸿蒙端 Prefs.ets 的 themeMode

import { useSyncExternalStore } from 'react'

export type ThemeMode = 'auto' | 'day' | 'night'
export type ResolvedTheme = 'day' | 'night'

const KEY = 'island.themeMode'

let mode: ThemeMode = 'auto'
let resolved: ResolvedTheme = 'night'
const listeners = new Set<() => void>()

function readMode(): ThemeMode {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw === 'day' || raw === 'night' || raw === 'auto') return raw
  } catch {
    /* 忽略 */
  }
  return 'auto'
}

function resolve(m: ThemeMode): ResolvedTheme {
  if (m === 'day' || m === 'night') return m
  const hour = new Date().getHours()
  return hour >= 19 || hour < 6 ? 'night' : 'day'
}

function apply(): void {
  resolved = resolve(mode)
  document.documentElement.dataset.theme = resolved
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', resolved === 'night' ? '#0B1533' : '#C7D8E2')
}

export function initTheme(): void {
  mode = readMode()
  apply()
  // auto 模式跨过 19:00 / 06:00 时自动换肤；每分钟看一次就够
  window.setInterval(() => {
    if (mode !== 'auto') return
    const next = resolve('auto')
    if (next !== resolved) apply()
  }, 60_000)
}

export function getThemeMode(): ThemeMode {
  return mode
}

export function getResolvedTheme(): ResolvedTheme {
  return resolved
}

export function setThemeMode(next: ThemeMode): void {
  mode = next
  try {
    localStorage.setItem(KEY, next)
  } catch {
    /* 忽略 */
  }
  apply()
  listeners.forEach((fn) => fn())
}

/** 三态循环：auto → night → day → auto */
export function cycleThemeMode(): void {
  setThemeMode(mode === 'auto' ? 'night' : mode === 'night' ? 'day' : 'auto')
}

export function subscribeTheme(fn: () => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function useThemeMode(): ThemeMode {
  return useSyncExternalStore(subscribeTheme, getThemeMode, () => 'auto' as ThemeMode)
}

export function useResolvedTheme(): ResolvedTheme {
  return useSyncExternalStore(subscribeTheme, getResolvedTheme, () => 'night' as ResolvedTheme)
}
