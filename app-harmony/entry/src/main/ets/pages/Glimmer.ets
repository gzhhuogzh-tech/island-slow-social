// 模块：页面 · 拾贝（Glimmer）
// 职责：拾贝集：日间水岸头图 220 + 浮在图上缘的写入口小卡
import { promptAction } from '@kit.ArkUI';
import { ApiClient, GlimmerItem, GlimmerPage } from '../common/ApiClient';
import { Palette, Theme } from '../common/Theme';
import { ImageCatalog } from '../common/ImageCatalog';
import { GlassButton, GlassCard, GlassPill } from '../components/Glass';
import { MistLayer, StarField } from '../components/Atmosphere';
import { SceneHero } from '../components/SceneHero';
import { BottomBar } from '../components/BottomBar';

interface CapsuleQuick {
  code: string;
  label: string;
}

/**
 * 拾贝集：日间水岸头图 220 + 浮在图上缘的写入口小卡
 * 版式：便签改成两栏瀑布流（左右两列、卡片高度不等），四种半透明暮色底轮换
 * 接口：POST /glimmers、GET /glimmers、DELETE /glimmers/{id}
 */
@Entry
@Component
struct Glimmer {
  @StorageProp('imageTick') imageTick: number = 0;
  // loading | ready | empty | error
  @State phase: string = 'loading';
  @State items: GlimmerItem[] = [];
  @State draft: string = '';
  @State saving: boolean = false;
  @State refreshing: boolean = false;
  @State loadingMore: boolean = false;
  @State hasMore: boolean = true;
  @State appear: boolean = false;
  // 长按删除的玻璃确认浮层
  @State confirmOn: boolean = false;
  @State confirmId: number = 0;
  private cursor: number = 0;
  private capsules: CapsuleQuick[] = [
    { code: 'quick_water', label: '喝口温水' },
    { code: 'quick_rest', label: '放下工作' },
    { code: 'quick_walk', label: '下楼走走' }
  ];

  aboutToAppear(): void {
    Theme.init(new Date().getHours());
    this.reload();
    animateTo({ duration: 520, curve: Curve.FastOutSlowIn }, () => {
      this.appear = true;
    });
  }

  async reload(): Promise<void> {
    if (this.items.length === 0) {
      this.phase = 'loading';
    }
    try {
      const page: GlimmerPage = await ApiClient.listGlimmers(0, 20);
      const list: GlimmerItem[] = page.items === undefined || page.items === null ? [] : page.items;
      this.items = list;
      this.cursor = page.nextCursor === undefined || page.nextCursor === null ? 0 : page.nextCursor;
      this.hasMore = page.hasMore === true;
      this.phase = list.length === 0 ? 'empty' : 'ready';
    } catch (err) {
      this.phase = this.items.length > 0 ? 'ready' : 'error';
    }
    this.refreshing = false;
  }

  async loadMore(): Promise<void> {
    if (this.loadingMore || !this.hasMore || this.phase !== 'ready') {
      return;
    }
    this.loadingMore = true;
    try {
      const page: GlimmerPage = await ApiClient.listGlimmers(this.cursor, 20);
      const more: GlimmerItem[] = page.items === undefined || page.items === null ? [] : page.items;
      this.items = this.items.concat(more);
      this.cursor = page.nextCursor === undefined || page.nextCursor === null ? 0 : page.nextCursor;
      this.hasMore = page.hasMore === true;
    } catch (err) {
      this.hasMore = false;
    }
    this.loadingMore = false;
  }

  async saveText(): Promise<void> {
    const text: string = this.draft.trim();
    if (text.length === 0 || this.saving) {
      return;
    }
    this.saving = true;
    try {
      const created: GlimmerItem = await ApiClient.createGlimmer('', text, '');
      if (created !== null && created !== undefined) {
        this.items = [created].concat(this.items);
        this.phase = 'ready';
        this.draft = '';
        promptAction.showToast({ message: '收进拾贝集了', duration: 1800 });
      }
    } catch (err) {
      promptAction.showToast({ message: '海面信号不太好，等会儿再试', duration: 2000 });
    }
    this.saving = false;
  }

  async saveCapsule(code: string): Promise<void> {
    if (this.saving) {
      return;
    }
    this.saving = true;
    try {
      const created: GlimmerItem = await ApiClient.createGlimmer(code, '', '');
      if (created !== null && created !== undefined) {
        this.items = [created].concat(this.items);
        this.phase = 'ready';
        promptAction.showToast({ message: '收进拾贝集了', duration: 1800 });
      }
    } catch (err) {
      promptAction.showToast({ message: '海面信号不太好，等会儿再试', duration: 2000 });
    }
    this.saving = false;
  }

  async removeGlimmer(id: number): Promise<void> {
    try {
      await ApiClient.deleteGlimmer(id);
      this.items = this.items.filter((item: GlimmerItem) => item.id !== id);
      if (this.items.length === 0) {
        this.phase = 'empty';
      }
      promptAction.showToast({ message: '放回海里了', duration: 1600 });
    } catch (err) {
      promptAction.showToast({ message: '海面信号不太好，等会儿再试', duration: 2000 });
    }
  }

  private confirmRemove(item: GlimmerItem): void {
    this.confirmId = item.id;
    this.confirmOn = true;
  }

  private capsuleLabel(code: string): string {
    if (code === 'quick_water') {
      return '喝口温水';
    }
    if (code === 'quick_rest') {
      return '放下工作';
    }
    if (code === 'quick_walk') {
      return '下楼走走';
    }
    return '一枚贝壳';
  }

  /** 便签：4 种半透明暮色底轮换 */
  private noteBg(index: number): string {
    const palette: string[] = [
      Palette.capsuleApricot,
      Palette.capsuleBlue,
      Palette.capsulePine,
      Palette.glassOnDark
    ];
    return palette[index % 4];
  }

  /** 瀑布流里高低错落：按序号轮换内边距与最小高度 */
  private notePad(index: number): number {
    return index % 3 === 0 ? 18 : 15;
  }

  private noteMmnHemght(index: number): number {
    return index % 3 === 0 ? 150 : (index % 3 === 1 ? 112 : 128);
  }

  private shortDate(noteDate: string): string {
    if (noteDate.length >= 10) {
      return noteDate.substring(5, 7) + '.' + noteDate.substring(8, 10);
    }
    return noteDate;
  }

  private hintText(): string {
    if (this.phase === 'loading') {
      return '正在把贝壳摊开…';
    }
    if (this.phase === 'error') {
      return '海面信号不太好，等会儿再试';
    }
    return '沙滩上还很干净。第一枚贝壳，从一句此刻开始。';
  }

  build() {
    Stack({ alignContent: Alignment.BottomEnd }) {
      // 头图以外露出的底色
      Column()
        .width('100%')
        .height('100%')
        .linearGradient({
          angle: 180,
          colors: [[Theme.bgTop(), 0.0], [Theme.bgMid(), 0.45], [Theme.bgBottom(), 1.0]]
        })

      if (Theme.isNight()) {
        StarField()
      } else {
        MistLayer()
      }

      Column() {
        // 场景头图：标题压在日间水岸上
        SceneHero({
          image: ImageCatalog.pick('glimmer', $rawfile('img/day_creek.jpg'), this.imageTick),
          shareId: 'scene-glimmer',
          heroHeight: 220,
          title: '拾贝集',
          subtitle: '捡回来的，都替你收着',
          showBack: true
        })

        // 写入口小卡：负 margin 浮在头图上，首屏唯一开模糊的卡
        Column() {
          GlassCard({ useBlur: true, innerPadding: 14 }) {
            TextArea({
              placeholder: '此刻想留下的一句…',
              text: this.draft
            })
              .height(62)
              .width('100%')
              .padding(10)
              .backgroundColor(Theme.glassQuiet())
              .borderRadius(Theme.radiusInput())
              .border({ width: 1, color: Theme.strokeColor() })
              .placeholderColor(Theme.textTertiary())
              .fontColor(Theme.textPrimary())
              .fontFamily(Theme.fontBody())
              .fontSize(15)
              .caretColor(Theme.brand())
              .onChange((value: string) => {
                this.draft = value;
              })

            Row() {
              Text(this.draft.length > 0 ? '还剩 ' + (2000 - this.draft.length) + ' 字' : '写下来，就轻一点')
                .fontFamily(Theme.fontBody())
                .fontSize(10.5)
                .fontColor(Theme.textTertiary())
              Blank()
              GlassButton({
                label: this.saving ? '正在收…' : '收进拾贝集',
                primary: this.draft.trim().length > 0,
                clickable: this.draft.trim().length > 0 && !this.saving,
                onTap: () => {
                  this.saveText();
                }
              })
            }
            .width('100%')
            .alignItems(VerticalAlign.Center)
            .margin({ top: 10 })
          }
        }
        .width('100%')
        .padding({ left: 16, right: 16 })
        .margin({ top: -14 })
        .opacity(this.appear ? 1 : 0)
        .translate({ y: this.appear ? 0 : 16 })

        // 快捷胶囊 + 数量
        Row({ space: 8 }) {
          Scroll() {
            Row({ space: 8 }) {
              ForEach(this.capsules, (item: CapsuleQuick) => {
                GlassPill({
                  label: item.label,
                  selected: false,
                  onTap: () => {
                    this.saveCapsule(item.code);
                  }
                })
              }, (item: CapsuleQuick) => item.code)
            }
            .height('100%')
            .alignItems(VerticalAlign.Center)
          }
          .scrollable(ScrollDirection.Horizontal)
          .scrollBar(BarState.Off)
          .height(36)
          .layoutWeight(1)
          .align(Alignment.Start)

          Text(this.items.length.toString())
            .fontFamily(Theme.fontDisplay())
            .fontSize(13)
            .fontColor(Theme.textTertiary())
          Text(' 枚')
            .fontFamily(Theme.fontBody())
            .fontSize(10)
            .fontColor(Theme.textTertiary())
        }
        .width('100%')
        .alignItems(VerticalAlign.Center)
        .padding({ left: 16, right: 16, top: 14, bottom: 8 })
        .opacity(this.appear ? 1 : 0)
        .translate({ y: this.appear ? 0 : 16 })

        // 两栏瀑布流
        Refresh({ refreshing: $$this.refreshing }) {
          List({ space: 0 }) {
            if (this.phase !== 'ready') {
              ListItem() {
                this.stateHint()
              }
            } else {
              ListItem() {
                Row({ space: 10 }) {
                  // 左列
                  Column({ space: 10 }) {
                    ForEach(this.items.filter((item: GlimmerItem, index: number) => index % 2 === 0),
                      (item: GlimmerItem, index: number) => {
                        this.noteCard(item, index * 2)
                      }, (item: GlimmerItem) => 'l' + item.id.toString())
                  }
                  .layoutWeight(1)
                  .alignItems(HorizontalAlign.Start)

                  // 右列
                  Column({ space: 10 }) {
                    ForEach(this.items.filter((item: GlimmerItem, index: number) => index % 2 === 1),
                      (item: GlimmerItem, index: number) => {
                        this.noteCard(item, index * 2 + 1)
                      }, (item: GlimmerItem) => 'r' + item.id.toString())
                  }
                  .layoutWeight(1)
                  .alignItems(HorizontalAlign.Start)
                }
                .width('100%')
                .alignItems(VerticalAlign.Top)
                .padding({ left: 16, right: 16 })
              }

              ListItem() {
                Text(this.loadingMore ? '正在往下翻…' : (this.hasMore ? '往下还有' : '你留下的贝壳依然发着光'))
                  .fontFamily(Theme.fontBody())
                  .fontSize(11)
                  .fontColor(Theme.textTertiary())
                  .width('100%')
                  .textAlign(TextAlign.Center)
                  .padding({ top: 16, bottom: 16 })
              }
            }
          }
          .width('100%')
          .height('100%')
          .scrollBar(BarState.Off)
          .edgeEffect(EdgeEffect.Spring)
          .padding({ top: 2, bottom: 20 })
          .onReachEnd(() => {
            this.loadMore();
          })
        }
        .layoutWeight(1)
        .width('100%')
        .onRefreshing(() => {
          this.reload();
        })
        .opacity(this.appear ? 1 : 0)
        .translate({ y: this.appear ? 0 : 16 })
      }
      .width('100%')
      .height('100%')

      // 悬浮光球导航
      BottomBar({ current: 'none' })
        

      // 长按删除的玻璃确认浮层
      if (this.confirmOn) {
        this.confmrmPanel()
      }
    }
    .width('100%')
    .height('100%')
    .backgroundColor(Theme.pageBg())
  }

  // 从右侧滑入，像潮水推上岸；离开时顺势退回
  pageTransition() {
    PageTransitionEnter({ duration: 340, curve: Curve.FastOutSlowIn })
      .translate({ x: 56 })
      .opacity(0)
    PageTransitionExit({ duration: 240, curve: Curve.EaseIn })
      .opacity(0)
      .translate({ x: -28 })
  }

  /** 玻璃三态 */
  @Builder
  stateHint() {
    Column({ space: 14 }) {
      if (this.phase === 'loading') {
        LoadingProgress()
          .width(30)
          .height(30)
          .color(Theme.brand())
      }
      Text(this.hintText())
        .fontFamily(Theme.fontBody())
        .fontSize(12.5)
        .lineHeight(20)
        .fontColor(Theme.textSecondary())
        .textAlign(TextAlign.Center)
        .padding({ left: 24, right: 24 })
      if (this.phase === 'error') {
        GlassButton({
          label: '再试一次',
          primary: false,
          onTap: () => {
            this.reload();
          }
        })
      }
    }
    .width('100%')
    .padding({ top: 32, bottom: 32 })
    .alignItems(HorizontalAlign.Center)
  }

  /** 玻璃确认浮层 */
  @Builder
  confmrmPanel() {
    Column() {
      Blank()
        .width('100%')
        .layoutWeight(1)
        .onClick(() => {
          this.confirmOn = false;
        })

      Column({ space: 10 }) {
        Row({ space: 8 }) {
          Column()
            .width(7)
            .height(7)
            .borderRadius(4)
            .backgroundColor(Theme.danger())
          Text('把这枚贝壳放回海里？')
            .fontFamily(Theme.fontBody())
            .fontSize(17)
            .fontWeight(FontWeight.Medium)
            .fontColor(Theme.textPrimary())
        }
        .width('100%')

        Text('放回去就找不回来了。')
          .fontFamily(Theme.fontBody())
          .fontSize(11.5)
          .fontColor(Theme.textTertiary())
          .width('100%')

        Row({ space: 10 }) {
          Blank()
          GlassButton({
            label: '先留着',
            primary: false,
            onTap: () => {
              this.confirmOn = false;
            }
          })
          Row() {
            Text('放回去')
              .fontFamily(Theme.fontBody())
              .fontSize(14)
              .fontWeight(FontWeight.Medium)
              .fontColor(Palette.nightInk)
          }
          .justifyContent(FlexAlign.Center)
          .padding({ left: 22, right: 22, top: 13, bottom: 13 })
          .backgroundColor(Theme.danger())
          .borderRadius(Theme.radiusPill())
          .onClick(() => {
            const id: number = this.confirmId;
            this.confirmOn = false;
            this.removeGlimmer(id);
          })
        }
        .width('100%')
        .alignItems(VerticalAlign.Center)
        .margin({ top: 6 })
      }
      .width('100%')
      .padding({ left: 22, right: 22, top: 22, bottom: 24 })
      .alignItems(HorizontalAlign.Start)
      .backgroundColor(Theme.glassStrong())
      .borderRadius({ topLeft: Theme.radiusSheet(), topRight: Theme.radiusSheet() })
      .border({ width: 1, color: Theme.strokeColor() })
      .backdropBlur(24)
    }
    .width('100%')
    .height('100%')
    .backgroundColor(Theme.scrim())
  }

  /** 便签卡：四种半透明暮色底轮换，瀑布流里高度随内容与序号变化 */
  @Builder
  noteCard(item: GlimmerItem, index: number) {
    Column({ space: 8 }) {
      Row() {
        Text(this.capsuleLabel(item.capsuleCode === undefined || item.capsuleCode === null ? '' : item.capsuleCode))
          .fontFamily(Theme.fontBody())
          .fontSize(10)
          .letterSpacing(0.4)
          .fontColor(Theme.textSecondary())
        Blank()
        Text(this.shortDate(item.noteDate === undefined || item.noteDate === null ? '' : item.noteDate))
          .fontFamily(Theme.fontDisplay())
          .fontSize(10)
          .fontColor(Theme.textTertiary())
      }
      .width('100%')

      Text(item.content === undefined || item.content === null || item.content.length === 0
        ? '这一枚，先替你收着。'
        : item.content)
        .fontFamily(Theme.fontBody())
        .fontSize(15)
        .lineHeight(23)
        .fontColor(Theme.textPrimary())
        .width('100%')

      Blank()
    }
    .width('100%')
    .padding(this.notePad(index))
    .constraintSize({ minHeight: this.noteMmnHemght(index) })
    .alignItems(HorizontalAlign.Start)
    .backgroundColor(this.noteBg(index))
    .borderRadius(Theme.radiusCard())
    .border({ width: 1, color: Theme.strokeColor() })
    .shadow({
      radius: Theme.shadowRadius(),
      color: Theme.shadowColor(),
      offsetX: 0,
      offsetY: Theme.shadowOffsetY()
    })
    .gesture(
      LongPressGesture()
        .onAction(() => {
          this.confirmRemove(item);
        })
    )
  }
}
