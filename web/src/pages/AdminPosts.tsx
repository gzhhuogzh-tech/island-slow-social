// 模块：页面 · 后台内容审核（AdminPosts）
// 职责：按状态看故事（待审/已发布/未通过/已下架），看全文后人工通过、驳回或下架
// 数据：/api/admin/moderation/**（独立后台 token）

import { useCallback, useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { AdminTabs } from '../components/AdminTabs'
import { Avatar } from '../components/Avatar'
import { Tabs } from '../components/Tabs'
import { useToast } from '../components/Toast'
import {
  adminModerationPost,
  adminModerationPosts,
  adminModerationSummary,
  adminOfflinePost,
  adminReviewPost,
} from '../lib/adminApi'
import { useAdminSession } from '../lib/adminSession'
import { describeError } from '../lib/errors'
import { formatShortDateTime } from '../lib/time'
import type { AdminModerationSummary, AdminPostDetail, AdminPostItem } from '../lib/types'

type PostFilter = 'pending' | 'published' | 'rejected' | 'all'

const STATUS_WORD: Record<number, string> = {
  0: '草稿',
  1: '待审',
  2: '已发布',
  3: '未通过',
  4: '已下架',
}

const FILTERS: { value: PostFilter; label: string }[] = [
  { value: 'pending', label: '待审' },
  { value: 'published', label: '已发布' },
  { value: 'rejected', label: '未通过' },
  { value: 'all', label: '全部' },
]

function postTitle(item: AdminPostItem): string {
  if (item.title && item.title.trim().length > 0) return item.title
  const text = (item.excerpt ?? '').trim()
  return text.length > 0 ? `${text.slice(0, 26)}${text.length > 26 ? '…' : ''}` : '未命名的故事'
}

export function AdminPosts() {
  const { toast } = useToast()
  const { token } = useAdminSession()
  const [filter, setFilter] = useState<PostFilter>('pending')
  const [items, setItems] = useState<AdminPostItem[]>([])
  const [cursor, setCursor] = useState<number | null>(null)
  const [hasMore, setHasMore] = useState(false)
  const [listState, setListState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [listError, setListError] = useState('')
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [detail, setDetail] = useState<AdminPostDetail | null>(null)
  const [detailState, setDetailState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [summary, setSummary] = useState<AdminModerationSummary | null>(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  const loadSummary = useCallback(() => {
    adminModerationSummary().then(setSummary).catch(() => {})
  }, [])

  const loadList = useCallback(
    (nextFilter: PostFilter, nextCursor?: number | null) => {
      if (!nextCursor) setListState('loading')
      adminModerationPosts(nextFilter, nextCursor ?? null)
        .then((page) => {
          setItems((prev) => (nextCursor ? [...prev, ...page.items] : page.items))
          setCursor(page.nextCursor)
          setHasMore(page.hasMore)
          setListState('ready')
          if (!nextCursor) {
            setSelectedId((prev) => prev ?? page.items[0]?.id ?? null)
          }
        })
        .catch((error) => {
          setListError(describeError(error))
          setListState('error')
        })
    },
    [],
  )

  useEffect(() => {
    if (!token) return
    loadSummary()
    loadList(filter)
  }, [filter, token, loadList, loadSummary])

  useEffect(() => {
    if (!selectedId) {
      setDetail(null)
      return
    }
    let alive = true
    setDetailState('loading')
    adminModerationPost(selectedId)
      .then((data) => {
        if (!alive) return
        setDetail(data)
        setDetailState('ready')
        setNote(data.item.reviewNote && !data.item.reviewNote.startsWith('held:')
          ? data.item.reviewNote
          : '')
      })
      .catch((error) => {
        if (!alive) return
        toast(describeError(error))
        setDetailState('error')
      })
    return () => {
      alive = false
    }
  }, [selectedId, toast])

  if (!token) return <Navigate to="/admin/login" replace />

  const act = async (action: 'approve' | 'reject' | 'offline') => {
    if (!selectedId || busy) return
    if (action === 'reject' && !note.trim()) {
      toast('驳回最好留一句原因，作者会看到。')
      return
    }
    setBusy(true)
    try {
      if (action === 'offline') {
        await adminOfflinePost(selectedId, note.trim() || undefined)
        toast('内容已下架。')
      } else {
        await adminReviewPost(selectedId, action, note.trim() || undefined)
        toast(action === 'approve' ? '已通过，放上篝火了。' : '已驳回，作者会收到回声。')
      }
      loadSummary()
      loadList(filter)
      const refreshed = await adminModerationPost(selectedId)
      setDetail(refreshed)
      setNote(refreshed.item.reviewNote && !refreshed.item.reviewNote.startsWith('held:')
        ? refreshed.item.reviewNote
        : '')
    } catch (error) {
      toast(describeError(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="admin-page">
      <AdminTabs active="posts" />
      <div className="admin-page__body">
        <header className="admin-page__head">
          <div>
            <p className="admin-page__kicker label">MODERATION · 人工过一眼</p>
            <h1 className="admin-page__title t-kai">内容审核</h1>
            <p className="admin-page__sub">
              机器先过一遍；被拦下的、被举报的、作者自己下架的，都在这里。通过后会出现在篝火。
            </p>
          </div>
          <div className="admin-page__chips">
            <span className="admin-chip-stat">
              待审 <em className="mono">{summary?.pendingPosts ?? '·'}</em>
            </span>
            <span className="admin-chip-stat">
              已发布 <em className="mono">{summary?.publishedPosts ?? '·'}</em>
            </span>
            <span className="admin-chip-stat">
              待处理举报 <em className="mono">{summary?.openReports ?? '·'}</em>
            </span>
          </div>
        </header>

        <div className="admin-page__toolbar">
          <Tabs
            ariaLabel="内容状态"
            value={filter}
            onChange={setFilter}
            items={FILTERS.map((item) => ({ value: item.value, label: item.label }))}
          />
        </div>

        <div className="admin-mod">
          <aside className="admin-mod__list">
            {listState === 'loading' ? <p className="admin__hint mono">正在翻内容…</p> : null}
            {listState === 'error' ? <p className="admin__hint admin__hint--error">{listError}</p> : null}
            {listState === 'ready' && items.length === 0 ? (
              <div className="admin__empty">
                <p className="t-kai">这里空着。</p>
                <p className="mono">没有需要你看的内容。</p>
              </div>
            ) : null}
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`mod-item ${item.id === selectedId ? 'is-active' : ''}`}
                onClick={() => setSelectedId(item.id)}
              >
                <span className="mod-item__head">
                  <span className={`admin-status admin-status--${item.status}`}>{STATUS_WORD[item.status] ?? '未知'}</span>
                  <span className="mod-item__time mono">
                    {formatShortDateTime(item.publishedAt ?? item.createdAt)}
                  </span>
                </span>
                <span className="mod-item__title">{postTitle(item)}</span>
                <span className="mod-item__meta mono admin-avatar-row">
                  {!item.isAnonymous ? (
                    <Avatar size="xs" src={item.authorAvatarUrl} name={item.authorNickname ?? '岛民'} />
                  ) : null}
                  <span>
                    {item.authorNickname ?? '岛民'} · {item.postNo}
                    {item.reportCount > 0 ? ` · 举报 ${item.reportCount}` : ''}
                  </span>
                </span>
              </button>
            ))}
            {hasMore ? (
              <button
                type="button"
                className="btn-text admin-mod__more"
                onClick={() => loadList(filter, cursor)}
              >
                再往前翻
              </button>
            ) : null}
          </aside>

          <section className="admin-mod__panel" aria-label="内容详情">
            {detailState === 'loading' ? <p className="admin__hint mono">正在打开内容…</p> : null}
            {detailState === 'error' ? <p className="admin__hint admin__hint--error">内容打不开。</p> : null}
            {detailState === 'ready' && detail ? (
              <>
                <header className="mod-detail__head">
                  <div>
                    <p className="label admin-avatar-row">
                      {!detail.item.isAnonymous ? (
                        <Avatar size="sm" src={detail.item.authorAvatarUrl} name={detail.item.authorNickname ?? '岛民'} />
                      ) : null}
                      <span>
                        {detail.item.postNo} · {detail.item.postType === 2 ? '漂流瓶' : '三幕'} ·{' '}
                        {detail.item.authorNickname ?? '岛民'}
                        {detail.item.isAnonymous ? '（匿名）' : ''}
                      </span>
                    </p>
                    <h2 className="mod-detail__title">{postTitle(detail.item)}</h2>
                    <p className="mod-detail__meta mono">
                      {STATUS_WORD[detail.item.status] ?? '未知'} ·{' '}
                      {detail.item.publishedAt
                        ? `发布于 ${formatShortDateTime(detail.item.publishedAt)}`
                        : `创建于 ${formatShortDateTime(detail.item.createdAt)}`}
                      {detail.item.reportCount > 0 ? ` · 被举报 ${detail.item.reportCount} 次` : ''}
                    </p>
                  </div>
                  {detail.item.status === 2 ? (
                    <a className="admin-btn" href={`/fire/${detail.item.id}`} target="_blank" rel="noreferrer">
                      打开页面
                    </a>
                  ) : null}
                </header>

                <div className="mod-detail__content">
                  {detail.item.postType === 1 ? (
                    <>
                      {[
                        { label: '01 暗礁时刻', text: detail.stageReef },
                        { label: '02 松开船锚', text: detail.stageAnchor },
                        { label: '03 如今海岸', text: detail.stageCoast },
                      ].map((section) => (
                        <div key={section.label} className="mod-section">
                          <p className="mod-section__label mono">{section.label}</p>
                          <p className="mod-section__text">{section.text || '（空）'}</p>
                        </div>
                      ))}
                    </>
                  ) : (
                    <div className="mod-section">
                      <p className="mod-section__label mono">漂流瓶</p>
                      <p className="mod-section__text">{detail.content || '（空）'}</p>
                    </div>
                  )}
                  {detail.quote ? (
                    <blockquote className="mod-quote">「{detail.quote}」</blockquote>
                  ) : null}
                  {detail.tags.length > 0 ? (
                    <div className="mod-tags">
                      {detail.tags.map((tag) => (
                        <span key={tag.id} className="tag">
                          {tag.name}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  {detail.item.reviewNote ? (
                    <p className="mod-note mono">上次审核备注：{detail.item.reviewNote}</p>
                  ) : null}
                </div>

                <footer className="mod-actions">
                  <input
                    className="admin-chat__input"
                    value={note}
                    maxLength={500}
                    placeholder="审核备注（驳回时作者会看到这句话）"
                    onChange={(event) => setNote(event.target.value)}
                  />
                  <div className="mod-actions__row">
                    <button type="button" className="admin-btn admin-btn--pass" disabled={busy} onClick={() => void act('approve')}>
                      通过，放上篝火
                    </button>
                    <button type="button" className="admin-btn admin-btn--reject" disabled={busy} onClick={() => void act('reject')}>
                      驳回
                    </button>
                    {detail.item.status === 2 ? (
                      <button type="button" className="admin-btn admin-btn--danger" disabled={busy} onClick={() => void act('offline')}>
                        直接下架
                      </button>
                    ) : null}
                  </div>
                </footer>
              </>
            ) : detailState === 'ready' ? (
              <div className="admin__empty">
                <p className="t-kai">左边选一条内容</p>
                <p className="mono">看清楚再决定。</p>
              </div>
            ) : null}
          </section>
        </div>
      </div>
    </main>
  )
}
