// 模块：组件 · 设置面板（SettingsSheet）
// 职责：岛上设置：看岛名、改岛名、切昼夜、退出登录
import { router } from '@kit.ArkUI';
import { Theme } from '../common/Theme';
import { Prefs } from '../common/Prefs';
import { ApiClient } from '../common/ApiClient';
import { TokenStore } from '../common/TokenStore';
import { BuildInfo } from '../common/BuildInfo';
import { GlassButton, GlassPill, GlassLabel } from './Glass';

/**
 * 岛上设置：看岛名、改岛名、切昼夜、退出登录。
 * 岛名默认只读，点「改」才进编辑，避免注册后误改。
 */
@Component
export struct SettingsSheet {
  @Prop nickname: string = '';
  onClose: () => void = () => {};
  onThemeChanged: () => void = () => {};

  @State nameInput: string = '';
  @State editing: boolean = false;
  @State saving: boolean = false;
  @State toast: string = '';
  @State themeMode: number = 0;
  @State registered: boolean = false;

  aboutToAppear(): void {
    this.nameInput = this.nickname.length > 0 ? this.nickname : Prefs.getString('nickname', '');
    this.themeMode = Prefs.getNumber('themeMode', 0);
    this.registered = TokenStore.isRegistered();
  }

  private async saveName(): Promise<void> {
    if (this.nameInput.trim().length === 0) {
      this.toast = '岛名不能空着';
      return;
    }
    this.saving = true;
    try {
      await ApiClient.updateMe(this.nameInput.trim(), '');
      Prefs.setString('nickname', this.nameInput.trim());
      this.toast = '改好了';
      this.editing = false;
    } catch (e) {
      this.toast = '海面信号不太好，等会儿再试';
    }
    this.saving = false;
  }

  private setTheme(mode: number): void {
    this.themeMode = mode;
    Prefs.setNumber('themeMode', mode);
    Theme.init(new Date().getHours());
    this.onThemeChanged();
  }

  private logout(): void {
    TokenStore.clear();
    this.onClose();
    router.replaceUrl({ url: 'pages/Cover' });
  }

  build() {
    Stack({ alignContent: Alignment.BottomStart }) {
      Column()
        .width('100%')
        .height('100%')
        .backgroundColor('rgba(6,12,28,0.55)')
        .onClick(() => this.onClose())

      Column() {
        Row() {
          Text('岛上设置')
            .fontFamily(Theme.fontBody())
            .fontSize(18)
            .fontWeight(FontWeight.Medium)
            .fontColor(Theme.textPrimary())
          Blank()
          Text('✕')
            .fontSize(16)
            .fontColor(Theme.textTertiary())
            .padding(10)
            .onClick(() => this.onClose())
        }
        .width('100%')

        Row() {
          Column() {
            GlassLabel({ text: '岛名' })
            Text(this.nameInput.length > 0 ? this.nameInput : '还没有名字')
              .fontFamily(Theme.fontBody())
              .fontSize(16)
              .fontColor(Theme.textPrimary())
              .margin({ top: 6 })
          }
          .alignItems(HorizontalAlign.Start)
          .layoutWeight(1)
          Text(this.editing ? '取消' : '改')
            .fontFamily(Theme.fontBody())
            .fontSize(12)
            .fontColor(Theme.accent())
            .padding(10)
            .onClick(() => {
              this.editing = !this.editing;
              this.toast = '';
            })
        }
        .width('100%')
        .margin({ top: 22 })

        if (this.editing) {
          Row() {
            TextInput({ text: this.nameInput, placeholder: '新的岛名' })
              .layoutWeight(1)
              .height(44)
              .fontSize(15)
              .fontColor(Theme.textPrimary())
              .placeholderColor(Theme.textTertiary())
              .backgroundColor(Theme.glassQuiet())
              .borderRadius(Theme.radiusInput())
              .padding({ left: 14, right: 14 })
              .onChange((v: string) => {
                this.nameInput = v;
              })
            Text(this.saving ? '…' : '保存')
              .fontFamily(Theme.fontBody())
              .fontSize(13)
              .fontColor(Theme.accent())
              .padding({ left: 14, right: 10, top: 12, bottom: 12 })
              .onClick(() => {
                if (!this.saving) {
                  this.saveName();
                }
              })
          }
          .width('100%')
          .margin({ top: 12 })
        }

        Column() {
          GlassLabel({ text: '昼夜' })
          Row({ space: 8 }) {
            GlassPill({ label: '跟随时间', selected: this.themeMode === 0, onTap: () => this.setTheme(0) })
            GlassPill({ label: '晨雾', selected: this.themeMode === 1, onTap: () => this.setTheme(1) })
            GlassPill({ label: '星夜', selected: this.themeMode === 2, onTap: () => this.setTheme(2) })
          }
          .width('100%')
          .margin({ top: 8 })
        }
        .alignItems(HorizontalAlign.Start)
        .width('100%')
        .margin({ top: 22 })

        if (this.toast.length > 0) {
          Text(this.toast)
            .fontFamily(Theme.fontBody())
            .fontSize(11)
            .fontColor(Theme.textTertiary())
            .margin({ top: 10 })
        }

        if (this.registered) {
          GlassButton({
            label: '退出登录',
            primary: false,
            fullWidth: true,
            onTap: () => {
              this.logout();
            }
          })
            .margin({ top: 22 })
        }

        Text(this.registered ? '你正在用一个注册账号' : '现在是游客身份，木匣和留言需要登录')
          .fontFamily(Theme.fontBody())
          .fontSize(10)
          .fontColor(Theme.textTertiary())
          .margin({ top: 12 })

        Text('版本 ' + BuildInfo.VERSION + ' · ' + BuildInfo.TAG)
          .fontFamily(Theme.fontBody())
          .fontSize(9)
          .fontColor(Theme.textTertiary())
          .margin({ top: 6 })
      }
      .width('100%')
      .padding({ left: 22, right: 22, top: 22, bottom: 40 })
      .backgroundColor(Theme.glassStrong())
      .borderRadius({ topLeft: Theme.radiusSheet(), topRight: Theme.radiusSheet() })
      .border({ width: 1, color: Theme.strokeColor() })
      .backdropBlur(24)
    }
    .width('100%')
    .height('100%')
  }
}
