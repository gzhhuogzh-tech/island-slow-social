// 模块：基础 · 构建标识（BuildInfo）
// 职责：给设置页一个可肉眼核对的版本标记；每次交付新包时更新 TAG
export class BuildInfo {
  static readonly VERSION: string = '0.2.0';
  /** 每次交付更新：日期 + 本批改动关键词，用来确认设备上装的是不是最新包 */
  static readonly TAG: string = '2026-11-16 · 首屏/列表卡';
}
