// 模块：页面 · 月度来信（Monthly）
// 职责：把上个月（或指定月份）在岛上的故事/拾贝/海况收成一封信；可往前翻月份
// 数据：GET /monthly-letter?month=YYYY-MM（服务端按自然月汇总，不落库）

import { useEffect, useState } from 'react'
import { Atmosphere } from '../components/Atmosphere'
import { ErrorState, LoadingLine } from '../components/Feedback'
import { TopBar } from '../components/TopBar'
import { apiMonthlyLetter } from '../lib/api'
import { describeError } from '../lib/errors'
import { IconArrow } from '../components/icons'
import { formatMonthDay } from '../lib/time'
import type { MonthlyLetter } from '../lib/types'

function shiftMonth(month: string, delta: number): string {
  const [yearText, monthText] = month.split('-')
  const year = Number(yearText)
  const value = Number(monthText)
  if (!Number.isFinite(year) || !Number.isFinite(value)) return month
  const index = year * 12 + (value - 1) + delta
  const nextYear = Math.floor(index / 12)
  const nextMonth = (index % 12) + 1
  return `${nextYear}-${String(nextMonth).padStart(2, '0')}`
}

export function Monthly() {
  const [letter, setLetter] = useState<MonthlyLetter | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [errorText, setErrorText] = useState('')
  const [month, setMonth] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    setState('loading')
    apiMonthlyLetter(month ?? undefined)
      .then((data) => {
        if (!alive) return
        setLetter(data)
        setMonth(data.month)
        setState('ready')
      })
      .catch((error) => {
        if (!alive) return
        setErrorText(describeError(error))
        setState('error')
      })
    return () => {
      alive = false
    }
  }, [month])

  return (
    <main className="page monthly-page">
      <Atmosphere variant="warm" />
      <TopBar back backTo="/" label="月度来信" />

      <div className="page-shell shell">
        <header className="monthly-head">
          <div>
            <p className="label">MONTHLY · 一个月的一封信</p>
            <h1 className="monthly-head__title t-display">{letter?.title ?? '月度来信'}</h1>
            <p className="monthly-head__sub">
              这个月你在岛上留下的东西，岛上替你收着。不用回信。
            </p>
          </div>
          <div className="monthly-switch">
            <button
              type="button"
              className="monthly-switch__btn"
              aria-label="上个月"
              onClick={() => setMonth((prev) => (prev ? shiftMonth(prev, -1) : prev))}
            >
              <span aria-hidden="true">←</span>
            </button>
            <span className="monthly-switch__label mono">{month ?? '……'}</span>
            <button
              type="button"
              className="monthly-switch__btn"
              aria-label="下个月"
              onClick={() => setMonth((prev) => (prev ? shiftMonth(prev, 1) : prev))}
            >
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </header>

        {state === 'loading' ? <LoadingLine text="正在把那个月捞起来…" /> : null}
        {state === 'error' ? <ErrorState text={errorText} onRetry={() => setMonth((prev) => prev)} /> : null}

        {state === 'ready' && letter ? (
          <article className="monthly-letter">
            <div className="monthly-letter__seam" aria-hidden="true" />
            <p className="monthly-letter__greeting t-kai">{letter.greeting}</p>
            {letter.paragraphs.map((text, index) => (
              <p key={index} className="monthly-letter__p">
                {text}
              </p>
            ))}

            <div className="monthly-stats">
              <div>
                <span className="mono">{letter.stats.posts}</span>
                <em>段故事</em>
              </div>
              <div>
                <span className="mono">{letter.stats.glimmers}</span>
                <em>枚拾贝</em>
              </div>
              <div>
                <span className="mono">{letter.stats.moodDays}</span>
                <em>天海况</em>
              </div>
              <div>
                <span className="monthly-stats__mood">{letter.stats.dominantMoodLabel ?? '未记录'}</span>
                <em>最多的天气</em>
              </div>
            </div>

            {letter.quote ? (
              <blockquote className="monthly-letter__quote">
                <span className="monthly-letter__quote-mark" aria-hidden="true">
                  “
                </span>
                {letter.quote}
              </blockquote>
            ) : null}

            <p className="monthly-letter__closing t-kai">{letter.closing}</p>
            <p className="monthly-letter__signature mono">
              ISLAND · {letter.month} · 写于 {formatMonthDay(letter.generatedAt)}
            </p>
            <a className="monthly-letter__back" href="/">
              回到岛上
              <IconArrow size={13} />
            </a>
          </article>
        ) : null}
      </div>
    </main>
  )
}
