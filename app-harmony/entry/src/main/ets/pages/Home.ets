// 模块：页面 · 海岸（Home）
// 职责：整屏场景 + 今日海况 + 去处 + 岛屿地图 + 今日故事；底部贴边导航
import { router } from '@kit.ArkUI';
import { Theme } from '../common/Theme';
import { ApiClient, HealthResult, PostItem, PostPage } from '../common/ApiClient';
import { Copy } from '../common/Copy';
import { ImageCatalog } from '../common/ImageCatalog';
import { MoodTone } from '../common/MoodTone';
import { Prefs } from '../common/Prefs';
import { StarField, MistLayer, BreathGlow } from '../components/Atmosphere';
import { GlassCard } from '../components/Glass';
import { ListCard } from '../components/ListCard';
import { SceneTile } from '../components/SceneHero';
import { SettingsSheet } from '../components/SettingsSheet';
import { MoodTint } from '../components/MoodTint';
import { BottomBar } from '../components/BottomBar';
import { Motion } from '../common/Motion';

interface HomePlace {
  key: string;
  name: string;
  sub: string;
  page: string;
  scene: string;
  sceneNight: string;
  fallback: Resource;
}

/**
 * 首页重做：一张整屏照片 + 中性底色上的信息层级。
 * 导航改成贴底横栏，不再用悬浮球。
 */
@Entry
@Component
struct Home {
  @StorageProp('imageTick') imageTick: number = 0;
  @State online: boolean = false;
  @State moodName: string = '海雾弥漫';
  @State dateText: string = '';
  @State hourText: string = '';
  @State night: boolean = false;
  @State showSettings: boolean = false;
  @State nickname: string = '';
  @State appear: boolean = false;
  @State quoteText: string = '不必时刻破浪，岛永远为你留着浅滩。';
  @State greetingText: string = '今天的海面，看着还不错。';
  @State hasLatest: boolean = false;
  @State latestId: number = 0;
  @State latestTitle: string = '';
  @State latestExcerpt: string = '';
  @State latestWave: number = 0;
  @State latestFire: number = 0;

  private places: HomePlace[] = [
    { key: 'lighthouse', name: '灯塔来信', sub: '写给未来的自己', page: 'pages/Lighthouse', scene: 'cover.day', sceneNight: 'cover.night', fallback: $rawfile('img/night_hero.jpg') },
    { key: 'bay', name: '同频海湾', sub: '不说话，也知道彼此在', page: 'pages/Bay', scene: 'cove', sceneNight: 'cove', fallback: $rawfile('img/night_sky.jpg') },
    { key: 'penpal', name: '笔友信箱', sub: '一天一封，明早送到', page: 'pages/PenPal', scene: 'keeper', sceneNight: 'keeper', fallback: $rawfile('img/night_hero.jpg') },
    { key: 'glimmer', name: '拾贝集', sub: '捡回来的都收着', page: 'pages/Glimmer', scene: 'glimmer', sceneNight: 'glimmer', fallback: $rawfile('img/day_creek.jpg') },
    { key: 'cove', name: '避风湾', sub: '风大的时候先收帆', page: 'pages/Cove', scene: 'cove', sceneNight: 'cove', fallback: $rawfile('img/night_sky.jpg') },
    { key: 'echo', name: '回声', sub: '有人回应过你', page: 'pages/Notifications', scene: 'feed', sceneNight: 'feed', fallback: $rawfile('img/dusk_hills.jpg') }
  ];

  aboutToAppear(): void {
    Theme.init(new Date().getHours());
    this.night = Theme.isNight();
    const d = new Date();
    const week = ['日', '一', '二', '三', '四', '五', '六'];
    this.dateText = (d.getMonth() + 1) + '月' + d.getDate() + '日 · 周' + week[d.getDay()];
    const tt = d.getHours() < 10 ? '0' + d.getHours() : '' + d.getHours();
    const mm = d.getMinutes() < 10 ? '0' + d.getMinutes() : '' + d.getMinutes();
    this.hourText = tt + ':' + mm;
    this.nickname = Prefs.getString('nickname', '');
    setTimeout(() => {
      this.appear = true;
    }, 80);
    this.checkBackend();
    this.loadMood();
    this.loadQuote();
    this.loadLatest();
  }

  async loadMood(): Promise<void> {
    try {
      const moods = await ApiClient.listMoods(1);
      if (moods.length > 0) {
        const code: string = moods[0].moodCode === undefined ? '' : moods[0].moodCode;
        this.moodName = this.moodLabel(code);
        MoodTone.set(code);
      }
      await Copy.load();
      this.greetingText = Copy.greeting(MoodTone.code, new Date().getHours());
    } catch (e) {
      // 没有海况就保持默认光
    }
  }

  async loadQuote(): Promise<void> {
    try {
      const list = await ApiClient.quotes('home', 1);
      if (list.length > 0) {
        this.quoteText = list[0];
      }
    } catch (e) {
      // 取不到就用本地那句
    }
  }

  async loadLatest(): Promise<void> {
    try {
      const page: PostPage = await ApiClient.feed(0, 1, 0);
      const list: PostItem[] = page.items === undefined || page.items === null ? [] : page.items;
      if (list.length === 0) {
        return;
      }
      const p: PostItem = list[0];
      this.latestId = p.id;
      const title: string = p.title === undefined || p.title === null ? '' : p.title;
      const excerpt: string = p.excerpt === undefined || p.excerpt === null ? '' : p.excerpt;
      this.latestTitle = title.length > 0 ? title : (excerpt.length > 0 ? excerpt : '岛上的一篇故事');
      this.latestExcerpt = title.length > 0 ? excerpt : '';
      this.latestWave = p.waveCount === undefined || p.waveCount === null ? 0 : p.waveCount;
      this.latestFire = p.fireCount === undefined || p.fireCount === null ? 0 : p.fireCount;
      this.hasLatest = true;
    } catch (e) {
      // 没有故事就走空态
    }
  }

  private moodLabel(code: string): string {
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

  async checkBackend(): Promise<void> {
    try {
      const r: HealthResult = await ApiClient.health();
      this.online = r.status === 'UP';
    } catch (e) {
      this.online = false;
    }
  }

  private go(page: string): void {
    router.pushUrl({ url: page });
  }

  private placeImage(place: HomePlace): ResourceStr {
    return ImageCatalog.pick(this.night ? place.sceneNight : place.scene, place.fallback, this.imageTick);
  }

  build() {
    Stack({ alignContent: Alignment.BottomStart }) {
      Column()
        .width('100%')
        .height('100%')
        .backgroundColor(Theme.canvas())
      MoodTint()
      if (this.night) {
        StarField()
      } else {
        MistLayer()
      }

      Scroll() {
        Column() {
          // ===== 整屏照片 =====
          Stack({ alignContent: Alignment.TopStart }) {
            Image(ImageCatalog.pick(this.night ? 'home.night' : 'home.day',
              this.night ? $rawfile('img/night_tower.jpg') : $rawfile('img/day_island.jpg'), this.imageTick))
              .width('100%')
              .height(500)
              .objectFit(ImageFit.Cover)
            Column()
              .width('100%')
              .height(500)
              .linearGradient({
                angle: 180,
                colors: [
                  ['rgba(0,0,0,0.22)', 0.0],
                  ['rgba(0,0,0,0.02)', 0.42],
                  [Theme.canvas(), 1.0]
                ]
              })
            BreathGlow({ diameter: 220, warm: true })
              .position({ x: '68%', y: 66 })
              .translate({ x: -110, y: -110 })
              .hitTestBehavior(HitTestMode.None)

            // 顶部：字标 + 设置
            Row() {
              Text('ISLAND')
                .fontFamily(Theme.fontBody())
                .fontSize(15)
                .letterSpacing(9)
                .fontColor('rgba(255,255,255,0.92)')
              Blank()
              Text('···')
                .fontSize(20)
                .fontColor('rgba(255,255,255,0.9)')
                .padding({ left: 12, right: 12, top: 8, bottom: 8 })
                .onClick(() => {
                  this.showSettings = true;
                })
            }
            .width('100%')
            .padding({ left: 24, right: 20, top: 14 })

            // 底部：时间与日期
            Column() {
              Text(this.hourText)
                .fontFamily(Theme.fontBody())
                .fontSize(66)
                .fontWeight(FontWeight.Lighter)
                .letterSpacing(-1)
                .fontColor('rgba(255,255,255,0.96)')
              Text(this.dateText)
                .fontFamily(Theme.fontBody())
                .fontSize(12)
                .letterSpacing(1)
                .fontColor('rgba(255,255,255,0.62)')
                .margin({ top: 2 })
            }
            .alignItems(HorizontalAlign.Start)
            .width('100%')
            .padding({ left: 24, bottom: 58 })
            .position({ x: 0, y: 0 })
            .translate({ y: 0 })
            .justifyContent(FlexAlign.End)
            .height('100%')
            .hitTestBehavior(HitTestMode.None)
          }
          .width('100%')
          .height(500)

          // ===== 问候 =====
          Column() {
            Text(this.greetingText)
              .fontFamily(Theme.fontBody())
              .fontSize(22)
              .fontWeight(FontWeight.Medium)
              .lineHeight(31)
              .maxLines(3)
              .fontColor(Theme.textPrimary())
          }
          .width('100%')
          .alignItems(HorizontalAlign.Start)
          .padding({ left: 24, right: 24, top: 22 })
          .opacity(this.appear ? 1 : 0)
          .translate({ y: this.appear ? 0 : 14 })
          .animation({ duration: Motion.pageEnter(), delay: Motion.stagger() * 0, curve: Motion.curveEnter() })

          // ===== 今日海况 =====
          Row() {
            Column() {
              Text('今日海况')
                .fontFamily(Theme.fontBody())
                .fontSize(11)
                .letterSpacing(2)
                .fontColor(Theme.textTertiary())
              Row({ space: 8 }) {
                Column()
                  .width(7)
                  .height(7)
                  .borderRadius(4)
                  .backgroundColor(Theme.accent())
                Text(this.moodName)
                  .fontFamily(Theme.fontBody())
                  .fontSize(20)
                  .fontWeight(FontWeight.Medium)
                  .fontColor(Theme.textPrimary())
              }
              .margin({ top: 6 })
            }
            .alignItems(HorizontalAlign.Start)
            .layoutWeight(1)
            Text('重选')
              .fontFamily(Theme.fontBody())
              .fontSize(13)
              .fontColor(Theme.accent())
              .padding({ left: 12, right: 4, top: 10, bottom: 10 })
              .onClick(() => this.go('pages/MoodPick'))
          }
          .width('100%')
          .padding({ left: 24, right: 24, top: 30 })
          .opacity(this.appear ? 1 : 0)
          .translate({ y: this.appear ? 0 : 14 })
          .animation({ duration: Motion.pageEnter(), delay: Motion.stagger() * 1, curve: Motion.curveEnter() })

          Column()
            .width('100%')
            .height(0.5)
            .backgroundColor(Theme.hairline())
            .margin({ left: 24, right: 24, top: 22 })
            .padding({ left: 24, right: 24 })

          // ===== 去处 =====
          Column() {
            Text('去别处看看')
              .fontFamily(Theme.fontBody())
              .fontSize(20)
              .fontWeight(FontWeight.Medium)
              .fontColor(Theme.textPrimary())
              .margin({ left: 24 })
            Scroll() {
              Row({ space: 12 }) {
                SceneTile({
                  image: ImageCatalog.pick('feed', $rawfile('img/dusk_hills.jpg'), this.imageTick),
                  shareId: 'scene-feed',
                  label: '篝火',
                  caption: '夜里的话，慢慢说',
                  tileWidth: 170,
                  tileHeight: 126,
                  onTap: () => this.go('pages/StoryFeed')
                })
                SceneTile({
                  image: ImageCatalog.pick('keeper', $rawfile('img/night_hero.jpg'), this.imageTick),
                  shareId: 'scene-keeper',
                  label: '守岛人',
                  caption: '岛上一直有人',
                  tileWidth: 170,
                  tileHeight: 126,
                  onTap: () => this.go('pages/Keeper')
                })
                SceneTile({
                  image: ImageCatalog.pick('glimmer', $rawfile('img/day_creek.jpg'), this.imageTick),
                  shareId: 'scene-glimmer',
                  label: '拾贝',
                  caption: '捡回来的都收着',
                  tileWidth: 170,
                  tileHeight: 126,
                  onTap: () => this.go('pages/Glimmer')
                })
              }
              .padding({ left: 24, right: 24 })
            }
            .scrollable(ScrollDirection.Horizontal)
            .scrollBar(BarState.Off)
            .width('100%')
            .margin({ top: 14 })
          }
          .width('100%')
          .alignItems(HorizontalAlign.Start)
          .opacity(this.appear ? 1 : 0)
          .translate({ y: this.appear ? 0 : 14 })
          .animation({ duration: Motion.pageEnter(), delay: Motion.stagger() * 2, curve: Motion.curveEnter() })

          // ===== 岛屿地图 =====
          Column() {
            Text('岛屿地图')
              .fontFamily(Theme.fontBody())
              .fontSize(20)
              .fontWeight(FontWeight.Medium)
              .fontColor(Theme.textPrimary())
            Text('所有岛都在这里')
              .fontFamily(Theme.fontBody())
              .fontSize(12)
              .fontColor(Theme.textTertiary())
              .margin({ top: 4 })

            Flex({ wrap: FlexWrap.Wrap, justifyContent: FlexAlign.SpaceBetween }) {
              ForEach(this.places, (place: HomePlace) => {
                Column() {
                  Image(this.placeImage(place))
                    .width('100%')
                    .height(124)
                    .objectFit(ImageFit.Cover)
                    .borderRadius(20)
                  Text(place.name)
                    .fontFamily(Theme.fontBody())
                    .fontSize(15)
                    .fontWeight(FontWeight.Medium)
                    .fontColor(Theme.textPrimary())
                    .margin({ top: 10 })
                  Text(place.sub)
                    .fontFamily(Theme.fontBody())
                    .fontSize(11)
                    .fontColor(Theme.textTertiary())
                    .margin({ top: 3 })
                }
                .alignItems(HorizontalAlign.Start)
                .width('48%')
                .margin({ bottom: 20 })
                .onClick(() => this.go(place.page))
              }, (place: HomePlace) => place.key)
            }
            .width('100%')
            .margin({ top: 16 })
          }
          .width('100%')
          .alignItems(HorizontalAlign.Start)
          .padding({ left: 24, right: 24, top: 34 })
          .opacity(this.appear ? 1 : 0)
          .translate({ y: this.appear ? 0 : 14 })
          .animation({ duration: Motion.pageEnter(), delay: Motion.stagger() * 3, curve: Motion.curveEnter() })

          // ===== 今日一篇 =====
          Column() {
            Row() {
              Text('岛上有人写下')
                .fontFamily(Theme.fontBody())
                .fontSize(20)
                .fontWeight(FontWeight.Medium)
                .fontColor(Theme.textPrimary())
              Blank()
              Text('全部')
                .fontFamily(Theme.fontBody())
                .fontSize(13)
                .fontColor(Theme.accent())
                .onClick(() => this.go('pages/StoryFeed'))
            }
            .width('100%')
            .margin({ bottom: 14 })
            .padding({ left: 24, right: 24 })

            Column() {
              if (this.hasLatest) {
                ListCard({
                  badge: '今日一篇',
                  badgeAccent: true,
                  title: this.latestTitle,
                  summary: this.latestExcerpt,
                  aux: '浪花 · ' + this.latestWave + '    添柴 · ' + this.latestFire,
                  onTap: () => {
                    router.pushUrl({ url: 'pages/StoryDetail', params: { id: this.latestId } });
                  }
                })
              } else {
                GlassCard({ useBlur: false, onTap: () => this.go('pages/StoryFeed') }) {
                  Column() {
                    Text('岛上还没有人被写下来')
                      .fontFamily(Theme.fontBody())
                      .fontSize(17)
                      .fontWeight(FontWeight.Medium)
                      .fontColor(Theme.textPrimary())
                    Text('去篝火边坐一会儿，或者先写一句。')
                      .fontFamily(Theme.fontBody())
                      .fontSize(13)
                      .lineHeight(20)
                      .fontColor(Theme.textSecondary())
                      .margin({ top: 8 })
                  }
                  .alignItems(HorizontalAlign.Start)
                  .width('100%')
                }
              }
            }
            .padding({ left: 24, right: 24 })
          }
          .width('100%')
          .padding({ top: 26 })
          .opacity(this.appear ? 1 : 0)
          .translate({ y: this.appear ? 0 : 14 })
          .animation({ duration: Motion.pageEnter(), delay: Motion.stagger() * 4, curve: Motion.curveEnter() })

          // ===== 留白 =====
          Text(this.quoteText)
            .fontFamily(Theme.fontBody())
            .fontSize(13)
            .lineHeight(22)
            .letterSpacing(1)
            .fontColor(Theme.textTertiary())
            .textAlign(TextAlign.Center)
            .width('100%')
            .padding({ left: 40, right: 40 })
            .margin({ top: 40, bottom: 24 })
            .opacity(this.appear ? 1 : 0)
            .animation({ duration: Motion.pageEnter(), delay: Motion.stagger() * 5, curve: Motion.curveEnter() })
        }
        .width('100%')
      }
      .width('100%')
      .height('100%')
      .scrollBar(BarState.Off)
      .edgeEffect(EdgeEffect.Spring)

      BottomBar({ current: 'home' })
        .opacity(this.appear ? 1 : 0)

      if (this.showSettings) {
        SettingsSheet({
          nickname: this.nickname,
          onClose: () => {
            this.showSettings = false;
          },
          onThemeChanged: () => {
            this.showSettings = false;
            router.replaceUrl({ url: 'pages/Home' });
          }
        })
      }
    }
    .width('100%')
    .height('100%')
  }
}
