// 模块：基础 · 拾贝胶囊（capsules）
// 职责：快捷胶囊的 code → 文案映射（后端约定「预设文案由客户端资源管理」）

export interface Capsule {
  code: string
  label: string
  note: string
}

export const CAPSULES: Capsule[] = [
  { code: 'sunlight', label: '晒了会儿太阳', note: '光落在身上那一会儿' },
  { code: 'water', label: '喝了水', note: '身体被接住的一小口' },
  { code: 'walk', label: '走了一段路', note: '脚先动了，人就跟上了' },
  { code: 'meal', label: '好好吃了一顿', note: '认真对待了一顿饭' },
  { code: 'breathe', label: '深呼吸', note: '把气放慢了一次' },
  { code: 'sleep', label: '早睡了一点', note: '比昨天早一点点' },
  { code: 'talk', label: '和人说上话', note: '没有一个人扛着' },
  { code: 'sky', label: '抬头看了天', note: '天还在那儿' },
  { code: 'tidy', label: '收拾了一小块', note: '一小块地方变干净了' },
  { code: 'self', label: '对自己客气一点', note: '没有骂自己' },
  { code: 'music', label: '听了一首歌', note: '耳朵被照顾了一下' },
  { code: 'bath', label: '洗了热水澡', note: '水路走通了' },
]

const CAPSULE_MAP = new Map(CAPSULES.map((capsule) => [capsule.code, capsule]))

export function capsuleOf(code: string | null | undefined): Capsule | null {
  if (!code) return null
  return CAPSULE_MAP.get(code) ?? null
}
