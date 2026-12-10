// 模块：页面 · 岛民资料（Profile）
// 职责：看一个人的资料、头像、受隐私控制的相册与公开故事；关注/递灯/私聊（需注册）
// 数据：GET /users/{userNo}、GET /users/{userNo}/posts、POST/DELETE /users/{userNo}/follow、POST /messages/conversations

import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Atmosphere } from '../components/Atmosphere'
import { AlbumGallery } from '../components/AlbumGallery'
import { Avatar } from '../components/Avatar'
import { EmptyState, ErrorState, LoadingLine } from '../components/Feedback'
import { useLogin } from '../components/LoginSheet'
import { Magnetic } from '../components/Magnetic'
import { TopBar } from '../components/TopBar'
import { useToast } from '../components/Toast'
import { IconArrow, IconSend } from '../components/icons'
import {
  apiFollow,
  apiOpenConversation,
  apiSendPenLight,
  apiUnfollow,
  apiUserPhotos,
  apiUserPosts,
  apiUserProfile,
} from '../lib/api'
import { describeError } from '../lib/errors'
import { useSession } from '../lib/hooks'
import { ApiError } from '../lib/http'
import { formatMonthDay, formatRelative } from '../lib/time'
import type { ProfilePostItem, UserPhoto, UserProfileView } from '../lib/types'

export function Profile() {
  const { userNo = '' } = useParams()
  const navigate = useNavigate()
  const { toast } = useToast()
  const session = useSession()
  const { open: openLogin } = useLogin()
  const [profile, setProfile] = useState<UserProfileView | null>(null)
  const [posts, setPosts] = useState<ProfilePostItem[]>([])
  const [photos, setPhotos] = useState<UserPhoto[]>([])
  const [albumVisible, setAlbumVisible] = useState(false)
  const [state, setState] = useState<'loading' | 'ready' | 'error' | 'missing'>('loading')
  const [errorText, setErrorText] = useState('')
  const [busy, setBusy] = useState<'follow' | 'message' | 'pen' | null>(null)

  const load = useCallback(() => {
    setState('loading')
    Promise.all([apiUserProfile(userNo), apiUserPosts(userNo), apiUserPhotos(userNo)])
      .then(([profileData, postData, photoData]) => {
        setProfile(profileData)
        setPosts(postData.items)
        setPhotos(photoData.photos)
        setAlbumVisible(photoData.visible)
        setState('ready')
      })
      .catch((error) => {
        if (error instanceof ApiError && error.isNotFound) {
          setState('missing')
          return
        }
        setErrorText(describeError(error))
        setState('error')
      })
  }, [userNo])

  useEffect(() => {
    load()
  }, [load])

  const toggleFollow = async () => {
    if (!profile || busy) return
    if (!session.registered) {
      openLogin({ reason: '登录后才能关注', onSuccess: () => void toggleFollow() })
      return
    }
    setBusy('follow')
    try {
      const result = profile.isFollowing ? await apiUnfollow(profile.userNo) : await apiFollow(profile.userNo)
      setProfile({
        ...profile,
        isFollowing: result.following,
        followerCount: result.followerCount,
        followingCount: result.followingCount,
      })
      toast(result.following ? '开始关注 TA 了。' : '已经取消关注。')
    } catch (error) {
      if (error instanceof ApiError && error.isForbidden) {
        openLogin({ reason: '登录后才能关注', onSuccess: () => void toggleFollow() })
      } else {
        toast(describeError(error))
      }
    } finally {
      setBusy(null)
    }
  }

  const sendLight = async () => {
    if (!profile || busy) return
    if (!session.registered) {
      openLogin({ reason: '登录后才能递灯', onSuccess: () => void sendLight() })
      return
    }
    setBusy('pen')
    try {
      const result = await apiSendPenLight(profile.userNo)
      toast(result.status === 'matched' ? '你们互相递了灯，已经是笔友了。' : '灯递出去了，等 TA 接。')
    } catch (error) {
      if (error instanceof ApiError && error.isForbidden) {
        openLogin({ reason: '登录后才能递灯', onSuccess: () => void sendLight() })
      } else {
        toast(describeError(error))
      }
    } finally {
      setBusy(null)
    }
  }

  const startMessage = async () => {
    if (!profile || busy) return
    if (!session.registered) {
      openLogin({ reason: '登录后才能私聊', onSuccess: () => void startMessage() })
      return
    }
    setBusy('message')
    try {
      const conversation = await apiOpenConversation(profile.userNo)
      navigate(`/messages?c=${conversation.id}`)
    } catch (error) {
      if (error instanceof ApiError && error.isForbidden) {
        openLogin({ reason: '登录后才能私聊', onSuccess: () => void startMessage() })
      } else {
        toast(describeError(error))
      }
    } finally {
      setBusy(null)
    }
  }

  if (state === 'missing') {
    return (
      <main className="page profile-page">
        <Atmosphere />
        <TopBar back backTo="/" label="岛上的人" />
        <div className="page-shell shell">
          <EmptyState text="岛上没有这个人。" hint="可能是岛号写错了，或者 TA 已经离开。" />
        </div>
      </main>
    )
  }

  return (
    <main className="page profile-page">
      <Atmosphere />
      <TopBar back backTo="/" label="岛上的人" />

      <div className="page-shell shell">
        {state === 'loading' ? <LoadingLine text="正在看这座岛…" /> : null}
        {state === 'error' ? <ErrorState text={errorText} onRetry={load} /> : null}

        {state === 'ready' && profile ? (
          <>
            <header className="profile-head">
              <div className="profile-head__main">
                <p className="label">ISLANDER · 岛民资料</p>
                <div className="profile-head__avatar">
                  <Avatar size="xl" src={profile.avatarUrl} name={profile.nickname} />
                </div>
                <h1 className="profile-head__name t-display">{profile.nickname}</h1>
                <p className="profile-head__meta mono">
                  {profile.userNo}
                  {profile.createdAt ? ` · 上岛于 ${formatMonthDay(profile.createdAt)}` : ''}
                </p>
                {profile.bio ? <p className="profile-head__bio">{profile.bio}</p> : null}
              </div>
              <div className="profile-head__actions">
                {profile.isSelf ? (
                  <Link to="/mine" className="btn btn-ghost">
                    去我的岛
                    <IconArrow size={14} />
                  </Link>
                ) : (
                  <>
                    <Magnetic strength={8}>
                      <button
                        type="button"
                        className={`btn ${profile.isFollowing ? 'btn-ghost' : 'btn-primary'}`}
                        disabled={busy === 'follow'}
                        onClick={() => void toggleFollow()}
                      >
                        {busy === 'follow' ? '…' : profile.isFollowing ? '已关注' : '关注'}
                      </button>
                    </Magnetic>
                    <button type="button" className="btn btn-ghost" disabled={busy === 'message'} onClick={() => void startMessage()}>
                      <IconSend size={14} />
                      私聊
                    </button>
                    <button type="button" className="btn btn-ghost" disabled={busy === 'pen'} onClick={() => void sendLight()}>
                      {busy === 'pen' ? '…' : '递灯 · 做笔友'}
                    </button>
                  </>
                )}
              </div>
            </header>

            {profile.profileVisible ? (
              <div className="profile-stats">
                <div>
                  <span className="mono">{profile.postCount}</span>
                  <em>篇公开故事</em>
                </div>
                <div>
                  <span className="mono">{profile.followerCount}</span>
                  <em>关注者</em>
                </div>
                <div>
                  <span className="mono">{profile.followingCount}</span>
                  <em>关注中</em>
                </div>
              </div>
            ) : (
              <div className="profile-hidden-note">
                <strong>TA 把岛收起来了。</strong>
                <span>资料和相册只留给 TA 自己；写下的故事、私信都还在，照常可以读、可以说话。</span>
              </div>
            )}

            {profile.profileVisible ? (
              <section className="profile-album" aria-label="相册">
                <div className="profile-album__head">
                  <p>TA 的相册 · {photos.length} 张</p>
                  {profile.isSelf ? <Link to="/mine">去我的岛管理</Link> : null}
                </div>
                {albumVisible ? (
                  <AlbumGallery
                    photos={photos}
                    emptyText={profile.isSelf ? '相册还空着，去我的岛放一张。' : '相册还空着。'}
                  />
                ) : (
                  <p className="profile-album-private">TA 把相册收起来了，只给自己看。</p>
                )}
              </section>
            ) : null}

            <section className="profile-posts" aria-label="公开故事">
              <p className="profile-posts__title label">TA 放上篝火的故事</p>
              {posts.length === 0 ? (
                <EmptyState text="还没有公开的故事。" hint="TA 可能还在等一个合适的时候。" />
              ) : (
                <ul className="profile-rows">
                  {posts.map((post) => (
                    <li key={post.id}>
                      <Link to={`/fire/${post.id}`} className="profile-row">
                        <span className="profile-row__no mono">{post.postNo}</span>
                        <span className="profile-row__body">
                          <span className="profile-row__title">{post.title ?? '一段没有命名的故事'}</span>
                          {post.excerpt ? <span className="profile-row__excerpt">{post.excerpt}</span> : null}
                          <span className="profile-row__meta mono">
                            {post.postType === 2 ? '漂流瓶' : '三幕'} · {formatRelative(post.publishedAt)}
                          </span>
                        </span>
                        <span className="profile-row__go" aria-hidden="true">
                          <IconArrow size={14} />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        ) : null}
      </div>
    </main>
  )
}
