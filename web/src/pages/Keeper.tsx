// 模块：页面 · 守岛人（Keeper）
// 职责：三种聊法 / 对话 / 熔断热线；会话在 sessionStorage 里续上，换一种聊法才清空
// 数据：POST /keeper/sessions、POST …/messages、GET …/messages、GET /safety/hotlines

import { useCallback, useEffect, useRef, useState } from 'react'
import { Atmosphere } from '../components/Atmosphere'
import { TopBar } from '../components/TopBar'
import { useToast } from '../components/Toast'
import { apiHotlines, apiKeeperHistory, apiKeeperSend, apiKeeperSession } from '../lib/api'
import { describeError } from '../lib/errors'
import { sceneImage } from '../lib/scene'
import { useResolvedTheme } from '../lib/theme'
import type { Hotline, KeeperMessage, KeeperMode } from '../lib/types'

const STORAGE_KEY = 'island.keeper.session'

const MODES: { code: KeeperMode; name: string; desc: string; intro: string }[] = [
  {
    code: 'hug_only',
    name: '只要一个拥抱',
    desc: '不用解释，先靠一会儿。',
    intro: '岛上风小了一些。今晚想说话，还是想安静坐一会儿？',
  },
  {
    code: 'sort_out',
    name: '一起理一理',
    desc: '把缠在一起的线，慢慢摊开。',
    intro: '不用急着说清楚。想到哪儿说到哪儿，我跟着你。',
  },
  {
    code: 'read_story',
    name: '读一段故事',
    desc: '岛上有人经历过类似的浪。',
    intro: '有一篇故事，写过很像的夜晚。要不要我读一段给你听？',
  },
]

const STARTERS = ['今天有点累', '不知道该说什么', '我想一个人待会儿']

const FALLBACK_HOTLINE: Hotline = {
  name: '全国统一心理援助热线',
  phone: '12356',
  serviceHours: '7×24小时',
}

interface SavedSession {
  sessionId: number
  mode: KeeperMode
}

function readSaved(): SavedSession | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as SavedSession
    if (parsed?.sessionId && MODES.some((mode) => mode.code === parsed.mode)) return parsed
    return null
  } catch {
    return null
  }
}

export function Keeper() {
  const theme = useResolvedTheme()
  const { toast } = useToast()

  const saved = useRef<SavedSession | null>(readSaved())
  const [mode, setMode] = useState<KeeperMode | null>(saved.current?.mode ?? null)
  const [sessionId, setSessionId] = useState<number | null>(saved.current?.sessionId ?? null)
  const [messages, setMessages] = useState<KeeperMessage[]>([])
  const [starting, setStarting] = useState(false)
  const [sending, setSending] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const [waiting, setWaiting] = useState(false)
  const [hotline, setHotline] = useState<Hotline>(FALLBACK_HOTLINE)
  const [input, setInput] = useState('')
  const [resuming, setResuming] = useState(Boolean(saved.current))
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const lastSeqRef = useRef(0)
  const inputRef = useRef<HTMLTextAreaElement | null>(null)

  const modeMeta = MODES.find((item) => item.code === mode) ?? null

  useEffect(() => {
    apiHotlines()
      .then((data) => {
        if (data.items[0]?.phone) setHotline(data.items[0])
      })
      .catch(() => {
        /* 保留 12356 兜底 */
      })
  }, [])

  // 续上上一次的对话（刷新不丢）
  useEffect(() => {
    const snapshot = saved.current
    if (!snapshot) return
    let alive = true
    apiKeeperHistory(snapshot.sessionId)
      .then((data) => {
        if (!alive) return
        const intro = MODES.find((item) => item.code === snapshot.mode)?.intro ?? ''
        // 历史里不存开场白；续上时补回来，让对话从头读得通
        const restored = data.items.length > 0 && data.items[0].role === 1 && intro
          ? [{ seqNo: 0, role: 2 as const, content: intro }, ...data.items]
          : data.items
        setMessages(restored)
        lastSeqRef.current = Math.max(0, ...data.items.map((item) => item.seqNo))
        const lastBlocked = data.items.some((item) => item.blocked)
        if (lastBlocked) setBlocked(true)
        // 最后一句是用户说的、且没有守岛人回复：说明还在值班室里等
        if (data.items.length > 0 && data.items[data.items.length - 1].role === 1) setWaiting(true)
      })
      .catch(() => {
        if (!alive) return
        sessionStorage.removeItem(STORAGE_KEY)
        setMode(null)
        setSessionId(null)
      })
      .finally(() => {
        if (alive) setResuming(false)
      })
    return () => {
      alive = false
    }
  }, [])

  // 人工守岛人可能过一会儿才回：每 4 秒捞一次新消息
  useEffect(() => {
    if (!sessionId) return
    let alive = true
    const pull = () => {
      apiKeeperHistory(sessionId, lastSeqRef.current)
        .then((data) => {
          if (!alive || data.items.length === 0) return
          setMessages((prev) => {
            const seen = new Set(prev.map((item) => item.seqNo))
            const fresh = data.items.filter((item) => !seen.has(item.seqNo))
            if (fresh.length === 0) return prev
            lastSeqRef.current = Math.max(lastSeqRef.current, ...fresh.map((item) => item.seqNo))
            return [...prev, ...fresh]
          })
          if (data.items.some((item) => item.role === 2)) setWaiting(false)
        })
        .catch(() => {
          /* 轮询失败不打扰用户 */
        })
    }
    pull()
    const timer = window.setInterval(pull, 4000)
    return () => {
      alive = false
      window.clearInterval(timer)
    }
  }, [sessionId])

  const scrollToBottom = useCallback(() => {
    const node = scrollRef.current
    if (!node) return
    node.scrollTop = node.scrollHeight
  }, [])

  // 手机上选完聊法，把对话面板带进视野
  useEffect(() => {
    if (!modeMeta) return
    if (window.innerWidth > 900) return
    const panel = document.querySelector('.keeper-panel')
    if (panel) window.setTimeout(() => panel.scrollIntoView({ behavior: 'smooth', block: 'start' }), 260)
  }, [modeMeta])

  useEffect(() => {
    scrollToBottom()
  }, [messages, sending, scrollToBottom])

  const start = async (code: KeeperMode) => {
    if (starting) return
    setStarting(true)
    try {
      const session = await apiKeeperSession(code)
      const intro = MODES.find((item) => item.code === code)?.intro ?? ''
      setSessionId(session.sessionId)
      setMode(code)
      setBlocked(false)
      setWaiting(false)
      lastSeqRef.current = 0
      setMessages(intro ? [{ seqNo: 0, role: 2, content: intro }] : [])
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ sessionId: session.sessionId, mode: code }))
      window.setTimeout(() => inputRef.current?.focus(), 120)
    } catch (error) {
      toast(describeError(error, '岛上这会儿有点远，等会儿再试。'))
    } finally {
      setStarting(false)
    }
  }

  const reset = () => {
    sessionStorage.removeItem(STORAGE_KEY)
    setMode(null)
    setSessionId(null)
    setMessages([])
    setBlocked(false)
    setInput('')
    setSending(false)
    setWaiting(false)
    lastSeqRef.current = 0
  }

  const send = async () => {
    if (!sessionId || sending || blocked) return
    const text = input.trim()
    if (text.length === 0) return
    if (text.length > 2000) {
      toast('一次说少一点也可以，分几次说。')
      return
    }
    setSending(true)
    setInput('')
    try {
      const result = await apiKeeperSend(sessionId, text)
      setMessages((prev) => [...prev, result.userMessage, ...(result.reply ? [result.reply] : [])])
      lastSeqRef.current = Math.max(lastSeqRef.current, result.userMessage.seqNo, result.reply?.seqNo ?? 0)
      setWaiting(!result.reply && !result.blocked)
      if (result.hotline) setHotline(result.hotline)
      if (result.blocked) setBlocked(true)
    } catch (error) {
      toast(describeError(error))
      setInput(text)
    } finally {
      setSending(false)
    }
  }

  return (
    <main className="page page--immersive keeper-page">
      <Atmosphere />
      <TopBar back label="04 / 守岛人" />

      <div className="keeper">
        <aside className="keeper-side">
          <div className="keeper-side__hero">
            <img src={sceneImage('keeper', theme)} alt="" aria-hidden="true" decoding="async" />
            <div className="keeper-side__veil" aria-hidden="true" />
            <div className="keeper-side__text">
              <p className="label">04 / 守岛人</p>
              <h1 className="keeper-side__title t-hero">守岛人</h1>
              <p className="keeper-side__sub">岛上一直有人醒着</p>
            </div>
          </div>

          <div className="keeper-side__body">
            {modeMeta ? (
              <div className="keeper-current">
                <p className="label">现在的聊法</p>
                <p className="keeper-current__name">{modeMeta.name}</p>
                <p className="keeper-current__desc">{modeMeta.desc}</p>
              </div>
            ) : (
              <div className="keeper-choose">
                <h2 className="keeper-choose__title">今晚想怎么待着？</h2>
                <p className="keeper-choose__sub">不用解释太多。选一个，就有人在。</p>
                <div className="keeper-modes">
                  {MODES.map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      className="keeper-mode"
                      disabled={starting}
                      onClick={() => void start(item.code)}
                    >
                      <span className="keeper-mode__name">{item.name}</span>
                      <span className="keeper-mode__desc">{item.desc}</span>
                      <span className="keeper-mode__arrow" aria-hidden="true">
                        →
                      </span>
                    </button>
                  ))}
                </div>
                {starting ? <p className="keeper-choose__starting mono">正在点灯…</p> : null}
              </div>
            )}

            <div className="keeper-help card">
              <p className="label">如果此刻特别难</p>
              <p className="keeper-help__name">{hotline.name}</p>
              <a className="keeper-help__phone pixel" href={`tel:${hotline.phone}`}>
                {hotline.phone}
              </a>
              <p className="keeper-help__hours mono">{hotline.serviceHours ?? '7×24小时'} · 有人在</p>
              <p className="keeper-help__note">打不打电话都可以。我在这儿。</p>
            </div>
          </div>
        </aside>

        <section className="keeper-panel glass-strong" aria-label="和守岛人说话">
          <header className="keeper-panel__head">
            <span className={`keeper-status ${blocked ? 'is-blocked' : ''}`}>
              <span className="keeper-status__dot" aria-hidden="true" />
              {blocked ? '先把电话留给你' : waiting ? '守岛人在看' : '在壁炉边'}
            </span>
            {modeMeta ? (
              <button type="button" className="pill keeper-panel__switch" onClick={reset}>
                换一种方式
              </button>
            ) : (
              <span className="label keeper-panel__label">KEEPER</span>
            )}
          </header>

          <div className="keeper-scroll" ref={scrollRef}>
            {resuming ? (
              <p className="keeper-empty mono">正在把上一次的话捞回来…</p>
            ) : !modeMeta ? (
              <div className="keeper-empty">
                <span className="keeper-empty__mark" aria-hidden="true">
                  ∿
                </span>
                <p className="keeper-empty__text">选一种聊法，守岛人就在这一侧。</p>
                <p className="keeper-empty__hint">岛上有人值班。写下想说的，守岛人（真人）会看；如果特别难，热线一直在。</p>
              </div>
            ) : (
              <>
                {messages.map((message, index) => (
                  <div
                    key={`${message.seqNo}-${index}`}
                    className={`bubble ${message.role === 1 ? 'bubble--user' : 'bubble--keeper'}`}
                  >
                    {message.content}
                  </div>
                ))}
                {waiting && !sending ? (
                  <div className="keeper-waiting" aria-live="polite">
                    <span className="keeper-waiting__dot" />
                    <p>守岛人正在看这段对话。岛上有人值班，可能慢一点。</p>
                  </div>
                ) : null}
                {sending ? (
                  <div className="bubble bubble--keeper bubble--typing" aria-label="守岛人正在写字">
                    <span className="typing-dot" />
                    <span className="typing-dot" />
                    <span className="typing-dot" />
                  </div>
                ) : null}
              </>
            )}
          </div>

          {modeMeta ? (
            blocked ? (
              <div className="keeper-blocked">
                <p className="keeper-blocked__title">先不聊了。把电话放在这里。</p>
                <p className="keeper-blocked__name">{hotline.name}</p>
                <a className="keeper-blocked__phone pixel" href={`tel:${hotline.phone}`}>
                  {hotline.phone}
                </a>
                <p className="keeper-blocked__hours mono">{hotline.serviceHours ?? '7×24小时'} · 会有人接</p>
                <p className="keeper-blocked__note">打不打电话都可以。我在这儿。</p>
              </div>
            ) : (
              <div className="keeper-composer">
                {messages.length <= 1 ? (
                  <div className="keeper-starters">
                    {STARTERS.map((text) => (
                      <button
                        key={text}
                        type="button"
                        className="pill keeper-starter"
                        onClick={() => {
                          setInput(text)
                          inputRef.current?.focus()
                        }}
                      >
                        {text}
                      </button>
                    ))}
                  </div>
                ) : null}
                <div className="keeper-composer__row">
                  <textarea
                    ref={inputRef}
                    className="keeper-input"
                    rows={1}
                    maxLength={2000}
                    value={input}
                    placeholder="写点什么…"
                    onChange={(event) => setInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                        event.preventDefault()
                        void send()
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-primary keeper-send"
                    disabled={sending || input.trim().length === 0}
                    onClick={() => void send()}
                  >
                    {sending ? '…' : '寄出'}
                  </button>
                </div>
                <p className="keeper-composer__hint">选哪种都可以，随时能换。Enter 寄出，Shift + Enter 换行。</p>
              </div>
            )
          ) : (
            <div className="keeper-panel__foot">
              <p className="mono">守岛人 · 夜里也亮着</p>
            </div>
          )}
        </section>
      </div>
    </main>
  )
}
