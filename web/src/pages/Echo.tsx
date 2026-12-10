// 模块：页面 · 回声（Echo）
// 职责：谁给你的故事添了柴 / 通过了 / 来信到了；点一条标已读，可跳回故事
// 数据：GET /notifications、POST /notifications/{id}/read、POST /notifications/read-all

import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Atmosphere } from '../components/Atmosphere'
import { Avatar } from '../components/Avatar'
import { EmptyState, ErrorState, LoadingLine } from '../components/Feedback'
import { TopBar } from '../components/TopBar'
import { useToast } from '../components/Toast'
import { apiMarkAllRead, apiMarkRead, apiNotifications, apiUnreadCount } from '../lib/api'
import { copy } from '../lib/copy'
import { describeError } from '../lib/errors'
import { formatRelative } from '../lib/time'
import type { NotificationItem } from '../lib/types'

const TYPE_TEXT: Record<string, string> = {
  wave: '有人在你的故事里激起一朵浪花',
  fire: '有人为你的故事添了一把柴',
  collect: '有人把你的故事收进了木匣',
  review_pass: '你的故事通过了，已经出现在篝火旁',
  review_reject: '你的故事被留下了，也许该换个说法',
  letter_arrived: '灯塔亮了一封信，是写给现在的你的',
  pen_light: '有人给你递了一盏灯',
  pen_letter: '笔友的信到了',
  keeper_reply: '守岛人回了你一句',
  private_message: '有人给你发来一条私信',
}

const TYPE_MARK: Record<string, string> = {
  wave: '〜',
  fire: '火',
  collect: '匣',
  review_pass: '✓',
  review_reject: '·',
  letter_arrived: '灯',
  pen_light: '灯',
  pen_letter: '信',
  keeper_reply: '灯',
  private_message: '信',
}

export function Echo() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const [items, setItems] = useState<NotificationItem[]>([])
  const [cursor, setCursor] = useState<number | null>(null)
  const [hasMore, setHasMore] = useState(false)
  const [unread, setUnread] = useState(0)
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [errorText, setErrorText] = useState('')
  const [loadingMore, setLoadingMore] = useState(false)

  const loadFirst = useCallback(() => {
    setState('loading')
    Promise.all([apiNotifications({ limit: 20 }), apiUnreadCount()])
      .then(([page, count]) => {
        setItems(page.items)
        setCursor(page.nextCursor)
        setHasMore(page.hasMore)
        setUnread(count.count)
        setState('ready')
      })
      .catch((error) => {
        setErrorText(describeError(error))
        setState('error')
      })
  }, [])

  useEffect(() => {
    loadFirst()
  }, [loadFirst])

  const loadMore = async () => {
    if (loadingMore || !hasMore) return
    setLoadingMore(true)
    try {
      const page = await apiNotifications({ limit: 20, cursor })
      setItems((prev) => [...prev, ...page.items])
      setCursor(page.nextCursor)
      setHasMore(page.hasMore)
    } catch (error) {
      toast(describeError(error))
    } finally {
      setLoadingMore(false)
    }
  }

  const openItem = async (item: NotificationItem) => {
    if (!item.isRead) {
      try {
        await apiMarkRead(item.id)
        setItems((prev) => prev.map((row) => (row.id === item.id ? { ...row, isRead: true } : row)))
        setUnread((count) => Math.max(0, count - 1))
      } catch {
        /* 标已读失败不影响跳转 */
      }
    }
    if (item.postId) {
      navigate(`/fire/${item.postId}`)
      return
    }
    // 灯塔 / 笔友的回声没有 postId，按类型去对应页面
    if (item.type === 'letter_arrived') navigate('/lighthouse')
    else if (item.type === 'pen_light' || item.type === 'pen_letter') navigate('/penpal')
    else if (item.type === 'keeper_reply') navigate('/keeper')
    else if (item.type === 'private_message') navigate('/messages')
  }

  const markAll = async () => {
    if (unread === 0) return
    try {
      await apiMarkAllRead()
      setItems((prev) => prev.map((row) => ({ ...row, isRead: true })))
      setUnread(0)
    } catch (error) {
      toast(describeError(error))
    }
  }

  return (
    <main className="page echo-page">
      <Atmosphere />
      <TopBar label="回声" />

      <div className="echo-shell shell">
        <header className="echo-head">
          <div>
            <p className="label">ECHO · 回声</p>
            <h1 className="echo-head__title t-hero">有人回应过你</h1>
            <p className="echo-head__sub">
              {unread > 0 ? `还有 ${unread} 条没看。` : '没有新的回声，也没关系。'}
            </p>
          </div>
          <button type="button" className="btn btn-ghost echo-head__all" disabled={unread === 0} onClick={() => void markAll()}>
            全部已读
          </button>
        </header>

        {state === 'loading' ? <LoadingLine text="正在听海面有没有回声…" /> : null}

        {state === 'error' ? <ErrorState text={errorText} onRetry={loadFirst} /> : null}

        {state === 'ready' && items.length === 0 ? (
          <EmptyState
            text={copy('empty.notifications', '还没有回声。')}
            hint="故事该出现的时候会出现。先去篝火边坐一会儿，也可以。"
          />
        ) : null}

        {state === 'ready' && items.length > 0 ? (
          <ul className="echo-list">
            {items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={`echo-item ${item.isRead ? '' : 'is-unread'}`}
                  onClick={() => void openItem(item)}
                >
                  <span className="echo-item__mark" aria-hidden="true">
                    {TYPE_MARK[item.type] ?? '·'}
                  </span>
                  <span className="echo-item__body">
                    <span className="echo-item__text">{TYPE_TEXT[item.type] ?? '你的故事被留下了，也许该换个说法'}</span>
                    {item.postTitle ? <span className="echo-item__post">「{item.postTitle}」</span> : null}
                    <span className="echo-item__meta">
                      {item.actorAlias ? (
                  <span className="echo-item__actor">
                    <Avatar size="xs" src={item.actorAvatarUrl} name={item.actorAlias} />
                    <span>{item.actorAlias}</span>
                  </span>
                ) : null}
                      {item.actorAlias ? <span className="echo-item__dot" aria-hidden="true" /> : null}
                      <span className="mono">{formatRelative(item.createdAt)}</span>
                    </span>
                  </span>
                  <span className="echo-item__tail">
                    {item.isRead ? <span className="echo-item__read mono">已读</span> : <span className="echo-item__unread-dot" aria-label="未读" />}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        {hasMore ? (
          <button type="button" className="btn-text echo-more" disabled={loadingMore} onClick={() => void loadMore()}>
            {loadingMore ? '正在捞…' : '再看早一点的回声'}
          </button>
        ) : null}

        <p className="echo-foot">
          故事被人接住的时候，就会响一声。
          <br />
          不用马上回，看见了就好。
        </p>
        <p className="echo-foot__link">
          <Link to="/fire" className="btn-text">
            回篝火看看
          </Link>
        </p>
      </div>
    </main>
  )
}


