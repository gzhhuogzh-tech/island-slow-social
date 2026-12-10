// 模块：页面 · 灯塔来信（Lighthouse）
// 职责：写给未来的自己（7/30/100/365 天）；未到期只给倒计时，到期亮灯、拆信；需登录
// 数据：GET/POST /letters、POST /letters/{id}/open

import { useCallback, useEffect, useState } from 'react'
import { Atmosphere } from '../components/Atmosphere'
import { EmptyState, ErrorState, LoadingLine } from '../components/Feedback'
import { LoginGate } from '../components/LoginGate'
import { PageHead } from '../components/PageHead'
import { Sheet } from '../components/Sheet'
import { TopBar } from '../components/TopBar'
import { useToast } from '../components/Toast'
import { IconLamp } from '../components/icons'
import { apiCreateLetter, apiLetters, apiOpenLetter } from '../lib/api'
import { describeError } from '../lib/errors'
import { useSession } from '../lib/hooks'
import { formatDateLine, formatMonthDay } from '../lib/time'
import type { Letter, LetterOpen } from '../lib/types'

const DAY_OPTIONS = [
  { days: 7, label: '7 天', hint: '下周的今天' },
  { days: 30, label: '30 天', hint: '一个月后' },
  { days: 100, label: '100 天', hint: '一百天后' },
  { days: 365, label: '一年', hint: '一年后' },
]

export function Lighthouse() {
  const { toast } = useToast()
  const session = useSession()
  const [letters, setLetters] = useState<Letter[]>([])
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [errorText, setErrorText] = useState('')
  const [writeOpen, setWriteOpen] = useState(false)
  const [content, setContent] = useState('')
  const [days, setDays] = useState(365)
  const [saving, setSaving] = useState(false)
  const [openLetter, setOpenLetter] = useState<LetterOpen | null>(null)
  const [openingId, setOpeningId] = useState<number | null>(null)

  const load = useCallback(() => {
    if (!session.registered) {
      setState('ready')
      return
    }
    setState('loading')
    apiLetters()
      .then((data) => {
        setLetters(data.items)
        setState('ready')
      })
      .catch((error) => {
        setErrorText(describeError(error))
        setState('error')
      })
  }, [session.registered])

  useEffect(() => {
    load()
  }, [load])

  const submit = async () => {
    if (saving) return
    const text = content.trim()
    if (text.length === 0) {
      toast('写一点点，再交给灯塔。')
      return
    }
    setSaving(true)
    try {
      await apiCreateLetter(text, days)
      setWriteOpen(false)
      setContent('')
      toast('灯塔记住了。到期那天它会亮。')
      load()
    } catch (error) {
      toast(describeError(error))
    } finally {
      setSaving(false)
    }
  }

  const open = async (letter: Letter) => {
    if (openingId) return
    setOpeningId(letter.id)
    try {
      const result = await apiOpenLetter(letter.id)
      setOpenLetter(result)
      load()
    } catch (error) {
      toast(describeError(error))
    } finally {
      setOpeningId(null)
    }
  }

  const dueCount = letters.filter((letter) => letter.status === 'due').length
  const lockedCount = letters.filter((letter) => letter.status === 'locked').length

  return (
    <main className="page lighthouse-page">
      <Atmosphere variant="warm" />
      <TopBar back backTo="/" label="灯塔来信" />

      <div className="page-shell shell">
        {session.registered ? (
          <>
            <PageHead
              kicker="LIGHTHOUSE · 写给未来的自己"
              title="灯塔来信"
              subtitle="写一封给以后的自己。没到那天之前，只看得见倒计时；到点亮灯，信会自己走过来。"
              actions={
                <button type="button" className="btn btn-primary" onClick={() => setWriteOpen(true)}>
                  写一封给未来
                </button>
              }
            />

            <div className="lh-stats">
              <div className="lh-stat">
                <span className="lh-stat__num mono">{lockedCount}</span>
                <span className="lh-stat__label">封在等亮灯</span>
              </div>
              <div className="lh-stat lh-stat--due">
                <span className="lh-stat__num mono">{dueCount}</span>
                <span className="lh-stat__label">封可以拆</span>
              </div>
              <p className="lh-stats__note mono">灯亮之前，信不会自己提前跑出来</p>
            </div>

            {state === 'loading' ? <LoadingLine text="正在看灯塔有没有亮着…" /> : null}
            {state === 'error' ? <ErrorState text={errorText} onRetry={load} /> : null}
            {state === 'ready' && letters.length === 0 ? (
              <EmptyState
                text="灯塔还空着。"
                hint="写给未来的自己，哪怕只是一句话。"
                action={
                  <button type="button" className="btn btn-ghost" onClick={() => setWriteOpen(true)}>
                    写第一封
                  </button>
                }
              />
            ) : null}

            {state === 'ready' && letters.length > 0 ? (
              <ul className="lh-wall">
                {letters.map((letter) => (
                  <li key={letter.id} className={`lh-card lh-card--${letter.status}`}>
                    <div className="lh-card__head">
                      <span className="lh-card__lamp" aria-hidden="true">
                        <IconLamp size={18} />
                      </span>
                      <span className="lh-card__status label">
                        {letter.status === 'locked' ? '还没亮' : letter.status === 'due' ? '灯亮了' : '已拆开'}
                      </span>
                    </div>

                    {letter.status === 'locked' ? (
                      <>
                        <p className="lh-card__countdown">
                          <span className="lh-card__days mono">{letter.daysLeft}</span>
                          <span className="lh-card__unit">天后亮灯</span>
                        </p>
                        <p className="lh-card__date mono">{formatMonthDay(letter.deliverAt)} · 到点亮灯</p>
                      </>
                    ) : null}

                    {letter.status === 'due' ? (
                      <>
                        <p className="lh-card__countdown lh-card__countdown--due">可以拆开了</p>
                        <p className="lh-card__date mono">写于更早的某一天 · 灯已亮</p>
                        <button
                          type="button"
                          className="btn btn-primary lh-card__open"
                          disabled={openingId === letter.id}
                          onClick={() => void open(letter)}
                        >
                          {openingId === letter.id ? '正在拆…' : '拆开看看'}
                        </button>
                      </>
                    ) : null}

                    {letter.status === 'read' ? (
                      <>
                        <p className="lh-card__text">{letter.content ?? '这封信已经拆开过了。'}</p>
                        <p className="lh-card__date mono">{formatMonthDay(letter.deliverAt)} 亮灯</p>
                      </>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : null}
          </>
        ) : (
          <LoginGate title="灯塔需要登录" desc="登录后才能给未来的自己写信、看倒计时" />
        )}
      </div>

      <Sheet
        open={writeOpen}
        onClose={() => setWriteOpen(false)}
        title="写一封给未来"
        subtitle="到期之前，只有倒计时陪着你。"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setWriteOpen(false)}>
              先不写
            </button>
            <button type="button" className="btn btn-primary" disabled={saving} onClick={() => void submit()}>
              {saving ? '正在交给灯塔…' : '交给灯塔'}
            </button>
          </>
        }
      >
        <div className="lh-days" role="radiogroup" aria-label="多久以后">
          {DAY_OPTIONS.map((option) => (
            <button
              key={option.days}
              type="button"
              role="radio"
              aria-checked={days === option.days}
              className={`lh-day ${days === option.days ? 'is-active' : ''}`}
              onClick={() => setDays(option.days)}
            >
              <span className="lh-day__label">{option.label}</span>
              <span className="lh-day__hint">{option.hint}</span>
            </button>
          ))}
        </div>
        <textarea
          className="lh-write"
          rows={7}
          maxLength={2000}
          value={content}
          placeholder={
            days === 365 ? '一年后的我：……' : days === 100 ? '一百天后的我：……' : days === 30 ? '一个月后的我：……' : '七天后的我：……'
          }
          onChange={(event) => setContent(event.target.value)}
        />
        <p className="field-count lh-write__count">{content.length} / 2000</p>
      </Sheet>

      <Sheet open={Boolean(openLetter)} onClose={() => setOpenLetter(null)} title="灯亮了" subtitle="这封信是写给现在的你的。">
        {openLetter ? (
          <div className="lh-open">
            <p className="lh-open__text">{openLetter.content}</p>
            <p className="lh-open__meta mono">
              写于 {formatDateLine(openLetter.createdAt)} · 拆于 {formatDateLine(openLetter.readAt)}
            </p>
          </div>
        ) : null}
      </Sheet>
    </main>
  )
}
