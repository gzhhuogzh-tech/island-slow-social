# ADR-0016 · 头像 / 相册 / 两级隐私

> 日期：2026-11-26。状态：已实现并验收。前置：ADR-0008（Web 客户端）、ADR-0013（个人中心/找岛民）。

## 1. 需求

- 可以上传头像；**所有会出现用户信息的地方**都显示头像，没有头像就退回名字首字。
- 个人中心可以上传自己的相册；相册只保存在本机。
- 隐私两档：个人中心 / 相册都是「公开 / 仅自己」。
- 隐藏的效果按「只隐藏相册和资料区」处理：**故事和私信照常可见可用**。

## 2. 存储决策

- 头像、相册文件存本地磁盘（`backend/uploads/user/avatar`、`.../album`），**不存数据库 BLOB**；DB 只存文件名与隐私档位。原因：备份体积、读取性能、以后换对象存储时只改存储层。
- `app_user.avatar_url` 本来就有，直接用；相册新增 `user_photo` 表。
- 读取路径：
  - 头像公开（文件名随机），`<img src>` 直接用；
  - 相册照片必须鉴权（本人，或主页/相册都公开），浏览器 `<img>` 不能带 Authorization，所以前端先用 token fetch 成 Blob URL 再显示。
- 上传前浏览器统一处理：头像居中裁成 512×512 JPEG；相册压到最长边 1600 JPEG，顺带去掉 EXIF。服务端再校验文件头、大小与数量。

## 3. 隐私语义

| 设置 | 访客看到的资料页 |
|---|---|
| 主页公开 + 相册公开 | 头像/昵称/简介/统计/相册/故事 |
| 主页公开 + 相册仅自己 | 资料与故事，正常；相册显示「TA 把相册收起来了」 |
| 主页仅自己 | 头像/昵称/岛号 + 关注/私聊按钮 + 公开故事；资料区、统计、相册隐藏，并显示「TA 把岛收起来了」 |

- 故事接口、私信接口不因隐私设置改变权限——符合「只隐藏相册和资料区」。
- 隐藏判断在后端接口层完成：`profileVisible`、`albumVisible` 字段 + 相册文件接口校验，不能靠前端遮挡。

## 4. 代码落点

后端：

- `user/service/UserMediaService`：头像/相册上传删除、磁盘读写、隐私更新、可见性判断。
- `user/web/UserMediaController`：8 个接口（见 API-v1.8）。
- `user/domain/UserPhoto` + `user/repository/UserPhotoRepository`；`AppUser` 加两个隐私字段。
- 所有用户信息 DTO 增加头像字段（feed/详情/留言/私信/通知/资料/后台）。
- 迁移 `migration-v2.11-user-media.sql`。

前端：

- `components/Avatar`：统一头像，无图退回首字；已用于顶栏、我的岛、资料页、找岛民、关注列表、篝火卡组/列表、故事详情作者与留言、私信、回声、后台会话/审核/举报。
- `components/AlbumGallery`：带 token 取图的相册宫格 + 大图 + 本人删除。
- `lib/image.ts`：浏览器端裁切/压缩/去 EXIF。
- `lib/http.ts`：新增 `httpForm`（multipart）与 `httpBlob`（鉴权文件）。
- `pages/Mine`：换头像、上传相册、删除照片、隐私设置 Sheet。
- `pages/Profile`：头像、相册、隐私两种状态的展示。
- 样式集中在 `styles/media.css`。

## 5. 验收

- `npm run media`（`tools/e2e6.mjs`）实测：UI 换头像 → 相册上传/删除 → 隐私两档保存 → 访客隐藏/恢复 → 头像出现在篝火卡组、故事作者/留言、找岛民、私信 → 全部通过。
- 后端 `mvn test` 15 项全绿；`npm run build` 通过；既有 e2e/features/admin/ux/moderation/nav/music 全部通过。
- 修复了封面年代久远的 seed 故事 `author_id=null` 时头像映射的 NPE（列表取头像前判空）。
