// 模块：组件 · 登录提示（LoginPrompt）
// 职责：游客碰到需要登录的动作时弹出来的提示
import { router } from '@kit.ArkUI';
import { Theme } from '../common/Theme';
import { GlassButton } from './Glass';

/**
 * 游客碰到需要登录的动作时弹出来的提示。
 * 只提示，不拦截浏览；点了就去登录页。
 */
@Component
export struct LoginPrompt {
  @Prop reason: string = '登录后才能继续';
  onClose: () => void = () => {};

  build() {
    Stack({ alignContent: Alignment.BottomStart }) {
      Column()
        .width('100%')
        .height('100%')
        .backgroundColor('rgba(6,12,28,0.55)')
        .onClick(() => this.onClose())

      Column() {
        Text(this.reason)
          .fontFamily(Theme.fontBody())
          .fontSize(16)
          .fontWeight(FontWeight.Medium)
          .fontColor(Theme.textPrimary())
          .width('100%')
        Text('游客可以看、可以写一篇；木匣和留言要留个名字。')
          .fontFamily(Theme.fontBody())
          .fontSize(12)
          .lineHeight(20)
          .fontColor(Theme.textSecondary())
          .margin({ top: 8 })

        GlassButton({
          label: '去登录 / 注册',
          primary: true,
          fullWidth: true,
          onTap: () => {
            this.onClose();
            router.pushUrl({ url: 'pages/Login', params: { mode: 'login' } });
          }
        })
          .margin({ top: 18 })

        Text('先算了')
          .fontFamily(Theme.fontBody())
          .fontSize(12)
          .fontColor(Theme.textTertiary())
          .padding(12)
          .margin({ top: 6, bottom: 10 })
          .onClick(() => this.onClose())
      }
      .width('100%')
      .padding({ left: 22, right: 22, top: 22, bottom: 24 })
      .backgroundColor(Theme.glassStrong())
      .borderRadius({ topLeft: Theme.radiusSheet(), topRight: Theme.radiusSheet() })
      .border({ width: 1, color: Theme.strokeColor() })
      .backdropBlur(24)
    }
    .width('100%')
    .height('100%')
  }
}
