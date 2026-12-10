// 模块：页面 · 找岛民（People）
// 职责：按岛号或昵称找人：看资料、关注/取消关注、发起私聊；需注册才能关注/私聊
// 数据：GET /users/search?q=、POST/DELETE /users/{userNo}/follow、POST /messages/conversations

import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Atmosphere } from '../components/Atmosphere'
import { Avatar } from '../components/Avatar'
import { EmptyState, ErrorState, LoadingLine } from '../components/Feedback'
import { useLogin } from '../components/LoginSheet'
import { PageHead } from '../components/PageHead'
import { TopBar } from '../components/TopBar'
import { useToast } from '../components/Toast'
import { IconArrow, IconMessage } from '../components/icons'
import { apiFollow, apiOpenConversation, apiSearchUsers, apiUnfollow } from '../lib/api'
import { describeError } from '../lib/errors'
import { useSession } from '../lib/hooks'
import { ApiError } from '../lib/http'
import type { UserBrief } from '../lib/types'

export function People() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const session = useSession()
  const { open: openLogin } = useLogin()
  const [q, setQ] = useState('')
  const [results, setResults] = useState<UserBrief[]>([])
  const [state, setState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const [errorText, setErrorText] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const requestRef = useRef(0)
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    window.setTimeout(() => inputRef.current?.focus(), 400)
  }, [])

  const search = useCallback((keyword: string) => {
    const text = keyword.trim()
    if (text.length === 0) {
      setResults([])
      setState('idle')
      return
    }
    const requestId = (requestRef.current += 1)
    setState('loading')
    apiSearchUsers(text)
      .then((data) => {
        if (requestId !== requestRef.current) return
        setResults(data.items)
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

  const toggleFollow = async (person: UserBrief) => {
    if (!session.registered) {
      openLogin({ reason: '登录后才能关注', onSuccess: () => void toggleFollow(person) })
      return
    }
    setBusy(person.userNo)
    try {
      const result = person.isFollowing ? await apiUnfollow(person.userNo) : await apiFollow(person.userNo)
      setResults((prev) =>
        prev.map((item) =>
          item.userNo === person.userNo
            ? { ...item, isFollowing: result.following, followerCount: result.followerCount }
            : item,
        ),
      )
      toast(result.following ? `关注 ${person.nickname} 了。` : '已经取消关注。')
    } catch (error) {
      if (error instanceof ApiError && error.isForbidden) {
        openLogin({ reason: '登录后才能关注', onSuccess: () => void toggleFollow(person) })
      } else {
        toast(describeError(error))
      }
    } finally {
      setBusy(null)
    }
  }

  const startMessage = async (person: UserBrief) => {
    if (!session.registered) {
      openLogin({ reason: '登录后才能私聊', onSuccess: () => void startMessage(person) })
      return
    }
    setBusy(person.userNo)
    try {
      const conversation = await apiOpenConversation(person.userNo)
      navigate(`/messages?c=${conversation.id}`)
    } catch (error) {
      if (error instanceof ApiError && error.isForbidden) {
        openLogin({ reason: '登录后才能私聊', onSuccess: () => void startMessage(person) })
      } else {
        toast(describeError(error))
      }
    } finally {
      setBusy(null)
    }
  }

  return (
    <main className="page people-page">
      <Atmosphere />
      <TopBar back backTo="/" label="找岛民" />

      <div className="page-shell shell">
        <PageHead
          kicker="PEOPLE · 岛上的人"
          title="找岛民"
          subtitle="输入岛号（ISL-000123）或昵称，找到一个人。可以关注、可以私聊；岛号在你的个人中心里，点一下就能复制。"
        />

        <div className="people-search">
          <span className="people-search__prompt mono">/</span>
          <input
            ref={inputRef}
            className="people-search__input"
            value={q}
            maxLength={50}
            placeholder="岛号或昵称，比如 ISL-000010 / 12345678"
            onChange={(event) => setQ(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) void search(q)
            }}
          />
          {q ? (
            <button type="button" className="people-search__clear mono" onClick={() => setQ('')}>
              清空
            </button>
          ) : null}
        </div>

        {state === 'loading' ? <LoadingLine text="正在岛上找人…" /> : null}
        {state === 'error' ? <ErrorState text={errorText} onRetry={() => search(q)} /> : null}
        {state === 'idle' ? (
          <div className="people-tips">
            <p className="t-kai">岛上没有搜索框的时候，大家靠岛号认识。</p>
            <p className="mono">找不到人的话，去个人中心复制自己的岛号，发给想认识的人。</p>
          </div>
        ) : null}
        {state === 'ready' && results.length === 0 ? (
          <EmptyState text="没有找到这个人。" hint="试试完整岛号，或者昵称里的两个字。" />
        ) : null}

        {state === 'ready' && results.length > 0 ? (
          <ul className="people-list">
            {results.map((person) => (
              <li key={person.userNo} className="people-row">
                <Link to={`/u/${person.userNo}`} className="people-row__main">
                  <Avatar size="md" src={person.avatarUrl} name={person.nickname} />
                  <span className="people-row__body">
                    <span className="people-row__name">
                      {person.nickname}
                      {person.isSelf ? <em className="people-row__self mono">你</em> : null}
                    </span>
                    <span className="people-row__meta mono">
                      {person.userNo} · 故事 {person.postCount} · 关注者 {person.followerCount}
                    </span>
                    {person.bio ? <span className="people-row__bio">{person.bio}</span> : null}
                  </span>
                  <IconArrow size={14} />
                </Link>
                {person.isSelf ? (
                  <Link to="/mine" className="people-row__action">
                    我的岛
                  </Link>
                ) : (
                  <div className="people-row__actions">
                    <button
                      type="button"
                      className={`people-row__action ${person.isFollowing ? 'is-following' : ''}`}
                      disabled={busy === person.userNo}
                      onClick={() => void toggleFollow(person)}
                    >
                      {person.isFollowing ? '已关注' : '关注'}
                    </button>
                    <button
                      type="button"
                      className="people-row__action people-row__action--primary"
                      disabled={busy === person.userNo}
                      onClick={() => void startMessage(person)}
                    >
                      <IconMessage size={13} />
                      私聊
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </main>
  )
}
