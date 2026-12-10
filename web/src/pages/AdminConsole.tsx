// 模块：页面 · 守岛人接线台（AdminConsole）
// 职责：管理员值班台：待接入/进行中的守岛人会话，查看用户状态，以真人身份回复、结束会话
// 数据：/api/admin/keeper/**（独立后台 token），列表 8s 刷新、当前会话 5s 轮询

import { AnimatePresence, motion } from 'framer-motion'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Tabs } from '../components/Tabs'
import { Avatar } from '../components/Avatar'
import { AdminTabs } from '../components/AdminTabs'
import { useToast } from '../components/Toast'
import { IconLamp, IconRefresh, IconSend } from '../components/icons'
import {
  adminKeeperClose,
  adminKeeperDetail,
  adminKeeperReply,
  adminKeeperSessions,
} from '../lib/adminApi'
import { clearAdmin, useAdminSession } from '../lib/adminSession'
import { describeError } from '../lib/errors'
import { formatRelative, formatShortDateTime } from '../lib/time'
import type { AdminKeeperMessage, AdminKeeperSessionDetail, AdminKeeperSessionItem } from '../lib/types'

const MOOD_LABELS: Record<string, string> = {
  sunny_breeze: '晴朗微风',
  sea_fog: '海雾弥漫',
  undercurrent: '暗流涌动',
  storm: '暴风骤雨',
}

const MODE_LABELS: Record<string, string> = {
  hug_only: '只想被抱抱',
  sort_out: '想理一理',
  read_story: '想听一个故事',
}

const QUICK_REPLIES = ['我在。先坐一会儿。', '慢慢说，不着急。', '想多听你说说。', '这不是你的错。']

function serviceLabel(serviceMode: number): string {
  if (serviceMode === 2) return '人工中'
  if (serviceMode === 3) return '等接入'
  return '旧 AI 会话'
}

export function AdminConsole() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const { token, admin } = useAdminSession()
  const [scope, setScope] = useState<'open' | 'all'>('open')
  const [sessions, setSessions] = useState<AdminKeeperSessionItem[]>([])
  const [listState, setListState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [listError, setListError] = useState('')
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [detail, setDetail] = useState<AdminKeeperSessionDetail | null>(null)
  const [detailState, setDetailState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [detailError, setDetailError] = useState('')
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [closing, setClosing] = useState(false)
  const messagesRef = useRef<HTMLDivElement | null>(null)
  const selectedRef = useRef<number | null>(null)
  selectedRef.current = selectedId

  const loadSessions = useCallback(
    async (nextScope: 'open' | 'all', silent = false) => {
      if (!silent) setListState((prev) => (prev === 'ready' ? prev : 'loading'))
      try {
        const data = await adminKeeperSessions(nextScope)
        setSessions(data.items)
        setListState('ready')
        setSelectedId((prev) => prev ?? data.items[0]?.id ?? null)
      } catch (error) {
        setListError(describeError(error))
        setListState('error')
      }
    },
    [],
  )

  const loadDetail = useCallback(async (id: number, silent = false) => {
    if (!silent) setDetailState('loading')
    try {
      const data = await adminKeeperDetail(id)
      setDetail(data)
      setDetailState('ready')
    } catch (error) {
      setDetailError(describeError(error))
      setDetailState('error')
    }
  }, [])

  useEffect(() => {
    if (!token) return
    void loadSessions(scope)
    const timer = window.setInterval(() => {
      void loadSessions(scope, true)
    }, 8000)
    return () => window.clearInterval(timer)
  }, [scope, token, loadSessions])

  useEffect(() => {
    if (!selectedId || !token) {
      setDetail(null)
      return
    }
    void loadDetail(selectedId)
    const timer = window.setInterval(() => {
      if (selectedRef.current === selectedId) void loadDetail(selectedId, true)
    }, 5000)
    return () => window.clearInterval(timer)
  }, [selectedId, token, loadDetail])

  useEffect(() => {
    const box = messagesRef.current
    if (box) box.scrollTop = box.scrollHeight
  }, [detail?.messages.length, selectedId])

  const currentSession = useMemo(
    () => detail?.session ?? sessions.find((item) => item.id === selectedId) ?? null,
    [detail, sessions, selectedId],
  )
  const waitingCount = sessions.filter((item) => item.serviceMode === 3).length
  const unreadTotal = sessions.reduce((total, item) => total + item.unreadCount, 0)

  if (!token) return <Navigate to="/admin/login" replace />

  const logout = () => {
    clearAdmin()
    navigate('/admin/login', { replace: true })
  }

  const reply = async () => {
    const text = draft.trim()
    if (!selectedId || !text || sending) return
    setSending(true)
    try {
      const result = await adminKeeperReply(selectedId, text)
      setDraft('')
      setDetail((prev) =>
        prev && prev.session.id === selectedId
          ? {
              ...prev,
              session: result.session,
              messages: [...prev.messages, result.message],
            }
          : prev,
      )
      void loadSessions(scope, true)
    } catch (error) {
      toast(describeError(error))
    } finally {
      setSending(false)
    }
  }

  const closeSession = async () => {
    if (!selectedId || closing) return
    setClosing(true)
    try {
      await adminKeeperClose(selectedId)
      toast('会话已经合上。')
      void loadDetail(selectedId)
      void loadSessions(scope, true)
    } catch (error) {
      toast(describeError(error))
    } finally {
      setClosing(false)
    }
  }

  return (
    <main className="admin admin--console">
      <AdminTabs active="keeper" />
      <div className="admin__body">
      <aside className="admin__side">
        <header className="admin__brand">
          <span className="admin__lamp" aria-hidden="true">
            <IconLamp size={18} />
          </span>
          <div>
            <p className="admin__brand-title mono">ISLAND · 岛务台</p>
            <p className="admin__brand-sub label">守岛人接线台</p>
          </div>
        </header>

        <div className="admin__side-meta mono">
          <span>值班 · {admin?.displayName ?? '管理员'}</span>
          <span className={unreadTotal > 0 ? 'is-warm' : ''}>待接入 {waitingCount} · 新消息 {unreadTotal}</span>
        </div>

        <div className="admin__side-tabs">
          <Tabs
            ariaLabel="会话范围"
            value={scope}
            onChange={setScope}
            items={[
              { value: 'open', label: '进行中', count: sessions.filter((item) => item.status === 1).length },
              { value: 'all', label: '全部' },
            ]}
          />
          <button
            type="button"
            className="admin__refresh"
            onClick={() => void loadSessions(scope)}
            aria-label="刷新会话"
          >
            <IconRefresh size={14} />
          </button>
        </div>

        <div className="admin__sessions">
          {listState === 'loading' ? <p className="admin__hint mono">正在看谁在等…</p> : null}
          {listState === 'error' ? <p className="admin__hint admin__hint--error">{listError}</p> : null}
          {listState === 'ready' && sessions.length === 0 ? (
            <div className="admin__empty">
              <p className="t-kai">现在没有人按灯。</p>
              <p className="mono">可以先去给自己倒杯水。</p>
            </div>
          ) : null}
          {sessions.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`admin-session ${item.id === selectedId ? 'is-active' : ''} ${item.serviceMode === 3 ? 'is-waiting' : ''}`}
              onClick={() => setSelectedId(item.id)}
            >
              <span className="admin-session__head">
                <span className="admin-session__name admin-avatar-row">
                  <Avatar size="sm" src={item.userAvatarUrl} name={item.nickname} />
                  <span>{item.nickname}</span>
                </span>
                <span className="admin-session__time mono">{formatRelative(item.lastMessageAt ?? item.lastActiveAt)}</span>
              </span>
              <span className="admin-session__meta mono">
                {item.userNo ?? '未知岛号'} · {MOOD_LABELS[item.moodCode ?? ''] ?? '未记海况'} · {serviceLabel(item.serviceMode)}
              </span>
              <span className="admin-session__last">{item.lastMessage ?? '还没有说话'}</span>
              {item.unreadCount > 0 ? <span className="admin-session__unread mono">{item.unreadCount}</span> : null}
            </button>
          ))}
        </div>

        <footer className="admin__side-foot">
          <span className="mono">{sessions.length} 个会话</span>
          <button type="button" className="admin__logout mono" onClick={logout}>
            退出后台
          </button>
        </footer>
      </aside>

      <section className="admin__main">
        <AnimatePresence mode="wait">
          {currentSession ? (
            <motion.div
              key={currentSession.id}
              className="admin__main-inner"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24 }}
            >
              <header className="admin-chat__head">
                <div>
                  <p className="admin-chat__name">
                    <span className="admin-avatar-row">
                      <Avatar size="sm" src={currentSession.userAvatarUrl} name={currentSession.nickname} />
                      <span>{currentSession.nickname}</span>
                    </span>
                    <span className="admin-chat__no mono">{currentSession.userNo ?? '未知岛号'}</span>
                  </p>
                  <p className="admin-chat__meta mono">
                    {MODE_LABELS[currentSession.mode] ?? currentSession.mode} · 开始于{' '}
                    {formatShortDateTime(currentSession.startedAt)} ·{' '}
                    {currentSession.status === 2 ? '已结束' : serviceLabel(currentSession.serviceMode)}
                  </p>
                </div>
                <div className="admin-chat__actions">
                  <button
                    type="button"
                    className="admin__ghost"
                    onClick={() => void loadDetail(currentSession.id)}
                    aria-label="刷新当前会话"
                  >
                    <IconRefresh size={14} />
                  </button>
                  <button type="button" className="admin__ghost admin__ghost--danger" disabled={closing} onClick={() => void closeSession()}>
                    {closing ? '正在合上…' : '结束会话'}
                  </button>
                </div>
              </header>

              <div className="admin-chat__messages" ref={messagesRef}>
                {detailState === 'loading' && !detail ? <p className="admin__hint mono">正在打开这段对话…</p> : null}
                {detailState === 'error' ? <p className="admin__hint admin__hint--error">{detailError}</p> : null}
                {(detail?.messages ?? []).map((message) => (
                  <MessageBubble key={message.id} message={message} />
                ))}
              </div>

              <div className="admin-chat__composer">
                <div className="admin-chat__quick">
                  {QUICK_REPLIES.map((phrase) => (
                    <button key={phrase} type="button" className="admin-chip" onClick={() => setDraft(phrase)}>
                      {phrase}
                    </button>
                  ))}
                </div>
                <div className="admin-chat__input-row">
                  <textarea
                    className="admin-chat__input"
                    rows={2}
                    maxLength={4000}
                    value={draft}
                    placeholder="以守岛人的身份说一句话…（Enter 发送，Shift+Enter 换行）"
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                        event.preventDefault()
                        void reply()
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="admin-chat__send"
                    disabled={sending || draft.trim().length === 0}
                    onClick={() => void reply()}
                    aria-label="发送回复"
                  >
                    <IconSend size={17} />
                  </button>
                </div>
                <p className="admin-chat__note mono">
                  你就是守岛人。用户在「守岛人」页会看到这段话，并收到一条回声通知。
                </p>
              </div>
            </motion.div>
          ) : (
            <div key="empty" className="admin__main-empty">
              <span className="admin__lamp" aria-hidden="true">
                <IconLamp size={26} />
              </span>
              <p className="t-kai">左边选一段对话</p>
              <p className="mono">亮着灯的是在等回话的人。</p>
            </div>
          )}
        </AnimatePresence>
      </section>

      <aside className="admin__user">
        <header className="admin__user-head">
          <p className="label">对方的状态</p>
          <p className="mono">只读 · 用于接话</p>
        </header>
        {detail?.user ? (
          <div className="admin__user-body">
            <div className="admin-user-card">
              <Avatar size="lg" src={detail.user.avatarUrl} name={detail.user.nickname} />
              <p className="admin-user-card__name">{detail.user.nickname}</p>
              <p className="admin-user-card__no mono">
                {detail.user.userNo} · {detail.user.registered ? '注册岛民' : '游客'}
              </p>
              <p className="admin-user-card__since mono">上岛于 {formatRelative(detail.user.createdAt)}</p>
            </div>

            <div className="admin-user-stats">
              <div>
                <span className="mono">{detail.user.postCount}</span>
                <em>故事</em>
              </div>
              <div>
                <span className="mono">{detail.user.glimmerCount}</span>
                <em>拾贝</em>
              </div>
              <div>
                <span className="mono">{detail.user.moodCount}</span>
                <em>海况</em>
              </div>
            </div>

            <div className="admin-user-block">
              <p className="admin-user-block__title label">今天的海况</p>
              <p className="admin-user-block__value">
                {detail.user.todayMood ? MOOD_LABELS[detail.user.todayMood] ?? detail.user.todayMood : '今天还没记'}
              </p>
            </div>

            <div className="admin-user-block">
              <p className="admin-user-block__title label">最近的海况</p>
              {detail.user.recentMoods.length === 0 ? (
                <p className="admin-user-block__empty mono">还没有记录</p>
              ) : (
                <ul className="admin-user-list">
                  {detail.user.recentMoods.map((mood, index) => (
                    <li key={`${mood.occurredAt}-${index}`}>
                      <span>{MOOD_LABELS[mood.moodCode] ?? mood.moodCode}</span>
                      <em className="mono">{formatRelative(mood.occurredAt)}</em>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="admin-user-block">
              <p className="admin-user-block__title label">最近拾到的</p>
              {detail.user.recentGlimmers.length === 0 ? (
                <p className="admin-user-block__empty mono">空空的</p>
              ) : (
                <ul className="admin-user-list admin-user-list--notes">
                  {detail.user.recentGlimmers.map((note, index) => (
                    <li key={`${note.noteDate}-${index}`}>
                      <span>{note.content ?? '一枚贝壳'}</span>
                      <em className="mono">{note.noteDate}</em>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {detail.user.bio ? (
              <div className="admin-user-block">
                <p className="admin-user-block__title label">TA 的签名</p>
                <p className="admin-user-block__bio">{detail.user.bio}</p>
              </div>
            ) : null}
          </div>
        ) : (
          <p className="admin__hint mono admin__user-empty">选中一段对话后，这里会显示对方最近的状态。</p>
        )}
      </aside>
      </div>
    </main>
  )
}

function MessageBubble({ message }: { message: AdminKeeperMessage }) {
  if (message.role === 3) {
    return (
      <div className="admin-msg admin-msg--system">
        <span>{message.content ?? '系统消息'}</span>
        <em className="mono">{formatShortDateTime(message.createdAt)}</em>
      </div>
    )
  }
  const isKeeper = message.role === 2
  return (
    <div className={`admin-msg ${isKeeper ? 'admin-msg--keeper' : 'admin-msg--user'}`}>
      <div className="admin-msg__bubble">
        {isKeeper && message.adminId ? <span className="admin-msg__tag mono">管理员回复</span> : null}
        {isKeeper && !message.adminId ? <span className="admin-msg__tag mono">旧 AI 回复</span> : null}
        <p>{message.content}</p>
      </div>
      <span className="admin-msg__time mono">{formatShortDateTime(message.createdAt)}</span>
    </div>
  )
}
