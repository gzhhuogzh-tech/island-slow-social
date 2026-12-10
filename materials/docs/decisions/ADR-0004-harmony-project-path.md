# ADR-0004：鸿蒙工程放在纯 ASCII 路径 `D:\island\app-harmony`

- Status: Accepted
- Date: 2026-11-07

## Context

工作区位于 `C:\Users\GZH灬GZH\Desktop\开端`，用户名与目录名都含非 ASCII 字符。用 hvigor CLI 首次构建时报错：

```
00306003 Specification Limit Violation
Error Message: Invalid project path. Current path does not match: ...
Please modify the project path to ensure that it only contains letters, digits,
hyphens (-), underscores (_), periods (.), english parentheses (()), spaces, or the @ symbol
```

这是 DevEco/hvigor 的路径规范限制，不是编码问题。

## 实测结论（三种方案）

| 方案 | 结果 |
|---|---|
| 直接在工作区构建 | 失败：路径含 `灬` / `开端` |
| `mklink /J D:\island-dev → 工作区`，再从联接路径构建 | 失败：hvigor 解析出真实路径 `D:\island-dev\_build-test\entry` 后找不到模块 |
| 真实 ASCII 目录 `D:\island\app-harmony` | **成功**：`assembleHap` 8.1 秒产出 `entry-default-unsigned.hap`(182 KB) |

## Decision

1. 鸿蒙客户端工程放在 `D:\island\app-harmony`，保持纯 ASCII 真实路径。
2. 文档、后端、设计资产继续留在工作区 `C:\Users\GZH灬GZH\Desktop\开端`。
3. 在根 README 中明确写出该路径，避免以后有人把客户端拷回中文路径再踩一次。
4. 若以后要求「一个仓库搞定」，必须整体迁移到 ASCII 根目录（如 `D:\island`），而不是用联接或快捷方式。

## Consequences

- 仓库被拆成两处，作品集打包时需要说明；后续可整体迁移统一。
- CI 或他人复现时，克隆路径必须不含中文。
- 已验证的构建命令写进 README「命令行编译」一节，不依赖 IDE。
