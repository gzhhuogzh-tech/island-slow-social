// 模块：基础 · 登录态存储（TokenStore）
// 职责：token 与用户信息的本地持久化
import { preferences } from '@kit.ArkData';
import { common } from '@kit.AbilityKit';

/**
 * token 与用户信息的本地持久化（@ohos.data.preferences）。
 * 由 EntryAbility.onCreate 调用 init() 注入 Context，之后各页可直接读取。
 * init 使用同步接口，页面首帧即可拿到缓存值；写盘失败不阻断 UI。
 */
const STORE_NAME: string = 'island_prefs';
const KEY_TOKEN: string = 'token';
const KEY_USER_ID: string = 'user_id';
const KEY_NICKNAME: string = 'nickname';
const KEY_USER_NO: string = 'user_no';
const KEY_EXPIRES_AT: string = 'expires_at';
const KEY_REGISTERED: string = 'registered';

export class TokenStore {
  private static store: preferences.Preferences | null = null;
  private static tokenCache: string = '';
  private static userIdCache: number = 0;
  private static nicknameCache: string = '';
  private static userNoCache: string = '';
  private static registeredCache: boolean = false;

  static init(context: common.Context): void {
    if (TokenStore.store !== null) {
      return;
    }
    try {
      const options: preferences.Options = { name: STORE_NAME };
      TokenStore.store = preferences.getPreferencesSync(context, options);
      TokenStore.tokenCache = TokenStore.readString(KEY_TOKEN);
      const idText: string = TokenStore.readString(KEY_USER_ID);
      TokenStore.userIdCache = idText.length > 0 ? parseInt(idText, 10) : 0;
      TokenStore.nicknameCache = TokenStore.readString(KEY_NICKNAME);
      TokenStore.userNoCache = TokenStore.readString(KEY_USER_NO);
      TokenStore.registeredCache = TokenStore.readString(KEY_REGISTERED) === '1';
    } catch (err) {
      // 偏好存储不可用时退化为内存态，应用仍可使用
      TokenStore.store = null;
    }
  }

  static getToken(): string {
    return TokenStore.tokenCache;
  }

  static getUserId(): number {
    return TokenStore.userIdCache;
  }

  static getNickname(): string {
    return TokenStore.nicknameCache;
  }

  static getUserNo(): string {
    return TokenStore.userNoCache;
  }

  static hasToken(): boolean {
    return TokenStore.tokenCache.length > 0;
  }

  /** 注册/登录用户为 true，游客为 false */
  static isRegistered(): boolean {
    return TokenStore.registeredCache;
  }

  /** 登岛成功后写入整套会话 */
  static setSession(token: string, userId: number, nickname: string, userNo: string, expiresAt: string, registered: boolean): void {
    TokenStore.tokenCache = token;
    TokenStore.userIdCache = userId;
    TokenStore.nicknameCache = nickname;
    TokenStore.userNoCache = userNo;
    TokenStore.registeredCache = registered;
    TokenStore.writeString(KEY_TOKEN, token);
    TokenStore.writeString(KEY_USER_ID, userId > 0 ? userId.toString() : '');
    TokenStore.writeString(KEY_NICKNAME, nickname);
    TokenStore.writeString(KEY_USER_NO, userNo);
    TokenStore.writeString(KEY_EXPIRES_AT, expiresAt);
    TokenStore.flush();
  }

  /** 401 或主动离岛时清空 */
  static clear(): void {
    TokenStore.tokenCache = '';
    TokenStore.userIdCache = 0;
    TokenStore.nicknameCache = '';
    TokenStore.userNoCache = '';
    TokenStore.writeString(KEY_TOKEN, '');
    TokenStore.writeString(KEY_USER_ID, '');
    TokenStore.writeString(KEY_NICKNAME, '');
    TokenStore.writeString(KEY_USER_NO, '');
    TokenStore.writeString(KEY_EXPIRES_AT, '');
    TokenStore.flush();
  }

  private static readString(key: string): string {
    const store: preferences.Preferences | null = TokenStore.store;
    if (store === null) {
      return '';
    }
    try {
      const value: preferences.ValueType = store.getSync(key, '');
      return value as string;
    } catch (err) {
      return '';
    }
  }

  private static writeString(key: string, value: string): void {
    const store: preferences.Preferences | null = TokenStore.store;
    if (store === null) {
      return;
    }
    try {
      store.putSync(key, value);
    } catch (err) {
      // 忽略写失败，内存态仍然正确
    }
  }

  private static flush(): void {
    const store: preferences.Preferences | null = TokenStore.store;
    if (store === null) {
      return;
    }
    try {
      store.flushSync();
    } catch (err) {
      // 忽略落盘失败
    }
  }
}
