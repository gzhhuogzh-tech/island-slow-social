// 模块：基础 · 本地设置（Prefs）
// 职责：本地设置：岛名、昼夜模式
import { common } from '@kit.AbilityKit';
import { preferences } from '@kit.ArkData';

/**
 * 本地设置（昵称、昼夜模式），用 preferences 同步读写。
 * EntryAbility.onCreate 里 init 一次即可。
 */
export class Prefs {
  private static prefs: preferences.Preferences | null = null;

  static init(ctx: common.UIAbilityContext): void {
    try {
      Prefs.prefs = preferences.getPreferencesSync(ctx, { name: 'island_settings' });
    } catch (e) {
      Prefs.prefs = null;
    }
  }

  static getNumber(key: string, def: number): number {
    if (Prefs.prefs === null) {
      return def;
    }
    try {
      return Prefs.prefs.getSync(key, def) as number;
    } catch (e) {
      return def;
    }
  }

  static setNumber(key: string, value: number): void {
    if (Prefs.prefs === null) {
      return;
    }
    try {
      Prefs.prefs.putSync(key, value);
      Prefs.prefs.flush();
    } catch (e) {
      // 忽略写入失败
    }
  }

  static getString(key: string, def: string): string {
    if (Prefs.prefs === null) {
      return def;
    }
    try {
      return Prefs.prefs.getSync(key, def) as string;
    } catch (e) {
      return def;
    }
  }

  static setString(key: string, value: string): void {
    if (Prefs.prefs === null) {
      return;
    }
    try {
      Prefs.prefs.putSync(key, value);
      Prefs.prefs.flush();
    } catch (e) {
      // 忽略写入失败
    }
  }
}
