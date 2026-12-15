# Detiene el proceso mysqld local de desarrollo.
$procs = Get-Process mysqld -ErrorAction SilentlyContinue
if (-not $procs) {
    Write-Output "mysqld no esta corriendo."
    exit 0
}
$procs | Stop-Process -Force
Write-Output "MySQL detenido."
