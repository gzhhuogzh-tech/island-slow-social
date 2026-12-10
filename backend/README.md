# Island 后端

Spring Boot 3.5 + Spring Data JPA + MySQL 8。Java 17。

## 启停

```powershell
# 从项目根目录
powershell -ExecutionPolicy Bypass -File materials\scripts\run-backend.ps1
```

或 IDEA 打开 `pom.xml`，运行 `IslandApplication`。

数据库连接读 `backend\.env.local`（`DB_HOST` / `DB_PORT` / `DB_NAME` / `DB_USERNAME` / `DB_PASSWORD`），
也可以直接用环境变量覆盖。默认库名 `island_v2`。

## 目录
完整模块对应见 `materials\docs\CODE-MAP.md`。


```
src\main\java\com\island
├─ common     响应包、异常、鉴权、时间工具
├─ user       登岛、用户资料
├─ community  故事、标签、互动、举报、拉黑
├─ self       今日海况、拾贝、避风湾
├─ keeper     守岛人对话与模型客户端
├─ safety     安全词、熔断、热线
└─ health     健康检查
```

## 接口

见 `materials\docs\api\API-spec.md`。统一返回 `{ code, message, data }`，
鉴权用 `Authorization: Bearer <token>`，token 是 HMAC-SHA256 签名的 `userId.exp`。

## 几处不需要意外的地方

- `ddl-auto=validate`：实体必须和表结构逐列对齐，对不上直接启动失败，不会偷偷改表。
- 守岛人回复接的是 `KeeperModelClient` 接口，当前实现是规则拼装，不依赖任何外部模型。
- 安全事件只存输入摘要（SHA-256）和命中规则，不落原文。
