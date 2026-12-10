// 模块：基础 · 海况基调（Web）
// 职责：四种海况的枚举标签、情绪色、海浪参数、问候兜底（同鸿蒙端 MoodTone）
// 说明：海况名属于接口枚举标签，契约里没有对应文案接口，按鸿蒙端原文写成本地常量

import type { MoodCode } from './types'

export interface MoodMeta {
  code: MoodCode
  name: string
  /** 选中后的一句安静描述（结构标签，不是可配置文案） */
  hint: string
  /** 终端里的 mono 序号 */
  index: string
  /** 海浪振幅系数 */
  amp: number
  /** 海浪速度系数 */
  speed: number
  /** 波峰暖光系数 */
  warmth: number
  /** 雾层浓度 0–1 */
  fog: number
  /** 星野浓度 0–1 */
  stars: number
  /** 问候兜底（copy 接口没取到时用） */
  greeting: string
}

export const MOODS: MoodMeta[] = [
  {
    code: 'sunny_breeze',
    name: '晴朗微风',
    hint: '今天的海面，看着还不错',
    index: '01',
    amp: 0.55,
    speed: 0.75,
    warmth: 1,
    fog: 0.15,
    stars: 0.9,
    greeting: '今天的海面，看着还不错。',
  },
  {
    code: 'sea_fog',
    name: '海雾弥漫',
    hint: '雾里看不清，也是一种海',
    index: '02',
    amp: 0.75,
    speed: 0.45,
    warmth: 0.55,
    fog: 0.85,
    stars: 0.35,
    greeting: '雾里看不清，也是一种海。',
  },
  {
    code: 'undercurrent',
    name: '暗流涌动',
    hint: '暗流里先别急着游，浮着就好',
    index: '03',
    amp: 1.1,
    speed: 1.15,
    warmth: 0.35,
    fog: 0.35,
    stars: 0.6,
    greeting: '暗流里先别急着游，浮着就好。',
  },
  {
    code: 'storm',
    name: '暴风骤雨',
    hint: '风雨大的时候，不用硬撑',
    index: '04',
    amp: 1.6,
    speed: 1.7,
    warmth: 0.2,
    fog: 0.55,
    stars: 0.2,
    greeting: '风雨大的时候，不用硬撑。',
  },
]

export const MOOD_MAP: Record<MoodCode, MoodMeta> = MOODS.reduce(
  (acc, mood) => {
    acc[mood.code] = mood
    return acc
  },
  {} as Record<MoodCode, MoodMeta>,
)

export const isMoodCode = (value: string | null | undefined): value is MoodCode =>
  value === 'sunny_breeze' || value === 'sea_fog' || value === 'undercurrent' || value === 'storm'

/** 把海况写到 <html data-mood>，整站光色由 CSS 变量接管 */
export function applyMoodAttr(code: MoodCode | ''): void {
  const root = document.documentElement
  if (code) root.dataset.mood = code
  else delete root.dataset.mood
}

export function greetingForMood(code: string): string {
  return isMoodCode(code) ? MOOD_MAP[code].greeting : '今天的海面，看着还不错。'
}
