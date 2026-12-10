# 代码地图

> 不知道某段代码归谁管的时候，先看这张表。文件头的第一行注释也写了它所属模块。

## 一、四个根目录

| 目录 | 是什么 | 打开方式 |
|---|---|---|
| `app-harmony\` | 鸿蒙 App（ArkTS） | DevEco 打开这个目录 |
| `web\` | Web 端（Vite + React + TS + Tailwind v4） | 终端 `cd web && npm run dev` |
| `backend\` | 后端（Java 17 + Spring Boot） | IDEA 打开 `pom.xml` |
| `materials\` | 图片、文档、数据库脚本、工具 | 直接看 |

---

## 二、App 结构（`app-harmony\entry\src\main\ets\`）

### 页面（`pages/`，按用户看到的东西分）

| 文件 | 模块 | 负责什么 |
|---|---|---|
| `Cover.ets` | 欢迎首屏 | 左标题 + 中人物 + 右介绍；点任意位置进登录/注册 |
| `MoodPick.ets` | 选海况 | 从海岸/我的岛进入，选今日海况并写入后端 |
| `Login.ets` | 账号 | 登录 / 注册，成功写 token |
| `Home.ets` | 海岸 | 首页：场景图、大号时间、今日海况、三个入口、今日故事 |
| `StoryFeed.ets` | 篝火 | 故事流：标签筛选、大卡 + 行卡混排、分页 |
| `StoryDetail.ets` | 故事 | 三幕正文、沉浸阅读、三种互动、留言、举报 |
| `StoryCompose.ets` | 发表 | 三幕式投稿、匿名、标签、幂等提交 |
| `Glimmer.ets` | 拾贝 | 写微光、快捷胶囊、便签瀑布流、长按删除 |
| `Cove.ets` | 避风湾 | 呼吸节律、五感卡、环境音播放、记录 |
| `Keeper.ets` | 守岛人 | 三种倾听模式、对话、熔断热线 |
| `MyIsland.ets` | 我的岛 | 我的故事（草稿/待审/驳回原因）、木匣收藏、拾贝、设置 |
| `Notifications.ets` | 回声 | 互动与审核通知、已读 |
| `Discover.ets` | 发现 | 搜索、标签浏览 |
| `Lighthouse.ets` | 灯塔来信 | 写给未来的自己、到期拆信 |
| `Bay.ets` | 同频海湾 | 无言之岛：光点、呼吸同频 |
| `PenPal.ets` | 笔友信箱 | 递灯、慢信、微光 |

### 公共模块（`common/`）

| 文件 | 负责什么 |
|---|---|
| `ApiClient.ets` | 所有接口调用、响应解包、token 注入、错误码 |
| `Theme.ets` | 颜色 / 圆角 / 间距 / 字号 token（唯一来源） |
| `TokenStore.ets` | token 与用户信息本地持久化 |
| `Session.ets` | 游客一键进入（带超时保护） |
| `Prefs.ets` | 本地设置（岛名、昼夜模式） |
| `MoodTone.ets` | 海况 → 整站情绪基调（光色、问候兜底） |
| `Copy.ets` | 界面文案（从 `/api/copy` 取，带兜底） |
| `ImageCatalog.ets` | 场景图（从 `/api/images` 取，失败回退内置图） |
| `Ambient.ets` | 环境音播放器（AVPlayer 单例） |
| `Motion.ets` | 全站动效时长/曲线/缩放的唯一来源 |
| `RouteParams.ets` | 路由参数类型 |

### 组件（`components/`）

| 文件 | 负责什么 |
|---|---|
| `Glass.ets` | 设计基座：主/次/文字按钮、标签胶囊、玻璃卡、小标题（含按压反馈） |
| `BottomBar.ets` | 贴底毛玻璃导航（海岸/篝火/海湾/我的岛） |
| `ListCard.ets` | 统一列表卡模板（编号/状态→可选场景图→标题→摘要→元信息→标签→辅助；含按压反馈），已用于首页/篝火/灯塔/笔友/回声 |
| `PageHeader.ets` | 纯文字页头（44×44 返回 + 标题 + 可选右侧动作） |
| `SceneHero.ets` | 场景头图 + 压图标题；小图卡 |
| `Atmosphere.ets` | 星野、雾层、呼吸光晕 |
| `MoodTint.ets` | 海况情绪色层 |
| `SparkBurst.ets` | 互动粒子 |
| `SettingsSheet.ets` | 设置面板（岛名、昼夜） |
| `AmbientBar.ets` | 三段环境音的音景条 |

---

## 二·五、Web 端结构（`web\`，详细说明见 `web\README.md` 与 [WEB-STRUCTURE.md](WEB-STRUCTURE.md)）

### 页面（`web/src/pages/`，一屏一名）

| 文件 | 对应路由 | 负责什么 |
|---|---|---|
| `Welcome.tsx` | `/welcome` | 封面：星野 + 人物线稿 + 大字标题 + 进入/登录（每会话一次） |
| `Home.tsx` | `/` | 海岸：海水 Canvas + 终端问候 + 今日海况 + 守岛人玻璃卡 + 跑马灯 + 四个地方 2×2 大卡 + 今晚一篇 + 岛屿地图 |
| `Feed.tsx` | `/fire` | 篝火：全部/关注动态切换、标签筛选、卡组滚动（第 9 条起回列表）、游标分页、写一段入口 |
| `StoryDetail.tsx` | `/fire/:id` | 故事详情：三幕、沉浸阅读、三种互动、留言、举报 |
| `Compose.tsx` | `/compose`、`/compose/:id` | 写一段：三幕/漂流瓶、标签、金句、匿名；草稿/提交/改驳回稿 |
| `Mine.tsx` | `/mine` | 个人中心：换头像、编辑资料、隐私设置、相册上传/删除、故事/木匣/拾贝/关注列表、退出登录 |
| `Glimmer.tsx` | `/glimmer` | 拾贝：快捷胶囊 + 自由书写、按日期分组的便签墙、删除 |
| `Discover.tsx` | `/discover` | 发现：搜索标题/正文/金句 + 顺标签走 |
| `Cove.tsx` | `/cove` | 避风湾：呼吸节律、五感着陆、自然声景、记录落库 |
| `Bay.tsx` | `/bay` | 同频海湾：挂灯心跳、服务器同步呼吸、光点、离开熄灭 |
| `Lighthouse.tsx` | `/lighthouse` | 灯塔来信：给未来写信、倒计时墙、到期拆信（需登录） |
| `PenPal.tsx` | `/penpal` | 笔友信箱：岛号递灯、接灯成笔友、慢信、微光（需登录） |
| `Keeper.tsx` | `/keeper` | 守岛人：三种聊法、真人接待轮询、熔断热线、会话续上 |
| `AdminLogin.tsx` | `/admin/login` | 后台登录（独立管理员 token） |
| `AdminConsole.tsx` | `/admin` | 守岛人接线台：会话列表、用户状态、真人回复、结束会话 |
| `AdminPosts.tsx` | `/admin/posts` | 内容审核：状态筛选、全文预览、通过/驳回/下架 |
| `AdminReports.tsx` | `/admin/reports` | 举报台账：举报列表与详情、标记处理/驳回/下架结案 |
| `Profile.tsx` | `/u/:userNo` | 岛民资料：头像、公开故事、相册（受隐私控制）、关注、发起私聊 |
| `People.tsx` | `/people` | 找岛民：岛号/昵称搜索、关注、私聊 |
| `Messages.tsx` | `/messages` | 私信：会话列表 + 对话 + 按岛号找人 |
| `Monthly.tsx` | `/monthly` | 月度来信：按月汇总的一封信，可翻月份 |
| `Echo.tsx` | `/echo` | 回声：通知列表、未读、标已读；按类型跳灯塔/笔友 |

### 公共模块（`web/src/lib/`）

| 文件 | 负责什么 |
|---|---|
| `http.ts` | 唯一网络出口：基址、解包、错误码归一、断网兜底；`httpForm` 上传、`httpBlob` 鉴权取图 |
| `api.ts` | 接口全集（身份/文案/海况/故事/留言/互动/举报/守岛人/通知/海湾/拾贝/避风湾/灯塔/笔友/搜索） |
| `session.ts` | 游客登岛与登录态（token / 用户 / 过期 / 是否注册） |
| `copy.ts` | `/api/copy`、`/api/quotes` 缓存与本地兜底 |
| `moods.ts` | 海况枚举标签、整站光色、海浪参数、问候兜底 |
| `moodState.ts` | 全站海况状态（选中/恢复/订阅），天气与海面共用 |
| `capsules.ts` | 拾贝快捷胶囊 code → 文案（后端约定预设文案由客户端管） |
| `adminSession.ts` / `adminApi.ts` | 后台独立登录态与后台接口（只走 island.admin.token） |
| `image.ts` | 浏览器端图片裁切/压缩/去 EXIF（头像/相册上传前） |
| `tracks.ts` | 曲目表（11 首）+ 每个路由的配乐映射（换歌/加歌只改这里） |
| `theme.ts` | 昼夜模式（19:00–06:00 自动星夜，可手切） |
| `scene.ts` | 模块 → 场景图映射 |
| `time.ts` / `errors.ts` / `hooks.ts` | 时间格式 / 错误文案 / 通用 hooks |

### 组件（`web/src/components/`）

`SeaWaves`（海面 Canvas）、`StarField`（封面星野）、`MoodWeather`（海况天气层）、`StoryDeck`（篝火卡组）、`FourPlaces`（首页四个地方 2×2 大卡）、`IslandMap`（首页岛屿地图）、`MusicPlayer`（岛上电台 + Provider）、`ShareCard`（分享卡 Canvas）、`Avatar`（统一头像）、`AlbumGallery`（相册宫格+大图）、`PageHead`（内页页头）、`Tabs`（分段选择）、`AdminTabs`（后台工作台导航）、`LoginGate`（需登录的角落）、`Marquee`、`Magnetic`、`Reveal`、`CursorGlow`、`ScrollProgress`、`TopBar`（用户菜单/私信/退出）、`NavBar`（浮动药丸：海岸/篝火/拾贝/我的岛）、`SceneHero`、`MoodPicker`、`KeeperCard`、`Typewriter`、`Atmosphere`、`SparkBurst`、`Sheet`、`LoginSheet`、`Toast`、`Feedback`、`Wordmark`、`icons`。

### 样式（`web/src/styles/`）

`tokens.css`（设计变量与字体唯一来源）→ `app.css`（骨架/公共组件/交互层）→ `media.css`（头像/相册/隐私）→ 一页一份（`welcome/home/feed/deck/story/keeper/echo` + `compose/mine/glimmer/discover/cove/bay/lighthouse/penpal` + `music/admin/profile/people/messages/monthly`）。

---

## 三、后端结构（`backend\src\main\java\com\island\`，模块详解见 [BACKEND-MODULES.md](BACKEND-MODULES.md)）

| 包 | 模块 | 负责什么 |
|---|---|---|
| `common/` | 基础 | 统一响应、错误码、鉴权（token 过滤、@CurrentUser）、时间工具；`rate/` 写操作与搜索限流；`support/` 业务编号回填与匿名别名 |
| `user/` | 账号 | 游客、注册、登录、密码哈希、用户资料、头像/相册/隐私（`UserMediaService`） |
| `community/post/` | 故事 | 创建、审核、流、详情、编辑、下架、搜索、收藏 |
| `community/comment/` | 留言 | 发表、列表、删除；支持回复某条留言（parent_id，一层平铺） |
| `community/interaction/` | 互动 | 浪花 / 添柴 / 木匣 |
| `community/relation/` | 拉黑 | 拉黑与解除 |
| `community/report/` | 举报 | 举报提交 |
| `community/tag/` | 标签 | 标签列表 |
| `community/notification/` | 回声 | 通知写入、列表、未读、已读 |
| `community/bay/` | 同频海湾 | 在线光点（内存态，不落库） |
| `community/penpal/` | 笔友信箱 | 递灯结缘、慢信投递、点亮微光；私信复用其会话表 |
| `community/follow/` | 关注 | 单向关注、关注数 |
| `community/privatemessage/` | 私信 | 即时私聊、按岛号开会话、私信回声 |
| `admin/` | 后台 | 管理员账号/登录、守岛人接线台（列表、用户状态、人工回复）、内容审核与举报台账 |
| `self/mood/` | 海况 | 今日海况记录 |
| `self/glimmer/` | 拾贝 | 微光记录 |
| `self/care/` | 避风湾 | 活动配置与记录 |
| `self/letter/` | 灯塔来信 | 写信、到期扫描、通知 |
| `self/monthly/` | 月度来信 | 按月汇总故事/拾贝/海况，生成一封信（不落库） |
| `keeper/` | 守岛人 | 会话、消息、规则式回复、熔断 |
| `safety/` | 安全 | 热线、关键词、安全事件 |
| `quote/` | 语录 | 场景语录 |
| `copy/` | 文案 | 界面文案配置 |
| `image/` | 图片 | 图片库元数据与文件下发 |
| `uploads/user/` | 本地上传 | 头像与相册文件（不进仓库，DB 只存文件名） |
| `health/` | 运维 | 健康检查 |

数据流：**页面 → `ApiClient` → Controller → Service → Repository → MySQL**；文案/语录/图片额外走 `Copy`、`ImageCatalog` 缓存。

---

## 四、测试

`backend/src/test/java/com/island/`：6 个 JUnit5 测试类（契约级单元测试），`mvn test` 全绿。

## 五、材料（`materials/`）

| 目录 | 内容 |
|---|---|
| `database/` | 建表脚本与增量迁移（v2.1 → v2.11），按顺序执行 |
| `docs/api/` | 接口契约（API-spec + v1.1 ~ v1.8 增量） |
| `docs/design/` | 设计规范（当前是 `tokens-glass-v3.md`）与 Web 端验收截图（`web/`） |
| `docs/decisions/` | 决策记录 ADR-0001 ~ 0016 |
| `docs/handoff/` | 其他 agent 留下的交接说明与阅读地图（已归档） |
| `docs/dev/` | 本地开发说明：DevEco 刷新与安装、版本确认 |
| `docs/product/` | MVP 范围 |
| `image/` | 你提供的参考原图 |
| `design/` | 界面预览 HTML/PNG |
| `tools/` | 生成场景图、环境音、色板、修复脚本；`web/tools/` 下是验收脚本（e2e/features/admin/ux/moderation/media/nav/music） |
| `scripts/` | 启动后端、验收脚本 |
| `docs/BACKEND-MODULES.md` / `docs/WEB-STRUCTURE.md` | 后端/前端模块详解（接手先看） |
| `docs/thesis/` | 毕业设计材料：格式对照指南 PDF + 项目详细分析书 PDF（含生成脚本与 Markdown 源稿） |

---

## 六、文件归位规则（必须遵守）

1. **不移动任何已有文件或目录**。要加功能，落到既有模块目录里，不在根目录新建散文件。
2. **前端每个 `.ets` / `.tsx` 前两行固定写模块头**，第一眼就能看出归属：
   ```
   // 模块：页面 · 故事详情（StoryDetail）
   // 职责：故事详情：三幕正文、沉浸阅读、互动、留言、举报
   ```
   类型只有四种：`页面 / 组件 / 基础 / 启动`。
3. **后端每个模块包都有 `package-info.java`**，IDE 包视图里直接显示模块职责；新包必须补。
4. 新增模块或页面时，必须同步更新本文件（唯一模块索引）。
5. 文件名用能说明职责的名字：页面用一屏一名，组件用名词，工具用动词或名词。
6. **Web 端额外约定**：页面只负责排版与状态，网络请求只经 `lib/api.ts`（底层 `lib/http.ts`），不直接 `fetch`；文案不写死在页面里，走 `lib/copy.ts`；新增页面要同步 `web/README.md` 与本文件；样式一页一份，设计变量只改 `styles/tokens.css`。