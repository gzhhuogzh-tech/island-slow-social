# Island Web 端开发计划书（给 AI 执行版）

> 日期：2026-11-16。状态：待执行。
> **运行目标：开发前期只需在负责人本机浏览器里看到效果。不部署、不买域名、不配 HTTPS、不做 SEO、不做 CI/CD。**
> 配套文档：风格与参考站分析见 `materials/docs/handoff/Island-Web端方向与结构-给AI.md`（本文是它的可执行落地版）。
> 项目唯一位置 `D:\island`，不要复制到其他目录。

## 0. 执行前必读

| 文件 | 用途 |
|---|---|
| `D:\island\README.md` | 项目总览与后端启动方式 |
| `materials/docs/CODE-MAP.md` | 模块索引 + 文件归位规则（新增模块/页面要同步更新） |
| `materials/docs/api/API-spec.md` + `API-v1.1~v1.5-*.md` | 接口契约，改契约先改文档 |
| `materials/docs/design/tokens-glass-v3.md` | 现行设计规范（色板/材质/排版/动效/转场/导航） |
| `materials/docs/handoff/Island-Web端方向与结构-给AI.md` | 四个参考站的可借鉴点与已定技术决策 |
| `app-harmony/entry/src/main/ets/common/ApiClient.ets` | 现成的接口调用 / 解包 / token 注入参考实现 |

---

## 1. 目标与范围

### 1.1 目标
为 Island（情绪生活慢社区）新增一个 Web 端，首页用「**海水波动 + 打招呼式开场**」作为门面，整体干净、优雅、克制，延续 Island 的夜色玻璃质感。

### 1.2 首期范围（只做这些，其余不做）
1. **首页**：海水波动背景 + 终端式逐行问候 + 选今日海况 + 守岛人角落玻璃卡 + 编号导航。
2. **篝火故事流**：标签筛选、大卡/行卡混排、游标分页。
3. **故事详情**：三幕正文、沉浸阅读、三种互动、留言、举报。
4. **守岛人**：三种模式胶囊、对话、熔断热线。

### 1.3 明确不做（本期）
拾贝、避风湾完整页、灯塔来信、同频海湾、笔友信箱、我的岛、回声通知、注册登录页（**先用游客登岛跑通**，登录后续再接）、部署上线、SEO、管理后台。

---

## 2. 本地运行环境与技术栈

### 2.1 技术栈（已定）
- **Vite + React + TypeScript**
- **Tailwind CSS v4**（配 `@import` 主题，设计 token 落成 CSS 变量）
- **Framer Motion**（UI 入场/转场/微交互；**不用于海水波动**，见 §5）
- 路由：React Router
- 不引 Next.js（本期无 SEO/SSR 需求，纯本地 SPA 即可）

### 2.2 本地端口约定
| 角色 | 地址 | 启动方式 |
|---|---|---|
| 前端 dev server | `http://localhost:5173` | `npm run dev`（Vite 默认端口） |
| 后端 | `http://localhost:8080` | IDEA 跑 `IslandApplication`，或 `materials/scripts/start-backend.bat` / `run-backend.ps1` |
| MySQL | `127.0.0.1:3306`，库 `island_v2` | 本地已装；口令在 `backend/.env.local`（不进版本库） |

后端就绪判据：浏览器访问 `http://localhost:8080/api/health` 返回 `{"status":"UP"}`。

### 2.3 环境变量
前端新建 `web/.env.development`：
```
VITE_API_BASE=/api
```
走开发代理（见 §3），前端代码里所有请求都以 `/api/...` 开头，不写死 host。

---

## 3. 跨域方案：本地用代理，**不改后端**

后端当前**没有任何 CORS 配置**（`WebConfig` 只注册了限流拦截器）。浏览器直连 8080 必跨域，但**本地开发不需要动后端**，用 Vite dev proxy 转发即可：

```ts
// web/vite.config.ts
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': { target: 'http://localhost:8080', changeOrigin: true },
    },
  },
})
```

效果：前端请求 `http://localhost:5173/api/...`，Vite 转发到 `http://localhost:8080/api/...`，对浏览器而言同源，**零 CORS 改动、零后端侵入**。图片 `/api/images/{key}` 同样走代理。

> 仅当未来要「前后端分离部署 / 跨端口直连 / 给别人访问」时，才需要在后端补一个全局 CORS 配置类（约 10 行，不动业务）。本期不做。

---

## 4. 设计规范速览

**一句话：夜色玻璃做底，终端与编辑式排版做秩序，海面是会呼吸的活背景。**
保留 Island 夜色玻璃，叠加参考站的「终端 mono 点缀、大标题、编号章节、短句、留白、角落轻问候」。**不改成浅色编辑风**（负责人已定）。

### 4.1 色彩（沿用 tokens-glass-v3）
- 夜间：`#0B1533 → #152247 → #22335C`；卡片 `rgba(255,255,255,0.08)`，描边 `rgba(255,255,255,0.14)`；正文 `#F7F5F0`，次要 60%、辅助 40%；暖光 `#FFD98A` 只给「该被看见的东西」（灯、火、今日故事、主按钮、海面反光）。
- 日间（整体压暗一档）：`#C7D8E2 → #E8EFF2`；暮色局部（篝火/拾贝/来信）：`#F0CBA0 → #D97F86`。
- 默认 19:00–06:00 进星夜，可手动切；全局状态 + localStorage 持久化。

### 4.2 材质 / 排版 / 动效
- 圆角：卡片 24、输入 16、胶囊 999、标签 12；阴影永远「极淡大模糊」（0.04 级）；`backdrop-blur` 只用于导航/页头/首屏主卡/守岛人玻璃卡。
- 字体：系统无衬线为主；mono（终端点缀）用 Geist Mono 或 ui-monospace；像素字只留 `ISLAND` 字标与数字强调。
- 层级：标题 28/36 Medium，正文 16/24，次要 60%、辅助 40%。
- 动效三原则：**呼吸、微浮、极慢漂移**；只动 transform/opacity；不弹跳、不旋转；同屏呼吸光源 ≤2。
- 反模板感：每页头图高度不同；至少一处元素压住头图下缘；不允许一摞等宽等高卡；字号分层。

---

## 5. 首页方案：海水波动 + 打招呼（本期核心）

### 5.1 页面结构（自上而下）
```
┌────────────────────────────────────────────┐
│ 顶栏：ISLAND 字标（像素字）      昼夜切换 ··· │
├────────────────────────────────────────────┤
│                                            │
│   全屏海水波动 Canvas（活背景，随海况变化）   │
│   + 星野/雾层/呼吸光晕（Atmosphere 叠加）     │
│                                            │
│   ~/island  ——  情绪生活慢社区   (mono)      │
│   你好，晚风里的岛民_   ← 逐行打字机          │
│   不必立刻准备好。今天海面是什么样子？        │
│                                            │
│   [晴朗微风][海雾弥漫][暗流涌动][暴风骤雨]    │  ← 选海况=终端选项
│                                            │
│                       ┌──────────────────┐ │
│                       │ 守岛人想说         │ │  ← 角落玻璃卡，只问一次
│                       │ 「……」           │ │
│                       │ [靠岸坐坐][再看看] │ │
│                       └──────────────────┘ │
├────────────────────────────────────────────┤
│ — 岛上有四件事可以做                        │
│ 01 篝火   读别人的真实故事，也可以讲自己的    │  ← 编号导航
│ 02 拾贝   把今天的一点点微光存下来           │
│ 03 避风湾 什么都不做，跟着呼吸待一会儿        │
│ 04 守岛人 有句话，只说给你听                 │
└────────────────────────────────────────────┘
```

### 5.2 海水波动实现（Canvas 2D，不用 Framer Motion）
- **技术选型**：原生 **Canvas 2D + requestAnimationFrame**，多层正弦波叠加。理由：轻量、参数可控、能跟海况实时联动、性能好；WebGL/shader 过重，SVG 不够自然，Framer Motion 不适合连续波形。
- **波形模型**：3–4 层波，每层 = 不同振幅 / 频率 / 速度 / 透明度 / 相位，叠加出自然起伏；近层快而深、远层慢而浅，营造纵深。
- **画面叠加**：海面渐变（夜色 `#0B1533→#22335C`）→ 波形层 → 暖色月光/灯塔反光（`#FFD98A`，仅一道柔光带）→ 雾层/星野 → 顶部内容。
- **性能要求**：`devicePixelRatio` 适配；`resize` 防抖重算；只在 transform/重绘层面动，不触发布局；页面不可见（`document.hidden`）时暂停 rAF；`prefers-reduced-motion` 时降级为**静态海面 + 极慢透明呼吸**。
- **封装**：抽成 `<SeaWaves mood={...} />` 组件，props 接收当前海况，内部维护波形参数。

### 5.3 海况 → 波浪联动（本方案的点睛之笔）
用户选海况后，**整片海的脾气跟着变**，同时写入后端 `POST /moods`：

| 海况 moodCode | 振幅 | 速度 | 色调 | 附加 |
|---|---|---|---|---|
| `sunny_breeze` 晴朗微风 | 小 | 慢 | 暖蓝 + 暖金反光 | 细碎波光，问候「今天的海面，看着还不错」 |
| `sea_fog` 海雾弥漫 | 中 | 很慢 | 灰蓝 | 加雾层遮罩，问候「雾里看不清，也是一种海」 |
| `undercurrent` 暗流涌动 | 中 | 中 | 青 | 加一层反向暗流波，问候「暗流里先别急着游，浮着就好」 |
| `storm` 暴风骤雨 | 大 | 快 | 深蓝 | 浪尖更高更密，问候「风雨大的时候，不用硬撑」 |

问候语优先从 `GET /api/copy`（`greeting.*`）与 `GET /api/quotes?scene=home` 取，接口失败才用本地兜底；海况文案与色调逻辑参考鸿蒙端 `common/MoodTone.ets`。

### 5.4 打招呼交互（融合 adamperlis + poulo）
- **终端式逐行问候**（adamperlis）：mono 提示符 `~/island` + 逐行打字「你好，岛民_」，光标闪烁；游客首次进入自动 `POST /auth/guest` 拿昵称填入。
- **选海况 = 终端选项**：四个海况做成胶囊选项，选中即写入并驱动海面变化。
- **守岛人角落玻璃卡**（poulo consent-card）：右下/角落浮出一张玻璃卡，递一句话 + 「靠岸坐坐 / 再看看」；**只主动问一次**，选择记 localStorage，可从角落小按钮再次打开；不打断阅读。

---

## 6. 页面与接口映射

| 页面 | 主要接口 |
|---|---|
| 首页 | `POST /auth/guest`、`GET /users/me`、`POST /moods`、`GET /copy`、`GET /quotes?scene=home`、`GET /posts/feed?limit=1` |
| 篝火故事流 | `GET /posts/feed`、`GET /tags` |
| 故事详情 | `GET /posts/{id}`、`PUT/DELETE /posts/{id}/interactions/{type}`、`GET/POST/DELETE /posts/{id}/comments`、`POST /reports` |
| 守岛人 | `POST /keeper/sessions`、`POST /keeper/sessions/{id}/messages`、`GET …/messages`、`GET /safety/hotlines` |

通用约定：统一解包 `{code,message,data}`；`Authorization: Bearer <token>`；游标分页 `?cursor=&limit=`；写操作带 `client_uuid` 幂等；处理 `40101`（清 token 回登岛）与 `42901`（限流，不自动重试）。图片一律 `GET /api/images/{key}`（走代理），不映射静态目录。

---

## 7. 工程结构

```
D:\island\web\
├─ index.html
├─ vite.config.ts            # react 插件 + /api 开发代理
├─ package.json
├─ .env.development          # VITE_API_BASE=/api
└─ src/
   ├─ main.tsx / App.tsx      # 入口 + 路由 + 主题 Provider
   ├─ pages/
   │  ├─ Home.tsx             # 首页：海水波动 + 打招呼
   │  ├─ StoryFeed.tsx        # 篝火故事流
   │  ├─ StoryDetail.tsx      # 故事详情
   │  └─ Keeper.tsx           # 守岛人
   ├─ components/
   │  ├─ SeaWaves.tsx         # 海水波动 Canvas（接海况）
   │  ├─ Typewriter.tsx       # 终端逐行问候
   │  ├─ MoodPicker.tsx       # 海况胶囊选择
   │  ├─ KeeperCard.tsx       # 守岛人角落玻璃卡
   │  ├─ NumberNav.tsx        # 01/02/03/04 编号导航
   │  ├─ Glass.tsx            # 玻璃卡片/按钮/胶囊/小标题
   │  ├─ Atmosphere.tsx       # 星野/雾层/呼吸光晕
   │  └─ NavBar.tsx           # 贴底毛玻璃导航（沉浸页不渲染）
   ├─ lib/
   │  ├─ apiClient.ts         # fetch 封装：解包 + token 注入 + 错误码
   │  ├─ tokenStore.ts        # token/用户信息 localStorage
   │  ├─ copyCache.ts         # /api/copy、/api/quotes 缓存 + 兜底
   │  ├─ moodTone.ts          # 海况 → 光色/波浪参数/问候
   │  └─ theme.ts             # 昼夜模式状态
   ├─ styles/
   │  └─ tokens.css           # tokens-glass-v3 → CSS 变量 + Tailwind v4 主题
   └─ assets/                 # 场景图（复用 app-harmony rawfile/img 同名图）
```

文件归位：不动 `backend/`、`app-harmony/`、`materials/` 任何已有文件；Web 端集中在新的 `web/` 目录；新增页面同步更新 `CODE-MAP.md`。

---

## 8. 分阶段开发计划

> 每阶段完成后必须能在本机 `npm run dev` 打开看到对应效果，再进入下一阶段。

### Phase 0 · 环境打通
- 任务：建 `web/` Vite+React+TS 工程；装 Tailwind v4 / React Router / Framer Motion；配 `/api` 代理；确认后端 8080 与 MySQL 已起。
- 验收：浏览器开 `http://localhost:5173`，能调通 `GET /api/health` 并显示 UP；`POST /api/auth/guest` 能拿到 token。

### Phase 1 · 公共层 + 设计 token
- 任务：把 `tokens-glass-v3` 落成 `tokens.css`；实现 `apiClient / tokenStore / copyCache / moodTone / theme`；做 `Glass`、`Atmosphere`、`NavBar` 与布局壳。
- 验收：主题变量生效（夜色玻璃质感）；apiClient 能解包并注入 token；copyCache 能取到文案并带兜底。

### Phase 2 · 首页（核心，投入最多）
- 任务：实现 `SeaWaves`（多层正弦波 + 海况联动 + 降级）；`Typewriter` 逐行问候；`MoodPicker` 选海况并 `POST /moods`；`KeeperCard` 角落玻璃卡（只问一次 + localStorage）；`NumberNav` 编号导航；接入 `/api/copy`、`/api/quotes`。
- 验收：海面随四种海况明显变化；打字机逐行出现；选海况后海面+问候同步变；守岛人卡只主动问一次且记住选择；reduced-motion 下不晕。

### Phase 3 · 核心页
- 任务：篝火故事流（标签筛选 + 混排 + 游标分页）；故事详情（三幕 + 沉浸 + 三互动 + 留言 + 举报）；守岛人（三模式 + 对话 + 熔断热线）。
- 验收：列表数据真实来自后端；详情能互动/留言；守岛人能对话，命中熔断时正确展示热线。

### Phase 4 · 打磨
- 任务：页面转场（按 tokens §9，方向区分、不弹跳）；呼吸光晕；昼夜切换；响应式；性能（rAF 暂停、blur 克制、首屏光源 ≤2）。
- 验收：转场方向各异且流畅；19:00–06:00 自动星夜可手切；窄屏不溢出；无明显掉帧。

---

## 9. 总验收标准（本地）
1. `npm run dev` 打开 `http://localhost:5173` 即可完整体验首期四页，无需任何部署。
2. 首页海水波动随海况联动，打字机问候 + 守岛人玻璃卡 + 编号导航齐全。
3. 所有文案/语录/图片来自后端接口，未写死；接口失败有本地兜底。
4. 视觉符合 tokens-glass-v3：夜色玻璃、无大面积纯白、无纯黑描边、无弹跳旋转。
5. 数据真实打通：登岛、记海况、读故事、互动、留言、守岛人对话均落库。

---

## 10. 风险与红线
- **性能**：Canvas 重绘 + 大面积 blur 叠加易掉帧——波形用 rAF 且页面隐藏即暂停；blur 只给导航/页头/首屏主卡/守岛人卡；同屏呼吸光源 ≤2。
- **降级**：`prefers-reduced-motion` 必须降级，海浪不得造成眩晕。
- **跨域**：本地用代理即可，不要为了本地开发去改后端；只有对外部署才补 CORS。
- **内容不写死**：文案/语录/他人回应一律从库里取。
- **风格红线**：不大面积纯白、不纯黑描边、不弹跳旋转、不一摞等宽等高卡、像素字不扩散到正文。
- **守岛人文案**：不说教、不列清单、不承诺疗效；熔断给热线。
- **工程纪律**：不动已有文件；新增页面同步 `CODE-MAP.md`；不改接口契约（要改先改 API 文档）。

---

## 11. 给 AI 的执行要点

**先做 Phase 0，把 `web/` 工程和 `/api` 代理跑通，在本机看到 health 返回 UP，再按 Phase 1→4 推进。首页的海水波动是核心亮点，用 Canvas 2D 多层正弦波实现，并与「今日海况」联动；整体保持夜色玻璃 + 终端/编辑式排版秩序。所有内容从后端接口取。本期只在本机运行，不部署。**
