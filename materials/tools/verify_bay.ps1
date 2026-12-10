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
        $txt = $rd.ReadToEnd()
        $b = $null
        try { $b = $txt | ConvertFrom-Json } catch { }
        return @{ http = [int]$resp.StatusCode; body = $b; raw = $txt }
    }
}
function Check($name, $ok, $detail) {
    if ($ok) { $script:pass++; Write-Output ("PASS  " + $name) } else { $script:fail++; Write-Output ("FAIL  " + $name + " -> " + $detail) }
}

$A = (Call 'POST' '/auth/register' @{ loginName = 'bay_a'; password = '12345678'; nickname = '海湾甲' } $null).body.data
$B = (Call 'POST' '/auth/register' @{ loginName = 'bay_b'; password = '12345678'; nickname = '海湾乙' } $null).body.data
$guest = (Call 'POST' '/auth/guest' @{ nickname = '海湾游客' } $null).body.data
$at = $A.token; $bt = $B.token

$pa = Call 'POST' '/bay/presence' @{ moodCode = 'sea_fog' } $at
Check 'A 挂光点成功' ($pa.body.code -eq 0 -and $pa.body.data.lightId.Length -eq 8) $pa.raw
Check 'lightId 不等于 userId' ($pa.body.data.lightId -ne [string]$A.user.id) $pa.body.data.lightId
Check '初始 count=1' ($pa.body.data.count -eq 1) $pa.body.data.count

$pb = Call 'POST' '/bay/presence' @{ moodCode = 'storm' } $bt
Check 'B 挂光点 count=2' ($pb.body.data.count -eq 2) $pb.body.data.count
Check '两人 lightId 不同' ($pb.body.data.lightId -ne $pa.body.data.lightId) ''

$state = Call 'GET' '/bay/state' $null $null
$s = $state.body.data
Check '未登录也可看 state' ($state.http -eq 200 -and $s.count -ge 2) $state.raw
Check 'lights 只含 lightId/moodCode' ($s.lights[0].PSObject.Properties.Name.Count -eq 2) ($s.lights[0].PSObject.Properties.Name -join ',')
Check '响应不含 userId 字段' ($null -eq $s.lights[0].userId) ''
Check '呼吸参数 4000/6000' ($s.breath.inhaleMs -eq 4000 -and $s.breath.exhaleMs -eq 6000) ''
Check 'epochMs 对齐 10 秒' ($s.breath.epochMs % 10000 -eq 0) $s.breath.epochMs

$pa2 = Call 'POST' '/bay/presence' @{ moodCode = 'sea_fog' } $at
Check '重复 presence lightId 不变' ($pa2.body.data.lightId -eq $pa.body.data.lightId) ''
Check '重复 presence count 不变' ($pa2.body.data.count -eq 2) $pa2.body.data.count

$gt = Call 'POST' '/bay/presence' @{ moodCode = '' } $guest.token
Check '游客可挂光点' ($gt.body.code -eq 0) $gt.raw
& 'C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe' -uroot -p123456 -e "SELECT 1;" 2>$null | Out-Null

$gl = Call 'POST' '/bay/leave' $null $guest.token
Check '游客离开成功' ($gl.body.code -eq 0) $gl.raw

$al = Call 'POST' '/bay/leave' $null $at
Check 'A 离开成功' ($al.body.code -eq 0) $al.raw
$state2 = (Call 'GET' '/bay/state' $null $null).body.data
Check '离开后数量减少' ($state2.count -le 1) $state2.count
$al2 = Call 'POST' '/bay/leave' $null $at
Check '重复 leave 幂等' ($al2.body.code -eq 0) $al2.raw

Check '非法 moodCode 40001' ((Call 'POST' '/bay/presence' @{ moodCode = 'xxx' } $bt).body.code -eq 40001) ''
Check '无 token presence 40101' ((Call 'POST' '/bay/presence' @{ moodCode = 'storm' } $null).body.code -eq 40101) ''

$s1 = (Call 'GET' '/bay/state' $null $null).body.data
Start-Sleep -Seconds 1
$s2 = (Call 'GET' '/bay/state' $null $null).body.data
Check '同一周期 epochMs 相同' ($s1.breath.epochMs -eq $s2.breath.epochMs) ''

Write-Output '等待 35 秒验证 TTL…'
Start-Sleep -Seconds 35
$s3 = (Call 'GET' '/bay/state' $null $null).body.data
Check 'TTL 后光点清空' ($s3.count -eq 0) $s3.count

Write-Output ''
Write-Output ("结果: PASS=" + $pass + "  FAIL=" + $fail)
