// 模块：组件 · 选海况（MoodPicker）
// 职责：首页「今日海况」：未选时四选一（终端选项），选后变成今日海况卡，可重选
// 说明：枚举标签来自本地常量（契约无海况文案接口），描述照鸿蒙端原文

import { useState } from 'react'
import { MOOD_MAP, MOODS } from '../lib/moods'
import type { MoodCode } from '../lib/types'

interface MoodPickerProps {
  value: MoodCode | ''
  pending?: boolean
  onPick: (code: MoodCode) => void
  onReset: () => void
}

export function MoodPicker({ value, pending, onPick, onReset }: MoodPickerProps) {
  const [hovered, setHovered] = useState<MoodCode | ''>('')

  if (value) {
    const mood = MOOD_MAP[value]
    return (
      <section className="mood-today" aria-label="今日海况">
        <div className="mood-today__head">
          <span className="label">今日海况</span>
          <button type="button" className="mood-today__again mono" onClick={onReset}>
            重选
          </button>
        </div>
        <div className="mood-today__row">
          <span className="mood-today__dot" aria-hidden="true" />
          <span className="mood-today__name">{mood.name}</span>
          <span className="mood-today__hint">{mood.hint}</span>
        </div>
      </section>
    )
  }

  const hint = hovered ? MOOD_MAP[hovered].hint : '不用急着回答，选一个像的就好'

  return (
    <section className="mood-picker" aria-label="今日海况">
      <div className="mood-picker__head">
        <span className="label">今日海况</span>
        <span className="mood-picker__hint">{hint}</span>
      </div>
      <div className="mood-grid" role="radiogroup" aria-label="选一个像的海况">
        {MOODS.map((mood) => (
          <button
            key={mood.code}
            type="button"
            role="radio"
            aria-checked={false}
            className="mood-option"
            disabled={pending}
            onMouseEnter={() => setHovered(mood.code)}
            onMouseLeave={() => setHovered('')}
            onFocus={() => setHovered(mood.code)}
            onBlur={() => setHovered('')}
            onClick={() => onPick(mood.code)}
          >
            <span className="mood-option__no mono" aria-hidden="true">
              {mood.index}
            </span>
            <span className="mood-option__name">{mood.name}</span>
            <span className="mood-option__dot" aria-hidden="true" />
          </button>
        ))}
      </div>
    </section>
  )
}
