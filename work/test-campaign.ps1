# Headless campaign regression for the isolated lab. Never touches the live install.
#   powershell -NoProfile -ExecutionPolicy Bypass -File work/test-campaign.ps1 -Pack <pak> -Expect <expect.txt> [-Phases menu,play,travel,reload,stock,story] [-Offscreen]
# Temporarily replaces the lab's StudioProbe_P.pak and probe main.lua; always restores both.
param([Parameter(Mandatory=$true)][string]$Pack,[Parameter(Mandatory=$true)][string]$Expect,[string[]]$Phases=@('menu','travel','reload','stock'),[int]$Seconds=150,[switch]$Offscreen,[switch]$Window,[string]$ShotDir='')
$ErrorActionPreference='Stop'
. "$PSScriptRoot/lab-audio.ps1"
$Phases=@($Phases | ForEach-Object { $_ -split ',' } | Where-Object { $_ })
Set-Location (Split-Path $PSScriptRoot -Parent)
# The lab (game copy, probe, saves) is not in git. A worktree uses the main checkout's, which is also
# where campaign-sim.lua writes. One run at a time over all worktrees (before-campaign.pack below).
$lab='work/native-lab'
if(!(Test-Path $lab)){$lab=Join-Path (Split-Path (git rev-parse --path-format=absolute --git-common-dir)) 'work/native-lab'}
$dir=(Resolve-Path $lab).Path
$bin="$dir/TheOregonTrail/Binaries/Win64"
$env:APPDATA="$dir/profile/Roaming"
$env:LOCALAPPDATA="$dir/profile/Local"
$probe="$bin/ue4ss/Mods/Probe/Scripts/main.lua"
$target="$dir/TheOregonTrail/Content/Paks/StudioProbe_P.pak"
$backup="$dir/before-campaign.pack"
$report="$dir/campaign-report.txt"
# -Window: a real window that stays hidden (and beside the screen), so that key messages can reach the game (lab-keys.ps1).
$render=if($Offscreen){'-RenderOffscreen -windowed -ResX=1280 -ResY=800'}elseif($Window){'-windowed -ResX=1280 -ResY=800 -WinX=-4000 -WinY=100'}else{'-nullrhi'}
$env:STUDIO_CAMPAIGN_RENDER=if($Offscreen){'1'}else{'0'}
# -Offscreen: frames requested by the probe (Shot ShowUI) are copied to work/campaign-shots/<phase>-N.png
$shots="$dir/profile/Saved/Screenshots/WindowsNoEditor"
# -ShotDir: put the frames elsewhere (the Studio's Render in game, lab-render.mjs).
$shotOut=if($ShotDir){$ShotDir}else{(Join-Path (Resolve-Path 'work').Path 'campaign-shots')}
if(Test-Path $backup){throw 'Previous campaign test interrupted: restore work/native-lab/before-campaign.pack to StudioProbe_P.pak first'}
$testPack=(Resolve-Path -LiteralPath $Pack).Path
if(!$testPack.StartsWith((Resolve-Path 'work').Path+'\')){throw 'Expected a pack built under work/'}
if(Test-Path "$dir/.studio-render.lock"){if(((Get-Date)-(Get-Item "$dir/.studio-render.lock").LastWriteTime).TotalMinutes -lt 30 -and !$env:STUDIO_RENDER_JOB){throw 'The lab is in use by a Studio render (work/native-lab/.studio-render.lock)'}}
Copy-Item -LiteralPath $target -Destination $backup
$results=@{}
try{
 Copy-Item -LiteralPath $testPack -Destination $target
 [IO.File]::WriteAllText($probe, (Get-Content "$PSScriptRoot/lab-cargo.lua" -Raw) + [Environment]::NewLine + (Get-Content "$PSScriptRoot/campaign-sim.lua" -Raw))
 Copy-Item -LiteralPath $Expect -Destination "$report.expect"
 foreach($phase in $Phases){
  [IO.File]::WriteAllText("$report.phase",$phase)
  if(Test-Path $report){Remove-Item -LiteralPath $report}
  $before=@{};if(Test-Path $shots){Get-ChildItem $shots -Filter *.png | ForEach-Object {$before[$_.Name]=1}}
  $audio=[LabAudio]::new()
  $p=Start-Process -FilePath "$bin/TheOregonTrail_Win64_Shipping.exe" -WorkingDirectory $bin -ArgumentList "/Game/Maps/L_World $render -nosound -unattended -NoSplash -NoCrashDialog -UserDir=$dir/profile" -PassThru -WindowStyle Hidden
  try{
   Wait-LabGame $p $audio $Seconds $report
   if($p.HasExited){"exit "+$p.ExitCode}
  }finally{if(!$p.HasExited){$p.Kill();$p.WaitForExit()};$audio.Dispose()}
  $log=if(Test-Path $report){Get-Content $report -Raw}else{'(no report)'}
  Copy-Item -LiteralPath $report -Destination "$dir/campaign-$phase.log" -ErrorAction SilentlyContinue
  if($Offscreen -and (Test-Path $shots)){
   New-Item -ItemType Directory -Force $shotOut | Out-Null
   $k=0;Get-ChildItem $shots -Filter *.png | Where-Object {!$before[$_.Name]} | Sort-Object LastWriteTime | ForEach-Object {$k++;Copy-Item -LiteralPath $_.FullName -Destination "$shotOut/$phase-$k.png"}
   Write-Output "frames $k"
  }
  Write-Output "===== $phase"
  Write-Output $log
  $results[$phase]=$log
 }
}finally{
 [IO.File]::WriteAllText("$report.phase",'idle')
 Copy-Item -LiteralPath 'work/ash-sim.lua' -Destination $probe
 # A game that was ended from outside keeps the pack locked for a moment.
 for($i=0;$i -lt 20;$i++){try{Copy-Item -LiteralPath $backup -Destination $target -ErrorAction Stop;break}catch{if($i -eq 19){throw};Start-Sleep -Milliseconds 500}}
 Remove-Item -LiteralPath $backup
}
$need=@{menu='menu done';play='play journey started';travel='campaign saved';reload='campaign finished';stock='stock checked';story='story done'}
foreach($phase in $Phases){if(!$results[$phase].Contains($need[$phase]) -or $results[$phase].Contains('FAIL ')){throw "Campaign phase $phase did not pass"}}
node work/campaign-verify.mjs $Expect $dir ($Phases -join ',')
if($LASTEXITCODE){throw 'Campaign verification failed'}
