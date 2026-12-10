// 模块：页面 · 选海况（MoodPick）
// 职责：从首页/我的岛进入，选一档今日海况并写入后端，然后回海岸
import { router } from '@kit.ArkUI';
import { Palette, Theme } from '../common/Theme';
import { ApiClient } from '../common/ApiClient';
import { Session } from '../common/Session';
import { TokenStore } from '../common/TokenStore';
import { GlassCard, GlassButton } from '../components/Glass';
import { MistLayer, StarField, BreathGlow } from '../components/Atmosphere';

interface MoodOption {
  code: string;
  name: string;
  hint: string;
}

/**
 * 选海况：首屏不再承担这个功能，改成从海岸点「重选」进来。
 * 选完写入 /moods，回首页让全站光色跟着变。
 */
@Entry
@Component
struct MoodPick {
  @State selected: number = 1;
  @State busy: boolean = false;
  @State night: boolean = false;
  @State appear: boolean = false;

  private moods: MoodOption[] = [
    { code: 'sunny_breeze', name: '晴朗微风', hint: '心绪平和，适合记一笔微光' },
    { code: 'sea_fog', name: '海雾弥漫', hint: '有点内耗，看看别人的故事' },
    { code: 'undercurrent', name: '暗流涌动', hint: '紧绷着，做一次五感着陆' },
    { code: 'storm', name: '暴风骤雨', hint: '先别撑了，直接去避风湾' }
  ];

  aboutToAppear(): void {
    Theme.init(new Date().getHours());
    this.night = Theme.isNight();
    animateTo({ duration: 640, curve: Curve.FastOutSlowIn }, () => {
      this.appear = true;
    });
  }

  private selectedCode(): string {
    return this.moods[this.selected].code;
  }

  private async enter(): Promise<void> {
    if (this.busy) {
      return;
    }
    this.busy = true;
    if (!TokenStore.hasToken()) {
      await Session.guestEntry(4500).catch(() => false);
    }
    try {
      await ApiClient.createMood(this.selectedCode(), 50, '');
    } catch (e) {
      // 记不上也放行，页面里还有本地兜底
    }
    this.busy = false;
    router.replaceUrl({ url: 'pages/Home' });
  }

  build() {
    Stack({ alignContent: Alignment.TopStart }) {
      Image(this.night ? $rawfile('img/night_hero.jpg') : $rawfile('img/day_island.jpg'))
        .width('100%')
        .height('100%')
        .objectFit(ImageFit.Cover)
        .interpolation(ImageInterpolation.High)

      Column()
        .width('100%')
        .height('100%')
        .linearGradient({
          angle: 180,
          colors: [
            ['rgba(6,12,28,0.30)', 0.0],
            ['rgba(6,12,28,0.55)', 0.42],
            ['rgba(6,12,28,0.88)', 1.0]
          ]
        })

      if (this.night) {
        StarField()
      } else {
        MistLayer()
      }

      BreathGlow({ diameter: 240, warm: true })
        .position({ x: '58%', y: 120 })
        .translate({ x: -120, y: -120 })
        .hitTestBehavior(HitTestMode.None)

      Column() {
        Row() {
          Text('‹')
            .fontSize(24)
            .fontColor(Theme.textOnImage())
            .width(44)
            .height(44)
            .textAlign(TextAlign.Center)
            .onClick(() => router.back())
          Blank()
          Text(this.night ? '星夜' : '晨雾')
            .fontFamily(Theme.fontBody())
            .fontSize(11)
            .fontColor(Theme.textOnImageSoft())
            .padding({ right: 10 })
        }
        .width('100%')
        .padding({ left: 10, right: 14, top: 8 })

        Blank()

        Column() {
          Text('今天，海面')
            .fontFamily(Theme.fontBody())
            .fontSize(30)
            .fontWeight(FontWeight.Medium)
            .fontColor(Theme.textOnImage())
            .lineHeight(40)
          Text('看起来怎么样？')
            .fontFamily(Theme.fontBody())
            .fontSize(30)
            .fontWeight(FontWeight.Medium)
            .fontColor(Theme.textOnImage())
            .lineHeight(40)
          Text('不用急着回答，选一个像的就好')
            .fontFamily(Theme.fontBody())
            .fontSize(12)
            .fontColor(Theme.textOnImageSoft())
            .margin({ top: 10 })
        }
        .alignItems(HorizontalAlign.Start)
        .width('100%')
        .padding({ left: 24, right: 24, bottom: 20 })

        Column({ space: 10 }) {
          ForEach(this.moods, (item: MoodOption, index: number) => {
            Column() {
              GlassCard({ strong: index === this.selected, innerPadding: 15, onTap: () => { this.selected = index; } }) {
                Row() {
                  Column()
                    .width(8)
                    .height(8)
                    .borderRadius(4)
                    .backgroundColor(index === this.selected ? Theme.accent() : 'rgba(247,245,240,0.4)')
                    .margin({ right: 12, top: 4 })
                  Column() {
                    Text(item.name)
                      .fontFamily(Theme.fontBody())
                      .fontSize(15)
                      .fontWeight(FontWeight.Medium)
                      .fontColor(index === this.selected ? Theme.textOnImage() : Theme.textOnImageSoft())
                    Text(item.hint)
                      .fontFamily(Theme.fontBody())
                      .fontSize(11)
                      .fontColor(Theme.textOnImageFaint())
                      .margin({ top: 3 })
                  }
                  .alignItems(HorizontalAlign.Start)
                  .layoutWeight(1)
                  if (index === this.selected) {
                    Text('●')
                      .fontSize(10)
                      .fontColor(Theme.accent())
                  }
                }
                .width('100%')
              }
            }
            .width('100%')
          }, (item: MoodOption) => item.code)
        }
        .width('100%')
        .padding({ left: 24, right: 24 })

        GlassButton({
          label: this.busy ? '正在靠岸…' : '就这样开始',
          primary: true,
          clickable: !this.busy,
          fullWidth: true,
          onTap: () => {
            this.enter();
          }
        })
          .margin({ left: 24, right: 24, top: 20, bottom: 30 })
      }
      .width('100%')
      .height('100%')
      .opacity(this.appear ? 1 : 0)
      .translate({ y: this.appear ? 0 : 16 })
    }
    .width('100%')
    .height('100%')
    .backgroundColor(Palette.nightTop)
  }

  pageTransition() {
    PageTransitionEnter({ duration: 480, curve: Curve.FastOutSlowIn })
      .opacity(0)
    PageTransitionExit({ duration: 280, curve: Curve.EaseIn })
      .opacity(0)
  }
}
