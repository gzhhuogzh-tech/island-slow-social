// 模块：启动 · EntryAbility
// 职责：（见 CODE-MAP）
import { AbilityConstant, ConfigurationConstant, UIAbility, Want } from '@kit.AbilityKit';
import { hilog } from '@kit.PerformanceAnalysisKit';
import { font, window } from '@kit.ArkUI';
import { TokenStore } from '../common/TokenStore';
import { Prefs } from '../common/Prefs';
import { ImageCatalog } from '../common/ImageCatalog';
import { ApiClient } from '../common/ApiClient';

const DOMAIN = 0x0000;

export default class EntryAbility extends UIAbility {
  onCreate(want: Want, launchParam: AbilityConstant.LaunchParam): void {
    // 先恢复本地设置与 token，页面首帧即可读到昼夜/岛名/登录态
    Prefs.init(this.context);
    TokenStore.init(this.context);
    // 后台预热后端地址探测，不阻塞首屏
    ImageCatalog.load();
    ApiClient.resolveBase().then(() => {
      hilog.info(DOMAIN, 'testTag', 'backend base resolved: %{public}s', ApiClient.currentBase());
    }).catch(() => {
      hilog.info(DOMAIN, 'testTag', 'backend base unresolved, pages will retry');
    });
    // 注册像素字体（缝合像素 12px・简体），失败只记日志，界面回退系统字体
    try {
      font.registerFont({ familyName: 'FusionPixel', familySrc: $rawfile('fonts/fusion-pixel.ttf') });
      hilog.info(DOMAIN, 'testTag', 'pixel font registered');
    } catch (err) {
      hilog.error(DOMAIN, 'testTag', 'pixel font register failed: %{public}s', JSON.stringify(err));
    }
    try {
      this.context.getApplicationContext().setColorMode(ConfigurationConstant.ColorMode.COLOR_MODE_NOT_SET);
    } catch (err) {
      hilog.error(DOMAIN, 'testTag', 'Failed to set colorMode. Cause: %{public}s', JSON.stringify(err));
    }
    hilog.info(DOMAIN, 'testTag', '%{public}s', 'Ability onCreate');
  }

  onDestroy(): void {
    hilog.info(DOMAIN, 'testTag', '%{public}s', 'Ability onDestroy');
  }

  onWindowStageCreate(windowStage: window.WindowStage): void {
    // Main window is created, set main page for this ability
    hilog.info(DOMAIN, 'testTag', '%{public}s', 'Ability onWindowStageCreate');

    windowStage.loadContent('pages/Cover', (err) => {
      if (err.code) {
        hilog.error(DOMAIN, 'testTag', 'Failed to load the content. Cause: %{public}s', JSON.stringify(err));
        return;
      }
      hilog.info(DOMAIN, 'testTag', 'Succeeded in loading the content.');
    });
  }

  onWindowStageDestroy(): void {
    // Main window is destroyed, release UI related resources
    hilog.info(DOMAIN, 'testTag', '%{public}s', 'Ability onWindowStageDestroy');
  }

  onForeground(): void {
    // Ability has brought to foreground
    hilog.info(DOMAIN, 'testTag', '%{public}s', 'Ability onForeground');
  }

  onBackground(): void {
    // Ability has back to background
    hilog.info(DOMAIN, 'testTag', '%{public}s', 'Ability onBackground');
  }
}