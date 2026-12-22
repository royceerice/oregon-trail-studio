Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
dir = fso.GetParentFolderName(WScript.ScriptFullName)
sh.CurrentDirectory = dir

' Start Node backend hidden in --app auto-shutdown mode
sh.Run "node """ & dir & "\server.mjs"" --app", 0, False
WScript.Sleep 600

' Open standalone app window (Edge or Chrome --app mode, fallback to default browser)
url = "http://localhost:3477"
edge = sh.ExpandEnvironmentStrings("%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe")
chrome = sh.ExpandEnvironmentStrings("%ProgramFiles%\Google\Chrome\Application\chrome.exe")

If fso.FileExists(edge) Then
  sh.Run """" & edge & """ --app=" & url & " --window-size=1280,860", 1, False
ElseIf fso.FileExists(chrome) Then
  sh.Run """" & chrome & """ --app=" & url & " --window-size=1280,860", 1, False
Else
  sh.Run url, 1, False
End If
