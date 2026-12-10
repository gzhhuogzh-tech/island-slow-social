// 模块：页面 · 同频海湾（Bay）
// 职责：无言共在——挂一颗光点，跟着同一节奏呼吸，不说话也不留历史
import { router } from '@kit.ArkUI';
import { Palette, Theme } from '../common/Theme';
import { ApiClient, BayLight, BayState, MoodRecord } from '../common/ApiClient';
import { StarField, BreathGlow } from '../components/Atmosphere';

/**
 * 同频海湾：所有在线的人各挂一颗光点，按服务器给的时间起点一起呼吸。
 * 不显示名字、不留历史；离开页面就熄灭。
 */
@Entry
@Component
struct Bay {
  @State count: number = 0;
  @State lights: BayLight[] = [];
  @State ringScale: number = 0.7;
  @State ringAlpha: number = 0.25;
  @State phaseText: string = '吸';
  @State joined: boolean = false;
  @State failed: boolean = false;

  private moodCode: string = '';
  private lightId: string = '';
  private inhaleMs: number = 4000;
  private exhaleMs: number = 6000;
  private epochMs: number = 0;
  private beatTimer: number = -1;
  private pollTimer: number = -1;
  private heartbeatTimer: number = -1;

  aboutToAppear(): void {
    Theme.init(new Date().getHours());
    this.loadMoodAndJoin();
  }

  aboutToDisappear(): void {
    this.stopTimers();
    if (this.joined) {
      ApiClient.bayLeave().catch(() => {
      });
    }
  }

  private stopTimers(): void {
    if (this.beatTimer >= 0) {
      clearInterval(this.beatTimer);
      this.beatTimer = -1;
    }
    if (this.pollTimer >= 0) {
      clearInterval(this.pollTimer);
      this.pollTimer = -1;
    }
    if (this.heartbeatTimer >= 0) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = -1;
    }
  }

  private async loadMoodAndJoin(): Promise<void> {
    try {
      const moods: MoodRecord[] = await ApiClient.listMoods(1);
      if (moods.length > 0 && moods[0].moodCode !== undefined) {
        this.moodCode = moods[0].moodCode;
      }
    } catch (e) {
      // 没有今天的海况就不带颜色，光点默认暖色
    }
    try {
      const result = await ApiClient.bayPresence(this.moodCode);
      this.lightId = result.lightId;
      this.count = result.count;
      this.joined = true;
      this.startTimers();
      await this.refresh();
    } catch (e) {
      this.failed = true;
    }
  }

  private startTimers(): void {
    this.beatTimer = setInterval(() => {
      this.tickBreath();
    }, 100);
    this.pollTimer = setInterval(() => {
      this.refresh();
    }, 2000);
    this.heartbeatTimer = setInterval(() => {
      ApiClient.bayPresence(this.moodCode).catch(() => {
      });
    }, 8000);
  }

  private async refresh(): Promise<void> {
    try {
      const state: BayState = await ApiClient.bayState();
      this.count = state.count;
      this.lights = state.lights;
      this.inhaleMs = state.breath.inhaleMs;
      this.exhaleMs = state.breath.exhaleMs;
      this.epochMs = state.breath.epochMs;
      this.failed = false;
    } catch (e) {
      this.failed = true;
    }
  }

  private tickBreath(): void {
    if (this.epochMs <= 0) {
      return;
    }
    const now: number = Date.now();
    const cycle: number = this.inhaleMs + this.exhaleMs;
    const offset: number = (now - this.epochMs) % cycle;
    if (offset < this.inhaleMs) {
      // 吸：光晕慢慢张开
      const k: number = offset / this.inhaleMs;
      this.ringScale = 0.66 + 0.34 * k;
      this.ringAlpha = 0.18 + 0.22 * k;
      this.phaseText = '吸';
    } else {
      // 呼：慢慢收回
      const k: number = (offset - this.inhaleMs) / this.exhaleMs;
      this.ringScale = 1.0 - 0.34 * k;
      this.ringAlpha = 0.40 - 0.22 * k;
      this.phaseText = '呼';
    }
  }

  /** 把 lightId 稳定映射到画面正中一块区域，别人的光点位置每次都一样 */
  private lightX(lightId: string): string {
    let h: number = 0;
    for (let i = 0; i < lightId.length; i++) {
      h = (h * 31 + lightId.charCodeAt(i)) % 997;
    }
    return (14 + h % 72).toString() + '%';
  }

  private lightY(lightId: string): string {
    let h: number = 0;
    for (let i = 0; i < lightId.length; i++) {
      h = (h * 37 + lightId.charCodeAt(i)) % 991;
    }
    return (22 + h % 54).toString() + '%';
  }

  build() {
    Stack({ alignContent: Alignment.TopStart }) {
      Column()
        .width('100%')
        .height('100%')
        .linearGradient({
          angle: 180,
          colors: [[Palette.nightTop, 0.0], [Palette.nightMid, 0.55], [Palette.nightBottom, 1.0]]
        })
      StarField()

      // 呼吸引导环（所有人同相位）
      BreathGlow({ diameter: 320, warm: true })
        .position({ x: '50%', y: '46%' })
        .translate({ x: -160, y: -160 })
        .scale({ x: this.ringScale, y: this.ringScale })
        .hitTestBehavior(HitTestMode.None)
      Column()
        .width(210)
        .height(210)
        .borderRadius(105)
        .border({ width: 1, color: 'rgba(240,215,170,0.30)' })
        .position({ x: '50%', y: '46%' })
        .translate({ x: -105, y: -105 })
        .scale({ x: this.ringScale, y: this.ringScale })
        .opacity(this.ringAlpha)
        .hitTestBehavior(HitTestMode.None)

      // 别人的光点：只有颜色和位置，没有名字
      ForEach(this.lights, (light: BayLight) => {
        Column()
          .width(10)
          .height(10)
          .borderRadius(5)
          .backgroundColor(Theme.bayLight(light.moodCode))
          .shadow({ radius: 14, color: Theme.bayLight(light.moodCode) })
          .position({ x: this.lightX(light.lightId), y: this.lightY(light.lightId) })
          .opacity(0.9)
      }, (light: BayLight) => light.lightId)

      // 顶部
      Row() {
        Text('‹')
          .fontSize(24)
          .fontColor(Theme.textOnImage())
          .width(44)
          .height(44)
          .textAlign(TextAlign.Center)
          .onClick(() => router.back())
        Blank()
      }
      .width('100%')
      .padding({ left: 10, top: 8 })

      Column() {
        Text('同频海湾')
          .fontFamily(Theme.fontBody())
          .fontSize(13)
          .letterSpacing(4)
          .fontColor(Theme.textOnImageSoft())
        Text(this.joined ? '此刻有 ' + this.count + ' 个人和你一样靠岸' : '正在靠岸…')
          .fontFamily(Theme.fontBody())
          .fontSize(20)
          .fontColor(Theme.textOnImage())
          .margin({ top: 10 })
          .textAlign(TextAlign.Center)
        Text(this.failed ? '海面信号不太好，光点会慢慢回来' : '不用说话，跟着光呼吸就好')
          .fontFamily(Theme.fontBody())
          .fontSize(12)
          .fontColor(Theme.textOnImageFaint())
          .margin({ top: 8 })
          .textAlign(TextAlign.Center)
      }
      .width('100%')
      .padding({ top: 120 })
      .alignItems(HorizontalAlign.Center)
      .hitTestBehavior(HitTestMode.None)

      // 底部提示
      Column() {
        Text(this.phaseText)
          .fontFamily(Theme.fontBody())
          .fontSize(12)
          .fontColor(Theme.textOnImageSoft())
        Text('吸 4 秒 · 呼 6 秒')
          .fontFamily(Theme.fontBody())
          .fontSize(10)
          .fontColor(Theme.textOnImageFaint())
          .margin({ top: 4 })
        Text('离开后，光就灭了。')
          .fontFamily(Theme.fontBody())
          .fontSize(10)
          .fontColor(Theme.textOnImageFaint())
          .margin({ top: 14 })
      }
      .width('100%')
      .position({ x: 0, y: '86%' })
      .alignItems(HorizontalAlign.Center)
      .hitTestBehavior(HitTestMode.None)
    }
    .width('100%')
    .height('100%')
    .backgroundColor(Palette.nightTop)
  }
}
