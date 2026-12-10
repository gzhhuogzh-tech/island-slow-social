// 模块：页面 · 发现（Discover）
// 职责：发现：搜标题和正文，或者顺着标签往下走
import { router } from '@kit.ArkUI';
import { Theme } from '../common/Theme';
import { ApiClient, PostItem, TagItem } from '../common/ApiClient';
import { BottomBar } from '../components/BottomBar';
import { StarField, MistLayer } from '../components/Atmosphere';
import { GlassButton, GlassPill } from '../components/Glass';
import { PageHeader } from '../components/PageHeader';

/**
 * 发现：搜标题和正文，或者顺着标签往下走。
 */
@Entry
@Component
struct Discover {
  @State keyword: string = '';
  @State results: PostItem[] = [];
  @State tags: TagItem[] = [];
  @State loading: boolean = false;
  @State searched: boolean = false;
  @State failed: boolean = false;
  @State activeTag: number = 0;
  @State night: boolean = false;
  @State appear: boolean = false;
  private timer: number = -1;

  aboutToAppear(): void {
    Theme.init(new Date().getHours());
    this.night = Theme.isNight();
    animateTo({ duration: 520, curve: Curve.FastOutSlowIn }, () => {
      this.appear = true;
    });
    ApiClient.tags().then((list: TagItem[]) => {
      this.tags = list;
    }).catch(() => {});
  }

  aboutToDisappear(): void {
    if (this.timer >= 0) {
      clearTimeout(this.timer);
    }
  }

  private onInput(v: string): void {
    this.keyword = v;
    if (this.timer >= 0) {
      clearTimeout(this.timer);
    }
    if (v.trim().length === 0) {
      this.searched = false;
      this.results = [];
      return;
    }
    this.timer = setTimeout(() => {
      this.doSearch(v.trim());
    }, 300);
  }

  private async doSearch(q: string): Promise<void> {
    this.loading = true;
    this.failed = false;
    this.activeTag = 0;
    try {
      const page = await ApiClient.searchPosts(q, 0, 20);
      this.results = page.items;
      this.searched = true;
    } catch (e) {
      this.failed = true;
    }
    this.loading = false;
  }

  private async byTag(tag: TagItem): Promise<void> {
    this.loading = true;
    this.failed = false;
    this.activeTag = tag.id;
    this.keyword = '';
    try {
      const page = await ApiClient.feed(0, 20, tag.id);
      this.results = page.items;
      this.searched = true;
    } catch (e) {
      this.failed = true;
    }
    this.loading = false;
  }

  private card(p: PostItem): void {
    router.pushUrl({ url: 'pages/StoryDetail', params: { id: p.id } });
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
          title: '发现',
          showBack: true
        })

        Row() {
          TextInput({ text: this.keyword, placeholder: '搜一个词，或者一件真事' })
            .layoutWeight(1)
            .height(44)
            .fontSize(14)
            .fontColor(Theme.textPrimary())
            .placeholderColor(Theme.textTertiary())
            .backgroundColor(Theme.glass())
            .borderRadius(Theme.radiusPill())
            .border({ width: 1, color: Theme.strokeColor() })
            .padding({ left: 16, right: 16 })
            .onChange((v: string) => {
              this.onInput(v);
            })
        }
        .width('100%')
        .padding({ left: 18, right: 18, top: 6, bottom: 12 })

        if (this.loading) {
          Column() {
            LoadingProgress().width(28).height(28).color(Theme.textTertiary())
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
            GlassButton({ label: '再试一次', primary: false, onTap: () => this.doSearch(this.keyword) })
              .margin({ top: 12 })
          }
          .width('100%')
          .layoutWeight(1)
          .justifyContent(FlexAlign.Center)
        } else if (!this.searched) {
          Scroll() {
            Column() {
              Text('顺着标签走')
                .fontFamily(Theme.fontBody())
                .fontSize(13)
                .fontColor(Theme.textTertiary())
                .width('100%')
                .margin({ bottom: 10 })
              Flex({ wrap: FlexWrap.Wrap }) {
                ForEach(this.tags, (t: TagItem) => {
                  GlassPill({
                    label: t.name,
                    selected: this.activeTag === t.id,
                    onTap: () => {
                      this.byTag(t);
                    }
                  })
                    .margin({ right: 8, bottom: 8 })
                }, (t: TagItem) => t.id.toString())
              }
              .width('100%')
            }
            .padding({ left: 18, right: 18, bottom: 20 })
          }
          .layoutWeight(1)
          .width('100%')
          .scrollBar(BarState.Off)
        } else if (this.results.length === 0) {
          Column() {
            Text('没有找到这样的故事。')
              .fontFamily(Theme.fontBody())
              .fontSize(14)
              .fontColor(Theme.textSecondary())
            Text('换个词试试，海很大。')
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
              ForEach(this.results, (p: PostItem) => {
                Row() {
                  Column()
                    .width(4)
                    .height(36)
                    .borderRadius(2)
                    .backgroundColor(Theme.accentSoft())
                    .margin({ right: 12 })
                  Column() {
                    Text(p.title !== undefined && p.title !== null && p.title.length > 0 ? p.title : (p.excerpt !== undefined && p.excerpt !== null ? p.excerpt : '漂流瓶'))
                      .fontFamily(Theme.fontBody())
                      .fontSize(14)
                      .fontColor(Theme.textPrimary())
                      .maxLines(1)
                      .textOverflow({ overflow: TextOverflow.Ellipsis })
                    Text((p.authorAlias !== undefined ? p.authorAlias : '岛民') + ' · 激起浪花 ' + p.waveCount)
                      .fontFamily(Theme.fontBody())
                      .fontSize(10)
                      .fontColor(Theme.textTertiary())
                      .margin({ top: 4 })
                  }
                  .alignItems(HorizontalAlign.Start)
                  .layoutWeight(1)
                }
                .width('100%')
                .padding({ top: 12, bottom: 12 })
                .border({ width: { bottom: 1 }, color: Theme.strokeColor() })
                .onClick(() => {
                  this.card(p);
                })
              }, (p: PostItem) => p.id.toString())
            }
            .padding({ left: 18, right: 18, bottom: 20 })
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
      .scale({ x: 0.96, y: 0.96 })
      .opacity(0)
    PageTransitionExit({ duration: 220, curve: Curve.EaseIn })
      .opacity(0)
  }
}
