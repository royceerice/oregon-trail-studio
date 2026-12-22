# PID-specific mute for game middleware. Never set endpoint volume.
if (-not ('LabAudio' -as [type])) {
Add-Type -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class Enumerator {}
[ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface Devices {  void All(int flow,int mask,out Collection devices); }
[ComImport, Guid("0BD7A1BE-7A1A-44DB-8397-CC5392387B5E"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface Collection {  void Count(out uint count); void Item(uint i,out Endpoint endpoint); }
[ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface Endpoint {  void Activate(ref Guid id,int context,IntPtr p,[MarshalAs(UnmanagedType.IUnknown)] out object manager); }
[ComImport, Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface Manager { void Reserved0(); void Reserved1(); void Sessions(out Sessions list); }
[ComImport, Guid("E2F5BB11-0570-40CA-ACDD-3AA01277DEE8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface Sessions {  void Count(out int count); void Get(int index,[MarshalAs(UnmanagedType.IUnknown)] out object session); }
[ComImport, Guid("BFB7FF88-7239-4FC9-8FA2-07C950BE9C6D"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface Control { void Reserved0(); void Reserved1(); void Reserved2(); void Reserved3(); void Reserved4(); void Reserved5(); void Reserved6(); void Reserved7(); void Reserved8(); void Reserved9(); void Reserved10(); void ProcessId(out int pid); }
[ComImport, Guid("87CE5498-68D6-44E5-9215-6DA47EF883D8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface Volume { void Reserved0(); void Reserved1(); void Mute(int mute,IntPtr context);void Muted(out int mute); }
public class LabAudio : IDisposable {
 readonly List<Volume> changed=new List<Volume>();
 readonly List<Manager> outputs=new List<Manager>();
 public LabAudio(){
  Collection devices;
  ((Devices)new Enumerator()).All(0,1,out devices);
  uint count; devices.Count(out count);
  for(uint i=0;i<count;i++){
   Endpoint endpoint; devices.Item(i,out endpoint);
   var id=typeof(Manager).GUID; object m;
   endpoint.Activate(ref id,23,IntPtr.Zero,out m); outputs.Add((Manager)m);
  }
 }
 public int Poll(int pid){
  int matches=0;
  foreach(var m in outputs){
   Sessions list;m.Sessions(out list); int count;list.Count(out count);
   for(int j=0;j<count;j++){
    object session;list.Get(j,out session);
    int owner;((Control)session).ProcessId(out owner);
    if(owner!=pid)continue;
    var v=(Volume)session;int mute;v.Muted(out mute);
    if(mute==0){v.Mute(1,IntPtr.Zero);changed.Add(v);}
    v.Muted(out mute);if(mute==0)throw new Exception("Lab session did not mute");
    matches++;
   }
   Marshal.ReleaseComObject(list);
  }
  return matches;
 }
 public void Dispose(){foreach(var v in changed)try{v.Mute(0,IntPtr.Zero);}catch(COMException){} changed.Clear();}
}
'@

}
function Wait-LabGame {
 param([Diagnostics.Process]$Game,[LabAudio]$Audio,[double]$Seconds,[string]$LogFile)
 $timer=[Diagnostics.Stopwatch]::StartNew()
 $muted=0
 while($timer.Elapsed.TotalSeconds -lt $Seconds -and !$Game.HasExited){
  $muted=[Math]::Max($muted,$Audio.Poll($Game.Id))
  $interval=if($muted -or $timer.Elapsed.TotalSeconds -gt 12){180}else{35}
  if($Game.WaitForExit($interval)){break}
  if((Test-Path -LiteralPath $LogFile) -and (Select-String -LiteralPath $LogFile -Pattern '^end$')){break}
 }
 Write-Host "Audio: -nosound, verified muted sessions $muted for lab PID $($Game.Id)"
}
