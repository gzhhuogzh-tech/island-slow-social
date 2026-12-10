// 模块：页面 · 笔友信箱（PenPal）
// 职责：按岛号递灯 → 互相递灯成为笔友；一天一封慢信，次日 07:00 送到；无已读回执，只有一枚微光
// 数据：/pens、/pens/lights、/pens/{id}/letters、/pens/letters/{id}/light

import { useCallback, useEffect, useState } from 'react'
import { Atmosphere } from '../components/Atmosphere'
import { EmptyState, ErrorState, LoadingLine } from '../components/Feedback'
import { LoginGate } from '../components/LoginGate'
import { PageHead } from '../components/PageHead'
import { Sheet } from '../components/Sheet'
import { Tabs } from '../components/Tabs'
import { TopBar } from '../components/TopBar'
import { useToast } from '../components/Toast'
import { IconLamp } from '../components/icons'
import {
  apiAcceptLight,
  apiDeclineLight,
  apiIncomingLights,
  apiLightPenLetter,
  apiPenLetters,
  apiPens,
  apiSendPenLetter,
  apiSendPenLight,
} from '../lib/api'
import { describeError } from '../lib/errors'
import { useSession } from '../lib/hooks'
import { formatDateLine, formatRelative } from '../lib/time'
import type { IncomingLight, PenLetter, PenPalSummary } from '../lib/types'

type Tab = 'incoming' | 'pens'

export function PenPal() {
  const { toast } = useToast()
  const session = useSession()
  const [tab, setTab] = useState<Tab>('incoming')
  const [incoming, setIncoming] = useState<IncomingLight[]>([])
  const [pens, setPens] = useState<PenPalSummary[]>([])
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [errorText, setErrorText] = useState('')

  const [selected, setSelected] = useState<number | null>(null)
  const [letters, setLetters] = useState<PenLetter[]>([])
  const [onTheWay, setOnTheWay] = useState(0)
  const [lettersLoading, setLettersLoading] = useState(false)
  const [lettersError, setLettersError] = useState('')
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [busyLight, setBusyLight] = useState<number | null>(null)

  const [lightOpen, setLightOpen] = useState(false)
  const [toUserNo, setToUserNo] = useState('')
  const [lighting, setLighting] = useState(false)

  const load = useCallback(() => {
    if (!session.registered) {
      setState('ready')
      return
    }
    setState('loading')
    Promise.all([apiIncomingLights(), apiPens()])
      .then(([incomingData, pensData]) => {
        setIncoming(incomingData.items)
        setPens(pensData.items)
        setSelected((prev) => prev ?? pensData.items[0]?.conversationId ?? null)
        setTab((prev) => (prev === 'incoming' && incomingData.items.length === 0 && pensData.items.length > 0 ? 'pens' : prev))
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

  const loadLetters = useCallback((conversationId: number) => {
    setLettersLoading(true)
    setLettersError('')
    apiPenLetters(conversationId)
      .then((data) => {
        setLetters(data.items)
        setOnTheWay(data.onTheWay ?? 0)
      })
      .catch((error) => setLettersError(describeError(error)))
      .finally(() => setLettersLoading(false))
  }, [])

  useEffect(() => {
    if (selected !== null) loadLetters(selected)
  }, [selected, loadLetters])

  const currentPen = pens.find((pen) => pen.conversationId === selected) ?? null

  const accept = async (id: number) => {
    try {
      const result = await apiAcceptLight(id)
      toast('接上灯了，你们成笔友了。')
      setIncoming((prev) => prev.filter((item) => item.id !== id))
      setSelected(result.conversationId)
      load()
    } catch (error) {
      toast(describeError(error))
    }
  }

  const decline = async (id: number) => {
    try {
      await apiDeclineLight(id)
      setIncoming((prev) => prev.filter((item) => item.id !== id))
    } catch (error) {
      toast(describeError(error))
    }
  }

  const sendLight = async () => {
    if (lighting) return
    const code = toUserNo.trim().toUpperCase()
    if (!/^ISL-\d{4,8}$/.test(code)) {
      toast('岛号长这样：ISL-000123。')
      return
    }
    setLighting(true)
    try {
      const result = await apiSendPenLight(code)
      setLightOpen(false)
      setToUserNo('')
      toast(result.status === 'matched' ? '你们互相递了灯，已经成笔友了。' : '灯递出去了，等对方接。')
      load()
    } catch (error) {
      toast(describeError(error))
    } finally {
      setLighting(false)
    }
  }

  const sendLetter = async () => {
    if (sending || selected === null) return
    const text = draft.trim()
    if (text.length === 0) {
      toast('写一点再寄。')
      return
    }
    setSending(true)
    try {
      const sent = await apiSendPenLetter(selected, text)
      setDraft('')
      setOnTheWay((count) => count + 1)
      toast(`寄出去了。${formatDateLine(sent.deliverAt)} 送到。`)
      loadLetters(selected)
    } catch (error) {
      toast(describeError(error))
    } finally {
      setSending(false)
    }
  }

  const lightLetter = async (letter: PenLetter) => {
    if (busyLight) return
    setBusyLight(letter.id)
    try {
      await apiLightPenLetter(letter.id)
      setLetters((prev) => prev.map((item) => (item.id === letter.id ? { ...item, readLight: true } : item)))
      toast('微光点上了。')
    } catch (error) {
      toast(describeError(error))
    } finally {
      setBusyLight(null)
    }
  }

  return (
    <main className="page penpal-page">
      <Atmosphere />
      <TopBar back backTo="/" label="笔友信箱" />

      <div className="page-shell shell">
        {session.registered ? (
          <>
            <PageHead
              kicker="PEN PAL · 一天一封，明早送到"
              title="笔友信箱"
              subtitle="按岛号递一盏灯，互相递灯就是笔友。一天一封慢信，次日七点送到；没有已读回执，只有一枚微光。"
              actions={
                <button type="button" className="btn btn-ghost" onClick={() => setLightOpen(true)}>
                  按岛号递灯
                </button>
              }
            />

            <div className="penpal-grid">
              <aside className="penpal-side">
                <Tabs
                  ariaLabel="笔友信箱分区"
                  value={tab}
                  onChange={setTab}
                  items={[
                    { value: 'incoming', label: '收到的灯', count: incoming.length },
                    { value: 'pens', label: '我的笔友', count: pens.length },
                  ]}
                />

                {state === 'loading' ? <LoadingLine text="正在看信箱…" /> : null}
                {state === 'error' ? <ErrorState text={errorText} onRetry={load} /> : null}

                {state === 'ready' && tab === 'incoming' ? (
                  incoming.length === 0 ? (
                    <EmptyState text="还没有人递灯。" hint="把岛号告诉在岛上认识的人，等一盏灯来。" />
                  ) : (
                    <ul className="penpal-lights">
                      {incoming.map((light) => (
                        <li key={light.id} className="penpal-light">
                          <span className="penpal-light__lamp" aria-hidden="true">
                            <IconLamp size={20} />
                          </span>
                          <div className="penpal-light__body">
                            <p className="penpal-light__title">有人给你递了一盏灯</p>
                            <p className="penpal-light__meta mono">{formatRelative(light.createdAt)} · 不显示是谁</p>
                          </div>
                          <div className="penpal-light__actions">
                            <button type="button" className="mine-link" onClick={() => void accept(light.id)}>
                              接下
                            </button>
                            <button type="button" className="mine-link" onClick={() => void decline(light.id)}>
                              不接
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )
                ) : null}

                {state === 'ready' && tab === 'pens' ? (
                  pens.length === 0 ? (
                    <EmptyState text="还没有笔友。" hint="互相递灯，就成了一对笔友。" />
                  ) : (
                    <ul className="penpal-list">
                      {pens.map((pen) => (
                        <li key={pen.conversationId}>
                          <button
                            type="button"
                            className={`penpal-item ${selected === pen.conversationId ? 'is-active' : ''}`}
                            onClick={() => setSelected(pen.conversationId)}
                          >
                            <span className="penpal-item__alias">{pen.alias}</span>
                            <span className="penpal-item__meta mono">
                              {pen.lastLetterAt ? `上一封 ${formatRelative(pen.lastLetterAt)}` : '还没有信'}
                              {pen.onTheWay > 0 ? ` · ${pen.onTheWay} 封在路上` : ''}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )
                ) : null}
              </aside>

              <section className="penpal-panel glass-strong" aria-label="慢信">
                {currentPen ? (
                  <>
                    <header className="penpal-panel__head">
                      <div>
                        <p className="label">给 {currentPen.alias}</p>
                        <p className="penpal-panel__hint">
                          {onTheWay > 0 ? `${onTheWay} 封在路上，明早七点送到` : '一天一封 · 次日 07:00 送到'}
                        </p>
                      </div>
                      <span className="penpal-panel__lamp" aria-hidden="true">
                        <IconLamp size={18} />
                      </span>
                    </header>

                    <div className="penpal-letters">
                      {lettersLoading && letters.length === 0 ? <LoadingLine text="正在看有没有信…" /> : null}
                      {lettersError ? <ErrorState text={lettersError} onRetry={() => loadLetters(currentPen.conversationId)} /> : null}
                      {!lettersLoading && !lettersError && letters.length === 0 ? (
                        <p className="penpal-letters__empty">还没有信。第一封可以很短。</p>
                      ) : null}
                      {letters.map((letter) => (
                        <article key={letter.id} className={`penletter ${letter.mine ? 'penletter--mine' : ''}`}>
                          <p className="penletter__content">{letter.content}</p>
                          <div className="penletter__foot">
                            <span className="mono">{formatDateLine(letter.deliverAt)} 送到</span>
                            {!letter.mine && !letter.readLight ? (
                              <button
                                type="button"
                                className="penletter__light"
                                disabled={busyLight === letter.id}
                                onClick={() => void lightLetter(letter)}
                              >
                                {busyLight === letter.id ? '正在点…' : '点亮微光'}
                              </button>
                            ) : null}
                            {letter.mine && letter.readLight ? <span className="penletter__lit mono">对方点亮了微光</span> : null}
                          </div>
                        </article>
                      ))}
                      {onTheWay > 0 ? <p className="penpal-letters__way mono">还有 {onTheWay} 封在路上</p> : null}
                    </div>

                    <div className="penpal-compose">
                      <textarea
                        className="penpal-compose__text"
                        rows={4}
                        maxLength={5000}
                        value={draft}
                        placeholder={`给 ${currentPen.alias} 写一封信…`}
                        onChange={(event) => setDraft(event.target.value)}
                      />
                      <div className="penpal-compose__foot">
                        <span className="penpal-compose__hint mono">一天一封 · 今天寄出，明早七点送到</span>
                        <button type="button" className="btn btn-primary" disabled={sending} onClick={() => void sendLetter()}>
                          {sending ? '正在寄…' : '寄出'}
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="penpal-empty">
                    <span className="penpal-empty__mark" aria-hidden="true">
                      ∿
                    </span>
                    <p>选一位笔友，或者先按岛号递一盏灯。</p>
                  </div>
                )}
              </section>
            </div>
          </>
        ) : (
          <LoginGate title="笔友信箱需要登录" desc="登录后才能递灯、收信和点亮微光" />
        )}
      </div>

      <Sheet
        open={lightOpen}
        onClose={() => setLightOpen(false)}
        title="递一盏灯"
        subtitle="用岛号找一个人。互相递灯，就会成为笔友。"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setLightOpen(false)}>
              先不递
            </button>
            <button type="button" className="btn btn-primary" disabled={lighting} onClick={() => void sendLight()}>
              {lighting ? '正在递…' : '递出去'}
            </button>
          </>
        }
      >
        <label className="form-field">
          <span className="form-label">对方的岛号</span>
          <input
            className="form-input"
            value={toUserNo}
            placeholder="ISL-000123"
            onChange={(event) => setToUserNo(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) void sendLight()
            }}
          />
        </label>
        <p className="form-note">岛号在你自己的「我的岛」页面上；对方不会知道是谁递的灯，直到接下。</p>
      </Sheet>
    </main>
  )
}
