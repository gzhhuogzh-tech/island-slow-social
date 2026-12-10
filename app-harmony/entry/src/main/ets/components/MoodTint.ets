// 模块：组件 · 情绪色层（MoodTint）
// 职责：情绪色层：铺在页面内容之下、背景之上
import { MoodTone } from '../common/MoodTone';

/**
 * 情绪色层：铺在页面内容之下、背景之上。
 * 海况变了，整页的光就跟着变，但布局一点不动。
 */
@Component
export struct MoodTint {
  build() {
    Column()
      .width('100%')
      .height('100%')
      .linearGradient({
        angle: 180,
        colors: [[MoodTone.tintTop(), 0.0], ['rgba(0,0,0,0)', 0.45], [MoodTone.tintBottom(), 1.0]]
      })
      .hitTestBehavior(HitTestMode.None)
  }
}
