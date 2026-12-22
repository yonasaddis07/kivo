Set WshShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
projectDir = fso.GetParentFolderName(WScript.ScriptFullName)
WshShell.CurrentDirectory = projectDir

serverScript = projectDir & "\server.js"
nodeExe = WshShell.ExpandEnvironmentStrings("%ProgramFiles%\nodejs\node.exe")
If Not fso.FileExists(nodeExe) Then
    nodeExe = WshShell.ExpandEnvironmentStrings("%LOCALAPPDATA%\Programs\nodejs\node.exe")
End If
If Not fso.FileExists(nodeExe) Then nodeExe = "node"

' Start the background Node server silently (0 = hidden window, exits cleanly if already running)
WshShell.Run """" & nodeExe & """ """ & serverScript & """", 0, False
