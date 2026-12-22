# Headless leg-map regression for the isolated lab. Never touches the live install.
#   pwsh -NoProfile -File work/test-map.ps1                       # inspect the lab's current pack
#   pwsh -NoProfile -File work/test-map.ps1 -Pack <path.pak> -Expect <expect.json>
# -Pack temporarily replaces the lab's StudioProbe_P.pak and always restores it.
# -Expect is written by native-map.mjs (map-expect.json) and is checked against the probe log.
param([string]$Pack,[string]$Expect,[int]$Miles=17,[int]$Seconds=120,[switch]$Stock,[switch]$Offscreen)
$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
$dir=(Resolve-Path 'work/native-lab').Path
$bin="$dir/TheOregonTrail/Binaries/Win64"
$env:APPDATA="$dir/profile/Roaming"
$env:LOCALAPPDATA="$dir/profile/Local"
$render=if($Offscreen){'-RenderOffscreen -windowed -ResX=1280 -ResY=800'}else{'-nullrhi'}
$env:STUDIO_MAP_RENDER=if($Offscreen){'1'}else{'0'}
$env:STUDIO_MAP_STOCK=if($Stock){"1"}else{"0"}
$env:STUDIO_MAP_MILES="$Miles"
$probe="$bin/ue4ss/Mods/Probe/Scripts/main.lua"
$target="$dir/TheOregonTrail/Content/Paks/StudioProbe_P.pak"
$backup="$dir/before-map.pack"
$report="$dir/map-report.txt"
if(Test-Path $backup){throw 'Previous map test interrupted: restore work/native-lab/before-map.pack to StudioProbe_P.pak first'}
if($Pack){
 $testPack=(Resolve-Path -LiteralPath $Pack).Path
 if(!$testPack.StartsWith((Resolve-Path 'work').Path+'\')){throw 'Expected a pack built under work/'}
 Copy-Item -LiteralPath $target -Destination $backup
}
try{
 if($Pack){Copy-Item -LiteralPath $testPack -Destination $target}
 Copy-Item -LiteralPath 'work/map-sim.lua' -Destination $probe
 Set-Content -LiteralPath "$report.phase" -Value 'map' -Encoding ascii
 if(Test-Path $report){Remove-Item -LiteralPath $report}
 $p=Start-Process -FilePath "$bin/TheOregonTrail_Win64_Shipping.exe" -WorkingDirectory $bin -ArgumentList "/Game/Maps/L_World $render -nosound -unattended -NoSplash -NoCrashDialog -UserDir=$dir/profile" -PassThru -WindowStyle Hidden
 try{
  for($i=0;$i -lt ($Seconds*2);$i++){if($p.WaitForExit(500)){break};if((Test-Path $report) -and (Select-String -Path $report -Pattern '^end$')){break}}
  if($p.HasExited){"exit "+$p.ExitCode}
 }finally{if(!$p.HasExited){$p.Kill();$p.WaitForExit()}}
}finally{
 Set-Content -LiteralPath "$report.phase" -Value 'idle' -Encoding ascii
 Copy-Item -LiteralPath 'work/ash-sim.lua' -Destination $probe
 if($Pack){Copy-Item -LiteralPath $backup -Destination $target;Remove-Item -LiteralPath $backup}
}
$log=Get-Content $report -Raw
Write-Output $log
if(!$log.Contains('map passed')){throw 'Map probe did not finish'}
if($Expect){
 if($Stock){node work/map-verify.mjs $Expect $report --stock}else{node work/map-verify.mjs $Expect $report}
 if($LASTEXITCODE){throw 'Map verification failed'}
}
