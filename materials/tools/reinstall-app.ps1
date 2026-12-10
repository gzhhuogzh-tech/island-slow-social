# Island：卸载/重装模拟器上的 App
# 用法：
#   -UninstallOnly 只卸载（解决签名冲突后，用 DevEco Run 安装）
#   不带参数      卸载 + 安装最新 HAP + 启动
param([switch]$UninstallOnly)

$ErrorActionPreference = 'Continue'
$bundle = 'com.island.app'
$hap = 'D:\island\app-harmony\entry\build\default\outputs\default\entry-default-unsigned.hap'

# 找 hdc
$candidates = @(
    'D:\devecostudio-windows-6.1.1.280\DevEco Studio\sdk\default\openharmony\toolchains\hdc.exe',
    "$env:DEVECO_SDK_HOME\default\openharmony\toolchains\hdc.exe"
)
$hdc = $null
foreach ($c in $candidates) {
    if (Test-Path $c) { $hdc = $c; break }
}
if (-not $hdc) {
    $cmd = Get-Command hdc -ErrorAction SilentlyContinue
    if ($cmd) { $hdc = $cmd.Source }
}
if (-not $hdc) {
    Write-Output '找不到 hdc，请先在 DevEco 里启动模拟器，或确认 SDK 路径。'
    exit 1
}

$targets = & $hdc list targets 2>&1
if (-not ($targets -match '127\.0\.0\.1') -and -not ($targets -match 'emulator')) {
    Write-Output '没有检测到在线的模拟器/设备。'
    Write-Output '请先在 DevEco 的 Device Manager 里启动模拟器，再运行本脚本。'
    exit 1
}
Write-Output ("设备: " + ($targets -join ' '))

Write-Output '卸载旧包（解决签名冲突）…'
& $hdc uninstall $bundle 2>&1 | Select-Object -First 3
Start-Sleep -Seconds 2

if ($UninstallOnly) {
    Write-Output '已卸载。现在回 DevEco 点 Run，会安装带签名的 0.2.0 版本。'
    exit 0
}

if (-not (Test-Path $hap)) {
    Write-Output ('没有找到 HAP：' + $hap)
    Write-Output '请先在 DevEco 里 Build → Rebuild Project，或在本项目 app-harmony 目录执行 hvigorw assembleHap。'
    exit 1
}

Write-Output '安装最新 HAP…'
& $hdc install -r $hap 2>&1 | Select-Object -Last 2
Start-Sleep -Seconds 2
& $hdc shell aa force-stop $bundle 2>&1 | Out-Null
& $hdc shell aa start -a EntryAbility -b $bundle 2>&1 | Select-Object -First 1
Write-Output '完成。打开 App → 我的岛 → ··· → 设置底部确认版本 0.2.0。'
