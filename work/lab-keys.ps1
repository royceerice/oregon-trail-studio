# Real key presses for the game in the lab: watches the probe's report for lines such as "keys: press Up" and "keys:
# release Up", and posts them as Windows key messages to the lab copy's own window. Never to another program: the window
# must belong to a process started from the lab folder. Ends when the game ends.
#   powershell -NoProfile -ExecutionPolicy Bypass -File work/lab-keys.ps1 -Lab <native-lab folder> [-Seconds 300]
# The game must have a window: test-campaign.ps1 -Window. With -Offscreen or without either it has none.
param([Parameter(Mandatory=$true)][string]$Lab,[int]$Seconds=300)
Add-Type @'
using System; using System.Text; using System.Runtime.InteropServices; using System.Collections.Generic;
public static class LabKeys {
  delegate bool Each(IntPtr w, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumWindows(Each e, IntPtr l);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr w, out uint pid);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern int GetClassName(IntPtr w, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr w, uint m, IntPtr a, IntPtr b);
  public static List<IntPtr> Windows(uint pid) { var l = new List<IntPtr>(); EnumWindows((w, x) => { uint p; GetWindowThreadProcessId(w, out p); var s = new StringBuilder(64); GetClassName(w, s, 64); if (p == pid && s.ToString() == "UnrealWindow") l.Add(w); return true; }, IntPtr.Zero); return l; }
}
'@
$lab=(Resolve-Path $Lab).Path;$report=Join-Path $lab 'campaign-report.txt'
$codes=@{Up=0x26;Down=0x28;W=0x57;S=0x53;Enter=0x0D;SpaceBar=0x20}
$end=(Get-Date).AddSeconds($Seconds);$seen=0;$game=$null;$start=Get-Date
while((Get-Date) -lt $end){
  Start-Sleep -Milliseconds 40
  if(!$game){$game=Get-Process TheOregonTrail_Win64_Shipping -ErrorAction SilentlyContinue|Where-Object{$_.Path -and $_.Path.StartsWith($lab,[StringComparison]::OrdinalIgnoreCase)}|Select-Object -First 1;if($game){"game $($game.Id)"};continue}
  if($game.HasExited){'game ended';break}
  # A report from before this game is not for us.
  if(!(Test-Path $report) -or (Get-Item $report).LastWriteTime -lt $start){continue}
  try{$f=[IO.File]::Open($report,'Open','Read','ReadWrite,Delete');$r=New-Object IO.StreamReader($f);$lines=@($r.ReadToEnd() -split "`n");$r.Close()}catch{continue}
  $wanted=@($lines|Where-Object{$_ -match '^keys: (press|release) (\w+)'})
  if($wanted.Count -lt $seen){$seen=0}
  for(;$seen -lt $wanted.Count;$seen++){
    $null=$wanted[$seen] -match '^keys: (press|release) (\w+)';$down=$Matches[1] -eq 'press';$code=$codes[$Matches[2]]
    $windows=[LabKeys]::Windows($game.Id)
    foreach($w in $windows){$null=[LabKeys]::PostMessage($w,$(if($down){0x100}else{0x101}),[IntPtr]$code,$(if($down){[IntPtr]1}else{[IntPtr]([int64]0xC0000001)}))}
    "$($Matches[1]) $($Matches[2]) to $($windows.Count) window"
  }
}
