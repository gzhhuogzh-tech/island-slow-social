// 模块：页面 · 后台举报台账（AdminReports）
// 职责：看用户举报（内容/用户/私聊），标记已处理或驳回；内容类举报可直接跳到内容并下架
// 数据：/api/admin/moderation/reports、/posts/{id}/offline

import { useCallback, useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { AdminTabs } from '../components/AdminTabs'
import { Avatar } from '../components/Avatar'
import { Tabs } from '../components/Tabs'
import { useToast } from '../components/Toast'
import {
  adminHandleReport,
  adminModerationSummary,
  adminOfflinePost,
  adminReports,
} from '../lib/adminApi'
import { useAdminSession } from '../lib/adminSession'
import { describeError } from '../lib/errors'
import { formatShortDateTime } from '../lib/time'
import type { AdminModerationSummary, AdminReportItem } from '../lib/types'

type ReportFilter = 'open' | 'handled' | 'rejected' | 'all'

const REASON_WORD: Record<string, string> = {
  harassment: '骚扰 / 攻击',
  privacy: '泄露隐私',
  spam: '垃圾广告',
  self_harm: '自伤风险',
  other: '其他',
}

const REPORT_STATUS: Record<number, string> = {
  0: '待处理',
  1: '处理中',
  2: '已处理',
  3: '已驳回',
}

const TARGET_WORD: Record<number, string> = { 1: '故事', 2: '用户', 3: '私聊' }

const FILTERS: { value: ReportFilter; label: string }[] = [
  { value: 'open', label: '待处理' },
  { value: 'handled', label: '已处理' },
  { value: 'rejected', label: '已驳回' },
  { value: 'all', label: '全部' },
]

export function AdminReports() {
  const { toast } = useToast()
  const { token } = useAdminSession()
  const [filter, setFilter] = useState<ReportFilter>('open')
  const [items, setItems] = useState<AdminReportItem[]>([])
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [errorText, setErrorText] = useState('')
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [summary, setSummary] = useState<AdminModerationSummary | null>(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback((nextFilter: ReportFilter) => {
    setState('loading')
    Promise.all([adminReports(nextFilter, 50), adminModerationSummary()])
      .then(([data, summaryData]) => {
        setItems(data.items)
        setSummary(summaryData)
        setSelectedId((prev) => (data.items.some((item) => item.id === prev) ? prev : data.items[0]?.id ?? null))
        setState('ready')
      })
      .catch((error) => {
        setErrorText(describeError(error))
        setState('error')
      })
  }, [])

  useEffect(() => {
    if (token) load(filter)
  }, [filter, token, load])

  if (!token) return <Navigate to="/admin/login" replace />

  const selected = items.find((item) => item.id === selectedId) ?? null

  const handle = async (action: 'handled' | 'rejected') => {
    if (!selected || busy) return
    setBusy(true)
    try {
      await adminHandleReport(selected.id, action, note.trim() || undefined)
      toast(action === 'handled' ? '举报已标记处理。' : '已驳回这条举报。')
      setNote('')
      load(filter)
    } catch (error) {
      toast(describeError(error))
    } finally {
      setBusy(false)
    }
  }

  const offlineTarget = async () => {
    if (!selected || !selected.postId || busy) return
    if (!window.confirm('下架这篇内容？作者会看到审核备注。')) return
    setBusy(true)
    try {
      await adminOfflinePost(selected.postId, note.trim() || '举报核实，下架处理')
      await adminHandleReport(selected.id, 'handled', note.trim() || '举报核实，已下架')
      toast('内容已下架，举报标记为已处理。')
      setNote('')
      load(filter)
    } catch (error) {
      toast(describeError(error))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="admin-page">
      <AdminTabs active="reports" />
      <div className="admin-page__body">
        <header className="admin-page__head">
          <div>
            <p className="admin-page__kicker label">REPORTS · 有人按了铃</p>
            <h1 className="admin-page__title t-kai">举报台账</h1>
            <p className="admin-page__sub">
              先看被举报的是什么，再决定处理。内容类举报可以直接下架；用户和私聊的举报先记录处理意见。
            </p>
          </div>
          <div className="admin-page__chips">
            <span className="admin-chip-stat">
              待处理 <em className="mono">{summary?.openReports ?? '·'}</em>
            </span>
            <span className="admin-chip-stat">
              待审内容 <em className="mono">{summary?.pendingPosts ?? '·'}</em>
            </span>
          </div>
        </header>

        <div className="admin-page__toolbar">
          <Tabs
            ariaLabel="举报状态"
            value={filter}
            onChange={setFilter}
            items={FILTERS.map((item) => ({ value: item.value, label: item.label }))}
          />
        </div>

        <div className="admin-mod">
          <aside className="admin-mod__list">
            {state === 'loading' ? <p className="admin__hint mono">正在看举报…</p> : null}
            {state === 'error' ? <p className="admin__hint admin__hint--error">{errorText}</p> : null}
            {state === 'ready' && items.length === 0 ? (
              <div className="admin__empty">
                <p className="t-kai">没有新的举报。</p>
                <p className="mono">岛上今天比较安静。</p>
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
                  <span className={`admin-status admin-status--report-${item.status}`}>
                    {REPORT_STATUS[item.status] ?? '未知'}
                  </span>
                  <span className="mod-item__time mono">{formatShortDateTime(item.createdAt)}</span>
                </span>
                <span className="mod-item__title">
                  {TARGET_WORD[item.targetType] ?? '内容'} · {REASON_WORD[item.reasonCode] ?? item.reasonCode}
                </span>
                <span className="mod-item__meta mono admin-avatar-row">
                  <Avatar size="xs" src={item.reporterAvatarUrl} name={item.reporterNickname ?? '岛民'} />
                  <span>
                    {item.reporterNickname ?? '岛民'} 举报
                    {item.postNo ? ` · ${item.postNo}` : ''}
                  </span>
                </span>
              </button>
            ))}
          </aside>

          <section className="admin-mod__panel" aria-label="举报详情">
            {selected ? (
              <>
                <header className="mod-detail__head">
                  <div>
                    <p className="label">
                      #{selected.id} · {TARGET_WORD[selected.targetType] ?? '内容'} ·{' '}
                      {REASON_WORD[selected.reasonCode] ?? selected.reasonCode}
                    </p>
                    <h2 className="mod-detail__title">
                      {selected.postTitle ||
                        (selected.targetType === 1
                          ? (selected.postExcerpt ? selected.postExcerpt.slice(0, 24) : '举报一条内容')
                          : selected.targetType === 2
                            ? '举报一位岛民'
                            : '举报一条私聊')}
                    </h2>
                    <p className="mod-detail__meta mono">
                      {REPORT_STATUS[selected.status] ?? '未知'} ·{' '}
                      举报于 {formatShortDateTime(selected.createdAt)}
                      {selected.handledAt ? ` · 处理于 ${formatShortDateTime(selected.handledAt)}` : ''}
                    </p>
                  </div>
                  {selected.postId ? (
                    <a className="admin-btn" href={`/fire/${selected.postId}`} target="_blank" rel="noreferrer">
                      打开内容
                    </a>
                  ) : null}
                </header>

                <div className="mod-detail__content">
                  <div className="mod-section">
                    <p className="mod-section__label mono">举报人</p>
                    <p className="mod-section__text admin-avatar-row">
                      <Avatar size="sm" src={selected.reporterAvatarUrl} name={selected.reporterNickname ?? '岛民'} />
                      <span>
                        {selected.reporterNickname ?? '岛民'}{' '}
                        <span className="mono mod-dim">{selected.reporterNo ?? ''}</span>
                      </span>
                    </p>
                  </div>
                  <div className="mod-section">
                    <p className="mod-section__label mono">补充说明</p>
                    <p className="mod-section__text">{selected.description || '（没写补充说明）'}</p>
                  </div>
                  {selected.postExcerpt ? (
                    <div className="mod-section">
                      <p className="mod-section__label mono">被举报内容</p>
                      <p className="mod-section__text">{selected.postExcerpt}</p>
                    </div>
                  ) : null}
                  {selected.handleNote ? (
                    <p className="mod-note mono">上次处理备注：{selected.handleNote}</p>
                  ) : null}
                </div>

                <footer className="mod-actions">
                  <input
                    className="admin-chat__input"
                    value={note}
                    maxLength={500}
                    placeholder="处理备注（仅后台可见）"
                    onChange={(event) => setNote(event.target.value)}
                  />
                  <div className="mod-actions__row">
                    <button type="button" className="admin-btn admin-btn--pass" disabled={busy} onClick={() => void handle('handled')}>
                      标记已处理
                    </button>
                    <button type="button" className="admin-btn admin-btn--reject" disabled={busy} onClick={() => void handle('rejected')}>
                      驳回举报
                    </button>
                    {selected.postId ? (
                      <button type="button" className="admin-btn admin-btn--danger" disabled={busy} onClick={() => void offlineTarget()}>
                        下架内容并结案
                      </button>
                    ) : null}
                  </div>
                </footer>
              </>
            ) : (
              <div className="admin__empty">
                <p className="t-kai">左边选一条举报</p>
                <p className="mono">处理完记得留一句备注。</p>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  )
}
