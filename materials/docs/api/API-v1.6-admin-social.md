# API v1.6 · 管理员后台 / 真人守岛人 / 关注 / 私聊 / 月度来信

> 增量契约，沿用 `{code,message,data}` 与既有错误码。后台接口使用**独立管理员 token**（`Authorization: Bearer <adminToken>`），用户 token 不能访问；后台 token 访问用户接口也会返回 40101。

## 1. 管理员认证

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/api/admin/auth/login` | `{username,password}` → `{token,expiresAt,admin:{id,adminNo,username,displayName,role}}` |
| GET | `/api/admin/auth/me` | 当前管理员 |
| POST | `/api/admin/auth/password` | `{oldPassword,newPassword}`（新密码 8~64 位） |

初始化：`AdminBootstrap` 在无管理员时按 `APP_ADMIN_USERNAME` / `APP_ADMIN_PASSWORD` / `APP_ADMIN_DISPLAY_NAME` 创建 super_admin；密码只存 PBKDF2 摘要。

## 2. 守岛人接线台

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/admin/keeper/sessions?scope=open\|all&limit=50` | 会话列表：昵称、岛号、mode、serviceMode(1 AI/2 人工/3 待接入)、status、moodCode、startedAt、lastActiveAt、lastMessage、lastMessageAt、unreadCount |
| GET | `/api/admin/keeper/sessions/{id}` | `{session, user, messages[]}`；user 含 registered、createdAt、postCount、glimmerCount、moodCount、todayMood、recentMoods(7)、recentGlimmers(5)、bio |
| POST | `/api/admin/keeper/sessions/{id}/reply` | `{content}` → `{message, session}`；以 role=2（守岛人）入库并记录 admin_id，同时给用户写 `keeper_reply` 通知 |
| POST | `/api/admin/keeper/sessions/{id}/close` | 结束会话 |

## 3. 用户侧守岛人变化

- `POST /api/keeper/sessions` → `{sessionId,sessionNo,mode,serviceMode}`，新会话 `serviceMode=3`。
- `POST /api/keeper/sessions/{id}/messages` → `KeeperSendView` 追加字段 `waiting`（是否在等人工）与 `serviceMode`；人工接待时 `reply=null`。
- 新增 `GET /api/keeper/sessions/{id}` → `KeeperSessionView`（用于刷新后恢复与判断接待方式）。
- `GET /api/keeper/sessions/{id}/messages?afterSeq=` 轮询新消息（含系统接入确认 role=3 与人工回复）。

## 4. 公开资料与关注

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/users/{userNo}` | `isSelf`、`isFollowing`、`postCount`、`followerCount`、`followingCount`、`createdAt`、`bio` |
| GET | `/api/users/{userNo}/posts` | 公开故事（匿名内容不返回），最多 20 条 |
| POST | `/api/users/{userNo}/follow` | 关注（需注册）→ `{following,followerCount,followingCount}` |
| DELETE | `/api/users/{userNo}/follow` | 取消关注 |

## 5. 私聊

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/api/messages/conversations` | `{toUserNo}` → 会话（按用户对复用）；双方都需注册 |
| GET | `/api/messages/conversations` | 我的会话：peerUserNo、peerNickname、lastMessage、lastMessageAt |
| GET | `/api/messages/conversations/{id}/messages?afterSeq=0` | 可见消息（即时消息 deliver_at=now；慢信未到期不可见） |
| POST | `/api/messages/conversations/{id}/messages` | `{content,clientUuid?}` → 消息；给收件人写 `private_message` 通知 |

## 6. 月度来信

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/monthly-letter?month=YYYY-MM`（缺省上个月） | `{month,title,greeting,paragraphs[],stats:{posts,glimmers,moodDays,dominantMood,dominantMoodLabel},quote,closing,empty,generatedAt}` |

## 7. 通知类型扩展

`app_notification.type_code` 新增：`keeper_reply`、`private_message`。客户端回声页按类型跳转 `/keeper` 与 `/messages`。

## 8. 找岛民与关注列表（v1.6 追加）

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/users/search?q=` | 岛号精确或昵称模糊；返回 `UserBriefView`（userNo/nickname/bio/postCount/followerCount/followingCount/isFollowing/isSelf），最多 12 个 |
| GET | `/api/users/me/following` | 我关注的人（同上结构） |
| GET | `/api/users/me/followers` | 关注我的人 |

## 9. 留言回复（v1.6 追加）

- `POST /api/posts/{postId}/comments` 请求体新增可选 `parentId`（回复某条留言）；被回复留言必须属于同一篇且正常状态。
- 列表项新增 `parentId`、`parentAlias`；创建回执新增 `parentId`。
- 仍然只有一层平铺展示，不做多级楼层。

## 10. 数据库迁移

`materials/database/migration-v2.9-admin-social.sql`、`migration-v2.10-comment-reply.sql`：重建 `admin_account`、`user_follow`；`ai_keeper_session` 加 `service_mode`/`assigned_admin_id`，`ai_keeper_message` 加 `admin_id`；扩展通知类型 CHECK。
