# API v1.3 增量：灯塔来信

> 表：`app_letter`（migration-v2.7-letter.sql）
> 原则：只寄给自己；未到期内容不下发；到期通知复用回声。

## 1. 写信

`POST /api/letters`

请求：
```json
{ "content": "给一年后的我……", "days": 365 }
```
- `days` 只允许 `7 / 30 / 100 / 365`，其它值 → `40001`
- `content` 1–2000 字，空 → `40001`
- 需登录（无凭证 → `40301`，message「登录后才能给未来写信」）

响应：
```json
{
  "code": 0, "message": "ok",
  "data": { "id": 1, "daysLeft": 365, "deliverAt": "2027-11-11T17:00:00+08:00", "status": "locked", "content": null }
}
```

## 2. 我的灯塔墙

`GET /api/letters`

响应 `items`（按 `deliver_at` 升序，最近要亮的在前）：
```json
{
  "items": [
    { "id": 2, "daysLeft": 0, "deliverAt": "2026-11-11T17:00:00+08:00", "status": "due", "content": null },
    { "id": 1, "daysLeft": 364, "deliverAt": "2027-11-11T17:00:00+08:00", "status": "locked", "content": null }
  ]
}
```
- `status`：`locked`（未到期）/ `due`（到期未拆）/ `read`（已拆）
- **`content` 只有到期后才返回**；`due` 也先返回 null，拆开后再给
- 需登录

## 3. 拆信

`POST /api/letters/{id}/open`

- 只能拆自己的，别人的 → `40301`
- 未到期 → `40001`，message「还没到亮灯的时候」
- 重复拆 → 幂等，仍返回内容
- 成功把 `read_flag` 置 1

响应：
```json
{ "code": 0, "message": "ok", "data": { "id": 2, "content": "……", "createdAt": "2026-11-10T20:00:00+08:00", "readAt": "2026-11-11T17:00:00+08:00" } }
```

## 4. 到期通知

- 定时任务每 60 秒扫一次：`deliver_at <= now AND notified = 0`，最多 100 条；
- 每条写一条通知：`type_code = "letter_arrived"`，`title_snapshot = "灯塔来信"`，`actor_id` 为空；
- 写成功（或已存在）后把 `notified` 置 1；
- 通知列表/未读数沿用现有接口，不需要改。

## 5. 客户端展示

- 回声页新增类型映射：`letter_arrived` → 「灯塔来信」，点击进灯塔页；
- 灯塔页按 `status` 渲染：`locked` 只显示「距亮灯还有 N 天」；`due` 显示「可以拆开」；`read` 显示已拆；
- 写信用底部弹层，四个选项：7 天 / 30 天 / 100 天 / 1 年。
