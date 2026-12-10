# API v1.1 增量（我的岛 / 回声 / 发现）

> 在 `API-spec.md` 基础上的新增与修改。基址、响应包、鉴权、游标分页规则不变。

## 1. 我的岛

### 1.1 我的木匣（收藏列表）

```http
GET /api/posts/collected?cursor=&limit=10
```

响应同 `GET /posts/feed` 的 `items`（`PostFeedItem`），仅返回我 `interaction_type=3` 的内容，按收藏时间倒序。
`nextCursor` 语义：上一页最后一条**收藏记录**对应的 `postId`，实现可用 `(created_at, post_id)` 复合游标，返回数字即可。

### 1.2 我的故事：补驳回原因

`GET /api/posts/mine` 的 item 增加两个字段：

```json
{ "reviewNote": "held:risk_level=3", "updatedAt": "2026-11-10T21:00:00+08:00" }
```

`reviewNote` 为空表示没有审核意见。

### 1.3 编辑与下架自己的内容

```http
PATCH /api/posts/{id}     # 仅作者本人，且状态为 0草稿 / 3驳回 时可改
DELETE /api/posts/{id}    # 作者本人；软删除（deleted_at），任何状态可下架
```

`PATCH` 请求体与 `POST /posts` 相同（`clientUuid` 可省略），改完仍是草稿；要重新提交再调 `POST /posts/{id}/submit`。

`DELETE` 响应：`{"code":0,"message":"ok","data":null}`。已发布的删除后不再出现在 feed，但通知里的标题快照仍可读。

## 2. 回声（通知）

```http
GET  /api/notifications?cursor=&limit=20
GET  /api/notifications/unread-count
POST /api/notifications/{id}/read
POST /api/notifications/read-all
```

列表 item：

```json
{
  "id": 12,
  "type": "fire",
  "actorAlias": "岛民·0421",
  "postId": 7,
  "postTitle": "那年冬天，我把准考证折成了船",
  "isRead": false,
  "createdAt": "2026-11-10T21:00:00+08:00"
}
```

`type` 取值：`wave`（有人激起浪花）、`fire`（有人添柴）、`collect`（有人收进木匣）、`review_pass`（故事通过）、`review_reject`（故事被驳回，`reviewNote` 在详情里看）。

生成规则：
- 用户对别人的内容做 `wave` / `fire` / `collect` 时，给作者写一条通知；**不给自己发**。
- 内容从待审变为发布/驳回时，给作者写一条；驳回的 `postTitle` 用快照。
- 同一个人对同一篇内容的同一类通知只写一条（唯一键去重）。

`unread-count` 响应：`{"count": 3}`。

## 3. 发现

```http
GET /api/search?q=&limit=20&cursor=
```

在已发布内容里匹配标题、三幕正文、漂流瓶正文、金句，忽略大小写，按发布时间倒序。
响应同 feed 的 `items`；`q` 少于 1 个字符返回 40001。

标签聚合直接用 `GET /api/posts/feed?tagId={id}`，不新增接口。

## 4. feed 行为修正

`GET /api/posts/feed` 需排除：
- 我拉黑的人的内容；
- 拉黑了我的人的内容。

`GET /api/posts/{id}` 若作者与我有拉黑关系，返回 40301。

## 5. 埋点口径

通知写入失败不得影响主流程（互动成功与否以互动表为准），异常只记日志。

## 6. HarmonyOS 客户端兼容

HarmonyOS 的 `http.RequestMethod` 不含 PATCH（native 层会校验，不能用字符串强转绕过）。因此 `PATCH /api/posts/{id}` 服务端同时接受 `POST /api/posts/{id}`（同路径、同请求体、同响应），客户端实际使用 POST。
