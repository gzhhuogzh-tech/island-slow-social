// 模块：页面 · 我的岛（MyIsland）
// 职责：我的岛：自己的故事（含草稿/待审/驳回原因）、木匣收藏、拾贝、今日海况
import { router } from '@kit.ArkUI';
import { Theme } from '../common/Theme';
import { ApiClient, PostItem, GlimmerItem, MoodRecord, IslandUser } from '../common/ApiClient';
import { Prefs } from '../common/Prefs';
import { BottomBar } from '../components/BottomBar';
import { StarField, MistLayer } from '../components/Atmosphere';
import { GlassCard, GlassButton, GlassPill, GlassLabel } from '../components/Glass';
import { ListCard } from '../components/ListCard';
import { SceneHero } from '../components/SceneHero';
import { SettingsSheet } from '../components/SettingsSheet';

interface MineTab {
  key: string;
  label: string;
  status: number;
}

/**
 * 我的岛：自己的故事（含草稿/待审/驳回原因）、木匣收藏、拾贝、今日海况。
 */
@Entry
@Component
struct MyIsland {
  @StorageProp('imageTick') imageTick: number = 0;
  @State night: boolean = false;
  @State nickname: string = '岛民';
  @State userNo: string = '';
  @State mood: string = '';
  @State moodHint: string = '';
  @State tab: string = 'all';
  @State posts: PostItem[] = [];
  @State collected: PostItem[] = [];
  @State glimmers: GlimmerItem[] = [];
  @State loading: boolean = true;
  @State failed: boolean = false;
  @State showSettings: boolean = false;
  @State appear: boolean = false;

  private tabs: MineTab[] = [
    { key: 'all', label: '全部', status: -1 },
    { key: 'draft', label: '草稿', status: 0 },
    { key: 'review', label: '待审', status: 1 },
    { key: 'published', label: '已发布', status: 2 },
    { key: 'rejected', label: '被驳回', status: 3 }
  ];

  private statusText(status: number): string {
    if (status === 0) {
      return '草稿';
    }
    if (status === 1) {
      return '待审';
    }
    if (status === 2) {
      return '已发布';
    }
    if (status === 3) {
      return '被驳回';
    }
    return '已下架';
  }

  private postTitle(p: PostItem): string {
    if (p.title !== undefined && p.title !== null && p.title.length > 0) {
      return p.title;
    }
    if (p.excerpt !== undefined && p.excerpt !== null && p.excerpt.length > 0) {
      return p.excerpt;
    }
    return '一段漂流瓶';
  }

  private glimmerText(g: GlimmerItem): string {
    if (g.content !== undefined && g.content !== null && g.content.length > 0) {
      return g.content;
    }
    return '一枚微光';
  }

  private moodText(code: string): string {
    if (code === 'sunny_breeze') {
      return '晴朗微风';
    }
    if (code === 'sea_fog') {
      return '海雾弥漫';
    }
    if (code === 'undercurrent') {
      return '暗流涌动';
    }
    return '暴风骤雨';
  }

  onPageShow(): void {
    // 从写作/详情返回时刷新，刚发的内容才会出现
    this.loadAll();
  }

  aboutToAppear(): void {
    Theme.init(new Date().getHours());
    this.night = Theme.isNight();
    this.nickname = Prefs.getString('nickname', '岛民');
    animateTo({ duration: 520, curve: Curve.FastOutSlowIn }, () => {
      this.appear = true;
    });
    this.loadAll();
  }

  async loadAll(): Promise<void> {
    this.loading = true;
    this.failed = false;
    try {
      const me: IslandUser = await ApiClient.me();
      this.nickname = me.nickname === undefined ? '岛民' : me.nickname;
      this.userNo = me.userNo === undefined ? '' : me.userNo;
      const moods: MoodRecord[] = await ApiClient.listMoods(1);
      if (moods.length > 0) {
        const code: string = moods[0].moodCode === undefined ? '' : moods[0].moodCode;
        this.mood = this.moodText(code);
      }
      const mine = await ApiClient.mine(0, 30);
      this.posts = mine.items;
      const box = await ApiClient.collected(0, 10);
      this.collected = box.items;
      const gl = await ApiClient.listGlimmers(0, 10);
      this.glimmers = gl.items;
    } catch (e) {
      this.failed = true;
    }
    this.loading = false;
  }

  private filtered(): PostItem[] {
    if (this.tab === 'all') {
      return this.posts;
    }
    const tab = this.tabs.find((t: MineTab) => t.key === this.tab);
    if (tab === undefined) {
      return this.posts;
    }
    return this.posts.filter((p: PostItem) => p.status === tab.status);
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

      Scroll() {
        Column() {
          Stack({ alignContent: Alignment.BottomStart }) {
            SceneHero({
              image: this.night ? $rawfile('img/night_tower.jpg') : $rawfile('img/day_island.jpg'),
              heroHeight: 260,
              title: '我的岛',
              subtitle: this.nickname + (this.userNo.length > 0 ? ' · ' + this.userNo : ''),
              showBack: true,
              onBack: () => router.back()
            })
            Row() {
              Text('···')
                .fontSize(18)
                .fontColor(Theme.textOnImage())
                .padding({ left: 10, right: 12, top: 12, bottom: 12 })
                .onClick(() => {
                  this.showSettings = true;
                })
            }
            .width('100%')
            .justifyContent(FlexAlign.End)
            .position({ x: 0, y: 0 })
          }
          .width('100%')
          .height(260)

          // 今日海况
          Column() {
          GlassCard({ useBlur: true, onTap: () => router.pushUrl({ url: 'pages/MoodPick' }) }) {
            Row() {
              Column() {
                GlassLabel({ text: '今天，海面' })
                Text(this.mood.length > 0 ? this.mood : '还没有记录')
                  .fontFamily(Theme.fontBody())
                  .fontSize(18)
                  .fontWeight(FontWeight.Medium)
                  .fontColor(Theme.textPrimary())
                  .margin({ top: 4 })
              }
              .alignItems(HorizontalAlign.Start)
              .layoutWeight(1)
              Text('重选 ›')
                .fontFamily(Theme.fontBody())
                .fontSize(12)
                .fontColor(Theme.accent())
            }
            .width('100%')
          }
          }
          .width('86%')
          .margin({ left: 18, top: 10 })

          // 灯塔来信入口
          Column() {
          GlassCard({ useBlur: false, onTap: () => router.pushUrl({ url: 'pages/Lighthouse' }) }) {
            Row() {
              Column() {
                Text('灯塔来信')
                  .fontFamily(Theme.fontBody())
                  .fontSize(15)
                  .fontColor(Theme.textPrimary())
                Text('写给未来的自己，到期才亮')
                  .fontFamily(Theme.fontBody())
                  .fontSize(11)
                  .fontColor(Theme.textTertiary())
                  .margin({ top: 4 })
              }
              .alignItems(HorizontalAlign.Start)
              .layoutWeight(1)
              Text('›')
                .fontFamily(Theme.fontBody())
                .fontSize(16)
                .fontColor(Theme.textTertiary())
            }
            .width('100%')
          }
          }
          .width('86%')
          .margin({ left: 18, top: 12 })

          // 同频海湾入口
          Column() {
          GlassCard({ useBlur: false, onTap: () => router.pushUrl({ url: 'pages/Bay' }) }) {
            Row() {
              Column() {
                Text('同频海湾')
                  .fontFamily(Theme.fontBody())
                  .fontSize(15)
                  .fontColor(Theme.textPrimary())
                Text('不说话，也知道彼此在')
                  .fontFamily(Theme.fontBody())
                  .fontSize(11)
                  .fontColor(Theme.textTertiary())
                  .margin({ top: 4 })
              }
              .alignItems(HorizontalAlign.Start)
              .layoutWeight(1)
              Text('›')
                .fontFamily(Theme.fontBody())
                .fontSize(16)
                .fontColor(Theme.textTertiary())
            }
            .width('100%')
          }
          }
          .width('86%')
          .margin({ left: 18, top: 10 })

          // 笔友信箱入口
          Column() {
          GlassCard({ useBlur: false, onTap: () => router.pushUrl({ url: 'pages/PenPal' }) }) {
            Row() {
              Column() {
                Text('笔友信箱')
                  .fontFamily(Theme.fontBody())
                  .fontSize(15)
                  .fontColor(Theme.textPrimary())
                Text('一天一封，明早送到')
                  .fontFamily(Theme.fontBody())
                  .fontSize(11)
                  .fontColor(Theme.textTertiary())
                  .margin({ top: 4 })
              }
              .alignItems(HorizontalAlign.Start)
              .layoutWeight(1)
              Text('›')
                .fontFamily(Theme.fontBody())
                .fontSize(16)
                .fontColor(Theme.textTertiary())
            }
            .width('100%')
          }
          }
          .width('86%')
          .margin({ left: 18, top: 10 })

          // 我的故事
          Column() {
            Row() {
              Text('我的故事')
                .fontFamily(Theme.fontBody())
                .fontSize(16)
                .fontWeight(FontWeight.Medium)
                .fontColor(Theme.textPrimary())
              Blank()
              Text(this.posts.length + ' 篇')
                .fontFamily(Theme.fontBody())
                .fontSize(11)
                .fontColor(Theme.textTertiary())
            }
            .width('100%')
            .margin({ bottom: 10 })

            Scroll() {
              Row({ space: 8 }) {
                ForEach(this.tabs, (t: MineTab) => {
                  GlassPill({ label: t.label, selected: this.tab === t.key, onTap: () => { this.tab = t.key; } })
                }, (t: MineTab) => t.key)
              }
            }
            .scrollable(ScrollDirection.Horizontal)
            .scrollBar(BarState.Off)
            .width('100%')
            .margin({ bottom: 12 })

            if (this.loading) {
              LoadingProgress().width(28).height(28).color(Theme.textTertiary())
            } else if (this.failed) {
              Text('海面信号不太好，等会儿再试')
                .fontFamily(Theme.fontBody())
                .fontSize(12)
                .fontColor(Theme.textTertiary())
              GlassButton({ label: '再试一次', primary: false, onTap: () => this.loadAll() })
                .margin({ top: 10 })
            } else if (this.filtered().length === 0) {
              Text('这里还空着。写点什么，会有人看见。')
                .fontFamily(Theme.fontBody())
                .fontSize(12)
                .fontColor(Theme.textTertiary())
                .margin({ top: 4 })
            } else {
              ForEach(this.filtered(), (p: PostItem) => {
                this.poshRow(p)
              }, (p: PostItem) => p.id.toString())
            }
          }
          .alignItems(HorizontalAlign.Start)
          .width('100%')
          .padding({ left: 18, right: 18 })
          .margin({ top: 26 })

          // 我的木匣
          Column() {
            Row() {
              Text('我的木匣')
                .fontFamily(Theme.fontBody())
                .fontSize(16)
                .fontWeight(FontWeight.Medium)
                .fontColor(Theme.textPrimary())
              Blank()
              Text(this.collected.length + ' 枚')
                .fontFamily(Theme.fontBody())
                .fontSize(11)
                .fontColor(Theme.textTertiary())
            }
            .width('100%')
            .padding({ left: 18, right: 18 })
            .margin({ top: 28, bottom: 10 })

            if (this.collected.length === 0) {
              Text('还没有收进木匣的故事。')
                .fontFamily(Theme.fontBody())
                .fontSize(12)
                .fontColor(Theme.textTertiary())
                .padding({ left: 18 })
            } else {
              Scroll() {
                Row({ space: 12 }) {
                  ForEach(this.collected, (p: PostItem) => {
                    Column() {
                      Text(this.postTitle(p))
                        .fontFamily(Theme.fontBody())
                        .fontSize(14)
                        .fontColor(Theme.textPrimary())
                        .maxLines(2)
                        .textOverflow({ overflow: TextOverflow.Ellipsis })
                      Blank()
                      Text('激起浪花 · ' + p.waveCount)
                        .fontFamily(Theme.fontBody())
                        .fontSize(10)
                        .fontColor(Theme.textTertiary())
                    }
                    .alignItems(HorizontalAlign.Start)
                    .width(180)
                    .height(104)
                    .padding(14)
                    .borderRadius(Theme.radiusCard())
                    .backgroundColor(Theme.glass())
                    .border({ width: 1, color: Theme.strokeColor() })
                    .onClick(() => {
                      router.pushUrl({ url: 'pages/StoryDetail', params: { id: p.id } });
                    })
                  }, (p: PostItem) => p.id.toString())
                }
                .padding({ left: 18, right: 18 })
              }
              .scrollable(ScrollDirection.Horizontal)
              .scrollBar(BarState.Off)
              .width('100%')
            }
          }
          .width('100%')

          // 我的拾贝
          Column() {
            Row() {
              Text('我的拾贝')
                .fontFamily(Theme.fontBody())
                .fontSize(16)
                .fontWeight(FontWeight.Medium)
                .fontColor(Theme.textPrimary())
              Blank()
              Text('全部 ›')
                .fontFamily(Theme.fontBody())
                .fontSize(11)
                .fontColor(Theme.textTertiary())
                .onClick(() => router.pushUrl({ url: 'pages/Glimmer' }))
            }
            .width('100%')
            .margin({ bottom: 8 })

            if (this.glimmers.length === 0) {
              Text('还没有捡到贝壳。')
                .fontFamily(Theme.fontBody())
                .fontSize(12)
                .fontColor(Theme.textTertiary())
            } else {
              ForEach(this.glimmers, (g: GlimmerItem) => {
                Row() {
                  Column()
                    .width(4)
                    .height(28)
                    .borderRadius(2)
                    .backgroundColor(Theme.accent())
                    .margin({ right: 12 })
                  Column() {
                    Text(this.glimmerText(g))
                      .fontFamily(Theme.fontBody())
                      .fontSize(13)
                      .fontColor(Theme.textPrimary())
                    Text(g.noteDate)
                      .fontFamily(Theme.fontBody())
                      .fontSize(10)
                      .fontColor(Theme.textTertiary())
                      .margin({ top: 3 })
                  }
                  .alignItems(HorizontalAlign.Start)
                  .layoutWeight(1)
                }
                .width('100%')
                .padding({ top: 10, bottom: 10 })
              }, (g: GlimmerItem) => g.id.toString())
            }
          }
          .width('100%')
          .padding({ left: 18, right: 18 })
          .margin({ top: 28, bottom: 24 })
        }
        .width('100%')
      }
      .width('100%')
      .height('100%')
      .scrollBar(BarState.Off)
      .edgeEffect(EdgeEffect.Spring)
      .opacity(this.appear ? 1 : 0)
      .translate({ y: this.appear ? 0 : 16 })

      BottomBar({ current: 'me' })
        

      if (this.showSettings) {
        SettingsSheet({
          nickname: this.nickname,
          onClose: () => {
            this.showSettings = false;
          },
          onThemeChanged: () => {
            this.showSettings = false;
            router.replaceUrl({ url: 'pages/MyIsland' });
          }
        })
      }
    }
    .width('100%')
    .height('100%')
    .backgroundColor(Theme.pageBg())
  }

  @Builder
  poshRow(p: PostItem) {
    Column() {
      ListCard({
        badge: this.statusText(p.status === undefined ? 0 : p.status),
        badgeAccent: p.status === 2,
        title: this.postTitle(p),
        summary: p.reviewNote !== undefined && p.reviewNote.length > 0
          ? '审核：' + p.reviewNote
          : (p.excerpt === undefined || p.excerpt === null ? '' : p.excerpt),
        meta: p.publishedAt !== undefined && p.publishedAt.length > 0
          ? '发布于 ' + p.publishedAt.substring(0, 10)
          : (p.updatedAt !== undefined && p.updatedAt.length > 0 ? '更新于 ' + p.updatedAt.substring(0, 10) : ''),
        onTap: () => {
          router.pushUrl({ url: 'pages/StoryDetail', params: { id: p.id } });
        }
      })
    }
    .width('100%')
    .margin({ bottom: 10 })
  }

  pageTransition() {
    PageTransitionEnter({ duration: 380, curve: Curve.FastOutSlowIn })
      .translate({ x: -48 })
      .opacity(0)
    PageTransitionExit({ duration: 240, curve: Curve.EaseIn })
      .opacity(0)
  }
}
