# ADR-0002：构建环境对齐本机，Java 21 降为 17

- Status: Accepted
- Date: 2026-11-07
- Context：项目负责人本机环境为 Windows 11 + JDK 17（`D:\JDK 17.0.18`）+ MySQL 8.0.41（服务 `MySQL80`，3306 在跑），Maven 来自 IntelliJ IDEA 2025.2.3 自带（3.9.9），无独立 JDK 21。

## Decision

1. `island-backend/pom.xml` 的 `<java.version>` 由 21 改为 **17**。Spring Boot 3.5.6 完整支持 Java 17，现有代码未使用 Java 21 特性（无虚拟线程、无模式匹配 switch、无 record 依赖）。
2. 本机不新装 JDK、不新装 Maven、不新装 MySQL：分别复用 JDK 17、IDEA 自带 Maven、已运行的 MySQL 8.0.41。
3. 数据库名 `island_v2`（脚本 `island_v2_schema.sql` 自带建库），不触碰本机已有的 `shopping` / `db_shopping` / `hello` / `gzh` / `play_platform` / `cs2_cologne_major2026` 等库。
4. 本机凭据写入 `island-backend/.env.local`（已在 `.gitignore` 中排除），运行期通过环境变量注入，代码与 `application.yml` 中不出现明文口令。生产环境必须换成独立最小权限账号。

## Alternatives

- 安装 JDK 21：可获得虚拟线程等能力，但当前单体规模无收益，且会改动负责人的全局环境。
- 使用 Maven Wrapper：更可移植，但首次需下载 wrapper jar；当前先复用本机 Maven，后续补 wrapper 便于他人复现（作品集需要时再加）。

## Consequences

- 任何依赖 Java 21 语法的代码都不能写；CI 与作品集复现均以 JDK 17 为基线。
- 换机器重新克隆时，必须自行准备 JDK 17 + Maven + MySQL，并按 `.env.local` 模板配置连接。
- 已验证：`mvn compile` 45 个源文件通过；`spring-boot:run` 3.39s 启动；`/api/health` 返回 `UP` 且 `tableCount=23`。
