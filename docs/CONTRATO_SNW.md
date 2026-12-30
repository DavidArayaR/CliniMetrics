# Integración de CliniMetrics con SNW

La integración se limita al dominio compartido, el proxy inverso y la navegación. Cada aplicación administra su base de datos, usuarios, contraseñas, sesiones y permisos. Una cuenta con el mismo correo en ambos sistemas sigue siendo independiente.

## Navegación

- El menú de SNW enlaza directamente a `/clinimetrics/`. La visibilidad del enlace en SNW no concede ni revoca acceso a CliniMetrics.
- CliniMetrics solicita sus propias credenciales si falta una sesión local válida. Las invitaciones y la recuperación de contraseña se gestionan en CliniMetrics.
- «Volver a SNW» abre `/` sin cerrar la sesión de CliniMetrics. Para salir de ambos sistemas se debe cerrar cada sesión por separado.
- Para retirar todo el acceso de una persona, revisar sus cuentas y sesiones en ambas aplicaciones.

## Proxy

OpenResty mantiene SNW en `/` y reenvía `/clinimetrics/` a `127.0.0.1:8010` retirando el prefijo. Hacia CliniMetrics solo reenvía la cookie `cf_session`, cuya ruta pública es `/clinimetrics/`. Reservar ese nombre para CliniMetrics. El proxy no transmite credenciales de SNW como mecanismo de acceso.

Las dos aplicaciones comparten el mismo origen del navegador. La ruta de la cookie limita su envío, pero no aísla los scripts de ambas aplicaciones. Mantener las protecciones contra inyección de scripts en ambos sistemas.

Ver la [guía de instalación y comprobaciones](../deploy/INSTALACION_UBUNTU.md).
