// 模块：页面 · 写故事（StoryCompose）
// 职责：发表故事：白天树林岛头图 200 + 压在图上缘的匿名条
import { promptAction, router } from '@kit.ArkUI';
import { ApiClient, CreatePostReq, PostCreated, TagItem } from '../common/ApiClient';
import { Theme } from '../common/Theme';
import { GlassButton, GlassPill } from '../components/Glass';
import { MistLayer, StarField } from '../components/Atmosphere';
import { SceneHero } from '../components/SceneHero';

/**
 * 发表故事：白天树林岛头图 200 + 压在图上缘的匿名条
 * 版式：标题是一张窄卡，三幕是三段不同高度的输入区（6 行 / 4 行 / 4 行），
 * 引语与标签不包卡，只留输入与胶囊
 * 接口：POST /posts（submit=true 直接提交审核）、GET /tags
 */
@Entry
@Component
struct StoryCompose {
  @StorageProp('imageTick') imageTick: number = 0;
  @State title: string = '';
  @State stageReef: string = '';
  @State stageAnchor: string = '';
  @State stageCoast: string = '';
  @State quote: string = '';
  @State isAnonymous: boolean = true;
  @State tags: TagItem[] = [];
  @State selectedTagIds: number[] = [];
  @State submitting: boolean = false;
  @State showErrors: boolean = false;
  @State appear: boolean = false;

  aboutToAppear(): void {
    Theme.init(new Date().getHours());
    this.loadTags();
    animateTo({ duration: 520, curve: Curve.FastOutSlowIn }, () => {
      this.appear = true;
    });
  }

  async loadTags(): Promise<void> {
    try {
      const list: TagItem[] = await ApiClient.tags();
      this.tags = list.slice(0, 10);
    } catch (err) {
      this.tags = [];
    }
  }

  private isSelected(id: number): boolean {
    return this.selectedTagIds.indexOf(id) >= 0;
  }

  private toggleTag(id: number): void {
    if (this.isSelected(id)) {
      this.selectedTagIds = this.selectedTagIds.filter((item: number) => item !== id);
      return;
    }
    if (this.selectedTagIds.length >= 3) {
      promptAction.showToast({ message: '最多带三个标签上岛', duration: 1800 });
      return;
    }
    const next: number[] = this.selectedTagIds.slice();
    next.push(id);
    this.selectedTagIds = next;
  }

  private incomplete(): boolean {
    return this.title.trim().length === 0
      || this.stageReef.trim().length === 0
      || this.stageAnchor.trim().length === 0
      || this.stageCoast.trim().length === 0;
  }

  /** 像素数字：不足位数补 0 */
  private padDigits(value: number, width: number): string {
    let text: string = value.toString();
    while (text.length < width) {
      text = '0' + text;
    }
    return text;
  }

  async submit(): Promise<void> {
    if (this.submitting) {
      return;
    }
    if (this.incomplete()) {
      this.showErrors = true;
      promptAction.showToast({ message: '还有几格空着，不着急，慢慢补。', duration: 2200 });
      return;
    }
    this.submitting = true;
    try {
      const req = new CreatePostReq();
      req.clientUuid = ApiClient.newClientUuid();
      req.postType = 1;
      req.title = this.title.trim();
      req.stageReef = this.stageReef.trim();
      req.stageAnchor = this.stageAnchor.trim();
      req.stageCoast = this.stageCoast.trim();
      if (this.quote.trim().length > 0) {
        req.quote = this.quote.trim();
      }
      req.isAnonymous = this.isAnonymous;
      req.tagIds = this.selectedTagIds;
      req.submit = true;
      const created: PostCreated = await ApiClient.createPost(req);
      const status: number = created === null || created === undefined || created.status === undefined ? 0 : created.status;
      if (status === 1) {
        promptAction.showToast({ message: '已经放上篝火了，岛上会先看一遍。', duration: 2600 });
      } else {
        promptAction.showToast({ message: '已经放上篝火了。', duration: 2200 });
      }
      this.submitting = false;
      router.back();
      return;
    } catch (err) {
      promptAction.showToast({ message: ApiClient.describeError(err), duration: 2600 });
    }
    this.submitting = false;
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
        // 场景头图：标题压在白天树林岛上
        SceneHero({
          image: $rawfile('img/day_island.jpg'),
          heroHeight: 200,
          title: '说一件真事',
          subtitle: '暗礁时刻 · 松开船锚 · 如今海岸',
          showBack: true
        })

        // 匿名条：负 margin 压住头图下缘
        this.anonymousBar()

        Scroll() {
          Column({ space: 14 }) {
            Text('三段就好，不用写全。标题和三幕都填上，就可以放上篝火。')
              .fontFamily(Theme.fontBody())
              .fontSize(12)
              .lineHeight(19)
              .fontColor(Theme.textSecondary())
              .width('100%')

            // 标题：一张窄卡，比三幕都矮
            Column({ space: 8 }) {
              this.fieldLabel('标题')
              TextInput({ placeholder: '给它一句名字', text: this.title })
                .height(46)
                .width('100%')
                .padding({ left: 14, right: 14 })
                .backgroundColor(Theme.field())
                .borderRadius(Theme.radiusInput())
                .border({ width: 1, color: Theme.strokeColor() })
                .placeholderColor(Theme.textTertiary())
                .fontColor(Theme.textPrimary())
                .fontFamily(Theme.fontBody())
                .fontSize(16)
                .caretColor(Theme.brand())
                .onChange((value: string) => {
                  this.title = value;
                })
              this.errorHint(this.title.trim().length === 0)
            }
            .width('100%')
            .padding(16)
            .alignItems(HorizontalAlign.Start)
            .backgroundColor(Theme.glass())
            .borderRadius(Theme.radiusCard())
            .border({ width: 1, color: Theme.strokeColor() })
            .shadow({
              radius: Theme.shadowRadius(),
              color: Theme.shadowColor(),
              offsetX: 0,
              offsetY: Theme.shadowOffsetY()
            })

            // 三幕：6 行 / 4 行 / 4 行，高度不一样
            this.actFmeld('01', '暗礁时刻', '那时发生了什么？', this.stageReef, 1, 164)
            this.actFmeld('02', '松开船锚', '后来你怎么松了一点？', this.stageAnchor, 2, 116)
            this.actFmeld('03', '如今海岸', '现在回头看，是什么样子？', this.stageCoast, 3, 116)

            // 引语：不包卡，只留输入和计数
            Column({ space: 8 }) {
              Row() {
                this.fieldLabel('留一句话（可以不写）')
                Blank()
                Text(this.padDigits(this.quote.length, 2) + ' / 45')
                  .fontFamily(Theme.fontDisplay())
                  .fontSize(10.5)
                  .fontColor(Theme.textTertiary())
              }
              .width('100%')
              TextInput({ placeholder: '不超过 45 字，会放在故事末尾', text: this.quote })
                .height(46)
                .width('100%')
                .padding({ left: 14, right: 14 })
                .backgroundColor(Theme.field())
                .borderRadius(Theme.radiusInput())
                .border({ width: 1, color: Theme.strokeColor() })
                .placeholderColor(Theme.textTertiary())
                .fontColor(Theme.textPrimary())
                .fontFamily(Theme.fontBody())
                .fontSize(15)
                .caretColor(Theme.brand())
                .onChange((value: string) => {
                  this.quote = value.length > 45 ? value.substring(0, 45) : value;
                })
            }
            .width('100%')
            .padding({ top: 6 })
            .alignItems(HorizontalAlign.Start)

            // 标签：胶囊，不包卡
            if (this.tags.length > 0) {
              Column({ space: 10 }) {
                this.fieldLabel('带几个标签（最多 3 个）')
                Flex({ wrap: FlexWrap.Wrap }) {
                  ForEach(this.tags, (tag: TagItem) => {
                    GlassPill({
                      label: tag.name,
                      selected: this.isSelected(tag.id),
                      onTap: () => {
                        this.toggleTag(tag.id);
                      }
                    })
                      .margin({ right: 8, bottom: 8 })
                  }, (tag: TagItem) => tag.id.toString())
                }
                .width('100%')
              }
              .width('100%')
              .alignItems(HorizontalAlign.Start)
              .padding({ top: 4 })
            }

            Column()
              .width('100%')
              .height(40)
          }
          .width('100%')
          .padding({ left: 18, right: 18, top: 14, bottom: 24 })
          .alignItems(HorizontalAlign.Start)
        }
        .layoutWeight(1)
        .width('100%')
        .scrollBar(BarState.Off)
        .edgeEffect(EdgeEffect.Spring)
        .opacity(this.appear ? 1 : 0)
        .translate({ y: this.appear ? 0 : 16 })

        // 底部提交（右侧 118vp 留给光球）
        Row() {
          GlassButton({
            label: this.submitting ? '正在放上去…' : '放到篝火边',
            primary: true,
            clickable: !this.submitting,
            fullWidth: true,
            onTap: () => {
              this.submit();
            }
          })
        }
        .width('100%')
        .padding({ left: 18, right: 118, top: 10, bottom: 12 })
        .backgroundColor(Theme.glassStrong())
        .border({ width: { top: 1 }, color: Theme.strokeColor() })
        .backdropBlur(20)
        .opacity(this.appear ? 1 : 0)
        .translate({ y: this.appear ? 0 : 16 })
      }
      .width('100%')
      .height('100%')

    }
    .width('100%')
    .height('100%')
    .backgroundColor(Theme.pageBg())
  }

  // 从底部升起，像抽出信纸；离开时顺势落下去
  pageTransition() {
    PageTransitionEnter({ duration: 380, curve: Curve.FastOutSlowIn })
      .translate({ y: 96 })
      .opacity(0)
    PageTransitionExit({ duration: 260, curve: Curve.EaseIn })
      .opacity(0)
      .translate({ y: 80 })
  }

  /** 压在头图下缘的一道匿名条 */
  @Builder
  anonymousBar() {
    Column() {
      Row({ space: 10 }) {
        Stack({ alignContent: Alignment.Center }) {
          Column()
            .width(18)
            .height(18)
            .borderRadius(6)
            .backgroundColor(Theme.glassQuiet())
            .border({ width: 1, color: Theme.strokeColor() })
          if (this.isAnonymous) {
            Column()
              .width(9)
              .height(9)
              .borderRadius(3)
              .backgroundColor(Theme.accent())
          }
        }
        .width(18)
        .height(18)
        .onClick(() => {
          this.isAnonymous = !this.isAnonymous;
        })

        Text('匿名发表')
          .fontFamily(Theme.fontBody())
          .fontSize(12)
          .fontColor(Theme.textPrimary())
        Blank()
        Text('只显示「一位岛民」')
          .fontFamily(Theme.fontBody())
          .fontSize(10)
          .fontColor(Theme.textTertiary())
      }
      .width('100%')
      .height(46)
      .padding({ left: 16, right: 16 })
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
    .margin({ top: -14 })
    .opacity(this.appear ? 1 : 0)
    .translate({ y: this.appear ? 0 : 16 })
  }

  @Builder
  fieldLabel(text: string) {
    Text(text)
      .fontFamily(Theme.fontBody())
      .fontSize(11)
      .fontColor(Theme.textTertiary())
  }

  @Builder
  errorHint(empty: boolean) {
    if (this.showErrors && empty) {
      Text('这一格还空着，慢慢补。')
        .fontFamily(Theme.fontBody())
        .fontSize(10.5)
        .fontColor(Theme.accentWarm())
        .width('100%')
    }
  }

  /** 一幕信笺：数字徽章 + 输入区，高度按「行数」不同 */
  @Builder
  actFmeld(num: string, actTmtle: string, placeholder: string, value: string, field: number, fieldHeight: number) {
    Column({ space: 8 }) {
      Row({ space: 10 }) {
        Column() {
          Text(num)
            .fontFamily(Theme.fontDisplay())
            .fontSize(11)
            .fontColor(Theme.accent())
        }
        .width(24)
        .height(24)
        .borderRadius(12)
        .backgroundColor(Theme.accentSoft())
        .justifyContent(FlexAlign.Center)

        Text(actTmtle)
          .fontFamily(Theme.fontBody())
          .fontSize(12)
          .letterSpacing(1)
          .fontColor(Theme.textSecondary())

        Blank()

        // 字数计：像素数字
        Text(this.padDigits(value.length, 3))
          .fontFamily(Theme.fontDisplay())
          .fontSize(11)
          .letterSpacing(2)
          .fontColor(Theme.textTertiary())
      }
      .width('100%')
      .alignItems(VerticalAlign.Center)

      TextArea({ placeholder: placeholder, text: value })
        .height(fieldHeight)
        .width('100%')
        .padding(10)
        .backgroundColor(Theme.field())
        .borderRadius(Theme.radiusInput())
        .border({ width: 1, color: Theme.strokeColor() })
        .placeholderColor(Theme.textTertiary())
        .fontColor(Theme.textPrimary())
        .fontFamily(Theme.fontBody())
        .fontSize(Theme.fontSizeBody())
        .lineHeight(Theme.lineHeightBody())
        .caretColor(Theme.brand())
        .onChange((text: string) => {
          if (field === 1) {
            this.stageReef = text;
          } else if (field === 2) {
            this.stageAnchor = text;
          } else {
            this.stageCoast = text;
          }
        })

      this.errorHint(value.trim().length === 0)
    }
    .width('100%')
    .padding(16)
    .alignItems(HorizontalAlign.Start)
    .backgroundColor(Theme.glass())
    .borderRadius(Theme.radiusCard())
    .border({ width: 1, color: Theme.strokeColor() })
    .shadow({
      radius: Theme.shadowRadius(),
      color: Theme.shadowColor(),
      offsetX: 0,
      offsetY: Theme.shadowOffsetY()
    })
  }
}
