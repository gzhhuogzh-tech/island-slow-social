// 模块：基础 · 接口调用（Web）
// 职责：用户侧全部接口（身份/故事/互动/留言/通知/社交/慢生活/头像相册隐私）；统一注入 token、40101 自动重登岛一次、42901 不自动重试

import { ApiError, clientUuid, http, httpBlob, httpForm } from './http'
import { clearSession, ensureSession, getSession } from './session'
import type {
  AcceptLight,
  BayPresence,
  ConversationItem,
  FollowState,
  MonthlyLetter,
  PrivateMessageItem,
  ProfilePostItem,
  UserProfileView,
  BayState,
  CareActivity,
  CareRecord,
  CopyItem,
  CursorPage,
  Glimmer,
  Hotline,
  IncomingLight,
  InteractionResult,
  Items,
  KeeperMessage,
  KeeperMode,
  KeeperReply,
  KeeperSession,
  Letter,
  LetterOpen,
  LoginData,
  MoodCode,
  MoodRecord,
  MyPost,
  NotificationItem,
  PenLetterSent,
  PenLetters,
  PenLightResult,
  PenPalSummary,
  PostComment,
  PostCreated,
  PostDetail,
  PostFeedItem,
  PostWritePayload,
  QuoteItem,
  ReportReason,
  Tag,
  User,
  UserBrief,
  UserPhoto,
  UserPhotos,
  PrivacySettings,
} from './types'

/** 带身份请求：token 缺失先领游客身份；40101 清 token 重登岛后重放一次 */
async function authed<T>(path: string, options: { method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'; body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
  let token = getSession().token
  if (!token) token = (await ensureSession()).token
  if (!token) throw new ApiError(-1, '海面信号不太好，等会儿再试', 0)
  try {
    return await http<T>(path, { ...options, token })
  } catch (error) {
    if (error instanceof ApiError && error.isAuth) {
      clearSession()
      const next = await ensureSession(true)
      if (next.token) return await http<T>(path, { ...options, token: next.token })
    }
    throw error
  }
}

const query = (params: Record<string, string | number | undefined | null>): string => {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value))
  })
  const text = search.toString()
  return text ? `?${text}` : ''
}

/* ------------------------------ 身份 ------------------------------ */
export const apiGuest = (nickname?: string): Promise<LoginData> =>
  http<LoginData>('/auth/guest', { method: 'POST', body: nickname ? { nickname } : {} })

export const apiMe = (): Promise<User> => authed<User>('/users/me')

export const apiLogin = (loginName: string, password: string): Promise<LoginData> =>
  http<LoginData>('/auth/login', { method: 'POST', body: { loginName, password } })

export const apiRegister = (loginName: string, password: string, nickname?: string): Promise<LoginData> =>
  http<LoginData>('/auth/register', {
    method: 'POST',
    body: nickname ? { loginName, password, nickname } : { loginName, password },
  })

/* ------------------------------ 内容配置 ------------------------------ */
export const apiCopy = (): Promise<Items<CopyItem>> => http<Items<CopyItem>>('/copy')

export const apiQuotes = (scene: string, count = 1): Promise<Items<QuoteItem>> =>
  http<Items<QuoteItem>>(`/quotes${query({ scene, count })}`)

export const apiTags = (): Promise<Items<Tag>> => http<Items<Tag>>('/tags')

/* ------------------------------ 自我安顿 ------------------------------ */
export const apiCreateMood = (moodCode: MoodCode, intensity = 50): Promise<MoodRecord> =>
  authed<MoodRecord>('/moods', {
    method: 'POST',
    body: { clientUuid: clientUuid(), moodCode, intensity },
  })

export const apiRecentMoods = (limit = 1): Promise<Items<MoodRecord>> =>
  authed<Items<MoodRecord>>(`/moods${query({ limit })}`)

/* ------------------------------ 篝火 / 故事 ------------------------------ */
export const apiFeed = (params: { cursor?: number | null; limit?: number; tagId?: number | null }): Promise<CursorPage<PostFeedItem>> =>
  authed<CursorPage<PostFeedItem>>(`/posts/feed${query(params)}`)

export const apiPostDetail = (id: number | string): Promise<PostDetail> => authed<PostDetail>(`/posts/${id}`)

export const apiInteract = (postId: number, type: 1 | 2 | 3, active: boolean): Promise<InteractionResult> =>
  authed<InteractionResult>(`/posts/${postId}/interactions/${type}`, {
    method: active ? 'PUT' : 'DELETE',
  })

export const apiComments = (postId: number, params: { cursor?: number | null; limit?: number }): Promise<CursorPage<PostComment>> =>
  authed<CursorPage<PostComment>>(`/posts/${postId}/comments${query(params)}`)

export const apiUpdateProfile = (payload: { nickname?: string; bio?: string }): Promise<User> =>
  authed<User>('/users/me', { method: 'POST', body: payload })

export const apiSearchUsers = (q: string): Promise<Items<UserBrief>> =>
  authed<Items<UserBrief>>(`/users/search?q=${encodeURIComponent(q)}`)

export const apiFollowing = (): Promise<Items<UserBrief>> => authed<Items<UserBrief>>('/users/me/following')

export const apiFollowers = (): Promise<Items<UserBrief>> => authed<Items<UserBrief>>('/users/me/followers')

export const apiAddComment = (postId: number, content: string, parentId?: number | null): Promise<PostComment> =>
  authed<PostComment>(`/posts/${postId}/comments`, {
    method: 'POST',
    body: { clientUuid: clientUuid(), content, parentId: parentId ?? null },
  })

export const apiDeleteComment = (postId: number, commentId: number): Promise<null> =>
  authed<null>(`/posts/${postId}/comments/${commentId}`, { method: 'DELETE' })

export const apiReport = (targetType: 1 | 2, targetId: number, reasonCode: ReportReason, description?: string): Promise<{ id: number }> =>
  authed<{ id: number }>('/reports', {
    method: 'POST',
    body: { targetType, targetId, reasonCode, description: description ?? '' },
  })

/* ------------------------------ 守岛人 ------------------------------ */
export const apiKeeperSession = (mode: KeeperMode, moodRecordId?: number): Promise<KeeperSession> =>
  authed<KeeperSession>('/keeper/sessions', {
    method: 'POST',
    body: moodRecordId ? { mode, moodRecordId } : { mode },
  })

export const apiKeeperSend = (sessionId: number, content: string): Promise<KeeperReply> =>
  authed<KeeperReply>(`/keeper/sessions/${sessionId}/messages`, {
    method: 'POST',
    body: { clientUuid: clientUuid(), content },
  })

export const apiKeeperHistory = (sessionId: number, afterSeq = 0): Promise<Items<KeeperMessage>> =>
  authed<Items<KeeperMessage>>(`/keeper/sessions/${sessionId}/messages${query({ afterSeq })}`)

export const apiHotlines = (): Promise<Items<Hotline>> => http<Items<Hotline>>('/safety/hotlines')

/* ------------------------------ 回声（通知） ------------------------------ */
export const apiNotifications = (params: { cursor?: number | null; limit?: number }): Promise<CursorPage<NotificationItem>> =>
  authed<CursorPage<NotificationItem>>(`/notifications${query(params)}`)

export const apiUnreadCount = (): Promise<{ count: number }> => authed<{ count: number }>('/notifications/unread-count')

export const apiMarkRead = (id: number): Promise<null> => authed<null>(`/notifications/${id}/read`, { method: 'POST' })

export const apiMarkAllRead = (): Promise<null> => authed<null>('/notifications/read-all', { method: 'POST' })

/* ------------------------------ 同频海湾（只读氛围） ------------------------------ */
export const apiBayPresence = (moodCode: MoodCode | ''): Promise<BayPresence> =>
  authed<BayPresence>('/bay/presence', { method: 'POST', body: { moodCode } })

export const apiBayState = (): Promise<BayState> => http<BayState>('/bay/state')

export const apiBayLeave = (): Promise<null> => authed<null>('/bay/leave', { method: 'POST' })

/* ------------------------------ 投稿与我的岛 ------------------------------ */
export const apiMyPosts = (params: { cursor?: number | null; limit?: number }): Promise<CursorPage<MyPost>> =>
  authed<CursorPage<MyPost>>(`/posts/mine${query(params)}`)

export const apiFollowingFeed = (params: { cursor?: number | null; limit?: number }): Promise<CursorPage<PostFeedItem>> =>
  authed<CursorPage<PostFeedItem>>(`/posts/following${query(params)}`)

export const apiCollected = (params: { cursor?: number | null; limit?: number }): Promise<CursorPage<PostFeedItem>> =>
  authed<CursorPage<PostFeedItem>>(`/posts/collected${query(params)}`)

export const apiCreatePost = (payload: PostWritePayload): Promise<PostCreated> =>
  authed<PostCreated>('/posts', {
    method: 'POST',
    body: { ...payload, clientUuid: payload.clientUuid ?? clientUuid() },
  })

export const apiUpdatePost = (id: number, payload: PostWritePayload): Promise<PostCreated> =>
  authed<PostCreated>(`/posts/${id}`, {
    method: 'POST',
    body: { ...payload },
  })

export const apiSubmitPost = (id: number): Promise<PostCreated> =>
  authed<PostCreated>(`/posts/${id}/submit`, { method: 'POST' })

export const apiDeletePost = (id: number): Promise<null> => authed<null>(`/posts/${id}`, { method: 'DELETE' })

export const apiSearch = (params: { q: string; cursor?: number | null; limit?: number }): Promise<CursorPage<PostFeedItem>> =>
  authed<CursorPage<PostFeedItem>>(`/search${query(params)}`)

/* ------------------------------ 拾贝 ------------------------------ */
export const apiGlimmers = (params: { cursor?: number | null; limit?: number }): Promise<CursorPage<Glimmer>> =>
  authed<CursorPage<Glimmer>>(`/glimmers${query(params)}`)

export const apiCreateGlimmer = (payload: { capsuleCode?: string; content?: string; moodCode?: MoodCode | '' }): Promise<Glimmer> =>
  authed<Glimmer>('/glimmers', {
    method: 'POST',
    body: {
      clientUuid: clientUuid(),
      capsuleCode: payload.capsuleCode ?? null,
      content: payload.content ?? null,
      moodCode: payload.moodCode || null,
    },
  })

export const apiDeleteGlimmer = (id: number): Promise<null> => authed<null>(`/glimmers/${id}`, { method: 'DELETE' })

/* ------------------------------ 避风湾 ------------------------------ */
export const apiCareActivities = (): Promise<Items<CareActivity>> => authed<Items<CareActivity>>('/selfcare/activities')

export const apiStartCare = (activityId: number): Promise<CareRecord> =>
  authed<CareRecord>('/selfcare/records', {
    method: 'POST',
    body: { clientUuid: clientUuid(), activityId, startedAt: new Date().toISOString() },
  })

export const apiFinishCare = (recordId: number, isCompleted: boolean): Promise<CareRecord> =>
  authed<CareRecord>(`/selfcare/records/${recordId}/finish`, {
    method: 'POST',
    body: { endedAt: new Date().toISOString(), isCompleted },
  })

/* ------------------------------ 灯塔来信 ------------------------------ */
export const apiLetters = (): Promise<Items<Letter>> => authed<Items<Letter>>('/letters')

export const apiCreateLetter = (content: string, days: number): Promise<Letter> =>
  authed<Letter>('/letters', { method: 'POST', body: { content, days } })

export const apiOpenLetter = (id: number): Promise<LetterOpen> => authed<LetterOpen>(`/letters/${id}/open`, { method: 'POST' })

/* ------------------------------ 笔友信箱 ------------------------------ */
export const apiPens = (): Promise<Items<PenPalSummary>> => authed<Items<PenPalSummary>>('/pens')

export const apiIncomingLights = (): Promise<Items<IncomingLight>> => authed<Items<IncomingLight>>('/pens/lights/incoming')

export const apiSendPenLight = (toUserNo: string): Promise<PenLightResult> =>
  authed<PenLightResult>('/pens/lights', { method: 'POST', body: { toUserNo } })

export const apiAcceptLight = (lightId: number): Promise<AcceptLight> =>
  authed<AcceptLight>(`/pens/lights/${lightId}/accept`, { method: 'POST' })

export const apiDeclineLight = (lightId: number): Promise<null> =>
  authed<null>(`/pens/lights/${lightId}/decline`, { method: 'POST' })

export const apiSendPenLetter = (conversationId: number, content: string): Promise<PenLetterSent> =>
  authed<PenLetterSent>(`/pens/${conversationId}/letters`, {
    method: 'POST',
    body: { content, clientUuid: clientUuid() },
  })

export const apiPenLetters = (conversationId: number, limit = 50): Promise<PenLetters> =>
  authed<PenLetters>(`/pens/${conversationId}/letters${query({ limit })}`)

export const apiLightPenLetter = (letterId: number): Promise<null> =>
  authed<null>(`/pens/letters/${letterId}/light`, { method: 'POST' })

/* ------------------------------ 资料 / 关注 / 私信 / 月度 ------------------------------ */
export const apiUserProfile = (userNo: string): Promise<UserProfileView> =>
  authed<UserProfileView>(`/users/${encodeURIComponent(userNo)}`)

export const apiUserPosts = (userNo: string): Promise<Items<ProfilePostItem>> =>
  authed<Items<ProfilePostItem>>(`/users/${encodeURIComponent(userNo)}/posts`)

export const apiFollow = (userNo: string): Promise<FollowState> =>
  authed<FollowState>(`/users/${encodeURIComponent(userNo)}/follow`, { method: 'POST' })

export const apiUnfollow = (userNo: string): Promise<FollowState> =>
  authed<FollowState>(`/users/${encodeURIComponent(userNo)}/follow`, { method: 'DELETE' })

export const apiOpenConversation = (toUserNo: string): Promise<ConversationItem> =>
  authed<ConversationItem>('/messages/conversations', { method: 'POST', body: { toUserNo } })

export const apiConversations = (): Promise<Items<ConversationItem>> =>
  authed<Items<ConversationItem>>('/messages/conversations')

export const apiDirectMessages = (conversationId: number, afterSeq = 0): Promise<Items<PrivateMessageItem>> =>
  authed<Items<PrivateMessageItem>>(`/messages/conversations/${conversationId}/messages?afterSeq=${afterSeq}`)

export const apiSendDirectMessage = (conversationId: number, content: string): Promise<PrivateMessageItem> =>
  authed<PrivateMessageItem>(`/messages/conversations/${conversationId}/messages`, {
    method: 'POST',
    body: { content, clientUuid: clientUuid() },
  })

export const apiMonthlyLetter = (month?: string): Promise<MonthlyLetter> =>
  authed<MonthlyLetter>(`/monthly-letter${month ? `?month=${encodeURIComponent(month)}` : ''}`)



/* ------------------------------ 头像 / 相册 / 隐私 ------------------------------ */
async function authedForm<T>(path: string, file: File): Promise<T> {
  let token = getSession().token
  if (!token) token = (await ensureSession()).token
  if (!token) throw new ApiError(-1, '海面信号不太好，等会儿再试', 0)
  const form = new FormData()
  form.append('file', file, file.name)
  try {
    return await httpForm<T>(path, form, token)
  } catch (error) {
    if (error instanceof ApiError && error.isAuth) {
      clearSession()
      const next = await ensureSession(true)
      if (next.token) return await httpForm<T>(path, form, next.token)
    }
    throw error
  }
}

async function authedBlob(path: string): Promise<Blob> {
  let token = getSession().token
  if (!token) token = (await ensureSession()).token
  if (!token) throw new ApiError(-1, '海面信号不太好，等会儿再试', 0)
  try {
    return await httpBlob(path, token)
  } catch (error) {
    if (error instanceof ApiError && error.isAuth) {
      clearSession()
      const next = await ensureSession(true)
      if (next.token) return await httpBlob(path, next.token)
    }
    throw error
  }
}

export const apiUploadAvatar = (file: File): Promise<User> =>
  authedForm<User>('/users/me/avatar', file)

export const apiDeleteAvatar = (): Promise<void> => authed<void>('/users/me/avatar', { method: 'DELETE' })

export const apiUploadPhoto = (file: File): Promise<UserPhoto> =>
  authedForm<UserPhoto>('/users/me/photos', file)

export const apiDeletePhoto = (photoId: number): Promise<void> =>
  authed<void>(`/users/me/photos/${photoId}`, { method: 'DELETE' })

export const apiUserPhotos = (userNo: string): Promise<UserPhotos> =>
  authed<UserPhotos>(`/users/${encodeURIComponent(userNo)}/photos`)

export const apiUpdatePrivacy = (payload: PrivacySettings): Promise<PrivacySettings> =>
  authed<PrivacySettings>('/users/me/privacy', { method: 'PUT', body: payload })

/** 相册照片要带 token 取；传后端返回的 /api/users/... 路径即可 */
export const apiLoadPhoto = (url: string): Promise<Blob> =>
  authedBlob(url.replace(/^\/api/, ''))
