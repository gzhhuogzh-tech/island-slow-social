# API v1.8 · 头像 / 相册 / 隐私

> 增量契约。所有接口走 `/api`，用户 token；上传接口是 `multipart/form-data`。
> 文件存本地磁盘（后端 `uploads/user/`），数据库只存文件名与隐私档位。隐私档位：0 公开，1 仅自己。

## 1. 头像

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/api/users/me/avatar` | form 字段 `file`；JPG/PNG/WebP；≤2MB；返回更新后的 `UserView` |
| DELETE | `/api/users/me/avatar` | 取下头像，返回 null |
| GET | `/api/users/avatar/{fileName}` | 公开读，长缓存；文件名随机不可枚举 |

- 头像上传后写入 `app_user.avatar_url = /api/users/avatar/xxx.jpg`。
- 匿名内容不返回作者头像；其他所有展示用户信息的地方（feed/详情/留言/私信/通知/资料/找岛民/后台）都带 `avatarUrl` 或同类字段。

## 2. 相册

| 方法 | 路径 | 说明 |
|---|---|---|
| POST | `/api/users/me/photos` | form 字段 `file`；JPG/PNG/WebP；≤8MB；最多 60 张；返回 `UserPhotoItem` |
| GET | `/api/users/{userNo}/photos` | `UserPhotosView{visible,isSelf,photos[]}`；不可见时返回空数组而不是报错 |
| GET | `/api/users/{userNo}/photos/{photoId}/file` | 带权限的图片字节；本人或（主页公开 + 相册公开）；不可见按 40401 |
| DELETE | `/api/users/me/photos/{photoId}` | 软删记录 + 删磁盘文件 |

图片 URL 由后端拼成 `/api/users/{userNo}/photos/{id}/file`；前端不能直接 `<img src>`，要用带 token 的 fetch 取 Blob。

## 3. 隐私

| 方法 | 路径 | 说明 |
|---|---|---|
| PUT | `/api/users/me/privacy` | body `{profileVisibility:0\|1, albumVisibility:0\|1}`；返回当前值 |

语义：

- `profileVisibility=1`：访客打开资料页只看到头像、昵称、岛号、关注/私聊按钮和公开故事；资料区、统计、相册都不显示。
- `albumVisibility=1`：即使资料公开，访客也看不到相册；照片文件接口同样拒绝。
- **故事和私信不受影响**：隐藏后别人仍能读故事、发私信。

## 4. 变更过的返回字段（只增不改）

- `UserView`：+ `avatarUrl`、`profileVisibility`、`albumVisibility`
- `UserProfileView`：+ `avatarUrl`、`profileVisible`、`albumVisible` 等
- `UserBriefView`：+ `avatarUrl`
- `PostFeedItem` / `PostDetailView`：+ `authorAvatarUrl`（匿名时 null）
- `PostCommentItem` / `CommentCreatedView`：+ `avatarUrl`
- `ConversationItem`：+ `peerAvatarUrl`
- `NotificationItem`：+ `actorAvatarUrl`（匿名相关通知 null）
- 后台：`AdminKeeperSessionItem.userAvatarUrl`、`AdminKeeperUserView.avatarUrl`、`AdminPostItem.authorAvatarUrl`、`AdminReportItem.reporterAvatarUrl`

## 5. 数据库

新增迁移 `materials/database/migration-v2.11-user-media.sql`：

- `app_user.profile_visibility`、`app_user.album_visibility`（INT，默认 0）
- `user_photo(id,user_id,file_name,content_type,sort_order,created_at,deleted_at)`，外键级联删除
