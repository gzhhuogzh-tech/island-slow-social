// 模块：页面 · 笔友信箱（PenPal）
// 职责：递灯结笔友、一天一封慢信、次日送达、点亮微光
import { router } from '@kit.ArkUI';
import { Theme } from '../common/Theme';
import { ApiClient, PenLetter, PenPalItem, PenLightInvitation } from '../common/ApiClient';
import { ImageCatalog } from '../common/ImageCatalog';
import { Copy } from '../common/Copy';
import { TokenStore } from '../common/TokenStore';
import { GlassButton, GlassCard, GlassLabel } from '../components/Glass';
import { ListCard } from '../components/ListCard';
import { SceneHero } from '../components/SceneHero';

/**
 * 笔友信箱：先递灯结缘，再一天一封慢信。
 * 没有即时聊天、没有已读回执，只有送达次日清晨的信和一枚微光。
 */
@Entry
@Component
struct PenPal {
  @StorageProp('imageTick') imageTick: number = 0;
  @State mode: string = 'box';
  @State incoming: PenLightInvitation[] = [];
  @State pals: PenPalItem[] = [];
  @State letters: PenLetter[] = [];
  @State onTheWay: number = 0;
  @State currentAlias: string = '';
  @State currentConversation: number = 0;
  @State draft: string = '';
  @State noInput: string = '';
  @State sending: boolean = false;
  @State loading: boolean = true;
  @State toast: string = '';

  aboutToAppear(): void {
    Theme.init(new Date().getHours());
    this.loadAll();
  }

  private async loadAll(): Promise<void> {
    if (!TokenStore.isRegistered()) {
      this.loading = false;
      return;
    }
    this.loading = true;
    try {
      this.incoming = await ApiClient.penIncoming();
      this.pals = await ApiClient.penPals();
    } catch (e) {
      this.toast = Copy.get('error.offline', '海面信号不太好，等会儿再试');
    }
    this.loading = false;
  }

  private async accept(id: number): Promise<void> {
    try {
      await ApiClient.penAccept(id);
      this.toast = '已经结成笔友，慢慢写吧。';
      await this.loadAll();
    } catch (e) {
      this.toast = '海面信号不太好，等会儿再试';
    }
  }

  private async decline(id: number): Promise<void> {
    try {
      await ApiClient.penDecline(id);
      await this.loadAll();
    } catch (e) {
      this.toast = '海面信号不太好，等会儿再试';
    }
  }

  private async sendLight(): Promise<void> {
    const no: string = this.noInput.trim().toUpperCase();
    if (no.length === 0 || this.sending) {
      return;
    }
    this.sending = true;
    try {
      const result = await ApiClient.penLight(no);
      this.toast = result.status === 'matched' ? '你们互相递了灯，已经结成笔友。' : '灯已经递出去了，等对方接。';
      this.noInput = '';
      this.mode = 'box';
      await this.loadAll();
    } catch (e) {
      this.toast = '岛号对不上，或者对方不方便收灯';
    }
    this.sending = false;
  }

  private async openPal(pal: PenPalItem): Promise<void> {
    this.currentAlias = pal.alias;
    this.currentConversation = pal.conversationId;
    await this.loadLetters();
    this.mode = 'letters';
  }

  private async loadLetters(): Promise<void> {
    try {
      const page = await ApiClient.penLetters(this.currentConversation);
      this.letters = page.items;
      this.onTheWay = page.onTheWay;
    } catch (e) {
      this.letters = [];
      this.toast = '海面信号不太好，等会儿再试';
    }
  }

  private async lightLetter(item: PenLetter): Promise<void> {
    try {
      await ApiClient.penLightLetter(item.id);
      await this.loadLetters();
    } catch (e) {
      this.toast = '海面信号不太好，等会儿再试';
    }
  }

  private async sendLetter(): Promise<void> {
    if (!TokenStore.isRegistered()) {
      this.toast = '登录后才能写信';
      return;
    }
    const text: string = this.draft.trim();
    if (text.length === 0 || this.sending) {
      return;
    }
    this.sending = true;
    try {
      await ApiClient.penSendLetter(this.currentConversation, text);
      this.draft = '';
      this.toast = '信已经交出去了，明天早上送到。';
      this.mode = 'letters';
      await this.loadLetters();
    } catch (e) {
      this.toast = '今天已经寄过一封了，明天再写';
    }
    this.sending = false;
  }

  build() {
    Stack({ alignContent: Alignment.BottomStart }) {
      Column() {
        SceneHero({
          image: ImageCatalog.pick('keeper', $rawfile('img/night_hero.jpg'), this.imageTick),
          heroHeight: 220,
          title: '笔友信箱',
          subtitle: '一天一封，第二天早上送到',
          showBack: true
        })

        if (!TokenStore.isRegistered()) {
          Column() {
            Text('登录后才能收灯、写信')
              .fontFamily(Theme.fontBody())
              .fontSize(14)
              .fontColor(Theme.textPrimary())
            GlassButton({
              label: '去登录',
              primary: true,
              onTap: () => router.pushUrl({ url: 'pages/Login', params: { mode: 'login' } })
            })
              .margin({ top: 16 })
          }
          .width('100%')
          .padding({ top: 60 })
          .alignItems(HorizontalAlign.Center)
        } else if (this.loading) {
          Text('正在打开信箱…')
            .fontFamily(Theme.fontBody())
            .fontSize(12)
            .fontColor(Theme.textTertiary())
            .margin({ top: 40 })
        } else {
          Scroll() {
            Column() {
              // 递灯入口
              Text('岛号：' + TokenStore.getUserNo())
                .fontFamily(Theme.fontBody())
                .fontSize(11)
                .fontColor(Theme.textTertiary())
              GlassButton({
                label: '递一盏灯 / 结为笔友',
                primary: false,
                onTap: () => {
                  this.mode = 'light';
                  this.toast = '';
                }
              })
                .margin({ top: 8 })

              // 待收的灯
              if (this.incoming.length > 0) {
                GlassLabel({ text: '有人给你递灯' })
                  .margin({ top: 26, bottom: 10 })
                ForEach(this.incoming, (item: PenLightInvitation) => {
                  Column() {
                    GlassCard({ useBlur: false, onTap: () => {
                    } }) {
                      Row() {
                        Column() {
                          Text('有一盏灯在等你回应')
                            .fontFamily(Theme.fontBody())
                            .fontSize(14)
                            .fontColor(Theme.textPrimary())
                          Text('接了之后，你们可以一天写一封信')
                            .fontFamily(Theme.fontBody())
                            .fontSize(11)
                            .fontColor(Theme.textTertiary())
                            .margin({ top: 4 })
                        }
                        .alignItems(HorizontalAlign.Start)
                        .layoutWeight(1)
                        Row({ space: 8 }) {
                          Text('先不接')
                            .fontFamily(Theme.fontBody())
                            .fontSize(11)
                            .fontColor(Theme.textTertiary())
                            .padding({ left: 10, right: 10, top: 8, bottom: 8 })
                            .onClick(() => {
                              this.decline(item.id);
                            })
                          Text('接灯')
                            .fontFamily(Theme.fontBody())
                            .fontSize(12)
                            .fontColor(Theme.accent())
                            .padding({ left: 12, right: 12, top: 8, bottom: 8 })
                            .onClick(() => {
                              this.accept(item.id);
                            })
                        }
                      }
                      .width('100%')
                    }
                  }
                  .width('100%')
                  .margin({ bottom: 10 })
                }, (item: PenLightInvitation) => item.id.toString())
              }

              // 我的笔友
              GlassLabel({ text: '我的笔友' })
                .margin({ top: 26, bottom: 10 })
              if (this.pals.length === 0) {
                Text('还没有笔友。把岛号告诉一个聊得来的人，互相递灯。')
                  .fontFamily(Theme.fontBody())
                  .fontSize(12)
                  .lineHeight(20)
                  .fontColor(Theme.textTertiary())
              } else {
                ForEach(this.pals, (pal: PenPalItem) => {
                  Column() {
                    ListCard({
                      badge: '笔友',
                      title: pal.alias,
                      summary: pal.onTheWay > 0
                        ? '我寄出的信在路上 · ' + pal.onTheWay + ' 封'
                        : (pal.lastLetterAt === undefined || pal.lastLetterAt.length === 0 ? '还没通过信' : '最近一封：' + pal.lastLetterAt.substring(0, 10)),
                      onTap: () => {
                        this.openPal(pal);
                      }
                    })
                  }
                  .width('100%')
                  .margin({ bottom: 10 })
                }, (pal: PenPalItem) => pal.conversationId.toString())
              }
            }
            .width('100%')
            .padding({ left: 18, right: 18, top: 18, bottom: 20 })
            .alignItems(HorizontalAlign.Start)
          }
          .layoutWeight(1)
          .scrollBar(BarState.Off)
        }
      }
      .width('100%')
      .height('100%')

      if (this.mode === 'light') {
        this.lightSheet()
      }
      if (this.mode === 'letters') {
        this.lettersSheet()
      }
      if (this.mode === 'write') {
        this.writeSheet()
      }

      if (this.toast.length > 0) {
        Text(this.toast)
          .fontFamily(Theme.fontBody())
          .fontSize(11)
          .fontColor(Theme.textPrimary())
          .padding({ left: 14, right: 14, top: 9, bottom: 9 })
          .borderRadius(16)
          .backgroundColor(Theme.glassStrong())
          .border({ width: 1, color: Theme.strokeColor() })
          .position({ x: '50%', y: '82%' })
          .translate({ x: -130, y: 0 })
          .onClick(() => {
            this.toast = '';
          })
      }
    }
    .width('100%')
    .height('100%')
    .backgroundColor(Theme.pageBg())
  }

  @Builder
  lightSheet() {
    Stack({ alignContent: Alignment.BottomStart }) {
      Column()
        .width('100%')
        .height('100%')
        .backgroundColor('rgba(6,12,28,0.5)')
        .onClick(() => {
          this.mode = 'box';
        })
      Column() {
        Row() {
          Text('递一盏灯')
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
              this.mode = 'box';
            })
        }
        .width('100%')

        Text('输入对方的岛号。两边都愿意，才会成为笔友。')
          .fontFamily(Theme.fontBody())
          .fontSize(12)
          .lineHeight(20)
          .fontColor(Theme.textSecondary())
          .margin({ top: 10 })

        TextInput({ text: this.noInput, placeholder: '例如 ISL-000002' })
          .width('100%')
          .height(46)
          .fontSize(15)
          .fontColor(Theme.textPrimary())
          .placeholderColor(Theme.textTertiary())
          .backgroundColor(Theme.field())
          .borderRadius(Theme.radiusInput())
          .padding({ left: 14, right: 14 })
          .margin({ top: 14 })
          .onChange((v: string) => {
            this.noInput = v;
          })

        GlassButton({
          label: this.sending ? '正在递灯…' : '递出去',
          primary: true,
          fullWidth: true,
          clickable: !this.sending && this.noInput.trim().length > 0,
          onTap: () => {
            this.sendLight();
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
  lettersSheet() {
    Stack({ alignContent: Alignment.BottomStart }) {
      Column()
        .width('100%')
        .height('100%')
        .backgroundColor('rgba(6,12,28,0.55)')
        .onClick(() => {
          this.mode = 'box';
        })
      Column() {
        Row() {
          Text(this.currentAlias)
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
              this.mode = 'box';
            })
        }
        .width('100%')

        if (this.onTheWay > 0) {
          Text('你的 ' + this.onTheWay + ' 封信正在路上，明天早上送到。')
            .fontFamily(Theme.fontBody())
            .fontSize(11)
            .fontColor(Theme.accent())
            .margin({ top: 8 })
        }

        Scroll() {
          Column() {
            if (this.letters.length === 0) {
              Text('还没有已送达的信。先写一封吧，慢一点也没关系。')
                .fontFamily(Theme.fontBody())
                .fontSize(12)
                .lineHeight(20)
                .fontColor(Theme.textTertiary())
                .margin({ top: 16 })
            } else {
              ForEach(this.letters, (item: PenLetter) => {
                Column() {
                  Text(item.mine ? '你写的' : '对方写的')
                    .fontFamily(Theme.fontBody())
                    .fontSize(10)
                    .fontColor(Theme.textTertiary())
                  Text(item.content === undefined ? '' : item.content)
                    .fontFamily(Theme.fontBody())
                    .fontSize(14)
                    .lineHeight(24)
                    .fontColor(Theme.textPrimary())
                    .width('100%')
                    .margin({ top: 6 })
                  Row() {
                    Text(item.deliverAt.substring(0, 10))
                      .fontFamily(Theme.fontBody())
                      .fontSize(10)
                      .fontColor(Theme.textTertiary())
                    Blank()
                    if (!item.mine) {
                      Text(item.readLight ? '微光亮着' : '点亮微光')
                        .fontFamily(Theme.fontBody())
                        .fontSize(11)
                        .fontColor(item.readLight ? Theme.textTertiary() : Theme.accent())
                        .onClick(() => {
                          if (!item.readLight) {
                            this.lightLetter(item);
                          }
                        })
                    }
                  }
                  .width('100%')
                  .margin({ top: 10 })
                }
                .alignItems(HorizontalAlign.Start)
                .width('100%')
                .padding({ top: 12, bottom: 12 })
                .border({ width: { bottom: 1 }, color: Theme.strokeColor() })
              }, (item: PenLetter) => item.id.toString())
            }
          }
          .width('100%')
        }
        .height(300)
        .scrollBar(BarState.Off)
        .margin({ top: 10 })

        Text('一天只能寄一封，明早送到')
          .fontFamily(Theme.fontBody())
          .fontSize(10)
          .fontColor(Theme.textTertiary())
          .margin({ top: 6 })

        GlassButton({
          label: this.sending ? '正在交出…' : '写一封信',
          primary: true,
          fullWidth: true,
          onTap: () => {
            this.mode = 'write';
          }
        })
          .margin({ top: 8 })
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
  writeSheet() {
    Stack({ alignContent: Alignment.BottomStart }) {
      Column()
        .width('100%')
        .height('100%')
        .backgroundColor('rgba(6,12,28,0.55)')
        .onClick(() => {
          this.mode = 'letters';
        })
      Column() {
        Row() {
          Text('写给 ' + this.currentAlias)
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
              this.mode = 'letters';
            })
        }
        .width('100%')

        TextArea({ text: this.draft, placeholder: '慢慢写，明早才会送到…' })
          .width('100%')
          .height(200)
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

        Text('每自然日只能寄一封，次日 07:00 送达')
          .fontFamily(Theme.fontBody())
          .fontSize(10)
          .fontColor(Theme.textTertiary())
          .margin({ top: 8 })

        GlassButton({
          label: this.sending ? '正在交出…' : '把信交出去',
          primary: true,
          fullWidth: true,
          clickable: !this.sending && this.draft.trim().length > 0,
          onTap: () => {
            this.sendLetter();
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
}
