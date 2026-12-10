// 模块：组件 · 列表卡模板（ListCard）
// 职责：统一列表卡结构：编号/状态 → 标题 → 摘要 → 元信息 → 标签 → 辅助
import { Theme } from '../common/Theme';
import { GlassCard } from './Glass';

/**
 * 列表卡统一模板（见《风格排版落地清单》5.3）：
 * 固定顺序，不按页面各写一套；列表卡不开 blur。
 */
@Component
export struct ListCard {
  /** 编号或状态点文案，如 No.01 / 待审 / 已读 */
  /** 可选场景图：列表第一张大卡用，其余不带图 */
  @Prop showImage: boolean = false;
  @Prop image: ResourceStr = $rawfile('img/day_island.jpg');
  @Prop imageHeight: number = 150;
  @Prop shareId: string = '';
  @Prop badge: string = '';
  @Prop badgeAccent: boolean = false;
  @Prop title: string = '';
  @Prop summary: string = '';
  @Prop meta: string = '';
  @Prop aux: string = '';
  @Prop tags: string[] = [];
  @Prop useBlur: boolean = false;
  onTap: () => void = () => {};

  build() {
    GlassCard({ useBlur: this.useBlur, innerPadding: 20, onTap: () => this.onTap() }) {
      Column() {
        if (this.showImage) {
          Image(this.image)
            .width('100%')
            .height(this.imageHeight)
            .objectFit(ImageFit.Cover)
            .borderRadius(18)
            .sharedTransition(this.shareId, {
              duration: 420,
              curve: Curve.FastOutSlowIn,
              type: SharedTransitionEffectType.Exchange
            })
            .margin({ bottom: 14 })
        }
        if (this.badge.length > 0) {
          Text(this.badge)
            .fontFamily(Theme.fontBody())
            .fontSize(Theme.fontSizeCaption())
            .letterSpacing(1)
            .fontColor(this.badgeAccent ? Theme.accent() : Theme.textTertiary())
            .padding({ left: 10, right: 10, top: 4, bottom: 4 })
            .borderRadius(Theme.radiusTag())
            .backgroundColor(this.badgeAccent ? Theme.accentSoft() : Theme.glassQuiet())
            .border({ width: 1, color: this.badgeAccent ? 'rgba(240,192,112,0.36)' : Theme.strokeColor() })
        }

        Text(this.title)
          .fontFamily(Theme.fontBody())
          .fontSize(17)
          .fontWeight(FontWeight.Medium)
          .lineHeight(24)
          .fontColor(Theme.textPrimary())
          .maxLines(2)
          .textOverflow({ overflow: TextOverflow.Ellipsis })
          .width('100%')
          .margin({ top: this.badge.length > 0 ? 10 : 0 })

        if (this.summary.length > 0) {
          Text(this.summary)
            .fontFamily(Theme.fontBody())
            .fontSize(Theme.fontSizeSmall())
            .lineHeight(Theme.lineHeightSmall())
            .fontColor(Theme.textSecondary())
            .maxLines(2)
            .textOverflow({ overflow: TextOverflow.Ellipsis })
            .width('100%')
            .margin({ top: 6 })
        }

        if (this.meta.length > 0) {
          Text(this.meta)
            .fontFamily(Theme.fontBody())
            .fontSize(Theme.fontSizeCaption())
            .fontColor(Theme.textTertiary())
            .width('100%')
            .margin({ top: 8 })
        }

        if (this.tags.length > 0) {
          Flex({ wrap: FlexWrap.Wrap }) {
            ForEach(this.tags, (tag: string) => {
              Text(tag)
                .fontFamily(Theme.fontBody())
                .fontSize(11)
                .fontColor(Theme.textSecondary())
                .padding({ left: 10, right: 10, top: 4, bottom: 4 })
                .borderRadius(Theme.radiusTag())
                .backgroundColor(Theme.glassQuiet())
                .margin({ right: 8, top: 6 })
            }, (tag: string) => tag)
          }
          .width('100%')
        }

        if (this.aux.length > 0) {
          Text(this.aux)
            .fontFamily(Theme.fontBody())
            .fontSize(Theme.fontSizeCaption())
            .fontColor(Theme.textTertiary())
            .width('100%')
            .margin({ top: 10 })
        }
      }
      .alignItems(HorizontalAlign.Start)
      .width('100%')
    }
  }
}
