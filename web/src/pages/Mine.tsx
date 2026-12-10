// 模块：页面 · 我的岛（Mine）
// 职责：换头像、编辑资料、两档隐私、相册上传删除；我的故事（草稿/待审/已发布/未通过 + 驳回原因）、木匣、拾贝；提交草稿、改草稿、下架
// 数据：GET /posts/mine、GET /posts/collected、GET /glimmers、POST /posts/{id}/submit、DELETE /posts/{id}

import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Atmosphere } from '../components/Atmosphere'
import { AlbumGallery } from '../components/AlbumGallery'
import { Avatar } from '../components/Avatar'
import { EmptyState, ErrorState, LoadingLine, SkeletonCard } from '../components/Feedback'
import { useLogin } from '../components/LoginSheet'
import { LoginGate } from '../components/LoginGate'
import { Magnetic } from '../components/Magnetic'
import { PageHead } from '../components/PageHead'
import { Sheet } from '../components/Sheet'
import { Tabs } from '../components/Tabs'
import { TopBar } from '../components/TopBar'
import { useToast } from '../components/Toast'
import { IconArrow } from '../components/icons'
import {
  apiCollected,
  apiDeleteAvatar,
  apiDeleteGlimmer,
  apiDeletePhoto,
  apiDeletePost,
  apiFollowers,
  apiFollowing,
  apiGlimmers,
  apiMyPosts,
  apiSubmitPost,
  apiUpdatePrivacy,
  apiUpdateProfile,
  apiUploadAvatar,
  apiUploadPhoto,
  apiUserPhotos,
} from '../lib/api'
import { capsuleOf } from '../lib/capsules'
import { copy } from '../lib/copy'
import { describeError } from '../lib/errors'
import { useSession } from '../lib/hooks'
import { cropSquareAvatar, resizeImageFile } from '../lib/image'
import { clearSession, refreshProfile } from '../lib/session'
import { ApiError } from '../lib/http'
import { formatRelative } from '../lib/time'
import type { Glimmer, MyPost, PostFeedItem, UserBrief, UserPhoto } from '../lib/types'

type Tab = 'stories' | 'box' | 'glimmers' | 'album' | 'relations'

const STATUS_WORD: Record<number, string> = { 0: '草稿', 1: '待审', 2: '已发布', 3: '未通过', 4: '已下架' }

function readableTitle(item: { title: string | null; excerpt: string | null }): string {
  if (item.title && item.title.trim().length > 0) return item.title
  const text = (item.excerpt ?? '').trim()
  return text.length > 0 ? `${text.slice(0, 24)}${text.length > 24 ? '…' : ''}` : '未命名的故事'
}

const storyTitle = readableTitle
const feedTitle = readableTitle

export function Mine() {
  const { toast } = useToast()
  const session = useSession()
  const { open: openLogin } = useLogin()
  const [tab, setTab] = useState<Tab>('stories')

  const [stories, setStories] = useState<MyPost[]>([])
  const [storiesState, setStoriesState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [storiesError, setStoriesError] = useState('')

  const [box, setBox] = useState<PostFeedItem[]>([])
  const [boxState, setBoxState] = useState<'loading' | 'ready' | 'error' | 'forbidden'>('loading')
  const [boxError, setBoxError] = useState('')

  const [glimmers, setGlimmers] = useState<Glimmer[]>([])
  const [glimmersState, setGlimmersState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [glimmerCursor, setGlimmerCursor] = useState<number | null>(null)
  const [glimmerHasMore, setGlimmerHasMore] = useState(false)

  const [pendingId, setPendingId] = useState<number | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null)

  const [following, setFollowing] = useState<UserBrief[]>([])
  const [followers, setFollowers] = useState<UserBrief[]>([])
  const [relationsState, setRelationsState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [profileOpen, setProfileOpen] = useState(false)
  const [nicknameDraft, setNicknameDraft] = useState('')
  const [bioDraft, setBioDraft] = useState('')
  const [profileSaving, setProfileSaving] = useState(false)

  const [photos, setPhotos] = useState<UserPhoto[]>([])
  const [photosState, setPhotosState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [photoUploading, setPhotoUploading] = useState(false)
  const [avatarUploading, setAvatarUploading] = useState(false)
  const [privacyOpen, setPrivacyOpen] = useState(false)
  const [privacySaving, setPrivacySaving] = useState(false)
  const [privacyDraft, setPrivacyDraft] = useState({ profileVisibility: 0, albumVisibility: 0 })
  const avatarInputRef = useRef<HTMLInputElement | null>(null)
  const photoInputRef = useRef<HTMLInputElement | null>(null)

  const loadPhotos = useCallback(() => {
    const userNo = session.user?.userNo
    if (!userNo) {
      setPhotosState('ready')
      return
    }
    setPhotosState('loading')
    apiUserPhotos(userNo)
      .then((data) => {
        setPhotos(data.photos)
        setPhotosState('ready')
      })
      .catch(() => setPhotosState('error'))
  }, [session.user?.userNo])

  useEffect(() => {
    if (session.ready) loadPhotos()
  }, [session.ready, loadPhotos])

  const onAvatarPick = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || avatarUploading) return
    setAvatarUploading(true)
    try {
      const resized = await cropSquareAvatar(file, 512)
      await apiUploadAvatar(resized)
      await refreshProfile()
      toast('头像换好了。')
    } catch (error) {
      toast(error instanceof Error ? error.message : describeError(error))
    } finally {
      setAvatarUploading(false)
    }
  }

  const removeAvatar = async () => {
    if (avatarUploading) return
    setAvatarUploading(true)
    try {
      await apiDeleteAvatar()
      await refreshProfile()
      toast('头像已取下，先用名字的首字。')
    } catch (error) {
      toast(describeError(error))
    } finally {
      setAvatarUploading(false)
    }
  }

  const onPhotoPick = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || photoUploading) return
    setPhotoUploading(true)
    try {
      const resized = await resizeImageFile(file, 1600)
      const photo = await apiUploadPhoto(resized)
      setPhotos((prev) => [photo, ...prev])
      toast('照片放进相册了。')
    } catch (error) {
      toast(error instanceof Error ? error.message : describeError(error))
    } finally {
      setPhotoUploading(false)
    }
  }

  const removePhoto = async (photo: UserPhoto) => {
    await apiDeletePhoto(photo.id)
    setPhotos((prev) => prev.filter((item) => item.id !== photo.id))
    toast('照片删掉了。')
  }

  const openPrivacy = () => {
    setPrivacyDraft({
      profileVisibility: session.user?.profileVisibility ?? 0,
      albumVisibility: session.user?.albumVisibility ?? 0,
    })
    setPrivacyOpen(true)
  }

  const savePrivacy = async () => {
    if (privacySaving) return
    setPrivacySaving(true)
    try {
      await apiUpdatePrivacy(privacyDraft)
      await refreshProfile()
      setPrivacyOpen(false)
      toast('隐私设置已保存。')
    } catch (error) {
      toast(describeError(error))
    } finally {
      setPrivacySaving(false)
    }
  }

  const loadStories = useCallback(() => {
    setStoriesState('loading')
    apiMyPosts({ limit: 50 })
      .then((page) => {
        setStories(page.items)
        setStoriesState('ready')
      })
      .catch((error) => {
        setStoriesError(describeError(error))
        setStoriesState('error')
      })
  }, [])

  const loadBox = useCallback(() => {
    setBoxState('loading')
    apiCollected({ limit: 30 })
      .then((page) => {
        setBox(page.items)
        setBoxState('ready')
      })
      .catch((error) => {
        if (error instanceof ApiError && error.isForbidden) {
          setBoxState('forbidden')
          return
        }
        setBoxError(describeError(error))
        setBoxState('error')
      })
  }, [])

  const loadGlimmers = useCallback((append = false) => {
    apiGlimmers({ limit: 20, cursor: append ? glimmerCursor : null })
      .then((page) => {
        setGlimmers((prev) => (append ? [...prev, ...page.items] : page.items))
        setGlimmerCursor(page.nextCursor)
        setGlimmerHasMore(page.hasMore)
        setGlimmersState('ready')
      })
      .catch(() => setGlimmersState('error'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [glimmerCursor])

  useEffect(() => {
    loadStories()
  }, [loadStories])

  useEffect(() => {
    if (tab === 'box' && boxState === 'loading') loadBox()
    if (tab === 'glimmers' && glimmersState === 'loading') loadGlimmers()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab])

  // 登录成功后木匣重新取
  useEffect(() => {
    if (session.registered && boxState === 'forbidden') loadBox()
  }, [session.registered, boxState, loadBox])

  const submitStory = async (id: number) => {
    setPendingId(id)
    try {
      const result = await apiSubmitPost(id)
      toast(result.status === 1 ? '已经放上篝火了，岛上会先看一遍。' : '已经放上篝火了。')
      loadStories()
    } catch (error) {
      toast(describeError(error))
    } finally {
      setPendingId(null)
    }
  }

  const removeStory = async (id: number) => {
    try {
      await apiDeletePost(id)
      setStories((prev) => prev.filter((item) => item.id !== id))
      toast('已经收回来了。')
    } catch (error) {
      toast(describeError(error))
    } finally {
      setConfirmDelete(null)
    }
  }

  const loadRelations = useCallback(() => {
    if (!session.registered) {
      setRelationsState('ready')
      return
    }
    setRelationsState('loading')
    Promise.all([apiFollowing(), apiFollowers()])
      .then(([followingData, followerData]) => {
        setFollowing(followingData.items)
        setFollowers(followerData.items)
        setRelationsState('ready')
      })
      .catch(() => setRelationsState('error'))
  }, [session.registered])

  useEffect(() => {
    loadRelations()
  }, [loadRelations])

  const openProfileEditor = () => {
    setNicknameDraft(session.user?.nickname ?? '')
    setBioDraft(session.user?.bio ?? '')
    setProfileOpen(true)
  }

  const saveProfile = async () => {
    if (profileSaving) return
    setProfileSaving(true)
    try {
      const nickname = nicknameDraft.trim()
      if (!nickname) {
        toast('昵称不能空着。')
        return
      }
      await apiUpdateProfile({ nickname, bio: bioDraft.trim() })
      await refreshProfile()
      setProfileOpen(false)
      toast('资料改好了。')
    } catch (error) {
      toast(describeError(error))
    } finally {
      setProfileSaving(false)
    }
  }

  const logout = () => {
    clearSession()
    window.location.assign('/')
  }

  const copyIslandNo = async () => {
    const userNo = session.user?.userNo
    if (!userNo) return
    try {
      await navigator.clipboard.writeText(userNo)
      toast('岛号复制好了，发给想认识的人就行。')
    } catch {
      toast('复制失败，可以手抄一下：' + userNo)
    }
  }

  const removeGlimmer = async (id: number) => {
    try {
      await apiDeleteGlimmer(id)
      setGlimmers((prev) => prev.filter((item) => item.id !== id))
    } catch (error) {
      toast(describeError(error))
    }
  }

  const name = session.user?.nickname ?? '岛民'
  const draftCount = stories.filter((item) => item.status === 0).length

  return (
    <main className="page mine-page">
      <Atmosphere />
      <TopBar label="我的岛" />

      <div className="page-shell shell">
        <PageHead
          kicker="MY ISLAND"
          title="我的岛"
          subtitle={
            <span className="mine-id">
              岛号 <button type="button" className="mine-id__copy mono" onClick={() => void copyIslandNo()} title="复制岛号">
                {session.user?.userNo ?? 'ISL-······'}
              </button>
              · {name}
              {session.registered ? <span className="mine-id__ok mono">已登录</span> : null}
            </span>
          }
          actions={
            <>
              {session.registered ? (
                <>
                  <button type="button" className="btn btn-ghost" onClick={openProfileEditor}>
                    编辑资料
                  </button>
                  <button type="button" className="btn btn-ghost" onClick={openPrivacy}>
                    隐私
                  </button>
                </>
              ) : (
                <button type="button" className="btn btn-ghost" onClick={() => openLogin()}>
                  登录 / 注册
                </button>
              )}
              <Magnetic strength={8}>
                <Link to="/compose" className="btn btn-primary">
                  写一段
                </Link>
              </Magnetic>
            </>
          }
        />

        <div className="mine-identity">
          <div className="mine-avatar-wrap">
            <button
              type="button"
              className="mine-avatar-button"
              onClick={() => avatarInputRef.current?.click()}
              disabled={!session.registered || avatarUploading}
              aria-label="换头像"
            >
              <Avatar size="xl" src={session.user?.avatarUrl} name={name} />
              <span className="mine-avatar-edit mono">
                {avatarUploading ? '上传中' : session.registered ? '换头像' : '登录后可换'}
              </span>
            </button>
            <input
              ref={avatarInputRef}
              className="mine-avatar-input"
              type="file"
              accept="image/*"
              onChange={(event) => void onAvatarPick(event)}
            />
          </div>
          <div className="mine-identity__body">
            <span className="mine-identity__name">{name}</span>
            <span className="mine-identity__meta mono">{session.user?.userNo ?? 'ISL-······'}</span>
            <div className="mine-avatar-actions">
              {session.user?.avatarUrl ? (
                <button type="button" onClick={() => void removeAvatar()} disabled={avatarUploading}>
                  取下头像
                </button>
              ) : null}
              <span className="mine-avatar-hint">头像会出现在岛上所有写着你名字的地方</span>
            </div>
          </div>
        </div>

        <div className="mine-stats">
          <div className="mine-stat">
            <span className="mine-stat__num mono">{stories.length}</span>
            <span className="mine-stat__label">故事</span>
          </div>
          <div className="mine-stat">
            <span className="mine-stat__num mono">{tab === 'box' && boxState === 'ready' ? box.length : '·'}</span>
            <span className="mine-stat__label">木匣</span>
          </div>
          <div className="mine-stat">
            <span className="mine-stat__num mono">{tab === 'glimmers' && glimmersState === 'ready' ? glimmers.length : '·'}</span>
            <span className="mine-stat__label">拾贝</span>
          </div>
          {draftCount > 0 ? (
            <p className="mine-stats__hint">
              还有 <span className="mono">{draftCount}</span> 个草稿在抽屉里
            </p>
          ) : null}
        </div>

        <nav className="mine-links" aria-label="个人中心快捷入口">
          <Link to="/messages" className="mine-link-pill">
            私信
          </Link>
          <Link to="/people" className="mine-link-pill">
            找岛民
          </Link>
          <Link to="/monthly" className="mine-link-pill">
            月度来信
          </Link>
          {session.registered ? (
            <>
              <Link to="/lighthouse" className="mine-link-pill">
                灯塔来信
              </Link>
              <button type="button" className="mine-link-pill mine-link-pill--quiet" onClick={logout}>
                退出登录
              </button>
            </>
          ) : null}
        </nav>

        <Tabs
          ariaLabel="我的岛分区"
          value={tab}
          onChange={setTab}
          items={[
            { value: 'stories', label: '我的故事', count: stories.length },
            { value: 'box', label: '木匣' },
            { value: 'glimmers', label: '拾贝' },
            { value: 'album', label: '相册', count: photos.length },
            { value: 'relations', label: '关注', count: following.length + followers.length },
          ]}
        />

        {tab === 'stories' ? (
          <section className="mine-list" aria-label="我的故事">
            {storiesState === 'loading' ? <SkeletonCard /> : null}
            {storiesState === 'error' ? <ErrorState text={storiesError} onRetry={loadStories} /> : null}
            {storiesState === 'ready' && stories.length === 0 ? (
              <EmptyState
                text={copy('empty.mine', '这里还空着。写点什么，会有人看见。')}
                hint="三段就好，不用写全。"
                action={
                  <Link to="/compose" className="btn btn-primary">
                    写一段
                  </Link>
                }
              />
            ) : null}
            {storiesState === 'ready' && stories.length > 0 ? (
              <ul className="mine-rows">
                {stories.map((post) => (
                  <li key={post.id} className="mine-row">
                    <div className="mine-row__head">
                      <span className={`status-chip`} data-status={post.status}>
                        {STATUS_WORD[post.status] ?? '草稿'}
                      </span>
                      <span className="mine-row__no mono">{post.postNo}</span>
                      <span className="mine-row__time mono">{formatRelative(post.updatedAt ?? post.publishedAt)}</span>
                    </div>
                    <p className="mine-row__title">{storyTitle(post)}</p>
                    {post.excerpt ? <p className="mine-row__excerpt">{post.excerpt}</p> : null}
                    {post.reviewNote && post.status === 3 ? (
                      <p className="mine-row__note">
                        岛上的话：{post.reviewNote.startsWith('held:') ? '还在等岛上的人看一眼。' : post.reviewNote}
                      </p>
                    ) : null}
                    <div className="mine-row__foot">
                      <span className="mine-row__meta mono">
                        {post.postType === 2 ? '漂流瓶' : '三幕'} · 浪 {post.waveCount} · 柴 {post.fireCount}
                      </span>
                      <div className="mine-row__actions">
                        {post.status === 2 ? (
                          <Link to={`/fire/${post.id}`} className="mine-link">
                            看看
                            <IconArrow size={13} />
                          </Link>
                        ) : null}
                        {post.status === 0 || post.status === 3 ? (
                          <Link to={`/compose/${post.id}`} className="mine-link">
                            {post.status === 3 ? '改一改' : '继续写'}
                            <IconArrow size={13} />
                          </Link>
                        ) : null}
                        {post.status === 0 ? (
                          <button
                            type="button"
                            className="mine-link"
                            disabled={pendingId === post.id}
                            onClick={() => void submitStory(post.id)}
                          >
                            {pendingId === post.id ? '正在提交…' : '提交'}
                          </button>
                        ) : null}
                        {confirmDelete === post.id ? (
                          <>
                            <button type="button" className="mine-link mine-link--danger" onClick={() => void removeStory(post.id)}>
                              确认下架
                            </button>
                            <button type="button" className="mine-link" onClick={() => setConfirmDelete(null)}>
                              算了
                            </button>
                          </>
                        ) : (
                          <button type="button" className="mine-link" onClick={() => setConfirmDelete(post.id)}>
                            下架
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ) : null}

        {tab === 'album' ? (
          <section className="mine-list" aria-label="我的相册">
            <div className="album-head">
              <span className="album-head__title label">我的相册 · 只有你能删</span>
              {session.registered ? (
                <div className="album-head__actions">
                  <button
                    type="button"
                    className="btn btn-ghost album-upload"
                    disabled={photoUploading}
                    onClick={() => photoInputRef.current?.click()}
                  >
                    {photoUploading ? '正在放上去…' : '上传照片'}
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(event) => void onPhotoPick(event)}
                    />
                  </button>
                </div>
              ) : null}
            </div>
            {photosState === 'loading' ? <LoadingLine text="正在打开相册…" /> : null}
            {photosState === 'error' ? <ErrorState text="相册没打开，等会儿再试。" onRetry={loadPhotos} /> : null}
            {photosState === 'ready' ? (
              session.registered ? (
                <AlbumGallery
                  photos={photos}
                  onDelete={removePhoto}
                  emptyText="相册还空着。上传一张，别人会在这里看到。"
                />
              ) : (
                <EmptyState
                  text="登录后才能放照片。"
                  hint="登录后，这里会变成你的相册。"
                  action={
                    <button type="button" className="btn btn-primary" onClick={() => openLogin()}>
                      登录 / 注册
                    </button>
                  }
                />
              )
            ) : null}
          </section>
        ) : null}

        {tab === 'box' ? (
          <section className="mine-list" aria-label="木匣">
            {boxState === 'loading' ? <SkeletonCard /> : null}
            {boxState === 'forbidden' ? <LoginGate title="木匣需要登录" desc="登录后才能把别人的故事收进木匣" /> : null}
            {boxState === 'error' ? <ErrorState text={boxError} onRetry={loadBox} /> : null}
            {boxState === 'ready' && box.length === 0 ? (
              <EmptyState text="木匣还空着。" hint="在故事详情里点「收进木匣」，风大的时候回来看看。" />
            ) : null}
            {boxState === 'ready' && box.length > 0 ? (
              <ul className="mine-rows">
                {box.map((post) => (
                  <li key={post.id} className="mine-row">
                    <Link to={`/fire/${post.id}`} className="mine-row__boxlink">
                      <span className="mine-row__no mono">{post.postNo}</span>
                      <p className="mine-row__title">{feedTitle(post)}</p>
                      <p className="mine-row__meta mono">
                        {post.authorAlias} · {formatRelative(post.publishedAt)} · 浪 {post.waveCount} · 柴 {post.fireCount}
                      </p>
                      <span className="mine-link">
                        翻开
                        <IconArrow size={13} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ) : null}

        {tab === 'glimmers' ? (
          <section className="mine-list" aria-label="拾贝">
            {glimmersState === 'loading' ? <LoadingLine text="正在把贝壳捞上来…" /> : null}
            {glimmersState === 'error' ? <ErrorState text="海面信号不太好" onRetry={() => loadGlimmers()} /> : null}
            {glimmersState === 'ready' && glimmers.length === 0 ? (
              <EmptyState
                text={copy('empty.glimmer', '还没捡到贝壳。写一句，就是一枚。')}
                action={
                  <Link to="/glimmer" className="btn btn-ghost">
                    去拾贝
                  </Link>
                }
              />
            ) : null}
            {glimmersState === 'ready' && glimmers.length > 0 ? (
              <>
                <ul className="mine-glimmers">
                  {glimmers.map((item) => {
                    const capsule = capsuleOf(item.capsuleCode)
                    return (
                      <li key={item.id} className="mine-glimmer">
                        <div className="mine-glimmer__head">
                          <span className="mine-glimmer__date mono">{item.noteDate}</span>
                          <button type="button" className="mine-link" onClick={() => void removeGlimmer(item.id)}>
                            丢掉
                          </button>
                        </div>
                        <p className="mine-glimmer__text">{item.content ?? capsule?.label ?? '一枚贝壳'}</p>
                        {capsule && item.content ? <p className="mine-glimmer__capsule">{capsule.label}</p> : null}
                      </li>
                    )
                  })}
                </ul>
                {glimmerHasMore ? (
                  <button type="button" className="btn-text mine-more" onClick={() => loadGlimmers(true)}>
                    再往前看看
                  </button>
                ) : null}
              </>
            ) : null}
          </section>
        ) : null}

        {tab === 'relations' ? (
          <section className="mine-relations" aria-label="关注关系">
            {relationsState === 'loading' ? <LoadingLine text="正在看谁和你互相留意…" /> : null}
            {relationsState === 'error' ? <ErrorState text="关系列表暂时打不开" onRetry={loadRelations} /> : null}
            {relationsState === 'ready' && following.length + followers.length === 0 ? (
              <EmptyState
                text="还没有关注的人。"
                hint="去「找岛民」搜岛号或昵称，关注或私聊都可以。"
                action={
                  <Link to="/people" className="btn btn-primary">
                    找岛民
                  </Link>
                }
              />
            ) : null}
            {relationsState === 'ready' && following.length + followers.length > 0 ? (
              <div className="mine-relations__grid">
                <div>
                  <p className="mine-relations__title label">我关注的 · {following.length}</p>
                  <ul className="mine-people">
                    {following.map((person) => (
                      <li key={person.userNo}>
                        <Link to={`/u/${person.userNo}`} className="mine-person">
                          <Avatar size="sm" src={person.avatarUrl} name={person.nickname} />
                          <span className="mine-person__body">
                            <span className="mine-person__name">{person.nickname}</span>
                            <span className="mine-person__meta mono">
                              {person.userNo} · 故事 {person.postCount} · 关注者 {person.followerCount}
                            </span>
                          </span>
                          <IconArrow size={13} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="mine-relations__title label">关注我的人 · {followers.length}</p>
                  <ul className="mine-people">
                    {followers.map((person) => (
                      <li key={person.userNo}>
                        <Link to={`/u/${person.userNo}`} className="mine-person">
                          <Avatar size="sm" src={person.avatarUrl} name={person.nickname} />
                          <span className="mine-person__body">
                            <span className="mine-person__name">{person.nickname}</span>
                            <span className="mine-person__meta mono">
                              {person.userNo} · 故事 {person.postCount}
                            </span>
                          </span>
                          <IconArrow size={13} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : null}
          </section>
        ) : null}
      </div>

      <Sheet
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        title="编辑资料"
        subtitle="岛上的人怎么叫你，由你决定。"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setProfileOpen(false)}>
              先不改
            </button>
            <button type="button" className="btn btn-primary" disabled={profileSaving} onClick={() => void saveProfile()}>
              {profileSaving ? '正在保存…' : '保存'}
            </button>
          </>
        }
      >
        <label className="form-field">
          <span className="form-label">昵称</span>
          <input
            className="form-input"
            value={nicknameDraft}
            maxLength={50}
            onChange={(event) => setNicknameDraft(event.target.value)}
            placeholder="岛上的人怎么叫你"
          />
        </label>
        <label className="form-field">
          <span className="form-label">一句话介绍（可留空）</span>
          <textarea
            className="form-textarea"
            rows={3}
            maxLength={255}
            value={bioDraft}
            onChange={(event) => setBioDraft(event.target.value)}
            placeholder="比如：夜里写东西的人，白天在上班。"
          />
        </label>
        <p className="form-note">资料页会显示昵称、简介和你的公开故事；岛号不变。</p>
      </Sheet>

      <Sheet
        open={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
        title="谁可以看我的岛"
        subtitle="两档就够：公开，或者只留给自己。"
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setPrivacyOpen(false)}>
              取消
            </button>
            <button type="button" className="btn btn-primary" disabled={privacySaving} onClick={() => void savePrivacy()}>
              {privacySaving ? '保存中…' : '保存'}
            </button>
          </>
        }
      >
        <p className="privacy-sheet__lead">
          即使收起来，你写的故事和私信还是照常——别人能读故事、能给你发私信，只是看不到你的资料区和相册。
        </p>
        <div className="privacy-row">
          <div className="privacy-row__label">
            <strong>个人中心</strong>
            <span>仅自己：别人打开你的资料页，只看得到昵称、头像和公开故事。</span>
          </div>
          <div className="privacy-seg" role="group" aria-label="个人中心可见性">
            <button
              type="button"
              data-active={privacyDraft.profileVisibility === 0}
              onClick={() => setPrivacyDraft((prev) => ({ ...prev, profileVisibility: 0 }))}
            >
              公开
            </button>
            <button
              type="button"
              data-active={privacyDraft.profileVisibility === 1}
              onClick={() => setPrivacyDraft((prev) => ({ ...prev, profileVisibility: 1 }))}
            >
              仅自己
            </button>
          </div>
        </div>
        <div className="privacy-row">
          <div className="privacy-row__label">
            <strong>相册</strong>
            <span>仅自己：只有你能看到相册里的照片，别人拿到链接也打不开。</span>
          </div>
          <div className="privacy-seg" role="group" aria-label="相册可见性">
            <button
              type="button"
              data-active={privacyDraft.albumVisibility === 0}
              onClick={() => setPrivacyDraft((prev) => ({ ...prev, albumVisibility: 0 }))}
            >
              公开
            </button>
            <button
              type="button"
              data-active={privacyDraft.albumVisibility === 1}
              onClick={() => setPrivacyDraft((prev) => ({ ...prev, albumVisibility: 1 }))}
            >
              仅自己
            </button>
          </div>
        </div>
      </Sheet>
    </main>
  )
}

