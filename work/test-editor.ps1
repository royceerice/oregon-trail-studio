$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
$dir=(Resolve-Path 'work/native-lab').Path
$bin="$dir/TheOregonTrail/Binaries/Win64"
$env:APPDATA="$dir/profile/Roaming"
$env:LOCALAPPDATA="$dir/profile/Local"

$probe="$bin/ue4ss/Mods/Probe/Scripts/main.lua"
$case=Get-Content work/branch-result.json -Raw | ConvertFrom-Json
if ($case.towns[1] -notmatch '^ZZStudioTown[a-f0-9]{18}$'){throw 'Invalid fixture'}
$testPack=(Resolve-Path -LiteralPath $case.pack).Path
if(!$testPack.StartsWith((Resolve-Path 'work/trial').Path+'\')){throw 'Expected isolated build'}
$target="$dir/TheOregonTrail/Content/Paks/StudioProbe_P.pak"
$backup="$dir/before-editor.pack"
if(Test-Path $backup){throw 'Previous test interrupted'}
Copy-Item -LiteralPath $target -Destination $backup
try{
Copy-Item -LiteralPath $testPack -Destination $target
$lua=(Get-Content work/ash-sim.lua -Raw).Replace('ZZStudioTown49be85dd408e000002',$case.towns[1]).Replace('local items=gm:GetShopItems()', 'local items=gm:GetShopItems();assert(#items==2,"expected two offers")')
[IO.File]::WriteAllText($probe,$lua,[Text.UTF8Encoding]::new($false))
$branch=Get-Content "$dir/branch.json" -Raw | ConvertFrom-Json
if($branch.first -or $branch.project -ne 'ash-ford-independent'){throw 'Build append-only demo first'}
$expected=@{travel='arrival saved';buy='checkout saved';reload='reload passed'}
foreach($phase in 'travel','buy','reload'){
 Set-Content -LiteralPath "$dir/report.txt.phase" -Value $phase -Encoding ascii
 try{
 if(Test-Path "$dir/report.txt"){Rename-Item -LiteralPath "$dir/report.txt" -NewName ("report-"+[guid]::NewGuid()+".txt")}
$p=Start-Process -FilePath "$bin/TheOregonTrail_Win64_Shipping.exe" -WorkingDirectory $bin -ArgumentList "/Game/Maps/L_World -nullrhi -nosound -unattended -NoSplash -NoCrashDialog -UserDir=$dir/profile" -PassThru -WindowStyle Hidden
try{
for($i=0;$i -lt 36;$i++){if($p.WaitForExit(500)){break};if((Test-Path "$dir/report.txt") -and (Select-String -Path "$dir/report.txt" -Pattern '^end$')){break}}
if($p.HasExited){$p.ExitCode}

}finally{if(!$p.HasExited){$p.Kill();$p.WaitForExit()}}
 $report=Get-Content "$dir/report.txt" -Raw
 Copy-Item -LiteralPath "$dir/report.txt" -Destination "$dir/editor-$phase.log"
 if(!$report.Contains($expected[$phase])){throw $report}
 if($phase -ne 'reload'){
  $suffix=if($phase -eq 'travel'){'fixture'}else{'purchase'}
  $data=Get-Content "$dir/report.txt.$suffix" -Raw | ConvertFrom-Json
  $run=$data.TrailRun.S_OregonTrail
  if($run.Location -ne $case.towns[1] -or $run.GameState -ne 'Location' -or $data.Profile.TotalMilesTraveled -ne 17 -or ($run.CurrentLeg.RoutePath -join ',') -ne ($case.roads -join ',')){throw 'Wrong arrival or route'}
 }
 Write-Output $report
 } finally {Set-Content "$dir/report.txt.phase" 'idle' -Encoding ascii}
}

}finally{
 Copy-Item -LiteralPath $backup -Destination $target
 Copy-Item -LiteralPath 'work/ash-sim.lua' -Destination $probe
 Move-Item -LiteralPath $backup -Destination "$dir/previous-editor.pack" -Force
}