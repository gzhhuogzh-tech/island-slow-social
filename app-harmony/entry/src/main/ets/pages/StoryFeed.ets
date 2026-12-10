// 模块：页面 · 篝火（StoryFeed）
// 职责：篝火故事流：暮色山丘头图 300 + 压住图下缘的横向标签胶囊条
import { promptAction, router } from '@kit.ArkUI';
import { ApiClient, PostItem, PostPage, TagItem } from '../common/ApiClient';
import { Theme } from '../common/Theme';
import { ImageCatalog } from '../common/ImageCatalog';
import { StoryParams } from '../common/RouteParams';
import { GlassButton, GlassPill } from '../components/Glass';
import { ListCard } from '../components/ListCard';
import { MistLayer, StarField } from '../components/Atmosphere';
import { SceneHero } from '../components/SceneHero';
import { BottomBar } from '../components/BottomBar';

/**
 * 篝火故事流：暮色山丘头图 300 + 压住图下缘的横向标签胶囊条
 * 版式：一篇大卡（22 号标题 / 两行摘录）与紧凑行卡（4vp 柔色条 + 标题 + 计数）混排
 * 接口：GET /posts/feed、GET /tags
 */
@Entry
@Component
struct StoryFeed {
  @StorageProp('imageTick') imageTick: number = 0;
  // loading | ready | empty | error
  @State phase: string = 'loading';
  @State tags: TagItem[] = [];
  @State items: PostItem[] = [];
  @State activeTagId: number = 0;
  @State refreshing: boolean = false;
  @State loadingMore: boolean = false;
  @State hasMore: boolean = true;
  @State appear: boolean = false;
  @State cardIn: boolean = false;
  private cursor: number = 0;

  aboutToAppear(): void {
    Theme.init(new Date().getHours());
    this.loadTags();
    this.reload();
    animateTo({ duration: 520, curve: Curve.FastOutSlowIn }, () => {
      this.appear = true;
    });
  }

  async loadTags(): Promise<void> {
    const all: TagItem = { id: 0, name: '全部' };
    try {
      const list: TagItem[] = await ApiClient.tags();
      this.tags = [all].concat(list.slice(0, 12));
    } catch (err) {
      this.tags = [all];
    }
  }

  async reload(): Promise<void> {
    if (this.items.length === 0) {
      this.phase = 'loading';
    }
    try {
      const page: PostPage = await ApiClient.feed(0, 10, this.activeTagId);
      const list: PostItem[] = page.items === undefined || page.items === null ? [] : page.items;
      this.items = list;
      this.cursor = page.nextCursor === undefined || page.nextCursor === null ? 0 : page.nextCursor;
      this.hasMore = page.hasMore === true;
      this.phase = list.length === 0 ? 'empty' : 'ready';
      // 首屏大卡：等它先落一帧 0.98，再轻轻撑到 1
      if (!this.cardIn && list.length > 0) {
        setTimeout(() => {
          animateTo({ duration: 320, curve: Curve.FastOutSlowIn }, () => {
            this.cardIn = true;
          });
        }, 60);
      }
    } catch (err) {
      if (this.items.length > 0) {
        this.phase = 'ready';
        this.toast('海面信号不太好，先看这些');
      } else {
        this.phase = 'error';
      }
    }
    this.refreshing = false;
  }

  async loadMore(): Promise<void> {
    if (this.loadingMore || !this.hasMore || this.phase !== 'ready') {
      return;
    }
    this.loadingMore = true;
    try {
      const page: PostPage = await ApiClient.feed(this.cursor, 10, this.activeTagId);
      const more: PostItem[] = page.items === undefined || page.items === null ? [] : page.items;
      this.items = this.items.concat(more);
      this.cursor = page.nextCursor === undefined || page.nextCursor === null ? 0 : page.nextCursor;
      this.hasMore = page.hasMore === true;
    } catch (err) {
      this.hasMore = false;
    }
    this.loadingMore = false;
  }

  async refresh(): Promise<void> {
    await this.reload();
  }

  private toast(text: string): void {
    promptAction.showToast({ message: text, duration: 2000 });
  }

  private selectTag(id: number): void {
    if (this.activeTagId === id) {
      return;
    }
    this.activeTagId = id;
    this.cursor = 0;
    this.hasMore = true;
    this.items = [];
    this.reload();
  }

  private openDetail(item: PostItem): void {
    const params = new StoryParams();
    params.id = item.id;
    router.pushUrl({ url: 'pages/StoryDetail', params: params }).catch(() => {
      this.toast('这篇故事暂时打不开');
    });
  }

  private gotoCompose(): void {
    router.pushUrl({ url: 'pages/StoryCompose' }).catch(() => {
      this.toast('先歇一会儿，等会儿再写');
    });
  }

  /** 漂流瓶没有标题，用正文开头当标题 */
  private cardTitle(item: PostItem): string {
    if (item.title !== undefined && item.title !== null && item.title.length > 0) {
      return item.title;
    }
    if (item.postType === 2 && item.excerpt !== undefined && item.excerpt !== null && item.excerpt.length > 0) {
      return item.excerpt.length > 22 ? item.excerpt.substring(0, 22) + '…' : item.excerpt;
    }
    return '未命名的故事';
  }

  private cardExcerpt(item: PostItem): string {
    if (item.postType === 2) {
      return '';
    }
    return item.excerpt === undefined || item.excerpt === null ? '' : item.excerpt;
  }

  private waveCount(item: PostItem): number {
    return item.waveCount === undefined || item.waveCount === null ? 0 : item.waveCount;
  }

  private fireCount(item: PostItem): number {
    return item.fireCount === undefined || item.fireCount === null ? 0 : item.fireCount;
  }

  private authorOf(item: PostItem): string {
    return item.authorAlias === undefined || item.authorAlias === null ? '一位岛民' : item.authorAlias;
  }

  /** 标签 → 卡片左侧柔色条（半透明暮色轮换） */
  private hintText(): string {
    if (this.phase === 'loading') {
      return '正在把海面上的故事捞上来…';
    }
    if (this.phase === 'error') {
      return '海面信号不太好，等会儿再试';
    }
    if (this.activeTagId === 0) {
      return '篝火还空着。第一段话，可以从你开始。';
    }
    return '这片标签下还没有故事，换个方向看看。';
  }

  build() {
    Stack({ alignContent: Alignment.BottomEnd }) {
      // 头图之外露出的底色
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
        // 场景头图：标题压在暮色山丘上
        SceneHero({
          image: ImageCatalog.pick('feed', $rawfile('img/dusk_hills.jpg'), this.imageTick),
          shareId: 'scene-feed',
          heroHeight: 300,
          title: '篝火',
          subtitle: '夜里的话，慢慢说',
          showBack: true
        })

        // 横向滚动胶囊条：负 margin 压住头图下缘
        Column() {
          this.tagBar()
        }
        .width('100%')
        .padding({ left: 16, right: 16 })
        .margin({ top: -18 })
        .opacity(this.appear ? 1 : 0)
        .translate({ y: this.appear ? 0 : 16 })

        // 数量 + 写一篇
        Row() {
          Text('今晚 ' + this.items.length.toString() + ' 段话')
            .fontFamily(Theme.fontBody())
            .fontSize(12)
            .fontColor(Theme.textTertiary())
          Blank()
          GlassButton({
            label: '＋ 写一篇',
            primary: false,
            onTap: () => {
              this.gotoCompose();
            }
          })
        }
        .width('100%')
        .alignItems(VerticalAlign.Center)
        .padding({ left: 20, right: 20, top: 14, bottom: 4 })
        .opacity(this.appear ? 1 : 0)
        .translate({ y: this.appear ? 0 : 16 })

        // 故事流：一大卡 + 若干紧凑行卡
        Refresh({ refreshing: $$this.refreshing }) {
          List({ space: 0 }) {
            if (this.phase === 'loading' || this.phase === 'error' || this.phase === 'empty') {
              ListItem() {
                Column() {
                  this.stateHint()
                }
                .width('100%')
              }
            } else {
              ForEach(this.items, (item: PostItem, index: number) => {
                ListItem() {
                  Column() {
                    this.storyCard(item, index)
                  }
                  .width('100%')
                  .margin({ bottom: 12 })
                  .scale({ x: this.cardIn ? 1 : 0.99, y: this.cardIn ? 1 : 0.99 })
                }
              }, (item: PostItem) => item.id.toString())

              ListItem() {
                Text(this.loadingMore ? '正在往下捞…' : (this.hasMore ? '往下还有' : '浪把剩下的故事带走了'))
                  .fontFamily(Theme.fontBody())
                  .fontSize(11)
                  .fontColor(Theme.textTertiary())
                  .width('100%')
                  .textAlign(TextAlign.Center)
                  .padding({ top: 16, bottom: 16 })
              }
            }
          }
          .width('100%')
          .height('100%')
          .scrollBar(BarState.Off)
          .edgeEffect(EdgeEffect.Spring)
          .padding({ left: 18, right: 18, top: 4, bottom: 20 })
          .onReachEnd(() => {
            this.loadMore();
          })
        }
        .layoutWeight(1)
        .width('100%')
        .onRefreshing(() => {
          this.refresh();
        })
        .opacity(this.appear ? 1 : 0)
        .translate({ y: this.appear ? 0 : 16 })
      }
      .width('100%')
      .height('100%')

      // 悬浮光球导航
      BottomBar({ current: 'feed' })
        
    }
    .width('100%')
    .height('100%')
    .backgroundColor(Theme.pageBg())
  }

  // 从下方升上来，像掀开一页；离场时轻轻退回去
  pageTransition() {
    PageTransitionEnter({ duration: 360, curve: Curve.FastOutSlowIn })
      .translate({ y: 48 })
      .opacity(0)
    PageTransitionExit({ duration: 260, curve: Curve.EaseIn })
      .opacity(0)
      .translate({ y: -12 })
  }

  /** 横向滚动胶囊条：浮在头图下缘的一道玻璃 */
  @Builder
  tagBar() {
    Column() {
      Scroll() {
        Row({ space: 8 }) {
          ForEach(this.tags, (tag: TagItem) => {
            GlassPill({
              label: tag.name,
              selected: this.activeTagId === tag.id,
              onTap: () => {
                this.selectTag(tag.id);
              }
            })
          }, (tag: TagItem) => tag.id.toString())
        }
        .height('100%')
        .alignItems(VerticalAlign.Center)
        .padding({ left: 10, right: 10 })
      }
      .scrollable(ScrollDirection.Horizontal)
      .scrollBar(BarState.Off)
      .width('100%')
      .height(52)
      .align(Alignment.Start)
    }
    .width('100%')
    .height(52)
    .justifyContent(FlexAlign.Center)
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
    .clip(true)
  }

  /** 玻璃三态：加载中 / 空 / 失败 */
  @Builder
  stateHint() {
    Column({ space: 14 }) {
      if (this.phase === 'loading') {
        LoadingProgress()
          .width(30)
          .height(30)
          .color(Theme.brand())
      }
      Text(this.hintText())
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
            this.reload();
          }
        })
      }
      if (this.phase === 'empty') {
        GlassButton({
          label: '去写一段',
          primary: true,
          onTap: () => {
            this.gotoCompose();
          }
        })
      }
    }
    .width('100%')
    .padding({ top: 32, bottom: 32 })
    .alignItems(HorizontalAlign.Center)
  }

  private tagsOf(item: PostItem): string[] {
    const out: string[] = [];
    if (item.tags !== undefined && item.tags !== null) {
      for (let i = 0; i < item.tags.length; i++) {
        out.push(item.tags[i].name);
      }
    }
    return out;
  }

  private badgeOf(index: number): string {
    const n: number = index + 1;
    return 'No.' + (n < 10 ? '0' + n : '' + n);
  }

  /** 统一列表卡：编号 →（首图）→ 标题 → 摘要 → 作者/类型 → 标签 → 互动数 */
  @Builder
  storyCard(item: PostItem, index: number) {
    ListCard({
      badge: this.badgeOf(index),
      badgeAccent: index === 0,
      title: this.cardTitle(item),
      summary: this.cardExcerpt(item),
      meta: this.authorOf(item) + (item.postType === 2 ? ' · 漂流瓶' : ' · 三幕'),
      tags: this.tagsOf(item),
      aux: '浪 ' + this.waveCount(item) + '     柴 ' + this.fireCount(item),
      useBlur: false,
      onTap: () => {
        this.openDetail(item);
      }
    })
  }
}
