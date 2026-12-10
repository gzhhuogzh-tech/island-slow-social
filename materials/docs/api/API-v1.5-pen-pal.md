# API v1.5 增量：笔友信箱

> 结缘 → 慢信。核心承诺：一天一封、次日清晨送达、无已读回执（只有「点亮微光」）、拉黑即断。
> 数据：复用 `private_conversation` / `private_message`（新增列见 migration-v2.8），递灯用新表 `app_pen_light`。

## 1. 递一盏灯

`POST /api/pens/lights`

请求：`{ "toUserNo": "ISL-000002" }`（按对方岛号递灯；客户端拿不到也不该拿到 userId）
- 需登录（游客 → 40301，message「登录后才能递灯」）
- 不能给自己 → 40001；岛号不存在 → 40401；对方已拉黑你或你拉黑对方 → 40301
- **互相递灯自动结为笔友**：如果对方已经给你递过灯且待回应，则直接建立笔友关系
- 重复递灯幂等（已待回应不重复建）

响应：
```json
{ "code": 0, "data": { "status": "pending" } }
```
`status` 可能是 `pending`（等对方接灯）或 `matched`（互相递灯，已结为笔友）。

## 2. 我收到的灯

`GET /api/pens/lights/incoming`

- 只返回待回应的（status=0），**不暴露对方身份**
```json
{ "items": [ { "id": 3, "createdAt": "2026-11-11T18:00:00+08:00" } ] }
```

## 3. 接灯 / 不接

`POST /api/pens/lights/{id}/accept` → 建立笔友关系，返回 `{ "conversationId": 7 }`
`POST /api/pens/lights/{id}/decline` → 拒绝，返回 code 0

- 只有被递灯的人能操作；别人 → 40301
- 已处理过的重复操作幂等（accept 返回已有会话）

## 4. 我的笔友

`GET /api/pens`

```json
{ "items": [ {
  "conversationId": 7,
  "alias": "对面岛民",
  "lastLetterAt": "2026-11-11T07:00:00+08:00",
  "onTheWay": 1
} ] }
```
- 只返回 status=1 的会话；`alias` 是对方昵称（结为笔友后才可见）
- `onTheWay`：我寄出、还没送达的信数量

## 5. 寄一封慢信

`POST /api/pens/{conversationId}/letters`

请求：`{ "content": "……" }`
- 必须是会话成员，否则 40301
- **每自然日只能寄一封**（服务器时区 Asia/Shanghai），已寄过 → 40001，message「今天已经寄过一封了，明天再写」
- 内容 1–5000 字
- 送达时间：**次日 07:00**（服务器时间）
- 幂等：同一请求可带 `clientUuid`（可选），重复不重复写

响应：
```json
{ "code": 0, "data": { "id": 21, "deliverAt": "2026-11-12T07:00:00+08:00" } }
```

## 6. 读信

`GET /api/pens/{conversationId}/letters?limit=50`

- 只返回**已送达**（deliverAt <= now）的信念，按时间正序
- 我寄出但未送达的，只出现在 `onTheWay`，不返回内容
```json
{ "items": [ {
  "id": 21, "mine": false, "content": "……",
  "deliverAt": "2026-11-12T07:00:00+08:00", "readLight": false
} ], "onTheWay": 1 }
```

## 7. 点亮微光

`POST /api/pens/letters/{id}/light`

- 只有收信人能点，重复点幂等
- 点亮后寄信人在读信接口能看到 `readLight=true`（这就是唯一的"已读"信号）

## 8. 通知

- 收到递灯：`type_code = "pen_light"`，`title_snapshot = "有人给你递了一盏灯"`（不暴露性别/昵称）
- 慢信送达：`type_code = "pen_letter"`，`title_snapshot = "一封信正在路上"` 改为送达时写 `"笔友的信到了"`
- 60 秒定时任务扫描 `deliver_at <= now AND notified = 0`，写通知后置 `notified = 1`

## 9. 规则

- 游客可看笔友列表？否：所有接口需登录（40301）
- 拉黑任一方：通道立即失效，发信/接灯返回 40301
- 无已读回执；`read_light_at` 只用来点微光
- 不做聊天、不做在线状态——这是慢信，不是即时消息
