$ErrorActionPreference = 'Stop'
$base = 'http://127.0.0.1:8080/api'
$script:pass = 0
$script:fail = 0

function Body($obj) { return ($obj | ConvertTo-Json -Depth 6 -Compress) }

function Call($method, $path, $obj, $token) {
    $headers = @{}
    if ($token) { $headers['Authorization'] = "Bearer $token" }
    try {
        $params = @{
            Method = $method; Uri = ($base + $path); Headers = $headers;
            UseBasicParsing = $true; TimeoutSec = 12
        }
        if ($null -ne $obj) {
            $params['Body'] = Body $obj
            $params['ContentType'] = 'application/json; charset=utf-8'
        }
        $r = Invoke-WebRequest @params
        $json = [System.Text.Encoding]::UTF8.GetString($r.RawContentStream.ToArray())
        return @{ http = [int]$r.StatusCode; body = ($json | ConvertFrom-Json) }
    } catch {
        $resp = $_.Exception.Response
        if ($null -eq $resp) { return @{ http = 0; body = $null; error = $_.Exception.Message } }
        $rd = New-Object System.IO.StreamReader($resp.GetResponseStream(), [System.Text.Encoding]::UTF8)
        $text = $rd.ReadToEnd()
        $parsed = $null
        try { $parsed = $text | ConvertFrom-Json } catch { }
        return @{ http = [int]$resp.StatusCode; body = $parsed; raw = $text }
    }
}

function Check($name, $ok, $detail) {
    if ($ok) { $script:pass++; Write-Output ("PASS  " + $name) }
    else { $script:fail++; Write-Output ("FAIL  " + $name + "  -> " + $detail) }
}

# ---------- 1. 游客 ----------
$g = Call 'POST' '/auth/guest' @{ nickname = '验收游客' } $null
Check '游客登录' ($g.http -eq 200 -and $g.body.code -eq 0) ($g.raw)
Check '游客 registered=false' ($g.body.data.registered -eq $false) ($g.body.data.registered)
Check '游客编号格式 ISL-xxxxxx' ($g.body.data.user.userNo -match '^ISL-\d{6}$') $g.body.data.user.userNo
$gtoken = $g.body.data.token

# ---------- 2. 注册 ----------
$a = Call 'POST' '/auth/register' @{ loginName = 'verify_a'; password = '12345678'; nickname = '验收甲' } $null
$b = Call 'POST' '/auth/register' @{ loginName = 'verify_b'; password = '12345678'; nickname = '验收乙' } $null
Check '注册A' ($a.http -eq 200) $a.raw
Check '注册B' ($b.http -eq 200) $b.raw
Check '注册 registered=true' ($a.body.data.registered -eq $true) $a.body.data.registered
Check '注册编号格式' ($a.body.data.user.userNo -match '^ISL-\d{6}$') $a.body.data.user.userNo
$atok = $a.body.data.token; $btok = $b.body.data.token

# ---------- 3. 游客一篇限制 ----------
$p1 = Call 'POST' '/posts' @{ clientUuid = 'v-g1'; postType = 2; content = '游客第一句'; isAnonymous = $true; tagIds = @(); submit = $true } $gtoken
Check '游客第1篇成功' ($p1.http -eq 200 -and $p1.body.code -eq 0) $p1.raw
Check '游客 postNo 格式' ($p1.body.data.postNo -match '^ISL-P-\d{6}$') $p1.body.data.postNo
$p2 = Call 'POST' '/posts' @{ clientUuid = 'v-g2'; postType = 2; content = '游客第二句'; isAnonymous = $true; tagIds = @(); submit = $true } $gtoken
Check '游客第2篇被拦 40001' ($p2.body.code -eq 40001) $p2.raw
$gd = Call 'GET' ("/posts/" + $p1.body.data.id) $null $gtoken
Check '游客内容作者名=岛上的一位游客' ($gd.body.data.authorAlias -eq '岛上的一位游客') $gd.body.data.authorAlias

# ---------- 4. 匿名脱敏 ----------
$an = Call 'POST' '/posts' @{ clientUuid = 'v-a1'; postType = 1; title = '匿名测试'; stageReef = '难'; stageAnchor = '走'; stageCoast = '好'; isAnonymous = $true; tagIds = @(); submit = $true } $atok
Check '匿名故事创建' ($an.http -eq 200) $an.raw
$anId = $an.body.data.id
$anDetailB = Call 'GET' ("/posts/" + $anId) $null $btok
Check 'B 看详情作者=匿名岛民' ($anDetailB.body.data.authorAlias -eq '匿名岛民') $anDetailB.body.data.authorAlias
$feedB = Call 'GET' '/posts/feed?limit=30' $null $btok
$row = $feedB.body.data.items | Where-Object { $_.id -eq $anId }
Check 'B 看 feed 作者=匿名岛民' ($row.authorAlias -eq '匿名岛民') $row.authorAlias
$anDetailA = Call 'GET' ("/posts/" + $anId) $null $atok
Check '作者自己看详情也不露真名' ($anDetailA.body.data.authorAlias -eq '匿名岛民') $anDetailA.body.data.authorAlias

# ---------- 5. 自互动 ----------
$self = Call 'PUT' ("/posts/" + $anId + '/interactions/1') @{} $atok
Check '自己浪花 40001' ($self.body.code -eq 40001) $self.raw

# ---------- 6. 拉黑后互动 ----------
$blk = Call 'POST' ("/blocks/" + $a.body.data.user.id) @{} $btok
Check 'B 拉黑 A' ($blk.http -eq 200) $blk.raw
$blocked = Call 'PUT' ("/posts/" + $anId + '/interactions/2') @{} $btok
Check '拉黑后添柴 40301' ($blocked.body.code -eq 40301) $blocked.raw
$feedAfter = Call 'GET' '/posts/feed?limit=30' $null $btok
$seen = $feedAfter.body.data.items | Where-Object { $_.id -eq $anId }
Check '拉黑后 feed 不可见' ($null -eq $seen) 'still visible'
$unblk = Call 'DELETE' ("/blocks/" + $a.body.data.user.id) $null $btok
Check '取消拉黑' ($unblk.http -eq 200) $unblk.raw

# ---------- 7. 正常互动与计数 ----------
$w = Call 'PUT' ("/posts/" + $anId + '/interactions/1') @{} $btok
Check 'B 浪花成功' ($w.http -eq 200) $w.raw
$d2 = Call 'GET' ("/posts/" + $anId) $null $btok
Check '计数 waveCount=1' ($d2.body.data.waveCount -eq 1) $d2.body.data.waveCount

# ---------- 8. 留言 ----------
$cm = Call 'POST' ("/posts/" + $anId + '/comments') @{ clientUuid = 'v-c1'; content = '验收留言' } $btok
Check '注册用户留言成功' ($cm.http -eq 200) $cm.raw
$cl = Call 'GET' ("/posts/" + $anId + '/comments?limit=20') $null $btok
Check '留言列表可见' ($cl.body.data.items.Count -ge 1) $cl.body.data.items.Count
$cmGuest = Call 'POST' ("/posts/" + $anId + '/comments') @{ clientUuid = 'v-c2'; content = '游客留言' } $gtoken
Check '游客留言 40301' ($cmGuest.body.code -eq 40301) $cmGuest.raw

# ---------- 9. 限流 ----------
$limited = $false
for ($i = 1; $i -le 31; $i++) {
    $m = Call 'POST' '/moods' @{ moodCode = 'sunny_breeze' } $atok
    if ($m.body.code -eq 42901) { $limited = $true; Write-Output ("      第 " + $i + " 次触发 42901"); break }
}
Check '写限流触发 42901' $limited '未触发'

# ---------- 10. 只读接口回归 ----------
$copy = Call 'GET' '/copy' $null $null
$imgs = Call 'GET' '/images' $null $null
$quotes = Call 'GET' '/quotes?scene=home&count=2' $null $null
Check '/copy 25 条' ($copy.body.data.items.Count -eq 25) $copy.body.data.items.Count
Check '/images 10 条' ($imgs.body.data.items.Count -eq 10) $imgs.body.data.items.Count
Check '/quotes 返回 2 条' ($quotes.body.data.items.Count -eq 2) $quotes.body.data.items.Count

Write-Output ''
Write-Output ("结果: PASS=" + $script:pass + "  FAIL=" + $script:fail)
