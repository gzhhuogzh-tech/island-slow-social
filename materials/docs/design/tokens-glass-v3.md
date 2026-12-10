# Island 设计规范 v3.1 · 海雾与萤火（已确认，实现中）

> 方向依据：项目负责人提供的《光·遇》氛围参考（夜/昼/暮三张）+ 北欧海岸调色板 + 设计系统 moodboard。
> 提取的是**氛围、色彩、光影、呼吸感**，不是复刻 3D 场景。
> 2026-11-08 负责人确认：方向通过，但**整体再偏夜一点**；**不要底部导航栏**；岛屿要更接近《光·遇》的光感，同时保留像素味。
> v2 像素规范（`tokens-pixel-v2.md`）已降级为「岛屿插画风格」的局部规则，界面语言以本文档为准。

## 0.1 确认后的三处修订

1. **整体偏夜**：日间色调整体压暗一档（天光 `#B4C7D6 → #E4EBEF`），默认 19:00–06:00 进星夜；
   夜间首页的暖光是画面里唯一的高亮，其余全部压到 40% 亮度以下。
2. **取消底部 tab 栏**，改为 **悬浮光球导航（NavOrb）**：右下角一颗 44vp 的暖光球（外圈 84vp 光晕，4s 呼吸），
   点击后在左上弧线展开 4 个玻璃圆点（篝火 / 拾贝 / 避风湾 / 守岛人），再点收起。首页则完全靠岛屿热点导航。
3. **岛屿氛围四层**：`星野（夜）/雾层（日）` + `海雾遮罩 rgba(200,210,220,0.30)` + `呼吸光晕 BreathGlow` + `浮光粒子 LightMotes`。
   岛屿本身保留像素轮廓，靠光而不是靠线条。

---

## 0. 一句话方向

**整屏是一层雾，卡片浮在雾上，暖光是唯一的硬光源。**
深蓝/雾蓝做背景，玻璃做承载，暖黄只在「该被看见的东西」上出现（灯、火、今日故事、主按钮）。

三条硬规矩：

1. 不出现纯白大面积底色，不出现纯黑描边。
2. 阴影永远是「极淡大模糊」，不是「实心偏移块」。
3. 动效只做三件事：呼吸、微浮、极慢漂移。不做弹跳、不做旋转。

---

## 1. 色板（从参考图取样后降饱和得到）

### 1.1 日间 · 晨雾海岸 Day

| 语义 | Hex / RGBA | 用途 |
|---|---|---|
| `bg-top` | `#C7D8E2` | 页面顶部天光 |
| `bg-bottom` | `#E8EFF2` | 页面底部雾灰 |
| `bg-glow` | `rgba(240,192,112,0.20)` | 地平线暖光晕 |
| `surface` | `rgba(255,255,255,0.60)` | 主卡片（配 backdropBlur 20） |
| `surface-strong` | `rgba(255,255,255,0.78)` | 导航栏、抽屉 |
| `surface-quiet` | `rgba(255,255,255,0.38)` | 次级卡片、标签底 |
| `stroke` | `rgba(255,255,255,0.65)` | 1vp 高光描边（代替黑线） |
| `text-primary` | `#333333` | 标题、正文 |
| `text-secondary` | `rgba(51,51,51,0.60)` | 副标题 |
| `text-tertiary` | `rgba(51,51,51,0.40)` | 时间戳、占位 |
| `brand` | `#6E8CA0` | 主按钮、激活态（取自北欧盘 #717F93） |
| `accent` | `#F0C070` | 萤火暖黄（灯、火、强调） |
| `accent-warm` | `#E0A46A` | 落日暖橘 |
| `sage` | `#7F8A72` | 成功、自然（取自北欧盘 #7F846E） |
| `danger-soft` | `rgba(200,110,90,0.85)` | 危险但柔和 |

### 1.2 夜间 · 星夜灯塔 Night

| 语义 | Hex / RGBA | 用途 |
|---|---|---|
| `bg-top` | `#0B1533` | 星夜顶部 |
| `bg-mid` | `#152247` | 中段 |
| `bg-bottom` | `#22335C` | 近海面 |
| `surface` | `rgba(255,255,255,0.08)` | 卡片玻璃 |
| `surface-strong` | `rgba(18,28,56,0.55)` | 导航栏 |
| `stroke` | `rgba(255,255,255,0.14)` | 描边 |
| `text-primary` | `#F7F5F0` | 正文 |
| `text-secondary` | `rgba(247,245,240,0.60)` | 次要 |
| `text-tertiary` | `rgba(247,245,240,0.40)` | 辅助 |
| `brand` | `#8FA9C4` | 夜间主色 |
| `accent` | `#FFD98A` | 灯火（提亮一档） |
| `accent-warm` | `#F2B06E` | 暖橘 |
| `glow` | `rgba(255,217,138,0.45)` | 灯晕 |

### 1.3 暮色 · 落日余晖 Dusk（局部：篝火、拾贝、来信）

| 语义 | Hex |
|---|---|
| `bg-top` | `#F0CBA0` |
| `bg-bottom` | `#D97F86` |
| `accent` | `#E8A15C` |
| `text-primary` | `#3B2C28` |

### 1.4 保留：岛屿插画内的像素色盘

首页那座岛继续保持像素画风格（这是我们的插画语言），但**外面罩一层雾**：
`rgba(200,210,220,0.30)`，并整体 `saturate(0.8)`、`brightness(1.05)`。

---

## 2. 形状 / 材质 / 阴影

| Token | 值 |
|---|---|
| `radius-card` | 24vp |
| `radius-sheet` | 32vp（顶部两角） |
| `radius-input` | 16vp |
| `radius-pill` | 999vp |
| `radius-tag` | 12vp |
| `blur-card` | `backdropBlur(20)`（仅导航、页头、主卡） |
| `blur-list` | 列表卡不用 blur，只半透明 + 阴影（省性能） |
| `stroke-width` | 1vp `stroke` 色，四边全包 |
| `shadow-card` | `0 8 32 rgba(0,0,0,0.04)` |
| `shadow-float` | `0 12 40 rgba(0,0,0,0.06)` |
| `shadow-glow` | `0 0 24 rgba(240,192,112,0.35)` |
| `shadow-night` | `0 8 32 rgba(0,0,0,0.28)` |

---

## 3. 排版

- 字体：**HarmonyOS Sans / 系统无衬线**为主（要「高级、安静」）。
  像素字体 `FusionPixel` 只保留在 **`ISLAND` 字标、数字强调**两处，作为品牌印记（可关）。
- 标题 28/行高 36，字重 Medium；区块 20/28 Medium；正文 16/24 Regular；辅助 13/20；Caption 12/18。
- 字距：标题 +0.5vp；正文 0。
- 弱化：次要文字统一 60% 不透明度、辅助 40%，不用浅灰硬编码。

---

## 4. 动效（ArkUI 实现）

### 4.1 呼吸光晕（首页 / 避风湾）

```
Stack()
  ├─ Circle(半径 120)  .radialGradient(暖黄→透明)  .blur? 用 shadow 做柔边
  │     .opacity(breathOpacity) .scale({x: breathScale, y: breathScale})
  └─ 内容
```

```ts
@State breathOpacity: number = 0.6
@State breathScale: number = 0.95

aboutToAppear() {
  animateTo({ duration: 4000, curve: Curve.EaseInOut,
              iterations: -1, playMode: PlayMode.Alternate }, () => {
    this.breathOpacity = 1.0
    this.breathScale = 1.05
  })
}
```

- 两次状态：`0.6/0.95` ↔ `1.0/1.05`，4 秒一循环，无限交替。
- 柔边不用 blur（性能），用 `radialGradient` 的透明色环 + `shadow({radius:0})` 叠加近似光晕。
- 性能守则：**同屏呼吸光源 ≤ 2 个**，其余用静态光斑。

### 4.2 卡片微浮（故事卡 / 按钮）

```ts
@State lift: number = 0
// TouchType.Down
animateTo({ duration: 180, curve: Curve.Friction }, () => { this.lift = -4 })
// Up / Cancel
animateTo({ duration: 220, curve: Curve.Friction }, () => { this.lift = 0 })
```
`.translate({ y: this.lift })` + 阴影在按下时从 `shadow-card` 切到 `shadow-float`（用状态变量切对象，不做阴影数值插值）。

### 4.3 视差 / 雾漂移

- 背景两层雾：`mist-far`（慢，30s 平移 -6% → 0）与 `mist-near`（快一点，20s，反向 3%）。
- 用 `animateTo({ duration: 30000, curve: Curve.EaseInOut, iterations: -1, playMode: PlayMode.Alternate })` 驱动 `translateX`。
- 只动 `translate/opacity`，不动 layout 属性。

### 4.4 转场

- 页面进入：`opacity 0→1` + `scale 0.98→1`，320ms `Curve.EaseOut`。
- 保留像素块擦除作为「登岛」彩蛋，但改为 200ms 极短、透明度收尾（不再抢戏）。

### 4.5 光斑粒子（可选，先不做）

8 颗暖色小光点随机相位上浮，各自 6–9s 循环。加分会明显，但会多 8 条常驻动画，放到 v3.1 视性能再定。

---

## 5. 逐页改造清单

| 页面 | 改什么 |
|---|---|
| **Cover 登岛** | 天空渐变换成雾蓝→暖光地平线；四个海况卡换成玻璃卡（24 圆角、无黑边）；主按钮改成暖黄→暖橘渐变胶囊 + 柔和发光 |
| **Home 海岸** | 像素岛保持，**罩 30% 海雾**并降饱和；岛后面加 1 个呼吸光晕；今日海况/今日故事换成玻璃卡；底部导航毛玻璃 |
| **StoryFeed 篝火** | 去掉 2vp 墨线 → 玻璃悬浮卡 + 极淡阴影；左侧 4vp 像素色块改为**圆角 6 的柔色条**；呼吸光晕放在列表顶部 |
| **StoryDetail** | 三幕改为「信笺」式玻璃卡，编号方块改成圆形小徽章；底部互动栏毛玻璃 |
| **Glimmer 拾贝** | 便签卡去黑框，改 4 种暮色玻璃底色（杏/雾蓝/松绿/暖沙），圆角 24 |
| **Cove 避风湾** | 背景改深海星夜（#0B1533→#22335C）+ 静态星点；方块阵列换成**柔光呼吸圆环**；节律切换改毛玻璃胶囊 |
| **Keeper 守岛人** | 气泡改玻璃（守岛人暖白 60%、用户品牌蓝 55%），去黑边；三种模式改毛玻璃胶囊 |
| **StoryCompose** | 输入区改玻璃信笺，计数改成柔和小字 |
| **导航/页头** | 统一毛玻璃 + 高光描边，去掉墨线 |

---

## 6. 风险与取舍

1. **backdropBlur 性能**：列表页若每张卡都 blur 会掉帧。方案：blur 仅用于导航、页头、首屏主卡，列表卡用半透明 + 淡阴影模拟。
2. **昼夜**：建议做一套 `AppStorage('themeMode')`，默认按时间（19:00–06:00 夜间）。若你只想先做浅色，我就先只做 Day，Night 预留结构。
3. **像素岛与新 UI 的冲突**：岛保留像素画（插画语言），UI 走玻璃（界面语言），靠「雾 + 降饱和」融合。若你觉得违和，备选是岛改成柔光剪影（不画细节，只留轮廓 + 灯光），更接近《光·遇》。
4. **像素字体去留**：正文改系统字体后，像素字只留字标。若你希望整体仍带一点像素味，我可以把字号/字距保持像素节奏。

---

## 7. 验收标准

- 全站 0 处 `#FFFFFF` 大面积底、0 处纯黑描边。
- 卡片圆角 24、玻璃或半透明、阴影为 0.04 级淡影。
- 首页与避风湾的呼吸光晕肉眼可见、周期 4s、不卡顿。
- 夜间模式下文本对比度 ≥ 4.5:1。

---

## 8. 场景图体系（v3.2）

负责人在审稿后追加两条：**「排版人机味太重」**、**「一直只有一张岛图」**。因此：

### 8.1 一模块一场景

三张参考图处理后放在 `app-harmony/entry/src/main/resources/rawfile/img/`（合计 588 KB）：

| 文件 | 内容 | 用于 |
|---|---|---|
| `night_tower.jpg` | 星夜灯塔 | 守岛人 |
| `night_sky.jpg` | 星空（横幅） | 避风湾整屏底图 |
| `night_hero.jpg` | 灯塔高竖图 | 登岛页 / 首页图卡 |
| `day_island.jpg` | 白天树林岛 | 发表页 / 登岛页（日） |
| `day_creek.jpg` | 日间水岸 | 拾贝 |
| `dusk_hills.jpg` | 暮色山丘 | 篝火 |
| `dusk_trees.jpg` | 暮色树坡 | 故事详情 |

处理方式：裁掉原图的标题、定位图标与「豆包AI生成」水印，重采样到 1080–1280 宽，JPEG q78–80。

### 8.2 反「模板感」版式规则

1. **每页头图高度不同**：篝火 300 / 详情 340 / 拾贝 220 / 守岛人 280 / 发表 200 / 避风湾整屏。
2. 每页至少一处元素**压住头图下缘**（负 margin -14 ~ -18），形成层叠。
3. 不允许「一摞等宽等高的卡」：每页至少两种块尺寸（大卡 + 行卡 / 两栏瀑布流 / 横向滚动条 / 无卡纯文本段）。
4. 字号必须分层：标题 22–28、正文 15–16、辅助 10–12；像素字只用于计数、引语、数字。
5. 首页改为**刊头式**：大号时间 + 日期压在图左下，下面接「窄卡（74% 宽）+ 横向图卡 + 宽故事卡」，不再是三张同宽卡。
---

## 9. 页面转场与入场（v3.3）

原则：**每个页面来的方向不同，转场就不同**；不做弹跳、不做旋转，只做位移/缩放/淡入；时长 320–520ms，出场 220–300ms。

| 页面 | 进入（起始态） | 离开（结束态） | 意图 |
|---|---|---|---|
| Cover 登岛 | opacity 0，500ms | opacity 0，300ms | 雾散开 |
| Home 海岸 | opacity 0 + scale 1.02，420ms | opacity 0，240ms | 从雾里浮出 |
| StoryFeed 篝火 | translateY 48 + opacity 0，360ms | opacity 0 + translateY -12，260ms | 掀开一页 |
| StoryDetail 故事 | scale 1.05 + opacity 0，380ms | opacity 0 + scale 0.97，240ms | 放大阅读 |
| Glimmer 拾贝 | translateX 56 + opacity 0，340ms | opacity 0 + translateX -28，240ms | 潮水推上岸 |
| Cove 避风湾 | opacity 0 + scale 0.94，520ms | opacity 0 + scale 1.03，300ms | 潜入水下 |
| Keeper 守岛人 | translateY -40 + opacity 0，320ms | opacity 0，220ms | 灯从上照下 |
| StoryCompose 发表 | translateY 96 + opacity 0，380ms | opacity 0 + translateY 80，260ms | 抽出信纸 |

进入曲线统一 `Curve.FastOutSlowIn`，离开统一 `Curve.EaseIn`。

**入场错峰**：每页头图下方的内容在 `aboutToAppear` 后用 `animateTo(520ms)` 从 `opacity 0 / y+16` 归位；头图本身不参与（交给 pageTransition），避免两层动画打架。

## 10. 声音

自制的三段 20 秒循环环境音（`rawfile/amb/`，22.05kHz 单声道 WAV，共 2.5MB）：
`waves.wav` 礁石慢浪 / `rain.wav` 细雨敲窗 / `fire.wav` 篝火木柴。
播放器 `common/Ambient.ets`（AVPlayer 单例，切换自动释放上一条），UI 为 `components/AmbientBar.ets`，接在避风湾「自然声景」区块。

## 11. 设置

`components/SettingsSheet.ets`：改岛名（`POST /users/me`）+ 昼夜模式（跟随时间/晨雾/星夜）。
昼夜切换写入 `Prefs`（preferences），改完重启当前页让整棵树按新 token 重建。
---

## 12. 情绪基调（海况驱动）

`common/MoodTone.ets` + `components/MoodTint.ets`：今日海况决定整页的光，不动布局。

| 海况 | 叠加色 | 光晕 | 问候 |
|---|---|---|---|
| 晴朗微风 | 暖白 `rgba(255,214,150,0.10)` | 暖金、1.0 倍 | 今天的海面，看着还不错 |
| 海雾弥漫 | 雾蓝 `rgba(150,170,190,0.14)` | 暖金、1.0 倍 | 雾里看不清，也是一种海 |
| 暗流涌动 | 青 `rgba(30,70,90,0.16)` | 冷、0.82 倍 | 暗流里先别急着游，浮着就好 |
| 暴风骤雨 | 深蓝 `rgba(10,20,45,0.28)` | 冷、0.70 倍 | 风雨大的时候，不用硬撑 |

配套：
- **互动粒子** `components/SparkBurst.ets`：浪花（水色）/ 添柴（暖金）/ 木匣（琥珀）三种，620ms 散开后消失。
- **沉浸阅读**：详情页「沉浸」把 340 头图收成 128、收起标签条与互动条、上下各压一层暗角；再点「退出」还原。
---

## 13. 内容不再写死在前端

- **语录**：`app_quote` 表按场景存（cover 11 / home 13 / blank 11 / cove 9 / keeper 7，共 51 条），`GET /api/quotes?scene=&count=` 随机取；前端只在接口失败时用一句本地兜底。
- **留言**：`app_post_comment` 表，`POST/GET/DELETE /api/posts/{id}/comments`，平铺、不盖楼、不点赞，敏感词拦。
- **账号**：`app_user_credential` 存 PBKDF2 加盐密码；`app_user` 只放公开资料。游客仍可直接进。
原则：**句子、提示语、别人的回应都从库里来**，页面只负责排版与状态。

---

## 14. 导航定稿（2026-11-16）

- 取消右下悬浮光球（NavOrb 已删除）。
- 改用**贴底整条毛玻璃导航 BottomBar**：4 项（海岸 / 篝火 / 海湾 / 我的岛），靠底边、不悬浮、不居中胶囊；当前项只有 3px 圆点。
- 沉浸页（详情 / 避风湾）不放导航，保留返回。
