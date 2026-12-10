# DevEco 为什么总是显示旧版本 / 为什么要反复移除再加回项目

## 结论先说

不是代码没合并，也不是 IDE 一定要重新导入项目。真正原因有两个，叠在一起：

1. **签名不一致**
   - 开发过程中我多次用 `hdc install` 直接装过**未签名 HAP**（方便快速验证）。
   - DevEco 的 Run 用的是它在 `Signing Configs` 里配置的签名。
   - 当设备上已有「未签名/另一套签名」的同包名应用时，DevEco 的安装会失败（有时只弹一个很不起眼的提示），于是你看到的**还是上次那个包**。
2. **IDE 缓存没有刷新**
   - 项目文件是在 DevEco 外面（git / 命令行）改的，DevEco 的 file watcher 偶尔不会重新索引；
   - 重新「移除项目 → 再加进来」会强制重建索引，所以看起来像是「加回来才生效」。

## 一次性解决（以后不要再移除项目）

### 第一步：配好自动签名（只做一次）
DevEco → `File → Project Structure → Signing Configs`：
- ✅ 勾选 `Automatically generate signature`
- 确保模块 `entry` 使用 `default` 签名配置
- 点 OK 后，`app-harmony/build-profile.json5` 里的 `signingConfigs` 不再是空数组

### 第二步：卸载设备里的旧包（只做一次）
模拟器启动后，任选一种：
- 命令行：
  ```powershell
  powershell -ExecutionPolicy Bypass -File D:\island\materials\tools\reinstall-app.ps1 -UninstallOnly
  ```
- 或者模拟器里长按 App 图标 → 卸载

### 第三步：以后的标准流程
```
1. DevEco 打开的是 D:\island\app-harmony（真实目录，不是副本、不是链接）
2. Build → Clean Project（改动大时）
3. Build → Rebuild Project
4. Run
```
如果 Run 完界面还是旧的：
- DevEco：`File → Reload All from Disk`
- 还不行：`File → Invalidate Caches → Invalidate and Restart`
- **不要移除项目**，最多 Invalidate Caches

## 怎么确认设备上是新包

App → 我的岛 → 右上角 `···` → 设置面板最底部：

> 版本 0.2.0 · 2026-11-16 · 首屏/列表卡

以后每次交付我都会改这个标记，并让 `versionCode` +1，安装时就是一次真正的升级。

## 快捷脚本

```powershell
# 只卸载旧包（解决签名冲突，之后用 DevEco Run）
powershell -ExecutionPolicy Bypass -File D:\island\materials\tools\reinstall-app.ps1 -UninstallOnly

# 直接用最新构建的 HAP 覆盖安装并启动（不走 DevEco）
powershell -ExecutionPolicy Bypass -File D:\island\materials\tools\reinstall-app.ps1
```
脚本会先找模拟器设备，找不到会提示你启动模拟器。
