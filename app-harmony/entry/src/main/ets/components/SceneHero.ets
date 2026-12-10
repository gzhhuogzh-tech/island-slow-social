// 模块：组件 · 场景头图（SceneHero）
// 职责：场景头图：整块 bleed 图片 + 底部暗角 + 压在图上的标题
import { router } from '@kit.ArkUI';
import { Theme } from '../common/Theme';

/**
 * 场景头图：整块 bleed 图片 + 底部暗角 + 压在图上的标题。
 * 每个模块用自己的场景图，避免全 App 只有一张岛。
 */
@Component
export struct SceneHero {
  @Prop image: ResourceStr;
  @Prop heroHeight: number = 260;
  @Prop title: string = '';
  @Prop subtitle: string = '';
  @Prop showBack: boolean = false;
  @Prop alignBottom: boolean = true;
  @Prop shareId: string = '';
  onBack: () => void = () => { router.back(); };

  build() {
    Stack({ alignContent: this.alignBottom ? Alignment.BottomStart : Alignment.TopStart }) {
      Image(this.image)
        .width('100%')
        .height(this.heroHeight)
        .objectFit(ImageFit.Cover)
        .interpolation(ImageInterpolation.High)
        .sharedTransition(this.shareId, {
          duration: 420,
          curve: Curve.FastOutSlowIn,
          type: SharedTransitionEffectType.Exchange
        })

      // 暗角，让文字压得住
      Column()
        .width('100%')
        .height(this.heroHeight)
        .linearGradient({
          angle: 180,
          colors: [
            ['rgba(6,12,28,0.45)', 0.0],
            ['rgba(6,12,28,0.05)', 0.42],
            ['rgba(6,12,28,0.72)', 1.0]
          ]
        })
        .hitTestBehavior(HitTestMode.None)

      // 返回
      if (this.showBack) {
        Row() {
          Text('‹')
            .fontSize(24)
            .fontColor('rgba(247,245,240,0.92)')
            .width(38)
            .height(38)
            .textAlign(TextAlign.Center)
            .borderRadius(19)
            .backgroundColor('rgba(255,255,255,0.12)')
            .backdropBlur(12)
            .border({ width: 1, color: 'rgba(255,255,255,0.18)' })
            .onClick(() => this.onBack())
        }
        .width('100%')
        .padding({ left: 16, top: 14 })
        .position({ x: 0, y: 0 })
      }

      // 标题
      Column() {
        Text(this.title)
          .fontFamily(Theme.fontBody())
          .fontSize(24)
          .fontWeight(FontWeight.Medium)
          .fontColor('#F7F5F0')
        if (this.subtitle.length > 0) {
          Text(this.subtitle)
            .fontFamily(Theme.fontBody())
            .fontSize(12)
            .fontColor('rgba(247,245,240,0.66)')
            .margin({ top: 6 })
        }
      }
      .alignItems(HorizontalAlign.Start)
      .width('100%')
      .padding({ left: 22, right: 22, bottom: 20 })
    }
    .width('100%')
    .height(this.heroHeight)
  }
}

/** 首页/列表里的小图卡：图片 + 压字，用来承载不同模块 */
@Component
export struct SceneTile {
  @Prop image: ResourceStr;
  @Prop label: string = '';
  @Prop caption: string = '';
  @Prop tileWidth: number = 156;
  @Prop tileHeight: number = 112;
  @Prop shareId: string = '';
  onTap: () => void = () => {};

  build() {
    Stack({ alignContent: Alignment.BottomStart }) {
      Image(this.image)
        .width(this.tileWidth)
        .height(this.tileHeight)
        .objectFit(ImageFit.Cover)
        .borderRadius(Theme.radiusCard())
        .sharedTransition(this.shareId, {
          duration: 420,
          curve: Curve.FastOutSlowIn,
          type: SharedTransitionEffectType.Exchange
        })
      Column()
        .width(this.tileWidth)
        .height(this.tileHeight)
        .borderRadius(Theme.radiusCard())
        .linearGradient({
          angle: 180,
          colors: [['rgba(6,12,28,0.00)', 0.35], ['rgba(6,12,28,0.62)', 1.0]]
        })
      Column() {
        Text(this.label)
          .fontFamily(Theme.fontBody())
          .fontSize(14)
          .fontWeight(FontWeight.Medium)
          .fontColor('#F7F5F0')
        if (this.caption.length > 0) {
          Text(this.caption)
            .fontFamily(Theme.fontBody())
            .fontSize(10)
            .fontColor('rgba(247,245,240,0.62)')
            .margin({ top: 2 })
        }
      }
      .alignItems(HorizontalAlign.Start)
      .padding({ left: 12, right: 12, bottom: 12 })
    }
    .width(this.tileWidth)
    .height(this.tileHeight)
    .borderRadius(Theme.radiusCard())
    .onClick(() => this.onTap())
  }
}
