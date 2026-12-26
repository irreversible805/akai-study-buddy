param(
  [Parameter(Mandatory = $true)][string]$Demo,
  [Parameter(Mandatory = $true)][string]$Out,
  [int]$DelayMs = 4000,
  [int]$ExitAfter = 8000,
  [switch]$Packaged,
  [string]$Exe = ''
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition @"
using System.Runtime.InteropServices;
public class DpiUtil { [DllImport("user32.dll")] public static extern bool SetProcessDPIAware(); }
"@
[DpiUtil]::SetProcessDPIAware() | Out-Null

$root = Split-Path -Parent $PSScriptRoot
if ($Exe) {
  $exe = $Exe
  $argList = @("--demo=$Demo", "--exit-after=$ExitAfter")
} elseif ($Packaged) {
  $exe = Join-Path $root 'release\QoderBuddy-win32-x64\QoderBuddy.exe'
  $argList = @("--demo=$Demo", "--exit-after=$ExitAfter")
} else {
  $exe = Join-Path $root 'node_modules\electron\dist\electron.exe'
  $argList = @((Join-Path $root '.'), "--demo=$Demo", "--exit-after=$ExitAfter")
}
$p = Start-Process -FilePath $exe -ArgumentList $argList -WorkingDirectory $root -PassThru
Start-Sleep -Milliseconds $DelayMs

$bounds = [System.Windows.Forms.SystemInformation]::VirtualScreen
$bmp = New-Object System.Drawing.Bitmap $bounds.Width, $bounds.Height
$gfx = [System.Drawing.Graphics]::FromImage($bmp)
$gfx.CopyFromScreen($bounds.Left, $bounds.Top, 0, 0, $bmp.Size)

$outPath = Join-Path $root $Out
$dir = Split-Path -Parent $outPath
if (!(Test-Path $dir)) { New-Item -ItemType Directory -Path $dir | Out-Null }
$bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
$gfx.Dispose()
$bmp.Dispose()

if (-not $p.HasExited) { [void]$p.WaitForExit(15000) }
Write-Output "shot=$outPath size=$($bounds.Width)x$($bounds.Height) exited=$($p.HasExited) code=$($p.ExitCode)"
