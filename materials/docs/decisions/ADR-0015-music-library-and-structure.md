# ADR-0015 · 音乐曲库接入与代码结构整理

> 日期：2026-11-23。状态：已实现。背景：用户把 9 首歌放到 `D:\island\音乐\`，希望接入网站；同时反馈「文件太多、找不到音乐在哪里、希望按后端/前端分模块讲清楚」。

## 1. 音乐曲库

- 源目录：`音乐/`（项目根，9 首，约 78MB，**不进仓库**）。
- 检查：其中 7 首是有效 MP3（320kbps），2 首（`PRC…放学后.mp3`、`澤野弘之 - Call of Silence.mp3`）文件头不是 MP3（疑似下载不完整或受保护），ffmpeg 无法解码，先跳过；重新下载后可再接入。
- 处理：7 首统一转成 128kbps VBR MP3，放进 `web/public/music/`，总体积 **24.8MB**；保留原曲目在 `音乐/` 作为源文件。
- 映射：`web/src/lib/tracks.ts` 的 `TRACKS`（id/title/artist/src/duration）与 `PAGE_SOUNDS`（路由 → 曲目 + 栏目文案）。首页 Wind、篝火 the way that you see me、故事 Maybe、写一段 Cry For Me、我的岛/避风湾/灯塔 matryoshka、拾贝/回声 i miss you、发现/笔友/找岛民 Hug Me、私信/故事页 the way…等。
- 播放器已支持多曲目：曲目列表（带时长、本页标记）、手动切歌、跟随页面（跨曲目淡出淡入）、音量/暂停/进度、MediaSession；状态持久化。没有改播放器协议，只是数据从 1 首变 7 首。
- 新增歌曲只需三步：放进 `public/music/`、在 `TRACKS` 加一项、需要改页面默认曲目就改 `PAGE_SOUNDS` 的 `trackId`。细节写进 `WEB-STRUCTURE.md` §8。
- 2026-11-24 补充：用户又补了 4 首（Call of Silence / End / Born a Stranger / Call your Name），统一转 128kbps 后现有 **11 首**；已给欢迎页、避风湾、拾贝、灯塔、月度来信指定曲目。

## 2. 文件结构整理

### 后端（283 → 263 个 Java 文件）

| 动作 | 前 | 后 |
|---|---:|---:|
| 守岛人接线台 DTO | 8 个文件 | `AdminKeeperViews.java`（8 个嵌套 record） |
| 内容审核/举报 DTO | 7 个文件 | `ModerationViews.java`（7 个嵌套 record） |
| 管理员登录/资料 DTO | 4 个文件 | `AdminAuthViews.java`（4 个嵌套 record） |
| 资料/找岛民/关注列表 DTO | 3 个文件 | `UserViews.java`（3 个嵌套 record） |
| 守岛人 AI 客户端（死代码） | 2 个文件 | 删除（守岛人只走真人回复） |

- 对外 JSON 字段完全不变；Service/Controller 只换 import。
- 没有合并实体/Service/Repository：它们是一个功能一个文件，合并会降低可读性。
- 保留 `service_mode` 字段以兼容历史数据；新会话不再生成 AI。

### 前端（保持 96 个文件）

- 页面/样式坚持「一屏一份」，是因为改一页不牵连别页；这次没有为了数字强行合并。
- 真正整理的是**文档**：新增 `BACKEND-MODULES.md`（后端每个模块/表/接口/扩展步骤）与 `WEB-STRUCTURE.md`（路由/页面/组件/lib/样式/音乐/新增页面步骤），并更新 `CODE-MAP.md` 指向它们。

## 3. 验收

- 后端 `mvn test` 15 项全绿；`mvn compile` 通过。
- 前端 `typecheck` / `build` 通过；`npm run music` 验证多曲目列表、切页换歌、手动切歌。
- 后台 DTO 合并后跑 `npm run admin` / `npm run moderation` 验证接口字段不变。
