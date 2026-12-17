# Starts the local FastAPI backend (:18473) and Vite React UI (:18474) together.
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$uvicorn = Join-Path $root "core\.venv\Scripts\uvicorn.exe"
if (-not (Test-Path $uvicorn)) {
    throw "Missing $uvicorn. Create the core venv first: cd core; python -m venv .venv; .\.venv\Scripts\pip install -e '.[api,groq,pdf,docx]'"
}

$api = Start-Process -FilePath $uvicorn `
    -ArgumentList "lexguard.api:create_app", "--factory", "--host", "127.0.0.1", "--port", "18473" `
    -WorkingDirectory (Join-Path $root "core") `
    -NoNewWindow -PassThru

Write-Host "LexGuard API running on http://127.0.0.1:18473 (PID $($api.Id))"
try {
    Push-Location $root
    npm run dev -- --port 18474
} finally {
    Pop-Location
    if ($api -and -not $api.HasExited) {
        Stop-Process -Id $api.Id -Force -ErrorAction SilentlyContinue
    }
}
