# 前端模块详解（web/）

> 这份文档解释 `web/` 里每个目录、每个页面的作用，数据怎么流，音乐怎么加，以及怎么新增一个页面。
> 配套阅读：[`BACKEND-MODULES.md`](BACKEND-MODULES.md)、[`CODE-MAP.md`](CODE-MAP.md)、[`../web/README.md`](../web/README.md)。
> 当前规模：**100 个源文件（约 2.2 万行）**，24 条路由，11 首背景音乐，头像/相册/隐私已接入。

---

## 0. 一分钟认识它

- 技术栈：Vite 7 + React 19 + TypeScript（strict）+ Tailwind v4 + framer-motion 12 + react-router-dom 7。
- 纯静态前端：所有数据走 `/api`（开发时由 Vite 代理到 `127.0.0.1:8080`），没有服务端渲染。
- 设计基调：暗夜玻璃 + 暖黄只给「该被看见的东西」；动效只做呼吸/微浮/极慢漂移，可被 `prefers-reduced-motion` 关掉。
- 状态：没有 Redux；表单与页面状态用 `useState`，跨页共享只有 4 个轻量 store（会话/海况/昼夜/音乐）+ 后台 token。

---

## 1. 目录树

```
web/
├─ index.html                 入口 HTML（data-theme 由 initTheme 设置）
├─ vite.config.ts             dev 端口 5173、/api 代理到 8080
├─ package.json               依赖 + 脚本（dev/build/e2e/...，见第 12 节）
├─ tsconfig.json              strict 模式
├─ public/
│  ├─ music/                  ★ 背景音乐（11 首，见第 8 节）
│  ├─ amb/                    避风湾环境音（waves/rain/fire.wav）
│  ├─ scenes/                 场景图（从鸿蒙端 rawfile 拷贝）
│  ├─ fonts/                  FusionPixel 子集（ISLAND 字标）
│  └─ favicon.svg
├─ tools/                     本地 QA 脚本（截图/端到端/转场/音乐）
└─ src/
   ├─ main.tsx                入口：先 initTheme/initMood，再渲染 App
   ├─ App.tsx                 路由、页面转场、封面门禁、全局 Provider、导航显隐
   ├─ pages/                  ★ 一屏一个页面（24 路由 → 24 个页面组件）
   ├─ components/             可复用组件（地图/播放器/卡片/浮层/头像/相册…）
   ├─ lib/                    ★ 数据与基础设施（API、会话、状态、文案、音乐表、图片压缩…）
   └─ styles/                 ★ 设计变量 + 每页一份 CSS（media.css 管头像/相册/隐私）
```

---

## 2. 启动与路由（App.tsx）

### 2.1 启动顺序

1. `main.tsx`：`initTheme()`（昼夜）→ `initMood()`（海况）→ `createRoot(...).render(<App/>)`。
2. `App`：`Promise.allSettled([ensureSession(), loadCopy()])` —— 先领游客身份、取文案；完成后渲染路由，二次请求 `refreshProfile()`。
3. `WelcomeGate`：每个新会话第一次打开任意内页 → 带到 `/welcome`；`sessionStorage['island.entered']='1'` 后放行（后台 `/admin*` 不受门禁影响）。
4. 全局 Provider：`MusicProvider` → `ToastProvider` → `LoginProvider`。
5. `AnimatedRoutes`：根据路由决定页面转场方向（HOME/WELCOME/FEED/STORY/KEEPER/ECHO/FADE）、是否沉浸（无导航）、以及渲染全局层：`MoodWeather`（海况天气）、`CursorGlow`、`ScrollProgress`、`NavBar`、`MusicDock`。封面页与后台不渲染这些。

### 2.2 路由表（24 条）

| 路由 | 页面文件 | 说明 | 是否沉浸 |
|---|---|---|---|
| `/` | `Home.tsx` | 海岸：海面 Canvas、今日海况、守岛人卡、跑马灯、四个地方、岛屿地图、今晚一篇 | 是 |
| `/welcome` | `Welcome.tsx` | 封面/引导页：星野、人物线稿、游客模式/登录 | 是 |
| `/fire` | `Feed.tsx` | 篝火：全部/关注、标签、卡组、列表、分页 | 否 |
| `/fire/:id` | `StoryDetail.tsx` | 故事详情：三幕、互动、留言/回复、举报、沉浸、分享卡 | 是 |
| `/compose`、`/compose/:id` | `Compose.tsx` | 写一段：三幕/漂流瓶、标签、匿名、草稿/提交/改稿 | 是 |
| `/mine` | `Mine.tsx` | 个人中心：换头像、编辑资料、隐私设置、相册、故事/木匣/拾贝/关注、退出 | 否 |
| `/glimmer` | `Glimmer.tsx` | 拾贝：胶囊 + 自由书写、按日期便签墙 | 否 |
| `/discover` | `Discover.tsx` | 发现：搜索 + 标签 | 否 |
| `/people` | `People.tsx` | 找岛民：岛号/昵称搜索、关注、私聊 | 否 |
| `/messages` | `Messages.tsx` | 私信：会话列表 + 对话 + 按岛号找人 | 否 |
| `/monthly` | `Monthly.tsx` | 月度来信 | 否 |
| `/u/:userNo` | `Profile.tsx` | 岛民资料：头像、公开故事、相册（受隐私控制）、关注、递灯、私聊 | 否 |
| `/lighthouse` | `Lighthouse.tsx` | 灯塔来信：倒计时、拆信 | 否 |
| `/penpal` | `PenPal.tsx` | 笔友信箱：递灯、慢信、微光 | 否 |
| `/cove` | `Cove.tsx` | 避风湾：呼吸/五感/自然声景 | 是 |
| `/bay` | `Bay.tsx` | 同频海湾：光点 + 呼吸同步 | 是 |
| `/keeper` | `Keeper.tsx` | 守岛人：真人接待轮询、熔断热线 | 是 |
| `/echo` | `Echo.tsx` | 回声：通知列表/未读/已读 | 否 |
| `/admin/login` | `AdminLogin.tsx` | 后台登录（独立管理员 token） | 是 |
| `/admin` | `AdminConsole.tsx` | 守岛人接线台：会话/用户状态/回复/结束 | 是 |
| `/admin/posts` | `AdminPosts.tsx` | 内容审核：待审/通过/驳回/下架 | 是 |
| `/admin/reports` | `AdminReports.tsx` | 举报台账：处理/驳回/下架结案 | 是 |
| `*` | `Home.tsx` | 未知路径回海岸 | — |

---

## 3. 页面层（`src/pages/`）

每个页面只负责：**取数据 → 渲染 → 调 API → 处理 loading/error/空态**；网络请求只经 `lib/api.ts`，文案只经 `lib/copy.ts`（有兜底）。

- 页面里没有 `fetch`，没有硬编码 URL；错误文案用 `describeError`。
- 登录相关：用户相关接口用 `authed()`（自动游客身份、401 自动重登一次）；后台用 `lib/adminApi.ts`（独立 token）。
- 需要注册的动作（留言/木匣/灯塔/笔友/私信/关注/举报）遇到 403 会打开 `LoginSheet`，登录成功后自动补做刚才的动作。

---

## 4. 组件层（`src/components/`）

| 分组 | 组件 | 说明 |
|---|---|---|
| 导航/框架 | `TopBar` | 字标/返回/搜索/私信/回声/用户菜单/主题；游客显示「登录」 |
| | `NavBar` | 贴底浮动药丸：海岸/篝火/拾贝/我的岛 |
| | `PageHead`、`Tabs`、`AdminTabs` | 内页页头、分段选择、后台工作台导航 |
| 场景/氛围 | `SeaWaves` | 海面 Canvas（多谐波、月光、岛与灯塔、雾、涟漪） |
| | `StarField` | 封面星野 Canvas |
| | `MoodWeather` | 海况天气层（风/雾/暗流/暴雨） |
| | `Atmosphere` | 页面背景氛围（变体 warm/quiet 等） |
| | `SceneHero` | 内容页头图（高度分组） |
| 内容/卡片 | `StoryDeck` | 篝火滚动卡组 |
| | `IslandMap`、`FourPlaces` | 首页岛屿地图、四个地方 2×2 大卡 |
| | `Marquee`、`Reveal`、`Magnetic` | 跑马灯、入场浮现、磁吸按钮 |
| 故事功能 | `ShareCard` | 分享卡 Canvas（1080×1350，保存/复制链接） |
| 用户/媒体 | `Avatar` | 统一头像：有图显示图，没有/加载失败退回名字首字 |
| | `AlbumGallery` | 相册宫格 + 点击看大图；照片带 token 取 Blob，本人可删 |
| 音乐 | `MusicPlayer` | 岛上电台：黑胶、频谱、进度、音量、跟随页面、曲目列表 |
| 表单/浮层 | `Sheet`、`LoginSheet`、`Toast`、`Feedback`、`SparkBurst` | 浮层、登录注册、轻提示、loading/empty/error、互动粒子 |
| 图形 | `Wordmark`、`icons` | 像素字标、内联 SVG 图标 |
| 其它 | `CursorGlow`、`ScrollProgress`、`KeeperCard`、`MoodPicker`、`Typewriter` | 光标灯、阅读进度、守岛人卡、海况选择、打字机 |

---

## 5. 数据层（`src/lib/`）

| 文件 | 职责 |
|---|---|
| `http.ts` | 唯一网络出口：基址、超时、`{code,message,data}` 解包、`ApiError`（code/isAuth/isForbidden/isNotFound）、`clientUuid()` |
| `api.ts` | 用户侧全部接口函数（故事/互动/留言/通知/海况/拾贝/避风湾/灯塔/笔友/私信/关注/月度/搜索…） |
| `session.ts` | 游客身份与登录态：`ensureSession/applyLogin/applyLogout/refreshProfile`，localStorage `island.token/user/registered` |
| `copy.ts` | `/api/copy`、`/api/quotes` 缓存 + 本地兜底；页面不写死文案 |
| `moods.ts` / `moodState.ts` | 海况枚举、整站光色、海浪参数；全站海况状态（localStorage `island.mood`） |
| `capsules.ts` | 拾贝快捷胶囊 code→文案（后端约定文案由客户端管） |
| `tracks.ts` | ★ 音乐曲目表 + 每页配乐映射（见第 8 节） |
| `theme.ts` | 昼夜（19:00–06:00 自动星夜，可手切） |
| `scene.ts` | 模块 → 场景图映射 |
| `time.ts` / `errors.ts` / `hooks.ts` | 时间格式、错误文案、`useSession/useUnread/useBayPresence/useEscape` |
| `adminApi.ts` / `adminSession.ts` | 后台接口与独立登录态（`island.admin.token`，与用户 token 完全分开） |
| `image.ts` | 上传前在浏览器里裁/压图片：头像居中裁 512，相册最长边 1600，Canvas 重绘去 EXIF |

### 数据流

```
页面
  → lib/api.ts 函数（或 adminApi）
    → lib/http.ts（注入 token、解包、错误码归一）
      → Vite 代理 /api → Spring Boot
  ← data / ApiError
页面根据 state 渲染；错误显示可重试的错误态；需要登录时打开 LoginSheet。
```

---

## 6. 样式层（`src/styles/`）

| 文件 | 作用 |
|---|---|
| `tokens.css` | **设计变量唯一来源**：颜色、圆角、间距、字体、阴影、动效时长 |
| `fonts.css` | 字体 @font-face（TikTok Sans / 霞鹜文楷 / IBM Plex Mono / Instrument Serif / Reenie Beanie / FusionPixel） |
| `app.css` | 骨架（页面壳/按钮/表单/标签/浮层/导航/后台导航/交互层/响应式） |
| `media.css` | 头像（全站）、我的岛头像上传、相册宫格/大图、隐私分段选择与隐藏提示 |
| `welcome/home/feed/deck/story/keeper/echo.css` | 首期页面 |
| `compose/mine/glimmer/discover/cove/bay/lighthouse/penpal.css` | 社区与慢生活页面 |
| `music/admin/profile/people/messages/monthly.css` | 电台、后台、账号与社交页面 |

规则：颜色/字体/间距只改 `tokens.css`；一页一份 CSS；卡片不用大面积 `backdrop-filter`（性能）。

---

## 7. 状态与交互

| 状态 | 存放 | 说明 |
|---|---|---|
| 登录态 | `lib/session.ts` + localStorage | 游客/注册；`useSession()` 在组件里读 |
| 海况 | `lib/moodState.ts` + localStorage | 全站天气、光色、首页问候共用 |
| 昼夜 | `lib/theme.ts` + localStorage | 自动/星夜/晨雾 |
| 音乐 | `MusicProvider` + localStorage | 开关/音量/跟随/手动曲目 |
| 后台登录 | `lib/adminSession.ts` + localStorage | 与用户登录独立 |
| 表单/列表状态 | 各页面 `useState` | 无全局 store |

动效与可访问性：`prefers-reduced-motion` 时停止海面/天气/唱片/入场动画；rAF 在页面隐藏时暂停；音频默认开启但必须等第一次用户手势（浏览器策略），用户暂停后不会被强行恢复。

---

## 7·5. 头像 / 相册 / 隐私

### 数据流

```
选图 → lib/image.ts（头像居中裁 512 / 相册压到最长边 1600，Canvas 重绘去 EXIF）
     → httpForm（multipart，带用户 token）
     → 后端 UserMediaService（校验文件头/大小/数量，落盘 backend/uploads/user/）→ 返回 URL
     → 页面刷新：头像用 refreshProfile() 更新本地会话；相册列表追加新照片
```

- 头像公开：`/api/users/avatar/{随机文件名}`，任何 `Avatar` 组件直接 `<img src>`。
- 相册照片私有/公开都要鉴权：`AlbumGallery` 先用 token `fetch` 成 Blob URL 再显示（`<img>` 无法带 Authorization）。
- 上传限制（前端先压一遍，后端再校验）：头像 ≤2MB；相册单张 ≤8MB、最多 60 张。
- 文件只在你的电脑：`backend/uploads/user/`；这个目录已加入 `.gitignore`，数据库只存文件名。

### 隐私语义（两档：公开 / 仅自己）

| 设置 | 访客看到 |
|---|---|
| 主页公开 + 相册公开 | 资料、统计、相册、故事 |
| 主页公开 + 相册仅自己 | 资料和故事正常；相册显示「TA 把相册收起来了」 |
| 主页仅自己 | 头像/昵称/岛号 + 关注/私聊按钮 + 公开故事；资料区、统计、相册隐藏 |
| 任意 | 故事和私信不受影响（需求就是只隐藏资料区和相册） |

隐私判断在**后端接口**（`profileVisible` / `albumVisible` / 相册文件权限），不是前端藏起来而已。

### 改哪里

| 想改什么 | 文件 |
|---|---|
| 头像显示组件 | `components/Avatar.tsx` |
| 相册宫格/大图 | `components/AlbumGallery.tsx` |
| 上传前压缩 | `lib/image.ts` |
| 上传/相册/隐私接口 | `lib/api.ts`（`apiUploadAvatar`、`apiUploadPhoto`、`apiUserPhotos`、`apiUpdatePrivacy`） |
| 我的岛：换头像/相册/隐私 | `pages/Mine.tsx` |
| 资料页：头像/相册/隐藏态 | `pages/Profile.tsx` |
| 样式 | `styles/media.css` |

## 8. 音乐模块（怎么加歌、怎么改页面配乐）

### 8.1 文件在哪

- **歌曲文件**：`web/public/music/`。构建时原样发布到站点 `/music/xxx.mp3`。
- **曲目表 / 页面映射**：`web/src/lib/tracks.ts`（唯一需要改的代码）。
- **播放器 UI**：`web/src/components/MusicPlayer.tsx` + `web/src/styles/music.css`。
- **原始音乐**：项目根目录 `音乐/`（源文件，不进仓库；已转码为体积更小的 mp3 放入 public）。

### 8.2 当前曲目（11 首）

| 文件 | 歌名 | 艺人 | 时长 |
|---|---|---|---|
| `mixed-matches-wind.mp3` | Wind | mixed matches | 3:05 |
| `mixed-matches-maybe.mp3` | Maybe | mixed matches & Lukrative | 2:51 |
| `powfu-the-way-that-you-see-me.mp3` | the way that you see me | Powfu / Rxseboy / Sarcastic Sounds / ayleen valentine | 3:02 |
| `redknight-i-miss-you.mp3` | i miss you | Redknight | 1:50 |
| `michita-cry-for-me.mp3` | Cry For Me | Michita feat. Ami | 5:03 |
| `matryoshka-sacred-play-secret-place.mp3` | Sacred Play Secret Place | matryoshka | 5:18 |
| `wei-binyue-hug-me.mp3` | Hug Me | 卫彬月 / WANGZITONG | 3:28 |
| `call-of-silence.mp3` | Call of Silence | 泽野弘之 | 2:58 |
| `end.mp3` | End | Sadako | 1:00 |
| `born-a-stranger.mp3` | Born a Stranger | Kan Gao / Laura Shigihara | 1:41 |
| `call-your-name.mp3` | Call your Name | 泽野弘之 | 4:19 |

> 后 4 首是 2026-11-24 用户补进 `音乐/` 的版本（之前那两首损坏文件重新下载后可用）；统一转成 128kbps 放进 `public/music/`，文件名用短横线小写。

### 8.3 加一首歌（3 步）

1. 把 mp3 放进 `web/public/music/`（建议 ASCII 文件名，如 `artist-title.mp3`）。
2. 打开 `web/src/lib/tracks.ts`，在 `TRACKS` 里加一项：

```ts
{
  id: 'my-song',
  title: '歌名',
  artist: '艺人',
  src: '/music/artist-title.mp3',
  type: 'audio/mpeg',
  duration: '3:20',
},
```

3. 想让它成为某一页的默认音乐：在该页对应的 `PAGE_SOUNDS` 项里改 `trackId: 'my-song'`。
   - 不指定也没关系：播放器右上角可手动选任意一首；手动选歌会暂时关闭「跟随页面」。

### 8.4 播放行为（已实现）

- 右下角黑胶唱机：播放时转、三格电平跳动；展开面板有唱臂、频谱、进度、音量、跟随页面开关、曲目列表。
- 默认开启，但第一次点击/按键才出声；暂停后不会被强行恢复。
- 「跟随页面」开启时换路由会切到该页配乐（480ms 淡出 → 换源 → 淡入）；同一首则不打断。
- 状态持久化：`island.music.on`、`island.music.volume`、`island.music.follow`、`island.music.track`。
- 支持系统媒体面板（MediaSession）。

---

## 9. 后台前端

- 入口：`/admin/login`（账号密码 → 写 `island.admin.token`），与用户登录完全分开。
- 三个工作台由 `AdminTabs` 切换：`/admin`（守岛人）、`/admin/posts`（内容审核）、`/admin/reports`（举报台账）。
- 后台页面不渲染全站导航/天气/音乐；列表 5–8 秒自动刷新（接线台），审核页手动/操作后刷新。
- 后台 token 过期/缺失 → 自动回 `/admin/login`。

---

## 10. 构建与验收

```bash
cd web
npm install
npm run dev          # http://localhost:5173
npm run build        # tsc --noEmit && vite build
npm run typecheck
```

验收脚本（本机 Edge 无头）：

| 命令 | 作用 |
|---|---|
| `npm run shot` | 各页桌面/移动截图，输出 `.shots/` |
| `npm run e2e` | 首期链路：封面/海况/卡组/互动/留言/举报/守岛人/昼夜 |
| `npm run features` | 三期链路：发表/我的岛/拾贝/搜索/避风湾/海湾/灯塔/笔友 |
| `npm run admin` | 后台 + 真人守岛人 + 关注/私聊/月度/分享卡 |
| `npm run ux` | 个人中心/找岛民/留言回复/账号切换 |
| `npm run moderation` | 关注动态 + 内容审核通过 + 举报处理 |
| `npm run nav` | 站内转场 |
| `npm run music` | 音乐开关/暂停/音量/跟随页面 |
| `npm run media` | 头像上传、相册上传/删除、隐私两档、全站头像展示 |
| `npm run deck` / `moods` | 卡组/海况天气截图 |

截图存 `materials/docs/design/web/`（由 `.shots/` 转存）。

---

## 11. 新增一个页面（checklist）

1. 在 `src/pages/` 建页面组件（文件头写「模块：页面 · …」）。
2. `src/App.tsx`：加 import + `<Route>`；需要导航显示/沉浸/转场时补对应判断。
3. 在 `src/styles/` 建同名 css，并在 `src/styles/index.css` 里 import。
4. 数据：`src/lib/api.ts` 加接口函数；类型加到 `src/lib/types.ts`；需要后台接口用 `adminApi.ts`。
5. 入口挂到合适位置：首页岛屿地图 / 顶栏用户菜单 / 个人中心快捷入口 / 篝火切换等。
6. 文案走 `lib/copy.ts` 或页面内短文案；错误统一 `describeError`。
7. 响应式（`@media (max-width: 720px)`）与 reduced-motion 检查。
8. 加截图/端到端脚本（`tools/`）并在 `package.json` 加命令。

---

## 12. 文件与约定

- 100 个源文件：页面 22、组件 33、lib 17、styles 26、入口 2；另有 `tools/` 11 个验收脚本 + 2 张测试图。
- 约定：一个页面一个文件 + 一份 css；组件按职责命名；`lib` 不 import 页面；样式变量只在 `tokens.css`。
- 文件多不等于乱：页面/样式按「一屏一份」拆开，是为了改一个页面不牵连别的页面；真正被合并的是后端那批「一类小 DTO 一个文件」的碎片。
