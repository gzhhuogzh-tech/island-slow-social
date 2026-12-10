// 模块：基础 · 接口类型（Web）
// 职责：与 API-spec.md / v1.1~v1.8 对齐的请求与响应类型；改契约先改文档再改这里

export type MoodCode = 'sunny_breeze' | 'sea_fog' | 'undercurrent' | 'storm'
export type KeeperMode = 'hug_only' | 'sort_out' | 'read_story'
export type PostType = 1 | 2

export interface User {
  id: number
  userNo: string
  nickname: string
  bio?: string | null
  avatarUrl?: string | null
  /** 主页资料区可见性：0 公开 / 1 仅自己 */
  profileVisibility?: number
  /** 相册可见性：0 公开 / 1 仅自己 */
  albumVisibility?: number
}

export interface LoginData {
  token: string
  expiresAt: string
  user: User
  registered?: boolean
}

export interface Tag {
  id: number
  code: string
  name: string
  group: number
}

export interface Items<T> {
  items: T[]
}

export interface CursorPage<T> {
  items: T[]
  nextCursor: number | null
  hasMore: boolean
}

export interface PostFeedItem {
  id: number
  postNo: string
  postType: PostType
  title: string | null
  excerpt: string | null
  quote: string | null
  authorAlias: string
  authorAvatarUrl?: string | null
  isAnonymous: boolean
  tags: Tag[]
  waveCount: number
  fireCount: number
  publishedAt: string
}

export interface PostDetail extends PostFeedItem {
  stageReef?: string | null
  stageAnchor?: string | null
  stageCoast?: string | null
  content?: string | null
  myInteractions: number[]
  isMine: boolean
  reviewNote?: string | null
}

export interface InteractionResult {
  type: number
  count: number
  active: boolean
}

export interface PostComment {
  id: number
  content: string
  userAlias: string
  avatarUrl?: string | null
  isMine: boolean
  parentId?: number | null
  parentAlias?: string | null
  createdAt: string
}

/** 找岛民 / 关注列表的轻量资料卡 */
export interface UserBrief {
  userNo: string
  nickname: string
  bio: string | null
  avatarUrl?: string | null
  postCount: number
  followerCount: number
  followingCount: number
  isFollowing: boolean
  isSelf: boolean
}

export interface MoodRecord {
  id: number
  moodCode: MoodCode
  intensity: number
  note: string | null
  recordedDate: string
  occurredAt: string
}

export interface CopyItem {
  key: string
  content: string
}

export interface QuoteItem {
  content: string
}

export interface KeeperSession {
  sessionId: number
  sessionNo: string
  mode: KeeperMode
}

export interface KeeperMessage {
  seqNo: number
  role: 1 | 2
  content: string
  createdAt?: string
  finishStatus?: number
  riskLevel?: number
  blocked?: boolean
  referencePostId?: number | null
}

export interface Hotline {
  id?: number
  name: string
  phone: string
  serviceHours?: string | null
}

export interface KeeperReply {
  userMessage: KeeperMessage
  reply: KeeperMessage | null
  riskLevel: number
  blocked: boolean
  hotline: Hotline | null
}

export interface NotificationItem {
  id: number
  type: string
  actorAlias?: string | null
  actorAvatarUrl?: string | null
  postId?: number | null
  postTitle?: string | null
  isRead: boolean
  createdAt: string
}

export interface BayState {
  count: number
  lights: { lightId: string; moodCode: string }[]
  breath: { inhaleMs: number; exhaleMs: number; epochMs: number }
}

export interface BayPresence {
  lightId: string
  count: number
}

export type ReportReason = 'harassment' | 'privacy' | 'spam' | 'self_harm' | 'other'

/* ------------------------------ 拾贝 ------------------------------ */
export interface Glimmer {
  id: number
  capsuleCode: string | null
  content: string | null
  moodCode: MoodCode | null
  noteDate: string
}

/* ------------------------------ 避风湾 ------------------------------ */
export interface CareActivity {
  id: number
  code: string
  type: number
  name: string
  description: string
  config: Record<string, unknown>
}

export interface CareRecord {
  id: number
  durationSec: number | null
  isCompleted: boolean
}

/* ------------------------------ 灯塔来信 ------------------------------ */
export type LetterStatus = 'locked' | 'due' | 'read'

export interface Letter {
  id: number
  daysLeft: number
  deliverAt: string
  status: LetterStatus
  content: string | null
}

export interface LetterOpen {
  id: number
  content: string
  createdAt: string
  readAt: string
}

/* ------------------------------ 我的岛 ------------------------------ */
export interface MyPost {
  id: number
  postNo: string
  postType: PostType
  title: string | null
  excerpt: string | null
  quote: string | null
  status: number
  isAnonymous: boolean
  tags: Tag[]
  waveCount: number
  fireCount: number
  publishedAt: string | null
  reviewNote: string | null
  updatedAt: string | null
}

export interface PostCreated {
  id: number
  status: number
  postNo: string
}

export interface PostWritePayload {
  clientUuid?: string
  postType: PostType
  title?: string
  stageReef?: string
  stageAnchor?: string
  stageCoast?: string
  content?: string
  quote?: string
  isAnonymous: boolean
  tagIds: number[]
  submit: boolean
}

/* ------------------------------ 笔友信箱 ------------------------------ */
export interface PenPalSummary {
  conversationId: number
  alias: string
  lastLetterAt: string | null
  onTheWay: number
}

export interface IncomingLight {
  id: number
  createdAt: string
}

export interface PenLightResult {
  status: 'pending' | 'matched'
}

export interface AcceptLight {
  conversationId: number
}

export interface PenLetter {
  id: number
  mine: boolean
  content: string
  deliverAt: string
  readLight: boolean
}

export interface PenLetters {
  items: PenLetter[]
  onTheWay: number
}

export interface PenLetterSent {
  id: number
  deliverAt: string
}

/* ------------------------------ 后台管理员 ------------------------------ */
export interface AdminView {
  id: number
  adminNo: string
  username: string
  displayName: string
  role: string
}

export interface AdminLoginData {
  token: string
  expiresAt: string
  admin: AdminView
}

export interface AdminKeeperSessionItem {
  id: number
  sessionNo: string
  userId: number
  userNo: string | null
  nickname: string
  userAvatarUrl?: string | null
  mode: string
  serviceMode: number
  status: number
  moodCode: string | null
  startedAt: string
  lastActiveAt: string | null
  lastMessage: string | null
  lastMessageAt: string | null
  unreadCount: number
}

export interface AdminKeeperMood {
  moodCode: string
  intensity: number | null
  note: string | null
  occurredAt: string
}

export interface AdminKeeperGlimmer {
  content: string | null
  capsuleCode: string | null
  noteDate: string
}

export interface AdminKeeperUser {
  userNo: string
  nickname: string
  bio: string | null
  avatarUrl?: string | null
  registered: boolean
  createdAt: string
  postCount: number
  glimmerCount: number
  moodCount: number
  todayMood: string | null
  recentMoods: AdminKeeperMood[]
  recentGlimmers: AdminKeeperGlimmer[]
}

export interface AdminKeeperMessage {
  id: number
  seqNo: number
  role: number
  adminId: number | null
  content: string | null
  riskLevel: number
  blocked: boolean
  createdAt: string
}

export interface AdminKeeperSessionDetail {
  session: AdminKeeperSessionItem
  user: AdminKeeperUser
  messages: AdminKeeperMessage[]
}

export interface AdminKeeperReply {
  message: AdminKeeperMessage
  session: AdminKeeperSessionItem
}

/* ------------------------------ 公开资料 / 关注 ------------------------------ */
export interface UserProfileView {
  userNo: string
  nickname: string
  bio: string | null
  avatarUrl?: string | null
  profileVisibility: number
  albumVisibility: number
  profileVisible: boolean
  albumVisible: boolean
  createdAt: string | null
  postCount: number
  followerCount: number
  followingCount: number
  isSelf: boolean
  isFollowing: boolean
}

export interface ProfilePostItem {
  id: number
  postNo: string
  postType: PostType
  title: string | null
  excerpt: string | null
  quote: string | null
  publishedAt: string | null
}

export interface FollowState {
  following: boolean
  followerCount: number
  followingCount: number
}

/* ------------------------------ 私信 ------------------------------ */
export interface ConversationItem {
  id: number
  conversationNo: string
  peerUserNo: string | null
  peerNickname: string
  peerAvatarUrl?: string | null
  lastMessage: string | null
  lastMessageAt: string | null
}

export interface PrivateMessageItem {
  id: number
  seqNo: number
  mine: boolean
  content: string
  createdAt: string
}

/* ------------------------------ 月度来信 ------------------------------ */
export interface MonthlyLetterStats {
  posts: number
  glimmers: number
  moodDays: number
  dominantMood: string | null
  dominantMoodLabel: string | null
}

export interface MonthlyLetter {
  month: string
  title: string
  greeting: string
  paragraphs: string[]
  stats: MonthlyLetterStats
  quote: string | null
  closing: string
  empty: boolean
  generatedAt: string
}


/* ------------------------------ 后台内容审核 / 举报 ------------------------------ */
export interface AdminModerationSummary {
  pendingPosts: number
  publishedPosts: number
  rejectedPosts: number
  offlinePosts: number
  openReports: number
}

export interface AdminPostItem {
  id: number
  postNo: string
  postType: number
  title: string | null
  excerpt: string | null
  status: number
  isAnonymous: boolean
  authorNo: string | null
  authorNickname: string | null
  authorAvatarUrl?: string | null
  reviewNote: string | null
  createdAt: string | null
  publishedAt: string | null
  reportCount: number
}

export interface AdminPostDetail {
  item: AdminPostItem
  stageReef: string | null
  stageAnchor: string | null
  stageCoast: string | null
  content: string | null
  quote: string | null
  tags: Tag[]
  reviewedBy: number | null
  reviewedAt: string | null
}

export interface AdminPostStatusView {
  status: number
  reviewNote: string | null
}

export interface AdminReportItem {
  id: number
  targetType: number
  postId: number | null
  postNo: string | null
  postTitle: string | null
  postExcerpt: string | null
  reportedUserId: number | null
  reporterNo: string | null
  reporterNickname: string | null
  reporterAvatarUrl?: string | null
  reasonCode: string
  description: string | null
  status: number
  createdAt: string | null
  handledAt: string | null
  handleNote: string | null
}


/* ------------------------------ 头像 / 相册 / 隐私 ------------------------------ */
export interface UserPhoto {
  id: number
  url: string
  createdAt: string
}

export interface UserPhotos {
  visible: boolean
  isSelf: boolean
  photos: UserPhoto[]
}

export interface PrivacySettings {
  profileVisibility: number
  albumVisibility: number
}
