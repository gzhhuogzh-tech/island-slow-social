// 模块：页面 · 篝火故事流（Feed）
// 职责：全部/关注动态切换、标签筛选、卡组+行卡/漂流瓶混排、游标分页（触底自动捞，失败可重试）
// 数据：GET /posts/feed、GET /tags

import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Atmosphere } from '../components/Atmosphere'
import { Avatar } from '../components/Avatar'
import { EmptyState, ErrorState, LoadingLine, SkeletonCard } from '../components/Feedback'
import { SceneHero } from '../components/SceneHero'
import { StoryDeck } from '../components/StoryDeck'
import { TopBar } from '../components/TopBar'
import { usePrefersReducedMotion } from '../components/Typewriter'
import { useSession } from '../lib/hooks'
import { useLogin } from '../components/LoginSheet'
import { IconArrow } from '../components/icons'
import { apiFeed, apiFollowingFeed, apiTags } from '../lib/api'
import { copy } from '../lib/copy'
import { useToast } from '../components/Toast'
import { describeError } from '../lib/errors'
import { formatRelative } from '../lib/time'
import type { PostFeedItem, Tag } from '../lib/types'

const PAGE_SIZE = 10

type LoadState = 'idle' | 'loading' | 'ready' | 'error'

function postTitle(post: PostFeedItem): string {
  if (post.title && post.title.trim().length > 0) return post.title
  const text = (post.excerpt ?? '').trim()
  return text.length > 0 ? `${text.slice(0, 22)}${text.length > 22 ? '…' : ''}` : '未命名的故事'
}

function typeLabel(post: PostFeedItem): string {
  return post.postType === 2 ? '漂流瓶' : '三幕'
}

/** 过滤只有问号/空白的坏数据，别让乱码卡占据版面 */
function isReadable(post: PostFeedItem): boolean {
  const text = `${post.title ?? ''}${post.excerpt ?? ''}${post.quote ?? ''}`.replace(/[?？\s]/g, '')
  return text.length > 0
}

/** 版式混排：保证没有「一摞等宽等高卡」 */
function layoutOf(index: number, post: PostFeedItem): 'feature' | 'bottle' | 'row' {
  if (post.postType === 2) return 'bottle'
  if (index === 0 || index % 5 === 3) return 'feature'
  return 'row'
}

function Counts({ post }: { post: PostFeedItem }) {
  return (
    <span className="post-meta__counts mono">
      浪 {post.waveCount} · 柴 {post.fireCount}
    </span>
  )
}

function FeatureCard({ post, index }: { post: PostFeedItem; index: number }) {
  return (
    <Link className="post-feature" to={`/fire/${post.id}`}>
      <span className="post-feature__badge mono">{`No.${String(index + 1).padStart(2, '0')}`}</span>
      <p className="post-feature__label label">{typeLabel(post)}</p>
      <h3 className="post-feature__title">{postTitle(post)}</h3>
      {post.excerpt ? <p className="post-feature__excerpt">{post.excerpt}</p> : null}
      {post.quote ? <p className="post-feature__quote">「{post.quote}」</p> : null}
      <div className="post-feature__meta">
        <span className="post-meta__author">
            <Avatar size="xs" src={post.authorAvatarUrl} name={post.authorAlias} />
            <span>{post.authorAlias}</span>
          </span>
        <span className="post-meta__dot" aria-hidden="true" />
        <span className="post-meta__time">{formatRelative(post.publishedAt)}</span>
        {post.tags.slice(0, 3).map((tag) => (
          <span key={tag.id} className="tag">
            {tag.name}
          </span>
        ))}
        <Counts post={post} />
      </div>
      <span className="post-feature__go" aria-hidden="true">
        <IconArrow size={16} />
      </span>
    </Link>
  )
}

function RowCard({ post, index }: { post: PostFeedItem; index: number }) {
  return (
    <Link className="post-row" to={`/fire/${post.id}`}>
      <span className="post-row__no mono">{`No.${String(index + 1).padStart(2, '0')}`}</span>
      <span className="post-row__body">
        <span className="post-row__title">{postTitle(post)}</span>
        {post.excerpt ? <span className="post-row__excerpt">{post.excerpt}</span> : null}
        <span className="post-row__meta">
          <span className="post-meta__author">
            <Avatar size="xs" src={post.authorAvatarUrl} name={post.authorAlias} />
            <span>{post.authorAlias}</span>
          </span>
          <span className="post-meta__dot" aria-hidden="true" />
          <span className="post-meta__time">{formatRelative(post.publishedAt)}</span>
          <span className="post-row__type mono">{typeLabel(post)}</span>
          {post.tags.slice(0, 2).map((tag) => (
            <span key={tag.id} className="tag">
              {tag.name}
            </span>
          ))}
        </span>
      </span>
      <span className="post-row__tail">
        <Counts post={post} />
        <span className="post-row__go" aria-hidden="true">
          <IconArrow size={14} />
        </span>
      </span>
    </Link>
  )
}

function BottleCard({ post, index }: { post: PostFeedItem; index: number }) {
  return (
    <Link className="post-bottle" to={`/fire/${post.id}`}>
      <span className="post-bottle__badge mono">
        {`No.${String(index + 1).padStart(2, '0')}`} · 漂流瓶
      </span>
      <p className="post-bottle__content">{post.excerpt ?? postTitle(post)}</p>
      <div className="post-bottle__meta">
        <span className="post-meta__author">
            <Avatar size="xs" src={post.authorAvatarUrl} name={post.authorAlias} />
            <span>{post.authorAlias}</span>
          </span>
        <span className="post-meta__dot" aria-hidden="true" />
        <span className="post-meta__time">{formatRelative(post.publishedAt)}</span>
        {post.tags.slice(0, 2).map((tag) => (
          <span key={tag.id} className="tag">
            {tag.name}
          </span>
        ))}
        <Counts post={post} />
      </div>
    </Link>
  )
}

export function Feed() {
  const { toast } = useToast()
  const reducedMotion = usePrefersReducedMotion()
  const [searchParams] = useSearchParams()
  const tagParam = Number(searchParams.get('tag') ?? '') || null
  const session = useSession()
  const { open: openLogin } = useLogin()
  const navigate = useNavigate()
  const [scope, setScope] = useState<'all' | 'following'>('all')
  const [tags, setTags] = useState<Tag[]>([])
  const [activeTag, setActiveTag] = useState<number | null>(null)
  const [items, setItems] = useState<PostFeedItem[]>([])
  const [cursor, setCursor] = useState<number | null>(null)
  const [hasMore, setHasMore] = useState(true)
  const [state, setState] = useState<LoadState>('loading')
  const [loadingMore, setLoadingMore] = useState(false)
  const [errorText, setErrorText] = useState('')

  const requestRef = useRef(0)

  useEffect(() => {
    if (tagParam) setActiveTag(tagParam)
  }, [tagParam])
  const sentinelRef = useRef<HTMLDivElement | null>(null)
  const loadingRef = useRef(false)

  useEffect(() => {
    apiTags()
      .then((data) => setTags(data.items.slice(0, 12)))
      .catch(() => {
        /* 标签不是关键路径 */
      })
  }, [])

  const fetchFirst = useCallback(
    (tagId: number | null, currentScope: 'all' | 'following') => {
      const requestId = (requestRef.current += 1)
      loadingRef.current = true
      setItems([])
      setCursor(null)
      setHasMore(true)
      if (currentScope === 'following' && !session.registered) {
        setState('ready')
        loadingRef.current = false
        return
      }
      setState('loading')
      const request = currentScope === 'following'
        ? apiFollowingFeed({ limit: PAGE_SIZE })
        : apiFeed({ limit: PAGE_SIZE, tagId })
      request
        .then((data) => {
          if (requestId !== requestRef.current) return
          const readable = data.items.filter(isReadable)
          setItems(readable)
          setCursor(data.nextCursor)
          setHasMore(data.hasMore)
          setState('ready')
        })
        .catch((error) => {
          if (requestId !== requestRef.current) return
          setErrorText(describeError(error))
          setState('error')
        })
        .finally(() => {
          if (requestId === requestRef.current) loadingRef.current = false
        })
    },
    [session.registered],
  )

  useEffect(() => {
    fetchFirst(activeTag, scope)
  }, [activeTag, scope, fetchFirst])

  const loadMore = useCallback(async () => {
    if (loadingRef.current || !hasMore) return
    loadingRef.current = true
    setLoadingMore(true)
    const requestId = requestRef.current
    try {
      const data = scope === 'following'
        ? await apiFollowingFeed({ limit: PAGE_SIZE, cursor })
        : await apiFeed({ limit: PAGE_SIZE, tagId: activeTag, cursor })
      if (requestId !== requestRef.current) return
      setItems((prev) => {
        const seen = new Set(prev.map((item) => item.id))
        return [...prev, ...data.items.filter((item) => isReadable(item) && !seen.has(item.id))]
      })
      setCursor(data.nextCursor)
      setHasMore(data.hasMore)
    } catch (error) {
      if (requestId === requestRef.current) {
        toast(items.length > 0 ? '海面信号不太好，先看这些' : describeError(error))
      }
    } finally {
      loadingRef.current = false
      setLoadingMore(false)
    }
  }, [scope, activeTag, cursor, hasMore, items.length, toast])

  // 触底自动捞
  useEffect(() => {
    const node = sentinelRef.current
    if (!node || state !== 'ready' || !hasMore) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) void loadMore()
      },
      { rootMargin: '260px 0px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [state, hasMore, loadMore])

  const handleTag = (tagId: number | null) => {
    if (tagId === activeTag) return
    setActiveTag(tagId)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

  const switchScope = (next: 'all' | 'following') => {
    if (next === scope) return
    if (next === 'following' && !session.registered) {
      openLogin({ reason: '登录后才能看关注动态' })
      return
    }
    setScope(next)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

  return (
    <main className="page feed-page">
      <Atmosphere />
      <TopBar overlay />
      <SceneHero scene="feed" height="feed" label="02 / 篝火" title="篝火" subtitle="夜里的话，慢慢说" />

      <div className="feed-shell shell">
        {scope === 'all' ? (
        <div className="tagbar glass-strong" role="group" aria-label="按标签看故事">
          <button
            type="button"
            className="pill tagbar__pill"
            data-active={activeTag === null}
            onClick={() => handleTag(null)}
          >
            全部
          </button>
          {tags.map((tag) => (
            <button
              key={tag.id}
              type="button"
              className="pill tagbar__pill"
              data-active={activeTag === tag.id}
              onClick={() => handleTag(tag.id)}
            >
              {tag.name}
            </button>
          ))}
        </div>
        ) : (
          <div className="tagbar tagbar--following glass-strong">
            <p className="label">只显示你关注的人写的故事</p>
            <button type="button" className="btn-text" onClick={() => navigate('/people')}>
              去关注更多人
              <IconArrow size={13} />
            </button>
          </div>
        )}

        <div className="feed-head">
          <p className="feed-head__count">
            {scope === 'following' ? '关注的人写了' : '今晚'}{' '}
            <span className="mono feed-head__num">{items.length}</span> 段话
          </p>
          <div className="feed-head__right">
            <div className="feed-scope" role="group" aria-label="看全部还是看关注">
              <button
                type="button"
                data-active={scope === 'all'}
                onClick={() => switchScope('all')}
              >
                全部
              </button>
              <button
                type="button"
                data-active={scope === 'following'}
                onClick={() => switchScope('following')}
              >
                关注
              </button>
            </div>
            <p className="feed-head__hint label">
              {scope === 'following' ? '按最新排' : activeTag === null ? '按最新排' : '这片标签下'}
            </p>
            <Link to="/compose" className="btn-text feed-head__write">
              写一段
              <IconArrow size={13} />
            </Link>
          </div>
        </div>

        {state === 'loading' ? (
          <div className="feed-list">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : null}

        {state === 'error' ? (
          <ErrorState text={errorText} onRetry={() => fetchFirst(activeTag, scope)} />
        ) : null}

        {state === 'ready' && items.length === 0 && scope === 'following' ? (
          session.registered ? (
            <EmptyState
              text="你关注的人还没写下什么。"
              hint="去「找岛民」关注几个人，这里就会慢慢亮起来。"
              action={
                <button type="button" className="btn btn-primary" onClick={() => navigate('/people')}>
                  找岛民
                </button>
              }
            />
          ) : (
            <EmptyState
              text="关注动态要登录才能看。"
              hint="登录后，你关注的人写的故事会出现在这里。"
              action={
                <button type="button" className="btn btn-primary" onClick={() => openLogin({ reason: '登录后才能看关注动态' })}>
                  登录 / 注册
                </button>
              }
            />
          )
        ) : null}
        {state === 'ready' && items.length === 0 && scope === 'all' ? (
          <EmptyState
            text={
              activeTag === null
                ? copy('empty.feed', '篝火还空着。第一段话，可以从你开始。')
                : '这片标签下还没有故事，换个方向看看。'
            }
            hint={activeTag === null ? '故事还在上岸的路上。' : undefined}
          />
        ) : null}

        {state === 'ready' && items.length > 0 && scope === 'following' ? (
          <div className="feed-more">
            <div className="feed-more__head">
              <p className="feed-more__title t-section">关注动态</p>
              <p className="label">FROM PEOPLE YOU FOLLOW</p>
            </div>
            <div className="feed-list">
              {items.map((post, index) => (
                <RowCard key={post.id} post={post} index={index} />
              ))}
            </div>
          </div>
        ) : null}

        {state === 'ready' && items.length > 0 && scope === 'all' ? (
          <>
            <StoryDeck items={items.slice(0, 8)} reduceMotion={reducedMotion} />
            {items.slice(8).length > 0 ? (
              <div className="feed-more">
                <div className="feed-more__head">
                  <p className="feed-more__title t-section">再往下，还有几段</p>
                  <p className="label">MORE FROM THE FIRE</p>
                </div>
                <div className="feed-list">
                  {items.slice(8).map((post, index) => {
                    const layout = layoutOf(index + 8, post)
                    if (layout === 'feature') return <FeatureCard key={post.id} post={post} index={index + 8} />
                    if (layout === 'bottle') return <BottleCard key={post.id} post={post} index={index + 8} />
                    return <RowCard key={post.id} post={post} index={index + 8} />
                  })}
                </div>
              </div>
            ) : null}
          </>
        ) : null}

        {state === 'ready' && items.length > 0 ? (
          <div className="feed-foot" ref={sentinelRef}>
            {loadingMore ? (
              <LoadingLine text="正在往下捞…" />
            ) : hasMore ? (
              <button type="button" className="btn-text feed-foot__more" onClick={() => void loadMore()}>
                再往下看一会儿
                <IconArrow size={13} />
              </button>
            ) : (
              <p className="feed-foot__end mono">浪把剩下的故事带走了</p>
            )}
          </div>
        ) : null}
      </div>
    </main>
  )
}


