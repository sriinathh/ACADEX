# Dev smoke test: login, seating save/load, and faculty extras
# Run from project root (PowerShell)

$base = 'http://localhost:5000'

Write-Host "== LOGIN as admin =="
$cred = @{ email='admin@example.com'; password='Admin123' } | ConvertTo-Json
try {
  $resp = Invoke-RestMethod -Uri "$base/api/auth/admin/login" -Method POST -ContentType 'application/json' -Body $cred -UseBasicParsing -ErrorAction Stop
  $token = $resp.token
  Write-Host "Login OK. Token length:" $token.Length
} catch {
  Write-Host "Login failed:" $_.Exception.Message
  exit 1
}

$headers = @{ Authorization = "Bearer $token" }

Write-Host "\n== POST /api/seating/save =="
$body = @{ seating = @(@{ id=900; exam='SmokeTest'; room='R-1'; rows=1; seatsPerRow=1; status='Test'; students=@(@{ roll='R1'; name='S1'; email='s1@example.com'; room='R-1'; seat='A-01' }) }) } | ConvertTo-Json -Depth 10
try {
  $r = Invoke-RestMethod -Uri "$base/api/seating/save" -Method POST -Headers $headers -ContentType 'application/json' -Body $body -UseBasicParsing -ErrorAction Stop
  Write-Host "Save response:" (ConvertTo-Json $r -Depth 5)
} catch {
  Write-Host "Save failed:" $_.Exception.Message
}

Write-Host "\n== GET /api/seating/load =="
try {
  $g = Invoke-RestMethod -Uri "$base/api/seating/load" -Method GET -Headers $headers -UseBasicParsing -ErrorAction Stop
  Write-Host "Load response:" (ConvertTo-Json $g -Depth 5)
} catch {
  Write-Host "Load failed:" $_.Exception.Message
}

Write-Host "\n== GET /api/faculty/extras/approvals =="
try { $a = Invoke-RestMethod -Uri "$base/api/faculty/extras/approvals" -Method GET -Headers $headers -UseBasicParsing -ErrorAction Stop; Write-Host "Approvals count:" ($a.approvals | Measure-Object).Count } catch { Write-Host "Approvals failed:" $_.Exception.Message }

Write-Host "\n== GET /api/faculty/extras/staff =="
try { $s = Invoke-RestMethod -Uri "$base/api/faculty/extras/staff" -Method GET -Headers $headers -UseBasicParsing -ErrorAction Stop; Write-Host "Staff count:" ($s.staff | Measure-Object).Count } catch { Write-Host "Staff failed:" $_.Exception.Message }

Write-Host "\n== GET /api/faculty/extras/analytics =="
try { $an = Invoke-RestMethod -Uri "$base/api/faculty/extras/analytics" -Method GET -Headers $headers -UseBasicParsing -ErrorAction Stop; Write-Host "Analytics:" (ConvertTo-Json $an.stats -Depth 3) } catch { Write-Host "Analytics failed:" $_.Exception.Message }

Write-Host "\n== DONE ==" 
