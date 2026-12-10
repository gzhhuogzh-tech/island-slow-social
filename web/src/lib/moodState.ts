// 模块：基础 · 全局海况（mood）
// 职责：今日海况的单一来源：首页写入、全站读取（天气、光色、海面都看它）；localStorage 记住
// 说明：海况名属于接口枚举标签，契约无文案接口（ADR-0008 §5）

import { useSyncExternalStore } from 'react'
import { applyMoodAttr, isMoodCode } from './moods'
import type { MoodCode } from './types'

const KEY = 'island.mood'

let mood: MoodCode | '' = ''
const listeners = new Set<() => void>()

function emit(): void {
  listeners.forEach((fn) => fn())
}

export function getMood(): MoodCode | '' {
  return mood
}

export function setMood(next: MoodCode | ''): void {
  if (next === mood) return
  mood = next
  applyMoodAttr(next)
  try {
    if (next) localStorage.setItem(KEY, next)
    else localStorage.removeItem(KEY)
  } catch {
    /* 忽略 */
  }
  emit()
}

export function initMood(): void {
  try {
    const saved = localStorage.getItem(KEY)
    if (isMoodCode(saved)) {
      mood = saved
      applyMoodAttr(saved)
    }
  } catch {
    /* 忽略 */
  }
}

export function subscribeMood(fn: () => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function useMood(): MoodCode | '' {
  return useSyncExternalStore(subscribeMood, getMood, () => '' as const)
}
