// 模块：页面 · 拾贝（Glimmer）
// 职责：把今天的一点点微光存下来：快捷胶囊 + 自由书写；便签时间线；可丢掉自己的贝壳
// 数据：GET/POST /glimmers、DELETE /glimmers/{id}

import { useCallback, useEffect, useState } from 'react'
import { Atmosphere } from '../components/Atmosphere'
import { EmptyState, ErrorState, LoadingLine } from '../components/Feedback'
import { PageHead } from '../components/PageHead'
import { TopBar } from '../components/TopBar'
import { useToast } from '../components/Toast'
import { apiCreateGlimmer, apiDeleteGlimmer, apiGlimmers } from '../lib/api'
import { CAPSULES, capsuleOf } from '../lib/capsules'
import { copy } from '../lib/copy'
import { describeError } from '../lib/errors'
import { useMood } from '../lib/moodState'
import { formatMonthDay } from '../lib/time'
import type { Glimmer } from '../lib/types'

const todayKey = (): string => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

function groupLabel(date: string): string {
  if (date === todayKey()) return '今天'
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  const yKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`
  if (date === yKey) return '昨天'
  return formatMonthDay(`${date}T12:00:00`)
}

export function Glimmer() {
  const { toast } = useToast()
  const mood = useMood()
  const [items, setItems] = useState<Glimmer[]>([])
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [cursor, setCursor] = useState<number | null>(null)
  const [hasMore, setHasMore] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [composerOpen, setComposerOpen] = useState(false)
  const [capsule, setCapsule] = useState<string>('')
  const [content, setContent] = useState('')
  const [saving, setSaving] = useState(false)

  const load = useCallback(() => {
    setState('loading')
    apiGlimmers({ limit: 20 })
      .then((page) => {
        setItems(page.items)
        setCursor(page.nextCursor)
        setHasMore(page.hasMore)
        setState('ready')
      })
      .catch(() => setState('error'))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const loadMore = async () => {
    if (loadingMore) return
    setLoadingMore(true)
    try {
      const page = await apiGlimmers({ limit: 20, cursor })
      setItems((prev) => [...prev, ...page.items])
      setCursor(page.nextCursor)
      setHasMore(page.hasMore)
    } catch (error) {
      toast(describeError(error))
    } finally {
      setLoadingMore(false)
    }
  }

  const submit = async () => {
    if (saving) return
    if (!capsule && content.trim().length === 0) {
      toast('点一个贝壳，或者写一句。')
      return
    }
    setSaving(true)
    try {
      const created = await apiCreateGlimmer({ capsuleCode: capsule || undefined, content: content.trim(), moodCode: mood })
      setItems((prev) => [created, ...prev])
      setCapsule('')
      setContent('')
      setComposerOpen(false)
      toast('收进贝壳了。')
    } catch (error) {
      toast(describeError(error))
    } finally {
      setSaving(false)
    }
  }

  const remove = async (id: number) => {
    try {
      await apiDeleteGlimmer(id)
      setItems((prev) => prev.filter((item) => item.id !== id))
    } catch (error) {
      toast(describeError(error))
    }
  }

  const groups = items.reduce<{ date: string; list: Glimmer[] }[]>((acc, item) => {
    const last = acc[acc.length - 1]
    if (last && last.date === item.noteDate) last.list.push(item)
    else acc.push({ date: item.noteDate, list: [item] })
    return acc
  }, [])

  return (
    <main className="page glimmer-page">
      <Atmosphere />
      <TopBar label="拾贝" />

      <div className="page-shell shell">
        <PageHead
          kicker="GLIMMER · 捡回来的都收着"
          title="拾贝"
          subtitle="今天的一点点，也算。写下就存在岛上，不用给谁看。"
          actions={
            <button type="button" className="btn btn-primary" onClick={() => setComposerOpen((open) => !open)}>
              {composerOpen ? '先不写了' : '捡一枚'}
            </button>
          }
        />

        {composerOpen ? (
          <section className="glimmer-composer card" aria-label="写一枚贝壳">
            <div className="glimmer-composer__capsules">
              {CAPSULES.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  className="glimmer-capsule"
                  data-active={capsule === item.code}
                  onClick={() => setCapsule((prev) => (prev === item.code ? '' : item.code))}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <textarea
              className="glimmer-composer__text"
              rows={3}
              maxLength={2000}
              value={content}
              placeholder="再写一句（可以不写）"
              onChange={(event) => setContent(event.target.value)}
            />
            <div className="glimmer-composer__foot">
              <span className="field-count">{content.length} / 2000</span>
              <button type="button" className="btn btn-primary" disabled={saving} onClick={() => void submit()}>
                {saving ? '正在收…' : '收进贝壳'}
              </button>
            </div>
          </section>
        ) : (
          <div className="glimmer-quick">
            <span className="glimmer-quick__label label">今天捡到了什么</span>
            <div className="chips">
              {CAPSULES.slice(0, 6).map((item) => (
                <button
                  key={item.code}
                  type="button"
                  className="chip-toggle"
                  onClick={() => {
                    setCapsule(item.code)
                    setComposerOpen(true)
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {state === 'loading' ? <LoadingLine text="正在把贝壳捞上来…" /> : null}
        {state === 'error' ? <ErrorState text="海面信号不太好，等会儿再试" onRetry={load} /> : null}
        {state === 'ready' && items.length === 0 ? (
          <EmptyState text={copy('empty.glimmer', '还没捡到贝壳。写一句，就是一枚。')} hint="很小的事也算。" />
        ) : null}

        {state === 'ready' && items.length > 0 ? (
          <>
            {groups.map((group) => (
              <section key={group.date} className="glimmer-group">
                <div className="glimmer-group__head">
                  <span className="glimmer-group__label t-kai">{groupLabel(group.date)}</span>
                  <span className="glimmer-group__count label">{group.list.length} 枚</span>
                </div>
                <div className="glimmer-notes">
                  {group.list.map((item) => {
                    const meta = capsuleOf(item.capsuleCode)
                    return (
                      <article key={item.id} className="glimmer-note">
                        {meta ? <p className="glimmer-note__capsule">{meta.label}</p> : null}
                        {item.content ? <p className="glimmer-note__text">{item.content}</p> : null}
                        {!item.content && meta ? <p className="glimmer-note__hint">{meta.note}</p> : null}
                        <div className="glimmer-note__foot">
                          <span className="mono">{item.noteDate}</span>
                          <button type="button" className="glimmer-note__del" onClick={() => void remove(item.id)}>
                            丢掉
                          </button>
                        </div>
                      </article>
                    )
                  })}
                </div>
              </section>
            ))}
            {hasMore ? (
              <button type="button" className="btn-text glimmer-more" disabled={loadingMore} onClick={() => void loadMore()}>
                {loadingMore ? '正在捞…' : '再往前看看'}
              </button>
            ) : (
              <p className="glimmer-end mono">贝壳都在这里了</p>
            )}
          </>
        ) : null}
      </div>
    </main>
  )
}
