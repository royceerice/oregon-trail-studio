# Offscreen native checkpoint replay, restricted to disposable work/ inputs.
param([Parameter(Mandatory)][string]$Pack,[string]$Checkpoint,[string]$Campaign,
 [ValidateRange(1,10)][int]$Speed=1,[ValidateRange(1,4)][int]$Clock=1,[ValidateRange(10,900)][int]$Seconds=120,[ValidateRange(0,100000)][int]$SaveIndex=0,[switch]$Repack,[switch]$Observe,[ValidateRange(1,3000)][int]$Miles=10)
$Offscreen=$true
$ErrorActionPreference='Stop'
. "$PSScriptRoot/lab-audio.ps1"
Set-Location (Split-Path $PSScriptRoot -Parent)
# Prefer a private replay copy. Do not share a game directory or probe between running jobs.
$lab=if(Test-Path 'work/replay-lab'){'work/replay-lab'}else{'work/native-lab'}
if(!(Test-Path $lab)){$lab=Join-Path (Split-Path (git rev-parse --path-format=absolute --git-common-dir)) 'work/native-lab'}
$dir=(Resolve-Path $lab).Path
$bin="$dir/TheOregonTrail/Binaries/Win64"
$env:APPDATA="$dir/profile/Roaming"
$env:LOCALAPPDATA="$dir/profile/Local"
$probe="$bin/ue4ss/Mods/Probe/Scripts/main.lua"
$target="$dir/TheOregonTrail/Content/Paks/StudioProbe_P.pak"
$backup="$dir/before-campaign.pack"
$render='-RenderOffscreen -windowed -ResX=1280 -ResY=800'
$shots="$dir/profile/Saved/Screenshots/WindowsNoEditor"
if(Test-Path $backup){throw 'Previous campaign test interrupted: restore work/native-lab/before-campaign.pack to StudioProbe_P.pak first'}
$testPack=(Resolve-Path -LiteralPath $Pack).Path
if([IO.Path]::GetExtension($testPack) -ne ".pak"){throw "Expected a .pak"}
if(!$testPack.StartsWith((Resolve-Path 'work').Path+'\')){throw 'Expected a pack built under work/'}
if(Test-Path "$dir/.studio-render.lock"){if(((Get-Date)-(Get-Item "$dir/.studio-render.lock").LastWriteTime).TotalMinutes -lt 30){throw 'The lab is in use by a Studio render (work/native-lab/.studio-render.lock)'}}
New-Item -ItemType Directory -Path work/trial -Force | Out-Null
$out=Join-Path (Resolve-Path work/trial).Path ('replay-'+[guid]::NewGuid())
New-Item -ItemType Directory $out | Out-Null
Write-Output $out
$shotOut=$out
$report=Join-Path $out 'report.txt'
[IO.File]::Copy($target,$backup,$false)
try{
 Copy-Item $probe "$out/original.lua"
 if(!$Checkpoint -and !$Campaign){throw "Provide a checkpoint or campaign-expect.txt"}
 if($SaveIndex -and !$Checkpoint){throw 'SaveIndex requires a checkpoint'}
 $key='S_OregonTrail'
 if($Campaign){
  $spec=(Resolve-Path -LiteralPath $Campaign).Path
  if(!$spec.StartsWith((Resolve-Path work).Path+'\')){throw 'Expected a campaign under work/'}
  $metadata=Get-Content -LiteralPath $spec -Raw
  if($metadata -notmatch '(?m)^scenario=(\w+)\r?$'){throw 'Missing campaign scenario'}
  $key=$Matches[1]
  foreach($field in 'year','day','oxen'){
   if($metadata -notmatch "(?m)^$field=\d+\r?$"){throw "Missing campaign field $field"}
  }
  Copy-Item -LiteralPath $spec "$out/campaign.txt"
 }
 if($Checkpoint){
  $inputPath=(Resolve-Path -LiteralPath $Checkpoint).Path
  if(!$inputPath.StartsWith((Resolve-Path 'work').Path+'\')){throw 'Expected a disposable lab checkpoint'}
  if($SaveIndex){
   # Both the original campaign trace (save <json>) and replay saves (JSON lines).
   $records=@(Get-Content -LiteralPath $inputPath | Where-Object {$_ -match '^(save )?\{'})
   if($SaveIndex -gt $records.Count){throw "Only $($records.Count) saves in this trace"}
   [IO.File]::WriteAllText("$out/input.save",($records[$SaveIndex-1] -replace '^save ',''))
  }else{Copy-Item -LiteralPath $inputPath -Destination "$out/input.save"}
  $data=Get-Content "$out/input.save" -Raw | ConvertFrom-Json
  if(!$data.TrailRun.$key){throw "Checkpoint mismatch for $key"}
 }
 if($Speed*$Clock -gt 10){throw "Choose a combined speed of at most 10x"}
 $env:OT_REPLAY=$out.Replace('\','/')
 $env:OT_SPEED="$Speed"
 $env:OT_CLOCK="$Clock"
 $env:OT_MILES="$Miles"
 $env:OT_REPACK=[int]$Repack.IsPresent
 $env:OT_OBSERVE=[int]$Observe.IsPresent
 Copy-Item -LiteralPath $testPack -Destination $target
 [IO.File]::WriteAllText($probe, (Get-Content "$PSScriptRoot/lab-cargo.lua" -Raw) + [Environment]::NewLine + (Get-Content "$PSScriptRoot/replay.lua" -Raw))
 $phase='frame'
  $before=@{};if(Test-Path $shots){Get-ChildItem $shots -Filter *.png | ForEach-Object {$before[$_.Name]=1}}
  $audio=[LabAudio]::new()
  $p=Start-Process -FilePath "$bin/TheOregonTrail_Win64_Shipping.exe" -WorkingDirectory $bin -ArgumentList "/Game/Maps/L_World $render -nosound -unattended -NoSplash -NoCrashDialog -UserDir=$dir/profile" -PassThru -WindowStyle Hidden
  try{
   Wait-LabGame $p $audio $Seconds $report
   if($p.HasExited){"exit "+$p.ExitCode}
  }finally{if(!$p.HasExited){$p.Kill();$p.WaitForExit()};$audio.Dispose()}
  $log=if(Test-Path $report){Get-Content $report -Raw}else{'(no report)'}
  if($Offscreen -and (Test-Path $shots)){
   New-Item -ItemType Directory -Force $shotOut | Out-Null
   $k=0;Get-ChildItem $shots -Filter *.png | Where-Object {!$before[$_.Name]} | Sort-Object LastWriteTime | ForEach-Object {$k++;Copy-Item -LiteralPath $_.FullName -Destination "$shotOut/$phase-$k.png"}
   Write-Output "frames $k"
  }
  Write-Output "===== $phase"
  Write-Output $log

}finally{
 if(Test-Path "$out/original.lua"){Copy-Item "$out/original.lua" $probe}
 Copy-Item -LiteralPath $backup -Destination $target
 Remove-Item -LiteralPath $backup
}
if(Test-Path $report){node work/replay-report.mjs $out;if($LASTEXITCODE){throw "Replay checks failed in $out"}}
if($log -notmatch '(?m)^PASS ' -or $log -match 'FAIL '){throw "Replay incomplete. See $report"}
