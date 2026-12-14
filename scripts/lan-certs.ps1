# Gera certificado HTTPS confiável p/ servir o app (Tem Flash?) na rede Wi-Fi local (mkcert).
# Uso: npm run certs
# Requer mkcert (https://github.com/FiloSottile/mkcert) no PATH ou em ~/.local/bin/mkcert.exe

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$certs = Join-Path $root 'certs'
New-Item -ItemType Directory -Force $certs | Out-Null

$mkcert = (Get-Command mkcert -ErrorAction SilentlyContinue).Source
if (-not $mkcert) { $mkcert = Join-Path $env:USERPROFILE '.local\bin\mkcert.exe' }
if (-not (Test-Path $mkcert)) { throw 'mkcert nao encontrado. Instale: winget install FiloSottile.mkcert' }

# IPs da rede local (Wi-Fi/Ethernet)
$ips = Get-NetIPAddress -AddressFamily IPv4 |
  Where-Object { $_.PrefixOrigin -in 'Dhcp', 'Manual' -and $_.IPAddress -match '^(192\.168|10\.|172\.(1[6-9]|2\d|3[01]))' } |
  Select-Object -ExpandProperty IPAddress
if (-not $ips) { throw 'Nenhum IP de rede local encontrado' }

$names = @('localhost', '127.0.0.1') + @($ips)
if ($env:COMPUTERNAME -match '^[A-Za-z0-9-]+$') { $names += $env:COMPUTERNAME }
Write-Host "Gerando certificado para: $($names -join ', ')"

& $mkcert -install
$mkArgs = @('-cert-file', (Join-Path $certs 'cert.pem'), '-key-file', (Join-Path $certs 'key.pem')) + $names
& $mkcert @mkArgs
if (-not (Test-Path (Join-Path $certs 'cert.pem'))) { throw 'Falha ao gerar certificado' }
Copy-Item (Join-Path (& $mkcert -CAROOT) 'rootCA.pem') (Join-Path $certs 'rootCA.pem') -Force

Write-Host ''
Write-Host 'Certificados prontos em certs/. Agora: npm run lan' -ForegroundColor Green
foreach ($ip in $ips) { Write-Host "  App:            https://${ip}:4173" ; Write-Host "  Certificado CA: https://${ip}:4173/ca.crt" }
