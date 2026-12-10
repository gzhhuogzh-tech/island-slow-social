# Island 鸿蒙 App

ArkTS / ArkUI，HarmonyOS NEXT（SDK 6.1.1 / 24）。

## 打开

DevEco Studio 打开 **这个目录**（`D:\island\app-harmony`），不要用桌面上的链接目录，工具链解析链接会失败。

在 `File → Project Structure → Signing Configs` 勾自动签名，选模拟机运行。

## 代码在哪

完整模块对照表在 `..\materials\docs\CODE-MAP.md`。速查：

```
entry/src/main/ets/
├─ pages/        12 个页面，一个文件就是一个模块
├─ components/   玻璃卡、场景图、悬浮光球、氛围、粒子、设置、音景
├─ common/       接口、主题、token、设置、文案、图片库、情绪基调、播放器
└─ entryability/ 启动：注册字体、恢复 token、预热接口与图片库
```

## 图片与文案

- 场景图由后端 `app_image` 表决定，接口 `GET /api/images`；取不到时用内置的 `rawfile/img` 兜底。
- 界面文案由后端 `app_copy` 表决定，接口 `GET /api/copy`；取不到时用页面里的兜底句子。
- 语录由 `app_quote` 表决定，接口 `GET /api/quotes?scene=&count=`。

## 编译

```powershell
$env:DEVECO_SDK_HOME='D:\devecostudio-windows-6.1.1.280\DevEco Studio\sdk'
$env:PATH='D:\devecostudio-windows-6.1.1.280\DevEco Studio\tools\node;D:\devecostudio-windows-6.1.1.280\DevEco Studio\tools\ohpm\bin;'+$env:PATH
ohpm install --all
& 'D:\devecostudio-windows-6.1.1.280\DevEco Studio\tools\hvigor\bin\hvigorw.bat' assembleHap --no-daemon
```
