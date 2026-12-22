[CmdletBinding(SupportsShouldProcess=$true)]
param(
    [ValidateSet('Servidor','Recurrencias','Estado','Correo')]
    [string[]]$Tareas = @('Servidor','Estado'),
    [switch]$Instalar
)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$script = Join-Path $root 'iniciar.ps1'
$account = [Security.Principal.WindowsIdentity]::GetCurrent().Name
$shellPath = if ($PSVersionTable.PSEdition -eq 'Core') { Join-Path $PSHOME 'pwsh.exe' } else { Join-Path $PSHOME 'powershell.exe' }
$tasks = @{
    Servidor = @('',0)
    Recurrencias = @('-RunDue',15)
    Estado = @('-Status',5)
    Correo = @('-RunMail',5)
}
foreach ($task in $Tareas) {
    $name = "ClinicasFinanzas-$task"
    $mode,$minutes = $tasks[$task]
    $argsText = "-NoProfile -NonInteractive -WindowStyle Hidden -File `"$script`" $mode"
    if (!$Instalar) {
        [pscustomobject]@{Nombre=$name;Usuario=$account;IntervaloMinutos=$minutes;Comando=$argsText}
        continue
    }
    if (!$PSCmdlet.ShouldProcess($name,'Registrar tarea sin reemplazar una existente')) { continue }
    $action = New-ScheduledTaskAction -Execute $shellPath -Argument $argsText -WorkingDirectory $root
    $principal = New-ScheduledTaskPrincipal -UserId $account -LogonType Interactive -RunLevel Limited
    if ($minutes -eq 0) {
        $trigger = New-ScheduledTaskTrigger -AtLogOn -User $account
        $settings = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1)
    } else {
        $trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes $minutes)
        $settings = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -StartWhenAvailable
    }
    Register-ScheduledTask -TaskName $name -Principal $principal -Trigger $trigger -Action $action -Settings $settings
}
