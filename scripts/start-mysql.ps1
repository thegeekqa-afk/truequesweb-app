# Arranca un MySQL local para desarrollo como proceso (no como servicio de Windows).
# Los datos quedan en .mysql/data dentro del repo. La primera vez inicializa esa
# carpeta con un usuario root SIN contrasena (solo escucha en 127.0.0.1).
#
# Busca MySQL Server en "C:\Program Files\MySQL\MySQL Server *" (el mas nuevo).
# Si esta en otra ruta, define MYSQL_HOME con la carpeta que contiene bin\mysqld.exe.
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$mysqlDir = Join-Path $root ".mysql"
$ini = Join-Path $mysqlDir "my.ini"
$datadir = Join-Path $mysqlDir "data"
$pidFile = Join-Path $mysqlDir "mysqld.pid"
$errorLog = Join-Path $mysqlDir "mysqld-error.log"

if ($env:MYSQL_HOME) {
    $basedir = $env:MYSQL_HOME
} else {
    $candidate = Get-ChildItem "C:\Program Files\MySQL" -Directory -Filter "MySQL Server *" -ErrorAction SilentlyContinue |
        Sort-Object Name -Descending | Select-Object -First 1
    if (-not $candidate) {
        Write-Error "No se encontro MySQL Server. Instalalo (winget install Oracle.MySQL) o define MYSQL_HOME."
        exit 1
    }
    $basedir = $candidate.FullName
}
$mysqld = Join-Path $basedir "bin\mysqld.exe"
if (-not (Test-Path $mysqld)) {
    Write-Error "No existe $mysqld. Revisa MYSQL_HOME."
    exit 1
}
if (-not (Test-Path $ini)) {
    Write-Error "No se encontro $ini. Revisa que .mysql/ exista."
    exit 1
}

if (Get-Process mysqld -ErrorAction SilentlyContinue) {
    Write-Output "mysqld ya esta corriendo."
    exit 0
}

# Primera vez: crea la carpeta de datos con root sin contrasena.
if (-not (Test-Path (Join-Path $datadir "mysql"))) {
    Write-Output "Inicializando la carpeta de datos en $datadir (root sin contrasena)..."
    & $mysqld "--defaults-file=$ini" "--datadir=$datadir" "--log-error=$errorLog" --initialize-insecure
    if ($LASTEXITCODE -ne 0) {
        Write-Error "No se pudo inicializar MySQL. Revisa $errorLog"
        exit 1
    }
}

$mysqldArgs = @("--defaults-file=`"$ini`"", "--datadir=`"$datadir`"", "--pid-file=`"$pidFile`"", "--log-error=`"$errorLog`"")
Start-Process -FilePath $mysqld -ArgumentList $mysqldArgs -WindowStyle Hidden
Start-Sleep -Seconds 3

if (Get-Process mysqld -ErrorAction SilentlyContinue) {
    Write-Output "MySQL arrancado en 127.0.0.1:3306"
} else {
    Write-Error "mysqld no arranco. Revisa $errorLog"
    exit 1
}
