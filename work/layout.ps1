$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
$dir=(Resolve-Path 'work/family-lab').Path
$resolution=if($args -contains 'hd'){'-ResX=1920 -ResY=1080'}else{'-ResX=1280 -ResY=720'}
$bin="$dir/TheOregonTrail/Binaries/Win64"
$env:APPDATA="$dir/profile/Roaming"
$env:LOCALAPPDATA="$dir/profile/Local"

$probe="$bin/ue4ss/Mods/Probe/Scripts/main.lua"
Get-Content -Path 'work/layout.lua' | Set-Content -LiteralPath $probe -Encoding utf8NoBOM
$phase=if($args -contains "reload"){"reload"}else{"travel"}
 Set-Content -LiteralPath "$dir/report.txt.phase" -Value $phase -Encoding ascii
 if(Test-Path "$dir/report.txt"){Rename-Item -LiteralPath "$dir/report.txt" -NewName ("report-"+[guid]::NewGuid()+".txt")}
. "$PSScriptRoot/lab-audio.ps1"
$audio=[LabAudio]::new()
$p=Start-Process -FilePath "$bin/TheOregonTrail_Win64_Shipping.exe" -WorkingDirectory $bin -ArgumentList "/Game/Maps/L_World -RenderOffscreen -dx11 -windowed $resolution -ForceRes -nosound -unattended -NoSplash -NoCrashDialog -UserDir=$dir/profile" -PassThru -WindowStyle Hidden
try{
Wait-LabGame $p $audio 52.5 "$dir/report.txt"
if($p.HasExited){$p.ExitCode}

}finally{if(!$p.HasExited){$p.Kill();$p.WaitForExit()};$audio.Dispose()}
 $report=Get-Content "$dir/report.txt" -Raw
$report
