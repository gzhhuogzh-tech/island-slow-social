# Island 本地全量功能冒烟
# 用法：后端启动后运行  powershell -ExecutionPolicy Bypass -File D:\island\materials\tools\smoke_all.ps1
# 只创建 smoke_ 开头的测试账号，结束时清理；不影响你自己的账号。
$ErrorActionPreference = 'Continue'
$base = 'http://127.0.0.1:8080/api'
$pass = 0; $fail = 0; $failed = @()

function Call($method, $path, $obj, $token) {
    $h = @{}
    if ($token) { $h['Authorization'] = "Bearer $token" }
    try {
        $p = @{ Method = $method; Uri = ($base + $path); Headers = $h; UseBasicParsing = $true; TimeoutSec = 15 }
        if ($null -ne $obj) {
            $p['Body'] = ($obj | ConvertTo-Json -Depth 8 -Compress)
            $p['ContentType'] = 'application/json; charset=utf-8'
        }
        $r = Invoke-WebRequest @p
        return @{ http = [int]$r.StatusCode; body = ([System.Text.Encoding]::UTF8.GetString($r.RawContentStream.ToArray()) | ConvertFrom-Json) }
    } catch {
        $resp = $_.Exception.Response
        if ($null -eq $resp) { return @{ http = 0; body = $null; network = $_.Exception.Message } }
        $rd = New-Object System.IO.StreamReader($resp.GetResponseStream(), [System.Text.Encoding]::UTF8)
        $txt = $rd.ReadToEnd(); $b = $null
        try { $b = $txt | ConvertFrom-Json } catch { }
        return @{ http = [int]$resp.StatusCode; body = $b; raw = $txt }
    }
}
function Check($name, $ok, $detail) {
    if ($ok) { $script:pass++; Write-Output ("PASS  " + $name) }
    else { $script:fail++; $script:failed += $name; Write-Output ("FAIL  " + $name + "  -> " + $detail) }
}

Write-Output '========== 1. 健康检查 =========='
$h = Call 'GET' '/health' $null $null
Check '后端健康 UP' ($h.body.status -eq 'UP') ($h.raw + $h.body.status)
if ($h.http -eq 0) { Write-Output '后端没起，先运行 materials\scripts\start-backend.bat'; exit 1 }

Write-Output '========== 2. 账号 =========='
$guest = (Call 'POST' '/auth/guest' @{ nickname = 'smoke游客' } $null).body.data
Check '游客登录' ($null -ne $guest.token) ''
$a = (Call 'POST' '/auth/register' @{ loginName = 'smoke_a'; password = '12345678'; nickname = '冒烟甲' } $null).body
$b = (Call 'POST' '/auth/register' @{ loginName = 'smoke_b'; password = '12345678'; nickname = '冒烟乙' } $null).body
Check '注册 A/B' ($a.code -eq 0 -and $b.code -eq 0) $a.message
$at = $a.data.token; $bt = $b.data.token
Check '重复注册 40901' ((Call 'POST' '/auth/register' @{ loginName = 'smoke_a'; password = '12345678'; nickname = 'x' } $null).body.code -eq 40901) ''
Check '登录成功' ((Call 'POST' '/auth/login' @{ loginName = 'smoke_a'; password = '12345678' } $null).body.code -eq 0) ''
Check '错密码 40101' ((Call 'POST' '/auth/login' @{ loginName = 'smoke_a'; password = 'wrongpass' } $null).body.code -eq 40101) ''
Check '我的资料' ((Call 'GET' '/users/me' $null $at).body.data.nickname -eq '冒烟甲') ''

Write-Output '========== 3. 自我照顾 =========='
Check '记录今日海况' ((Call 'POST' '/moods' @{ clientUuid = 'smoke-mood-1'; moodCode = 'sea_fog'; intensity = 50 } $at).body.code -eq 0) ''
Check '海况列表' ((Call 'GET' '/moods?limit=5' $null $at).body.data.items.Count -ge 1) ''
Check '写一条拾贝' ((Call 'POST' '/glimmers' @{ clientUuid = 'smoke-glimmer-1'; content = '冒烟测试捡到一枚贝壳'; capsuleCode = '' } $at).body.code -eq 0) ''
Check '拾贝列表' ((Call 'GET' '/glimmers?limit=5' $null $at).body.data.items.Count -ge 1) ''
$acts = (Call 'GET' '/selfcare/activities' $null $at).body.data.items
Check '避风湾活动' ($acts.Count -ge 1) ''
$rid = 0
if ($acts.Count -ge 1) {
    $start = Call 'POST' '/selfcare/records' @{ clientUuid = 'smoke-care-1'; activityId = $acts[0].id } $at
    Check '开始一次练习' ($start.body.code -eq 0) $start.raw
    $rid = $start.body.data.id
    Check '结束练习' ((Call 'POST' ("/selfcare/records/" + $rid + '/finish') @{ endedAt = (Get-Date).ToString('o'); isCompleted = $true } $at).body.code -eq 0) ''
}

Write-Output '========== 4. 故事 =========='
$post = (Call 'POST' '/posts' @{ clientUuid = 'smoke-post-1'; postType = 1; title = '冒烟测试故事'; stageReef = '有点难'; stageAnchor = '先站住'; stageCoast = '现在还行'; quote = '慢慢来'; isAnonymous = $false; tagIds = @(); submit = $true } $at).body
Check '发表故事' ($post.code -eq 0) $post.message
$postId = $post.data.id
$feed = (Call 'GET' '/posts/feed?limit=10' $null $bt).body
Check '故事流包含新故事' ($feed.code -eq 0 -and ($feed.data.items | Where-Object { $_.id -eq $postId })) ''
$detail = (Call 'GET' ("/posts/" + $postId) $null $bt).body
Check '故事详情' ($detail.data.id -eq $postId -and $detail.data.title -eq '冒烟测试故事') ''
Check '浪花' ((Call 'PUT' ("/posts/" + $postId + '/interactions/1') @{} $bt).body.code -eq 0) ''
Check '添柴' ((Call 'PUT' ("/posts/" + $postId + '/interactions/2') @{} $bt).body.code -eq 0) ''
Check '自互动 40001' ((Call 'PUT' ("/posts/" + $postId + '/interactions/1') @{} $at).body.code -eq 40001) ''
Check '木匣' ((Call 'PUT' ("/posts/" + $postId + '/interactions/3') @{} $bt).body.code -eq 0) ''
Check '收藏列表' ((Call 'GET' '/posts/collected?limit=10' $null $bt).body.data.items.Count -ge 1) ''
Check '我的内容' ((Call 'GET' '/posts/mine?limit=10' $null $at).body.data.items.Count -ge 1) ''
Check '搜索' ((Call 'GET' '/search?q=冒烟' $null $bt).body.data.items.Count -ge 1) ''
Check '标签列表' ((Call 'GET' '/tags' $null $at).body.data.items.Count -ge 1) ''
$cm = (Call 'POST' ("/posts/" + $postId + '/comments') @{ clientUuid = 'smoke-comment-1'; content = '冒烟留言' } $bt).body
Check '发表留言' ($cm.code -eq 0) $cm.message
Check '留言列表' ((Call 'GET' ("/posts/" + $postId + '/comments?limit=10') $null $bt).body.data.items.Count -ge 1) ''
Check '游客留言 40301' ((Call 'POST' ("/posts/" + $postId + '/comments') @{ clientUuid = 'smoke-c2'; content = 'x' } $guest.token).body.code -eq 40301) ''

Write-Output '========== 5. 回声 =========='
$notes = (Call 'GET' '/notifications?limit=20' $null $at).body
Check '通知列表' ($notes.code -eq 0) ''
Check '未读数' ((Call 'GET' '/notifications/unread-count' $null $at).body.code -eq 0) ''
Check '全部已读' ((Call 'POST' '/notifications/read-all' $null $at).body.code -eq 0) ''

Write-Output '========== 6. 守岛人 =========='
Check '热线' ((Call 'GET' '/safety/hotlines' $null $at).body.data.items.Count -ge 1) ''
$sess = (Call 'POST' '/keeper/sessions' @{ mode = 'hug_only'; moodIntensity = 0 } $at).body
Check '开启对话' ($sess.code -eq 0) $sess.message
if ($sess.code -eq 0) {
    $sid = $sess.data.sessionId
    Check '发一句话' ((Call 'POST' ("/keeper/sessions/" + $sid + '/messages') @{ clientUuid = 'smoke-keeper-1'; content = '今天有点累' } $at).body.code -eq 0) ''
    Check '对话历史' ((Call 'GET' ("/keeper/sessions/" + $sid + '/messages?afterSeq=0') $null $at).body.code -eq 0) ''
}

Write-Output '========== 7. 内容配置 =========='
Check '语录' ((Call 'GET' '/quotes?scene=home&count=2' $null $null).body.data.items.Count -eq 2) ''
Check '文案 25 条' ((Call 'GET' '/copy' $null $null).body.data.items.Count -eq 25) ''
Check '图片 10 条' ((Call 'GET' '/images' $null $null).body.data.items.Count -eq 10) ''

Write-Output '========== 8. 灯塔来信 =========='
$letter = (Call 'POST' '/letters' @{ content = '冒烟：给未来的自己'; days = 7 } $at).body
Check '写信' ($letter.code -eq 0 -and $letter.data.status -eq 'locked') $letter.message
Check '灯塔墙' ((Call 'GET' '/letters' $null $at).body.data.items.Count -ge 1) ''
Check '未到期拆信 40001' ((Call 'POST' ("/letters/" + $letter.data.id + '/open') $null $at).body.code -eq 40001) ''
Check '游客写信 40301' ((Call 'POST' '/letters' @{ content = 'x'; days = 7 } $guest.token).body.code -eq 40301) ''

Write-Output '========== 9. 同频海湾 =========='
$pres = (Call 'POST' '/bay/presence' @{ moodCode = 'sea_fog' } $at).body
Check '挂光点' ($pres.code -eq 0 -and $pres.data.lightId.Length -eq 8) $pres.message
Check '海湾状态' ((Call 'GET' '/bay/state' $null $null).body.data.count -ge 1) ''
Check '离开海湾' ((Call 'POST' '/bay/leave' $null $at).body.code -eq 0) ''

Write-Output '========== 10. 笔友信箱 =========='
$light = (Call 'POST' '/pens/lights' @{ toUserNo = $b.data.user.userNo } $at).body
Check '递灯' ($light.code -eq 0 -and $light.data.status -eq 'pending') $light.message
$incoming = (Call 'GET' '/pens/lights/incoming' $null $bt).body.data
Check '收到灯' ($incoming.items.Count -eq 1) ''
$conv = (Call 'POST' ("/pens/lights/" + $incoming.items[0].id + '/accept') $null $bt).body
Check '接灯' ($conv.code -eq 0 -and $conv.data.conversationId -gt 0) $conv.message
Check '笔友列表' ((Call 'GET' '/pens' $null $at).body.data.items.Count -ge 1) ''
$sent = (Call 'POST' ("/pens/" + $conv.data.conversationId + '/letters') @{ content = '冒烟慢信' } $at).body
Check '寄慢信' ($sent.code -eq 0 -and $sent.data.deliverAt.Length -gt 0) $sent.message
Check '当天再寄 40001' ((Call 'POST' ("/pens/" + $conv.data.conversationId + '/letters') @{ content = 'x' } $at).body.code -eq 40001) ''

Write-Output ''
Write-Output ("========== 结果：PASS=" + $pass + "  FAIL=" + $fail + " ==========")
if ($fail -gt 0) { Write-Output ("失败项: " + ($failed -join ' / ')) }

# 清理本次 smoke 账号（其内容随外键级联删除）
$m = 'C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe'
if (Test-Path $m) {
    & $m -uroot -p123456 -e "DELETE FROM island_v2.app_user WHERE nickname IN ('smoke游客','冒烟甲','冒烟乙');" 2>$null
    Write-Output '已清理 smoke 测试账号'
}
