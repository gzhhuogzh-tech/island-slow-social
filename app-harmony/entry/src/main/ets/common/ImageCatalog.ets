// 模块：基础 · 图片库（ImageCatalog）
// 职责：场景图片取用与缓存（/api/images）
import { ApiClient } from './ApiClient';

export interface SceneImage {
  key: string;
  scene: string;
  url: string;
  title?: string;
}

export interface SceneImageList {
  items: SceneImage[];
}

/**
 * 图片库：场景 → 图片地址由后端决定（app_image 表）。
 * 后端没返回时用 App 内置图兜底，所以断网也能看。
 */
export class ImageCatalog {
  private static map: Map<string, string> = new Map<string, string>();
  private static ready: boolean = false;
  private static task: Promise<void> | null = null;

  static async load(): Promise<void> {
    if (ImageCatalog.ready) {
      return;
    }
    if (ImageCatalog.task !== null) {
      await ImageCatalog.task;
      return;
    }
    ImageCatalog.task = ImageCatalog.fetch();
    await ImageCatalog.task;
    ImageCatalog.task = null;
  }

  private static async fetch(): Promise<void> {
    try {
      const data: SceneImageList = await ApiClient.request<SceneImageList>(
        ApiClient.methodGet(), '/api/images', null);
      for (let i = 0; i < data.items.length; i++) {
        const item: SceneImage = data.items[i];
        if (item.url !== undefined && item.url.length > 0) {
          ImageCatalog.map.set(item.scene, ApiClient.absoluteUrl(item.url));
        }
      }
      ImageCatalog.ready = true;
      AppStorage.setOrCreate('imageTick', Date.now());
    } catch (e) {
      // 静默失败，页面用内置图
    }
  }

  /** tick 只是为了让页面在图片库加载完后重新取值 */
  static pick(scene: string, fallback: Resource, tick: number): ResourceStr {
    const url: string | undefined = ImageCatalog.map.get(scene);
    if (url === undefined || url.length === 0) {
      return fallback;
    }
    return url;
  }
}
