// 模块：基础 · 情绪基调（MoodTone）
// 职责：海况到整站情绪基调的映射

/**
 * 今日海况 → 整站情绪基调。
 * 不改变布局，只调光：底色偏移、光晕冷暖、粒子速度、文字明度。
 */
export class MoodTone {
  static code: string = '';
  private static loaded: boolean = false;

  static set(code: string): void {
    MoodTone.code = code;
    MoodTone.loaded = true;
  }

  static isLoaded(): boolean {
    return MoodTone.loaded;
  }

  /** 叠在页面底部的情绪色，透明代表不加 */
  static tintTop(): string {
    if (MoodTone.code === 'sunny_breeze') {
      return 'rgba(255,214,150,0.10)';
    }
    if (MoodTone.code === 'sea_fog') {
      return 'rgba(150,170,190,0.14)';
    }
    if (MoodTone.code === 'undercurrent') {
      return 'rgba(30,70,90,0.16)';
    }
    if (MoodTone.code === 'storm') {
      return 'rgba(10,20,45,0.28)';
    }
    return 'rgba(0,0,0,0)';
  }

  static tintBottom(): string {
    if (MoodTone.code === 'sunny_breeze') {
      return 'rgba(240,192,112,0.06)';
    }
    if (MoodTone.code === 'sea_fog') {
      return 'rgba(120,140,165,0.10)';
    }
    if (MoodTone.code === 'undercurrent') {
      return 'rgba(15,45,65,0.12)';
    }
    if (MoodTone.code === 'storm') {
      return 'rgba(5,10,30,0.22)';
    }
    return 'rgba(0,0,0,0)';
  }

  /** 光晕冷暖 */
  static glowWarm(): boolean {
    return MoodTone.code === 'sunny_breeze' || MoodTone.code === 'sea_fog' || MoodTone.code === '';
  }

  /** 光晕尺寸系数：低潮时收小，安静一点 */
  static glowScale(): number {
    if (MoodTone.code === 'undercurrent') {
      return 0.82;
    }
    if (MoodTone.code === 'storm') {
      return 0.7;
    }
    return 1;
  }

  /** 首页问候 */
  static greeting(hour: number): string {
    if (MoodTone.code === 'storm') {
      return '风雨大的时候，不用硬撑。';
    }
    if (MoodTone.code === 'undercurrent') {
      return '暗流里先别急着游，浮着就好。';
    }
    if (MoodTone.code === 'sea_fog') {
      return '雾里看不清，也是一种海。';
    }
    if (hour >= 22 || hour < 5) {
      return '夜里的海，比白天安静。';
    }
    if (hour < 11) {
      return '早上的风，还带着凉。';
    }
    return '今天的海面，看着还不错。';
  }

  static pageTint(): string {
    return MoodTone.tintTop() + '|' + MoodTone.tintBottom();
  }
}
