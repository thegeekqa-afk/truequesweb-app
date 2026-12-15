# Arranca MySQL local para desarrollo (sin instalarlo como servicio de Windows).
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$basedir = "C:\Program Files\MySQL\MySQL Server 8.4"
$ini = Join-Path $root ".mysql\my.ini"

if (-not (Test-Path $ini)) {
    Write-Error "No se encontro $ini. Revisa que .mysql/ exista."
    exit 1
}

if (Get-Process mysqld -ErrorAction SilentlyContinue) {
    Write-Output "mysqld ya esta corriendo."
    exit 0
}

Start-Process -FilePath "$basedir\bin\mysqld.exe" -ArgumentList "--defaults-file=`"$ini`"" -WindowStyle Hidden
Start-Sleep -Seconds 3

if (Get-Process mysqld -ErrorAction SilentlyContinue) {
    Write-Output "MySQL arrancado en 127.0.0.1:3306"
} else {
    Write-Error "mysqld no arranco. Revisa .mysql/mysqld-error.log"
    exit 1
}
