$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
$dir=(Resolve-Path 'work/family-lab').Path
$resolution=if($args -contains 'hd'){'-ResX=1920 -ResY=1080'}else{'-ResX=1280 -ResY=720'}
$bin="$dir/TheOregonTrail/Binaries/Win64"
$env:APPDATA="$dir/profile/Roaming"
$env:LOCALAPPDATA="$dir/profile/Local"

$probe="$bin/ue4ss/Mods/Probe/Scripts/main.lua"
$list=if($args -contains 'retry'){'work/retry-list.json'}else{'work/screen-list.json'}
$m=Get-Content $list -Raw | ConvertFrom-Json
$codes=($m | ForEach-Object {[int]$_.menu}) -join ','
$script=(Get-Content work/screens.lua -Raw).Replace('SCREEN_LIST',$codes)
if($args -contains 'retry'){$script=$script.Replace('age==12','age==21').Replace('or 15','or 24').Replace('age==30','age==39').Replace('and 33','and 42')}
$script | Set-Content -LiteralPath $probe -Encoding utf8NoBOM
$phase=if($args -contains "reload"){"reload"}else{"travel"}
 Set-Content -LiteralPath "$dir/report.txt.phase" -Value $phase -Encoding ascii
 if(Test-Path "$dir/report.txt"){Rename-Item -LiteralPath "$dir/report.txt" -NewName ("report-"+[guid]::NewGuid()+".txt")}
. "$PSScriptRoot/lab-audio.ps1"
$audio=[LabAudio]::new()
$p=Start-Process -FilePath "$bin/TheOregonTrail_Win64_Shipping.exe" -WorkingDirectory $bin -ArgumentList "/Game/Maps/L_World -RenderOffscreen -dx11 -windowed $resolution -ForceRes -nosound -unattended -NoSplash -NoCrashDialog -UserDir=$dir/profile" -PassThru -WindowStyle Hidden
try{
Wait-LabGame $p $audio 245 "$dir/report.txt"
if($p.HasExited){$p.ExitCode}

}finally{if(!$p.HasExited){$p.Kill();$p.WaitForExit()};$audio.Dispose()}
 $report=Get-Content "$dir/report.txt" -Raw
$report
