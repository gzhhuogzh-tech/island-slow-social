# Island Web 端 · 鸿蒙 App 端文案/结构/动效参考规格

> 来源：`app-harmony/entry/src/main/ets/` 源码原文抄录（只读提取，未改任何代码）。路径前缀 `app-harmony/entry/src/main/ets/`，下文只写 `pages/XX.ets`、`common/XX.ets`。
> 用途：Web 端（见 `web-dev-plan.md`）视觉与文案对齐。全角符号、空格、省略号均按源码保留；接口只抄约定，不重复契约全文。

## 1. 三幕式故事各幕名称

| 字段 | 编号 | 幕标题 | 出处 |
|---|---|---|---|
| `stageReef` | `01` | 暗礁时刻 | StoryDetail.ets:349 |
| `stageAnchor` | `02` | 松开船锚 | StoryDetail.ets:350 |
| `stageCoast` | `03` | 如今海岸 | StoryDetail.ets:351 |

- 三幕区小标题：`三 幕`（原文含中间空格，GlassLabel，pages/StoryDetail.ets:599）。
- 写故事页同款：头图副标题 `暗礁时刻 · 松开船锚 · 如今海岸`；三幕输入区标题 `01/02/03` 同上，占位分别为 `那时发生了什么？`、`后来你怎么松了一点？`、`现在回头看，是什么样子？`（StoryCompose.ets:146,196-198）。
- 漂流瓶（`postType=2`）没有三幕：只渲染 `content` 一整段纯文本，无 01/02/03 时间线（StoryDetail.ets:338-346）。

## 2. 三种互动（故事详情底栏）

| 互动 | type | 界面显示名 | 字形图标 | 计数 | 粒子颜色 |
|---|---|---|---|---|---|
| 浪花 | 1 | 激起浪花 | `〜` | `waveCount` | `rgba(191,220,211,0.92)` |
| 添柴 | 2 | 为 TA 添柴 | `火` | `fireCount` | `rgba(255,217,138,0.95)` |
| 木匣 | 3 | 收进木匣 | `匣` | 无（count=-1 不渲染） | `rgba(224,164,106,0.92)` |

- 源码注释原样：`TYPE_WAVE: number = 1; // 激起浪花`、`TYPE_FIRE: number = 2; // 为 TA 添柴`、`TYPE_BOX: number = 3; // 收进木匣`（StoryDetail.ets:15-17）。
- 点击成功反馈：无 toast。三件事同时发生——字形/计数由 `textTertiary` 变 `accent`、显示名由 `textSecondary` 变 `textPrimary`（选中态）、计数用接口返回 `res.count` 替换（仅浪花/添柴）、对应 SparkBurst 爆一次；再点一次为取消（REMOVE 请求，不引爆）。
- 粒子实现：8 个方块，边长 5/4vp 交替、圆角 1vp；从中心半径 6→54、透明度 1→0、620ms `Curve.EaseOut`；容器 88×88，`hitTestBehavior(None)`；三组分别落在互动条上 x=-72/0/+72 处。
- 未登录/失败：木匣点击先拦——弹 LoginPrompt，reason `登录后才能收进木匣`；其他错误 toast `ApiClient.describeError(err)`；请求中 `busyType≠0` 忽略连点。
- 自己的故事不显示互动条，只留一行：`这是你自己的故事，别人的浪花会出现在回声里。`（StoryDetail.ets:475）

## 3. 守岛人（Keeper）

- 头图：标题 `守岛人`、副标题 `岛上一直有人醒着`（heroHeight 280，返回 `‹`，Keeper.ets:200-207）。
- 状态玻璃条：正常 `在壁炉边`（品牌色圆点）；熔断 `先把电话留给你`（danger 色圆点）；对话中右侧玻璃胶囊 `换一种方式`（点后清空会话回到模式选择）。
- 模式选择：大字 `今晚想怎么待着？`，副句 `不用解释太多。选一个，就有人在。`；三种模式为玻璃胶囊；胶囊下方用 15/25 纯文本段落展示当前模式的说明（默认 `hug_only`）。

| code | 界面名称 | 一句话说明（原文） |
|---|---|---|
| `hug_only` | 只要一个拥抱 | 不用解释，先靠一会儿。 |
| `sort_out` | 一起理一理 | 把缠在一起的线，慢慢摊开。 |
| `read_story` | 读一段故事 | 岛上有人经历过类似的浪。 |

- 开场白（本地兜底 `greeting()`，按模式）：
  - hug_only：`岛上风小了一些。今晚想说话，还是想安静坐一会儿？`
  - sort_out：`不用急着说清楚。想到哪儿说到哪儿，我跟着你。`
  - read_story：`有一篇故事，写过很像的夜晚。要不要我读一段给你听？`
- 输入与状态文案：占位 `写点什么…`；发送按钮 `寄出`（发送中 `…`）；等待行 `守岛人正在写字…`；选择中 `正在点灯…`；常驻提示 `选哪种都可以，随时能换。`；创建会话失败 `岛上这会儿有点远，等会儿再试。`
- 熔断（`reply.blocked === true`）：锁输入（`send()` 直接 return），状态条换 `先把电话留给你`，输入栏整块换成热线卡（accentSoft 底、24 圆角、18 内边距），原文：
  - `先不聊了。把电话放在这里。`
  - 热线名（默认 `全国统一心理援助热线`）／热线号（默认 `12356`，像素字 30、letterSpacing 2）
  - `{serviceHours} · 会有人接`（默认 `7×24小时`）
  - `打不打电话都可以。我在这儿。`
- 选择页常驻热线大卡（GlassCard）：`如果此刻特别难` / 热线名 / 热线号 / `{hours} · 有人在` / `打不打电话都可以。我在这儿。`
- 热线数据：`GET /api/safety/hotlines` 取 `list[0]`（name/phone/serviceHours，serviceHours 缺省 `7×24小时`）；熔断响应里的 `reply.hotline` 优先覆盖；接口不通保留内置 12356 兜底。
- 气泡：守岛人 `role=2` 冷调玻璃（Theme.glass + 1vp 描边 + 20 圆角 + 78% 最大宽 + 15/23 字）；用户 `role=1` 暖光 `rgba(224,164,106,0.22)`。两者均带 20 模糊、offsetY 6 的淡阴影。

## 4. 故事流（篝火）

- 头图标题 `篝火`、副标题 `夜里的话，慢慢说`（heroHeight 300，返回 `‹`）。
- 标签筛选条：`全部` + `GET /api/tags` 前 12 个标签（`[全部].concat(list.slice(0, 12))`）；胶囊条高 52、负 margin -18 压住头图下缘；选中胶囊 → accentSoft 底 + accent 字 + 暖描边。
- 计数与入口：`今晚 N 段话`（N=已加载条数，非总数）+ 右侧按钮 `＋ 写一篇`。
- 加载更多：**没有按钮**，`onReachEnd` 触底自动请求；列表底部一行三态小字：`正在往下捞…` / `往下还有` / `浪把剩下的故事带走了`。
- 空态/加载/失败（hintText）：
  - loading：`正在把海面上的故事捞上来…`
  - error：`海面信号不太好，等会儿再试` + 按钮 `再试一次`
  - empty 且 `activeTagId=0`：`篝火还空着。第一段话，可以从你开始。` + 主按钮 `去写一段`
  - empty 且有标签：`这片标签下还没有故事，换个方向看看。`（无按钮）
- toast：已有数据时刷新失败 `海面信号不太好，先看这些`；打开详情失败 `这篇故事暂时打不开`；进写作失败 `先歇一会儿，等会儿再写`。
- 卡片（ListCard 固定顺序：badge → 标题 17/24 → 摘要 13/20 → 元信息 12 → 标签 11 → aux 12；不改 blur，内边距 20、圆角 24）：

| 差异项 | 故事 `postType=1` | 漂流瓶 `postType=2` |
|---|---|---|
| badge | `No.01`（首张 accent 高亮，不足两位补 0） | 同左 |
| 标题 | `title`，空则 `未命名的故事` | 无标题：取 `excerpt` 前 22 字 + `…`（≤22 字则全取） |
| 摘要 | `excerpt` | 强制空（不在卡片重复正文） |
| 元信息 | `{authorAlias} · 三幕` | `{authorAlias} · 漂流瓶` |
| aux | `浪 {wave}     柴 {fire}`（中间 5 空格） | 同左 |

- 作者兜底：`一位岛民`；标签取 `item.tags[].name`。
- 写故事（StoryCompose）：头图 `说一件真事` / `暗礁时刻 · 松开船锚 · 如今海岸`（heroHeight 200）；匿名条 `匿名发表` + `只显示「一位岛民」`（默认开）；引导 `三段就好，不用写全。标题和三幕都填上，就可以放上篝火。`；标题占位 `给它一句名字`；引语标签 `留一句话（可以不写）`、占位 `不超过 45 字，会放在故事末尾` + `NN / 45`；标签区 `带几个标签（最多 3 个）`，超限 toast `最多带三个标签上岛`；必填空提示 `这一格还空着，慢慢补。`；缺项提交 toast `还有几格空着，不着急，慢慢补。`；提交按钮 `放到篝火边` / `正在放上去…`；成功 `已经放上篝火了，岛上会先看一遍。`（status=1）或 `已经放上篝火了。`

## 5. 故事详情

- 页头：SceneHero 头图 340（沉浸阅读时降到 128），压图标题=故事标题；加载中标题 `正在靠岸`、失败 `未命名的故事`；副标题按类型写死 `漂流瓶 · 一位岛民` / `三幕 · 匿名岛民`。返回按钮为 `‹`。
- 右上两个玻璃胶囊：`沉浸` ⇄ `退出`（切换沉浸阅读）；`举报`（仅非沉浸显示）。
- 三幕前引子：细线 + 玻璃小标题 `三 幕`；正文下缘标签条（负 margin -15）：故事标签 + `漂流瓶` / `三幕`。
- 引语块：标签 `留 在 这 里 的 一 句 话`；引语用像素字 19/33、accent 色，上方 1vp 分隔线（全页唯一「跳出来」的元素）。
- 落款：`写于 {作者}`；作者行匿名时 `一位匿名岛民`。
- 留言区：标题 `留言` + ` · {条数}`；空态 `Copy.get('empty.comments', '还没有人说话。说一句也可以。')`；输入框占位 `说一句，不盖楼`；发送按钮 `说`（发送中 `…`）。时间显示 `createdAt.substring(5, 16).replace('T', ' ')` → `MM-DD HH:mm`，9.5 号字。
- 删除自己的留言：`isMine` 时行内显示文字 `删除`，点击 **直接 DELETE，无二次确认弹层、无确认文案**（Web 若要补确认层，源码无原文可抄）；删除失败 toast `海面信号不太好`。留言发送失败 `这句没送到，等会儿再试`；未登录发留言弹 LoginPrompt，reason `登录后才能留言`。
- 举报弹层（底部玻璃浮层，标题 17，圆角 32 上缘，24 blur）：标题 `把这件事告诉岛上`、右上 `收起`、副句 `不会告诉别人是你说的。`；原因列表（`Copy.get('report.'+code, label)`，后端可覆盖，兜底如下）：

| code | 兜底文案 |
|---|---|
| `harassment` | 言语里带着攻击 |
| `privacy` | 写了别人的私事 |
| `spam` | 像是广告或引流 |
| `self_harm` | 让人担心 TA 的安危 |
| `other` | 其他不舒服的地方 |

- 举报提交成功（无二次弹窗）：`已经告诉岛上了，会有人来看。`（toast 2400ms）；失败 `海面信号不太好，等会儿再试`。
- 加载/失败态：loading `正在打开这一页…`；error `海面信号不太好，等会儿再试` + 按钮 `再试一次`。

## 6. 首页/海岸（Home）

- 整屏头图 500（`home.day`/`home.night`），顶部字标 `ISLAND`（15 号、letterSpacing 9）+ 右侧 `···`（设置）。
- 大号时间：`HH:mm`（补零，66 号 Light、letterSpacing -1、白色 96%）；日期：`M月D日 · 周X`（12 号、letterSpacing 1、白色 62%），周数组 `['日','一','二','三','四','五','六']`。
- 问候语：初始兜底 `今天的海面，看着还不错。`；取 `Copy.greeting(MoodTone.code, hour)`，顺序为 `greeting.{moodCode}` → `greeting.night`（22–5 点）→ `greeting.morning`（<11 点）→ `greeting.day`；接口失败用 `MoodTone.greeting(hour)` 本地兜底：
  - storm `风雨大的时候，不用硬撑。`；undercurrent `暗流里先别急着游，浮着就好。`；sea_fog `雾里看不清，也是一种海。`
  - 22–5 点 `夜里的海，比白天安静。`；<11 点 `早上的风，还带着凉。`；其余 `今天的海面，看着还不错。`
- 今日海况卡：小标 `今日海况`（11/letterSpacing 2）+ 7px 圆点 + 海况名（20 Medium）+ 右侧 `重选`（accent，跳 MoodPick）。海况名兜底：`sunny_breeze` 晴朗微风 / `sea_fog` 海雾弥漫 / `undercurrent` 暗流涌动 / 其余 暴风骤雨。
- 去处（横向图卡 170×126，圆角 24，图上压 label 14 + caption 10）：篝火 `夜里的话，慢慢说`；守岛人 `岛上一直有人`；拾贝 `捡回来的都收着`。（「去别处看看」只有这 3 张；避风湾入口在下方岛屿地图）
- 岛屿地图（标题 `岛屿地图` + 副 `所有岛都在这里`，2 列、图 124 高、圆角 20）：灯塔来信 `写给未来的自己`；同频海湾 `不说话，也知道彼此在`；笔友信箱 `一天一封，明早送到`；拾贝集 `捡回来的都收着`；避风湾 `风大的时候先收帆`；回声 `有人回应过你`。
- 今日一篇：标题 `岛上有人写下` + 右侧 `全部`；有数据用 ListCard（badge `今日一篇`，aux `浪花 · N    添柴 · N`）；空态玻璃卡 `岛上还没有人被写下来` / `去篝火边坐一会儿，或者先写一句。`。
- 底部留白语录：兜底 `不必时刻破浪，岛永远为你留着浅滩。`（`GET /api/quotes?scene=home&count=1` 覆盖）。
- 首屏（Cover，Web 首页可参考其自我介绍文案）：
  - `ISLAND` 字标；大标题 `把心事，` / `留在岛上`；右栏 `嗨，你来了` / `这是一座不催你的岛` / `先安顿自己，再看别人的故事。` / `记录今日海况、拾贝、篝火与守岛人；也可以只是坐着，什么都不做。`
  - 两个描边按钮 `登录 / 注册`、`先创建一座岛`；底部小字 `点画面任意位置开始`；中间人物图 `img/portrait-lineart.png`。
- 回声（Notifications）：页头 `回声` + 右侧 `全部已读`；空态 `还没有回声。` / `先去岛上坐坐，故事会慢慢回来的。`；失败 `海面信号不太好，等会儿再试` + `再试一次`；卡片 badge `已读`/`未读`，meta 时间 `MM-DD HH:mm`。类型文案：`wave` 有人在你的故事里激起一朵浪花；`fire` 有人为你的故事添了一把柴；`collect` 有人把你的故事收进了木匣；`review_pass` 你的故事通过了，已经出现在篝火旁；`letter_arrived` 灯塔亮了一封信，是写给现在的你的；其余 你的故事被留下了，也许该换个说法。

## 7. 选海况（MoodPick）

- 页头左侧返回 `‹`，右侧昼夜小字 `星夜` / `晨雾`；大标题两行 `今天，海面` / `看起来怎么样？`（30 Medium），副句 `不用急着回答，选一个像的就好`。
- 四个海况（默认选中 index=1 海雾弥漫）：

| moodCode | 界面名称 | 一句话描述（原文） |
|---|---|---|
| `sunny_breeze` | 晴朗微风 | 心绪平和，适合记一笔微光 |
| `sea_fog` | 海雾弥漫 | 有点内耗，看看别人的故事 |
| `undercurrent` | 暗流涌动 | 紧绷着，做一次五感着陆 |
| `storm` | 暴风骤雨 | 先别撑了，直接去避风湾 |

- 选中反馈：卡片切到 `strong` 玻璃、左侧圆点由 `rgba(247,245,240,0.4)` 变 `accent`、名称由 `textOnImageSoft` 变 `textOnImage`、右侧出现 `●`（accent）。无 toast。
- 底部主按钮 `就这样开始`；写入中 `正在靠岸…`（不可点）。点击流程：无 token 先 `Session.guestEntry(4500)` → `POST /api/moods`（intensity 固定 50、note 空）→ `router.replaceUrl` 回 Home；写失败也放行。

## 8. 动效参数

`common/Motion.ets` 全部常量（原样，单位 ms/倍率）：

| 常量 | 值 | 用途 |
|---|---|---|
| `pressIn()` | `90` | 按下去那一下 |
| `pressOut()` | `180` | 抬起来，带回弹感 |
| `pageEnter()` | `520` | 页面进场，整屏一次 |
| `expand()` | `350` | 展开/收起 |
| `sheet()` | `300` | 底部弹层进出 |
| `stagger()` | `70` | 列表依次入场错开 |
| `breath()` | `4000` | 常驻呼吸 |
| `scalePress()` | `0.97` | 按钮按下缩放 |
| `scalePressSoft()` | `0.985` | 卡片按下缩放 |
| `curveEnter()` | `Curve.FastOutSlowIn` | 进场曲线 |
| `curveExpand()` | `Curve.EaseInOut` | 展开曲线 |
| `curvePress()` | `Curve.Friction` | 按压曲线 |

页面转场（各页 `pageTransition()`，Enter 曲线均 `FastOutSlowIn`、Exit 均 `EaseIn`，Exit 都淡出 0）：

| 页面 | Enter | Exit | 位移/缩放 |
|---|---|---|---|
| Cover | 520 | 300 | pageTransition 仅 opacity；内容 y14→0 由入场动画 720、延迟 60 完成 |
| MoodPick | 480 | 280 | 淡入；内容 y16→0（640） |
| StoryFeed | 360 | 260 | Enter y48；Exit y-12 |
| StoryDetail | 380 | 240 | Enter scale1.05；Exit scale0.97 |
| Keeper | 320 | 220 | Enter y-40（从上落下） |
| StoryCompose | 380 | 260 | Enter y96；Exit y80 |
| Notifications | 340 | 240 | Enter x-56 |

- 其他页面级数值：首屏/列表 `appear` 520 + 各块 `stagger` 70 依次浮现（Home 问候/海况/去处/地图/故事/语录）；StoryFeed 首卡 60ms 后 320ms scale 0.99→1；StoryDetail 三幕圆点 420ms 在 360/540/720 依次点亮；沉浸切换 320；SceneHero/SceneTile `sharedTransition` 420 `FastOutSlowIn` + Exchange；SparkBurst 620 `EaseOut`。

## 9. 组件尺寸（Theme.ets token）

- 圆角：`radiusCard` 24、`radiusSheet` 32、`radiusInput` 16、`radiusPill` 999、`radiusNote` 20、`radiusBubble` 20、`radiusBubbleTail` 6、`radiusTag` 12；旧像素 API `outline()=0`、`shadowStep()=0`、`px()=4`（v3 不再用描边）。
- 间距：`space1` 4、`space2` 8、`space3` 12、`space4` 16、`space5` 24、`space6` 32。
- 字号/行高：标题 28/36、区块 20/28、正文 16/24、小字 13/20、说明 12/18、故事正文 16/28、`trackingWide` 1、`trackingWordmark` 4。
- 字体：正文 `HarmonyOS Sans`（fontBody）；品牌/数字 `FusionPixel`（fontDisplay，只给 `ISLAND` 字标与数字强调）。
- 阴影：`shadowRadius` 32 / `shadowOffsetY` 8；浮层 40/12；颜色日 `rgba(0,0,0,0.04)`、夜 `rgba(0,0,0,0.28)`。
- 昼夜：19:00–06:00 为夜；`Prefs.themeMode` 1 强制日、2 强制夜、0 跟时间（Theme.init）。
- 组件尺寸速记：GlassButton 高 48（small 38，圆角 999，主按钮暖黄渐变 `#FFE9B8→#F0C070`、深色字 `#4A3A30`）；GlassPill 高 34（small 28）；GlassCard 内边距 20、圆角 24、1vp 淡描边、blur 仅导航/页头/首屏主卡/守岛人卡；SceneTile 170×126（默认 156×112）；头图高度 Home 500 / StoryFeed 300 / StoryDetail 340（沉浸 128）/ Keeper 280 / StoryCompose 200；ListCard 大图 150 高、内边距 20。

## 10. 场景图映射（ImageCatalog scene → 图）

机制：`GET /api/images` 返回 `items[{key,scene,url,title}]`，`scene → ApiClient.absoluteUrl(url)` 存内存；页面 `pick(scene, 本地兜底, imageTick)`，取不到用 `$rawfile` 兜底；接口失败静默，断网也能看。

| 模块/页面 | scene key（夜/日） | 本地 fallback |
|---|---|---|
| Home 头图 | `home.day` / `home.night` | `img/day_island.jpg` / `img/night_tower.jpg` |
| Home 去处·篝火 | `feed` | `img/dusk_hills.jpg` |
| Home 去处·守岛人 | `keeper` | `img/night_hero.jpg` |
| Home 去处·拾贝 | `glimmer` | `img/day_creek.jpg` |
| Home 岛屿地图·灯塔来信 | `cover.day` / `cover.night` | `img/night_hero.jpg` |
| Home 岛屿地图·同频海湾/避风湾 | `cove` | `img/night_sky.jpg` |
| Home 岛屿地图·笔友信箱 | `keeper` | `img/night_hero.jpg` |
| Home 岛屿地图·回声 | `feed` | `img/dusk_hills.jpg` |
| 故事流 StoryFeed | `feed` | `img/dusk_hills.jpg` |
| 守岛人 Keeper | `keeper` | `img/night_tower.jpg` |
| 拾贝集 Glimmer | `glimmer` | `img/day_creek.jpg` |
| 灯塔来信 Lighthouse | `cover.night` | `img/night_tower.jpg` |
| 笔友信箱 PenPal | `keeper` | `img/night_hero.jpg` |
| 故事详情 StoryDetail | **无 scene key**，硬编码 | `img/dusk_trees.jpg` |
| 写故事 StoryCompose | **无 scene key**，硬编码 | `img/day_island.jpg` |
| 选海况 MoodPick | 无 ImageCatalog，按昼夜直取 | `img/night_hero.jpg` / `img/day_island.jpg` |
| 首屏 Cover | 无场景图（深色渐变 + 星野） | `img/portrait-lineart.png` |
| 回声 Notifications | 无场景图（渐变 + 星野/雾层） | — |

注：Web 若要兼容后端 scene 表，`home.night`、`feed`、`keeper` 是确定存在的 key；源码里没有 `story` 这个 key，故事详情目前是写死 `dusk_trees.jpg`。

## 11. ApiClient 值得 Web 端照抄的约定

- 地址：`Config.BASE_CANDIDATES = ['http://10.0.2.2:8080', 'http://192.168.68.215:8080', 'http://127.0.0.1:8080']`（模拟器 / 局域网 / 本机），依次探测 `GET /api/health`，命中即缓存 `resolvedBase`；探测全失败后 8 秒内，后续调用不再等待、直接抛 `后端不可达`，避免每页等满超时；`CONNECT_TIMEOUT` 与 `READ_TIMEOUT` 均 4000。
- 拼地址：`absoluteUrl(path)`——`path.startsWith('http')` 原样返回，否则 `resolvedBase + path`；图片 URL 也走它。
- 统一解包：响应包 `{code, message, data}`；`code === 0` 返回 `data`；非 0 抛 `ApiError(code, httpStatus, message)`，message 为空时用 `请求未成功`；`40101` 先 `TokenStore.clear()` 再抛。
- 错误翻译 `describeError`：`40101` 登录已失效，重新登录一次 / `40301` 登录后才能继续 / `40401` 没有找到它 / `42901` 有点频繁，慢一点 / `40001` 用后端 message / 其余及网络错误 海面信号不太好，等会儿再试。
- 鉴权头：有 token 才加 `Authorization: Bearer <token>`；`Content-Type: application/json; charset=utf-8`。PATCH 不可用（HarmonyOS 限制），编辑/更新类接口服务端同时开 POST，客户端统一 POST。
- `clientUuid`：32 位 `[0-9a-f]` 随机串（`newClientUuid()`），所有写接口幂等——moods、glimmers、posts、comments、keeper messages、selfcare start、pen letters；`POST /api/reports` 不带。
- 游客登录：`POST /api/auth/guest`，请求体 `GuestLoginReq` 的 `nickname` 可选——只有 `nickname.length > 0` 才塞字段，`Session.guestEntry` 直接 `guestLogin('')`；响应 `{registered, token, expiresAt, user{id,userNo,nickname,bio}}`。MoodPick 里游客入口超时 4500ms，失败也放行。
- 分页：游标分页 `?limit=` 必带，`cursor > 0` 才加 `&cursor=`，`tagId > 0` 才加 `&tagId=`；`feed(0,10,0)`、comments `cursor=0&limit=50`、notifications `limit=40`、moods `limit=1`。
- 日期：客户端发送 `new Date().toISOString()`（`nowIso()`，ISO 8601 UTC）；界面展示 `createdAt.substring(5, 16).replace('T', ' ')` → `MM-DD HH:mm`。
- 其他约定：`PUT/DELETE /api/posts/{id}/interactions/{type}` 的 type 为 1/2/3；`DELETE /api/posts/{id}/comments/{id}` 删留言；文案与场景图都有本地兜底（Copy.get(key, fallback)、ImageCatalog.pick），接口失败界面不空。
