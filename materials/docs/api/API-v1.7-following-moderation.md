# API v1.7 · 关注动态 + 内容审核 / 举报台账

> 增量契约。用户侧接口用用户 token；`/api/admin/**` 用独立管理员 token（见 API-v1.6）。

## 1. 关注动态

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/posts/following?cursor=&limit=10` | 我关注的人已发布的内容，`CursorPage<PostFeedItem>`；需注册；没有关注任何人返回空页 |

## 2. 后台内容审核

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/admin/moderation/summary` | `{pendingPosts,publishedPosts,rejectedPosts,offlinePosts,openReports}` |
| GET | `/api/admin/moderation/posts?status=pending\|published\|rejected\|offline\|all&cursor=&limit=20` | `CursorPage<AdminPostItem>` |
| GET | `/api/admin/moderation/posts/{id}` | `AdminPostDetail`：item + 三幕/正文/金句/标签/reviewedBy/reviewedAt |
| POST | `/api/admin/moderation/posts/{id}/review` | `{action:'approve'\|'reject', note?}` → `{status, reviewNote}`；通过补 publishedAt 并写 `review_pass` 通知，驳回写 `review_reject` 通知 |
| POST | `/api/admin/moderation/posts/{id}/offline` | `{note?}` → 状态置 4（已下架） |

`AdminPostItem = {id,postNo,postType,title,excerpt,status,isAnonymous,authorNo,authorNickname,reviewNote,createdAt,publishedAt,reportCount}`。

约束：草稿（status=0）不能直接审核；通过已发布内容返回 40901；审核备注 ≤500 字。

## 3. 后台举报台账

| 方法 | 路径 | 说明 |
|---|---|---|
| GET | `/api/admin/moderation/reports?status=open\|handled\|rejected\|all&limit=50` | `Items<AdminReportItem>` |
| POST | `/api/admin/moderation/reports/{id}/handle` | `{action:'handled'\|'rejected', note?}` → `AdminReportItem`；写 handled_by=管理员、handled_at、handle_note |

`AdminReportItem = {id,targetType(1内容/2用户/3私聊),postId,postNo,postTitle,postExcerpt,reportedUserId,reporterNo,reporterNickname,reasonCode,description,status,createdAt,handledAt,handleNote}`。

## 4. 数据库

无新表。复用 `community_post.status/review_note/reviewed_by/reviewed_at` 与 `community_report.status/handled_by/handled_at/handle_note`。
