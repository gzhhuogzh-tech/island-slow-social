// 模块：页面 · 回声（Notifications）
// 职责：回声：有人给你的故事激起浪花、添柴、收进木匣，或者审核有结果时，这里会响一下
import { router } from '@kit.ArkUI';
import { Theme } from '../common/Theme';
import { ApiClient, NotificationItem } from '../common/ApiClient';
import { BottomBar } from '../components/BottomBar';
import { StarField, MistLayer } from '../components/Atmosphere';
import { GlassButton } from '../components/Glass';
import { ListCard } from '../components/ListCard';
import { PageHeader } from '../components/PageHeader';

/**
 * 回声：有人给你的故事激起浪花、添柴、收进木匣，或者审核有结果时，这里会响一下。
 */
@Entry
@Component
struct Notifications {
  @State items: NotificationItem[] = [];
  @State loading: boolean = true;
  @State failed: boolean = false;
  @State night: boolean = false;
  @State appear: boolean = false;

  aboutToAppear(): void {
    Theme.init(new Date().getHours());
    this.night = Theme.isNight();
    animateTo({ duration: 520, curve: Curve.FastOutSlowIn }, () => {
      this.appear = true;
    });
    this.load();
  }

  async load(): Promise<void> {
    this.loading = true;
    this.failed = false;
    try {
      const page = await ApiClient.listNotifications(0, 40);
      this.items = page.items;
    } catch (e) {
      this.failed = true;
    }
    this.loading = false;
  }

  private copy(t: string): string {
    if (t === 'wave') {
      return '有人在你的故事里激起一朵浪花';
    }
    if (t === 'fire') {
      return '有人为你的故事添了一把柴';
    }
    if (t === 'collect') {
      return '有人把你的故事收进了木匣';
    }
    if (t === 'review_pass') {
      return '你的故事通过了，已经出现在篝火旁';
    }
    if (t === 'letter_arrived') {
      return '灯塔亮了一封信，是写给现在的你的';
    }
    return '你的故事被留下了，也许该换个说法';
  }

  private open(item: NotificationItem): void {
    ApiClient.markNotificationRead(item.id).then(() => {
      this.load();
    }).catch(() => {});
    if (item.type === 'letter_arrived') {
      router.pushUrl({ url: 'pages/Lighthouse' });
      return;
    }
    if (item.postId !== undefined && item.postId > 0) {
      router.pushUrl({ url: 'pages/StoryDetail', params: { id: item.postId } });
    }
  }

  private async readAll(): Promise<void> {
    try {
      await ApiClient.markAllNotificationsRead();
      this.load();
    } catch (e) {
      // 静默失败，不打断阅读
    }
  }

  build() {
    Stack({ alignContent: Alignment.BottomEnd }) {
      Column()
        .width('100%')
        .height('100%')
        .linearGradient({
          angle: 180,
          colors: [[Theme.bgTop(), 0.0], [Theme.bgMid(), 0.5], [Theme.bgBottom(), 1.0]]
        })
      if (this.night) {
        StarField()
      } else {
        MistLayer()
      }

      Column() {
        PageHeader({
          title: '回声',
          showBack: true,
          trailing: '全部已读',
          onTrailing: () => {
            this.readAll();
          }
        })

        if (this.loading) {
          Column() {
            LoadingProgress().width(30).height(30).color(Theme.textTertiary())
          }
          .width('100%')
          .layoutWeight(1)
          .justifyContent(FlexAlign.Center)
        } else if (this.failed) {
          Column() {
            Text('海面信号不太好，等会儿再试')
              .fontFamily(Theme.fontBody())
              .fontSize(12)
              .fontColor(Theme.textTertiary())
            GlassButton({ label: '再试一次', primary: false, onTap: () => this.load() })
              .margin({ top: 12 })
          }
          .width('100%')
          .layoutWeight(1)
          .justifyContent(FlexAlign.Center)
        } else if (this.items.length === 0) {
          Column() {
            Text('还没有回声。')
              .fontFamily(Theme.fontBody())
              .fontSize(14)
              .fontColor(Theme.textSecondary())
            Text('先去岛上坐坐，故事会慢慢回来的。')
              .fontFamily(Theme.fontBody())
              .fontSize(11)
              .fontColor(Theme.textTertiary())
              .margin({ top: 8 })
          }
          .width('100%')
          .layoutWeight(1)
          .justifyContent(FlexAlign.Center)
        } else {
          Scroll() {
            Column() {
              ForEach(this.items, (item: NotificationItem) => {
                Column() {
                  ListCard({
                    badge: item.isRead ? '已读' : '未读',
                    badgeAccent: !item.isRead,
                    title: this.copy(item.type),
                    summary: item.postTitle !== undefined && item.postTitle !== null && item.postTitle.length > 0 ? '《' + item.postTitle + '》' : '',
                    meta: item.createdAt.substring(5, 16).replace('T', ' '),
                    onTap: () => {
                      this.open(item);
                    }
                  })
                }
                .width('100%')
                .margin({ bottom: 10 })
              }, (item: NotificationItem) => item.id.toString())
            }
            .padding({ left: 20, right: 20, bottom: 20 })
          }
          .layoutWeight(1)
          .width('100%')
          .scrollBar(BarState.Off)
          .edgeEffect(EdgeEffect.Spring)
        }
      }
      .width('100%')
      .height('100%')
      .opacity(this.appear ? 1 : 0)
      .translate({ y: this.appear ? 0 : 14 })

      BottomBar({ current: 'none' })
        
    }
    .width('100%')
    .height('100%')
    .backgroundColor(Theme.pageBg())
  }

  pageTransition() {
    PageTransitionEnter({ duration: 340, curve: Curve.FastOutSlowIn })
      .translate({ x: -56 })
      .opacity(0)
    PageTransitionExit({ duration: 240, curve: Curve.EaseIn })
      .opacity(0)
  }
}
