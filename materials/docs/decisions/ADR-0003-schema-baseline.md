# ADR-0003：追认 Schema V2.1 为基线，关注与私聊后置到 v1.1

- Status: Accepted
- Date: 2026-11-07

## Context

《Agent 项目执行规范》§12 把当前阶段定为 P0→P1，并明确「现在不应创建数据库 schema、API、页面结构或完整工程」。但工作区里已经存在 `island_v2_schema.sql`（23 表）与 `island-backend` 持久层（13 实体）。同时规范 §11 写「不做完整社交关系网络」，§3 的 Scope 表把评论/关注/热榜的最终规则列为「未定」，而 schema 已经实现了双向关注、互关才可私聊、拉黑与举报。

这是一个典型的「未确定被写成了已确定」，必须由项目负责人裁决，不能由 Agent 默认接受。

## Decision

1. **schema 追认为 P2 草案基线**，不推倒重来。评审认为其质量可用：CHECK 约束、软删除、`client_uuid` 幂等、`utf8mb4_0900_ai_ci`、无双写。
2. 补齐阶段产物：本 ADR + `docs/product/MVP-scope.md`，使「已有实现」重新落回有据可依的阶段。
3. **关注与私聊不进 MVP**：23 张表中相关 4 张（`user_follow`、`private_conversation`、`private_message`，以及 `community_report.private_message_id` 的举报分支）保留建表与实体，但不写业务代码，避免「功能半成品」和审核风险；`user_block` 仍需实现，因为故事可见性依赖它。
4. 规范 §11「不做完整社交关系网络」与 schema 的冲突，以本 ADR 为准：v1.0 不提供关注流、粉丝数、私聊入口。

## Alternatives

- 推倒 schema 重新设计：成本高、收益低，且现有脚本已考虑并发序号、举报证据、AI 提示词版本等细节。
- 现在就实现关注与私聊：会让 MVP 多出一个需要审核、举报、拉黑、关系时长规则的子系统，与「基础版本先做好」的目标冲突。

## Consequences

- 数据库里会存在「建了表但没用」的 4 张表，属可接受的有意保留；README 与 API 文档需明确标注。
- 若 v1.1 要上私聊，需先补：双方已读游标、`last_seq_no`、举报目标快照（见 `island-backend/docs/persistence-review.md` §四），不能直接开写。
- 规范 §11 的 Non-Goals 依然有效：即使 v1.1 加关注，也不做粉丝排行与增长玩法。
