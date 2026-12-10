// 模块：页面 · 私信（Messages）
// 职责：双人私信：会话列表 + 对话；也支持按岛号找人开一段私信；需注册
// 数据：GET/POST /messages/conversations、GET/POST /messages/conversations/{id}/messages

import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Atmosphere } from '../components/Atmosphere'
import { Avatar } from '../components/Avatar'
import { EmptyState, ErrorState, LoadingLine } from '../components/Feedback'
import { LoginGate } from '../components/LoginGate'
import { TopBar } from '../components/TopBar'
import { useToast } from '../components/Toast'
import { IconArrow, IconSend } from '../components/icons'
import { apiConversations, apiDirectMessages, apiOpenConversation, apiSendDirectMessage } from '../lib/api'
import { describeError } from '../lib/errors'
import { useSession } from '../lib/hooks'
import { formatRelative, formatShortDateTime } from '../lib/time'
import type { ConversationItem, PrivateMessageItem } from '../lib/types'

export function Messages() {
  const { toast } = useToast()
  const session = useSession()
  const [searchParams, setSearchParams] = useSearchParams()
  const [conversations, setConversations] = useState<ConversationItem[]>([])
  const [state, setState] = useState<'loading' | 'ready' | 'error' | 'forbidden'>('loading')
  const [errorText, setErrorText] = useState('')
  const [selected, setSelected] = useState<number | null>(Number(searchParams.get('c') ?? '') || null)
  const [messages, setMessages] = useState<PrivateMessageItem[]>([])
  const [messagesLoading, setMessagesLoading] = useState(false)
  const [messagesError, setMessagesError] = useState('')
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [toUserNo, setToUserNo] = useState('')
  const [opening, setOpening] = useState(false)
  const lastSeqRef = useRef(0)
  const messagesRef = useRef<HTMLDivElement | null>(null)

  const loadConversations = useCallback(() => {
    if (!session.registered) {
      setState('forbidden')
      return
    }
    setState((prev) => (prev === 'ready' ? prev : 'loading'))
    apiConversations()
      .then((data) => {
        setConversations(data.items)
        setState('ready')
        setSelected((prev) => prev ?? data.items[0]?.id ?? null)
      })
      .catch((error) => {
        if ((error as { isForbidden?: boolean }).isForbidden) {
          setState('forbidden')
          return
        }
        setErrorText(describeError(error))
        setState('error')
      })
  }, [session.registered])

  useEffect(() => {
    loadConversations()
  }, [loadConversations])

  const loadMessages = useCallback(
    (conversationId: number, silent = false) => {
      if (!silent) setMessagesLoading(true)
      apiDirectMessages(conversationId, silent ? lastSeqRef.current : 0)
        .then((data) => {
          setMessages((prev) => {
            if (!silent) return data.items
            const seen = new Set(prev.map((item) => item.seqNo))
            const fresh = data.items.filter((item) => !seen.has(item.seqNo))
            return fresh.length ? [...prev, ...fresh] : prev
          })
          const maxSeq = Math.max(0, ...data.items.map((item) => item.seqNo))
          lastSeqRef.current = Math.max(lastSeqRef.current, maxSeq)
          setMessagesError('')
        })
        .catch((error) => setMessagesError(describeError(error)))
        .finally(() => setMessagesLoading(false))
    },
    [],
  )

  useEffect(() => {
    if (!selected || state !== 'ready') return
    lastSeqRef.current = 0
    setMessages([])
    loadMessages(selected)
    const timer = window.setInterval(() => loadMessages(selected, true), 5000)
    return () => window.clearInterval(timer)
  }, [selected, state, loadMessages])

  useEffect(() => {
    const box = messagesRef.current
    if (box) box.scrollTop = box.scrollHeight
  }, [messages.length, selected])

  const pick = (conversationId: number) => {
    setSelected(conversationId)
    setSearchParams({ c: String(conversationId) }, { replace: true })
  }

  const send = async () => {
    if (!selected || sending) return
    const text = draft.trim()
    if (!text) return
    setSending(true)
    try {
      const message = await apiSendDirectMessage(selected, text)
      setMessages((prev) => [...prev, message])
      lastSeqRef.current = Math.max(lastSeqRef.current, message.seqNo)
      setDraft('')
      loadConversations()
    } catch (error) {
      toast(describeError(error))
    } finally {
      setSending(false)
    }
  }

  const openByUserNo = async () => {
    if (!toUserNo.trim() || opening) return
    setOpening(true)
    try {
      const conversation = await apiOpenConversation(toUserNo.trim().toUpperCase())
      setToUserNo('')
      loadConversations()
      pick(conversation.id)
      toast('会话开好了。')
    } catch (error) {
      toast(describeError(error))
    } finally {
      setOpening(false)
    }
  }

  const current = conversations.find((item) => item.id === selected) ?? null

  return (
    <main className="page messages-page">
      <Atmosphere />
      <TopBar back backTo="/" label="私信" />

      <div className="page-shell shell">
        {state === 'forbidden' ? (
          <LoginGate title="私信需要登录" desc="登录后才能和岛上的人私下说说话" />
        ) : (
          <>
            <header className="messages-head">
              <div>
                <p className="label">PRIVATE · 只给一个人看</p>
                <h1 className="messages-head__title t-display">私信</h1>
                <p className="messages-head__sub">留下的私信不会出现在篝火，也不会被任何人看见。岛号就是门牌。</p>
              </div>
              <div className="messages-find">
                <input
                  className="messages-find__input mono"
                  value={toUserNo}
                  maxLength={24}
                  placeholder="ISL-000123"
                  onChange={(event) => setToUserNo(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.nativeEvent.isComposing) void openByUserNo()
                  }}
                />
                <button type="button" className="btn-text" disabled={opening} onClick={() => void openByUserNo()}>
                  {opening ? '…' : '开始私聊'}
                </button>
              </div>
            </header>

            {state === 'loading' ? <LoadingLine text="正在找你的信箱…" /> : null}
            {state === 'error' ? <ErrorState text={errorText} onRetry={loadConversations} /> : null}

            {state === 'ready' ? (
              <div className="messages-grid">
                <aside className="messages-side">
                  {conversations.length === 0 ? (
                    <EmptyState text="还没有私信。" hint="把岛号告诉对方，或者在上面输入对方的岛号。" />
                  ) : (
                    <ul className="messages-list">
                      {conversations.map((conversation) => (
                        <li key={conversation.id}>
                          <button
                            type="button"
                            className={`messages-item ${conversation.id === selected ? 'is-active' : ''}`}
                            onClick={() => pick(conversation.id)}
                          >
                            <span className="messages-item__top">
                              <Avatar size="sm" src={conversation.peerAvatarUrl} name={conversation.peerNickname} />
                              <span className="messages-item__name">{conversation.peerNickname}</span>
                            </span>
                            <span className="messages-item__last">
                              {conversation.lastMessage ?? '还没有说话'}
                            </span>
                            <span className="messages-item__meta mono">
                              {conversation.peerUserNo ?? '未知岛号'} · {formatRelative(conversation.lastMessageAt)}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </aside>

                <section className="messages-panel glass-strong" aria-label="对话">
                  {current ? (
                    <>
                      <header className="messages-panel__head">
                        <Link to={`/u/${current.peerUserNo ?? ''}`} className="messages-panel__peer">
                          <Avatar size="sm" src={current.peerAvatarUrl} name={current.peerNickname} />
                          {current.peerNickname}
                          <IconArrow size={13} />
                        </Link>
                        <span className="mono">{current.peerUserNo ?? '未知岛号'}</span>
                      </header>
                      <div className="messages-thread" ref={messagesRef}>
                        {messagesLoading && messages.length === 0 ? <LoadingLine text="正在展开…" /> : null}
                        {messagesError ? <ErrorState text={messagesError} onRetry={() => loadMessages(current.id)} /> : null}
                        {!messagesLoading && messages.length === 0 ? (
                          <p className="messages-thread__empty">从一句“你好”开始也可以。</p>
                        ) : null}
                        {messages.map((message) => (
                          <div key={message.id} className={`messages-bubble ${message.mine ? 'is-mine' : ''}`}>
                            <p>{message.content}</p>
                            <span className="mono">{formatShortDateTime(message.createdAt)}</span>
                          </div>
                        ))}
                      </div>
                      <div className="messages-compose">
                        <textarea
                          className="messages-compose__input"
                          rows={2}
                          maxLength={2000}
                          value={draft}
                          placeholder={`给 ${current.peerNickname} 写一句…`}
                          onChange={(event) => setDraft(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                              event.preventDefault()
                              void send()
                            }
                          }}
                        />
                        <button
                          type="button"
                          className="messages-compose__send"
                          disabled={sending || draft.trim().length === 0}
                          onClick={() => void send()}
                          aria-label="发送私信"
                        >
                          <IconSend size={17} />
                        </button>
                      </div>
                      <p className="messages-compose__note mono">Enter 发送 · Shift+Enter 换行 · 只有你们两个人看得到</p>
                    </>
                  ) : (
                    <div className="messages-empty">
                      <p className="t-kai">选一段对话</p>
                      <p className="mono">或者输入岛号，开始新的私信。</p>
                    </div>
                  )}
                </section>
              </div>
            ) : null}
          </>
        )}
      </div>
    </main>
  )
}

