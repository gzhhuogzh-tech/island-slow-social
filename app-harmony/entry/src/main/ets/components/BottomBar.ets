// 模块：组件 · 底部导航栏（BottomBar）
// 职责：贴底的毛玻璃导航，四个主入口；不做悬浮球、不做居中胶囊
import { router } from '@kit.ArkUI';
import { Theme } from '../common/Theme';

interface BarItem {
  key: string;
  label: string;
  page: string;
}

/**
 * 贴底导航：整条横栏，靠底边、不悬浮、不等宽居中。
 * 不做额外的渐变/模糊遮罩，避免导航栏上方出现一条灰糊带。
 */
@Component
export struct BottomBar {
  @Prop current: string = 'home';
  @State night: boolean = false;

  private items: BarItem[] = [
    { key: 'home', label: '海岸', page: 'pages/Home' },
    { key: 'feed', label: '篝火', page: 'pages/StoryFeed' },
    { key: 'bay', label: '海湾', page: 'pages/Bay' },
    { key: 'me', label: '我的岛', page: 'pages/MyIsland' }
  ];

  aboutToAppear(): void {
    this.night = Theme.isNight();
  }

  private go(item: BarItem): void {
    if (item.key === this.current) {
      return;
    }
    if (item.key === 'home') {
      router.replaceUrl({ url: item.page });
    } else {
      router.pushUrl({ url: item.page });
    }
  }

  build() {
    Column() {
      Row() {
        ForEach(this.items, (item: BarItem) => {
          Column() {
            Text(item.label)
              .fontFamily(Theme.fontBody())
              .fontSize(11)
              .fontWeight(item.key === this.current ? FontWeight.Medium : FontWeight.Normal)
              .fontColor(item.key === this.current ? Theme.textPrimary() : Theme.textTertiary())
            Column()
              .width(3)
              .height(3)
              .borderRadius(2)
              .margin({ top: 5 })
              .backgroundColor(item.key === this.current ? Theme.accent() : 'rgba(0,0,0,0)')
          }
          .layoutWeight(1)
          .height(48)
          .justifyContent(FlexAlign.Center)
          .onClick(() => this.go(item))
        }, (item: BarItem) => item.key)
      }
      .width('100%')
      .padding({ left: 10, right: 10 })
    }
    .width('100%')
    .padding({ bottom: 22 })
    .backgroundColor(Theme.barTint())
    .backdropBlur(28)
    .border({ width: { top: 0.5 }, color: Theme.hairline() })
  }
}
