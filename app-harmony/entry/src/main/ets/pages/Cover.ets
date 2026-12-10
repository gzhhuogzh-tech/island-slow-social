// 模块：页面 · 欢迎首屏（Cover）
// 职责：自我介绍页：左标题 + 中间人物线稿 + 右侧介绍；任意点击进入登录/注册
import { router } from '@kit.ArkUI';
import { Palette, Theme } from '../common/Theme';
import { Motion } from '../common/Motion';
import { StarField } from '../components/Atmosphere';

interface LightStreak {
  x: string;
  y: string;
  h: number;
  o: number;
}

/**
 * 首屏：参考「左标题 / 中人物 / 右介绍」的三栏结构。
 * 不加海况选择，不做游客入口；点画面任何地方都去登录/注册。
 */
@Entry
@Component
struct Cover {
  @State appear: boolean = false;
  private navigating: boolean = false;

  private streaks: LightStreak[] = [
    { x: '8%', y: '6%', h: 90, o: 0.18 },
    { x: '17%', y: '22%', h: 140, o: 0.10 },
    { x: '27%', y: '4%', h: 70, o: 0.14 },
    { x: '41%', y: '14%', h: 120, o: 0.08 },
    { x: '55%', y: '8%', h: 80, o: 0.12 },
    { x: '66%', y: '18%', h: 150, o: 0.07 },
    { x: '78%', y: '5%', h: 100, o: 0.15 },
    { x: '88%', y: '26%', h: 130, o: 0.09 },
    { x: '94%', y: '10%', h: 60, o: 0.12 }
  ];

  onPageShow(): void {
    // 从登录页返回时恢复可点击，否则 navigating 会一直是 true，整页点不动
    this.navigating = false;
  }

  aboutToAppear(): void {
    setTimeout(() => {
      animateTo({ duration: 720, curve: Motion.curveEnter() }, () => {
        this.appear = true;
      });
    }, 60);
  }

  private open(mode: string): void {
    if (this.navigating) {
      return;
    }
    this.navigating = true;
    router.pushUrl({ url: 'pages/Login', params: { mode: mode } }).catch(() => {
      this.navigating = false;
    });
  }

  @Builder
  outlineButton(label: string, mode: string) {
    Row() {
      Text(label)
        .fontFamily(Theme.fontBody())
        .fontSize(13)
        .fontColor('rgba(255,255,255,0.92)')
    }
    .height(46)
    .padding({ left: 22, right: 22 })
    .borderRadius(23)
    .border({ width: 1, color: 'rgba(255,255,255,0.34)' })
    .margin({ right: 10 })
    .onClick(() => this.open(mode))
  }

  build() {
    Stack({ alignContent: Alignment.TopStart }) {
      // 深色底 + 极轻的纵向光
      Column()
        .width('100%')
        .height('100%')
        .linearGradient({
          angle: 180,
          colors: [['#05070E', 0.0], [Palette.nightTop, 0.55], ['#0B1020', 1.0]]
        })

      ForEach(this.streaks, (s: LightStreak) => {
        Column()
          .width(1)
          .height(s.h)
          .backgroundColor('rgba(255,255,255,' + s.o + ')')
          .position({ x: s.x, y: s.y })
          .hitTestBehavior(HitTestMode.None)
      }, (s: LightStreak) => s.x + s.y)

      StarField()

      // 字标
      Text('ISLAND')
        .fontFamily(Theme.fontBody())
        .fontSize(12)
        .letterSpacing(8)
        .fontColor('rgba(255,255,255,0.70)')
        .position({ x: 24, y: 30 })

      // 左：大标题
      Column() {
        Text('把心事，')
          .fontFamily(Theme.fontBody())
          .fontSize(34)
          .fontWeight(FontWeight.Medium)
          .lineHeight(44)
          .fontColor('rgba(255,255,255,0.96)')
        Text('留在岛上')
          .fontFamily(Theme.fontBody())
          .fontSize(34)
          .fontWeight(FontWeight.Medium)
          .lineHeight(44)
          .fontColor('rgba(255,255,255,0.96)')
      }
      .alignItems(HorizontalAlign.Start)
      .position({ x: 24, y: 118 })

      // 右：自我介绍
      Column() {
        Text('嗨，你来了')
          .fontFamily(Theme.fontBody())
          .fontSize(14)
          .fontColor('rgba(255,255,255,0.88)')
        Text('这是一座不催你的岛')
          .fontFamily(Theme.fontBody())
          .fontSize(12)
          .lineHeight(19)
          .fontColor('rgba(255,255,255,0.55)')
          .margin({ top: 6 })
        Text('先安顿自己，再看别人的故事。')
          .fontFamily(Theme.fontBody())
          .fontSize(13)
          .lineHeight(21)
          .fontWeight(FontWeight.Medium)
          .fontColor('rgba(255,255,255,0.90)')
          .margin({ top: 12 })
        Text('记录今日海况、拾贝、篝火与守岛人；也可以只是坐着，什么都不做。')
          .fontFamily(Theme.fontBody())
          .fontSize(11)
          .lineHeight(18)
          .fontColor('rgba(255,255,255,0.42)')
          .margin({ top: 8 })
      }
      .alignItems(HorizontalAlign.Start)
      .width('42%')
      .position({ x: '54%', y: 130 })

      // 中：人物线稿
      Image($rawfile('img/portrait-lineart.png'))
        .width('78%')
        .height('46%')
        .objectFit(ImageFit.Contain)
        .position({ x: '11%', y: '33%' })
        .hitTestBehavior(HitTestMode.None)

      // 底部：两个描边按钮（都进登录/注册）
      Row() {
        this.outlineButton('登录 / 注册', 'login')
        this.outlineButton('先创建一座岛', 'register')
      }
      .position({ x: 24, y: '84%' })

      Text('点画面任意位置开始')
        .fontFamily(Theme.fontBody())
        .fontSize(10)
        .letterSpacing(1)
        .fontColor('rgba(255,255,255,0.30)')
        .position({ x: 24, y: '92%' })
    }
    .width('100%')
    .height('100%')
    .backgroundColor('#05070E')
    .onClick(() => this.open('login'))
    .opacity(this.appear ? 1 : 0)
    .translate({ y: this.appear ? 0 : 14 })
  }

  pageTransition() {
    PageTransitionEnter({ duration: 520, curve: Curve.FastOutSlowIn })
      .opacity(0)
    PageTransitionExit({ duration: 300, curve: Curve.EaseIn })
      .opacity(0)
  }
}
