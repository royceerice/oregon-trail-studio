param([int]$Start=23,[string]$List='screen-list')
$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
Add-Type -AssemblyName System.Drawing
$pages=Get-Content "work/$List.json" -Raw | ConvertFrom-Json
$dir="work/family-lab/profile/Saved/Screenshots/WindowsNoEditor"
for($i=0;$i -lt $pages.Count;$i++){
 $path=Join-Path $dir ('ScreenShot{0:d5}.png' -f ($Start+$i))
 if(!(Test-Path $path)){break}
 $img=[System.Drawing.Bitmap]::FromFile((Resolve-Path $path).Path)
 try{
 $n=0
 for($x=65;$x -lt 1215;$x+=9){
 for($y=523;$y -lt 688;$y+=9){
 $p=$img.GetPixel($x,$y)
 if($p.G -gt 40 -and $p.G -gt ($p.R*1.6) -and $p.G -gt $p.B){$n++}
 }}
 [PSCustomObject]@{Index=$i+1;Id=$pages[$i].name;Buttons=$pages[$i].buttons;Pixels=$n;Image=($Start+$i)}
 }finally{$img.Dispose()}
}
