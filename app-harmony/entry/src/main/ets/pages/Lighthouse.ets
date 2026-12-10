// 模块：页面 · 灯塔来信（Lighthouse）
// 职责：给未来的自己写信，到期亮灯；未到期只看倒计时，拆开后读信
import { router } from '@kit.ArkUI';
import { Theme } from '../common/Theme';
import { ApiClient, LetterContent, LetterItem } from '../common/ApiClient';
import { ImageCatalog } from '../common/ImageCatalog';
import { Copy } from '../common/Copy';
import { TokenStore } from '../common/TokenStore';
import { GlassButton, GlassPill, GlassLabel } from '../components/Glass';
import { ListCard } from '../components/ListCard';
import { SceneHero } from '../components/SceneHero';
import { BottomBar } from '../components/BottomBar';

/**
 * 灯塔来信：墙上排着未亮的信，只显示还要等几天；亮的信可以拆开读。
 */
@Entry
@Component
struct Lighthouse {
  @StorageProp('imageTick') imageTick: number = 0;
  @State mode: string = 'wall';
  @State letters: LetterItem[] = [];
  @State loading: boolean = true;
  @State failed: boolean = false;
  @State days: number = 30;
  @State draft: string = '';
  @State sending: boolean = false;
  @State toast: string = '';
  @State readContent: string = '';
  @State readDate: string = '';

  aboutToAppear(): void {
    Theme.init(new Date().getHours());
    this.load();
  }

  onPageShow(): void {
    if (this.mode === 'wall') {
      this.load();
    }
  }

  private async load(): Promise<void> {
    this.loading = true;
    this.failed = false;
    try {
      this.letters = await ApiClient.letters();
    } catch (e) {
      this.failed = true;
    }
    this.loading = false;
  }

  private async send(): Promise<void> {
    if (!TokenStore.isRegistered()) {
      this.toast = '登录后才能给未来写信';
      return;
    }
    const text: string = this.draft.trim();
    if (text.length === 0 || this.sending) {
      return;
    }
    if (text.length > 2000) {
      this.toast = '信太长了，短一点也可以';
      return;
    }
    this.sending = true;
    try {
      await ApiClient.createLetter(text, this.days);
      this.draft = '';
      this.mode = 'wall';
      this.toast = '信已经放上灯塔，等它自己亮。';
      await this.load();
    } catch (e) {
      this.toast = Copy.get('error.offline', '海面信号不太好，等会儿再试');
    }
    this.sending = false;
  }

  private async openLetter(item: LetterItem): Promise<void> {
    if (item.status === 'locked') {
      this.toast = '还没到亮灯的时候';
      return;
    }
    try {
      const data: LetterContent = await ApiClient.openLetter(item.id);
      this.readContent = data.content;
      this.readDate = data.createdAt.substring(0, 10);
      this.mode = 'read';
      await this.load();
    } catch (e) {
      this.toast = Copy.get('error.offline', '海面信号不太好，等会儿再试');
    }
  }

  private dayLabel(daysLeft: number): string {
    if (daysLeft <= 0) {
      return '已经亮起来了';
    }
    return '距亮灯还有 ' + daysLeft + ' 天';
  }

  private statusLabel(status: string): string {
    if (status === 'due') {
      return '可以拆开了';
    }
    if (status === 'read') {
      return '已经拆开过';
    }
    return '还没到时间';
  }

  build() {
    Stack({ alignContent: Alignment.BottomEnd }) {
      Column() {
        // 顶部
        Row() {
          Text('‹')
            .fontSize(24)
            .fontColor(Theme.textOnImage())
            .width(40)
            .height(40)
            .textAlign(TextAlign.Center)
            .onClick(() => router.back())
          Blank()
          Text('灯塔来信')
            .fontFamily(Theme.fontBody())
            .fontSize(14)
            .letterSpacing(2)
            .fontColor(Theme.textOnImage())
            .padding({ right: 6 })
          Blank()
          Text('写一封')
            .fontFamily(Theme.fontBody())
            .fontSize(12)
            .fontColor(Theme.accent())
            .padding({ left: 10, right: 14, top: 10, bottom: 10 })
            .onClick(() => {
              this.mode = 'compose';
              this.toast = '';
            })
        }
        .width('100%')
        .padding({ left: 10, right: 6, top: 6 })
        .position({ x: 0, y: 0 })
        .zIndex(10)

        SceneHero({
          image: ImageCatalog.pick('cover.night', $rawfile('img/night_tower.jpg'), this.imageTick),
          heroHeight: 240,
          title: '灯塔',
          subtitle: '写给未来的自己，时间到了才亮'
        })

        Scroll() {
          Column() {
            if (this.loading) {
              Text('正在点亮灯塔…')
                .fontFamily(Theme.fontBody())
                .fontSize(12)
                .fontColor(Theme.textTertiary())
                .margin({ top: 36 })
            } else if (this.failed) {
              Column() {
                Text(TokenStore.isRegistered()
                  ? Copy.get('error.offline', '海面信号不太好，等会儿再试')
                  : '登录后才能看灯塔来信')
                  .fontFamily(Theme.fontBody())
                  .fontSize(12)
                  .fontColor(Theme.textTertiary())
                GlassButton({
                  label: TokenStore.isRegistered() ? '再试一次' : '去登录',
                  primary: TokenStore.isRegistered() ? false : true,
                  onTap: () => {
                    if (TokenStore.isRegistered()) {
                      this.load();
                    } else {
                      router.pushUrl({ url: 'pages/Login', params: { mode: 'login' } });
                    }
                  }
                })
                  .margin({ top: 12 })
              }
              .margin({ top: 44 })
            } else if (this.letters.length === 0) {
              Column() {
                Text('灯塔还暗着。')
                  .fontFamily(Theme.fontBody())
                  .fontSize(15)
                  .fontColor(Theme.textPrimary())
                Text('写一封给未来的自己，等它慢慢亮。')
                  .fontFamily(Theme.fontBody())
                  .fontSize(12)
                  .lineHeight(20)
                  .fontColor(Theme.textTertiary())
                  .margin({ top: 6 })
                GlassButton({
                  label: '写第一封',
                  primary: true,
                  onTap: () => {
                    this.mode = 'compose';
                  }
                })
                  .margin({ top: 18 })
              }
              .margin({ top: 48 })
            } else {
              ForEach(this.letters, (item: LetterItem) => {
                Column() {
                  ListCard({
                    badge: item.status === 'locked' ? '未亮' : (item.status === 'due' ? '亮了' : '读过'),
                    badgeAccent: item.status !== 'locked',
                    title: this.dayLabel(item.daysLeft),
                    summary: item.status === 'locked' ? '到那天，灯会自己亮' : this.statusLabel(item.status),
                    meta: '亮灯时间 ' + item.deliverAt.substring(0, 10),
                    onTap: () => {
                      this.openLetter(item);
                    }
                  })
                }
                .width('100%')
                .margin({ bottom: 10 })
              }, (item: LetterItem) => item.id.toString())
            }
          }
          .width('100%')
          .padding({ left: 18, right: 18, top: 20, bottom: 20 })
          .alignItems(HorizontalAlign.Start)
        }
        .layoutWeight(1)
        .scrollBar(BarState.Off)
      }
      .width('100%')
      .height('100%')

      // 写一封（底部弹层）
      if (this.mode === 'compose') {
        this.composeSheet()
      }

      // 读信（整页浮层）
      if (this.mode === 'read') {
        this.readSheet()
      }

      // 轻提示
      if (this.toast.length > 0) {
        Text(this.toast)
          .fontFamily(Theme.fontBody())
          .fontSize(11)
          .fontColor(Theme.textPrimary())
          .padding({ left: 14, right: 14, top: 9, bottom: 9 })
          .borderRadius(16)
          .backgroundColor(Theme.glassStrong())
          .border({ width: 1, color: Theme.strokeColor() })
          .position({ x: '50%', y: '78%' })
          .translate({ x: -110, y: 0 })
          .onClick(() => {
            this.toast = '';
          })
      }

      if (this.mode === 'wall') {
        BottomBar({ current: 'me' })
      }
        
    }
    .width('100%')
    .height('100%')
    .backgroundColor(Theme.pageBg())
  }

  @Builder
  composeSheet() {
    Stack({ alignContent: Alignment.BottomStart }) {
      Column()
        .width('100%')
        .height('100%')
        .backgroundColor('rgba(6,12,28,0.5)')
        .onClick(() => {
          this.mode = 'wall';
        })

      Column() {
        Row() {
          Text('写一封给未来的自己')
            .fontFamily(Theme.fontBody())
            .fontSize(16)
            .fontWeight(FontWeight.Medium)
            .fontColor(Theme.textPrimary())
          Blank()
          Text('✕')
            .fontSize(15)
            .fontColor(Theme.textTertiary())
            .padding(8)
            .onClick(() => {
              this.mode = 'wall';
            })
        }
        .width('100%')

        Text('什么时候亮灯')
          .fontFamily(Theme.fontBody())
          .fontSize(12)
          .fontColor(Theme.textSecondary())
          .margin({ top: 16, bottom: 8 })

        Row({ space: 8 }) {
          GlassPill({ label: '7 天', selected: this.days === 7, onTap: () => { this.days = 7; } })
          GlassPill({ label: '30 天', selected: this.days === 30, onTap: () => { this.days = 30; } })
          GlassPill({ label: '100 天', selected: this.days === 100, onTap: () => { this.days = 100; } })
          GlassPill({ label: '1 年', selected: this.days === 365, onTap: () => { this.days = 365; } })
        }
        .width('100%')

        TextArea({ text: this.draft, placeholder: '想对那时候的你说什么…' })
          .width('100%')
          .height(170)
          .fontSize(14)
          .fontColor(Theme.textPrimary())
          .placeholderColor(Theme.textTertiary())
          .backgroundColor(Theme.field())
          .borderRadius(Theme.radiusCard())
          .padding(14)
          .margin({ top: 14 })
          .onChange((v: string) => {
            this.draft = v;
          })

        Text(this.draft.length > 0 ? '还剩 ' + (2000 - this.draft.length) + ' 字' : '到点之前，谁也不能拆开')
          .fontFamily(Theme.fontBody())
          .fontSize(10)
          .fontColor(Theme.textTertiary())
          .margin({ top: 8 })

        GlassButton({
          label: this.sending ? '正在放上灯塔…' : '寄给未来的自己',
          primary: true,
          clickable: !this.sending && this.draft.trim().length > 0,
          fullWidth: true,
          onTap: () => {
            this.send();
          }
        })
          .margin({ top: 16 })
      }
      .width('100%')
      .padding({ left: 22, right: 22, top: 22, bottom: 34 })
      .backgroundColor(Theme.glassStrong())
      .borderRadius({ topLeft: Theme.radiusSheet(), topRight: Theme.radiusSheet() })
      .border({ width: 1, color: Theme.strokeColor() })
      .backdropBlur(24)
    }
    .width('100%')
    .height('100%')
  }

  @Builder
  readSheet() {
    Stack({ alignContent: Alignment.BottomStart }) {
      Column()
        .width('100%')
        .height('100%')
        .backgroundColor('rgba(6,12,28,0.55)')
        .onClick(() => {
          this.mode = 'wall';
        })

      Column() {
        GlassLabel({ text: '这封信亮了' })
        Text('写于 ' + this.readDate)
          .fontFamily(Theme.fontBody())
          .fontSize(11)
          .fontColor(Theme.textTertiary())
          .margin({ top: 4 })

        Scroll() {
          Text(this.readContent)
            .fontFamily(Theme.fontBody())
            .fontSize(15)
            .lineHeight(28)
            .fontColor(Theme.textPrimary())
            .width('100%')
        }
        .height(320)
        .scrollBar(BarState.Off)
        .margin({ top: 16 })

        GlassButton({
          label: '收好',
          primary: true,
          fullWidth: true,
          onTap: () => {
            this.mode = 'wall';
          }
        })
          .margin({ top: 12 })
      }
      .width('100%')
      .padding({ left: 22, right: 22, top: 24, bottom: 34 })
      .backgroundColor(Theme.glassStrong())
      .borderRadius({ topLeft: Theme.radiusSheet(), topRight: Theme.radiusSheet() })
      .border({ width: 1, color: Theme.strokeColor() })
      .backdropBlur(24)
    }
    .width('100%')
    .height('100%')
  }
}
