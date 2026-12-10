# Island API 契约 v1.0（MVP）

- 日期：2026-11-07
- 状态：P3 实现依据。后端与客户端都必须以本文件为准；改契约先改本文件。
- 基地址：`http://<host>:8080/api`
- 编码：`application/json; charset=utf-8`，时间用 `ISO-8601`（`2026-11-07T21:00:00+08:00`）

## 0. 约定

### 0.1 统一响应包

```json
{ "code": 0, "message": "ok", "data": { } }
```

错误示例：

```json
{ "code": 40101, "message": "登录已失效", "data": null }
```

| code | 含义 |
|---|---|
| 0 | 成功 |
| 40001 | 参数校验失败 |
| 40101 | 未登录 / token 失效 |
| 40301 | 无权限 |
| 40401 | 资源不存在 |
| 40901 | 状态冲突（如重复提交） |
| 42901 | 频率限制 |
| 50000 | 服务端异常 |

### 0.2 鉴权

- 请求头：`Authorization: Bearer <token>`
- token 结构：`base64url(<userId>.<expEpochSec>) + "." + hmacSha256Hex(前段, secret)`，密钥取环境变量 `APP_TOKEN_SECRET`，默认 `island-dev-secret`。
- 有效期 7 天。MVP 不引入 JWT 库、不做 refresh token。

### 0.3 游标分页

- 请求：`?cursor=<上一页最后一条 id>&limit=10`
- 响应：`{ "items": [], "nextCursor": 12, "hasMore": true }`
- 第一页不传 `cursor`；`nextCursor` 为 `null` 时表示没有下一页。

### 0.4 幂等

`client_uuid` 为客户端生成的 32 位随机串。同一用户重复提交相同 `client_uuid` 时，返回已存在记录，不报错、不重复写。

### 0.5 枚举

| 字段 | 值 |
|---|---|
| `moodCode` | `sunny_breeze` / `sea_fog` / `undercurrent` / `storm` |
| `postType` | 1 篝火故事 / 2 漂流瓶 |
| `postStatus` | 0 草稿 / 1 待审 / 2 已发布 / 3 驳回 / 4 下架 |
| `interactionType` | 1 激起浪花 / 2 为 TA 添柴 / 3 收进木匣 |
| `keeperMode` | `hug_only` / `sort_out` / `read_story` |
| `reportTargetType` | 1 内容 / 2 用户 |

## 0.6 HarmonyOS 客户端兼容

HarmonyOS 的 `http.RequestMethod` 枚举**不含 PATCH**（也不能用字符串强转绕过，native 层会校验）。因此：

| 契约里的 PATCH 接口 | 服务端额外接受 | 客户端实际使用 |
|---|---|---|
| `PATCH /users/me` | `POST /users/me`（同路径同请求体） | POST |
| `PATCH /selfcare/records/{id}/finish` | `POST /selfcare/records/{id}/finish` | POST |

实现方式：`@RequestMapping(value = "…", method = { PATCH, POST })`，两种方法等价。其他 HTTP 方法客户端正常使用。

## 1. 接口清单

### 1.1 身份

| 方法 | 路径 | 说明 | 鉴权 |
|---|---|---|---|
| POST | `/auth/guest` | 游客登岛，创建用户并下发 token | 否 |
| GET | `/users/me` | 当前用户 | 是 |
| PATCH | `/users/me` | 改昵称/简介 | 是 |

`POST /auth/guest`

```json
// 请求
{ "nickname": "晚风里的岛民" }
// 响应 data
{ "token": "…", "expiresAt": "2026-11-14T21:00:00+08:00",
  "user": { "id": 1, "userNo": "ISL-000001", "nickname": "晚风里的岛民", "bio": null } }
```

`nickname` 可省略，服务端生成 `岛民·xxxx`。`userNo` 格式 `ISL-` + 6 位序号。

### 1.2 标签

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/tags` | 全部启用标签 |

```json
{ "items": [ { "id": 1, "code": "exam_postgrad", "name": "考研", "group": 2 } ] }
```

### 1.3 今日海况

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/moods` | 记录一次海况 |
| GET | `/moods?limit=30` | 最近海况，倒序 |

```json
// POST 请求
{ "clientUuid": "a1b2…", "moodCode": "sea_fog", "intensity": 60, "note": "今天有点累" }
// 响应 data
{ "id": 12, "moodCode": "sea_fog", "intensity": 60, "note": "今天有点累",
  "recordedDate": "2026-11-07", "occurredAt": "2026-11-07T21:00:00+08:00" }
```

`intensity` 默认 50，范围 1–100；`note` ≤255 字符。

### 1.4 拾贝

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/glimmers` | 记一枚微光（胶囊或自由书写至少一个） |
| GET | `/glimmers?cursor=&limit=20` | 时间线，倒序 |
| DELETE | `/glimmers/{id}` | 删除（软删） |

```json
// POST 请求
{ "clientUuid": "c3d4…", "capsuleCode": "quick_water", "content": null, "moodCode": "sunny_breeze" }
// 响应 data
{ "id": 33, "capsuleCode": "quick_water", "content": null,
  "moodCode": "sunny_breeze", "noteDate": "2026-11-07" }
```

`capsuleCode` 与 `content` 至少给一个；`content` ≤2000 字符。

### 1.5 篝火故事与漂流瓶

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/posts` | 创建（直接带 `submit=true` 则同时提交） |
| POST | `/posts/{id}/submit` | 草稿提交审核 |
| GET | `/posts/feed?cursor=&limit=10&tagId=` | 已发布内容流 |
| GET | `/posts/{id}` | 详情（含互动数与我是否互动过） |
| GET | `/posts/mine?cursor=&limit=10` | 我发布的（含草稿/待审/驳回） |
| PUT | `/posts/{id}/interactions/{type}` | 添加互动，幂等 |
| DELETE | `/posts/{id}/interactions/{type}` | 取消互动，幂等 |

`POST /posts`

```json
{
  "clientUuid": "e5f6…",
  "postType": 1,
  "title": "那年冬天，我把准考证折成了船",
  "stageReef": "……",
  "stageAnchor": "……",
  "stageCoast": "……",
  "quote": "不必时刻破浪",
  "isAnonymous": true,
  "tagIds": [1, 11],
  "submit": true
}
// 响应 data
{ "id": 7, "status": 2, "postNo": "ISL-P-000007" }
```

- `postType=1` 时 `title`、`stageReef`、`stageAnchor`、`stageCoast` 必填；`postType=2` 时 `content` 必填、其余可空。
- `quote` ≤45 字符；`tagIds` 最多 3 个。
- 提交时做机器审核：命中 `safety_keyword` 且 `risk_level>=3` → `status=1` 待审；否则 `status=2` 直接发布。审核结论写入 `community_post.review_note`（如 `auto-pass` / `held:risk_level=3`）。

`GET /posts/feed` 的 item：

```json
{ "id": 7, "postNo": "ISL-P-000007", "postType": 1,
  "title": "那年冬天，我把准考证折成了船",
  "excerpt": "把书合上那天，雪下得很轻",
  "quote": "不必时刻破浪",
  "authorAlias": "岛民·0421", "isAnonymous": true,
  "tags": [ { "id": 1, "name": "考研" } ],
  "waveCount": 128, "fireCount": 42,
  "publishedAt": "2026-11-06T22:14:00+08:00" }
```

`GET /posts/{id}` 在 item 基础上增加：`stageReef` / `stageAnchor` / `stageCoast` / `content`、`myInteractions`（`[1,2]`）。

互动响应：

```json
{ "type": 1, "count": 129, "active": true }
```

### 1.6 避风湾

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/selfcare/activities` | 启用活动（呼吸/五感/音景） |
| POST | `/selfcare/records` | 开始一次活动 |
| PATCH | `/selfcare/records/{id}/finish` | 结束并记录时长 |

```json
// GET activities data
{ "items": [ { "id": 2, "code": "box_4444", "type": 1, "name": "箱式呼吸",
  "description": "吸气四拍…", "config": { "inhale_sec": 4, "hold1_sec": 4, "exhale_sec": 4, "hold2_sec": 4, "cycles": 4 } } ] }

// POST records
{ "clientUuid": "g7h8…", "activityId": 2, "startedAt": "2026-11-07T21:00:00+08:00" }
// 响应 data
{ "id": 55 }

// PATCH finish
{ "endedAt": "2026-11-07T21:03:10+08:00", "isCompleted": true }
```

`config` 由服务端把 `config_json` 解析成对象返回，客户端不再二次解析字符串。

### 1.7 守岛人

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/keeper/sessions` | 开始一次对话 |
| POST | `/keeper/sessions/{id}/messages` | 发一条，返回守岛人回复 |
| GET | `/keeper/sessions/{id}/messages?afterSeq=0` | 拉历史 |

```json
// POST sessions
{ "mode": "hug_only", "moodRecordId": 12 }
// 响应 data
{ "sessionId": 3, "sessionNo": "ISL-K-000003", "mode": "hug_only" }

// POST messages
{ "clientUuid": "i9j0…", "content": "今天真的撑不住了" }
// 响应 data
{
  "userMessage": { "seqNo": 1, "role": 1, "content": "今天真的撑不住了", "createdAt": "…" },
  "reply": { "seqNo": 2, "role": 2, "content": "……", "finishStatus": 1 },
  "riskLevel": 1,
  "blocked": false,
  "hotline": null
}
```

熔断时：

```json
{ "blocked": true, "riskLevel": 4, "reply": null,
  "hotline": { "name": "全国统一心理援助热线", "phone": "12356", "serviceHours": "7×24小时" } }
```

- 用户消息先做安全匹配；`risk_level>=4` 或 `action_code=2` → 熔断，不调用模型，写 `safety_event`。
- 回复来源：`KeeperModelClient` 接口。MVP 提供 `RuleBasedKeeperModelClient`（无 API Key 也能演示：按模式 + 召回故事拼装），真实大模型实现留接口。
- 回复内容必须遵守 `docs/design/tokens.md §6` 文案规范：不说教、不列清单、不承诺疗效。
- `read_story` 模式会召回 1 篇已发布故事，返回 `referencePostId`。

### 1.8 安全与举报

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/safety/hotlines` | 启用的援助热线 |
| POST | `/reports` | 举报内容或用户 |
| POST | `/blocks/{userId}` | 拉黑 |
| DELETE | `/blocks/{userId}` | 取消拉黑 |

```json
// POST reports
{ "targetType": 1, "targetId": 7, "reasonCode": "harassment", "description": "…" }
// 响应 data
{ "id": 4 }
```

`reasonCode`：`harassment` / `privacy` / `spam` / `self_harm` / `other`。

## 2. 客户端页面与接口映射

| 页面 | 用到接口 |
|---|---|
| 登岛 Cover | `POST /auth/guest` |
| 海岸首页 Home | `GET /users/me`、`POST /moods`、`GET /posts/feed?limit=1` |
| 篝火故事流 StoryFeed | `GET /posts/feed`、`GET /tags` |
| 故事详情 StoryDetail | `GET /posts/{id}`、`PUT/DELETE /posts/{id}/interactions/{type}`、`POST /reports` |
| 拾贝 Glimmer | `POST /glimmers`、`GET /glimmers` |
| 避风湾 Cove | `GET /selfcare/activities`、`POST /selfcare/records`、`PATCH …/finish` |
| 守岛人 Keeper | `POST /keeper/sessions`、`POST …/messages`、`GET /safety/hotlines` |
| 发表故事 StoryCompose | `POST /posts` |

## 3. 非目标

- 不做管理端接口（审核通过改为服务端机器审核自动放行；人工审核留到 v1.1）。
- 不做关注流、私聊、评论、热榜。
- 不做 refresh token、不做多端登录态管理。
