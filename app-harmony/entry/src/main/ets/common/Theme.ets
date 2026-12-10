// 模块：基础 · 主题令牌（Theme）
// 职责：颜色/圆角/间距/字号令牌，全站唯一来源
import { Prefs } from './Prefs';

/**
 * 设计 token v3 · 海雾与萤火
 * 依据 docs/design/tokens-glass-v3.md：玻璃承载 + 暖光点睛 + 大圆角 + 极淡阴影。
 * 昼夜两套值，Theme.night 由启动时按时间决定（19:00–06:00 为夜）。
 * 组件内禁止 #RRGGBB 字面量。
 */

export class Palette {
  // ===== 日间 · 晨雾海岸（已压暗一档，偏暮色）=====
  static readonly dayTop: string = '#B4C7D6';
  static readonly dayMid: string = '#CFDCE4';
  static readonly dayBottom: string = '#E4EBEF';
  static readonly dayGlow: string = '#F0C070';
  static readonly dayGlass: string = 'rgba(255,255,255,0.62)';
  static readonly dayGlassStrong: string = 'rgba(255,255,255,0.80)';
  static readonly dayGlassQuiet: string = 'rgba(255,255,255,0.38)';
  static readonly dayStroke: string = 'rgba(255,255,255,0.70)';
  static readonly dayInk: string = '#2F3A42';
  static readonly dayInkSoft: string = 'rgba(47,58,66,0.62)';
  static readonly dayInkFaint: string = 'rgba(47,58,66,0.40)';

  // ===== 夜间 · 星夜灯塔 =====
  static readonly nightTop: string = '#071027';
  static readonly nightMid: string = '#111F42';
  static readonly nightBottom: string = '#1E3155';
  static readonly nightGlass: string = 'rgba(255,255,255,0.08)';
  static readonly nightGlassStrong: string = 'rgba(16,26,54,0.58)';
  static readonly nightGlassQuiet: string = 'rgba(255,255,255,0.05)';
  static readonly nightStroke: string = 'rgba(255,255,255,0.14)';
  static readonly nightInk: string = '#F7F5F0';
  static readonly nightInkSoft: string = 'rgba(247,245,240,0.62)';
  static readonly nightInkFaint: string = 'rgba(247,245,240,0.40)';

  // ===== 共用 =====
  static readonly brand: string = '#6E8CA0';
  static readonly brandNight: string = '#8FA9C4';
  static readonly accent: string = '#F0C070';
  static readonly accentNight: string = '#FFD98A';
  static readonly accentWarm: string = '#E0A46A';
  static readonly sage: string = '#7F8A72';
  static readonly danger: string = 'rgba(200,110,90,0.90)';

  // ===== 兼容 v2 旧 token 名（值已切到 v3）=====
  static readonly paper: string = '#E4EBEF';
  static readonly paperLight: string = 'rgba(255,255,255,0.62)';
  static readonly paperMid: string = 'rgba(255,255,255,0.38)';
  static readonly paperShade: string = 'rgba(0,0,0,0.04)';
  static readonly ink: string = '#2F3A42';
  static readonly inkSoft: string = 'rgba(47,58,66,0.62)';
  static readonly inkFaint: string = 'rgba(47,58,66,0.40)';
  static readonly seaDeep: string = '#0B1533';
  static readonly seaMid: string = '#1E3155';
  static readonly seaLight: string = '#6E8CA0';
  static readonly foam: string = '#CFDCE4';
  static readonly skyDay: string = '#B4C7D6';
  static readonly skyDawn: string = '#F0C070';
  static readonly skyNight: string = '#071027';
  static readonly sand: string = '#D8C6A8';
  static readonly sandShade: string = '#B9A585';
  static readonly grass: string = '#5E6E58';
  static readonly grassDark: string = '#46523F';
  static readonly wood: string = '#6B5344';
  static readonly woodDark: string = '#4A3A30';
  static readonly fire: string = '#F0C070';
  static readonly fireCore: string = '#FFE9B8';
  static readonly moon: string = '#F7F5F0';
  static readonly coral: string = '#C98A6E';
  static readonly warmSand: string = '#E4EBEF';
  static readonly seaSalt: string = 'rgba(255,255,255,0.62)';
  static readonly pebbleMist: string = 'rgba(255,255,255,0.38)';
  static readonly coastalPine: string = '#6E8CA0';
  static readonly deepReef: string = '#0B1533';
  static readonly lighthouseAmber: string = '#F0C070';
  static readonly bayFogBlue: string = '#8FA9C4';
    static readonly bayDeep: string = '#79A6BA';
    static readonly bayStorm: string = '#9A9EAF';
    static readonly dayCanvas: string = '#F5F5F7';
    static readonly nightCanvas: string = '#0A0A0C';
    static readonly hairlineLight: string = 'rgba(0,0,0,0.07)';
    static readonly hairlineDark: string = 'rgba(255,255,255,0.10)';
    static readonly barTintLight: string = 'rgba(255,255,255,0.82)';
    static readonly barTintDark: string = 'rgba(16,16,20,0.74)';
  static readonly driftwoodCharcoal: string = '#2F3A42';
  static readonly kelpGray: string = 'rgba(47,58,66,0.62)';
  static readonly seafoamGray: string = 'rgba(47,58,66,0.40)';
  static readonly sunsetCoral: string = 'rgba(200,110,90,0.90)';
  static readonly abyssalNavy: string = '#071027';
  static readonly nightReef: string = '#111F42';
  static readonly bioluminescentTeal: string = '#8FA9C4';
  static readonly bonfireGold: string = '#FFD98A';
  static readonly moonlightWhite: string = '#F7F5F0';
  static readonly nightFog: string = 'rgba(247,245,240,0.62)';
  static readonly coastSunnyTop: string = '#B4C7D6';
  static readonly coastSunnyBottom: string = '#E4EBEF';
  static readonly coastUndercurrentTop: string = '#96A8B8';
  static readonly coastUndercurrentBottom: string = '#C9D3D8';
  static readonly coveTop: string = '#071027';
  static readonly coveBottom: string = '#1E3155';
  static readonly capsulePine: string = 'rgba(127,138,114,0.22)';
  static readonly capsuleApricot: string = 'rgba(224,164,106,0.22)';
  static readonly capsuleBlue: string = 'rgba(143,169,196,0.22)';
  static readonly widgetBase: string = 'rgba(255,255,255,0.55)';
  static readonly hairline: string = 'rgba(255,255,255,0.35)';
  static readonly hairlineSoft: string = 'rgba(255,255,255,0.18)';
  static readonly brandSoft: string = 'rgba(110,140,160,0.18)';
  static readonly accentSoft: string = 'rgba(240,192,112,0.18)';
  static readonly shadowFloat: string = 'rgba(0,0,0,0.06)';
  static readonly shadowNight: string = 'rgba(0,0,0,0.28)';
  static readonly glassOnDark: string = 'rgba(255,255,255,0.10)';
  static readonly scrim: string = 'rgba(7,16,39,0.55)';
}

export class Theme {
  /** 由 EntryAbility 在启动时设置：19:00–06:00 进星夜 */
  static night: boolean = false;

  static init(hour: number): void {
    const mode: number = Prefs.getNumber('themeMode', 0);
    if (mode === 1) {
      Theme.night = false;
    } else if (mode === 2) {
      Theme.night = true;
    } else {
      Theme.night = hour >= 19 || hour < 6;
    }
  }

  static isNight(): boolean {
    return Theme.night;
  }

  // ===== 背景 =====
  static bgTop(): string { return Theme.night ? Palette.nightTop : Palette.dayTop; }
  static bgMid(): string { return Theme.night ? Palette.nightMid : Palette.dayMid; }
  static bgBottom(): string { return Theme.night ? Palette.nightBottom : Palette.dayBottom; }
  static pageBg(): string { return Theme.night ? Palette.nightTop : Palette.dayBottom; }

  /** 页面底色：iOS 那种偏中性、不用渐变也能站得住的颜色 */
  static canvas(): string { return Theme.night ? Palette.nightCanvas : Palette.dayCanvas; }

  /** 贴底导航的毛玻璃底色 */
  static barTint(): string { return Theme.night ? Palette.barTintDark : Palette.barTintLight; }

  // ===== 玻璃 =====
  static glass(): string { return Theme.night ? Palette.nightGlass : Palette.dayGlass; }
  static glassStrong(): string { return Theme.night ? Palette.nightGlassStrong : Palette.dayGlassStrong; }
  static glassQuiet(): string { return Theme.night ? Palette.nightGlassQuiet : Palette.dayGlassQuiet; }

  /** 输入框底色：比玻璃更实，避免透出下层内容被毛玻璃糊成一团 */
  static field(): string {
    return Theme.night ? 'rgba(10,16,30,0.88)' : 'rgba(255,255,255,0.94)';
  }
  static surface(): string { return Theme.glass(); }
  static surfaceStrong(): string { return Theme.glassStrong(); }
  static surfaceSubtle(): string { return Theme.glassQuiet(); }
  static strokeColor(): string { return Theme.night ? Palette.nightStroke : Palette.dayStroke; }
  static hairline(): string { return Theme.strokeColor(); }
  static hairlineSoft(): string { return Theme.strokeColor(); }

  // ===== 文字 =====
  static textPrimary(): string { return Theme.night ? Palette.nightInk : Palette.dayInk; }
  static textSecondary(): string { return Theme.night ? Palette.nightInkSoft : Palette.dayInkSoft; }
  static textTertiary(): string { return Theme.night ? Palette.nightInkFaint : Palette.dayInkFaint; }
  static textOnDark(): string { return Palette.nightInk; }
  /** 压在图上的文字 */
  static textOnImage(): string { return '#F7F5F0'; }
  static textOnImageSoft(): string { return 'rgba(247,245,240,0.66)'; }
  static textOnImageFaint(): string { return 'rgba(247,245,240,0.45)'; }
  static textSecondaryOnDark(): string { return Palette.nightInkSoft; }

  // ===== 强调 =====
  static brand(): string { return Theme.night ? Palette.brandNight : Palette.brand; }
  static brandDeep(): string { return Theme.night ? Palette.nightMid : Palette.brand; }
  static accent(): string { return Theme.night ? Palette.accentNight : Palette.accent; }
  static accentWarm(): string { return Palette.accentWarm; }

  /** 海湾光点：颜色只由今日海况决定，不暴露身份 */
  static bayLight(moodCode: string): string {
    if (moodCode === 'sea_fog') {
      return Palette.bayFogBlue;
    }
    if (moodCode === 'undercurrent') {
      return Palette.bayDeep;
    }
    if (moodCode === 'storm') {
      return Palette.bayStorm;
    }
    return Palette.accentWarm;
  }
  static sage(): string { return Palette.sage; }
  static danger(): string { return Palette.danger; }
  static onBrand(): string { return Theme.night ? Palette.nightTop : '#FFFFFF'; }
  static brandSoft(): string { return Palette.brandSoft; }
  static accentSoft(): string { return Palette.accentSoft; }
  static glassOnDark(): string { return Palette.glassOnDark; }
  static scrim(): string { return Palette.scrim; }

  // ===== 形状 =====
  static radiusCard(): number { return 24; }
  static radiusSheet(): number { return 32; }
  static radiusInput(): number { return 16; }
  static radiusPill(): number { return 999; }
  static radiusNote(): number { return 20; }
  static radiusBubble(): number { return 20; }
  static radiusBubbleTail(): number { return 6; }
  static radiusTag(): number { return 12; }

  /** 兼容旧像素 API：不再用描边，全部返回 0 */
  static outline(): number { return 0; }
  static outlineColor(): string { return Theme.strokeColor(); }
  static shadowStep(): number { return 0; }
  static shadowBlock(): string { return 'rgba(0,0,0,0.04)'; }
  static px(): number { return 4; }

  // ===== 间距 =====
  static space1(): number { return 4; }
  static space2(): number { return 8; }
  static space3(): number { return 12; }
  static space4(): number { return 16; }
  static space5(): number { return 24; }
  static space6(): number { return 32; }

  // ===== 阴影 =====
  static shadowRadius(): number { return 32; }
  static shadowOffsetY(): number { return 8; }
  static shadowColor(): string { return Theme.night ? Palette.shadowNight : Palette.shadowFloat; }
  static shadowRadiusFloat(): number { return 40; }
  static shadowOffsetYFloat(): number { return 12; }

  // ===== 排版 =====
  /** 正文字体：系统无衬线，安静、可读 */
  static fontBody(): string { return 'HarmonyOS Sans'; }
  /** 品牌字标：保留像素字 */
  static fontDisplay(): string { return 'FusionPixel'; }
  static fontSizeTitle(): number { return 28; }
  static lineHeightTitle(): number { return 36; }
  static fontSizeSection(): number { return 20; }
  static lineHeightSection(): number { return 28; }
  static fontSizeBody(): number { return 16; }
  static lineHeightBody(): number { return 24; }
  static fontSizeSmall(): number { return 13; }
  static lineHeightSmall(): number { return 20; }
  static fontSizeCaption(): number { return 12; }
  static lineHeightCaption(): number { return 18; }
  static fontSizeStory(): number { return 16; }
  static lineHeightStory(): number { return 28; }
  static trackingWide(): number { return 1; }
  static trackingWordmark(): number { return 4; }
}
