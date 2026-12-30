# CliniMetrics en Ubuntu con OpenResty

Guía para una ventana de despliegue autorizada. No ejecutar sobre SNW. Ensayar primero en una copia aislada. Usar una revisión de `feat/despliegue-ubuntu` que ya contenga estos cambios. La sola creación de la rama no los publica.

## Contrato de despliegue

| Parámetro | Local | Integrado |
|---|---|---|
| Servidor | 127.0.0.1:8010 | 127.0.0.1:8010 |
| Origen público en app_settings | http://127.0.0.1:8010 | https://snw.sermada.cl |
| CF_ROOT_PATH | vacío | /clinimetrics |
| Página | / | /clinimetrics/ |
| Cookie cf_session | / | /clinimetrics/ |

El prefijo se configura al iniciar. Usar segmentos alfanuméricos, guiones o guiones bajos, sin barra final. El origen guardado no contiene ruta. `CF_PUBLIC_URL` solo inicializa una instalación nueva. En instalaciones existentes se cambia con `app.configuration --public-url` o en Configuración y se reinicia el servicio. En desarrollo usar una base independiente, `CF_ENV=development` y `CF_ROOT_PATH=`. El servidor local se inicia con `.venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8010` una vez inicializada la base.

## Instalación aislada

Preparar un usuario de servicio propio y un directorio administrado por el usuario de despliegue. Los siguientes comandos suponen un usuario de despliegue sin privilegios permanentes y una instalación nueva.

```bash
sudo apt-get update
sudo apt-get install git python3-venv ca-certificates
sudo useradd --system --user-group --no-create-home --home-dir /opt/clinimetrics --shell /usr/sbin/nologin clinimetrics
sudo install -d -m 0750 -o "$(id -un)" -g clinimetrics /opt/clinimetrics
sudo install -d -m 0750 -o root -g clinimetrics /etc/clinimetrics
sudo install -d -m 0700 /var/backups/clinimetrics
cd /opt/clinimetrics
git clone --single-branch --branch feat/despliegue-ubuntu https://github.com/DavidArayaR/CliniMetrics.git .
git rev-parse HEAD
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m pip check
sudo chgrp -R clinimetrics /opt/clinimetrics
sudo chmod -R g+rX,o-rwx /opt/clinimetrics
```

Usar Python 3.11 o posterior para igualar el entorno probado. Si el Python predeterminado es anterior, crear el entorno con el intérprete adecuado. Mantener el código y el entorno sin escritura para la cuenta del servicio. No usar la carpeta, el entorno, la cuenta SQL o el puerto de SNW.

## Base y credenciales

Comprobar el motor con `SELECT VERSION();`. El proyecto admite MySQL desde 8.0.29. Ensayar también en la versión de MariaDB del destino. Crear una base exclusiva. Solo en instalaciones nuevas, ejecutar desde una sesión administrativa propia del motor, con claves independientes generadas por el administrador en lugar de los marcadores.

```sql
CREATE DATABASE clinicas_finanzas CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'clinicas_app'@'127.0.0.1' IDENTIFIED BY '<clave-web>';
CREATE USER 'clinicas_migrate'@'127.0.0.1' IDENTIFIED BY '<clave-migraciones>';
GRANT SELECT,INSERT,UPDATE,DELETE ON `clinicas\_finanzas`.* TO 'clinicas_app'@'127.0.0.1';
GRANT ALL PRIVILEGES ON `clinicas\_finanzas`.* TO 'clinicas_migrate'@'127.0.0.1';
```

La cuenta de mantenimiento necesita crear tablas, índices y disparadores. Si el motor exige privilegios adicionales para disparadores, encargar esa operación al administrador. Comprobar los permisos con SHOW GRANTS. No otorgar privilegios globales al servicio.

Copiar la plantilla solo una vez. Definir `CF_DB_PASSWORD` mediante el editor. Las credenciales de mantenimiento no van en el servicio. Evitar el historial de shell y los argumentos de proceso para contraseñas.

```bash
sudo install -m 0600 -o root -g root deploy/clinimetrics.env.example /etc/clinimetrics/clinimetrics.env
sudoedit /etc/clinimetrics/clinimetrics.env
sudo .venv/bin/python - <<'PY'
import os, pwd
from cryptography.fernet import Fernet
u = pwd.getpwnam("clinimetrics")
with open("/etc/clinimetrics/master.key", "xb") as f:
    os.fchmod(f.fileno(), 0o400)
    os.fchown(f.fileno(), u.pw_uid, u.pw_gid)
    f.write(Fernet.generate_key())
PY
```

En Linux SMTP, Gmail y Meta utilizan Fernet. Si ya existe una clave Fernet, reutilizar el archivo original con sus permisos privados. `CF_MASTER_KEY_FILE` tiene prioridad sobre `CF_GMAIL_KEY_FILE`. No regenerar la clave al actualizar. Respaldarla separadamente y cifrada. Windows sigue usando DPAPI del usuario del servicio.

Para trasladar datos desde Windows, probar primero con una copia. En esa copia y antes de arrancar el servicio, retirar únicamente las credenciales DPAPI incompatibles. Conservar el original y los respaldos. Solicitar la reconfiguración de SMTP, la nueva autorización de Gmail y el token de Meta en la instalación Linux. No ejecutar las siguientes sentencias sobre una base con credenciales Fernet válidas.

```sql
START TRANSACTION;
UPDATE app_settings SET smtp_password=NULL,reports_enabled=0,version=version+1 WHERE id=1;
UPDATE meta_api_settings SET access_token=NULL,enabled=0,version=version+1 WHERE id=1;
UPDATE gmail_settings SET client_id=NULL,client_secret=NULL,refresh_token=NULL,
 mailbox=NULL,state_hash=NULL,verifier=NULL,session_id=NULL,redirect_uri=NULL,
 page_token=NULL,history_mode=0,revision=revision+1 WHERE id=1;
COMMIT;
```

## Arranque y migraciones

Antes de migrar una copia existente, revisar los permisos. La migración 014 extiende el acceso a todas las clínicas con el rol de menor privilegio que ya tenga el usuario. Conserva los roles existentes y las cuentas sin acceso siguen sin acceso.

Desde `/opt/clinimetrics`. La función envía los comandos de administración a una unidad transitoria con las mismas variables privadas que el servicio. La cuenta de migraciones se solicita de forma interactiva.

```bash
cm_run() {
  sudo systemd-run --wait --pty --collect --uid=clinimetrics --gid=clinimetrics \
    --working-directory=/opt/clinimetrics \
    -p EnvironmentFile=/etc/clinimetrics/clinimetrics.env \
    --setenv=PYTHONDONTWRITEBYTECODE=1 \
    /opt/clinimetrics/.venv/bin/python "$@"
}
cm_run -m app.database --user clinicas_migrate
cm_run -m app.configuration --public-url https://snw.sermada.cl
```

En una base nueva sin usuarios, añadir temporalmente `CF_ADMIN_NAME` y `CF_ADMIN_EMAIL` al archivo privado. Ejecutar `cm_run -m app.auth` e ingresar la contraseña cuando se solicite. Luego retirar ambas variables. Las claves no van en el repositorio. La migración 012 permite cargar asociaciones iniciales mediante el mecanismo privado ya documentado. También se pueden vincular cuentas desde Integraciones.

```bash
sudo install -m 0644 deploy/clinimetrics.service /etc/systemd/system/clinimetrics.service
sudo systemd-analyze verify /etc/systemd/system/clinimetrics.service
sudo systemctl daemon-reload
sudo systemctl enable --now clinimetrics
sudo systemctl status clinimetrics
sudo journalctl -u clinimetrics -n 50 --no-pager
```

La unidad usa un solo proceso para evitar duplicar los ciclos de Gmail y Meta y los límites en memoria. No instala tareas de Windows ni inicia tareas financieras adicionales.

## OpenResty y Google

1. Respaldar el archivo del servidor virtual y su configuración HTTP. Incluir `openresty-http.conf.template` dentro de `http` y `openresty.conf.template` dentro del servidor HTTPS de `snw.sermada.cl`. Instalar copias en el directorio de configuración de OpenResty. No reemplazar el bloque raíz de SNW ni el certificado. Confirmar la ruta del log y los permisos.
2. OpenResty reenvía `/clinimetrics/api/health` como `/api/health`. La barra final del proxy_pass es intencional. No sumar otro prefijo en Uvicorn, ni reescribir Set-Cookie. Solo el proxy local es de confianza. El ejemplo supone que OpenResty recibe directamente el tráfico público. Si existe otro balanceador, definir primero sus rangos de confianza para recuperar la IP real. No usar cabeceras de IP aportadas directamente por el cliente.
3. Verificar que SNW no tenga otra cookie llamada `cf_session` ni un service worker que intercepte esta ruta. El proxy solo envía la cookie de CliniMetrics a este backend. Ambas páginas comparten origen. Las rutas de cookies y los nombres de almacenamiento no aíslan scripts.
4. Comprobar el resultado con `sudo openresty -t` y recargar solo tras autorización con `sudo systemctl reload openresty`. Usar el binario y nombre de unidad reales de la instalación. En producción es correcto recibir 403 al consultar el servidor interno por HTTP sin las cabeceras del proxy.
5. Registrar en Google Cloud la URI exacta `https://snw.sermada.cl/clinimetrics/api/gmail/callback`. Mantener también la URI local si procede. Descargar el JSON actualizado del cliente web, cargarlo en Historial de pagos y probar la autorización. No registrar parámetros OAuth en registros o monitores.

```bash
curl -I -X GET https://snw.sermada.cl/clinimetrics
curl -fsS https://snw.sermada.cl/clinimetrics/api/health
curl -fsS https://snw.sermada.cl/clinimetrics/api/ready
```

Esperar 308 con barra final, después dos respuestas 200. Comprobar WSS, una descarga y un enlace de invitación. Con sesión únicamente en SNW, abrir `/clinimetrics/` y confirmar que solicita las credenciales de CliniMetrics. Tras iniciar sesión, verificar que «Volver a SNW» abre `/` y que cerrar sesión en cada aplicación conserva la sesión de la otra. Ver [acuerdo de integración](../docs/CONTRATO_SNW.md).

## Pruebas en Ubuntu

Usar un entorno de pruebas sin variables de producción. Crear una instancia local desechable por motor, con base vacía `cf_test` y cuenta que pueda crear los objetos en esa base. Nunca utilizar el puerto de producción. Los comandos siguientes presuponen MySQL aislado en 3307 y MariaDB aislado en 3308.

```bash
.venv/bin/python -m unittest discover -s tests
.venv/bin/python -m tests.mysql --engine mysql --port 3307 --user cf_test_admin
.venv/bin/python -m tests.mysql --engine mariadb --port 3308 --user cf_test_admin
```

Probar las plantillas de OpenResty y systemd en un servidor de ensayo antes de promoverlas. Las pruebas Windows de proxy con Apache no certifican el servidor Linux.

## Respaldo, actualización y reversión

- Registrar `git rev-parse HEAD`, la versión de Python y `.venv/bin/python -m pip freeze` en el respaldo privado. Conservar la unidad, el archivo de entorno y los dos fragmentos de OpenResty. Separar la copia de la clave de la base de datos.
- Detener solo `clinimetrics` durante la ventana de mantenimiento. Sin operaciones DDL concurrentes, ejecutar en una consola protegida con `umask 077` y directorio privado escribible por el administrador de respaldo el comando `mysqldump -h 127.0.0.1 -u clinicas_migrate -p --single-transaction --triggers --no-tablespaces clinicas_finanzas > respaldo.sql`. Para MariaDB usar `mariadb-dump`. Comprobar salida y restauración en una instancia aislada con el mismo nombre de base y definidores de los disparadores. Cifrar el respaldo, restringir el acceso y no almacenarlo en Git.
- Revisar `git status --short` y conservar los cambios pendientes. Hacer `git fetch origin feat/despliegue-ubuntu` y `git merge --ff-only origin/feat/despliegue-ubuntu` únicamente con el árbol limpio y la rama correcta. Instalar las dependencias revisadas en un entorno preparado para la nueva versión. Ejecutar las migraciones con `cm_run -m app.database --user clinicas_migrate` y `cm_run -m app.configuration`. Reiniciar solo CliniMetrics y repetir las comprobaciones anteriores.
- Para revertir, detener CliniMetrics, restaurar la revisión anterior mediante `git switch --detach REVISION_ANTERIOR` en una copia limpia y recuperar las dependencias correspondientes. Si el esquema cambió, no aplicar migraciones inversas improvisadas. Restaurar el respaldo en una base aislada mediante `mysql -u USUARIO -p BASE_VACIA < respaldo.sql` o `mariadb`, comprobar saldos, sesiones, eventos y disparadores y cambiar la configuración solo tras conciliar las escrituras posteriores. Recuperar el entorno y la clave compatibles. Restaurar los fragmentos previos, validar OpenResty y reiniciar únicamente los componentes afectados. En una primera instalación fallida retirar solo los includes de CliniMetrics y dejar su servicio detenido.
