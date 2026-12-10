# 岛屿 Island

> 一个不催你的慢社交社区：先安顿自己，再看别人的故事。

“岛屿”面向 18—30 岁、愿意表达但不想被评价的年轻人。它把社交做得慢一点：用户从海岸进入，在篝火读三幕故事或漂流瓶，用浪花、添柴、木匣三种克制的方式回应；再通过我的岛、拾贝、避风湾、灯塔来信、笔友慢信、守岛人，把情绪安顿下来。

> 允许自己暂时靠岸，直到准备好重新出海。

---

## 项目包含什么

| 目录 | 说明 |
|---|---|
| `web/` | Web 用户端 + 管理员后台，React 19 + TypeScript + Vite 7 |
| `backend/` | Spring Boot 3.5 + Java 17 + JPA，REST API |
| `app-harmony/` | HarmonyOS NEXT ArkTS 客户端（DevEco Studio） |
| `materials/database/` | 建表脚本、增量迁移、演示数据 |
| `materials/scripts/` | 启动、清理、演示数据生成脚本 |
| `materials/docs/` | 接口、模块、代码地图、设计决策 |

当前规模：

- 后端 **28 个 Controller、98 个接口、30 张表**
- Web 端 **24 条路由、22 个页面**
- 测试：**15 项 JUnit + 8 组 Playwright 验收脚本**
- 演示内容：8 篇三幕故事 + 15 条漂流瓶 + 10 条引语

## 主要功能

**用户端**

- 封面 / 游客进入 / 注册登录 / 找回身份
- 海岸：今日海况、天气氛围、岛屿地图
- 篝火：故事流、关注动态、标签、搜索、卡组阅读
- 故事详情：三幕正文、金句、浪花 / 添柴 / 木匣、留言与回复、举报、异步分享卡
- 写一段：三幕 / 漂流瓶、草稿、匿名、标签、提交审核
- 我的岛：我的故事与审核状态、木匣、拾贝、资料、头像、相册、隐私
- 慢生活：拾贝、避风湾、同频海湾、灯塔来信、笔友慢信、月度来信
- 社交：找岛民、关注、私信、消息、回声
- 守岛人：三种聊法、真人接线、风险内容热线

**管理员后台**

- 独立管理员登录与管理员 token
- 守岛人接线台：待接入 / 进行中 / 已结束，真人回复
- 内容审核：待审 / 通过 / 驳回 / 下架，留审核备注
- 举报台账：待处理 / 已处理 / 已驳回，可下架内容

**图片与隐私**

- 头像公开；相册文件必须走接口鉴权
- 资料 / 相册两级可见性：`0` 公开，`1` 仅自己
- 隐藏相册时，前端隐藏入口，文件接口返回 404；故事和私信权限不受影响

### 界面预览

| 海岸 | 篝火 | 后台审核 |
|---|---|---|
| <img src="materials/docs/design/web/home-new-copy.jpg" width="360" alt="海岸"> | <img src="materials/docs/design/web/feed-new-copy.jpg" width="360" alt="篝火"> | <img src="materials/docs/design/web/admin-posts.jpg" width="360" alt="后台审核"> |

> 截图来自演示环境；实际界面会随主题（昼夜）与内容状态变化。

## 技术架构

```mermaid
flowchart LR
  W[Web 用户端<br/>React 19 + Vite] --> API[Spring Boot API]
  A[管理后台<br/>独立管理员 token] --> API
  H[HarmonyOS 客户端<br/>ArkTS] --> API
  API --> DB[(MySQL 8<br/>30 张表)]
  API --> FS[(本地 uploads<br/>头像 / 相册 / 图片库)]
```

- **Web**：React 19、TypeScript、Vite 7、react-router-dom 7、Tailwind 4、framer-motion
- **后端**：Spring Boot 3.5、Java 17、Spring Data JPA、MySQL 8
- **鉴权**：自研 HMAC-SHA256 签名 token（不是标准 JWT），有效期 7 天；用户和管理员两套 token，通过 payload 前缀 `a:` 隔离
- **文件**：本地磁盘保存，数据库只保存文件名与元数据

## 快速启动

### 1. 环境

- JDK 17
- Maven 3.9+
- MySQL 8.0+
- Node.js 20+、npm
- 可选：DevEco Studio（只运行鸿蒙端时需要）

> 鸿蒙工程路径建议全 ASCII；包含中文的桌面/用户目录可能触发 hvigor 路径错误。

### 2. 数据库

先执行基础建表：

```bash
mysql -uroot -p < materials/database/island_v2_schema.sql
```

再按版本顺序执行增量迁移：

```bash
# 建议按文件名顺序逐个执行
mysql -uroot -p island_v2 < materials/database/migration-v2.2-notification.sql
mysql -uroot -p island_v2 < materials/database/migration-v2.3-account-quote-comment.sql
mysql -uroot -p island_v2 < materials/database/migration-v2.3b-quote-more.sql
mysql -uroot -p island_v2 < materials/database/migration-v2.4-copy.sql
mysql -uroot -p island_v2 < materials/database/migration-v2.5-image.sql
mysql -uroot -p island_v2 < materials/database/migration-v2.6-drop-unused.sql
mysql -uroot -p island_v2 < materials/database/migration-v2.7-letter.sql
mysql -uroot -p island_v2 < materials/database/migration-v2.8-pen-pal.sql
mysql -uroot -p island_v2 < materials/database/migration-v2.9-admin-social.sql
mysql -uroot -p island_v2 < materials/database/migration-v2.10-comment-reply.sql
mysql -uroot -p island_v2 < materials/database/migration-v2.11-user-media.sql
```

导入演示内容（可选）：

```bash
mysql -uroot -p island_v2 < materials/database/seed-demo.sql
```

### 3. 后端

在仓库根目录创建 `backend/.env.local`（该文件已被 `.gitignore` 忽略，不要提交）：

```dotenv
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=island_v2
DB_USERNAME=root
DB_PASSWORD=你的MySQL密码

# 生产环境必须设置；开发/测试环境不设置时会使用开发默认值
APP_TOKEN_SECRET=换成一串足够长的随机字符串

# 首次启动创建管理员时使用
APP_ADMIN_USERNAME=island
APP_ADMIN_PASSWORD=请设置一个强密码
APP_ADMIN_DISPLAY_NAME=岛主
```

启动：

```powershell
powershell -ExecutionPolicy Bypass -File materials/scripts/run-backend.ps1
```

或：

```bash
cd backend
mvn spring-boot:run
```

健康检查：

```text
GET http://127.0.0.1:8080/api/health
→ {"status":"UP","database":{"tableCount":30,...}}
```

### 4. Web 端

```bash
cd web
npm ci
npm run dev
```

打开 `http://localhost:5173`。Vite 会把 `/api` 代理到 `http://127.0.0.1:8080`，不需要改后端跨域配置。

生产构建：

```bash
cd web
npm run build
```

### 5. 管理员后台

打开：

```text
http://localhost:5173/admin/login
```

首次启动后端时，如果 `admin_account` 为空，会根据 `APP_ADMIN_USERNAME` / `APP_ADMIN_PASSWORD` 创建管理员；已有管理员时不会覆盖。部署前务必修改默认密码。

### 6. 鸿蒙 App（可选）

用 DevEco Studio 打开 `app-harmony/`，配置自动签名后运行模拟器。后端地址在：

```text
app-harmony/entry/src/main/ets/common/Config.ets
```

模拟器使用 `10.0.2.2:8080`，真机可使用本机局域网 IP，或用 `hdc rport tcp:8080 tcp:8080` 做端口反向映射。

## 测试与验收

后端：

```bash
cd backend
mvn test
```

Web：

```bash
cd web
npm run e2e          # 首期主链路
npm run features     # 功能链路
npm run admin        # 后台 / 守岛人 / 社交
npm run ux           # 个人中心 / 找岛民 / 留言回复
npm run moderation   # 关注动态 / 内容审核 / 举报
npm run media        # 头像 / 相册 / 隐私
npm run nav          # 站内转场
npm run music        # 音乐开关（需本地音乐文件）
npm run build        # 类型检查 + 构建
```

测试脚本会通过接口准备临时数据，执行后清理；不要在真实用户库上直接跑。

## 接口约定

- 统一响应：`{ "code": 0, "message": "ok", "data": ... }`
- 常用错误码：`40001` 参数错误、`40101` 登录失效、`40301` 需要登录/无权限、`40401` 不存在、`40901` 冲突、`42901` 限流、`50000` 服务错误
- 鉴权：`Authorization: Bearer <token>`；用户 token 与管理员 token 不能互相调用
- 写操作尽量携带 `clientUuid`，保证重复提交幂等
- 列表使用游标分页，不返回总页数

## 目录说明

```text
backend/                 Spring Boot 后端
  src/main/java/com/island/
    common/              统一响应、鉴权、限流、工具
    user/                用户、账号、资料、媒体
    community/           故事、标签、留言、互动、举报
    social/              关注、私信、笔友
    keeper/              守岛人会话
    self/                海况、拾贝、避风湾、灯塔、月度
    admin/               管理员与后台
web/                     React 用户端 + 管理后台
  src/pages/             页面
  src/components/        组件
  src/lib/               请求、会话、工具
  src/styles/            设计变量与页面样式
  public/                静态资源（场景图；音乐文件不在仓库中）
app-harmony/             HarmonyOS ArkTS 客户端
materials/database/      建表、迁移、演示数据
materials/scripts/       启动、清理、生成脚本
materials/docs/          代码地图、模块说明、决策记录
```

## 说明与边界

- **音乐文件未包含在仓库中**：`web/public/music/` 因版权原因不提交。页面可以正常运行，但音乐按钮可能没有声音。若本地需要，按 `web/src/lib/tracks.ts` 中的文件名把 mp3 放入该目录即可。
- 文件存储使用本地磁盘，多实例部署前需要替换为对象存储。
- 消息、回声与守岛人使用轮询，不含 WebSocket/SSE。
- 演示数据只用于展示，不包含真实用户数据；清理脚本见 `materials/scripts/clean-test-data.sql`。
- 鸿蒙端使用 DevEco Studio 构建，Web/后端不依赖鸿蒙环境。
- 本项目用于毕业设计展示与学习，不构成对第三方素材、音乐、字体的商用授权。

## 延伸阅读

- 代码地图：`materials/docs/CODE-MAP.md`
- Web 结构：`materials/docs/WEB-STRUCTURE.md`
- 后端模块：`materials/docs/BACKEND-MODULES.md`
- 关键设计决策：`materials/docs/decisions/`
