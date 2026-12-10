$ErrorActionPreference = 'Continue'
$base = 'http://127.0.0.1:8080/api'
$pass = 0; $fail = 0
function Call($method, $path, $obj, $token) {
    $h = @{}
    if ($token) { $h['Authorization'] = "Bearer $token" }
    try {
        $p = @{ Method = $method; Uri = ($base + $path); Headers = $h; UseBasicParsing = $true; TimeoutSec = 15 }
        if ($null -ne $obj) {
            $p['Body'] = ($obj | ConvertTo-Json -Depth 6 -Compress)
            $p['ContentType'] = 'application/json; charset=utf-8'
        }
        $r = Invoke-WebRequest @p
        return @{ http = [int]$r.StatusCode; body = ([System.Text.Encoding]::UTF8.GetString($r.RawContentStream.ToArray()) | ConvertFrom-Json) }
    } catch {
        $resp = $_.Exception.Response
        if ($null -eq $resp) { return @{ http = 0; body = $null } }
        $rd = New-Object System.IO.StreamReader($resp.GetResponseStream(), [System.Text.Encoding]::UTF8)
        $txt = $rd.ReadToEnd()
        $b = $null
        try { $b = $txt | ConvertFrom-Json } catch { }
        return @{ http = [int]$resp.StatusCode; body = $b; raw = $txt }
    }
}
function Check($name, $ok, $detail) {
    if ($ok) { $script:pass++; Write-Output ("PASS  " + $name) } else { $script:fail++; Write-Output ("FAIL  " + $name + " -> " + $detail) }
}

# 准备账号
$guest = (Call 'POST' '/auth/guest' @{ nickname = '灯塔验收游客' } $null).body.data
$A = (Call 'POST' '/auth/register' @{ loginName = 'lh_a'; password = '12345678'; nickname = '灯塔甲' } $null).body.data
$B = (Call 'POST' '/auth/register' @{ loginName = 'lh_b'; password = '12345678'; nickname = '灯塔乙' } $null).body.data
$gt = $guest.token; $at = $A.token; $bt = $B.token

# 1 游客被拦
$gCreate = Call 'POST' '/letters' @{ content = '游客写信'; days = 7 } $gt
Check '游客写信 40301' ($gCreate.body.code -eq 40301) $gCreate.raw
$gList = Call 'GET' '/letters' $null $gt
Check '游客看墙 40301' ($gList.body.code -eq 40301) $gList.raw

# 2 参数校验
Check 'days=5 -> 40001' ((Call 'POST' '/letters' @{ content = 'x'; days = 5 } $at).body.code -eq 40001) ''
Check '空内容 -> 40001' ((Call 'POST' '/letters' @{ content = ''; days = 7 } $at).body.code -eq 40001) ''

# 3 写 7 天信
$created = (Call 'POST' '/letters' @{ content = '给七天后的我：别急，慢慢来。'; days = 7 } $at).body
Check '写信成功 locked' ($created.code -eq 0 -and $created.data.status -eq 'locked') $created.code
Check '写信 content 不下发' ($null -eq $created.data.content) $created.data.content
$letterId = $created.data.id

# 4 墙
$wallA = (Call 'GET' '/letters' $null $at).body
$item = $wallA.data.items | Where-Object { $_.id -eq $letterId }
Check '墙里 locked 且无内容' ($item.status -eq 'locked' -and $null -eq $item.content) ($item | ConvertTo-Json -Compress)
Check 'B 的墙为空' ((Call 'GET' '/letters' $null $bt).body.data.items.Count -eq 0) ''

# 5 未到期拆 / 越权拆
Check '未到期拆信 40001' ((Call 'POST' ("/letters/" + $letterId + '/open') $null $at).body.code -eq 40001) ''
Check 'B 拆 A 的信 40301' ((Call 'POST' ("/letters/" + $letterId + '/open') $null $bt).body.code -eq 40301) ''
Check '不存在 id 40401' ((Call 'POST' '/letters/999999/open' $null $at).body.code -eq 40401) ''

# 6 让信到期
& 'C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe' -uroot -p123456 -e ("UPDATE island_v2.app_letter SET deliver_at = NOW() - INTERVAL 1 MINUTE WHERE id = " + $letterId + ";") 2>$null
Write-Output '已把 deliver_at 改到过去，等待定时任务（最长 90 秒）…'
$notified = $false
for ($i = 0; $i -lt 18; $i++) {
    Start-Sleep -Seconds 5
    $notes = (Call 'GET' '/notifications?limit=20' $null $at).body
    $hit = $notes.data.items | Where-Object { $_.type -eq 'letter_arrived' }
    if ($hit) { $notified = $true; break }
}
Check '到期通知 letter_arrived 出现' $notified '等待超时'

# 7 到期状态与拆信
$wallA2 = (Call 'GET' '/letters' $null $at).body
$item2 = $wallA2.data.items | Where-Object { $_.id -eq $letterId }
Check '状态变 due 且内容仍不下发' ($item2.status -eq 'due' -and $null -eq $item2.content) ($item2 | ConvertTo-Json -Compress)

$opened = (Call 'POST' ("/letters/" + $letterId + '/open') $null $at).body
Check '拆信成功拿到内容' ($opened.code -eq 0 -and $opened.data.content -eq '给七天后的我：别急，慢慢来。') $opened.code
$again = (Call 'POST' ("/letters/" + $letterId + '/open') $null $at).body
Check '重复拆信幂等' ($again.code -eq 0 -and $again.data.content -eq $opened.data.content) ''
$item3 = ((Call 'GET' '/letters' $null $at).body.data.items | Where-Object { $_.id -eq $letterId })
Check '列表变 read 且给内容' ($item3.status -eq 'read' -and $item3.content -eq '给七天后的我：别急，慢慢来。') ($item3 | ConvertTo-Json -Compress)

# 8 通知只一条
Start-Sleep -Seconds 65
$notes2 = (Call 'GET' '/notifications?limit=20' $null $at).body
$cnt = ($notes2.data.items | Where-Object { $_.type -eq 'letter_arrived' }).Count
Check '通知不重复（1 条）' ($cnt -eq 1) ("count=" + $cnt)

Write-Output ''
Write-Output ("结果: PASS=" + $pass + "  FAIL=" + $fail)
