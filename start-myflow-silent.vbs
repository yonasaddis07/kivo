Set WshShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
projectDir = fso.GetParentFolderName(WScript.ScriptFullName)
WshShell.CurrentDirectory = projectDir

serverScript = projectDir & "\server.js"

' Start the background Node server silently (0 = hidden window)
WshShell.Run "node """ & serverScript & """", 0, False

' Give the local node server a moment to bind
WScript.Sleep 500

' Check common Edge / Chrome paths for instant standalone app mode
edge1 = WshShell.ExpandEnvironmentStrings("%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe")
edge2 = WshShell.ExpandEnvironmentStrings("%ProgramFiles%\Microsoft\Edge\Application\msedge.exe")
chrome1 = WshShell.ExpandEnvironmentStrings("%ProgramFiles%\Google\Chrome\Application\chrome.exe")
chrome2 = WshShell.ExpandEnvironmentStrings("%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe")

If fso.FileExists(edge1) Then
    WshShell.Run """" & edge1 & """ --app=http://127.0.0.1:5173 --title=""ፈጽም (MyFlow)""", 1, False
ElseIf fso.FileExists(edge2) Then
    WshShell.Run """" & edge2 & """ --app=http://127.0.0.1:5173 --title=""ፈጽም (MyFlow)""", 1, False
ElseIf fso.FileExists(chrome1) Then
    WshShell.Run """" & chrome1 & """ --app=http://127.0.0.1:5173 --title=""ፈጽም (MyFlow)""", 1, False
ElseIf fso.FileExists(chrome2) Then
    WshShell.Run """" & chrome2 & """ --app=http://127.0.0.1:5173 --title=""ፈጽም (MyFlow)""", 1, False
Else
    WshShell.Run "cmd /c launch-app.bat", 0, False
End If
