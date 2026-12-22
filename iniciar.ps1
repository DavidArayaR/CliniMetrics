[CmdletBinding()]
param(
    [switch]$Initialize,
    [switch]$Migrate,
    [switch]$WithMail,
    [switch]$RunDue,
    [switch]$RunMail,
    [switch]$Status,
    [string]$PublicUrl,
    [switch]$Check
)
$ErrorActionPreference = 'Stop'
if ((@($Initialize,$Migrate,$Check,$RunDue,$RunMail,$Status) | Where-Object { $_ }).Count -gt 1) {
    throw 'Seleccione un solo modo de ejecucion.'
}
Set-Location -LiteralPath $PSScriptRoot
$python = Join-Path $PSScriptRoot '.venv\Scripts\python.exe'
function Read-LocalSecret([string]$Prompt) {
    $secret = Read-Host -Prompt $Prompt -AsSecureString
    if ($secret.Length -eq 0) { throw 'La clave no puede quedar vacia.' }
    return [System.Net.NetworkCredential]::new('', $secret).Password
}
$oldDb = $env:CF_DB_PASSWORD
$oldName = $env:CF_ADMIN_NAME
$oldEmail = $env:CF_ADMIN_EMAIL
try {
    if ($Migrate) {
        $maintenanceUser = Read-Host 'Usuario de mantenimiento de MariaDB'
        if (!$maintenanceUser) { throw 'Falta la cuenta de mantenimiento.' }
        & $python -m app.database --user $maintenanceUser
        if ($LASTEXITCODE) { throw 'No se completaron las migraciones.' }
        Write-Output 'Migraciones completadas. Ejecuta iniciar.ps1 para iniciar la aplicacion.'
        return
    }
    $adminPath = Join-Path $PSScriptRoot '.env.admin.json'
    $admin = $null
    $store = Join-Path $env:LOCALAPPDATA 'ClinicasFinanzas'
    $key = Join-Path $store 'db.protected'
    if (($Initialize -or !(Test-Path -LiteralPath $key)) -and (Test-Path -LiteralPath $adminPath)) {
        $admin = Get-Content -LiteralPath $adminPath -Raw -Encoding UTF8 | ConvertFrom-Json
    }
    $localDb = (!$env:CF_DB_HOST -or $env:CF_DB_HOST -eq '127.0.0.1') -and
               (!$env:CF_DB_PORT -or $env:CF_DB_PORT -eq '3306') -and
               (!$env:CF_DB_NAME -or $env:CF_DB_NAME -eq 'clinicas_finanzas') -and
               (!$env:CF_DB_USER -or $env:CF_DB_USER -eq 'clinicas_app')
    if (!$env:CF_DB_PASSWORD -and $localDb -and (Test-Path -LiteralPath $key)) {
        Add-Type -AssemblyName System.Security
        $bytes = [Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes($key),$null,'CurrentUser')
        $env:CF_DB_PASSWORD = [Text.Encoding]::ASCII.GetString($bytes)
    }
    if (!$env:CF_DB_PASSWORD -and $localDb -and $admin.setup_id -match '^CF-setup-[a-f0-9]{32}$') {
        Add-Type -AssemblyName System.Security
        $transfer = Join-Path (Join-Path $env:TEMP $admin.setup_id) 'db.protected'
        $isOwner = [Security.Principal.WindowsIdentity]::GetCurrent().Name -eq $admin.setup_owner
        if (Test-Path -LiteralPath $transfer) {
            $bytes = [Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes($transfer),$null,'LocalMachine')
            $env:CF_DB_PASSWORD = [Text.Encoding]::ASCII.GetString($bytes)
            if ($isOwner) {
                [void][IO.Directory]::CreateDirectory($store)
                [IO.File]::WriteAllBytes($key,[Security.Cryptography.ProtectedData]::Protect($bytes,$null,'CurrentUser'))
                $verified = [Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes($key),$null,'CurrentUser')
                if ([Text.Encoding]::ASCII.GetString($verified) -cne $env:CF_DB_PASSWORD) {throw 'Error al proteger la clave'}
                Remove-Item -LiteralPath $transfer
            }
        }
    }
    if (!$env:CF_DB_PASSWORD) { $env:CF_DB_PASSWORD = Read-LocalSecret 'Clave de MariaDB para la aplicacion' }
    if ($Initialize) {
        if (!$env:CF_ADMIN_NAME) { $env:CF_ADMIN_NAME = $admin.name }
        if (!$env:CF_ADMIN_EMAIL) { $env:CF_ADMIN_EMAIL = $admin.email }
        if (!$env:CF_ADMIN_NAME) { $env:CF_ADMIN_NAME = Read-Host 'Nombre del administrador' }
        if (!$env:CF_ADMIN_EMAIL) { $env:CF_ADMIN_EMAIL = Read-Host 'Correo del administrador' }
    }
    if ($WithMail) { Write-Warning 'SMTP se administra desde Configuracion.' }
    if ($Check) {
        & $python -c "from app.database import Settings,check_database; import sys; sys.exit(0 if check_database(Settings.from_env()) else 1)"
        if ($LASTEXITCODE) { throw 'Base de datos no disponible o migraciones pendientes.' }
        Write-Output 'MariaDB OK'
        return
    }
    if ($Status) {
        & $python -m app.operations
        exit $LASTEXITCODE
    }
    if (!$RunDue -and !$RunMail) {
        if ($PublicUrl) {
            & $python -m app.configuration --public-url $PublicUrl
        } else {
            & $python -m app.configuration
        }
        if ($LASTEXITCODE) { throw 'No se pudo cargar la configuracion de MariaDB.' }
    }
    if ($Initialize) {
        & $python -m app.auth
        if ($LASTEXITCODE) { throw 'No se pudo crear el administrador.' }
    }
    if ($RunDue) {
        & $python -m app.recurring
        if ($LASTEXITCODE) { throw 'Revisar recurrencias pendientes.' }
        return
    }
    if ($RunMail) {
        & $python -m app.schedules
        if ($LASTEXITCODE) { throw 'Revisar entregas pendientes.' }
        return
    }
    & $python -m uvicorn app.main:app --host 127.0.0.1 --port 8010 --no-use-colors --forwarded-allow-ips 127.0.0.1
    if ($LASTEXITCODE) { throw 'Servidor detenido con error.' }
} finally {
    $env:CF_DB_PASSWORD = $oldDb
    $env:CF_ADMIN_NAME = $oldName
    $env:CF_ADMIN_EMAIL = $oldEmail
}
