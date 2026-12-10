// 模块：组件 · 页头（PageHeader）
// 职责：两种页头变体的统一实现：纯文字 / 轻头图；返回按钮统一 44×44
import { router } from '@kit.ArkUI';
import { Theme } from '../common/Theme';
import { Motion } from '../common/Motion';

/**
 * 纯文字页头：返回 + 标题 + 可选副标题 + 可选右侧文字按钮。
 * 头图变体继续用 SceneHero；这个组件负责没有大图的页面，避免各页手写返回按钮。
 */
@Component
export struct PageHeader {
  @Prop title: string = '';
  @Prop subtitle: string = '';
  @Prop showBack: boolean = true;
  @Prop trailing: string = '';
  onBack: () => void = () => { router.back(); };
  onTrailing: () => void = () => {};

  @State backPressed: boolean = false;

  build() {
    Row() {
      Row() {
        if (this.showBack) {
          Text('‹')
            .fontSize(24)
            .fontColor(Theme.textPrimary())
            .width(44)
            .height(44)
            .textAlign(TextAlign.Center)
            .borderRadius(22)
            .backgroundColor(this.backPressed ? Theme.glassQuiet() : 'rgba(0,0,0,0)')
            .scale({ x: this.backPressed ? 0.92 : 1, y: this.backPressed ? 0.92 : 1 })
            .onTouch((e: TouchEvent) => {
              if (e.type === TouchType.Down) {
                animateTo({ duration: Motion.pressIn(), curve: Motion.curvePress() }, () => {
                  this.backPressed = true;
                });
              } else if (e.type === TouchType.Up || e.type === TouchType.Cancel) {
                animateTo({ duration: Motion.pressOut(), curve: Motion.curvePress() }, () => {
                  this.backPressed = false;
                });
              }
            })
            .onClick(() => this.onBack())
        }
        Column() {
          Text(this.title)
            .fontFamily(Theme.fontBody())
            .fontSize(Theme.fontSizeSection())
            .fontWeight(FontWeight.Medium)
            .lineHeight(Theme.lineHeightSection())
            .fontColor(Theme.textPrimary())
          if (this.subtitle.length > 0) {
            Text(this.subtitle)
              .fontFamily(Theme.fontBody())
              .fontSize(Theme.fontSizeSmall())
              .fontColor(Theme.textTertiary())
              .margin({ top: 2 })
          }
        }
        .alignItems(HorizontalAlign.Start)
        .layoutWeight(1)
        .margin({ left: this.showBack ? 4 : 0 })
      }
      .layoutWeight(1)

      if (this.trailing.length > 0) {
        Text(this.trailing)
          .fontFamily(Theme.fontBody())
          .fontSize(Theme.fontSizeSmall())
          .fontColor(Theme.accent())
          .height(44)
          .padding({ left: 12, right: 12 })
          .onClick(() => this.onTrailing())
      }
    }
    .width('100%')
    .padding({ left: 12, right: 18, top: 4, bottom: 4 })
    .alignItems(VerticalAlign.Center)
  }
}
