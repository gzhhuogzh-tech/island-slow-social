// 模块：基础 · 环境音播放器（Ambient）
// 职责：环境音播放器（AVPlayer 单例）
import { media } from '@kit.MediaKit';
import { common } from '@kit.AbilityKit';
import { BusinessError } from '@kit.BasicServicesKit';

/**
 * 环境音播放器：AVPlayer 播 rawfile 里的循环 WAV。
 * 单例，切换曲目自动释放上一条，避免多路音频叠在一起。
 */
export class Ambient {
  private static player: media.AVPlayer | null = null;
  private static current: string = '';
  private static wantPlay: boolean = false;

  static playingTrack(): string {
    return Ambient.wantPlay ? Ambient.current : '';
  }

  static async play(ctx: common.UIAbilityContext, file: string): Promise<void> {
    if (Ambient.current === file && Ambient.player !== null && Ambient.wantPlay) {
      await Ambient.player.play();
      return;
    }
    await Ambient.stop();
    Ambient.current = file;
    Ambient.wantPlay = true;
    const player = await media.createAVPlayer();
    Ambient.player = player;
    player.on('stateChange', (state: string) => {
      if (state === 'initialized') {
        player.prepare();
      } else if (state === 'prepared') {
        player.loop = true;
        player.play();
      }
    });
    player.on('error', (err: BusinessError) => {
      console.error('ambient player error: ' + err.message);
      Ambient.release();
    });
    try {
      const fd = await ctx.resourceManager.getRawFd('amb/' + file);
      player.fdSrc = { fd: fd.fd, offset: fd.offset, length: fd.length };
    } catch (e) {
      console.error('ambient rawfile open failed');
      Ambient.release();
    }
  }

  static async toggle(ctx: common.UIAbilityContext, file: string): Promise<void> {
    if (Ambient.current === file && Ambient.wantPlay) {
      await Ambient.pause();
    } else {
      await Ambient.play(ctx, file);
    }
  }

  static async pause(): Promise<void> {
    Ambient.wantPlay = false;
    if (Ambient.player !== null) {
      try {
        await Ambient.player.pause();
      } catch (e) {
        // 状态未就绪时忽略
      }
    }
  }

  static async stop(): Promise<void> {
    Ambient.wantPlay = false;
    await Ambient.release();
    Ambient.current = '';
  }

  private static async release(): Promise<void> {
    const p = Ambient.player;
    Ambient.player = null;
    if (p !== null) {
      try {
        p.off('stateChange');
        p.off('error');
        await p.release();
      } catch (e) {
        // 忽略重复释放
      }
    }
  }
}
