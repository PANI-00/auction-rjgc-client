# Builds the double-click Windows launcher 落槌.exe.
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$csc = Join-Path $env:WINDIR "Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if (-not (Test-Path $csc)) {
  $csc = Join-Path $env:WINDIR "Microsoft.NET\Framework\v4.0.30319\csc.exe"
}
if (-not (Test-Path $csc)) { throw "找不到 .NET Framework 编译器 csc.exe。" }

$source = Join-Path $root "launcher\Launcher.cs"
$icon = Join-Path $root "desktop\assets\icon.ico"
$output = Join-Path $root "落槌.exe"

& $csc /nologo /target:winexe /codepage:65001 /optimize+ `
  /win32icon:"$icon" `
  /out:"$output" `
  /r:System.dll /r:System.Drawing.dll /r:System.Windows.Forms.dll `
  "$source"

if ($LASTEXITCODE -ne 0) { throw "launcher build failed" }
Write-Host "Built $output"
