# Run from the configured Codex worktree with exclusive use of the disposable lab.
param([int]$Seconds=240)
$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
$root = node work/choices-lab.mjs --family
if($LASTEXITCODE){throw 'Combined pack build failed'}
$project = $root | Select-Object -Last 1
foreach($run in 'family','reload'){
  $log=Join-Path $project "$run.log"
  & pwsh -NoProfile -File work/test-campaign.ps1 -Pack "$project/family.pak" -Expect "$project/$run-expect.txt" -Phases story -Seconds $Seconds *> $log
  $result=$LASTEXITCODE
  Get-Content $log -Tail 12
  if($result){throw "Family regression failed. See $log"}
}
Write-Output "Combined family and reload checks passed in $project"
