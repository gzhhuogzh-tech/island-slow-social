// 模块：基础 · 游客会话（Session）
// 职责：游客一键进入（带超时保护）
import { ApiClient, IslandUser, LoginData } from './ApiClient';
import { TokenStore } from './TokenStore';

/**
 * 游客登岛会话：
 * - 有超时保护，后端探测慢也不会把入口卡住
 * - 失败只返回 false，不抛错，页面照常放行
 */
export class Session {
  static async guestEntry(timeoutMs: number): Promise<boolean> {
    try {
      const login: LoginData | null = await Session.loginWithTimeout(timeoutMs);
      if (login === null || login === undefined || login.token === undefined || login.token.length === 0) {
        return false;
      }
      const user: IslandUser = login.user;
      TokenStore.setSession(login.token,
        user !== null && user !== undefined ? user.id : 0,
        user !== null && user !== undefined && user.nickname !== undefined ? user.nickname : '',
        user !== null && user !== undefined && user.userNo !== undefined ? user.userNo : '',
        login.expiresAt !== undefined ? login.expiresAt : '',
        login.registered === true);
      return true;
    } catch (err) {
      return false;
    }
  }

  private static loginWithTimeout(timeoutMs: number): Promise<LoginData | null> {
    return new Promise<LoginData | null>((resolve: (value: LoginData | null) => void) => {
      let settled: boolean = false;
      const timer: number = setTimeout(() => {
        if (!settled) {
          settled = true;
          resolve(null);
        }
      }, timeoutMs);
      ApiClient.guestLogin('').then((data: LoginData) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(data);
        }
      }).catch(() => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(null);
        }
      });
    });
  }
}
