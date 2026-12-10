# API v1.4 增量：同频海湾

> 一句话：此刻有多少人和你一样靠岸发呆。不说话，不打扰，只知道彼此在。
> 实现：**只放内存，不落库**（离开即熄灭，重启即清空，这是产品承诺）。
> 单实例 MVP；多实例需要外置共享状态，暂不做。

## 1. 挂一颗光点（进入 / 心跳）

`POST /api/bay/presence`

请求：
```json
{ "moodCode": "sea_fog" }
```
- 需登录态（游客 token 也可以，不要求注册）
- `moodCode` 允许 `sunny_breeze / sea_fog / undercurrent / storm`，空字符串表示不显示颜色（默认暖色）
- 客户端进入后每 **8 秒**心跳一次；超过 **30 秒**没有心跳视为离开

响应：
```json
{ "code": 0, "message": "ok", "data": { "lightId": "a3f19c2e", "count": 3 } }
```
- `lightId` 是随机短 id，**不是 userId**，不暴露任何身份

## 2. 海湾此刻

`GET /api/bay/state`

响应：
```json
{
  "code": 0, "message": "ok",
  "data": {
    "count": 3,
    "lights": [
      { "lightId": "a3f19c2e", "moodCode": "sea_fog" },
      { "lightId": "b71d0e44", "moodCode": "sunny_breeze" }
    ],
    "breath": { "inhaleMs": 4000, "exhaleMs": 6000, "epochMs": 1762850000000 }
  }
}
```
- `lights` 最多返回 50 个，超出截断（数量仍按 `count`）
- `epochMs`：当前呼吸周期的起点（服务器毫秒时间戳），**所有客户端按它对齐节拍**
- 未登录也可以看

## 3. 离开

`POST /api/bay/leave`

- 立即移除自己的光点（幂等）
- 客户端返回/退出页面时调用

## 4. 规则

- 不返回昵称、头像、userId、进入时间；
- 无文字输入、无历史记录、无在线名单；
- 同一用户重复 `presence` 只保留一颗光点；
- 内存结构：`Map<lightId, Presence(userId, moodCode, lastSeen)>`，每次请求顺手清理过期项。

## 5. 客户端

- 全屏深色沉浸页，光点按 `lightId` 哈希稳定分布；
- 呼吸环：吸 4 秒、呼 6 秒，相位按服务器 `epochMs` 对齐（所有设备同节奏）；
- 顶部只显示「此刻有 N 个人和你一样靠岸」，不显示任何名字；
- 环境音复用避风湾的三段循环音（本地 rawfile，不需要新接口）；
- 游客可看可挂；离开页面上报 `leave`。
