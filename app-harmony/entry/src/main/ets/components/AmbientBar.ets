// 模块：组件 · 音景条（AmbientBar）
// 职责：音景条：三段环境音，点一下播放，再点暂停
import { common } from '@kit.AbilityKit';
import { Theme } from '../common/Theme';
import { Ambient } from '../common/Ambient';

interface Track {
  file: string;
  name: string;
  hint: string;
}

/**
 * 音景条：三段环境音，点一下播放，再点暂停。
 * 只保留一轨在播（Ambient 单例保证）。
 */
@Component
export struct AmbientBar {
  @State active: string = '';

  private tracks: Track[] = [
    { file: 'waves.wav', name: '礁石慢浪', hint: '适合放空' },
    { file: 'rain.wav', name: '细雨敲窗', hint: '适合读书' },
    { file: 'fire.wav', name: '篝火木柴', hint: '适合说话' }
  ];

  aboutToAppear(): void {
    this.active = Ambient.playingTrack();
  }

  aboutToDisappear(): void {
    Ambient.stop();
  }

  private async toggle(file: string): Promise<void> {
    const ctx = getContext(this) as common.UIAbilityContext;
    await Ambient.toggle(ctx, file);
    this.active = Ambient.playingTrack();
  }

  build() {
    Row({ space: 10 }) {
      ForEach(this.tracks, (t: Track) => {
        Row({ space: 8 }) {
          Text(this.active === t.file ? '❚❚' : '▶')
            .fontSize(11)
            .fontColor(this.active === t.file ? Theme.accent() : Theme.textTertiary())
          Column() {
            Text(t.name)
              .fontFamily(Theme.fontBody())
              .fontSize(13)
              .fontColor(this.active === t.file ? Theme.textPrimary() : Theme.textSecondary())
            Text(t.hint)
              .fontFamily(Theme.fontBody())
              .fontSize(9.5)
              .fontColor(Theme.textTertiary())
              .margin({ top: 2 })
          }
          .alignItems(HorizontalAlign.Start)
        }
        .padding({ left: 14, right: 14, top: 10, bottom: 10 })
        .borderRadius(Theme.radiusPill())
        .backgroundColor(this.active === t.file ? Theme.accentSoft() : Theme.glassQuiet())
        .border({ width: 1, color: this.active === t.file ? 'rgba(240,192,112,0.42)' : Theme.strokeColor() })
        .onClick(() => {
          this.toggle(t.file);
        })
      }, (t: Track) => t.file)
    }
    .width('100%')
  }
}
