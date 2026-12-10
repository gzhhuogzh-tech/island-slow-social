// 模块：组件 · 互动粒子（SparkBurst）
// 职责：互动反馈粒子：点燃/激起时从一点散开，很快消失

/**
 * 互动反馈粒子：点燃/激起时从一点散开，很快消失。
 * 用 8 个方块而不是圆点，保留一点像素的钝感。
 */
@Component
export struct SparkBurst {
  @Prop @Watch('onTrigger') trigger: number = 0;
  @Prop tint: string = 'rgba(240,192,112,0.9)';
  @State radius: number = 6;
  @State alpha: number = 0;
  private offs: number[][] = [
    [0, -1], [-0.72, -0.72], [-1, 0], [-0.72, 0.72],
    [0, 1], [0.72, 0.72], [1, 0], [0.72, -0.72]
  ];

  onTrigger(): void {
    if (this.trigger === 0) {
      return;
    }
    this.radius = 6;
    this.alpha = 1;
    animateTo({ duration: 620, curve: Curve.EaseOut }, () => {
      this.radius = 54;
      this.alpha = 0;
    });
  }

  build() {
    Stack() {
      ForEach(this.offs, (o: number[], i: number) => {
        Row()
          .width(i % 2 === 0 ? 5 : 4)
          .height(i % 2 === 0 ? 5 : 4)
          .borderRadius(1)
          .backgroundColor(this.tint)
          .opacity(this.alpha)
          .translate({ x: o[0] * this.radius, y: o[1] * this.radius })
      }, (o: number[], i: number) => i.toString())
    }
    .width(88)
    .height(88)
    .hitTestBehavior(HitTestMode.None)
  }
}
