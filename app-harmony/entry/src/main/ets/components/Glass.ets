// 模块：组件 · 玻璃材质与按钮（Glass）
// 职责：主/次/文字三态按钮、标签胶囊、玻璃卡片、区块小标题；全站点击反馈基线
import { Palette, Theme } from '../common/Theme';
import { Motion } from '../common/Motion';

/**
 * 设计基线（见《风格排版落地清单》5.1–5.3）：
 * - 主按钮：暖黄渐变 + 深色字 + 胶囊 + 轻暖光晕；按下 0.97
 * - 次按钮：透明 + 1vp 描边；按下同样回缩
 * - 文字按钮：纯文字 + 箭头，无边框
 * - 卡片：玻璃底 + 24 圆角 + 1vp 极淡描边；按下 0.985
 * blur 只给导航/页头/首屏主卡，列表卡不开。
 */

const INK_ON_WARM: string = '#4A3A30';

@Builder
function emptyBuilder() {
}

@Component
export struct GlassCard {
  @Prop strong: boolean = false;
  @Prop quiet: boolean = false;
  @Prop useBlur: boolean = false;
  @Prop innerPadding: number = 20;
  @BuilderParam content: () => void = emptyBuilder;
  onTap: () => void = () => {};

  @State pressed: boolean = false;

  build() {
    Column() {
      this.content()
    }
    .width('100%')
    .alignItems(HorizontalAlign.Start)
    .padding(this.innerPadding)
    .backgroundColor(this.quiet
      ? Theme.glassQuiet()
      : (this.strong ? Theme.glassStrong() : Theme.glass()))
    .borderRadius(Theme.radiusCard())
    .border({ width: 1, color: Theme.strokeColor() })
    .shadow({
      radius: Theme.shadowRadius(),
      color: Theme.shadowColor(),
      offsetX: 0,
      offsetY: Theme.shadowOffsetY()
    })
    .backdropBlur(this.useBlur ? 20 : 0)
    .scale({ x: this.pressed ? Motion.scalePressSoft() : 1, y: this.pressed ? Motion.scalePressSoft() : 1 })
    .onTouch((e: TouchEvent) => {
      if (e.type === TouchType.Down) {
        animateTo({ duration: Motion.pressIn(), curve: Motion.curvePress() }, () => {
          this.pressed = true;
        });
      } else if (e.type === TouchType.Up || e.type === TouchType.Cancel) {
        animateTo({ duration: Motion.pressOut(), curve: Motion.curvePress() }, () => {
          this.pressed = false;
        });
      }
    })
    .onClick(() => this.onTap())
  }
}

@Component
export struct GlassButton {
  @Prop label: string = '';
  /** 兼容旧调用：true 等同主按钮 */
  @Prop primary: boolean = true;
  /** 'primary' | 'secondary' | 'text'；留空时看 primary */
  @Prop variant: string = '';
  /** 'normal' | 'small' */
  @Prop btnSize: string = 'normal';
  @Prop clickable: boolean = true;
  @Prop fullWidth: boolean = false;
  @Prop arrow: boolean = false;
  onTap: () => void = () => {};

  @State pressed: boolean = false;

  private realVariant(): string {
    if (this.variant.length > 0) {
      return this.variant;
    }
    return this.primary ? 'primary' : 'secondary';
  }

  private isPrimary(): boolean {
    return this.realVariant() === 'primary';
  }

  build() {
    Row({ space: 6 }) {
      Text(this.clickable ? this.label : this.label)
        .fontFamily(Theme.fontBody())
        .fontSize(this.btnSize === 'small' ? 14 : 15)
        .fontWeight(this.isPrimary() ? FontWeight.Medium : FontWeight.Normal)
        .fontColor(this.isPrimary() ? INK_ON_WARM : Theme.textPrimary())
      if (this.arrow) {
        Text('→')
          .fontFamily(Theme.fontBody())
          .fontSize(this.btnSize === 'small' ? 13 : 14)
          .fontColor(this.isPrimary() ? INK_ON_WARM : Theme.accent())
      }
    }
    .justifyContent(FlexAlign.Center)
    .width(this.fullWidth ? '100%' : undefined)
    .height(this.btnSize === 'small' ? 38 : 48)
    .padding({ left: this.btnSize === 'small' ? 18 : 26, right: this.btnSize === 'small' ? 18 : 26 })
    .borderRadius(Theme.radiusPill())
    .linearGradient(this.isPrimary()
      ? { angle: 135, colors: [[Palette.fireCore, 0.0], [Palette.accent, 1.0]] }
      : { angle: 0, colors: [['rgba(0,0,0,0)', 0.0], ['rgba(0,0,0,0)', 1.0]] })
    .border(this.realVariant() === 'secondary'
      ? { width: 1, color: Theme.strokeColor() }
      : { width: 0, color: 'rgba(0,0,0,0)' })
    .shadow(this.isPrimary()
      ? { radius: 18, color: 'rgba(240,192,112,0.26)', offsetX: 0, offsetY: 8 }
      : { radius: 0, color: 'rgba(0,0,0,0)', offsetX: 0, offsetY: 0 })
    .opacity(this.clickable ? 1 : 0.4)
    .scale({ x: this.pressed ? Motion.scalePress() : 1, y: this.pressed ? Motion.scalePress() : 1 })
    .onTouch((e: TouchEvent) => {
      if (e.type === TouchType.Down && this.clickable) {
        animateTo({ duration: Motion.pressIn(), curve: Motion.curvePress() }, () => {
          this.pressed = true;
        });
      } else if (e.type === TouchType.Up || e.type === TouchType.Cancel) {
        animateTo({ duration: Motion.pressOut(), curve: Motion.curvePress() }, () => {
          this.pressed = false;
        });
      }
    })
    .onClick(() => {
      if (this.clickable) {
        this.onTap();
      }
    })
  }
}

@Component
export struct GlassPill {
  @Prop label: string = '';
  @Prop selected: boolean = false;
  @Prop pillSize: string = 'normal';
  onTap: () => void = () => {};

  @State pressed: boolean = false;

  build() {
    Text(this.label)
      .fontFamily(Theme.fontBody())
      .fontSize(this.pillSize === 'small' ? 11 : 12)
      .fontColor(this.selected ? Theme.accent() : Theme.textSecondary())
      .height(this.pillSize === 'small' ? 28 : 34)
      .padding({ left: 14, right: 14 })
      .textAlign(TextAlign.Center)
      .borderRadius(Theme.radiusPill())
      .backgroundColor(this.selected ? Theme.accentSoft() : Theme.glassQuiet())
      .border({ width: 1, color: this.selected ? 'rgba(240,192,112,0.42)' : Theme.strokeColor() })
      .scale({ x: this.pressed ? 0.96 : 1, y: this.pressed ? 0.96 : 1 })
      .onTouch((e: TouchEvent) => {
        if (e.type === TouchType.Down) {
          animateTo({ duration: Motion.pressIn(), curve: Motion.curvePress() }, () => {
            this.pressed = true;
          });
        } else if (e.type === TouchType.Up || e.type === TouchType.Cancel) {
          animateTo({ duration: Motion.pressOut(), curve: Motion.curvePress() }, () => {
            this.pressed = false;
          });
        }
      })
      .onClick(() => this.onTap())
  }
}

/** 区块小标题：安静的小字 + 字距 */
@Component
export struct GlassLabel {
  @Prop text: string = '';
  build() {
    Text(this.text)
      .fontFamily(Theme.fontBody())
      .fontSize(Theme.fontSizeCaption())
      .letterSpacing(1.5)
      .fontColor(Theme.textTertiary())
  }
}
