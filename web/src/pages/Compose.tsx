// 模块：页面 · 写一段（Compose）
// 职责：三幕故事 / 漂流瓶 两种投稿：标题、三幕、金句、标签、匿名；可存草稿、提交审核、继续编辑
// 数据：POST /posts、POST /posts/{id}（更新）、POST /posts/{id}/submit、GET /posts/{id}、GET /tags

import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Atmosphere } from '../components/Atmosphere'
import { useLogin } from '../components/LoginSheet'
import { PageHead } from '../components/PageHead'
import { Tabs } from '../components/Tabs'
import { TopBar } from '../components/TopBar'
import { useToast } from '../components/Toast'
import { apiCreatePost, apiMyPosts, apiPostDetail, apiSubmitPost, apiTags, apiUpdatePost } from '../lib/api'
import { describeError } from '../lib/errors'
import { useSession } from '../lib/hooks'
import type { PostType, PostWritePayload, Tag } from '../lib/types'

const ACTS = [
  { key: 'stageReef', no: '01', title: '暗礁时刻', placeholder: '那时发生了什么？' },
  { key: 'stageAnchor', no: '02', title: '松开船锚', placeholder: '后来你怎么松了一点？' },
  { key: 'stageCoast', no: '03', title: '如今海岸', placeholder: '现在回头看，是什么样子？' },
] as const

type ActKey = (typeof ACTS)[number]['key']
type StageText = Record<ActKey, string>

const EMPTY_STAGES: StageText = { stageReef: '', stageAnchor: '', stageCoast: '' }

const statusWord: Record<number, string> = { 0: '草稿', 1: '待审', 2: '已发布', 3: '未通过', 4: '已下架' }

export function Compose() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const session = useSession()
  const { open: openLogin } = useLogin()
  const { id } = useParams()
  const editingId = id ? Number(id) : null

  const [postType, setPostType] = useState<PostType>(1)
  const [title, setTitle] = useState('')
  const [stages, setStages] = useState<StageText>(EMPTY_STAGES)
  const [bottle, setBottle] = useState('')
  const [quote, setQuote] = useState('')
  const [anonymous, setAnonymous] = useState(true)
  const [tags, setTags] = useState<Tag[]>([])
  const [tagIds, setTagIds] = useState<number[]>([])
  const [busy, setBusy] = useState<'draft' | 'submit' | null>(null)
  const [loading, setLoading] = useState(Boolean(editingId))
  const [status, setStatus] = useState<number>(0)
  const firstFieldRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    let alive = true
    apiTags()
      .then((data) => {
        if (alive) setTags(data.items)
      })
      .catch(() => {
        /* 标签不是关键路径 */
      })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    if (!editingId) {
      window.setTimeout(() => firstFieldRef.current?.focus(), 400)
      return
    }
    let alive = true
    Promise.all([apiPostDetail(editingId), apiMyPosts({ limit: 50 })])
      .then(([detail, mine]) => {
        if (!alive) return
        const own = mine.items.find((item) => item.id === editingId)
        if (!detail.isMine || !own || (own.status !== 0 && own.status !== 3)) {
          toast('这篇现在不能改，回我的岛看看。')
          navigate('/mine', { replace: true })
          return
        }
        setPostType(detail.postType)
        setTitle(detail.title ?? '')
        setStages({
          stageReef: detail.stageReef ?? '',
          stageAnchor: detail.stageAnchor ?? '',
          stageCoast: detail.stageCoast ?? '',
        })
        setBottle(detail.content ?? '')
        setQuote(detail.quote ?? '')
        setAnonymous(detail.isAnonymous)
        setTagIds(detail.tags.map((tag) => tag.id))
        setStatus(own.status)
      })
      .catch((error) => {
        toast(describeError(error, '这篇暂时打不开，等会儿再试。'))
        navigate('/mine', { replace: true })
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [editingId, navigate, toast])

  const storyReady = title.trim().length > 0 && ACTS.every((act) => stages[act.key].trim().length > 0)
  const hasAnything =
    postType === 1
      ? title.trim().length > 0 || ACTS.some((act) => stages[act.key].trim().length > 0)
      : bottle.trim().length > 0
  const bottleReady = bottle.trim().length > 0
  const ready = postType === 1 ? storyReady : bottleReady
  const wordCount = (postType === 1 ? Object.values(stages).join('') : bottle).replace(/\s/g, '').length

  const toggleTag = (tagId: number) => {
    setTagIds((prev) => {
      if (prev.includes(tagId)) return prev.filter((item) => item !== tagId)
      if (prev.length >= 3) {
        toast('最多带三个标签上岛')
        return prev
      }
      return [...prev, tagId]
    })
  }

  const payload = (submit: boolean): PostWritePayload =>
    postType === 1
      ? {
          postType: 1,
          title: title.trim(),
          stageReef: stages.stageReef.trim(),
          stageAnchor: stages.stageAnchor.trim(),
          stageCoast: stages.stageCoast.trim(),
          quote: quote.trim(),
          isAnonymous: anonymous,
          tagIds,
          submit,
        }
      : {
          postType: 2,
          content: bottle.trim(),
          quote: quote.trim(),
          isAnonymous: anonymous,
          tagIds,
          submit,
        }

  const save = async (submit: boolean) => {
    if (busy) return
    if (submit && !ready) {
      toast('还有几格空着，不着急，慢慢补。')
      return
    }
    if (!submit && !hasAnything) {
      toast('先写一点点，再存起来。')
      return
    }
    setBusy(submit ? 'submit' : 'draft')
    try {
      if (editingId) {
        await apiUpdatePost(editingId, payload(false))
        if (submit) {
          const result = await apiSubmitPost(editingId)
          toast(result.status === 1 ? '已经放上篝火了，岛上会先看一遍。' : '已经放上篝火了。')
        } else {
          toast('改好了，还是先收着。')
        }
      } else {
        const result = await apiCreatePost(payload(submit))
        if (submit) {
          toast(result.status === 1 ? '已经放上篝火了，岛上会先看一遍。' : '已经放上篝火了。')
        } else {
          toast('先替你收进抽屉了。')
        }
      }
      navigate('/mine')
    } catch (error) {
      toast(describeError(error))
    } finally {
      setBusy(null)
    }
  }

  return (
    <main className="page compose-page">
      <Atmosphere variant="warm" />
      <TopBar back backTo="/mine" label={editingId ? '继续写' : '写一段'} />

      <div className="page-shell shell">
        <PageHead
          kicker="WRITE · 一段真的"
          title={editingId ? '把这段写完' : '说一件真事'}
          subtitle="三段就好，不用写全。标题和三幕都填上，就可以放上篝火；漂流瓶只要一段话。"
          actions={
            <Tabs
              ariaLabel="内容类型"
              value={postType === 1 ? 'story' : 'bottle'}
              onChange={(value) => setPostType(value === 'story' ? 1 : 2)}
              items={[
                { value: 'story', label: '三幕故事' },
                { value: 'bottle', label: '漂流瓶' },
              ]}
            />
          }
        />

        <div className={`compose-letter ${loading ? 'is-loading' : ''}`}>
          {editingId ? <p className="compose-status label">当前状态 · {statusWord[status] ?? '草稿'}</p> : null}

          {postType === 1 ? (
            <>
              <label className="compose-field compose-field--title">
                <span className="compose-field__label label">给它一句名字</span>
                <input
                  ref={firstFieldRef}
                  className="compose-title-input"
                  value={title}
                  maxLength={128}
                  placeholder="比如：那年冬天，我把准考证折成了船"
                  onChange={(event) => setTitle(event.target.value)}
                />
                <span className="field-count">{title.length} / 128</span>
              </label>

              <div className="compose-acts">
                {ACTS.map((act) => (
                  <label key={act.key} className="compose-act">
                    <span className="compose-act__head">
                      <span className="compose-act__no mono">{act.no}</span>
                      <span className="compose-act__title">{act.title}</span>
                      <span className="field-count">{stages[act.key].length}</span>
                    </span>
                    <textarea
                      className="compose-textarea"
                      rows={4}
                      value={stages[act.key]}
                      placeholder={act.placeholder}
                      onChange={(event) => setStages((prev) => ({ ...prev, [act.key]: event.target.value }))}
                    />
                  </label>
                ))}
              </div>
            </>
          ) : (
            <label className="compose-field">
              <span className="compose-field__label label">漂流瓶里的一句话</span>
              <textarea
                className="compose-textarea compose-textarea--bottle"
                rows={8}
                value={bottle}
                placeholder="不用写长。今天是什么样子，就写什么样子。"
                onChange={(event) => setBottle(event.target.value)}
              />
              <span className="field-count">{bottle.length}</span>
            </label>
          )}

          <label className="compose-field compose-field--quote">
            <span className="compose-field__label label">留一句话（可以不写）</span>
            <input
              className="compose-quote-input"
              value={quote}
              maxLength={45}
              placeholder="不超过 45 字，会放在故事末尾"
              onChange={(event) => setQuote(event.target.value)}
            />
            <span className="field-count">{quote.length} / 45</span>
          </label>

          <div className="compose-field">
            <span className="compose-field__label label">带几个标签（最多 3 个）</span>
            <div className="chips">
              {tags.map((tag) => (
                <button
                  key={tag.id}
                  type="button"
                  className="chip-toggle"
                  aria-pressed={tagIds.includes(tag.id)}
                  onClick={() => toggleTag(tag.id)}
                >
                  {tag.name}
                </button>
              ))}
            </div>
          </div>

          <div className="compose-anonymous">
            <label className="switch">
              <input type="checkbox" checked={anonymous} onChange={(event) => setAnonymous(event.target.checked)} />
              <span className="switch__track" aria-hidden="true" />
              <span className="compose-anonymous__text">
                匿名发表
                <em>只显示「一位岛民」</em>
              </span>
            </label>
          </div>
        </div>

        <div className="compose-hint">
          {session.registered ? (
            <p className="mono">写下来的东西会留在你的岛上。</p>
          ) : (
            <p>
              游客也能写，但注册后内容才真的落款。
              <button type="button" className="compose-hint__login" onClick={() => openLogin()}>
                登录 / 注册
              </button>
            </p>
          )}
          <p className="mono compose-hint__count">{wordCount} 字</p>
        </div>
      </div>

      <div className="compose-actions glass-strong">
        <p className="compose-actions__hint mono">草稿只有自己看得见</p>
        <button type="button" className="btn btn-ghost" disabled={busy !== null} onClick={() => void save(false)}>
          {busy === 'draft' ? '正在收起来…' : editingId ? '保存草稿' : '先存成草稿'}
        </button>
        <button type="button" className="btn btn-primary" disabled={busy !== null || !ready} onClick={() => void save(true)}>
          {busy === 'submit' ? '正在放上去…' : '放到篝火边'}
        </button>
      </div>
    </main>
  )
}

