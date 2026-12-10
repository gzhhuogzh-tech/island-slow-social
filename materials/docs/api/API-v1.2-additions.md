# API v1.2 增量（账号 / 语录 / 留言）

> 在 `API-spec.md` + `API-v1.1-additions.md` 基础上新增。包体、鉴权、游标规则不变。

## 1. 账号

### 1.1 注册

```http
POST /api/auth/register
{ "loginName": "island_01", "password": "至少8位", "nickname": "晚风" }
```

响应与 `POST /auth/guest` 相同：`{ token, expiresAt, user:{...} }`。

规则：
- `loginName` 4–32 位，仅字母/数字/下划线，全局唯一；
- `password` 8–64 位；
- `nickname` 可空，空则用 `岛民·xxxx`；
- 注册成功即登录（下发 token）。

### 1.2 登录

```http
POST /api/auth/login
{ "loginName": "island_01", "password": "********" }
```

响应同上。失败统一返回 `40101`（不区分「账号不存在」和「密码错」）。
连续失败 5 次锁定 10 分钟，返回 `42901`。

### 1.3 密码存储

`PBKDF2WithHmacSHA256`，迭代 120000，16 字节随机盐，存 `app_user_credential`。
`app_user` 不加密码列；游客账号保持无凭证，可继续使用。

### 1.4 退出

客户端清 token 即可，不新增接口。

## 2. 语录

```http
GET /api/quotes?scene=home&count=1
```

`scene` 取值 `cover` / `home` / `blank` / `cove` / `keeper`，`count` 1–5，默认 1。
响应：`{ "items": [ { "content": "不必时刻破浪。" } ] }`。

随机取启用中的语录；同一次请求内不重复。

## 3. 故事留言

### 3.1 发表

```http
POST /api/posts/{id}/comments
{ "clientUuid": "…", "content": "…" }
```

响应：`{ "id": 1, "content": "…", "userAlias": "岛民·0421", "createdAt": "…" }`。

规则：
- 内容 1–300 字，走与故事相同的 safety_keyword 检查，命中 `risk_level>=3` 返回 `40001`；
- 只能给已发布内容留言；
- `client_uuid` 幂等，重复提交返回原留言。

### 3.2 列表

```http
GET /api/posts/{id}/comments?cursor=&limit=20
```

响应：`{ "items": [ { "id", "content", "userAlias", "isMine", "createdAt" } ], "nextCursor", "hasMore" }`，
按时间正序（先来的在上面），只返回 `status=0`。

### 3.3 删除自己的留言

```http
DELETE /api/posts/{id}/comments/{commentId}
```

只能删自己的，软隐藏（status=1）。

## 4. 前端约定

- 语录不再写死在页面里，统一从 `/api/quotes` 取，取不到时才用本地兜底。
- 留言区不做盖楼、不做点赞、不做@，只有「说一句」和删除自己的。
