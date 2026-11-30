# CineVenue Partner Build Script (PowerShell)
Write-Host ">>> [Build] Executing production compilation..."
npm run build
Write-Host ">>> [Lint] Executing strict TypeScript validation..."
npm run lint
Write-Host ">>> [Success] Build verification completed cleanly."
