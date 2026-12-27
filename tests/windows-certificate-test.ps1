# Entfernt das Stammzertifikat des BMF wie auf einem frischen Windows und prüft, dass die App die Seite danach trotzdem sicher erreicht.
$ErrorActionPreference = 'Stop'
$probe = @'
import socket, ssl
name = 'www.bundesfinanzministerium.de'
with socket.create_connection((name, 443), 20) as raw, ssl.create_default_context().wrap_socket(raw, server_hostname=name) as tls:
    issuer = dict(part[0] for part in tls.getpeercert()['issuer'])
    print(issuer['commonName'])
'@
$request = [Net.Sockets.TcpClient]::new('www.bundesfinanzministerium.de', 443)
$stream = [Net.Security.SslStream]::new($request.GetStream())
$stream.AuthenticateAsClient('www.bundesfinanzministerium.de')
$chain = [Security.Cryptography.X509Certificates.X509Chain]::new()
$null = $chain.Build([Security.Cryptography.X509Certificates.X509Certificate2]::new($stream.RemoteCertificate))
$root = $chain.ChainElements[$chain.ChainElements.Count - 1].Certificate
$stream.Dispose()
Write-Host "Stammzertifikat: $($root.Subject)"
Get-ChildItem Cert:\LocalMachine\Root, Cert:\LocalMachine\AuthRoot, Cert:\CurrentUser\Root -ErrorAction SilentlyContinue |
    Where-Object Thumbprint -eq $root.Thumbprint | Remove-Item -ErrorAction SilentlyContinue
$ErrorActionPreference = 'Continue'
$before = ($probe | python - 2>&1 | Out-String)
if ($before -notmatch 'CERTIFICATE_VERIFY_FAILED') { throw "Ohne Stammzertifikat müsste Python ablehnen, war aber: $before" }
Write-Host 'Python lehnt die Seite ohne Stammzertifikat ab, wie erwartet.'
& "$env:SystemRoot\System32\curl.exe" --silent --show-error --head --proto '=https' --noproxy '*' --max-time 20 --output NUL https://www.bundesfinanzministerium.de/
Write-Host "curl: $LASTEXITCODE"
& "$env:SystemRoot\System32\curl.exe" --version
foreach ($n in 1..6) { $hit = Get-ChildItem Cert:\LocalMachine\Root, Cert:\LocalMachine\AuthRoot, Cert:\CurrentUser\Root | Where-Object Thumbprint -eq $root.Thumbprint; Write-Host "Speicher: $($hit.PSParentPath)"; Start-Sleep 2 }
$c2 = [Security.Cryptography.X509Certificates.X509Chain]::new(); Write-Host "Build: $($c2.Build($chain.ChainElements[0].Certificate)) $($c2.ChainStatus.Status)"
$check = @'
import sys
sys.path.insert(0, 'server')
from legal_monitor import BROWSER_ONLY, SOURCES, failure_reason, fetch
try:
    print('gelesen', len(fetch(SOURCES['bmf'][1])))
except Exception as error:
    reason = failure_reason(error)
    print(reason.encode('ascii', 'replace').decode())
    sys.exit('Sicherheitszertifikat' in reason)
'@
$check | python -
if ($LASTEXITCODE) { throw 'Die App hat das fehlende Stammzertifikat nicht nachgeladen.' }
