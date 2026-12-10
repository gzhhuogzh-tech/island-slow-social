// 模块：页面 · 故事详情（StoryDetail）
// 职责：故事详情：暮色树坡头图 340 + 压边的标签条
import { promptAction, router } from '@kit.ArkUI';
import { ApiClient, CommentItem, InteractionResult, PostDetailData, PostTag } from '../common/ApiClient';
import { Theme } from '../common/Theme';
import { StoryParams } from '../common/RouteParams';
import { GlassButton, GlassLabel } from '../components/Glass';
import { MistLayer, StarField } from '../components/Atmosphere';
import { SceneHero } from '../components/SceneHero';
import { SparkBurst } from '../components/SparkBurst';
import { Copy } from '../common/Copy';
import { TokenStore } from '../common/TokenStore';
import { LoginPrompt } from '../components/LoginPrompt';

const TYPE_WAVE: number = 1; // 激起浪花
const TYPE_FIRE: number = 2; // 为 TA 添柴
const TYPE_BOX: number = 3; // 收进木匣

interface ReportReason {
  code: string;
  label: string;
}

/**
 * 故事详情：暮色树坡头图 340 + 压边的标签条
 * 版式：三幕不再是三张卡，而是连续正文 + 左侧竖向时间线（01/02/03 小圆点）；
 * 引语用像素字单独放大，是全页唯一「跳出来」的元素。
 * 接口：GET /posts/{id}、PUT|DELETE /posts/{id}/interactions/{type}、POST /reports
 */
@Entry
@Component
struct StoryDetail {
  @StorageProp('imageTick') imageTick: number = 0;
  @State phase: string = 'loading';
  @State postId: number = 0;
  @State postType: number = 1;
  @State title: string = '';
  @State authorAlias: string = '';
  @State isAnonymous: boolean = false;
  @State stageReef: string = '';
  @State stageAnchor: string = '';
  @State stageCoast: string = '';
  @State content: string = '';
  @State quote: string = '';
  @State postTags: PostTag[] = [];
  @State waveCount: number = 0;
  @State fireCount: number = 0;
  @State myInteractions: number[] = [];
  @State busyType: number = 0;
  @State showReport: boolean = false;
  @State showLoginPrompt: boolean = false;
  @State promptReason: string = '';
  @State reporting: boolean = false;
  @State appear: boolean = false;
  // 三幕时间线圆点依次点亮：0 未亮，1/2/3 已亮到第几幕
  @State actLit: number = 0;
  @State immersive: boolean = false;
  @State isMine: boolean = false;
  @State comments: CommentItem[] = [];
  @State commentText: string = '';
  @State commentSending: boolean = false;
  @State burstWave: number = 0;
  @State burstFire: number = 0;
  @State burstBox: number = 0;
  private reasons: ReportReason[] = [
    { code: 'harassment', label: '言语里带着攻击' },
    { code: 'privacy', label: '写了别人的私事' },
    { code: 'spam', label: '像是广告或引流' },
    { code: 'self_harm', label: '让人担心 TA 的安危' },
    { code: 'other', label: '其他不舒服的地方' }
  ];

  aboutToAppear(): void {
    Theme.init(new Date().getHours());
    const raw: Object = router.getParams();
    if (raw !== null && raw !== undefined) {
      const params: StoryParams = raw as StoryParams;
      this.postId = params.id === undefined ? 0 : params.id;
    }
    if (this.postId <= 0) {
      this.phase = 'error';
      return;
    }
    this.load();
    animateTo({ duration: 520, curve: Curve.FastOutSlowIn }, () => {
      this.appear = true;
    });
  }

  async load(): Promise<void> {
    this.phase = 'loading';
    try {
      const data: PostDetailData = await ApiClient.postDetail(this.postId);
      if (data === null || data === undefined) {
        this.phase = 'error';
        return;
      }
      this.postType = data.postType === undefined ? 1 : data.postType;
      this.title = data.title === undefined || data.title === null ? '' : data.title;
      this.authorAlias = data.authorAlias === undefined || data.authorAlias === null ? '一位岛民' : data.authorAlias;
      this.isAnonymous = data.isAnonymous === true;
      this.stageReef = data.stageReef === undefined || data.stageReef === null ? '' : data.stageReef;
      this.stageAnchor = data.stageAnchor === undefined || data.stageAnchor === null ? '' : data.stageAnchor;
      this.stageCoast = data.stageCoast === undefined || data.stageCoast === null ? '' : data.stageCoast;
      this.content = data.content === undefined || data.content === null ? '' : data.content;
      this.quote = data.quote === undefined || data.quote === null ? '' : data.quote;
      this.postTags = data.tags === undefined || data.tags === null ? [] : data.tags;
      this.waveCount = data.waveCount === undefined || data.waveCount === null ? 0 : data.waveCount;
      this.fireCount = data.fireCount === undefined || data.fireCount === null ? 0 : data.fireCount;
      this.myInteractions = data.myInteractions === undefined || data.myInteractions === null ? [] : data.myInteractions;
      this.isMine = data.isMine === true;
      this.phase = 'ready';
      this.lightActs();
      this.loadComments();
    } catch (err) {
      this.phase = 'error';
    }
  }

  async loadComments(): Promise<void> {
    try {
      const page = await ApiClient.listComments(this.postId, 0, 50);
      this.comments = page.items;
    } catch (e) {
      // 留言加载失败不影响正文
    }
  }

  async sendComment(): Promise<void> {
    if (!TokenStore.isRegistered()) {
      this.promptReason = '登录后才能留言';
      this.showLoginPrompt = true;
      return;
    }
    const text: string = this.commentText.trim();
    if (text.length === 0 || this.commentSending) {
      return;
    }
    this.commentSending = true;
    try {
      await ApiClient.createComment(this.postId, text);
      this.commentText = '';
      await this.loadComments();
    } catch (e) {
      promptAction.showToast({ message: Copy.get('error.comment', '这句没送到，等会儿再试'), duration: 2000 });
    }
    this.commentSending = false;
  }

  async removeComment(id: number): Promise<void> {
    try {
      await ApiClient.deleteComment(this.postId, id);
      await this.loadComments();
    } catch (e) {
      promptAction.showToast({ message: '海面信号不太好', duration: 1800 });
    }
  }

  private isActive(type: number): boolean {
    return this.myInteractions.indexOf(type) >= 0;
  }

  async toggle(type: number): Promise<void> {
    if (type === TYPE_BOX && !TokenStore.isRegistered()) {
      this.promptReason = '登录后才能收进木匣';
      this.showLoginPrompt = true;
      return;
    }
    if (this.busyType !== 0) {
      return;
    }
    this.busyType = type;
    const wasActive: boolean = this.isActive(type);
    try {
      const res: InteractionResult = wasActive
        ? await ApiClient.removeInteraction(this.postId, type)
        : await ApiClient.addInteraction(this.postId, type);
      const active: boolean = res !== null && res !== undefined && res.active === true;
      const next: number[] = this.myInteractions.filter((item: number) => item !== type);
      if (active) {
        next.push(type);
      }
      this.myInteractions = next;
      if (active) {
        if (type === TYPE_WAVE) {
          this.burstWave = this.burstWave + 1;
        } else if (type === TYPE_FIRE) {
          this.burstFire = this.burstFire + 1;
        } else {
          this.burstBox = this.burstBox + 1;
        }
      }
      if (type === TYPE_WAVE && res !== null && res !== undefined && res.count !== undefined && res.count !== null) {
        this.waveCount = res.count;
      }
      if (type === TYPE_FIRE && res !== null && res !== undefined && res.count !== undefined && res.count !== null) {
        this.fireCount = res.count;
      }
    } catch (err) {
      promptAction.showToast({ message: ApiClient.describeError(err), duration: 2200 });
    }
    this.busyType = 0;
  }

  async submitReport(code: string): Promise<void> {
    if (this.reporting) {
      return;
    }
    this.reporting = true;
    try {
      await ApiClient.report(1, this.postId, code, '');
      this.showReport = false;
      promptAction.showToast({ message: '已经告诉岛上了，会有人来看。', duration: 2400 });
    } catch (err) {
      promptAction.showToast({ message: Copy.get('error.offline', '海面信号不太好，等会儿再试'), duration: 2000 });
    }
    this.reporting = false;
  }

  private heroTitle(): string {
    if (this.phase !== 'ready') {
      return this.phase === 'error' ? '未命名的故事' : '正在靠岸';
    }
    return this.title.length > 0 ? this.title : '未命名的故事';
  }

  private heroSubtitle(): string {
    if (this.phase !== 'ready') {
      return '';
    }
    if (this.postType === 2) {
      return '漂流瓶 · 一位岛民';
    }
    return '三幕 · 匿名岛民';
  }

  private authorLine(): string {
    return this.isAnonymous ? '一位匿名岛民' : this.authorAlias;
  }

  /** 内容入场后，01 / 02 / 03 依次亮起来，像一节一节读下去 */
  private lightActs(): void {
    setTimeout(() => {
      animateTo({ duration: 420, curve: Curve.FastOutSlowIn }, () => {
        this.actLit = 1;
      });
    }, 360);
    setTimeout(() => {
      animateTo({ duration: 420, curve: Curve.FastOutSlowIn }, () => {
        this.actLit = 2;
      });
    }, 540);
    setTimeout(() => {
      animateTo({ duration: 420, curve: Curve.FastOutSlowIn }, () => {
        this.actLit = 3;
      });
    }, 720);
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
        // 场景头图：标题压在暮色树坡上，举报收进右上角
        Stack({ alignContent: Alignment.TopEnd }) {
          SceneHero({
            image: $rawfile('img/dusk_trees.jpg'),
            heroHeight: this.immersive ? 128 : 340,
            title: this.heroTitle(),
            subtitle: this.heroSubtitle(),
            showBack: true
          })

          Row({ space: 8 }) {
            Text(this.immersive ? '退出' : '沉浸')
              .fontFamily(Theme.fontBody())
              .fontSize(11.5)
              .fontColor(Theme.textOnDark())
              .padding({ left: 14, right: 14, top: 8, bottom: 8 })
              .borderRadius(Theme.radiusPill())
              .backgroundColor(Theme.glassOnDark())
              .backdropBlur(12)
              .border({ width: 1, color: Theme.strokeColor() })
              .onClick(() => {
                animateTo({ duration: 320, curve: Curve.FastOutSlowIn }, () => {
                  this.immersive = !this.immersive;
                });
              })
            if (!this.immersive) {
              Text('举报')
                .fontFamily(Theme.fontBody())
                .fontSize(11.5)
                .fontColor(Theme.textOnDark())
                .padding({ left: 14, right: 14, top: 8, bottom: 8 })
                .borderRadius(Theme.radiusPill())
                .backgroundColor(Theme.glassOnDark())
                .backdropBlur(12)
                .border({ width: 1, color: Theme.strokeColor() })
                .onClick(() => {
                  if (this.postId > 0) {
                    this.showReport = true;
                  }
                })
            }
          }
          .margin({ top: 16, right: 16 })
        }
        .width('100%')

        // 标签条压住头图下缘（负 margin）
        if (this.phase === 'ready' && !this.immersive) {
          this.metaChips()
        }

        if (this.phase === 'loading' || this.phase === 'error') {
          Column() {
            this.stateHint()
          }
          .layoutWeight(1)
          .width('100%')
        } else {
          Scroll() {
            Column() {
              if (this.postType === 2) {
                // 漂流瓶：一整段纯文本，没有卡片
                Text(this.content)
                  .fontFamily(Theme.fontBody())
                  .fontSize(16.5)
                  .lineHeight(31)
                  .fontColor(Theme.textPrimary())
                  .width('100%')
                  .margin({ top: 10 })
              } else {
                this.actsHeader()
                this.actParagraph('01', '暗礁时刻', this.stageReef, 1)
                this.actParagraph('02', '松开船锚', this.stageAnchor, 2)
                this.actParagraph('03', '如今海岸', this.stageCoast, 3)
              }

              if (this.quote.length > 0) {
                this.quoteBlock()
              }

              Text('写于 ' + this.authorLine())
                .fontFamily(Theme.fontBody())
                .fontSize(11)
                .fontColor(Theme.textTertiary())
                .margin({ top: 26 })

              // 留言：平铺，不盖楼
              Column() {
                Row() {
                  Text('留言')
                    .fontFamily(Theme.fontBody())
                    .fontSize(13)
                    .fontWeight(FontWeight.Medium)
                    .fontColor(Theme.textPrimary())
                  Text(' · ' + this.comments.length)
                    .fontFamily(Theme.fontBody())
                    .fontSize(11)
                    .fontColor(Theme.textTertiary())
                  Blank()
                }
                .width('100%')
                .margin({ top: 18, bottom: 10 })

                if (this.comments.length === 0) {
                  Text(Copy.get('empty.comments', '还没有人说话。说一句也可以。'))
                    .fontFamily(Theme.fontBody())
                    .fontSize(12)
                    .fontColor(Theme.textTertiary())
                    .margin({ bottom: 8 })
                } else {
                  ForEach(this.comments, (item: CommentItem) => {
                    Row() {
                      Column() {
                        Row() {
                          Text(item.userAlias)
                            .fontFamily(Theme.fontBody())
                            .fontSize(11)
                            .fontColor(Theme.textSecondary())
                          Text(item.createdAt.substring(5, 16).replace('T', ' '))
                            .fontFamily(Theme.fontBody())
                            .fontSize(9.5)
                            .fontColor(Theme.textTertiary())
                            .margin({ left: 8 })
                          Blank()
                          if (item.isMine) {
                            Text('删除')
                              .fontFamily(Theme.fontBody())
                              .fontSize(10)
                              .fontColor(Theme.textTertiary())
                              .onClick(() => {
                                this.removeComment(item.id);
                              })
                          }
                        }
                        .width('100%')
                        Text(item.content)
                          .fontFamily(Theme.fontBody())
                          .fontSize(13.5)
                          .lineHeight(21)
                          .fontColor(Theme.textPrimary())
                          .width('100%')
                          .margin({ top: 4 })
                      }
                      .alignItems(HorizontalAlign.Start)
                      .layoutWeight(1)
                    }
                    .width('100%')
                    .padding({ top: 10, bottom: 10 })
                    .border({ width: { bottom: 1 }, color: Theme.strokeColor() })
                  }, (item: CommentItem) => item.id.toString())
                }

                Row({ space: 8 }) {
                  TextInput({ text: this.commentText, placeholder: '说一句，不盖楼' })
                    .layoutWeight(1)
                    .height(42)
                    .fontSize(13)
                    .fontColor(Theme.textPrimary())
                    .placeholderColor(Theme.textTertiary())
                    .backgroundColor(Theme.glassQuiet())
                    .borderRadius(Theme.radiusPill())
                    .border({ width: 1, color: Theme.strokeColor() })
                    .padding({ left: 14, right: 14 })
                    .onChange((v: string) => {
                      this.commentText = v;
                    })
                  Text(this.commentSending ? '…' : '说')
                    .fontFamily(Theme.fontBody())
                    .fontSize(13)
                    .fontColor(Theme.accent())
                    .padding({ left: 16, right: 16, top: 10, bottom: 10 })
                    .borderRadius(Theme.radiusPill())
                    .backgroundColor(Theme.accentSoft())
                    .onClick(() => {
                      this.sendComment();
                    })
                }
                .width('100%')
                .margin({ top: 12, bottom: 30 })
              }
              .alignItems(HorizontalAlign.Start)
              .width('100%')
            }
            .padding({ left: 22, right: 22, top: 8, bottom: 100 })
            .alignItems(HorizontalAlign.Start)
            .width('100%')
          }
          .layoutWeight(1)
          .width('100%')
          .scrollBar(BarState.Off)
          .edgeEffect(EdgeEffect.Spring)
          .opacity(this.appear ? 1 : 0)
          .translate({ y: this.appear ? 0 : 16 })
        }

        // 底部互动条，沉浸阅读时收起；自己的内容不允许自互动
        if (!this.immersive && this.isMine) {
          Text('这是你自己的故事，别人的浪花会出现在回声里。')
            .fontFamily(Theme.fontBody())
            .fontSize(11)
            .fontColor(Theme.textTertiary())
            .width('100%')
            .textAlign(TextAlign.Center)
            .padding({ top: 16, bottom: 18 })
        }
        if (!this.immersive && !this.isMine) {
        Row() {
          this.interactButton('〜', '激起浪花', TYPE_WAVE, this.waveCount)
          Column()
            .width(1)
            .height(24)
            .backgroundColor(Theme.strokeColor())
          this.interactButton('火', '为 TA 添柴', TYPE_FIRE, this.fireCount)
          Column()
            .width(1)
            .height(24)
            .backgroundColor(Theme.strokeColor())
          this.interactButton('匣', '收进木匣', TYPE_BOX, -1)
        }
        .width('100%')
        .height(74)
        .padding({ left: 10, right: 22 })
        .backgroundColor(Theme.glassStrong())
        .border({ width: { top: 1 }, color: Theme.strokeColor() })
        .backdropBlur(20)
        }
      }
      .width('100%')
      .height('100%')

      // 沉浸阅读：上下压暗，视野收进正文
      if (this.immersive) {
        Column()
          .width('100%')
          .height(120)
          .linearGradient({
            angle: 180,
            colors: [['rgba(6,12,28,0.55)', 0.0], ['rgba(6,12,28,0.00)', 1.0]]
          })
          .position({ x: 0, y: 0 })
          .hitTestBehavior(HitTestMode.None)
        Column()
          .width('100%')
          .height(120)
          .linearGradient({
            angle: 0,
            colors: [['rgba(6,12,28,0.55)', 0.0], ['rgba(6,12,28,0.00)', 1.0]]
          })
          .position({ x: 0, y: 'calc(100% - 120vp)' })
          .hitTestBehavior(HitTestMode.None)
      }

      // 互动粒子：落在底栏上方，三种颜色对应三个动作
      Stack({ alignContent: Alignment.Bottom }) {
        SparkBurst({ trigger: this.burstWave, tint: 'rgba(191,220,211,0.92)' })
          .offset({ x: -72 })
        SparkBurst({ trigger: this.burstFire, tint: 'rgba(255,217,138,0.95)' })
        SparkBurst({ trigger: this.burstBox, tint: 'rgba(224,164,106,0.92)' })
          .offset({ x: 72 })
      }
      .width('100%')
      .height('100%')
      .margin({ bottom: 108 })
      .hitTestBehavior(HitTestMode.None)

      // 悬浮光球导航
      // 游客限制提示
      if (this.showLoginPrompt) {
        LoginPrompt({
          reason: this.promptReason,
          onClose: () => {
            this.showLoginPrompt = false;
          }
        })
      }

      // 举报面板：玻璃浮层
      if (this.showReport) {
        this.reportPanel()
      }
    }
    .width('100%')
    .height('100%')
    .backgroundColor(Theme.pageBg())
  }

  /** 压住头图下缘的标签条 */
  @Builder
  metaChips() {
    Row({ space: 8 }) {
      ForEach(this.postTags, (tag: PostTag) => {
        this.metaChip(tag.name)
      }, (tag: PostTag) => tag.id.toString())
      this.metaChip(this.postType === 2 ? '漂流瓶' : '三幕')
      Blank()
    }
    .width('100%')
    .padding({ left: 22, right: 22 })
    .margin({ top: -15 })
  }

  @Builder
  metaChip(name: string) {
    Text(name)
      .fontFamily(Theme.fontBody())
      .fontSize(10.5)
      .fontColor(Theme.textSecondary())
      .padding({ left: 10, right: 10, top: 5, bottom: 5 })
      .borderRadius(Theme.radiusPill())
      .backgroundColor(Theme.glassStrong())
      .border({ width: 1, color: Theme.strokeColor() })
  }

  /** 三幕之前的一行引子：不用卡片，只用一条细线 + 小字 */
  @Builder
  actsHeader() {
    Row({ space: 10 }) {
      Column()
        .width(18)
        .height(1)
        .backgroundColor(Theme.strokeColor())
      GlassLabel({ text: '三 幕' })
    }
    .width('100%')
    .alignItems(VerticalAlign.Center)
    .margin({ top: 22, bottom: 6 })
  }

  /** 一幕：左侧竖线时间线 + 01/02/03 小圆点，右侧连续正文 */
  @Builder
  actParagraph(num: string, actTitle: string, text: string, step: number) {
    if (text.length > 0) {
      Flex({ direction: FlexDirection.Row, alignItems: ItemAlign.Stretch }) {
        // 时间线：圆点 + 向下延伸的细线
        Column() {
          Stack({ alignContent: Alignment.Center }) {
            Column()
              .width(26)
              .height(26)
              .borderRadius(13)
              .backgroundColor(Theme.accentSoft())
              .border({ width: 1, color: Theme.strokeColor() })
            Text(num)
              .fontFamily(Theme.fontDisplay())
              .fontSize(10)
              .fontColor(Theme.accent())
          }
          .width(26)
          .height(26)
          .opacity(this.actLit >= step ? 1 : 0.28)

          Column()
            .width(1)
            .layoutWeight(1)
            .constraintSize({ minHeight: 20 })
            .backgroundColor(Theme.strokeColor())
            .margin({ top: 8 })
        }
        .width(26)
        .alignItems(HorizontalAlign.Center)

        Column({ space: 9 }) {
          Text(actTitle)
            .fontFamily(Theme.fontBody())
            .fontSize(12)
            .letterSpacing(1.4)
            .fontColor(Theme.textSecondary())
            .width('100%')
          Text(text)
            .fontFamily(Theme.fontBody())
            .fontSize(16)
            .lineHeight(29)
            .fontColor(Theme.textPrimary())
            .width('100%')
        }
        .layoutWeight(1)
        .alignItems(HorizontalAlign.Start)
        .padding({ left: 16, bottom: 34 })
      }
      .width('100%')
    }
  }

  /** 引语：像素字放大，全页唯一「跳出来」的元素，无卡片 */
  @Builder
  quoteBlock() {
    Column({ space: 12 }) {
      Text('留 在 这 里 的 一 句 话')
        .fontFamily(Theme.fontBody())
        .fontSize(10.5)
        .letterSpacing(2)
        .fontColor(Theme.textTertiary())
      Text(this.quote)
        .fontFamily(Theme.fontDisplay())
        .fontSize(19)
        .lineHeight(33)
        .letterSpacing(1)
        .fontColor(Theme.accent())
        .width('100%')
    }
    .width('100%')
    .alignItems(HorizontalAlign.Start)
    .padding({ top: 26, bottom: 20 })
    .margin({ top: 8 })
    .border({ width: { top: 1 }, color: Theme.strokeColor() })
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
      Text(this.phase === 'loading' ? '正在打开这一页…' : '海面信号不太好，等会儿再试')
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
            if (this.postId > 0) {
              this.load();
            } else {
              router.back();
            }
          }
        })
      }
    }
    .width('100%')
    .padding({ top: 32, bottom: 32 })
    .alignItems(HorizontalAlign.Center)
  }

  @Builder
  interactButton(glyph: string, label: string, type: number, count: number) {
    Column({ space: 3 }) {
      Text(glyph)
        .fontFamily(Theme.fontBody())
        .fontSize(16)
        .fontWeight(FontWeight.Medium)
        .fontColor(this.isActive(type) ? Theme.accent() : Theme.textTertiary())
      Row({ space: 4 }) {
        Text(label)
          .fontFamily(Theme.fontBody())
          .fontSize(10)
          .fontColor(this.isActive(type) ? Theme.textPrimary() : Theme.textSecondary())
        if (count >= 0) {
          Text(count.toString())
            .fontFamily(Theme.fontDisplay())
            .fontSize(11)
            .fontColor(this.isActive(type) ? Theme.accent() : Theme.textTertiary())
        }
      }
    }
    .layoutWeight(1)
    .height('100%')
    .justifyContent(FlexAlign.Center)
    .onClick(() => {
      this.toggle(type);
    })
  }

  /** 举报面板：玻璃浮层 */
  @Builder
  reportPanel() {
    Column() {
      Blank()
        .width('100%')
        .layoutWeight(1)
        .onClick(() => {
          this.showReport = false;
        })

      Column() {
        Row() {
          Text('把这件事告诉岛上')
            .fontFamily(Theme.fontBody())
            .fontSize(17)
            .fontWeight(FontWeight.Medium)
            .fontColor(Theme.textPrimary())
          Blank()
          Text('收起')
            .fontFamily(Theme.fontBody())
            .fontSize(11.5)
            .fontColor(Theme.textTertiary())
            .padding({ left: 10, right: 10, top: 5, bottom: 5 })
            .borderRadius(Theme.radiusPill())
            .backgroundColor(Theme.glassQuiet())
            .border({ width: 1, color: Theme.strokeColor() })
            .onClick(() => {
              this.showReport = false;
            })
        }
        .width('100%')

        Text('不会告诉别人是你说的。')
          .fontFamily(Theme.fontBody())
          .fontSize(11.5)
          .fontColor(Theme.textTertiary())
          .margin({ top: 6 })
          .width('100%')

        Column() {
          ForEach(this.reasons, (item: ReportReason) => {
            Row() {
              Text(Copy.get('report.' + item.code, item.label))
                .fontFamily(Theme.fontBody())
                .fontSize(15)
                .fontColor(Theme.textPrimary())
              Blank()
              Text('›')
                .fontFamily(Theme.fontBody())
                .fontSize(15)
                .fontColor(Theme.textTertiary())
            }
            .width('100%')
            .padding({ top: 14, bottom: 14 })
            .border({ width: { bottom: 1 }, color: Theme.strokeColor() })
            .onClick(() => {
              this.submitReport(item.code);
            })
          }, (item: ReportReason) => item.code)
        }
        .width('100%')
        .margin({ top: 8 })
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

  // 故事被「放大阅读」：进来时略微放大再落定，离开时缩回去
  pageTransition() {
    PageTransitionEnter({ duration: 380, curve: Curve.FastOutSlowIn })
      .scale({ x: 1.05, y: 1.05 })
      .opacity(0)
    PageTransitionExit({ duration: 240, curve: Curve.EaseIn })
      .opacity(0)
      .scale({ x: 0.97, y: 0.97 })
  }
}
