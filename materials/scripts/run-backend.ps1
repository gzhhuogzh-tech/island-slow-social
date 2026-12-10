# 启动后端（读取 backend/.env.local 里的数据库连接）
# 用法：右键「使用 PowerShell 运行」，或在终端执行 .\run-backend.ps1
$ErrorActionPreference = 'Stop'

$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$envFile = Join-Path $root 'backend\.env.local'

if (Test-Path $envFile) {
    Get-Content $envFile -Encoding UTF8 | ForEach-Object {
        if ($_ -match '^\s*([^#=]+)=(.*)$') {
            Set-Item -Path "Env:$($matches[1].Trim())" -Value $matches[2].Trim()
        }
    }
}

if (-not $env:JAVA_HOME) { $env:JAVA_HOME = 'D:\JDK 17.0.18' }

$mvn = (Get-Command mvn -ErrorAction SilentlyContinue).Source
if (-not $mvn) {
    $mvn = 'D:\IDEA\IntelliJ IDEA 2025.2.3\plugins\maven\lib\maven3\bin\mvn.cmd'
}

Write-Host "启动后端 ..." -ForegroundColor Green
& $mvn -f (Join-Path $root 'backend\pom.xml') -B spring-boot:run
