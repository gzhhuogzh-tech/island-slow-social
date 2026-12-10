// 模块：组件 · 氛围层（星野/雾/光晕）（Atmosphere）
// 职责：氛围层：星野 / 雾 / 呼吸光晕 / 浮光粒子
import { Palette } from '../common/Theme';

/**
 * 氛围层：星野 / 雾 / 呼吸光晕 / 浮光粒子。
 * 全部只用 transform 与 opacity 驱动，不触发布局重算。
 */

/** 星野：固定星点 + 少量闪烁 */
@Component
export struct StarField {
  @Prop count: number = 52;
  @State twinkle: number = 0.55;

  private points: number[][] = [
    [6, 8], [14, 22], [22, 5], [31, 16], [39, 9], [47, 24], [55, 6], [63, 18],
    [71, 11], [79, 26], [88, 7], [94, 19], [11, 34], [27, 38], [43, 31], [59, 37],
    [75, 33], [91, 36], [18, 46], [36, 49], [52, 44], [68, 47], [84, 43], [96, 48],
    [8, 14], [25, 11], [41, 20], [57, 13], [73, 22], [89, 12]
  ];

  aboutToAppear(): void {
    animateTo({ duration: 3200, curve: Curve.EaseInOut, iterations: -1, playMode: PlayMode.Alternate }, () => {
      this.twinkle = 0.95;
    });
  }

  build() {
    Stack() {
      ForEach(this.points, (p: number[], index: number) => {
        Row()
          .width(index % 5 === 0 ? 2.4 : 1.6)
          .height(index % 5 === 0 ? 2.4 : 1.6)
          .borderRadius(2)
          .backgroundColor(Palette.nightInk)
          .opacity(index % 3 === 0 ? this.twinkle : 0.45)
          .position({ x: p[0] + '%', y: p[1] + '%' })
      }, (p: number[], index: number) => index.toString())
    }
    .width('100%')
    .height('100%')
    .hitTestBehavior(HitTestMode.None)
  }
}

/** 雾层：两层反向极慢漂移 */
@Component
export struct MistLayer {
  @State driftFar: number = -14;
  @State driftNear: number = 10;

  aboutToAppear(): void {
    animateTo({ duration: 30000, curve: Curve.EaseInOut, iterations: -1, playMode: PlayMode.Alternate }, () => {
      this.driftFar = 14;
    });
    animateTo({ duration: 20000, curve: Curve.EaseInOut, iterations: -1, playMode: PlayMode.Alternate }, () => {
      this.driftNear = -10;
    });
  }

  build() {
    Stack() {
      Column()
        .width('150%')
        .height(160)
        .translate({ x: this.driftFar })
        .linearGradient({
          angle: 90,
          colors: [['rgba(255,255,255,0.00)', 0.0], ['rgba(255,255,255,0.16)', 0.45], ['rgba(255,255,255,0.00)', 1.0]]
        })
      Column()
        .width('150%')
        .height(110)
        .translate({ x: this.driftNear })
        .margin({ top: 90 })
        .linearGradient({
          angle: 90,
          colors: [['rgba(255,255,255,0.00)', 0.0], ['rgba(255,255,255,0.10)', 0.5], ['rgba(255,255,255,0.00)', 1.0]]
        })
    }
    .width('100%')
    .height('100%')
    .hitTestBehavior(HitTestMode.None)
  }
}

/** 呼吸光晕：4 秒一次，透明度 0.6↔1.0、缩放 0.95↔1.05 */
@Component
export struct BreathGlow {
  @Prop diameter: number = 220;
  @Prop warm: boolean = true;
  @State glowOpacity: number = 0.6;
  @State glowScale: number = 0.95;

  aboutToAppear(): void {
    animateTo({ duration: 4000, curve: Curve.EaseInOut, iterations: -1, playMode: PlayMode.Alternate }, () => {
      this.glowOpacity = 1.0;
      this.glowScale = 1.05;
    });
  }

  build() {
    Column()
      .width(this.diameter)
      .height(this.diameter)
      .borderRadius(this.diameter / 2)
      .radialGradient({
        center: [this.diameter / 2, this.diameter / 2],
        radius: this.diameter / 2,
        colors: [
          [this.warm ? 'rgba(255,233,184,0.85)' : 'rgba(180,205,230,0.55)', 0.0],
          [this.warm ? 'rgba(255,217,138,0.45)' : 'rgba(150,180,215,0.28)', 0.38],
          [this.warm ? 'rgba(255,196,110,0.00)' : 'rgba(150,180,215,0.00)', 0.72]
        ]
      })
      .opacity(this.glowOpacity)
      .scale({ x: this.glowScale, y: this.glowScale })
      .hitTestBehavior(HitTestMode.None)
  }
}
