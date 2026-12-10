$ErrorActionPreference = 'Continue'
$base = 'http://127.0.0.1:8080/api'
$pass = 0; $fail = 0

function Call($method, $path, $obj, $token) {
    $h = @{}
    if ($token) { $h['Authorization'] = "Bearer $token" }
    try {
        $p = @{ Method = $method; Uri = ($base + $path); Headers = $h; UseBasicParsing = $true; TimeoutSec = 12 }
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
        $txt = $rd.ReadToEnd(); $b = $null
        try { $b = $txt | ConvertFrom-Json } catch { }
        return @{ http = [int]$resp.StatusCode; body = $b; raw = $txt }
    }
}
function Check($name, $ok, $detail) {
    if ($ok) { $script:pass++; Write-Output ("PASS  " + $name) } else { $script:fail++; Write-Output ("FAIL  " + $name + " -> " + $detail) }
}

$A = (Call 'POST' '/auth/register' @{ loginName = 'pen_a'; password = '12345678'; nickname = '笔友甲' } $null).body.data
$B = (Call 'POST' '/auth/register' @{ loginName = 'pen_b'; password = '12345678'; nickname = '笔友乙' } $null).body.data
$C = (Call 'POST' '/auth/register' @{ loginName = 'pen_c'; password = '12345678'; nickname = '笔友丙' } $null).body.data
$guest = (Call 'POST' '/auth/guest' @{ nickname = '笔友游客' } $null).body.data
$at = $A.token; $bt = $B.token; $ct = $C.token

Check 'A 用岛号递灯' ((Call 'POST' '/pens/lights' @{ toUserNo = $B.user.userNo } $at).body.data.status -eq 'pending') ''
Check '重复递灯幂等' ((Call 'POST' '/pens/lights' @{ toUserNo = $B.user.userNo } $at).body.data.status -eq 'pending') ''
$inc = (Call 'GET' '/pens/lights/incoming' $null $bt).body.data
Check 'B 收到 1 盏灯且不暴露身份' ($inc.items.Count -eq 1 -and $inc.items[0].PSObject.Properties.Name.Count -eq 2) ($inc.items[0].PSObject.Properties.Name -join ',')

$acc = (Call 'POST' ("/pens/lights/" + $inc.items[0].id + '/accept') $null $bt).body
Check 'B 接灯拿到会话' ($acc.code -eq 0 -and $acc.data.conversationId -gt 0) $acc.raw
$conv = $acc.data.conversationId
Check '重复接灯幂等' ((Call 'POST' ("/pens/lights/" + $inc.items[0].id + '/accept') $null $bt).body.data.conversationId -eq $conv) ''
Check 'A 笔友列表含 B' (@((Call 'GET' '/pens' $null $at).body.data.items | Where-Object { $_.alias -eq '笔友乙' })).Count -eq 1) ''
Check '已结笔友再递灯 40001' ((Call 'POST' '/pens/lights' @{ toUserNo = $B.user.userNo } $at).body.code -eq 40001) ''

# 写信
$sent = (Call 'POST' ("/pens/" + $conv + '/letters') @{ content = '明天早上你才会看到这封信。' } $at).body
Check '寄信成功返回次日送达' ($sent.code -eq 0 -and $sent.data.deliverAt.Length -gt 0) $sent.raw
Check '当天再寄 40001' ((Call 'POST' ("/pens/" + $conv + '/letters') @{ content = '再一封' } $at).body.code -eq 40001) ''
$lettersA = (Call 'GET' ("/pens/" + $conv + '/letters') $null $at).body.data
Check '未送达：A items 空、onTheWay=1' ($lettersA.items.Count -eq 0 -and $lettersA.onTheWay -eq 1) ($lettersA | ConvertTo-Json -Compress)
Check '非成员读信 40301' ((Call 'GET' ("/pens/" + $conv + '/letters') $null $ct).body.code -eq 40301) ''
Check '岛号不存在 40401' ((Call 'POST' '/pens/lights' @{ toUserNo = 'ISL-999999' } $at).body.code -eq 40401) ''
Check '游客递灯 40301' ((Call 'POST' '/pens/lights' @{ toUserNo = $B.user.userNo } $guest.token).body.code -eq 40301) ''

# 让信送达
& 'C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe' -uroot -p123456 -e ("UPDATE island_v2.private_message SET deliver_at = NOW() - INTERVAL 1 MINUTE WHERE conversation_id = " + $conv + ";") 2>$null | Out-Null
Write-Output '已让信到期，等待定时任务（最长 90 秒）…'
$arrived = $false
for ($i = 0; $i -lt 18; $i++) {
    Start-Sleep -Seconds 5
    $notes = (Call 'GET' '/notifications?limit=20' $null $bt).body.data
    if (@($notes.items | Where-Object { $_.type -eq 'pen_letter' }).Count -ge 1) { $arrived = $true; break }
}
Check '送达通知 pen_letter 出现' $arrived '超时'

$lb = (Call 'GET' ("/pens/" + $conv + '/letters') $null $bt).body.data
Check 'B 能读到信且 mine=false' ($lb.items.Count -eq 1 -and $lb.items[0].mine -eq $false -and $lb.items[0].content.Length -gt 0) ($lb | ConvertTo-Json -Compress)
$msgId = $lb.items[0].id
Check '点亮微光成功' ((Call 'POST' ("/pens/letters/" + $msgId + '/light') $null $bt).body.code -eq 0) ''
Check '重复点亮幂等' ((Call 'POST' ("/pens/letters/" + $msgId + '/light') $null $bt).body.code -eq 0) ''
$la = (Call 'GET' ("/pens/" + $conv + '/letters') $null $at).body.data
Check '寄信人看到 readLight=true' ($la.items.Count -eq 1 -and $la.items[0].readLight -eq $true) ($la | ConvertTo-Json -Compress)
Check '寄信人点自己的信 40301' ((Call 'POST' ("/pens/letters/" + $msgId + '/light') $null $at).body.code -eq 40301) ''

# 拉黑
$blk = Call 'POST' ("/blocks/" + $B.user.id) @{} $ct
& 'C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe' -uroot -p123456 -e ("INSERT IGNORE INTO island_v2.user_block (blocker_id, blocked_id, created_at) VALUES (" + $A.user.id + ", " + $C.user.id + ", NOW());") 2>$null | Out-Null
Check '拉黑状态写成功' ($blk.http -eq 200) $blk.raw

Write-Output ''
Write-Output ("结果: PASS=" + $pass + "  FAIL=" + $fail)
