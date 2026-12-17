$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add('http://127.0.0.1:4173/')
try {
  $listener.Start()
} catch {
  Write-Output 'Port 4173 is already in use. Close the other PowerShell window, then run this again.'
  exit 1
}
Write-Output 'listening on 4173. Press Ctrl+C to stop.'
$root = 'c:\Projects\gabis-cube-trainer\phone-offline'
$types = @{
  '.html' = 'text/html; charset=utf-8'
  '.css' = 'text/css; charset=utf-8'
  '.js' = 'text/javascript; charset=utf-8'
  '.svg' = 'image/svg+xml'
  '.png' = 'image/png'
  '.woff2' = 'font/woff2'
  '.webmanifest' = 'application/manifest+json'
}
try {
  while ($listener.IsListening) {
    $pending = $listener.BeginGetContext($null, $null)
    while (-not $pending.AsyncWaitHandle.WaitOne(400)) { }
    if (-not $listener.IsListening) { break }
    $ctx = $listener.EndGetContext($pending)
    $rel = $ctx.Request.Url.LocalPath
    if ($rel -eq '/') { $rel = '/index.html' }
    $file = Join-Path $root ($rel.TrimStart('/') -replace '/','\')
    if (Test-Path -LiteralPath $file -PathType Leaf) {
      $bytes = [System.IO.File]::ReadAllBytes($file)
      $ext = [System.IO.Path]::GetExtension($file).ToLowerInvariant()
      if ($types.ContainsKey($ext)) {
        $ctx.Response.ContentType = $types[$ext]
      } else {
        $ctx.Response.ContentType = 'application/octet-stream'
      }
      $ctx.Response.ContentLength64 = $bytes.Length
      $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    } else {
      $ctx.Response.StatusCode = 404
    }
    $ctx.Response.Close()
  }
} finally {
  if ($listener.IsListening) { $listener.Stop() }
  $listener.Close()
  Write-Output 'stopped'
}
