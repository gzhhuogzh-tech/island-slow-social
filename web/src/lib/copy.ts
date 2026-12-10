// 模块：基础 · 界面文案（Web）
// 职责：/api/copy 取一次并缓存；页面用 copy(key, 兜底)，接口失败也不让界面空掉
// 对应鸿蒙端 common/Copy.ets

import { apiCopy } from './api'
import type { CopyItem } from './types'

const FALLBACK: Record<string, string> = {
  'greeting.sunny_breeze': '今天的海面，看着还不错。',
  'greeting.sea_fog': '雾里看不清，也是一种海。',
  'greeting.undercurrent': '暗流里先别急着游，浮着就好。',
  'greeting.storm': '风雨大的时候，不用硬撑。',
  'greeting.night': '夜里的海，比白天安静。',
  'greeting.morning': '早上的风，还带着凉。',
  'greeting.day': '今天的光，够照亮脚下就够了。',
  'empty.feed': '篝火还没人点。要不要先坐下来？',
  'empty.comments': '还没有人说话。说一句也可以。',
  'empty.notifications': '还没有回声。先去岛上坐坐。',
  'empty.search': '没有找到这样的故事。换个词试试。',
  'error.offline': '海面信号不太好，等会儿再试',
  'error.comment': '这句没送到，等会儿再试',
  'error.name': '岛名不能空着',
  'cove.hint_start': '准备好了吗',
  'cove.hint_breath': '跟着光晕呼吸也可以，闭上眼睛。',
  'cove.hint_sense': '五感着陆：随便挑一张，做完就回来。',
  'cove.hint_end': '不用做完，随时可以停。',
  'report.harassment': '言语里带着攻击',
  'report.privacy': '写了别人的私事',
  'report.spam': '像是广告或引流',
  'report.self_harm': '让人担心 TA 的安危',
  'report.other': '其他不舒服的地方',
}

const map = new Map<string, string>()
let ready = false
let task: Promise<void> | null = null

export function loadCopy(): Promise<void> {
  if (ready) return Promise.resolve()
  if (task) return task
  task = apiCopy()
    .then((data: { items: CopyItem[] }) => {
      data.items.forEach((item) => map.set(item.key, item.content))
      ready = true
    })
    .catch(() => {
      /* 静默失败：页面用兜底 */
    })
    .finally(() => {
      task = null
    })
  return task
}

export function copy(key: string, fallback: string): string {
  const value = map.get(key)
  return value && value.length > 0 ? value : fallback
}

/** 问候语：先看当天海况，再看时段（同鸿蒙端 Copy.greeting） */
export function greetingCopy(moodCode: string, hour: number, fallbackFromMood: (mood: string) => string): string {
  if (moodCode) {
    return copy(`greeting.${moodCode}`, fallbackFromMood(moodCode))
  }
  if (hour >= 22 || hour < 5) return copy('greeting.night', '夜里的海，比白天安静。')
  if (hour < 11) return copy('greeting.morning', '早上的风，还带着凉。')
  return copy('greeting.day', '今天的光，够照亮脚下就够了。')
}

export function reportReasons(): { code: string; label: string }[] {
  return [
    { code: 'harassment', label: copy('report.harassment', FALLBACK['report.harassment']) },
    { code: 'privacy', label: copy('report.privacy', FALLBACK['report.privacy']) },
    { code: 'spam', label: copy('report.spam', FALLBACK['report.spam']) },
    { code: 'self_harm', label: copy('report.self_harm', FALLBACK['report.self_harm']) },
    { code: 'other', label: copy('report.other', FALLBACK['report.other']) },
  ]
}
