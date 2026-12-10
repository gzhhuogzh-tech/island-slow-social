// 模块：页面 · 故事详情（StoryDetail）
// 职责：三幕正文 / 沉浸阅读 / 三种互动 / 留言 / 举报；别人的回应是社区的骨架
// 数据：GET /posts/{id}、PUT|DELETE /posts/{id}/interactions/{type}、comments、POST /reports

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Atmosphere } from '../components/Atmosphere'
import { Avatar } from '../components/Avatar'
import { ErrorState, LoadingLine } from '../components/Feedback'
import { useLogin } from '../components/LoginSheet'
import { ShareCardSheet } from '../components/ShareCard'
import { SceneHero } from '../components/SceneHero'
import { Sheet } from '../components/Sheet'
import { SparkBurst } from '../components/SparkBurst'
import { TopBar } from '../components/TopBar'
import { useToast } from '../components/Toast'
import { IconFlag, IconShare } from '../components/icons'
import {
  apiAddComment,
  apiComments,
  apiDeleteComment,
  apiInteract,
  apiPostDetail,
  apiReport,
} from '../lib/api'
import { copy, reportReasons } from '../lib/copy'
import { describeError } from '../lib/errors'
import { useEscape } from '../lib/hooks'
import { ApiError } from '../lib/http'
import { useResolvedTheme } from '../lib/theme'
import { formatRelative, formatShortDateTime } from '../lib/time'
import type { PostComment, PostDetail, ReportReason } from '../lib/types'

const ACTS = [
  { no: '01', title: '暗礁时刻', key: 'stageReef' },
  { no: '02', title: '松开船锚', key: 'stageAnchor' },
  { no: '03', title: '如今海岸', key: 'stageCoast' },
] as const

const SPARK_COLOR = ['rgba(191,220,211,0.92)', 'rgba(255,217,138,0.95)', 'rgba(224,164,106,0.92)']

interface InteractionState {
  count: number
  active: boolean
}

interface SparkState {
  type: number
  key: number
}

function typeText(post: PostDetail): string {
  return post.postType === 2 ? '漂流瓶' : '三幕'
}

export function StoryDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const theme = useResolvedTheme()
  const { toast } = useToast()
  const { open: openLogin } = useLogin()

  const [post, setPost] = useState<PostDetail | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'error' | 'forbidden'>('loading')
  const [errorText, setErrorText] = useState('')
  const [immersive, setImmersive] = useState(false)
  const [interactions, setInteractions] = useState<Record<number, InteractionState>>({})
  const [busyType, setBusyType] = useState(0)
  const [spark, setSpark] = useState<SparkState | null>(null)
  const [comments, setComments] = useState<PostComment[]>([])
  const [commentCursor, setCommentCursor] = useState<number | null>(null)
  const [commentHasMore, setCommentHasMore] = useState(false)
  const [commentLoading, setCommentLoading] = useState(true)
  const [commentText, setCommentText] = useState('')
  const [commentSending, setCommentSending] = useState(false)
  const [replyTo, setReplyTo] = useState<PostComment | null>(null)
  const [reportOpen, setReportOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [reason, setReason] = useState<ReportReason>('harassment')
  const [description, setDescription] = useState('')
  const [reportSending, setReportSending] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null)
  const commentInputRef = useRef<HTMLInputElement | null>(null)

  useEscape(immersive && !reportOpen, () => setImmersive(false))

  const load = useCallback(() => {
    if (!id) return
    setState('loading')
    apiPostDetail(id)
      .then((data) => {
        setPost(data)
        const map: Record<number, InteractionState> = {}
        const mine = new Set(data.myInteractions ?? [])
        map[1] = { count: data.waveCount, active: mine.has(1) }
        map[2] = { count: data.fireCount, active: mine.has(2) }
        map[3] = { count: -1, active: mine.has(3) }
        setInteractions(map)
        setState('ready')
      })
      .catch((error) => {
        if (error instanceof ApiError && error.isForbidden) {
          setState('forbidden')
          return
        }
        setErrorText(describeError(error))
        setState('error')
      })
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  const loadComments = useCallback(
    (cursor: number | null, append: boolean) => {
      if (!id) return
      setCommentLoading(true)
      apiComments(Number(id), { limit: 30, cursor })
        .then((data) => {
          setComments((prev) => (append ? [...prev, ...data.items] : data.items))
          setCommentCursor(data.nextCursor)
          setCommentHasMore(data.hasMore)
        })
        .catch(() => {
          /* 留言失败不挡正文 */
        })
        .finally(() => setCommentLoading(false))
    },
    [id],
  )

  useEffect(() => {
    if (state !== 'ready') return
    loadComments(null, false)
  }, [state, loadComments])

  const interactionOf = (type: number): InteractionState => interactions[type] ?? { count: type === 3 ? -1 : 0, active: false }

  const handleInteract = async (type: 1 | 2 | 3) => {
    if (!post || busyType !== 0) return
    const current = interactionOf(type)
    setBusyType(type)
    try {
      const result = await apiInteract(post.id, type, !current.active)
      setInteractions((prev) => ({
        ...prev,
        [type]: { count: result.count >= 0 ? result.count : -1, active: result.active },
      }))
      if (result.active) setSpark({ type, key: Date.now() })
    } catch (error) {
      // 木匣需要注册账号：就地开登录，登录成功后把这一下补上
      if (error instanceof ApiError && error.isForbidden && type === 3) {
        openLogin({ reason: '登录后才能收进木匣', onSuccess: () => void handleInteract(3) })
      } else {
        toast(describeError(error))
      }
    } finally {
      setBusyType(0)
    }
  }

  const submitComment = async (override?: string) => {
    if (!post || commentSending) return
    const text = (override ?? commentText).trim()
    if (text.length === 0) {
      toast('写一句再送出去也可以。')
      return
    }
    if (text.length > 300) {
      toast('一句话最多 300 字，慢慢说。')
      return
    }
    setCommentSending(true)
    try {
      const created = await apiAddComment(post.id, text, replyTo?.id ?? null)
      setComments((prev) => [
        ...prev,
        {
          ...created,
          isMine: true,
          parentId: replyTo?.id ?? null,
          parentAlias: replyTo?.userAlias ?? null,
        },
      ])
      setCommentText('')
      setReplyTo(null)
    } catch (error) {
      if (error instanceof ApiError && error.isForbidden) {
        // 游客不能留言：就地开登录，登录成功后把这句话自动送出去
        openLogin({ reason: '登录后才能留言。', onSuccess: () => void submitComment(text) })
      } else {
        toast(describeError(error, copy('error.comment', '这句没送到，等会儿再试')))
      }
    } finally {
      setCommentSending(false)
    }
  }

  const removeComment = async (commentId: number) => {
    if (!post) return
    try {
      await apiDeleteComment(post.id, commentId)
      setComments((prev) => prev.filter((comment) => comment.id !== commentId))
    } catch (error) {
      toast(describeError(error))
    } finally {
      setConfirmDelete(null)
    }
  }

  const submitReport = async () => {
    if (!post || reportSending) return
    setReportSending(true)
    try {
      await apiReport(1, post.id, reason, description.trim())
      setReportOpen(false)
      setDescription('')
      toast('已经告诉岛上了，会有人来看。')
    } catch (error) {
      toast(describeError(error))
    } finally {
      setReportSending(false)
    }
  }

  const title = post ? (post.postType === 2 ? '一只漂流瓶' : post.title ?? '未命名的故事') : '正在靠岸'
  const authorText = post?.isAnonymous ? '一位匿名岛民' : post?.authorAlias ?? '一位岛民'
  const reasons = useMemo(() => reportReasons(), [reportOpen])

  if (state === 'loading') {
    return (
      <main className="page page--immersive story-page">
        <Atmosphere />
        <TopBar back />
        <div className="story-loading">
          <LoadingLine text="正在打开这一页…" />
        </div>
      </main>
    )
  }

  if (state === 'forbidden') {
    return (
      <main className="page page--immersive story-page">
        <Atmosphere />
        <TopBar back />
        <div className="story-loading">
          <div className="story-blocked card">
            <p className="story-blocked__text">这篇内容你看不到了。</p>
            <button type="button" className="btn btn-ghost" onClick={() => navigate('/fire')}>
              回篝火坐一会儿
            </button>
          </div>
        </div>
      </main>
    )
  }

  if (state === 'error' || !post) {
    return (
      <main className="page page--immersive story-page">
        <Atmosphere />
        <TopBar back />
        <div className="story-loading">
          <ErrorState text={errorText} onRetry={load} />
        </div>
      </main>
    )
  }

  const isStory = post.postType === 1
  const acts = ACTS.map((act) => ({ ...act, text: (post[act.key] ?? '').trim() })).filter((act) => act.text.length > 0)

  return (
    <main className={`page page--immersive story-page ${immersive ? 'is-immersive' : ''}`}>
      <Atmosphere variant={immersive ? 'quiet' : 'default'} />
      <TopBar back overlay={!immersive && theme === 'night'} />
      <SceneHero
        scene="story"
        height="story"
        label={post.postNo}
        title={title}
        subtitle={`${typeText(post)} · ${authorText}`}
        immersive={immersive}
        actions={
          <>
            <button
              type="button"
              className="pill story-hero__pill"
              onClick={() => setImmersive((value) => !value)}
              aria-pressed={immersive}
            >
              {immersive ? '退出' : '沉浸'}
            </button>
            {!immersive ? (
              <>
                <button type="button" className="pill story-hero__pill" onClick={() => setShareOpen(true)}>
                  <IconShare size={13} />
                  分享
                </button>
                <button type="button" className="pill story-hero__pill" onClick={() => setReportOpen(true)}>
                  <IconFlag size={13} />
                  举报
                </button>
              </>
            ) : null}
          </>
        }
      />

      <article className="story-shell shell">
        {!immersive ? (
          <div className="story-meta glass">
            <div className="story-meta__left">
              <span className="story-meta__type mono">{typeText(post)}</span>
              {post.tags.map((tag) => (
                <span key={tag.id} className="tag">
                  {tag.name}
                </span>
              ))}
            </div>
            <div className="story-meta__right">
              <span className="story-meta__alias">
                {!post.isAnonymous ? (
                  <Avatar size="xs" src={post.authorAvatarUrl} name={authorText} />
                ) : null}
                <span>{authorText}</span>
              </span>
              <span className="story-meta__dot" aria-hidden="true" />
              <span className="story-meta__time">{formatRelative(post.publishedAt)}</span>
            </div>
          </div>
        ) : null}

        <div className="story-body">
          {isStory ? (
            <>
              <div className="story-divider">
                <span className="story-divider__line" aria-hidden="true" />
                <span className="story-divider__label label">三 幕</span>
                <span className="story-divider__line" aria-hidden="true" />
              </div>
              {acts.map((act) => (
                <section key={act.no} className="act">
                  <div className="act__head">
                    <span className="act__no mono">{act.no}</span>
                    <h2 className="act__title">{act.title}</h2>
                  </div>
                  <p className="act__text">{act.text}</p>
                </section>
              ))}
              {post.quote ? (
                <blockquote className="story-quote">
                  <span className="story-quote__label label">留 在 这 里 的 一 句 话</span>
                  <p className="story-quote__text pixel">{post.quote}</p>
                </blockquote>
              ) : null}
              <p className="story-sign">写于 {authorText}</p>
            </>
          ) : (
            <div className="story-bottle">
              <span className="story-bottle__label label">漂流瓶</span>
              <p className="story-bottle__text">{post.content ?? post.excerpt ?? ''}</p>
              <p className="story-sign">写于 {authorText}</p>
            </div>
          )}
        </div>

        {!immersive ? (
          post.isMine ? (
            <p className="story-own-note">这是你自己的故事，别人的浪花会出现在回声里。</p>
          ) : (
            <div className="story-actions glass-strong">
              {[1, 2, 3].map((type) => {
                const current = interactionOf(type)
                const glyph = type === 1 ? '〜' : type === 2 ? '火' : '匣'
                const label = type === 1 ? '激起浪花' : type === 2 ? '为 TA 添柴' : '收进木匣'
                return (
                  <button
                    key={type}
                    type="button"
                    className={`story-action ${current.active ? 'is-active' : ''}`}
                    disabled={busyType !== 0}
                    onClick={() => void handleInteract(type as 1 | 2 | 3)}
                  >
                    <span className="story-action__glyph" aria-hidden="true">
                      {glyph}
                    </span>
                    <span className="story-action__label">{label}</span>
                    {current.count >= 0 ? <span className="story-action__count mono">{current.count}</span> : null}
                    {spark && spark.type === type ? <SparkBurst color={SPARK_COLOR[type - 1]} burstKey={spark.key} /> : null}
                  </button>
                )
              })}
            </div>
          )
        ) : null}

        <section className="comments" aria-labelledby="comments-title">
          <div className="comments__head">
            <h2 id="comments-title" className="comments__title">
              留言 <span className="mono comments__count">· {comments.length}</span>
            </h2>
            <p className="comments__hint label">不盖楼 · 不点赞</p>
          </div>

          {commentLoading && comments.length === 0 ? <LoadingLine text="正在听有没有人说话…" /> : null}

          {!commentLoading && comments.length === 0 ? (
            <p className="comments__empty">{copy('empty.comments', '还没有人说话。说一句也可以。')}</p>
          ) : null}

          {comments.length > 0 ? (
            <ul className="comment-list">
              {comments.map((comment) => (
                <li key={comment.id} className="comment">
                  <div className="comment__head">
                    <span className="comment__alias-row">
                      <Avatar size="xs" src={comment.avatarUrl} name={comment.userAlias} />
                      <span className="comment__alias">{comment.userAlias}</span>
                    </span>
                    <span className="comment__time mono">{formatShortDateTime(comment.createdAt)}</span>
                    {!comment.isMine || replyTo?.id !== comment.id ? (
                      <button type="button" className="comment__action" onClick={() => {
                        setReplyTo(comment)
                        commentInputRef.current?.focus()
                      }}>
                        回复
                      </button>
                    ) : null}
                    {comment.isMine ? (
                      confirmDelete === comment.id ? (
                        <span className="comment__confirm">
                          <button type="button" className="comment__action" onClick={() => void removeComment(comment.id)}>
                            确认删除
                          </button>
                          <button type="button" className="comment__action" onClick={() => setConfirmDelete(null)}>
                            算了
                          </button>
                        </span>
                      ) : (
                        <button type="button" className="comment__action" onClick={() => setConfirmDelete(comment.id)}>
                          删除
                        </button>
                      )
                    ) : null}
                  </div>
                  <p className={`comment__text ${comment.parentId ? 'comment__text--reply' : ''}`}>
                    {comment.parentAlias ? <span className="comment__reply-to mono">回复 @{comment.parentAlias}：</span> : null}
                    {comment.content}
                  </p>
                </li>
              ))}
            </ul>
          ) : null}

          {commentHasMore ? (
            <button
              type="button"
              className="btn-text comments__more"
              onClick={() => loadComments(commentCursor, true)}
              disabled={commentLoading}
            >
              看更早的留言
            </button>
          ) : null}

          <div className="comment-compose">
            {replyTo ? (
              <div className="comment-compose__reply">
                <span>
                  回复 <em>@{replyTo.userAlias}</em>
                </span>
                <button type="button" className="comment__action" onClick={() => setReplyTo(null)}>
                  取消
                </button>
              </div>
            ) : null}
            <input
              ref={commentInputRef}
              className="comment-compose__input"
              value={commentText}
              maxLength={300}
              placeholder={replyTo ? `回复 @${replyTo.userAlias}…` : '说一句，不盖楼'}
              onChange={(event) => setCommentText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.nativeEvent.isComposing) void submitComment()
              }}
            />
            <button
              type="button"
              className="btn btn-primary comment-compose__send"
              disabled={commentSending || commentText.trim().length === 0}
              onClick={() => void submitComment()}
            >
              {commentSending ? '…' : '说'}
            </button>
          </div>
        </section>

        <p className="story-tail">
          <span className="mono">ISLAND · {post.postNo}</span>
        </p>
      </article>

      {immersive ? (
        <button type="button" className="story-exit" onClick={() => setImmersive(false)}>
          退出沉浸
        </button>
      ) : null}

      {post ? (
        <ShareCardSheet post={post} open={shareOpen} onClose={() => setShareOpen(false)} />
      ) : null}

      <Sheet
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="把这件事告诉岛上"
        subtitle="不会告诉别人是你说的。"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setReportOpen(false)}>
              先不说了
            </button>
            <button type="button" className="btn btn-primary" disabled={reportSending} onClick={() => void submitReport()}>
              {reportSending ? '正在告诉岛上…' : '告诉岛上'}
            </button>
          </>
        }
      >
        <div className="report-reasons" role="radiogroup" aria-label="举报原因">
          {reasons.map((item) => (
            <button
              key={item.code}
              type="button"
              role="radio"
              aria-checked={reason === item.code}
              className={`report-reason ${reason === item.code ? 'is-active' : ''}`}
              onClick={() => setReason(item.code as ReportReason)}
            >
              <span className="report-reason__dot" aria-hidden="true" />
              {item.label}
            </button>
          ))}
        </div>
        <textarea
          className="report-textarea"
          rows={3}
          maxLength={300}
          placeholder="想补充的话（可以不写）"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </Sheet>
    </main>
  )
}
