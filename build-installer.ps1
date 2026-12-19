# Builds release\LotAuction-Setup-1.2.1.exe as a self-contained Windows installer.
# Includes Electron, the Spring Boot jar, a trimmed JRE, and portable MySQL.
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$version = "1.2.1"
$runtime = Join-Path $root "release-runtime"
$release = Join-Path $root "release"
$unpacked = Join-Path $release "win-unpacked"
$mysqlSource = Join-Path $root ".local\mysql-full\PFiles64\MySQL\MySQL Server 8.4"
$electronZip = Join-Path $env:LOCALAPPDATA "electron\Cache\electron-v31.7.7-win32-x64.zip"
$sevenZip = "C:\Program Files\7-Zip\7z.exe"
$rcedit = Join-Path $root "desktop\node_modules\electron-winstaller\vendor\rcedit.exe"
$makensis = Join-Path $env:LOCALAPPDATA "electron-builder\Cache\nsis\nsis-3.0.4.1\Bin\makensis.exe"
$jlink = "D:\academy\java\bin\jlink.exe"

foreach ($tool in @($electronZip, $sevenZip, $rcedit, $makensis, $jlink)) {
  if (-not (Test-Path $tool)) { throw "Missing build tool: $tool" }
}

New-Item -ItemType Directory -Force -Path $runtime, $release | Out-Null

Write-Host "[1/6] Packaging backend jar..."
$backendRoot = $null
if ($env:BACKEND_REPO -and (Test-Path (Join-Path $env:BACKEND_REPO "pom.xml"))) {
  $backendRoot = (Resolve-Path $env:BACKEND_REPO).Path
} elseif (Test-Path (Join-Path $root "pom.xml")) {
  $backendRoot = $root
} else {
  $sibling = Join-Path $root "..\auction-rjgc"
  if (Test-Path (Join-Path $sibling "pom.xml")) {
    $backendRoot = (Resolve-Path $sibling).Path
  } else {
    throw "Missing backend Maven project. Set BACKEND_REPO or place auction-rjgc next to this repository."
  }
}
$backendDirty = git -C $backendRoot status --porcelain -- src pom.xml db 2>$null
if ($backendDirty) {
  throw "Backend working tree is dirty. Build from a clean origin/main checkout: $backendRoot"
}
$backendHead = (git -C $backendRoot rev-parse HEAD).Trim()
$originMain = (git -C $backendRoot rev-parse origin/main).Trim()
if (-not $backendHead -or -not $originMain -or $backendHead -ne $originMain) {
  throw "Backend checkout must be at origin/main ($originMain), got $backendHead. Fetch and check out a clean origin/main worktree: $backendRoot"
}
$backendCommit = (git -C $backendRoot rev-parse --short HEAD).Trim()
if (-not $backendCommit) { throw "Could not read backend commit." }
$requiredDb = @(
  "schema.sql",
  "demo-user.sql",
  "migrate-auction-withdrawn.sql",
  "migrate-property-community.sql",
  "migrate-auction-anti-sniping.sql",
  "migrate-auction-search-cache.sql",
  "migrate-login-lockout.sql"
)
foreach ($name in $requiredDb) {
  if (-not (Test-Path (Join-Path $backendRoot "db\$name"))) {
    throw "Backend db script missing: $name"
  }
}
$mavenSettings = Join-Path $backendRoot ".local\maven-settings.xml"
Push-Location $backendRoot
try {
  if (Test-Path $mavenSettings) {
    .\mvnw.cmd -q -s $mavenSettings -DskipTests package
  } else {
    .\mvnw.cmd -q -DskipTests package
  }
  if ($LASTEXITCODE -ne 0) { throw "Maven package failed." }
} finally {
  Pop-Location
}
Copy-Item (Join-Path $backendRoot "target\auction-rjgc-0.0.1-SNAPSHOT.jar") (Join-Path $runtime "backend.jar") -Force
$backendCommit | Set-Content -Encoding ascii (Join-Path $runtime "backend.commit")
$runtimeDb = Join-Path $runtime "db"
if (Test-Path $runtimeDb) { Remove-Item $runtimeDb -Recurse -Force }
Copy-Item (Join-Path $backendRoot "db") $runtimeDb -Recurse
$demoData = Join-Path $root "db\demo-data.sql"
if (-not (Test-Path $demoData)) {
  throw "Missing demo-data.sql: $demoData"
}
Copy-Item $demoData (Join-Path $runtimeDb "demo-data.sql") -Force

Write-Host "[2/6] Building trimmed JRE..."
$jreDir = Join-Path $runtime "jre"
if (Test-Path $jreDir) { Remove-Item $jreDir -Recurse -Force }
& $jlink --add-modules java.base,java.compiler,java.desktop,java.instrument,java.management,java.naming,java.net.http,java.prefs,java.rmi,java.scripting,java.security.jgss,java.security.sasl,java.sql,java.sql.rowset,java.transaction.xa,java.xml,jdk.crypto.ec,jdk.crypto.cryptoki,jdk.management,jdk.unsupported,jdk.zipfs --strip-debug --no-header-files --no-man-pages --compress=zip-6 --output $jreDir
if ($LASTEXITCODE -ne 0) { throw "jlink failed." }

Write-Host "[3/6] Staging portable MySQL..."
$mysqlDir = Join-Path $runtime "mysql"
if (Test-Path $mysqlDir) { Remove-Item $mysqlDir -Recurse -Force }
New-Item -ItemType Directory -Force -Path (Join-Path $mysqlDir "bin"), (Join-Path $mysqlDir "share"), (Join-Path $mysqlDir "lib\plugin"), (Join-Path $mysqlDir "lib\private") | Out-Null
Copy-Item (Join-Path $mysqlSource "bin\mysqld.exe"), (Join-Path $mysqlSource "bin\mysql.exe"), (Join-Path $mysqlSource "bin\mysqladmin.exe") (Join-Path $mysqlDir "bin")
Copy-Item (Join-Path $mysqlSource "bin\*.dll") (Join-Path $mysqlDir "bin")
Copy-Item (Join-Path $mysqlSource "share\*") (Join-Path $mysqlDir "share") -Recurse
Copy-Item (Join-Path $mysqlSource "lib\plugin\*") (Join-Path $mysqlDir "lib\plugin") -Recurse
Copy-Item (Join-Path $mysqlSource "lib\private\*") (Join-Path $mysqlDir "lib\private") -Recurse
foreach ($dll in @("vcruntime140.dll", "vcruntime140_1.dll", "msvcp140.dll")) {
  Copy-Item (Join-Path $env:WINDIR "System32\$dll") (Join-Path $mysqlDir "bin\$dll") -Force
}

Write-Host "[4/6] Extracting Electron..."
if (Test-Path $unpacked) { Remove-Item $unpacked -Recurse -Force }
New-Item -ItemType Directory -Force -Path $unpacked | Out-Null
& $sevenZip x $electronZip ("-o" + $unpacked) -y | Out-Null
if ($LASTEXITCODE -ne 0) { throw "Electron extraction failed." }
Rename-Item (Join-Path $unpacked "electron.exe") "落槌.exe"
Remove-Item (Join-Path $unpacked "resources\default_app.asar") -Force -ErrorAction SilentlyContinue

Write-Host "[5/6] Staging application and resources..."
$app = Join-Path $unpacked "resources\app"
New-Item -ItemType Directory -Force -Path (Join-Path $app "assets"), (Join-Path $unpacked "resources\backend") | Out-Null
Copy-Item (Join-Path $root "desktop\main.js"), (Join-Path $root "desktop\preload.js") $app
Copy-Item (Join-Path $root "desktop\assets\icon.ico"), (Join-Path $root "desktop\assets\icon.png") (Join-Path $app "assets")
@'
{
  "name": "lot-auction-desktop",
  "version": "1.2.1",
  "description": "Lot Auction desktop",
  "main": "main.js"
}
'@ | Set-Content -Encoding utf8 (Join-Path $app "package.json")
Copy-Item (Join-Path $root "web\dist") (Join-Path $unpacked "resources\web") -Recurse
Copy-Item (Join-Path $runtime "backend.jar") (Join-Path $unpacked "resources\backend\backend.jar")
Copy-Item (Join-Path $runtime "backend.commit") (Join-Path $unpacked "resources\backend\backend.commit")
Copy-Item (Join-Path $runtime "jre") (Join-Path $unpacked "resources\jre") -Recurse
Copy-Item (Join-Path $runtime "mysql") (Join-Path $unpacked "resources\mysql") -Recurse
Copy-Item (Join-Path $runtime "db") (Join-Path $unpacked "resources\db") -Recurse

$appExe = Join-Path $unpacked "落槌.exe"
$resourceExe = Join-Path $unpacked "LotAuction.exe"
Copy-Item $appExe $resourceExe -Force
& $rcedit $resourceExe --set-icon (Join-Path $root "desktop\assets\icon.ico") --set-file-version "$version.0" --set-product-version "$version.0" --set-version-string "ProductName" "落槌" --set-version-string "FileDescription" "落槌 · 商品房竞拍" --set-version-string "CompanyName" "落槌" --set-version-string "LegalCopyright" "落槌" --set-version-string "OriginalFilename" "落槌.exe"
if ($LASTEXITCODE -ne 0) { throw "rcedit failed." }
Move-Item $resourceExe $appExe -Force

Write-Host "[6/6] Building NSIS installer..."
Push-Location $root
try {
  & $makensis /V3 "installer\installer.nsi"
  if ($LASTEXITCODE -ne 0) { throw "NSIS build failed." }
} finally {
  Pop-Location
}

Write-Host "Done: $release\LotAuction-Setup-$version.exe"
$installer = Join-Path $release "LotAuction-Setup-$version.exe"
$hash = (Get-FileHash $installer -Algorithm SHA256).Hash
"$hash  LotAuction-Setup-$version.exe" | Set-Content -Encoding ascii (Join-Path $release "SHA256.txt")
Write-Host "Backend commit: $backendCommit"
Write-Host "SHA256: $hash"


