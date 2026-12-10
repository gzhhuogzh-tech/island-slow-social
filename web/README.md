# 岛屿 Island · Web 端

> 情绪生活慢社区的 Web 端。夜色玻璃做底，海面是会呼吸的活背景，终端与编辑式排版做秩序。
> 后端复用现成 Spring Boot 服务（`../backend`），本目录不写任何后端业务。

## 跑起来

前置：后端在 `http://127.0.0.1:8080` 起来（`GET /api/health` 看到 `"status":"UP"`），MySQL 已导入数据。

```bash
cd D:\island\web
npm install          # 首次
npm run dev          # http://localhost:5173
```

跨域走 Vite 代理（`vite.config.ts` 里 `/api` → `127.0.0.1:8080`），**不改后端 CORS**。
如需换后端地址，只改这一处代理目标即可。

```bash
npm run typecheck    # tsc --noEmit
npm run build        # 类型检查 + 产物构建
npm run shot         # 用本机 Edge 无头截图到 .shots/（视觉验收）
npm run e2e          # 真点一遍：封面进入/选海况/卡组翻卡/互动/留言/举报/守岛人对话
npm run features     # 三期全链路：发表故事→我的岛→拾贝→搜索→避风湾→海湾→注册→灯塔→笔友
npm run music        # 封面游客模式 / 首页四个地方 / 岛上电台（播放、暂停、音量、跟随页面）
npm run admin        # 后台登录 → 守岛人接线台 → 回复用户；关注/私聊/月度来信/分享卡
npm run ux           # 个人中心 / 找岛民 / 留言回复 / 顶栏用户菜单与退出登录
npm run moderation   # 关注动态 + 内容审核（待审通过）+ 举报台账处理
npm run media        # 头像上传 / 相册上传删除 / 两级隐私 / 全站头像
npm run nav          # 站内转场检查（不刷新页面地走一圈）
npm run deck         # 卡组滚动各进度截图
npm run moods        # 四种海况的天气截图
```

## 视觉预览（2026-11-18 本机验收截图）

截图存在 `../materials/docs/design/web/`（由 `npm run shot` / `npm run features` 产出后转存）。

| 页面 | 预览 |
|---|---|
| 封面 · 引导页（游客模式 / 登录） | ![](../materials/docs/design/web/welcome-night.jpg) |
| 首页 · 星夜 | ![](../materials/docs/design/web/home-night.jpg) |
| 首页 · 晨雾 | ![](../materials/docs/design/web/home-day.jpg) |
| 首页 · 晴朗微风（风带与飞絮） | ![](../materials/docs/design/web/home-sunny.jpg) |
| 首页 · 岛上的四个地方（2×2 大卡） | ![](../materials/docs/design/web/home-places.jpg) |
| 岛上电台（黑胶 + 频谱 + 跟随页面） | ![](../materials/docs/design/web/music-panel.jpg) |
| 首页 · 岛屿地图（10 个去处） | ![](../materials/docs/design/web/home-map.jpg) |
| 顶栏 · 用户菜单（个人中心/私信/找岛民/退出） | ![](../materials/docs/design/web/user-menu.jpg) |
| 我的岛 · 头像与相册入口 | ![](../materials/docs/design/web/mine-media.jpg) |
| 隐私设置（公开 / 仅自己） | ![](../materials/docs/design/web/privacy-sheet.jpg) |
| 资料页 · 相册（公开） | ![](../materials/docs/design/web/profile-album.jpg) |
| 资料页 · 隐藏后（只留故事与私信） | ![](../materials/docs/design/web/profile-hidden.jpg) |
| 头像出现在故事作者/留言/私信里 | ![](../materials/docs/design/web/story-avatars.jpg) |
| 个人中心（岛号可复制 / 关注列表 / 快捷入口） | ![](../materials/docs/design/web/mine-center.jpg) |
| 找岛民（岛号或昵称） | ![](../materials/docs/design/web/people.jpg) |
| 留言回复（回复 @昵称） | ![](../materials/docs/design/web/comment-reply.jpg) |
| 后台 · 登录 | ![](../materials/docs/design/web/admin-login.jpg) |
| 后台 · 内容审核（待审 / 通过 / 驳回） | ![](../materials/docs/design/web/admin-posts.jpg) |
| 后台 · 举报台账 | ![](../materials/docs/design/web/admin-reports.jpg) |
| 篝火 · 新演示文案（8 篇三幕优先） | ![](../materials/docs/design/web/feed-new-copy.jpg) |
| 首页 · 新文案与海况 | ![](../materials/docs/design/web/home-new-copy.jpg) |
| 篝火 · 关注动态 | ![](../materials/docs/design/web/feed-following.jpg) |
| 后台 · 守岛人接线台（真人回复） | ![](../materials/docs/design/web/admin-console.jpg) |
| 岛民资料 / 关注 | ![](../materials/docs/design/web/profile.jpg) |
| 私信 | ![](../materials/docs/design/web/messages.jpg) |
| 月度来信 | ![](../materials/docs/design/web/monthly.jpg) |
| 守岛人 · 真人接待 | ![](../materials/docs/design/web/keeper-human.jpg) |
| 分享卡（1080×1350） | ![](../materials/docs/design/web/share-card.jpg) |
| 写一段（三幕信笺） | ![](../materials/docs/design/web/compose.jpg) |
| 我的岛（故事/木匣/拾贝） | ![](../materials/docs/design/web/mine.jpg) |
| 拾贝（胶囊 + 便签墙） | ![](../materials/docs/design/web/glimmer.jpg) |
| 发现（搜索） | ![](../materials/docs/design/web/discover.jpg) |
| 避风湾（呼吸舞台） | ![](../materials/docs/design/web/cove.jpg) |
| 同频海湾（光点） | ![](../materials/docs/design/web/bay.jpg) |
| 灯塔来信（倒计时） | ![](../materials/docs/design/web/lighthouse.jpg) |
| 笔友信箱（慢信） | ![](../materials/docs/design/web/penpal.jpg) |
| 篝火 · 卡组滚动（叠卡 + 倒扣的旧卡） | ![](../materials/docs/design/web/deck-night.jpg) |
| 篝火故事流入口 | ![](../materials/docs/design/web/feed-night.jpg) |
| 故事详情（三幕） | ![](../materials/docs/design/web/story-night.jpg) |
| 守岛人对话 | ![](../materials/docs/design/web/keeper-chat.jpg) |
| 沉浸阅读 | ![](../materials/docs/design/web/immersive.jpg) |
| 举报浮层 | ![](../materials/docs/design/web/report-sheet.jpg) |
| 登录浮层（游客留言时自动出现） | ![](../materials/docs/design/web/login-sheet.jpg) |
| 首页 · 窄屏 | ![](../materials/docs/design/web/mobile-home.jpg) |
| 窄屏 · 岛上电台 | ![](../materials/docs/design/web/mobile-music.jpg) |
| 窄屏 · 写一段 | ![](../materials/docs/design/web/mobile-compose.jpg) |
| 窄屏 · 我的岛 | ![](../materials/docs/design/web/mobile-mine.jpg) |

## 页面

| 路由 | 页面 | 说明 |
|---|---|---|
| `/welcome` | 封面（Welcome） | 每个新会话的第一页：星野 + 人物线稿 + 大字标题；**游客模式**直接进站，登录/注册走浮层（不再点整页进入） |
| `/` | 海岸（Home） | 海水 Canvas + 终端逐行问候 + 选今日海况 + 守岛人角落玻璃卡 + 跑马灯 + **四个地方 2×2 大卡** + 今晚一篇 + **岛屿地图** |
| `/fire` | 篝火（Feed） | 全部/关注动态切换、标签筛选、**卡组滚动**（一张一张翻开，第 9 条起回列表）+ 触底加载 + 写一段入口 |
| `/fire/:id` | 故事详情（StoryDetail） | 三幕信笺、沉浸阅读、三种互动、留言、举报 |
| `/compose` `/compose/:id` | 写一段（Compose） | 三幕/漂流瓶、标签、金句、匿名；存草稿 / 提交 / 改驳回稿 |
| `/mine` | 我的岛 / 个人中心（Mine） | 换头像、编辑资料、隐私设置（公开/仅自己）、相册上传删除、岛号复制、私信/找岛民/月度入口、我的故事、木匣、拾贝、关注列表、退出登录 |
| `/glimmer` | 拾贝（Glimmer） | 快捷胶囊 + 自由书写；按日期分组的便签墙；可丢掉自己的贝壳 |
| `/discover` | 发现（Discover） | 搜索标题/正文/金句 + 顺标签走 |
| `/cove` | 避风湾（Cove） | 呼吸节律 + 五感着陆 + 三段自然声景；记录落库 |
| `/bay` | 同频海湾（Bay） | 挂灯、服务器同步呼吸、光点共在；离开即熄灭 |
| `/lighthouse` | 灯塔来信（Lighthouse） | 给未来的信：倒计时、到期拆信（需登录） |
| `/penpal` | 笔友信箱（PenPal） | 岛号递灯、接灯成笔友、一天一封慢信、微光（需登录） |
| `/keeper` | 守岛人（Keeper） | 三种聊法；**由管理员真人接待**（4 秒轮询回复，等接入提示），熔断热线保留 |
| `/u/:userNo` | 岛民资料（Profile） | 公开故事、关注/取消关注、发起私聊 |
| `/people` | 找岛民（People） | 按岛号或昵称找人：关注、私聊；资料页可递灯做笔友 |
| `/messages` | 私信（Messages） | 会话列表 + 对话；按岛号找人；需注册 |
| `/monthly` | 月度来信（Monthly） | 按月汇总故事/拾贝/海况的一封信，可往前翻月份 |
| `/admin/login` | 后台登录（AdminLogin） | 管理员独立账号，与普通用户 token 完全分开 |
| `/admin` | 守岛人接线台（AdminConsole） | 会话列表、用户状态、真人回复、结束会话；后台不渲染全站导航/天气/音乐 |
| `/admin/posts` | 内容审核（AdminPosts） | 待审/已发布/未通过/已下架列表，看全文后通过/驳回/下架 |
| `/admin/reports` | 举报台账（AdminReports） | 举报列表与详情，标记处理/驳回举报，内容类可直接下架结案 |
| `/echo` | 回声（Echo） | 谁给你的故事添了柴/通过/来信；按类型跳灯塔/笔友 |

导航：封面、首页与沉浸页（详情/写一段/避风湾/海湾/守岛人）不渲染贴底导航；其余页为**居中浮动药丸导航**（海岸 / 篝火 / 拾贝 / 我的岛）。回声与搜索在顶栏图标；守岛人/避风湾/灯塔/海湾/笔友从首页「岛屿地图 / 四个地方」进。

## 模块详解

路由/页面/组件/数据层/音乐接入/新增页面步骤：见 [WEB-STRUCTURE.md](../materials/docs/WEB-STRUCTURE.md)；后端模块见 [BACKEND-MODULES.md](../materials/docs/BACKEND-MODULES.md)。

## 目录

```
web/
├─ index.html / vite.config.ts / tsconfig.json
├─ public/
│  ├─ scenes/        场景图（部分来自作者照片素材，映射见 lib/scene.ts）
│  ├─ amb/           三段环境音循环（waves / rain / fire，拷自鸿蒙端 rawfile/amb）
│  ├─ fonts/         FusionPixel 子集（只含 ISLAND 与数字，1 KB）
│  └─ favicon.svg
├─ src/
│  ├─ main.tsx       入口：先定昼夜与海况再渲染，不用 StrictMode（避免开发期请求双调）
│  ├─ App.tsx        启动（游客登岛 + 取文案 + 封面门禁）、路由、转场方向、导航显隐、天气层
│  ├─ pages/         一屏一名：Welcome / Home / Feed / StoryDetail / Compose / Mine /
│  │                 Glimmer / Discover / Cove / Bay / Lighthouse / PenPal / Keeper / Echo
│  ├─ components/    SeaWaves / StarField / MoodWeather / StoryDeck / FourPlaces / IslandMap /
│  │                 MusicPlayer（岛上电台）/ ShareCard（分享卡）/ Marquee / Magnetic / Reveal / CursorGlow /
│  │                 ScrollProgress / TopBar / NavBar / PageHead / Tabs / LoginGate /
│  │                 SceneHero / MoodPicker / KeeperCard / Typewriter / Atmosphere /
│  │                 SparkBurst / Sheet / LoginSheet / Toast / Feedback / Wordmark / icons
│  ├─ lib/           api（接口全集）/ http（唯一网络出口）/ session（身份）/ copy（文案）/
│  │                 adminApi + adminSession（后台独立登录态）/
│  │                 moods + moodState（海况枚举与全站状态）/ capsules（拾贝胶囊）/
│  │                 tracks（曲目表 + 每页配乐映射）/ theme（昼夜）/
│  │                 scene（场景图）/ time / errors / hooks
│  └─ styles/        tokens（设计变量 + 字体）/ fonts / app（骨架与公共组件）/
│                    welcome / home / feed / deck / story / keeper / echo /
│                    compose / mine / glimmer / discover / cove / bay / lighthouse / penpal / music /
                    admin / profile / people / messages / monthly
└─ tools/            shoot / e2e / e2e2(features) / e2e3(admin) / e2e4(ux) / e2e5(moderation) / e2e6(media) / music-check / nav-check / deck / moods / fixtures
```

## 设计约定（详见 `../materials/docs/design/tokens-glass-v3.md` 与 `ADR-0009`）

- **字体**：中文大标题用霞鹜文楷（LXGW WenKai），正文/拉丁用 TikTok Sans，终端与编号用 IBM Plex Mono，英文衬线用手写/衬线点缀；像素字只给 `ISLAND` 字标与数字。
- **海况天气**：四种海况有各自的天气层（风 / 雾 / 暗流 / 暴雨），选中后全站生效并记住；同时驱动海面与整站光色。
- 夜色玻璃：卡片 `rgba(255,255,255,0.08)` + 1px 高光描边 + 极淡大模糊阴影；暖黄 `#FFD98A` 只给「该被看见的东西」。
- 昼夜：19:00–06:00 自动星夜，可手动切；`localStorage['island.themeMode']`。
- 动效只做呼吸 / 微浮 / 极慢漂移，只动 transform/opacity；`prefers-reduced-motion` 降级为静态海面与静态天气。
- 每页头图高度不同，至少一处元素压住头图下缘；列表卡不用 backdrop-blur（性能）。
- 交互层：卡组滚动 / 四个地方大卡 / 跑马灯 / 磁吸按钮 / 入场上浮 / 光标灯 / 阅读进度 / 岛上电台 / 分享卡 / 留言回复，动效可被 reduced-motion 关掉（音乐本身仍可播）。
- 账号：顶栏右侧有私信信封 + 用户菜单（个人中心/私信/月度/找岛民/退出登录）；个人中心里岛号一点即复制，发给别人就能被找到。
- **后台**：`/admin` 是独立值班室（三栏：会话｜对话｜用户状态），不渲染全站导航、天气、音乐；后台 token 与用户 token 完全分开。初始管理员见下节。
- **岛上电台**：右下角黑胶唱片，展开是播放器（唱臂、Web Audio 频谱、进度、音量、跟随页面、**11 首曲目列表**）。默认开启但等第一次点击才出声（浏览器策略）；每页一首，映射在 `lib/tracks.ts` 的 `PAGE_SOUNDS`；用户暂停后不会被强行恢复。
  音乐文件在 `public/music/`，源文件在项目根 `音乐/`（不进仓库）；**加歌三步**、损坏文件说明、逐页映射表见 [WEB-STRUCTURE.md](../materials/docs/WEB-STRUCTURE.md) §8。

## 后台（管理员）

```bash
# 首次启动后端会自动建管理员（库里没有任何管理员时）
# 默认：island / island-admin-2026  → 打开 http://localhost:5173/admin/login
# 生产环境务必用环境变量覆盖：APP_ADMIN_USERNAME / APP_ADMIN_PASSWORD / APP_ADMIN_DISPLAY_NAME
```

- 后台能力：守岛人接线台（守岛人改由真人回复，可在右栏看用户今日海况与最近拾贝）、结束会话。
- 管理员账号在独立表 `admin_account`，不占用普通用户；用户 token 访问 `/api/admin/**` 一律 40101。
- 清理联调数据：`materials/scripts/clean-test-data.sql`（可重复执行，仅限本机开发库）。

## 接口与身份

- 统一解包 `{code,message,data}`；40101 自动清 token → 重新游客登岛 → 重放一次；42901 只提示不自动重试；写操作带 `clientUuid` 幂等。
- 首次进入自动 `POST /auth/guest` 领游客身份（游客可看、可互动）。
- **留言需要注册账号**（后端对游客返回 40301）：留言时自动弹登录/注册浮层，登录成功后把那句话自动发出去。顶栏的「登录」是常驻入口。
- 文案走 `/api/copy`、语录走 `/api/quotes`，接口失败用本地兜底，不把文案写死在页面里。

## 卡住的时候（给自己和接手的 agent）

- **同一个问题连续两轮没进展，就换手段**：加日志 / 最小复现 / 二分 / 直接读像素，而不是重复同一种尝试。
- **可以先绕行，别原地硬磕**：把问题记成 TODO（写进 issue 式清单或本文件「还没做」），先把主线推完，回头用新信息再修。
- **每阶段留一个「可运行检查点」**（能打开、能截图、能跑通一条链路），不追求单点完美；长任务里先让整体立起来，再回头打磨。
- **超过 2–3 分钟没有明确进展，主动说明状况和下一步**，不沉默硬等。
- 视觉问题优先用 `npm run shot` / `npm run e2e` 复现，别靠猜。

## 还没做（下一次）

1. **私聊未读角标**、月度来信的定时寄送（现在是实时计算，进页面才有）。
2. 举报的「处理中」状态流转、审核操作审计日志（现在只有处理时间/处理人）。
3. 关注动态的「新内容提醒」（现在需要手动进页面刷新）。
4. 设置页（岛名、主题、退出登录）——主题在顶栏，岛名还没有入口。
5. 相册目前一张一张传，没有多选/排序/配文；以后可以补。
6. 服务端 CORS（仅当不再走 Vite 代理、要分离部署时）。
7. 部署前优化：单 chunk 拆分、CJK 字体子集化、音频预加载与格式回退。

## 已知数据问题

- 早前 `id=9012` 的脏数据（标题 `?????`）已在 v2.9 之后用 `materials/scripts/clean-test-data.sql` 清掉；Web 端仍保留「全问号内容不展示」的防御。
- 清理脚本同样会删掉自动化账号与联调内容，只保留 8 篇三幕 + 15 条漂流瓶的 seed 内容；执行前请确认当前库没有真实用户。
