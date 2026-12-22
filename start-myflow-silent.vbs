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

' Start the background Node server silently (0 = hidden window)
WshShell.Run """" & nodeExe & """ """ & serverScript & """", 0, False

' Wait for the app to be ready, including on slower Windows startups.
serverReady = False
For attempt = 1 To 60
    On Error Resume Next
    Set request = CreateObject("MSXML2.ServerXMLHTTP.6.0")
    request.setTimeouts 500, 500, 500, 500
    request.Open "GET", "http://127.0.0.1:5173/api/storage/status", False
    request.Send
    If Err.Number = 0 Then
        If request.Status = 200 And InStr(request.responseText, """engine"":""sqlite""") > 0 Then serverReady = True
    End If
    Err.Clear
    On Error GoTo 0
    If serverReady Then Exit For
    WScript.Sleep 500
Next
If Not serverReady Then
    MsgBox "Lomi could not start. Please try opening it again.", 48, "Lomi"
    WScript.Quit 1
End If

' Check common Edge / Chrome paths for instant standalone app mode
edge1 = WshShell.ExpandEnvironmentStrings("%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe")
edge2 = WshShell.ExpandEnvironmentStrings("%ProgramFiles%\Microsoft\Edge\Application\msedge.exe")
chrome1 = WshShell.ExpandEnvironmentStrings("%ProgramFiles%\Google\Chrome\Application\chrome.exe")
chrome2 = WshShell.ExpandEnvironmentStrings("%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe")

If fso.FileExists(edge1) Then
    WshShell.Run """" & edge1 & """ --app=http://127.0.0.1:5173 --title=""Lomi""", 1, False
ElseIf fso.FileExists(edge2) Then
    WshShell.Run """" & edge2 & """ --app=http://127.0.0.1:5173 --title=""Lomi""", 1, False
ElseIf fso.FileExists(chrome1) Then
    WshShell.Run """" & chrome1 & """ --app=http://127.0.0.1:5173 --title=""Lomi""", 1, False
ElseIf fso.FileExists(chrome2) Then
    WshShell.Run """" & chrome2 & """ --app=http://127.0.0.1:5173 --title=""Lomi""", 1, False
Else
    WshShell.Run "cmd /c launch-app.bat", 0, False
End If
