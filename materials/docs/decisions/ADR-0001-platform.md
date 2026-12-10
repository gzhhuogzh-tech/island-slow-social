# ADR-0001：客户端形态确定为「鸿蒙原生 App + Vue3 Web 管理后台」

- Status: Accepted
- Date: 2026-11-07
- Deciders：项目负责人 + Agent

## Context

《Agent 项目执行规范》§1 将 Platform 锁定为 HarmonyOS NEXT 原生，§5 明确「不要用 WebView 替代核心体验」。但负责人在 P0 阶段提出重新评估：做 PC 网页、微信小程序，还是手机 App 更合适。需要给出可论证的结论，而不是沿用旧结论。

候选与约束：

- 本机已具备 DevEco Studio 6.1.1.280 + HarmonyOS SDK 6.1.1(24) + hvigor/ohpm，且已成功产出过 unsigned HAP，工具链可用。
- 项目性质：课程作业 / 求职作品集，需要「技术含量 + 完整闭环 + 可演示」，不以上架运营为第一目标。
- 产品核心体验依赖平台能力：桌面卡片（FormKit）、呼吸触觉（VibratorKit）、锁屏音景（AVSession）、断网韧性（RelationalStore）。

## Decision

1. 用户端做 **HarmonyOS NEXT 原生 App**（ArkTS / ArkUI）。
2. 运营端做 **Vue3 + Web PC 管理后台**（审核、举报、配置）。
3. **不做微信小程序**：UGC 社区类目对个人主体基本不可用，且无卡片/触觉/后台音频能力。
4. **不做纯 Web 用户端**：PC 场景与「深夜随身靠岸」的产品定位错位；Web 只用于设计预览与答辩投屏。

加权打分（体验契合 35% / 立项价值 25% / 资产复用 15% / 效率 15% / 分发合规 10%）：
鸿蒙原生 **4.50**、Vue 跨端 2.85、Web PC 2.55、小程序 2.35。

## Consequences

- 平台变更属于项目身份变更，本 ADR 即为这次变更的正式记录；后续若再改，必须新开 ADR 并更新规范 §1。
- 客户端与后端解耦通过 HTTP API，后续若要补 iOS/Android，成本主要在 UI 层而非业务层。
- 真机验证需要负责人的华为账号签名与设备；Agent 侧只能做编译校验，不能替代真机验收。
