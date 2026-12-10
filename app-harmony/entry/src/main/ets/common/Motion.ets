// 模块：基础 · 动效常量（Motion）
// 职责：全站时长、曲线、缩放的唯一来源，页面不再各自发明数字
export class Motion {
  /** 按下去那一下：快，90ms */
  static pressIn(): number { return 90; }
  /** 抬起来：稍慢，180ms，带一点回弹感 */
  static pressOut(): number { return 180; }
  /** 页面进场：整屏一次，不做每块各跑一遍 */
  static pageEnter(): number { return 520; }
  /** 展开/收起：300–400 之间取 350 */
  static expand(): number { return 350; }
  /** 底部弹层进出 */
  static sheet(): number { return 300; }
  /** 列表依次入场，错开 70ms */
  static stagger(): number { return 70; }
  /** 常驻呼吸 */
  static breath(): number { return 4000; }

  static scalePress(): number { return 0.97; }
  static scalePressSoft(): number { return 0.985; }

  static curveEnter(): Curve { return Curve.FastOutSlowIn; }
  static curveExpand(): Curve { return Curve.EaseInOut; }
  static curvePress(): Curve { return Curve.Friction; }
}
