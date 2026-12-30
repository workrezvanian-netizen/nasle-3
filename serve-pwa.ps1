param(
  [int]$Port = 8080
)

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$prefix = "http://localhost:$Port/"

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($prefix)
try {
  $listener.Start()
} catch {
  Write-Host "Port $Port is busy. Trying port $($Port + 1)..." -ForegroundColor Yellow
  $Port++
  $prefix = "http://localhost:$Port/"
  $listener = New-Object System.Net.HttpListener
  $listener.Prefixes.Add($prefix)
  $listener.Start()
}

$mime = @{
  '.html'        = 'text/html; charset=utf-8'
  '.css'         = 'text/css; charset=utf-8'
  '.js'          = 'application/javascript; charset=utf-8'
  '.webmanifest' = 'application/manifest+json; charset=utf-8'
  '.json'        = 'application/json; charset=utf-8'
  '.svg'         = 'image/svg+xml'
  '.png'         = 'image/png'
  '.jpg'         = 'image/jpeg'
  '.webp'        = 'image/webp'
  '.woff2'       = 'font/woff2'
  '.woff'        = 'font/woff'
  '.ico'         = 'image/x-icon'
}

Write-Host "=========================================================" -ForegroundColor Cyan
Write-Host " NegarKhodro Gen-3 Diag PWA Server is running!" -ForegroundColor Green
Write-Host " Open in Chrome or Edge: $prefix" -ForegroundColor White
Write-Host " Click 'Install' in the address bar or top bar button." -ForegroundColor Gray
Write-Host " Press Ctrl+C to stop." -ForegroundColor Gray
Write-Host "=========================================================" -ForegroundColor Cyan

Start-Process $prefix

while ($listener.IsListening) {
  try {
    $ctx = $listener.GetContext()
    $reqPath = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath.TrimStart('/'))
    if ([string]::IsNullOrWhiteSpace($reqPath)) { $reqPath = 'index.html' }
    $filePath = Join-Path $root ($reqPath -replace '/', '\')

    if (Test-Path -LiteralPath $filePath -PathType Leaf) {
      $ext = [IO.Path]::GetExtension($filePath).ToLowerInvariant()
      $ctx.Response.ContentType = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { 'application/octet-stream' }
      # Never aggressively cache sw.js or manifest so PWA updates work cleanly
      if ($reqPath -eq 'sw.js' -or $reqPath -eq 'manifest.webmanifest') {
        $ctx.Response.Headers.Add('Cache-Control', 'no-cache')
      }
      $bytes = [IO.File]::ReadAllBytes($filePath)
      $ctx.Response.ContentLength64 = $bytes.Length
      $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    } else {
      $ctx.Response.StatusCode = 404
      $msg = [Text.Encoding]::UTF8.GetBytes('Not Found')
      $ctx.Response.OutputStream.Write($msg, 0, $msg.Length)
    }
    $ctx.Response.Close()
  } catch {
    if (-not $listener.IsListening) { break }
  }
}
