// 模块：页面 · 发现（Discover）
// 职责：搜标题/三幕/漂流瓶/金句；也可以顺着标签走
// 数据：GET /search、GET /tags

import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Atmosphere } from '../components/Atmosphere'
import { EmptyState, ErrorState, LoadingLine } from '../components/Feedback'
import { PageHead } from '../components/PageHead'
import { TopBar } from '../components/TopBar'
import { IconArrow } from '../components/icons'
import { apiSearch, apiTags } from '../lib/api'
import { copy } from '../lib/copy'
import { describeError } from '../lib/errors'
import { formatRelative } from '../lib/time'
import type { PostFeedItem, Tag } from '../lib/types'

function resultTitle(post: PostFeedItem): string {
  if (post.title && post.title.trim().length > 0) return post.title
  const text = (post.excerpt ?? '').trim()
  return text.length > 0 ? `${text.slice(0, 26)}${text.length > 26 ? '…' : ''}` : '未命名的故事'
}

export function Discover() {
  const navigate = useNavigate()
  const [tags, setTags] = useState<Tag[]>([])
  const [q, setQ] = useState('')
  const [results, setResults] = useState<PostFeedItem[]>([])
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const [errorText, setErrorText] = useState('')
  const [searchedFor, setSearchedFor] = useState('')
  const requestRef = useRef(0)
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    apiTags()
      .then((data) => setTags(data.items))
      .catch(() => {
        /* 标签不是关键路径 */
      })
    window.setTimeout(() => inputRef.current?.focus(), 500)
  }, [])

  const search = useCallback((keyword: string) => {
    const text = keyword.trim()
    if (text.length < 1) {
      setState('idle')
      setResults([])
      return
    }
    const requestId = (requestRef.current += 1)
    setState('loading')
    apiSearch({ q: text, limit: 20 })
      .then((page) => {
        if (requestId !== requestRef.current) return
        setResults(page.items)
        setSearchedFor(text)
        setState('ready')
      })
      .catch((error) => {
        if (requestId !== requestRef.current) return
        setErrorText(describeError(error))
        setState('error')
      })
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => search(q), 380)
    return () => window.clearTimeout(timer)
  }, [q, search])

  return (
    <main className="page discover-page">
      <Atmosphere />
      <TopBar label="发现" />

      <div className="page-shell shell">
        <PageHead
          kicker="SEARCH · 顺着标签走"
          title="发现"
          subtitle="搜标题、正文或者一句话；也可以顺着一个标签，看看岛上还有谁在写同样的事。"
        />

        <div className="discover-search">
          <span className="discover-search__prompt mono">/</span>
          <input
            ref={inputRef}
            className="discover-search__input"
            value={q}
            maxLength={60}
            placeholder="搜一个词，比如：失眠、妈妈、辞职…"
            onChange={(event) => setQ(event.target.value)}
          />
          {q ? (
            <button type="button" className="discover-search__clear mono" onClick={() => setQ('')}>
              清空
            </button>
          ) : null}
        </div>

        <div className="discover-tags">
          <span className="label">顺着标签</span>
          <div className="chips">
            {tags.slice(0, 12).map((tag) => (
              <button key={tag.id} type="button" className="chip-toggle" onClick={() => navigate(`/fire?tag=${tag.id}`)}>
                {tag.name}
              </button>
            ))}
          </div>
        </div>

        {state === 'loading' ? <LoadingLine text="正在海面上找…" /> : null}
        {state === 'error' ? <ErrorState text={errorText} onRetry={() => search(q)} /> : null}
        {state === 'ready' && results.length === 0 ? (
          <EmptyState text={copy('empty.search', '没有找到这样的故事。换个词试试。')} />
        ) : null}
        {state === 'ready' && results.length > 0 ? (
          <section className="discover-results" aria-label="搜索结果">
            <p className="discover-results__count label">
              「{searchedFor}」找到 <span className="mono">{results.length}</span> 段
            </p>
            <ul className="discover-rows">
              {results.map((post) => (
                <li key={post.id}>
                  <Link className="discover-row" to={`/fire/${post.id}`}>
                    <span className="discover-row__no mono">{post.postNo}</span>
                    <span className="discover-row__body">
                      <span className="discover-row__title">{resultTitle(post)}</span>
                      {post.excerpt ? <span className="discover-row__excerpt">{post.excerpt}</span> : null}
                      <span className="discover-row__meta mono">
                        {post.authorAlias} · {formatRelative(post.publishedAt)} · 浪 {post.waveCount} · 柴 {post.fireCount}
                      </span>
                    </span>
                    <span className="discover-row__go" aria-hidden="true">
                      <IconArrow size={14} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </main>
  )
}
