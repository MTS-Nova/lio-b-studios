<#
.SYNOPSIS
    Envía notificaciones por Gmail SMTP (STARTTLS, puerto 587).
.DESCRIPTION
    Sin credenciales embebidas. Usa el mismo esquema de variables que el workflow:
    SMTP_USER / SMTP_PASS (GitHub Secrets), con fallback a MTS_SMTP_USER / MTS_SMTP_PASS
    para uso local. Si no hay credenciales, termina con código 1.
.EXAMPLE
    $env:SMTP_USER = 'cuenta@gmail.com'
    $env:SMTP_PASS = 'app-password'
    .\notificar.ps1 -Asunto 'Sitio bloqueado' -Cuerpo 'Detalle del incidente' -Urgente
#>
param(
    [string]$Asunto,
    [string]$Cuerpo,
    [switch]$Urgente,
    [string]$Para = 'teknotech.oficial@gmail.com'
)

$ErrorActionPreference = 'Stop'

# Asegurar que emojis / acentos se muestren y se codifiquen correctamente.
try {
    [Console]::OutputEncoding = [System.Text.Encoding]::UTF8
} catch {
    # Entornos sin consola (CI): se ignora.
}

# Un solo esquema: SMTP_USER/SMTP_PASS, con compatibilidad hacia atrás en local.
$usuario  = if ($env:SMTP_USER) { $env:SMTP_USER } elseif ($env:MTS_SMTP_USER) { $env:MTS_SMTP_USER } else { $null }
$password = if ($env:SMTP_PASS) { $env:SMTP_PASS } elseif ($env:MTS_SMTP_PASS) { $env:MTS_SMTP_PASS } else { $null }

if ([string]::IsNullOrWhiteSpace($usuario) -or [string]::IsNullOrWhiteSpace($password)) {
    Write-Error 'Faltan credenciales: definí SMTP_USER y SMTP_PASS (o MTS_SMTP_USER y MTS_SMTP_PASS) antes de ejecutar el script.'
    exit 1
}

if ([string]::IsNullOrWhiteSpace($Asunto)) {
    Write-Error 'El parámetro -Asunto es obligatorio.'
    exit 1
}

if ([string]::IsNullOrWhiteSpace($Cuerpo)) {
    Write-Error 'El parámetro -Cuerpo es obligatorio.'
    exit 1
}

$asuntoFinal = if ($Urgente) { "[URGENTE] $Asunto" } else { $Asunto }
$prioridad   = if ($Urgente) { [System.Net.Mail.MailPriority]::High } else { [System.Net.Mail.MailPriority]::Normal }

$smtp = New-Object System.Net.Mail.SmtpClient('smtp.gmail.com', 587)
$smtp.EnableSsl = $true   # En el puerto 587, EnableSsl = STARTTLS
$smtp.UseDefaultCredentials = $false
$smtp.Credentials = New-Object System.Net.NetworkCredential($usuario, $password)
$smtp.Timeout = 30000

$mensaje = New-Object System.Net.Mail.MailMessage
try {
    $mensaje.From = New-Object System.Net.Mail.MailAddress($usuario, 'M.T.S. Nova Security')
    foreach ($destinatario in ($Para -split ',')) {
        $destino = $destinatario.Trim()
        if ($destino) { $mensaje.To.Add($destino) }
    }
    $mensaje.Subject = $asuntoFinal
    $mensaje.Body = $Cuerpo
    $mensaje.IsBodyHtml = $false
    $mensaje.Priority = $prioridad
    $mensaje.SubjectEncoding = [System.Text.Encoding]::UTF8
    $mensaje.BodyEncoding = [System.Text.Encoding]::UTF8

    Write-Host '--- Envío de correo M.T.S. Nova ---'
    Write-Host 'Servidor: smtp.gmail.com:587 (STARTTLS)'
    Write-Host "Para: $($mensaje.To -join ', ')"
    Write-Host "Asunto: $asuntoFinal"
    Write-Host "Prioridad: $prioridad"
    Write-Host '-----------------------------------'

    $smtp.Send($mensaje)

    Write-Host 'RESULTADO: OK - correo enviado correctamente.'
    exit 0
} catch {
    Write-Host "RESULTADO: ERROR - $($_.Exception.Message)"
    exit 1
} finally {
    if ($mensaje) { $mensaje.Dispose() }
    if ($smtp) { $smtp.Dispose() }
}
