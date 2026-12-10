// 模块：页面 · 守岛人（Keeper）
// 职责：守岛人：星夜灯塔头图 280 + 压边的状态玻璃条
import { promptAction } from '@kit.ArkUI';
import { ApiClient, HotlineItem, KeeperMessage, KeeperReplyData, KeeperSessionData } from '../common/ApiClient';
import { Palette, Theme } from '../common/Theme';
import { ImageCatalog } from '../common/ImageCatalog';
import { GlassButton, GlassCard, GlassPill } from '../components/Glass';
import { MistLayer, StarField } from '../components/Atmosphere';
import { SceneHero } from '../components/SceneHero';
import { BottomBar } from '../components/BottomBar';

interface KeeperMode {
  code: string;
  name: string;
  desc: string;
}

interface ChatLine {
  role: number; // 1 用户 / 2 守岛人
  content: string;
}

/**
 * 守岛人：星夜灯塔头图 280 + 压边的状态玻璃条
 * 版式：三种模式是玻璃胶囊，说明是纯文本段落，热线是一张大卡（像素数字），气泡保持玻璃
 * 接口：POST /keeper/sessions、POST /keeper/sessions/{id}/messages、
 *       GET /keeper/sessions/{id}/messages、GET /safety/hotlines
 */
@Entry
@Component
struct Keeper {
  @StorageProp('imageTick') imageTick: number = 0;
  // choose | chat
  @State stage: string = 'choose';
  @State sessionId: number = 0;
  @State choosing: boolean = false;
  @State lines: ChatLine[] = [];
  @State draft: string = '';
  @State sending: boolean = false;
  @State blocked: boolean = false;
  @State chooseFailed: boolean = false;
  @State hotlineName: string = '全国统一心理援助热线';
  @State hotlinePhone: string = '12356';
  @State hotlineHours: string = '7×24小时';
  @State appear: boolean = false;
  private modeCode: string = 'hug_only';
  private scroller: Scroller = new Scroller();
  private modes: KeeperMode[] = [
    { code: 'hug_only', name: '只要一个拥抱', desc: '不用解释，先靠一会儿。' },
    { code: 'sort_out', name: '一起理一理', desc: '把缠在一起的线，慢慢摊开。' },
    { code: 'read_story', name: '读一段故事', desc: '岛上有人经历过类似的浪。' }
  ];

  aboutToAppear(): void {
    Theme.init(new Date().getHours());
    this.loadHotlines();
    animateTo({ duration: 520, curve: Curve.FastOutSlowIn }, () => {
      this.appear = true;
    });
  }

  async loadHotlines(): Promise<void> {
    try {
      const list: HotlineItem[] = await ApiClient.hotlines();
      if (list.length > 0) {
        this.hotlineName = list[0].name;
        this.hotlinePhone = list[0].phone;
        this.hotlineHours = list[0].serviceHours === undefined || list[0].serviceHours === null
          ? '7×24小时'
          : list[0].serviceHours;
      }
    } catch (err) {
      // 接口不通时保留内置的 12356 兜底信息
    }
  }

  private greeting(): string {
    if (this.modeCode === 'sort_out') {
      return '不用急着说清楚。想到哪儿说到哪儿，我跟着你。';
    }
    if (this.modeCode === 'read_story') {
      return '有一篇故事，写过很像的夜晚。要不要我读一段给你听？';
    }
    return '岛上风小了一些。今晚想说话，还是想安静坐一会儿？';
  }

  /** 当前模式的说明文字 */
  private modeDesc(): string {
    for (let i = 0; i < this.modes.length; i++) {
      if (this.modes[i].code === this.modeCode) {
        return this.modes[i].desc;
      }
    }
    return '';
  }

  async chooseMode(mode: KeeperMode): Promise<void> {
    if (this.choosing) {
      return;
    }
    this.choosing = true;
    this.chooseFailed = false;
    this.modeCode = mode.code;
    try {
      const session: KeeperSessionData = await ApiClient.createKeeperSession(mode.code, 0);
      if (session === null || session === undefined || session.sessionId === undefined) {
        throw new Error('会话创建失败');
      }
      this.sessionId = session.sessionId;
      this.lines = [{ role: 2, content: this.greeting() }];
      this.blocked = false;
      this.stage = 'chat';
      this.loadHistory();
    } catch (err) {
      this.chooseFailed = true;
    }
    this.choosing = false;
  }

  async loadHistory(): Promise<void> {
    try {
      const history: KeeperMessage[] = await ApiClient.listKeeperMessages(this.sessionId, 0);
      if (history.length > 0) {
        const lines: ChatLine[] = [];
        for (let i = 0; i < history.length; i++) {
          lines.push({ role: history[i].role, content: history[i].content });
        }
        this.lines = lines;
        this.scrollToBottom();
      }
    } catch (err) {
      // 历史拉不到不影响继续说话
    }
  }

  private scrollToBottom(): void {
    setTimeout(() => {
      this.scroller.scrollEdge(Edge.Bottom);
    }, 60);
  }

  private resetMode(): void {
    this.stage = 'choose';
    this.sessionId = 0;
    this.lines = [];
    this.blocked = false;
    this.draft = '';
  }

  async send(): Promise<void> {
    const text: string = this.draft.trim();
    if (text.length === 0 || this.sending || this.blocked || this.sessionId === 0) {
      return;
    }
    this.sending = true;
    this.draft = '';
    this.lines = this.lines.concat([{ role: 1, content: text }]);
    this.scrollToBottom();
    try {
      const reply: KeeperReplyData = await ApiClient.sendKeeperMessage(this.sessionId, text);
      if (reply !== null && reply !== undefined && reply.blocked === true) {
        // 熔断：不再调用模型，把电话留在这里
        this.blocked = true;
        if (reply.hotline !== undefined && reply.hotline !== null) {
          this.hotlineName = reply.hotline.name;
          this.hotlinePhone = reply.hotline.phone;
          this.hotlineHours = reply.hotline.serviceHours === undefined || reply.hotline.serviceHours === null
            ? '7×24小时'
            : reply.hotline.serviceHours;
        }
      } else if (reply !== null && reply !== undefined && reply.reply !== undefined && reply.reply !== null) {
        this.lines = this.lines.concat([{ role: 2, content: reply.reply.content }]);
      }
    } catch (err) {
      promptAction.showToast({ message: '海面信号不太好，等会儿再试', duration: 2000 });
    }
    this.sending = false;
    this.scrollToBottom();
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
        // 场景头图：标题压在星夜灯塔上
        SceneHero({
          image: ImageCatalog.pick('keeper', $rawfile('img/night_tower.jpg'), this.imageTick),
          shareId: 'scene-keeper',
          heroHeight: 280,
          title: '守岛人',
          subtitle: '岛上一直有人醒着',
          showBack: true
        })

        // 状态玻璃条：负 margin 压住头图下缘
        this.statusBar()

        if (this.stage === 'choose') {
          this.modePicker()
        } else {
          this.chatArea()
        }
      }
      .width('100%')
      .height('100%')

      // 悬浮光球导航
      BottomBar({ current: 'none' })
        
    }
    .width('100%')
    .height('100%')
    .backgroundColor(Theme.pageBg())
  }

  // 从上方落下，像灯从上照下；离开时只淡出，把画面让给下一处
  pageTransition() {
    PageTransitionEnter({ duration: 320, curve: Curve.FastOutSlowIn })
      .translate({ y: -40 })
      .opacity(0)
    PageTransitionExit({ duration: 220, curve: Curve.EaseIn })
      .opacity(0)
  }

  /** 压住头图下缘的状态玻璃条 */
  @Builder
  statusBar() {
    Column() {
      Row({ space: 8 }) {
        Column()
          .width(7)
          .height(7)
          .borderRadius(4)
          .backgroundColor(this.blocked ? Theme.danger() : Theme.brand())
        Text(this.blocked ? '先把电话留给你' : '在壁炉边')
          .fontFamily(Theme.fontBody())
          .fontSize(12)
          .fontColor(Theme.textSecondary())
        Blank()
        if (this.stage === 'chat') {
          GlassPill({
            label: '换一种方式',
            selected: false,
            onTap: () => {
              this.resetMode();
            }
          })
        }
      }
      .width('100%')
      .height(52)
      .padding({ left: 18, right: 12 })
      .alignItems(VerticalAlign.Center)
      .backgroundColor(Theme.glassStrong())
      .borderRadius(Theme.radiusPill())
      .border({ width: 1, color: Theme.strokeColor() })
      .backdropBlur(18)
      .shadow({
        radius: Theme.shadowRadius(),
        color: Theme.shadowColor(),
        offsetX: 0,
        offsetY: Theme.shadowOffsetY()
      })
    }
    .width('100%')
    .padding({ left: 16, right: 16 })
    .margin({ top: -16 })
    .opacity(this.appear ? 1 : 0)
    .translate({ y: this.appear ? 0 : 16 })
  }

  @Builder
  modePicker() {
    Scroll() {
      Column({ space: 16 }) {
        // 一句大字，拉开层级
        Column({ space: 6 }) {
          Text('今晚想怎么待着？')
            .fontFamily(Theme.fontBody())
            .fontSize(24)
            .fontWeight(FontWeight.Medium)
            .lineHeight(32)
            .fontColor(Theme.textPrimary())
            .width('100%')
          Text('不用解释太多。选一个，就有人在。')
            .fontFamily(Theme.fontBody())
            .fontSize(12)
            .fontColor(Theme.textTertiary())
            .width('100%')
        }
        .width('100%')
        .alignItems(HorizontalAlign.Start)
        .margin({ top: 22 })

        // 三种模式：玻璃胶囊
        Flex({ wrap: FlexWrap.Wrap }) {
          ForEach(this.modes, (mode: KeeperMode) => {
            GlassPill({
              label: mode.name,
              selected: this.modeCode === mode.code,
              onTap: () => {
                this.chooseMode(mode);
              }
            })
              .margin({ right: 8, bottom: 8 })
          }, (mode: KeeperMode) => mode.code)
        }
        .width('100%')

        // 模式说明：纯文本段落，没有卡片
        Text(this.modeDesc())
          .fontFamily(Theme.fontBody())
          .fontSize(15)
          .lineHeight(25)
          .fontColor(Theme.textSecondary())
          .width('100%')

        Text(this.choosing ? '正在点灯…' : '选哪种都可以，随时能换。')
          .fontFamily(Theme.fontBody())
          .fontSize(11)
          .fontColor(Theme.textTertiary())
          .width('100%')

        if (this.chooseFailed) {
          Text('岛上这会儿有点远，等会儿再试。')
            .fontFamily(Theme.fontBody())
            .fontSize(11)
            .fontColor(Theme.accent())
            .width('100%')
        }

        // 热线大卡：像素数字，全页唯一的大块
        Column() {
          GlassCard({ useBlur: true, innerPadding: 18 }) {
            Text('如果此刻特别难')
              .fontFamily(Theme.fontBody())
              .fontSize(11)
              .fontColor(Theme.textSecondary())
            Text(this.hotlineName)
              .fontFamily(Theme.fontBody())
              .fontSize(13)
              .fontColor(Theme.textPrimary())
              .margin({ top: 4 })
            Text(this.hotlinePhone)
              .fontFamily(Theme.fontDisplay())
              .fontSize(30)
              .letterSpacing(2)
              .fontColor(Theme.accentWarm())
              .margin({ top: 4 })
            Text(this.hotlineHours + ' · 有人在')
              .fontFamily(Theme.fontBody())
              .fontSize(10)
              .fontColor(Theme.textTertiary())
              .margin({ top: 2 })
          }
        }
        .width('100%')
        .margin({ top: 4 })

        Text('打不打电话都可以。我在这儿。')
          .fontFamily(Theme.fontBody())
          .fontSize(11)
          .fontColor(Theme.textTertiary())
          .width('100%')
          .margin({ bottom: 24 })
      }
      .width('100%')
      .padding({ left: 20, right: 20, top: 4 })
      .alignItems(HorizontalAlign.Start)
    }
    .layoutWeight(1)
    .width('100%')
    .scrollBar(BarState.Off)
    .edgeEffect(EdgeEffect.Spring)
    .opacity(this.appear ? 1 : 0)
    .translate({ y: this.appear ? 0 : 16 })
  }

  @Builder
  chatArea() {
    Column() {
      List({ space: 12, scroller: this.scroller }) {
        ForEach(this.lines, (line: ChatLine, index: number) => {
          ListItem() {
            this.bubble(line)
          }
        }, (line: ChatLine, index: number) => index.toString())

        if (this.sending) {
          ListItem() {
            Row({ space: 8 }) {
              LoadingProgress()
                .width(16)
                .height(16)
                .color(Theme.accent())
              Text('守岛人正在写字…')
                .fontFamily(Theme.fontBody())
                .fontSize(11)
                .fontColor(Theme.textTertiary())
            }
            .padding({ left: 4 })
          }
        }
      }
      .layoutWeight(1)
      .width('100%')
      .scrollBar(BarState.Off)
      .edgeEffect(EdgeEffect.Spring)
      .padding({ left: 18, right: 18, top: 14, bottom: 24 })

      if (this.blocked) {
        this.blockedCard()
      } else {
        // 输入栏（右侧给光球留位置）
        Row({ space: 10 }) {
          TextInput({ placeholder: '写点什么…', text: this.draft })
            .layoutWeight(1)
            .height(44)
            .padding({ left: 14, right: 14 })
            .backgroundColor(Theme.glassQuiet())
            .borderRadius(Theme.radiusInput())
            .border({ width: 1, color: Theme.strokeColor() })
            .placeholderColor(Theme.textTertiary())
            .fontColor(Theme.textPrimary())
            .fontFamily(Theme.fontBody())
            .fontSize(Theme.fontSizeBody())
            .caretColor(Theme.brand())
            .onChange((value: string) => {
              this.draft = value;
            })
            .onSubmit(() => {
              this.send();
            })
          GlassButton({
            label: this.sending ? '…' : '寄出',
            primary: true,
            onTap: () => {
              this.send();
            }
          })
        }
        .width('100%')
        .padding({ left: 18, right: 124, top: 10, bottom: 12 })
        .backgroundColor(Theme.glassStrong())
        .border({ width: { top: 1 }, color: Theme.strokeColor() })
        .backdropBlur(20)
      }
    }
    .layoutWeight(1)
    .width('100%')
    .opacity(this.appear ? 1 : 0)
    .translate({ y: this.appear ? 0 : 16 })
  }

  @Builder
  blockedCard() {
    Column({ space: 6 }) {
      Text('先不聊了。把电话放在这里。')
        .fontFamily(Theme.fontBody())
        .fontSize(12)
        .fontColor(Theme.textSecondary())
        .width('100%')
      Text(this.hotlineName)
        .fontFamily(Theme.fontBody())
        .fontSize(12)
        .fontColor(Theme.textPrimary())
        .width('100%')
      Text(this.hotlinePhone)
        .fontFamily(Theme.fontDisplay())
        .fontSize(30)
        .fontColor(Theme.accentWarm())
        .letterSpacing(2)
        .width('100%')
        .margin({ top: 2 })
      Text(this.hotlineHours + ' · 会有人接')
        .fontFamily(Theme.fontBody())
        .fontSize(10)
        .fontColor(Theme.textTertiary())
        .width('100%')
      Text('打不打电话都可以。我在这儿。')
        .fontFamily(Theme.fontBody())
        .fontSize(11)
        .fontColor(Theme.textSecondary())
        .width('100%')
        .margin({ top: 4 })
    }
    .width('100%')
    .padding(18)
    .alignItems(HorizontalAlign.Start)
    .backgroundColor(Theme.accentSoft())
    .borderRadius(Theme.radiusCard())
    .border({ width: 1, color: Theme.strokeColor() })
    .shadow({
      radius: Theme.shadowRadius(),
      color: Theme.shadowColor(),
      offsetX: 0,
      offsetY: Theme.shadowOffsetY()
    })
    .margin({ left: 18, right: 18, top: 10, bottom: 20 })
  }

  @Builder
  bubble(line: ChatLine) {
    Row() {
      if (line.role === 2) {
        // 守岛人：冷调玻璃
        Column() {
          Text(line.content)
            .fontFamily(Theme.fontBody())
            .fontSize(15)
            .lineHeight(23)
            .fontColor(Theme.textPrimary())
        }
        .padding({ left: 14, right: 14, top: 12, bottom: 12 })
        .backgroundColor(Theme.glass())
        .borderRadius(Theme.radiusBubble())
        .border({ width: 1, color: Theme.strokeColor() })
        .shadow({
          radius: 20,
          color: Theme.shadowColor(),
          offsetX: 0,
          offsetY: 6
        })
        .constraintSize({ maxWidth: '78%' })
        Blank()
      } else {
        // 用户：暖光玻璃
        Blank()
        Column() {
          Text(line.content)
            .fontFamily(Theme.fontBody())
            .fontSize(15)
            .lineHeight(23)
            .fontColor(Theme.textPrimary())
        }
        .padding({ left: 14, right: 14, top: 12, bottom: 12 })
        .backgroundColor(Palette.capsuleApricot)
        .borderRadius(Theme.radiusBubble())
        .border({ width: 1, color: Theme.strokeColor() })
        .shadow({
          radius: 20,
          color: Theme.shadowColor(),
          offsetX: 0,
          offsetY: 6
        })
        .constraintSize({ maxWidth: '78%' })
      }
    }
    .width('100%')
  }
}
