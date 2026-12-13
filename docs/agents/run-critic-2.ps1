# Runs critic 2 (docs/agents/gemini-critic-2.md) one test folder per fresh Gemini session,
# so no session runs out of context. Folders already in the output file are skipped,
# so the script can simply be started again after an interruption.
# Run from the repository root: .\docs\agents\run-critic-2.ps1

$agy = "$env:LOCALAPPDATA\agy\bin\agy.exe"
$model = 'gemini-4-neon-high'
$out = 'docs/agents/out/critic-gemini-2.md'
$logs = 'docs/agents/out/critic-2-logs'
$folders = 'us-17', 'us-10', 'us-11', 'us-12', 'us-16', 'tk-06', 'us-18', 'tk-01', 'tk-03', 'us-06', 'us-13', 'us-15',
  'us-05', 'tk-05', 'us-14', 'us-09', 'us-08', 'us-02', 'us-03', 'us-04', 'us-01', 'us-07', 'tk-07', 'tk-08'

New-Item -ItemType Directory -Force $logs | Out-Null
$failed = @()

foreach ($folder in $folders) {
  $done = (Test-Path $out) -and (Select-String -Path $out -SimpleMatch -Pattern "## tests/$folder" -Quiet)
  if ($done) { Write-Host "skip tests/$folder (already in $out)"; continue }

  Write-Host "$(Get-Date -Format HH:mm) tests/$folder ..."
  $prompt = "Read docs/agents/gemini-critic-2.md, section Zadani, and follow it. Process only the folder tests/$folder, as the paragraph Jedna slozka na session says."
  & $agy --model $model --mode accept-edits --print-timeout 90m -p $prompt *> "$logs/$folder.txt"

  $written = (Test-Path $out) -and (Select-String -Path $out -SimpleMatch -Pattern "## tests/$folder" -Quiet)
  if ($written) { Write-Host "  ok" } else { Write-Host "  NOT WRITTEN, see $logs/$folder.txt"; $failed += $folder }
}

if ($failed.Count -eq 0) {
  Write-Host "$(Get-Date -Format HH:mm) summary ..."
  & $agy --model $model --mode accept-edits --print-timeout 30m -p "Read docs/agents/gemini-critic-2.md, section Zadani, and follow it. Jen souhrn: write only the summary." *> "$logs/summary.txt"
  Write-Host "Done: $out"
} else {
  Write-Host "Folders without a result: $($failed -join ', '). Start the script again to retry them."
}
