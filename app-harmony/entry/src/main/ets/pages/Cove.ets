// 模块：页面 · 避风湾（Cove）
// 职责：一个呼吸节拍（由 /selfcare/activities 的 config 生成）
import { promptAction, router } from '@kit.ArkUI';
import { ApiClient, SelfcareActivity, SelfcareConfig, SelfcareRecordCreated } from '../common/ApiClient';
import { Palette, Theme } from '../common/Theme';
import { GlassButton, GlassPill } from '../components/Glass';
import { BreathGlow, StarField } from '../components/Atmosphere';
import { AmbientBar } from '../components/AmbientBar';
import { Copy } from '../common/Copy';

/** 一个呼吸节拍（由 /selfcare/activities 的 config 生成） */
interface BreathStep {
  label: string;
  secs: number;
  target: number;
}

/**
 * 避风湾：整屏星空底图 + 深蓝渐变 + 常驻星野
 * 画面：中央一团 300vp 的暖光随节律呼吸，倒计时压在光里；五感是横向小卡，声景是纯文本行
 * 接口：GET /selfcare/activities、POST /selfcare/records、PATCH /selfcare/records/{id}/finish
 */
@Entry
@Component
struct Cove {
  @StorageProp('imageTick') imageTick: number = 0;
  // loading | ready | empty | error
  @State phase: string = 'loading';
  @State breathings: SelfcareActivity[] = [];
  @State senses: SelfcareActivity[] = [];
  @State sounds: SelfcareActivity[] = [];
  @State currentIndex: number = 0;
  @State currentName: string = '潮汐呼吸';
  @State running: boolean = false;
  @State phaseText: string = '吸气';
  @State phaseLeft: number = 4;
  @State cyclesLeft: number = 4;
  @State ringScale: number = 0.86;
  @State senseActiveId: number = 0;
  @State appear: boolean = false;
  private recordId: number = 0;
  private senseRecordId: number = 0;
  private timer: number = -1;
  private steps: BreathStep[] = [];
  private stepIndex: number = 0;
  private stepElapsed: number = 0;
  @State startHint: string = '准备好了吗';
  @State endHint: string = '不用做完，随时可以停。';

  aboutToAppear(): void {
    Theme.init(new Date().getHours());
    Copy.load().then(() => {
      this.startHint = Copy.get('cove.hint_start', '准备好了吗');
      this.endHint = Copy.get('cove.hint_end', '不用做完，随时可以停。');
    });
    this.loadActivities();
    animateTo({ duration: 520, curve: Curve.FastOutSlowIn }, () => {
      this.appear = true;
    });
  }

  aboutToDisappear(): void {
    this.stopTimer();
    // 离开时把未结束的记录收尾，不计入完成
    if (this.recordId > 0) {
      ApiClient.finishSelfcare(this.recordId, false).catch(() => {
      });
      this.recordId = 0;
    }
    if (this.senseRecordId > 0) {
      ApiClient.finishSelfcare(this.senseRecordId, false).catch(() => {
      });
      this.senseRecordId = 0;
    }
  }

  async loadActivities(): Promise<void> {
    this.phase = 'loading';
    try {
      const list: SelfcareActivity[] = await ApiClient.selfcareActivities();
      this.breathings = list.filter((item: SelfcareActivity) => item.type === 1);
      this.senses = list.filter((item: SelfcareActivity) => item.type === 2 || item.type === undefined);
      this.sounds = list.filter((item: SelfcareActivity) => item.type === 3);
      if (this.breathings.length === 0 && this.senses.length === 0 && this.sounds.length === 0) {
        this.phase = 'empty';
        return;
      }
      if (this.breathings.length > 0) {
        this.currentIndex = 0;
        this.currentName = this.breathings[0].name;
        this.resetRingToDefault();
      }
      this.phase = 'ready';
    } catch (err) {
      this.phase = 'error';
    }
  }

  // ---------- 呼吸节律 ----------
  private currentBreathing(): SelfcareActivity | null {
    if (this.currentIndex < 0 || this.currentIndex >= this.breathings.length) {
      return null;
    }
    return this.breathings[this.currentIndex];
  }

  private cfgNumber(key: string, fallback: number): number {
    const activity: SelfcareActivity | null = this.currentBreathing();
    if (activity === null || activity.config === undefined || activity.config === null) {
      return fallback;
    }
    const config: SelfcareConfig = activity.config;
    let value: number | undefined = undefined;
    if (key === 'inhale_sec') {
      value = config.inhale_sec;
    } else if (key === 'hold1_sec') {
      value = config.hold1_sec;
    } else if (key === 'exhale_sec') {
      value = config.exhale_sec;
    } else if (key === 'hold2_sec') {
      value = config.hold2_sec;
    } else if (key === 'cycles') {
      value = config.cycles;
    } else if (key === 'inhale_rounds') {
      value = config.inhale_rounds;
    }
    if (value === undefined || value === null || value <= 0) {
      return fallback;
    }
    return value;
  }

  private buildSteps(): void {
    const inhale: number = this.cfgNumber('inhale_sec', 4);
    const hold1: number = this.cfgNumber('hold1_sec', 4);
    const exhale: number = this.cfgNumber('exhale_sec', 4);
    const hold2: number = this.cfgNumber('hold2_sec', 4);
    const rounds: number = this.cfgNumber('inhale_rounds', 1);
    const steps: BreathStep[] = [];
    // 生理性叹息是「两次吸气 + 一次长呼气」
    for (let i = 0; i < rounds; i++) {
      steps.push({ label: '吸气', secs: inhale, target: 1.0 });
    }
    if (hold1 > 0) {
      steps.push({ label: '屏息', secs: hold1, target: 1.0 });
    }
    steps.push({ label: '呼气', secs: exhale, target: 0.86 });
    if (hold2 > 0) {
      steps.push({ label: '屏息', secs: hold2, target: 0.86 });
    }
    this.steps = steps;
  }

  private resetRingToDefault(): void {
    const inhale: number = this.cfgNumber('inhale_sec', 4);
    this.ringScale = 0.86;
    this.phaseText = '吸气';
    this.phaseLeft = inhale;
    this.cyclesLeft = this.cfgNumber('cycles', 4);
  }

  private stopTimer(): void {
    if (this.timer >= 0) {
      clearInterval(this.timer);
      this.timer = -1;
    }
  }

  private applyStep(): void {
    const step: BreathStep = this.steps[this.stepIndex];
    this.phaseText = step.label;
    this.phaseLeft = step.secs;
    animateTo({ duration: step.secs * 1000, curve: Curve.EaseInOut }, () => {
      this.ringScale = step.target;
    });
  }

  private tick(): void {
    if (!this.running || this.steps.length === 0) {
      return;
    }
    const step: BreathStep = this.steps[this.stepIndex];
    this.stepElapsed = this.stepElapsed + 1;
    this.phaseLeft = step.secs - this.stepElapsed;
    if (this.stepElapsed < step.secs) {
      return;
    }
    this.stepElapsed = 0;
    this.stepIndex = this.stepIndex + 1;
    if (this.stepIndex >= this.steps.length) {
      this.stepIndex = 0;
      this.cyclesLeft = this.cyclesLeft - 1;
      if (this.cyclesLeft <= 0) {
        this.finishBreathing();
        return;
      }
    }
    this.applyStep();
  }

  async beginBreathing(): Promise<void> {
    if (this.running) {
      return;
    }
    const activity: SelfcareActivity | null = this.currentBreathing();
    if (activity === null) {
      return;
    }
    this.buildSteps();
    this.stepIndex = 0;
    this.stepElapsed = 0;
    this.cyclesLeft = this.cfgNumber('cycles', 4);
    this.running = true;
    this.applyStep();
    this.stopTimer();
    this.timer = setInterval(() => {
      this.tick();
    }, 1000);
    try {
      const created: SelfcareRecordCreated = await ApiClient.startSelfcare(activity.id);
      this.recordId = created === null || created === undefined ? 0 : created.id;
    } catch (err) {
      // 记录失败也允许先把这轮呼吸做完
      this.recordId = 0;
      promptAction.showToast({ message: '这次先不记账，光球照常', duration: 2000 });
    }
  }

  async finishBreathing(): Promise<void> {
    this.running = false;
    this.stopTimer();
    this.resetRingToDefault();
    const id: number = this.recordId;
    this.recordId = 0;
    if (id > 0) {
      try {
        await ApiClient.finishSelfcare(id, true);
      } catch (err) {
        promptAction.showToast({ message: '海面信号不太好，这轮没记上', duration: 2000 });
        return;
      }
    }
    promptAction.showToast({ message: '这一轮就到这里，慢慢来。', duration: 2200 });
  }

  selectRhythm(index: number): void {
    if (this.running || index === this.currentIndex) {
      return;
    }
    this.currentIndex = index;
    if (index >= 0 && index < this.breathings.length) {
      this.currentName = this.breathings[index].name;
    }
    this.resetRingToDefault();
  }

  // ---------- 五感 / 音景 ----------
  async toggleSense(activity: SelfcareActivity): Promise<void> {
    if (this.senseActiveId === activity.id) {
      const id: number = this.senseRecordId;
      this.senseActiveId = 0;
      this.senseRecordId = 0;
      if (id > 0) {
        try {
          await ApiClient.finishSelfcare(id, true);
          promptAction.showToast({ message: '记下了。', duration: 1800 });
        } catch (err) {
          promptAction.showToast({ message: '海面信号不太好，这次没记上', duration: 2000 });
        }
      }
      return;
    }
    this.senseActiveId = activity.id;
    try {
      const created: SelfcareRecordCreated = await ApiClient.startSelfcare(activity.id);
      this.senseRecordId = created === null || created === undefined ? 0 : created.id;
      promptAction.showToast({ message: '开始了，不用急。', duration: 1800 });
    } catch (err) {
      this.senseRecordId = 0;
      promptAction.showToast({ message: '海面信号不太好，先自己坐一会儿', duration: 2000 });
    }
  }

  private senseDescription(item: SelfcareActivity): string {
    let base: string = item.type === 3 ? '听一段潮声，闭眼就好' : '用五感把自己带回此刻';
    if (item.description !== undefined && item.description !== null && item.description.length > 0) {
      base = item.description;
    }
    const config: SelfcareConfig | undefined = item.config;
    if (config !== undefined && config !== null && config.duration_sec !== undefined
      && config.duration_sec !== null && config.duration_sec > 0) {
      return base + ' · ' + config.duration_sec + ' 秒';
    }
    return base;
  }

  private hintText(): string {
    if (this.phase === 'loading') {
      return '正在把潮汐摆好…';
    }
    if (this.phase === 'error') {
      return '海面信号不太好，等会儿再试';
    }
    return '避风湾今天很安静，晚一点再来看看。';
  }

  build() {
    Stack({ alignContent: Alignment.BottomEnd }) {
      // 整屏底图：星空
      Image($rawfile('img/night_sky.jpg'))
        .width('100%')
        .height('100%')
        .objectFit(ImageFit.Cover)
        .interpolation(ImageInterpolation.High)

      // 深蓝压暗，越往下越沉
      Column()
        .width('100%')
        .height('100%')
        .linearGradient({
          angle: 180,
          colors: [[Palette.scrim, 0.0], [Palette.scrim, 0.5], [Palette.abyssalNavy, 1.0]]
        })

      // 常驻星野
      StarField()

      Column() {
        // 浮动返回 + 居中页名（没有整条页头）
        Row() {
          Text('‹')
            .fontSize(24)
            .fontColor(Theme.textOnDark())
            .width(38)
            .height(38)
            .textAlign(TextAlign.Center)
            .borderRadius(19)
            .backgroundColor(Theme.glassOnDark())
            .backdropBlur(12)
            .border({ width: 1, color: Palette.nightStroke })
            .onClick(() => {
              router.back();
            })
          Text('避 风 湾')
            .fontFamily(Theme.fontBody())
            .fontSize(11)
            .letterSpacing(4)
            .fontColor(Palette.nightInkSoft)
            .layoutWeight(1)
            .textAlign(TextAlign.Center)
          Blank().width(38)
        }
        .width('100%')
        .height(52)
        .padding({ left: 16, right: 16, top: 8 })
        .alignItems(VerticalAlign.Center)

        if (this.phase === 'loading' || this.phase === 'error' || this.phase === 'empty') {
          Column() {
            this.darkHint()
          }
          .layoutWeight(1)
          .width('100%')
        } else {
          Scroll() {
            Column() {
              // 当前节律：小字 + 大字
              Column({ space: 4 }) {
                Text('此 刻')
                  .fontFamily(Theme.fontBody())
                  .fontSize(10)
                  .letterSpacing(3)
                  .fontColor(Palette.nightInkSoft)
                Text(this.currentName)
                  .fontFamily(Theme.fontBody())
                  .fontSize(24)
                  .fontWeight(FontWeight.Medium)
                  .fontColor(Palette.nightInk)
              }
              .width('100%')
              .alignItems(HorizontalAlign.Start)
              .margin({ top: 14 })

              // 中央呼吸光球 + 倒计时（两行小字）
              Stack({ alignContent: Alignment.Center }) {
                Column() {
                  BreathGlow({ diameter: 300, warm: true })
                }
                .scale({ x: this.ringScale, y: this.ringScale })

                Column({ space: 8 }) {
                  Text(this.running ? this.phaseText : this.startHint)
                    .fontFamily(Theme.fontBody())
                    .fontSize(12)
                    .letterSpacing(3)
                    .fontColor(Palette.nightInkSoft)
                  Text(this.running ? Math.ceil(this.phaseLeft).toString() : '—')
                    .fontFamily(Theme.fontDisplay())
                    .fontSize(48)
                    .letterSpacing(2)
                    .fontColor(Palette.nightInk)
                  Text(this.running ? '还剩 ' + this.cyclesLeft + ' 轮' : '跟着光，睁眼也可以')
                    .fontFamily(Theme.fontBody())
                    .fontSize(10.5)
                    .fontColor(Palette.nightInkSoft)
                }
              }
              .width('100%')
              .height(348)

              Text('呼气的时候，可以慢一点。')
                .fontFamily(Theme.fontBody())
                .fontSize(12)
                .fontColor(Palette.nightInkSoft)
                .width('100%')
                .textAlign(TextAlign.Center)
                .margin({ bottom: 18 })

              // 节律切换：玻璃胶囊居中
              Flex({ wrap: FlexWrap.Wrap, justifyContent: FlexAlign.Center }) {
                ForEach(this.breathings, (item: SelfcareActivity, index: number) => {
                  GlassPill({
                    label: item.name,
                    selected: index === this.currentIndex,
                    onTap: () => {
                      this.selectRhythm(index);
                    }
                  })
                    .margin({ right: 8, bottom: 8 })
                }, (item: SelfcareActivity) => item.id.toString())
              }
              .width('100%')

              // 开始 / 结束
              Row() {
                GlassButton({
                  label: this.running ? '先到这里' : '开始这一轮',
                  primary: !this.running,
                  onTap: () => {
                    if (this.running) {
                      this.finishBreathing();
                    } else {
                      this.beginBreathing();
                    }
                  }
                })
              }
              .width('100%')
              .justifyContent(FlexAlign.Center)
              .margin({ top: 12 })

              // 五感：横向滚动小卡
              if (this.senses.length > 0) {
                this.sectionLabel('五感着陆', 30)
                Scroll() {
                  Row({ space: 10 }) {
                    ForEach(this.senses, (item: SelfcareActivity) => {
                      this.senseTile(item)
                    }, (item: SelfcareActivity) => item.id.toString())
                  }
                  .height(126)
                  .alignItems(VerticalAlign.Top)
                }
                .scrollable(ScrollDirection.Horizontal)
                .scrollBar(BarState.Off)
                .width('100%')
                .height(126)
                .align(Alignment.Start)
              }

              // 自然声景：真实播放（AVPlayer 循环 3 段合成环境音）
              this.sectionLabel('自然声景', 26)
              AmbientBar()
              Text('轻点播放，会和呼吸一起慢下来')
                .fontFamily(Theme.fontBody())
                .fontSize(10)
                .fontColor(Palette.nightInkSoft)
                .margin({ top: 10 })

              Text(this.endHint)
                .fontFamily(Theme.fontBody())
                .fontSize(10)
                .fontColor(Palette.nightInkSoft)
                .width('100%')
                .textAlign(TextAlign.Center)
                .margin({ top: 26, bottom: 130 })
            }
            .width('100%')
            .padding({ left: 18, right: 18 })
            .alignItems(HorizontalAlign.Start)
          }
          .layoutWeight(1)
          .width('100%')
          .scrollBar(BarState.Off)
          .edgeEffect(EdgeEffect.Spring)
          .opacity(this.appear ? 1 : 0)
          .translate({ y: this.appear ? 0 : 16 })
        }
      }
      .width('100%')
      .height('100%')

      // 悬浮光球导航
    }
    .width('100%')
    .height('100%')
  }

  // 潜入水下：先收再放——进来时从略小处撑开，离开时反向放大淡出
  pageTransition() {
    PageTransitionEnter({ duration: 520, curve: Curve.FastOutSlowIn })
      .opacity(0)
      .scale({ x: 0.94, y: 0.94 })
    PageTransitionExit({ duration: 300, curve: Curve.EaseIn })
      .opacity(0)
      .scale({ x: 1.03, y: 1.03 })
  }

  /** 深色三态 */
  @Builder
  darkHint() {
    Column({ space: 14 }) {
      if (this.phase === 'loading') {
        LoadingProgress()
          .width(30)
          .height(30)
          .color(Theme.accent())
      }
      Text(this.hintText())
        .fontFamily(Theme.fontBody())
        .fontSize(12.5)
        .lineHeight(20)
        .fontColor(Palette.nightInkSoft)
        .textAlign(TextAlign.Center)
        .padding({ left: 24, right: 24 })
      if (this.phase === 'error') {
        GlassButton({
          label: '再试一次',
          primary: false,
          onTap: () => {
            this.loadActivities();
          }
        })
      }
    }
    .width('100%')
    .padding({ top: 32, bottom: 32 })
    .alignItems(HorizontalAlign.Center)
  }

  /** 小节标题 */
  @Builder
  sectionLabel(text: string, topMargin: number) {
    Text(text)
      .fontFamily(Theme.fontBody())
      .fontSize(10.5)
      .letterSpacing(2)
      .fontColor(Palette.nightInkSoft)
      .width('100%')
      .margin({ top: topMargin, bottom: 10 })
  }

  /** 五感小卡：横向滚动里的一块，纵向比主光球矮很多 */
  @Builder
  senseTile(item: SelfcareActivity) {
    Column() {
      Text(item.name)
        .fontFamily(Theme.fontBody())
        .fontSize(15)
        .fontColor(Palette.nightInk)
        .width('100%')
      Text(this.senseDescription(item))
        .fontFamily(Theme.fontBody())
        .fontSize(10.5)
        .lineHeight(16)
        .fontColor(Palette.nightInkSoft)
        .width('100%')
        .margin({ top: 6 })
      Blank()
      GlassPill({
        label: this.senseActiveId === item.id ? '先到这里' : '开始',
        selected: this.senseActiveId === item.id,
        onTap: () => {
          this.toggleSense(item);
        }
      })
    }
    .width(156)
    .height(126)
    .padding(14)
    .alignItems(HorizontalAlign.Start)
    .backgroundColor(Palette.nightGlass)
    .borderRadius(Theme.radiusCard())
    .border({ width: 1, color: Palette.nightStroke })
    .shadow({
      radius: Theme.shadowRadius(),
      color: Palette.shadowNight,
      offsetX: 0,
      offsetY: Theme.shadowOffsetY()
    })
  }

}
