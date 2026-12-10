# 后端模块详解（backend/）

> 这份文档解释 `backend/` 里每个模块是干什么的、代码在哪、对应哪些表和接口，以及怎么加新功能。
> 配套阅读：[`WEB-STRUCTURE.md`](WEB-STRUCTURE.md)（前端）、[`CODE-MAP.md`](CODE-MAP.md)（快速索引）、[`API-spec.md`](api/API-spec.md)（接口契约）。
> 当前规模：**268 个 Java 文件**，30 张表，28 个 Controller，15 项 JUnit 测试。

---

## 0. 一句话结构

```
HTTP 请求
  → TokenFilter / AdminTokenFilter（解析 user token / admin token）
  → Controller（@RestController，只做参数校验和路由）
  → Service（业务规则、事务、权限）
  → Repository（Spring Data JPA）
  → MySQL（island_v2）
  → ApiResponse{code,message,data} 原样返回
```

所有接口统一返回 `{code, message, data}`；错误码集中在 `common/api/ErrorCode`，异常由 `GlobalExceptionHandler` 转成统一格式。

---

## 1. 目录树

```
backend/
├─ pom.xml                       Maven：Spring Boot 3.5 / Java 17 / JPA / MySQL / Validation
├─ .env.local                    本机数据库连接（不进仓库）
├─ src/main/resources/
│  └─ application.yml            端口、数据源、JPA(validate)、限流、定时任务间隔
├─ src/main/java/com/island/
│  ├─ IslandApplication.java     启动类
│  ├─ common/                    公共基座：响应、错误码、鉴权、限流、工具
│  ├─ user/                      游客 / 注册 / 登录 / 资料
│  ├─ community/                 社区：故事、留言、互动、标签、通知、举报、拉黑、关注、海湾、笔友、私信
│  ├─ self/                      自我：海况、拾贝、避风湾、灯塔来信、月度来信
│  ├─ keeper/                    守岛人会话（真人接待）
│  ├─ safety/                    安全规则（关键词、热线、安全事件）
│  ├─ admin/                     管理员后台（账号、守岛人接线台、内容审核、举报台账）
│  ├─ copy/ quote/ image/        文案 / 语录 / 图片库
│  └─ health/                    健康检查
├─ src/test/java/com/island/     6 个测试类（契约级）
└─ target/                       构建产物（不进仓库）
```

---

## 2. 分层规则（新代码必须遵守）

| 层 | 位置 | 规则 |
|---|---|---|
| Controller | `模块/web/*Controller.java` | 只写路由、`@Valid`、取 `@CurrentUser/@CurrentAdmin`；不写业务 |
| Service | `模块/service/*Service.java` | 业务规则、事务边界、权限判断、错误抛出 |
| Repository | `模块/repository/*Repository.java` | 只写查询；复杂查询用 `@Query`，不要写业务 |
| Domain | `模块/domain/*.java` | JPA 实体 + 枚举；枚举用 `AttributeConverter` 落库 |
| DTO | `模块/dto/*.java` | `record` 请求/返回体；对外字段一旦发布就不要改名 |
| 模块说明 | `模块/package-info.java` | 每个包第一行的模块职责（IDE 包视图可读） |
| 迁移 | `materials/database/migration-vX.Y-*.sql` | 表结构变更必须单独迁移，不改 `island_v2_schema.sql` 历史部分 |

命名：`XxxController / XxxService / XxxRepository / XxxView / XxxRequest`；实体不带后缀。

---

## 3. 模块总表

| 模块 | 包 | 文件数 | 职责一句话 | 主要表 | API 前缀 |
|---|---|---:|---|---|---|
| 公共基座 | `common/` | 21 | 响应、错误码、用户/管理员 token、限流、时间/编号工具 | — | — |
| 用户 | `user/` | 26 | 游客、注册、登录、资料、找岛民/关注列表、头像/相册/隐私 | `app_user`、`app_user_credential`、`user_photo` | `/api/auth/*`、`/api/users/*` |
| 故事 | `community/post/` | ~25 | 创建、机器/人工审核、流、详情、编辑下架、搜索 | `community_post` | `/api/posts/*`、`/api/search` |
| 留言 | `community/comment/` | 10 | 留言、回复某条、删除 | `app_post_comment` | `/api/posts/{id}/comments` |
| 互动 | `community/interaction/` | 5 | 浪花 / 添柴 / 木匣 | `community_interaction` | `/api/posts/{id}/interactions/{type}` |
| 标签 | `community/tag/` | 6 | 标签列表与内容标签关联 | `community_tag`、`community_post_tag` | `/api/tags` |
| 通知（回声） | `community/notification/` | 8 | 互动/审核/来信/守岛人/私信通知 | `app_notification` | `/api/notifications/*` |
| 举报 | `community/report/` | 7 | 用户提交举报（内容/用户/私聊） | `community_report` | `/api/reports` |
| 拉黑 | `community/relation/` | 5 | 双向拉黑 | `user_block` | `/api/blocks` |
| 关注 | `community/follow/` | 6 | 单向关注、关注数 | `user_follow` | `/api/users/{userNo}/follow` |
| 同频海湾 | `community/bay/` | 5 | 在线光点（内存态，不落库） | — | `/api/bay/*` |
| 笔友信箱 | `community/penpal/` | 13 | 递灯结缘、一天一封慢信、微光 | `app_pen_light`、`private_conversation`、`private_message` | `/api/pens/*` |
| 私信 | `community/privatemessage/` | 6 | 即时双人私聊（复用笔友会话表） | `private_conversation`、`private_message` | `/api/messages/*` |
| 海况 | `self/mood/` | 7 | 今日海况记录 | `self_mood_record` | `/api/moods` |
| 拾贝 | `self/glimmer/` | 7 | 微光记录、胶囊、时间线 | `self_glimmer_note` | `/api/glimmers` |
| 避风湾 | `self/care/` | 8 | 呼吸/五感活动配置与练习记录 | `self_care_activity`、`self_care_record` | `/api/selfcare/*` |
| 灯塔来信 | `self/letter/` | 8 | 给未来写信、到期扫描、拆信 | `app_letter` | `/api/letters` |
| 月度来信 | `self/monthly/` | 4 | 按自然月汇总生成一封信（不落库） | — | `/api/monthly-letter` |
| 守岛人 | `keeper/` | 12 | 会话、消息、安全熔断（真人回复） | `ai_keeper_session`、`ai_keeper_message` | `/api/keeper/sessions` |
| 安全 | `safety/` | 13 | 关键词规则、热线、安全事件 | `safety_keyword`、`safety_hotline`、`safety_event` | `/api/safety/hotlines` |
| 管理员后台 | `admin/` | 12 | 管理员登录、守岛人接线台、内容审核、举报台账 | `admin_account` | `/api/admin/*` |
| 文案/语录/图片 | `copy/ quote/ image/` | 19 | `/api/copy`、`/api/quotes`、`/api/images` | `app_copy`、`app_quote`、`app_image` | 对应前缀 |
| 健康检查 | `health/` | 2 | `/api/health`（含数据库连通探测） | — | `/api/health` |

> 文件数会随功能变化；以实际目录为准。

---

## 4. 关键设计

### 4.1 用户身份（游客 + 注册）

- 第一次进入 Web/App → `POST /api/auth/guest` 建 `app_user` 并返回 7 天 token。
- 注册 = `app_user` + `app_user_credential`（PBKDF2-SHA256，120k 迭代，16 字节盐，不存明文）。
- token 载荷 `base64url(userId.exp) + "." + HMAC-SHA256`；`TokenFilter` 解析后放 request attribute，`@CurrentUser` 取值。
- **游客也能写故事**（限一篇），但留言/木匣/灯塔/笔友/私信/关注需要注册：`RegisteredUserGuard` 查询是否存在凭证，没有就 40301。

### 4.2 管理员身份（完全分开）

- 独立表 `admin_account`（管理员不写 `app_user`，不占用户 token）。
- 管理员 token 前缀 `a:`，用同一密钥不同载荷；`AdminTokenFilter` + `@CurrentAdmin` 只对后台接口生效。
- 用户 token 访问 `/api/admin/**` → 40101；管理员 token 访问用户接口同样不被识别。
- `AdminBootstrap` 首次启动建号（`APP_ADMIN_USERNAME/APP_ADMIN_PASSWORD/APP_ADMIN_DISPLAY_NAME`），密码只存摘要。

### 4.3 幂等与限流

- 写操作带 `clientUuid`：重复提交返回第一次的结果（故事、留言、避风湾记录、私信）。
- `RateLimitInterceptor` 对 `/api/**` 写操作 30 次/分钟、搜索 60 次/分钟（IP 维度）。
- 登录连续失败 5 次锁 10 分钟（用户与管理员各自实现）。

### 4.4 审核状态机

```
草稿(0) → 提交 → 机器审核
                   ├─ 命中 risk>=3 → 待审(1) → 人工通过 → 已发布(2)
                   │                          └ 人工驳回 → 未通过(3) → 作者可修改后重新提交
                   └─ 未命中 → 已发布(2)
已发布(2) → 管理员下架 → 已下架(4)（可再通过恢复）
```

- 机器规则：`safety_keyword` 命中且 `risk_level>=3` 才拦；`action_code=2` 或 risk>=4 时守岛人/留言走热线熔断。
- 人工审核：`/api/admin/moderation/posts/{id}/review`（approve/reject）与 `/offline`；通过/驳回都会给作者写 `review_pass` / `review_reject` 回声。

### 4.5 守岛人状态机

```
新会话 service_mode=3（待接入）
  → 用户发第一句：系统自动回「我在。先坐一会儿，我慢慢看。」
  → 管理员在后台回复：service_mode=2（人工中），消息写 admin_id
  → 管理员结束会话：status=2（已结束）
```
- 不再生成 AI 内容（AI 客户端代码已删除）；历史数据里的 service_mode=1 只作为记录存在。
- 命中高风险关键词仍优先返回热线卡（不进入人工回复链路）。

### 4.6 关注 / 私信 / 笔友

- 关注：`user_follow(follower_id, followed_id)` 单向；反向存在即互关；只能关注注册用户。
- 私信：双人会话按 `(low_id, high_id)` 唯一；消息即时（`deliver_at=now`），笔友慢信共用同一会话，但未到 `deliver_at` 的内容不可见。
- 笔友：递灯 → 接灯 → 会话；一天一封，次日 07:00 由 `PenPalDeliveryScheduler` 投递并写通知。

### 4.7 定时任务

| 任务 | 类 | 间隔 | 作用 |
|---|---|---|---|
| 灯塔来信投递 | `self/letter/service/LetterDeliveryScheduler` | 60s | 到期信置为可拆、写 `letter_arrived` 通知 |
| 笔友慢信投递 | `community/penpal/service/PenPalDeliveryScheduler` | 60s | 到期慢信可见、写 `pen_letter` 通知 |

---

## 5. 模块详解

### 5.1 `common/` 公共基座

| 子包 | 文件 | 说明 |
|---|---|---|
| `api/` | `ApiResponse`、`ApiException`、`ErrorCode`、`CursorPage`、`Items`、`GlobalExceptionHandler` | 统一响应/错误码/分页 |
| `auth/` | `TokenService`、`TokenFilter`、`CurrentUser`、`CurrentUserArgumentResolver`、`AdminTokenFilter`、`CurrentAdmin`、`CurrentAdminArgumentResolver`、`WebConfig` | 用户/管理员双 token 体系 |
| `rate/` | `RateLimitInterceptor`、`InMemoryRateLimiter` | 写入/搜索限流 |
| `support/` | `BusinessNoGenerator`、`Times`、`AnonymousNames` | 业务编号、时区时间、匿名别名 |
| `persistence/` | `BooleanTinyintConverter` | 布尔落 tinyint |

### 5.2 `user/` 账号与资料

- `web/AuthController`：`POST /api/auth/guest|register|login`
- `web/UserController`：`GET/POST /api/users/me`（资料、改昵称简介）
- `web/UserProfileController`：`GET /api/users/{userNo}`、`/posts`、`/search`、`/me/following`、`/me/followers`、`POST/DELETE /api/users/{userNo}/follow`
- `web/UserMediaController`：头像、相册、隐私（`POST/DELETE /api/users/me/avatar`、`GET /api/users/avatar/{file}`、`POST/DELETE /api/users/me/photos`、`GET /api/users/{userNo}/photos`、`GET .../photos/{id}/file`、`PUT /api/users/me/privacy`）
- `service/AccountService`：注册/登录/失败锁定；`UserService`：游客建号、token 签发；`UserProfileService`：公开资料与关注列表；`UserMediaService`：头像/相册文件读写、权限判断、隐私更新
- `domain/UserPhoto` + `repository/UserPhotoRepository`：相册元数据（文件名/类型），文件在 `backend/uploads/user/`
- 文件合并：`UserViews`（资料/找岛民/关注列表）、`UserMediaViews`（相册/隐私请求返回体）

### 5.3 `community/post/` 故事

- `web/PostController`：创建、提交、更新、删除、feed、following、collected、mine、detail、互动
- `web/SearchController`：`GET /api/search?q=`
- `service/PostService`：主逻辑；`PostReviewService`：机器审核（risk>=3 待审，否则发布）
- 表：`community_post`（auth、状态、三幕/正文、匿名、别名、审核字段）
- 审核字段：`status / review_note / reviewed_by / reviewed_at / published_at`

### 5.4 `community/comment/` 留言（含回复）

- 接口：`POST/GET /api/posts/{postId}/comments`、`DELETE .../{commentId}`
- `parent_id` 支持回复某一条；仍一层平铺展示，返回 `parentAlias`
- 留言必须注册；risk>=3 直接拒绝

### 5.5 `community/interaction/` 互动

- 三种：浪花(1) / 添柴(2) / 木匣(3)；木匣需注册
- 表 `community_interaction(post_id, user_id, interaction_type)`；通知通过 `NotificationService.onInteraction`

### 5.6 `community/notification/` 回声

- 类型：`wave/fire/collect/review_pass/review_reject/letter_arrived/pen_light/pen_letter/keeper_reply/private_message`
- 写通知统一走 `NotificationWriter`（独立事务），`NotificationService` 负责文案/匿名处理

### 5.7 `community/report/` 举报

- `POST /api/reports`（targetType 1 内容 / 2 用户 / 3 私聊；reasonCode 枚举；需注册）
- 后台通过 `/api/admin/moderation/reports` 读取与处理

### 5.8 `community/follow/` 关注

- 表 `user_follow`；接口在 `user/UserProfileController`；`FollowService` 提供状态/关注/取关

### 5.9 `community/bay/` 同频海湾

- 纯内存在线态（8s 心跳、30s 过期），`GET /api/bay/state` 下发光点与呼吸节拍

### 5.10 `community/penpal/` 笔友

- `app_pen_light` 递灯；`private_conversation/private_message` 慢信；`PenPalDeliveryScheduler` 投递
- 一天一封、次日 07:00 送达；微光 `read_light_at`

### 5.11 `community/privatemessage/` 私信

- 按岛号开会话（双方注册）；即时消息直达；写 `private_message` 通知
- 复用笔友会话表，不新建表

### 5.12 `self/` 自我模块

| 子包 | 接口 | 说明 |
|---|---|---|
| `mood` | `/api/moods` | 今日海况（唯一约束：一天一条） |
| `glimmer` | `/api/glimmers` | 拾贝，胶囊码由客户端定义 |
| `care` | `/api/selfcare/activities`、`records`、`finish` | 避风湾活动与记录 |
| `letter` | `/api/letters` | 灯塔来信；需注册；到期扫描 |
| `monthly` | `/api/monthly-letter` | 实时汇总生成月度信，不落库 |

### 5.13 `keeper/` 守岛人

- `KeeperController`：建会话、发消息、历史、会话详情
- `KeeperService`：新会话待接入、首句系统确认、风险熔断、历史轮询
- 表：`ai_keeper_session`（service_mode、assigned_admin_id）、`ai_keeper_message`（role、admin_id、risk_level、is_blocked）

### 5.14 `safety/` 安全

- `SafetyRuleService`：关键词匹配（按 risk_level/action_code 取最高）
- `HotlineController`：`GET /api/safety/hotlines`
- `SafetyEventService`：熔断事件落库
- 表：`safety_keyword`、`safety_hotline`、`safety_event`

### 5.15 `admin/` 管理员后台

| 子包 | 内容 |
|---|---|
| `domain/` | `AdminAccount` 实体 |
| `repository/` | `AdminAccountRepository` |
| `service/` | `AdminAuthService`（登录/改密/失败锁定）、`AdminBootstrap`（首次建号） |
| `web/` | `AdminAuthController`：`/api/admin/auth/login|me|password` |
| `keeper/` | `AdminKeeperService` + `AdminKeeperController`：会话列表/详情/回复/结束（DTO 合并为 `AdminKeeperViews`） |
| `moderation/` | `AdminModerationService` + `AdminModerationController`：内容审核、举报台账（DTO 合并为 `ModerationViews`） |

后台接口一览：

```
POST /api/admin/auth/login
GET  /api/admin/auth/me
POST /api/admin/auth/password
GET  /api/admin/keeper/sessions?scope=open|all
GET  /api/admin/keeper/sessions/{id}
POST /api/admin/keeper/sessions/{id}/reply
POST /api/admin/keeper/sessions/{id}/close
GET  /api/admin/moderation/summary
GET  /api/admin/moderation/posts?status=pending|published|rejected|offline|all
GET  /api/admin/moderation/posts/{id}
POST /api/admin/moderation/posts/{id}/review      {action: approve|reject, note}
POST /api/admin/moderation/posts/{id}/offline     {note}
GET  /api/admin/moderation/reports?status=open|handled|rejected|all
POST /api/admin/moderation/reports/{id}/handle    {action: handled|rejected, note}
```

### 5.16 其它

| 包 | 作用 |
|---|---|
| `copy/` | 界面文案配置，`GET /api/copy` |
| `quote/` | 语境语录，`GET /api/quotes` |
| `image/` | 图片库元数据与文件，`GET /api/images` |
| `health/` | `GET /api/health`：应用、数据库连通、表数量 |

---

## 6. 数据表总览（29 张）

| 分组 | 表 |
|---|---|
| 账号 | `app_user`、`app_user_credential`、`admin_account`、`user_photo`（相册元数据） |
| 内容 | `community_post`、`community_post_tag`、`community_tag`、`app_post_comment`、`community_interaction`、`community_report` |
| 社交 | `user_follow`、`user_block`、`private_conversation`、`private_message`、`app_pen_light` |
| 自我 | `self_mood_record`、`self_glimmer_note`、`self_care_activity`、`self_care_record`、`app_letter` |
| 守岛人 | `ai_keeper_session`、`ai_keeper_message`、`ai_prompt_template` |
| 通知 | `app_notification` |
| 安全 | `safety_keyword`、`safety_hotline`、`safety_event` |
| 配置 | `app_copy`、`app_quote`、`app_image` |

迁移顺序：`island_v2_schema.sql` → `migration-v2.2` … `v2.11`（见 `materials/database/`；v2.11 是用户头像/相册/隐私）。本机升级用 `materials/scripts/clean-test-data.sql` 前，先确认迁移已执行。

---

## 7. 新增一个后端功能的步骤（checklist）

1. 定接口和字段：写进 `materials/docs/api/API-vX.Y-*.md`（先文档后代码）。
2. 表结构变更：新增 `materials/database/migration-vX.Y-名称.sql`，本机执行并写进 `CODE-MAP`。
3. 建包：`模块/domain`、`repository`、`service`、`dto`、`web`、`package-info.java`。
4. 实体 → Repository → Service（事务/权限/错误码）→ Controller（`@CurrentUser` 或 `@CurrentAdmin`）。
5. 通知/限流/幂等按需接入（`NotificationWriter`、`clientUuid`、`RateLimitInterceptor`）。
6. 测试：`mvn test`；需要多表数据的写契约级测试。
7. 更新文档：本文件、`CODE-MAP.md`、`API-*.md`。
8. 前端接入：`web/src/lib/api.ts` 加函数 → 页面使用（见 `WEB-STRUCTURE.md`）。

---

## 8. 本次文件合并说明

| 合并项 | 原来 | 现在 |
|---|---|---|
| 守岛人接线台 DTO | 8 个文件 | `AdminKeeperViews.java`（8 个嵌套 record） |
| 内容审核/举报 DTO | 7 个文件 | `ModerationViews.java`（7 个嵌套 record） |
| 管理员登录/资料 DTO | 4 个文件 | `AdminAuthViews.java`（4 个嵌套 record） |
| 资料/找岛民/关注列表 DTO | 3 个文件 | `UserViews.java`（3 个嵌套 record） |
| 守岛人 AI 客户端 | 2 个文件（死代码） | 删除；守岛人只走真人回复 |

Java 文件：**283 → 263**（-20）；对外 JSON 字段完全没变。保留的原则：一个包里的**同类小记录**可以合并，但实体、Service、Controller、Repository 仍然一文件一职责，方便定位和改。
