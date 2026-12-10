// 模块：基础 · 界面文案（Copy）
// 职责：界面文案取用与缓存（/api/copy）
import { ApiClient, CopyItem } from './ApiClient';
import { MoodTone } from './MoodTone';

/**
 * 界面文案：从 /api/copy 取一次，缓存在内存里。
 * 页面用 Copy.get(key, 兜底)；取不到就用兜底，不让界面空掉。
 */
export class Copy {
  private static map: Map<string, string> = new Map<string, string>();
  private static ready: boolean = false;
  private static task: Promise<void> | null = null;

  static async load(): Promise<void> {
    if (Copy.ready) {
      return;
    }
    if (Copy.task !== null) {
      await Copy.task;
      return;
    }
    Copy.task = Copy.fetch();
    await Copy.task;
    Copy.task = null;
  }

  private static async fetch(): Promise<void> {
    try {
      const items: CopyItem[] = await ApiClient.copyTexts();
      for (let i = 0; i < items.length; i++) {
        Copy.map.set(items[i].key, items[i].content);
      }
      Copy.ready = true;
    } catch (e) {
      // 静默失败，页面用兜底
    }
  }

  static get(key: string, fallback: string): string {
    const v: string | undefined = Copy.map.get(key);
    return v === undefined || v.length === 0 ? fallback : v;
  }

  /** 问候语：先看当天海况，再看时段 */
  static greeting(moodCode: string, hour: number): string {
    if (moodCode.length > 0) {
      return Copy.get('greeting.' + moodCode, MoodTone.greeting(hour));
    }
    if (hour >= 22 || hour < 5) {
      return Copy.get('greeting.night', MoodTone.greeting(hour));
    }
    if (hour < 11) {
      return Copy.get('greeting.morning', MoodTone.greeting(hour));
    }
    return Copy.get('greeting.day', MoodTone.greeting(hour));
  }
}
