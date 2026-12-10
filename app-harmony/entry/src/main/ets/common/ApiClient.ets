// 模块：基础 · 接口客户端（ApiClient）
// 职责：所有接口调用、token 注入、统一错误解包
import http from '@ohos.net.http';
import { BusinessError } from '@ohos.base';
import { Config } from './Config';
import { TokenStore } from './TokenStore';

/**
 * 接口契约见 docs/api/API-spec.md：
 * - 统一响应包 { code, message, data }，code=0 成功，40101 未登录
 * - 鉴权头 Authorization: Bearer <token>
 * - 游标分页 ?cursor=&limit=
 *
 * 说明：HarmonyOS 的 http.RequestMethod 枚举没有 PATCH，且不能被字符串绕过，
 * 因此契约里的 PATCH 接口在服务端额外开放了 POST 兼容路由，客户端统一用 POST。
 */

export class ApiError extends Error {
  code: number;
  httpStatus: number;

  constructor(code: number, httpStatus: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.httpStatus = httpStatus;
  }
}

export interface ApiResponse<T> {
  code: number;
  message: string;
  data: T;
}

export interface HealthDatabase {
  schema?: string;
  roundTrip?: boolean;
  tableCount?: number;
}

export interface HealthResult {
  app?: string;
  status?: string;
  time?: string;
  database?: HealthDatabase;
}

// ---------- 1.1 身份 ----------
export interface IslandUser {
  id: number;
  userNo?: string;
  nickname?: string;
  bio?: string;
}

export interface LoginData {
  registered?: boolean;
  token: string;
  expiresAt?: string;
  user: IslandUser;
}

export class GuestLoginReq {
  nickname?: string;
}

export class UpdateMeReq {
  nickname?: string;
  bio?: string;
}

// ---------- 1.2 标签 ----------
export interface TagItem {
  id: number;
  code?: string;
  name: string;
  group?: number;
}

export interface TagListData {
  items: TagItem[];
}

// ---------- 1.3 海况 ----------
export interface MoodRecord {
  id: number;
  moodCode?: string;
  intensity?: number;
  note?: string;
  recordedDate?: string;
  occurredAt?: string;
}

export interface MoodListData {
  items: MoodRecord[];
}

export class CreateMoodReq {
  clientUuid: string = '';
  moodCode: string = '';
  intensity: number = 50;
  note?: string;
}

// ---------- 1.4 拾贝 ----------
export interface GlimmerItem {
  id: number;
  capsuleCode?: string;
  content?: string;
  moodCode?: string;
  noteDate?: string;
}

export interface GlimmerPage {
  items: GlimmerItem[];
  nextCursor?: number;
  hasMore?: boolean;
}

export class CreateGlimmerReq {
  clientUuid: string = '';
  capsuleCode?: string;
  content?: string;
  moodCode?: string;
}

// ---------- 1.5 篝火故事 / 漂流瓶 ----------
export interface PostTag {
  id: number;
  name: string;
}

export interface CopyItem {
  key: string;
  content: string;
}

export interface CopyList {
  items: CopyItem[];
}



export interface BayLight {
  lightId: string;
  moodCode: string;
}

export interface BayBreath {
  inhaleMs: number;
  exhaleMs: number;
  epochMs: number;
}

export interface BayState {
  count: number;
  lights: BayLight[];
  breath: BayBreath;
}

export interface BayPresenceResult {
  lightId: string;
  count: number;
}

export class BayPresenceReq {
  moodCode: string = '';
}


export interface PenLightInvitation {
  id: number;
  createdAt: string;
}

export interface PenLightResult {
  status: string;
}

export interface PenLightInvitationPage {
  items: PenLightInvitation[];
}

export interface PenPalPage {
  items: PenPalItem[];
}

export interface PenPalItem {
  conversationId: number;
  alias: string;
  lastLetterAt?: string;
  onTheWay: number;
}

export interface PenLetter {
  id: number;
  mine: boolean;
  content?: string;
  deliverAt: string;
  readLight: boolean;
}

export interface PenLetterPage {
  items: PenLetter[];
  onTheWay: number;
}

export interface PenLetterCreated {
  id: number;
  deliverAt: string;
}

export class PenLightReq {
  toUserNo: string = '';
}

export class PenLetterReq {
  content: string = '';
  clientUuid: string = '';
}

export interface LetterItem {
  id: number;
  daysLeft: number;
  deliverAt: string;
  status: string;
  content?: string;
}

export interface LetterPage {
  items: LetterItem[];
}

export interface LetterCreated {
  id: number;
  daysLeft: number;
  deliverAt: string;
  status: string;
}

export interface LetterContent {
  id: number;
  content: string;
  createdAt: string;
  readAt: string;
}

export class LetterCreateReq {
  content: string = '';
  days: number = 0;
}

export interface CommentItem {
  id: number;
  content: string;
  userAlias: string;
  isMine: boolean;
  createdAt: string;
}

export interface CommentPage {
  items: CommentItem[];
  nextCursor: number;
  hasMore: boolean;
}

export interface QuoteList {
  items: string[];
}

export class RegisterReq {
  loginName: string = '';
  password: string = '';
  nickname: string = '';
}

export class LoginReq {
  loginName: string = '';
  password: string = '';
}

export class CreateCommentReq {
  clientUuid: string = '';
  content: string = '';
}

export interface NotificationItem {
  id: number;
  type: string;
  actorAlias?: string;
  postId?: number;
  postTitle?: string;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationPage {
  items: NotificationItem[];
  nextCursor: number;
  hasMore: boolean;
}

export interface UnreadCount {
  count: number;
}

export interface PostItem {
  id: number;
  postNo?: string;
  postType?: number;
  title?: string;
  excerpt?: string;
  quote?: string;
  authorAlias?: string;
  isAnonymous?: boolean;
  tags?: PostTag[];
  waveCount?: number;
  fireCount?: number;
  publishedAt?: string;
  reviewNote?: string;
  updatedAt?: string;
  status?: number;
}

export interface PostDetailData extends PostItem {
  isMine?: boolean;
  stageReef?: string;
  stageAnchor?: string;
  stageCoast?: string;
  content?: string;
  myInteractions?: number[];
}

export interface PostPage {
  items: PostItem[];
  nextCursor?: number;
  hasMore?: boolean;
}

export interface PostCreated {
  id: number;
  status?: number;
  postNo?: string;
}

export interface InteractionResult {
  type?: number;
  count?: number;
  active?: boolean;
}

export class CreatePostReq {
  clientUuid: string = '';
  postType: number = 1;
  title?: string;
  stageReef?: string;
  stageAnchor?: string;
  stageCoast?: string;
  content?: string;
  quote?: string;
  isAnonymous: boolean = false;
  tagIds?: number[];
  submit: boolean = false;
}

// ---------- 1.6 避风湾 ----------
export interface SelfcareConfig {
  inhale_sec?: number;
  hold1_sec?: number;
  exhale_sec?: number;
  hold2_sec?: number;
  cycles?: number;
  inhale_rounds?: number;
  // 五感 / 音景活动的额外配置
  sense?: string;
  duration_sec?: number;
  loop?: boolean;
  asset_key?: string;
  default_volume?: number;
}

export interface SelfcareActivity {
  id: number;
  code?: string;
  type?: number;
  name: string;
  description?: string;
  config?: SelfcareConfig;
}

export interface SelfcareActivityList {
  items: SelfcareActivity[];
}

export interface SelfcareRecordCreated {
  id: number;
}

export class StartSelfcareReq {
  clientUuid: string = '';
  activityId: number = 0;
  startedAt: string = '';
}

export class FinishSelfcareReq {
  endedAt: string = '';
  isCompleted: boolean = true;
}

// ---------- 1.7 守岛人 ----------
export interface KeeperSessionData {
  sessionId: number;
  sessionNo?: string;
  mode?: string;
}

export interface KeeperMessage {
  seqNo: number;
  role: number;
  content: string;
  createdAt?: string;
  finishStatus?: number;
}

export interface HotlineItem {
  name: string;
  phone: string;
  serviceHours?: string;
}

export interface KeeperReplyData {
  userMessage?: KeeperMessage;
  reply?: KeeperMessage;
  riskLevel?: number;
  blocked?: boolean;
  hotline?: HotlineItem;
  referencePostId?: number;
}

export interface KeeperMessageList {
  items: KeeperMessage[];
}

export interface HotlineListData {
  items: HotlineItem[];
}

export class CreateSessionReq {
  mode: string = 'hug_only';
  moodRecordId?: number;
}

export class SendMessageReq {
  clientUuid: string = '';
  content: string = '';
}

// ---------- 1.8 安全 ----------
export interface ReportCreated {
  id: number;
}

export class ReportReq {
  targetType: number = 1;
  targetId: number = 0;
  reasonCode: string = 'other';
  description?: string;
}

export class ApiClient {
  private static resolvedBase: string = '';
  private static lastError: string = '';
  private static probeFailedAt: number = 0;

  /** 依次探测候选地址，第一个能通 /api/health 的地址会被记住 */
  static async resolveBase(): Promise<string> {
    if (ApiClient.resolvedBase.length > 0) {
      return ApiClient.resolvedBase;
    }
    // 刚失败过就先别让每个页面都等满 12 秒
    if (ApiClient.probeFailedAt > 0 && Date.now() - ApiClient.probeFailedAt < 8000) {
      throw new Error('后端不可达');
    }
    for (let i = 0; i < Config.BASE_CANDIDATES.length; i++) {
      const candidate: string = Config.BASE_CANDIDATES[i];
      try {
        await ApiClient.getRawFrom(candidate, '/api/health');
        ApiClient.resolvedBase = candidate;
        ApiClient.probeFailedAt = 0;
        return candidate;
      } catch (err) {
        ApiClient.lastError = candidate;
      }
    }
    ApiClient.probeFailedAt = Date.now();
    throw new Error('后端不可达，最后尝试：' + ApiClient.lastError);
  }

  static methodGet(): http.RequestMethod {
    return http.RequestMethod.GET;
  }

  /** 把 /api/xxx 拼成完整地址，给图片等直接用 URL 的场景 */
  static absoluteUrl(path: string): string {
    if (path.startsWith('http')) {
      return path;
    }
    return ApiClient.resolvedBase + path;
  }

  static currentBase(): string {
    return ApiClient.resolvedBase;
  }

  /** 返回原始响应文本，解析交给各业务方法，避免 ArkTS 泛型反序列化限制 */
  static getRawFrom(base: string, path: string): Promise<string> {
    return new Promise<string>((resolve: (value: string) => void, reject: (reason: Object) => void) => {
      const request = http.createHttp();
      request.request(base + path, {
        method: http.RequestMethod.GET,
        connectTimeout: Config.CONNECT_TIMEOUT,
        readTimeout: Config.READ_TIMEOUT
      }, (err: BusinessError, res: http.HttpResponse) => {
        request.destroy();
        if (err) {
          reject(new ApiError(0, 0, err.message));
          return;
        }
        if (res.responseCode !== 200) {
          reject(new ApiError(0, res.responseCode, 'HTTP ' + res.responseCode));
          return;
        }
        resolve(res.result as string);
      });
    });
  }

  static async get(path: string): Promise<string> {
    const base: string = await ApiClient.resolveBase();
    return ApiClient.getRawFrom(base, path);
  }

  static async health(): Promise<HealthResult> {
    const text: string = await ApiClient.get('/api/health');
    const result: HealthResult = JSON.parse(text) as HealthResult;
    return result;
  }

  /** 32 位随机串，用于 client_uuid 幂等 */
  static newClientUuid(): string {
    const chars: string = '0123456789abcdef';
    let out: string = '';
    for (let i = 0; i < 32; i++) {
      out += chars.charAt(Math.floor(Math.random() * 16));
    }
    return out;
  }

  static nowIso(): string {
    return new Date().toISOString();
  }

  /** 统一请求：拼鉴权头、解 { code, message, data }、401 清 token */
  static async request<T>(method: http.RequestMethod, path: string, body: Object | null): Promise<T> {
    const base: string = await ApiClient.resolveBase();
    const text: string = await ApiClient.sendRaw(base + path, method, body);
    const env: ApiResponse<T> = JSON.parse(text) as ApiResponse<T>;
    if (env.code !== 0) {
      if (env.code === 40101) {
        TokenStore.clear();
      }
      const message: string = env.message === undefined || env.message === null ? '请求未成功' : env.message;
      throw new ApiError(env.code, 0, message);
    }
    return env.data;
  }

  /** 页面统一用它把错误翻译成一句人话；需要区分登录/权限时按 code 判断 */
  static describeError(e: Object): string {
    if (e instanceof ApiError) {
      if (e.code === 40101) {
        return '登录已失效，重新登录一次';
      }
      if (e.code === 40301) {
        return '登录后才能继续';
      }
      if (e.code === 40401) {
        return '没有找到它';
      }
      if (e.code === 42901) {
        return '有点频繁，慢一点';
      }
      if (e.code === 40001) {
        return e.message;
      }
      return '海面信号不太好，等会儿再试';
    }
    return '海面信号不太好，等会儿再试';
  }

  private static sendRaw(url: string, method: http.RequestMethod, body: Object | null): Promise<string> {
    return new Promise<string>((resolve: (value: string) => void, reject: (reason: Error) => void) => {
      const request = http.createHttp();
      const header: Record<string, string> = { 'Content-Type': 'application/json; charset=utf-8' };
      const token: string = TokenStore.getToken();
      if (token.length > 0) {
        header['Authorization'] = 'Bearer ' + token;
      }
      const options: http.HttpRequestOptions = {
        method: method,
        header: header,
        connectTimeout: Config.CONNECT_TIMEOUT,
        readTimeout: Config.READ_TIMEOUT,
        expectDataType: http.HttpDataType.STRING
      };
      if (body !== null) {
        options.extraData = JSON.stringify(body);
      }
      request.request(url, options, (err: BusinessError, res: http.HttpResponse) => {
        request.destroy();
        if (err) {
          reject(new Error(err.message));
          return;
        }
        const text: string = res.result as string;
        // 业务错误码放在响应包里，这里只兜底彻底空的响应
        if ((res.responseCode >= 400 || res.responseCode < 200) && (text === undefined || text === null || text.length === 0)) {
          reject(new Error('HTTP ' + res.responseCode));
          return;
        }
        resolve(text === undefined || text === null ? '' : text);
      });
    });
  }

  private static pageQuery(cursor: number, limit: number, tagId: number): string {
    let query: string = '?limit=' + limit;
    if (cursor > 0) {
      query += '&cursor=' + cursor;
    }
    if (tagId > 0) {
      query += '&tagId=' + tagId;
    }
    return query;
  }

  // ===================== 1.1 身份 =====================
  static guestLogin(nickname: string): Promise<LoginData> {
    const req = new GuestLoginReq();
    if (nickname.length > 0) {
      req.nickname = nickname;
    }
    return ApiClient.request<LoginData>(http.RequestMethod.POST, '/api/auth/guest', req);
  }

  static me(): Promise<IslandUser> {
    return ApiClient.request<IslandUser>(http.RequestMethod.GET, '/api/users/me', null);
  }

  static updateMe(nickname: string, bio: string): Promise<IslandUser> {
    const req = new UpdateMeReq();
    if (nickname.length > 0) {
      req.nickname = nickname;
    }
    if (bio.length > 0) {
      req.bio = bio;
    }
    return ApiClient.request<IslandUser>(http.RequestMethod.POST, '/api/users/me', req);
  }

  // ===================== 1.2 标签 =====================
  static async tags(): Promise<TagItem[]> {
    const data: TagListData = await ApiClient.request<TagListData>(http.RequestMethod.GET, '/api/tags', null);
    return data === null || data.items === undefined ? [] : data.items;
  }

  // ===================== 1.3 海况 =====================
  static createMood(moodCode: string, intensity: number, note: string): Promise<MoodRecord> {
    const req = new CreateMoodReq();
    req.clientUuid = ApiClient.newClientUuid();
    req.moodCode = moodCode;
    req.intensity = intensity;
    if (note.length > 0) {
      req.note = note;
    }
    return ApiClient.request<MoodRecord>(http.RequestMethod.POST, '/api/moods', req);
  }

  static async listMoods(limit: number): Promise<MoodRecord[]> {
    const data: MoodListData =
      await ApiClient.request<MoodListData>(http.RequestMethod.GET, '/api/moods?limit=' + limit, null);
    return data === null || data.items === undefined ? [] : data.items;
  }

  // ===================== 1.4 拾贝 =====================
  static createGlimmer(capsuleCode: string, content: string, moodCode: string): Promise<GlimmerItem> {
    const req = new CreateGlimmerReq();
    req.clientUuid = ApiClient.newClientUuid();
    if (capsuleCode.length > 0) {
      req.capsuleCode = capsuleCode;
    }
    if (content.length > 0) {
      req.content = content;
    }
    if (moodCode.length > 0) {
      req.moodCode = moodCode;
    }
    return ApiClient.request<GlimmerItem>(http.RequestMethod.POST, '/api/glimmers', req);
  }

  static listGlimmers(cursor: number, limit: number): Promise<GlimmerPage> {
    return ApiClient.request<GlimmerPage>(http.RequestMethod.GET,
      '/api/glimmers' + ApiClient.pageQuery(cursor, limit, 0), null);
  }

  static deleteGlimmer(id: number): Promise<Object> {
    return ApiClient.request<Object>(http.RequestMethod.DELETE, '/api/glimmers/' + id, null);
  }

  // ===================== 1.5 篝火故事 =====================
  static createPost(req: CreatePostReq): Promise<PostCreated> {
    return ApiClient.request<PostCreated>(http.RequestMethod.POST, '/api/posts', req);
  }

  static submitPost(id: number): Promise<Object> {
    return ApiClient.request<Object>(http.RequestMethod.POST, '/api/posts/' + id + '/submit', null);
  }

  static feed(cursor: number, limit: number, tagId: number): Promise<PostPage> {
    return ApiClient.request<PostPage>(http.RequestMethod.GET,
      '/api/posts/feed' + ApiClient.pageQuery(cursor, limit, tagId), null);
  }

  static postDetail(id: number): Promise<PostDetailData> {
    return ApiClient.request<PostDetailData>(http.RequestMethod.GET, '/api/posts/' + id, null);
  }

  static mine(cursor: number, limit: number): Promise<PostPage> {
    return ApiClient.request<PostPage>(http.RequestMethod.GET,
      '/api/posts/mine' + ApiClient.pageQuery(cursor, limit, 0), null);
  }

  static addInteraction(postId: number, type: number): Promise<InteractionResult> {
    return ApiClient.request<InteractionResult>(http.RequestMethod.PUT,
      '/api/posts/' + postId + '/interactions/' + type, null);
  }

  static removeInteraction(postId: number, type: number): Promise<InteractionResult> {
    return ApiClient.request<InteractionResult>(http.RequestMethod.DELETE,
      '/api/posts/' + postId + '/interactions/' + type, null);
  }

  // ===================== 1.6 避风湾 =====================
  static async selfcareActivities(): Promise<SelfcareActivity[]> {
    const data: SelfcareActivityList =
      await ApiClient.request<SelfcareActivityList>(http.RequestMethod.GET, '/api/selfcare/activities', null);
    return data === null || data.items === undefined ? [] : data.items;
  }

  static startSelfcare(activityId: number): Promise<SelfcareRecordCreated> {
    const req = new StartSelfcareReq();
    req.clientUuid = ApiClient.newClientUuid();
    req.activityId = activityId;
    req.startedAt = ApiClient.nowIso();
    return ApiClient.request<SelfcareRecordCreated>(http.RequestMethod.POST, '/api/selfcare/records', req);
  }

  static finishSelfcare(recordId: number, isCompleted: boolean): Promise<Object> {
    const req = new FinishSelfcareReq();
    req.endedAt = ApiClient.nowIso();
    req.isCompleted = isCompleted;
    return ApiClient.request<Object>(http.RequestMethod.POST,
      '/api/selfcare/records/' + recordId + '/finish', req);
  }

  // ===================== 1.7 守岛人 =====================
  static createKeeperSession(mode: string, moodRecordId: number): Promise<KeeperSessionData> {
    const req = new CreateSessionReq();
    req.mode = mode;
    if (moodRecordId > 0) {
      req.moodRecordId = moodRecordId;
    }
    return ApiClient.request<KeeperSessionData>(http.RequestMethod.POST, '/api/keeper/sessions', req);
  }

  static sendKeeperMessage(sessionId: number, content: string): Promise<KeeperReplyData> {
    const req = new SendMessageReq();
    req.clientUuid = ApiClient.newClientUuid();
    req.content = content;
    return ApiClient.request<KeeperReplyData>(http.RequestMethod.POST,
      '/api/keeper/sessions/' + sessionId + '/messages', req);
  }

  static async listKeeperMessages(sessionId: number, afterSeq: number): Promise<KeeperMessage[]> {
    const data: KeeperMessageList = await ApiClient.request<KeeperMessageList>(http.RequestMethod.GET,
      '/api/keeper/sessions/' + sessionId + '/messages?afterSeq=' + afterSeq, null);
    return data === null || data.items === undefined ? [] : data.items;
  }

  static async hotlines(): Promise<HotlineItem[]> {
    const data: HotlineListData =
      await ApiClient.request<HotlineListData>(http.RequestMethod.GET, '/api/safety/hotlines', null);
    return data === null || data.items === undefined ? [] : data.items;
  }

  // ===================== 1.8 安全 =====================
  static report(targetType: number, targetId: number, reasonCode: string, description: string): Promise<ReportCreated> {
    const req = new ReportReq();
    req.targetType = targetType;
    req.targetId = targetId;
    req.reasonCode = reasonCode;
    if (description.length > 0) {
      req.description = description;
    }
    return ApiClient.request<ReportCreated>(http.RequestMethod.POST, '/api/reports', req);
  }

  static block(userId: number): Promise<Object> {
    return ApiClient.request<Object>(http.RequestMethod.POST, '/api/blocks/' + userId, null);
  }

  static unblock(userId: number): Promise<Object> {
    return ApiClient.request<Object>(http.RequestMethod.DELETE, '/api/blocks/' + userId, null);
  }

  // ===================== 1.9 我的岛 =====================
  static collected(cursor: number, limit: number): Promise<PostPage> {
    return ApiClient.request<PostPage>(http.RequestMethod.GET,
      '/api/posts/collected' + ApiClient.pageQuery(cursor, limit, 0), null);
  }

  // HarmonyOS 没有 PATCH，服务端同时接受 POST
  static updatePost(id: number, req: CreatePostReq): Promise<Object> {
    return ApiClient.request<Object>(http.RequestMethod.POST, '/api/posts/' + id, req);
  }

  static deletePost(id: number): Promise<Object> {
    return ApiClient.request<Object>(http.RequestMethod.DELETE, '/api/posts/' + id, null);
  }

  // ===================== 1.10 回声 =====================
  static listNotifications(cursor: number, limit: number): Promise<NotificationPage> {
    return ApiClient.request<NotificationPage>(http.RequestMethod.GET,
      '/api/notifications' + ApiClient.pageQuery(cursor, limit, 0), null);
  }

  static async unreadCount(): Promise<number> {
    const data: UnreadCount = await ApiClient.request<UnreadCount>(
      http.RequestMethod.GET, '/api/notifications/unread-count', null);
    return data === null ? 0 : data.count;
  }

  static markNotificationRead(id: number): Promise<Object> {
    return ApiClient.request<Object>(http.RequestMethod.POST, '/api/notifications/' + id + '/read', null);
  }

  static markAllNotificationsRead(): Promise<Object> {
    return ApiClient.request<Object>(http.RequestMethod.POST, '/api/notifications/read-all', null);
  }

  // ===================== 1.12 账号 =====================
  static register(loginName: string, password: string, nickname: string): Promise<LoginData> {
    const req = new RegisterReq();
    req.loginName = loginName;
    req.password = password;
    req.nickname = nickname;
    return ApiClient.request<LoginData>(http.RequestMethod.POST, '/api/auth/register', req);
  }

  static login(loginName: string, password: string): Promise<LoginData> {
    const req = new LoginReq();
    req.loginName = loginName;
    req.password = password;
    return ApiClient.request<LoginData>(http.RequestMethod.POST, '/api/auth/login', req);
  }

  // ===================== 1.13 语录 =====================
  static async quotes(scene: string, count: number): Promise<string[]> {
    const data = await ApiClient.request<QuoteList>(http.RequestMethod.GET,
      '/api/quotes?scene=' + scene + '&count=' + count, null);
    if (data === null || data.items === undefined) {
      return [];
    }
    return data.items;
  }

  // ===================== 1.15 界面文案 =====================
  static async copyTexts(): Promise<CopyItem[]> {
    const data = await ApiClient.request<CopyList>(http.RequestMethod.GET, '/api/copy', null);
    if (data === null || data.items === undefined) {
      return [];
    }
    return data.items;
  }

  // ===================== 1.14 留言 =====================
  static createComment(postId: number, content: string): Promise<CommentItem> {
    const req = new CreateCommentReq();
    req.clientUuid = ApiClient.newClientUuid();
    req.content = content;
    return ApiClient.request<CommentItem>(http.RequestMethod.POST,
      '/api/posts/' + postId + '/comments', req);
  }

  static listComments(postId: number, cursor: number, limit: number): Promise<CommentPage> {
    return ApiClient.request<CommentPage>(http.RequestMethod.GET,
      '/api/posts/' + postId + '/comments?cursor=' + cursor + '&limit=' + limit, null);
  }

  static deleteComment(postId: number, commentId: number): Promise<Object> {
    return ApiClient.request<Object>(http.RequestMethod.DELETE,
      '/api/posts/' + postId + '/comments/' + commentId, null);
  }




  // ===================== 1.18 笔友信箱 =====================
  static penLight(toUserNo: string): Promise<PenLightResult> {
    const req = new PenLightReq();
    req.toUserNo = toUserNo;
    return ApiClient.request<PenLightResult>(http.RequestMethod.POST, '/api/pens/lights', req);
  }

  static async penIncoming(): Promise<PenLightInvitation[]> {
    const data = await ApiClient.request<PenLightInvitationPage>(http.RequestMethod.GET,
      '/api/pens/lights/incoming', null);
    return data === null || data === undefined || data.items === undefined ? [] : data.items;
  }

  static penAccept(id: number): Promise<Object> {
    return ApiClient.request<Object>(http.RequestMethod.POST, '/api/pens/lights/' + id + '/accept', null);
  }

  static penDecline(id: number): Promise<Object> {
    return ApiClient.request<Object>(http.RequestMethod.POST, '/api/pens/lights/' + id + '/decline', null);
  }

  static async penPals(): Promise<PenPalItem[]> {
    const data = await ApiClient.request<PenPalPage>(http.RequestMethod.GET, '/api/pens', null);
    return data === null || data === undefined || data.items === undefined ? [] : data.items;
  }

  static penSendLetter(conversationId: number, content: string): Promise<PenLetterCreated> {
    const req = new PenLetterReq();
    req.content = content;
    req.clientUuid = ApiClient.newClientUuid();
    return ApiClient.request<PenLetterCreated>(http.RequestMethod.POST,
      '/api/pens/' + conversationId + '/letters', req);
  }

  static penLetters(conversationId: number): Promise<PenLetterPage> {
    return ApiClient.request<PenLetterPage>(http.RequestMethod.GET,
      '/api/pens/' + conversationId + '/letters?limit=50', null);
  }

  static penLightLetter(messageId: number): Promise<Object> {
    return ApiClient.request<Object>(http.RequestMethod.POST,
      '/api/pens/letters/' + messageId + '/light', null);
  }

  // ===================== 1.17 同频海湾 =====================
  static bayPresence(moodCode: string): Promise<BayPresenceResult> {
    const req = new BayPresenceReq();
    req.moodCode = moodCode;
    return ApiClient.request<BayPresenceResult>(http.RequestMethod.POST, '/api/bay/presence', req);
  }

  static bayState(): Promise<BayState> {
    return ApiClient.request<BayState>(http.RequestMethod.GET, '/api/bay/state', null);
  }

  static bayLeave(): Promise<Object> {
    return ApiClient.request<Object>(http.RequestMethod.POST, '/api/bay/leave', null);
  }

  // ===================== 1.16 灯塔来信 =====================
  static createLetter(content: string, days: number): Promise<LetterCreated> {
    const req = new LetterCreateReq();
    req.content = content;
    req.days = days;
    return ApiClient.request<LetterCreated>(http.RequestMethod.POST, '/api/letters', req);
  }

  static async letters(): Promise<LetterItem[]> {
    const data = await ApiClient.request<LetterPage>(http.RequestMethod.GET, '/api/letters', null);
    if (data === null || data.items === undefined) {
      return [];
    }
    return data.items;
  }

  static openLetter(id: number): Promise<LetterContent> {
    return ApiClient.request<LetterContent>(http.RequestMethod.POST,
      '/api/letters/' + id + '/open', null);
  }

  // ===================== 1.11 发现 =====================
  static searchPosts(q: string, cursor: number, limit: number): Promise<PostPage> {
    return ApiClient.request<PostPage>(http.RequestMethod.GET,
      '/api/search?q=' + encodeURIComponent(q) + '&cursor=' + cursor + '&limit=' + limit, null);
  }
}
