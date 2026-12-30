# CliniMetrics · Uso y administración

## Integración con SNW

En desarrollo, dejar `CF_ROOT_PATH` vacío y usar `http://127.0.0.1:8010`. Para publicar en `https://snw.sermada.cl/clinimetrics/`, guardar solo `https://snw.sermada.cl` como origen público y configurar `CF_ROOT_PATH=/clinimetrics`. OpenResty elimina el prefijo al reenviar a Uvicorn. No duplicarlo con `--root-path`.

SNW y CliniMetrics comparten dominio, proxy inverso y enlaces de navegación. Cada aplicación administra sus usuarios, autenticación, sesiones y permisos de forma independiente. Consultar el [acuerdo de integración](docs/CONTRATO_SNW.md) y la [guía de Ubuntu](deploy/INSTALACION_UBUNTU.md) para instalar el [servicio independiente](deploy/clinimetrics.service), configurar el proxy, migrar datos y revertir el despliegue.

## Rama de planilla simplificada

Al iniciar sesión se abre la planilla con el filtro de clínicas y las vistas Diaria, Semanal, Mensual, Anual y Rango. Un administrador global puede abrir **Integraciones** en el menú lateral para configurar el token, vincular cuentas de WhatsApp y activar la sincronización horaria de Meta.

**Semanal** muestra de lunes a domingo según la fecha elegida. Las flechas cambian de semana. En **Rango**, selecciona Desde y Hasta. La planilla incluye ambas fechas y actualiza los importes y la distribución por clínica al cambiar la selección. Si inviertes el intervalo, la otra fecha se ajusta a la que acabas de elegir. En esta vista los nuevos gastos y las notas del día corresponden a la fecha Desde.

El menú lateral se contrae a iconos en escritorio y recuerda la elección por usuario en el navegador. En móvil se cierra al elegir una opción, tocar fuera o pulsar Escape. Reúne la planilla, Reportes e Integraciones. Historial de cambios, Categorías, Usuarios e invitaciones y Configuración se habilitan para administradores según la clínica. El historial de una fila se abre desde su detalle. Reportes permite descargar XLSX, PDF y CSV.

En Configuración puedes elegir el tema y el tamaño de las filas. Los administradores globales también pueden ajustar la URL de los enlaces y el servidor SMTP. Los recibos de Gmail se consultan en Historial de pagos. Los costos de WhatsApp se gestionan desde Integraciones.

Esta rama reduce la interfaz. Las instrucciones de las demás pantallas corresponden a la versión completa de `main`. Los servicios y tareas que ya estuvieran programados se conservan. La publicidad de Meta Ads y Google Ads se sigue registrando manualmente.

**CliniMetrics (CM)** es la plataforma de gestión financiera y control presupuestario de las clínicas. El nombre de la base de datos, el almacén local de borradores y las tareas de Windows conservan sus identificadores originales para mantener la compatibilidad con instalaciones existentes.

En XAMPP con la base ya inicializada, ejecutar `.\iniciar.ps1` y abrir http://127.0.0.1:8010. Ver las secciones de operación y recuperación antes de cambiar la configuración.

## Ubuntu con MySQL

Para una instalación **nueva** usar MySQL 8.0.29 o posterior. Antes de instalar, comprobar con `sudo mysql -e "SELECT VERSION(), @@version_comment;"` si el servidor ya tiene MySQL o MariaDB. Si ya presta servicio a otras aplicaciones, conservar su configuración. Para trasladar los datos de XAMPP hace falta una migración de datos aparte.

En Ubuntu sin otro motor instalado, usar `sudo apt update` y `sudo apt install mysql-server python3-venv`. Desde la carpeta del proyecto, crear el entorno de Linux con `python3 -m venv .venv`, activar con `source .venv/bin/activate` e instalar con `python -m pip install -r requirements.txt`. PyMySQL incluye el extra de autenticación RSA.

En una sesión de administración de MySQL (`sudo mysql` en una instalación local predeterminada), crear la base y las cuentas solo si aún no existen. Guardar las contraseñas generadas en un gestor de secretos.

```sql
CREATE DATABASE clinicas_finanzas CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'clinicas_app'@'127.0.0.1' IDENTIFIED BY RANDOM PASSWORD;
GRANT SELECT, INSERT, UPDATE, DELETE ON `clinicas\_finanzas`.* TO 'clinicas_app'@'127.0.0.1';
CREATE USER 'clinicas_migrate'@'127.0.0.1' IDENTIFIED BY RANDOM PASSWORD;
GRANT ALL PRIVILEGES ON `clinicas\_finanzas`.* TO 'clinicas_migrate'@'127.0.0.1';
```

El usuario de mantenimiento debe poder crear los cinco disparadores. Si la política de registro binario impide crearlos con error 1419, el administrador de MySQL debe ejecutar las migraciones con una cuenta autorizada para esa operación. Mantener los permisos limitados de la cuenta web.

Desde Bash, para una prueba privada en el mismo servidor, sin credenciales SMTP:

```bash
export CF_DB_HOST=127.0.0.1 CF_DB_PORT=3306 CF_DB_NAME=clinicas_finanzas CF_DB_USER=clinicas_app
python -m app.database --user clinicas_migrate
read -rsp 'Contraseña de clinicas_app: ' CF_DB_PASSWORD
echo
export CF_DB_PASSWORD
python -m app.configuration --public-url http://127.0.0.1:8010
read -rp 'Nombre del administrador: ' CF_ADMIN_NAME
read -rp 'Correo del administrador: ' CF_ADMIN_EMAIL
export CF_ADMIN_NAME CF_ADMIN_EMAIL
python -m app.auth
python -m uvicorn app.main:app --host 127.0.0.1 --port 8010
```

Detenerse ante un error. Crear el administrador solo una vez. Comprobar `curl -fsS http://127.0.0.1:8010/api/ready` desde otra terminal del servidor. Para entrar desde otro equipo, usar el túnel `ssh -N -L 8010:127.0.0.1:8010 usuario@servidor` y abrir http://127.0.0.1:8010. La publicación requiere HTTPS y la URL pública correspondiente. En Linux configurar la clave privada antes de guardar credenciales. Las credenciales DPAPI de Windows deben volver a ingresarse en Linux.

Para verificar el motor antes de desplegar, usar **otra instancia MySQL local aislada** con base vacía `cf_test` y cuenta de pruebas que pueda crear tablas y disparadores. Ejecutar `python -m tests.mysql --user usuario_pruebas --port 3307`. La prueba inserta registros ficticios, deja los resultados en esa base y rechaza el puerto 3306. No usa la base de trabajo.

## Preparación y prototipo de fase 0

Usar Python 3.10 o posterior y Node.js 20 o posterior desde la raíz del repositorio en PowerShell.
Servir únicamente con Uvicorn. Mantener el directorio fuera del acceso público de Apache y comprobar que Apache respete .htaccess. Configurar las variables CF_ del ejemplo en el entorno del proceso. No guardar secretos en htdocs.

    .\.venv\Scripts\python.exe -m pip install -r requirements.txt
    .\.venv\Scripts\python.exe -m unittest discover -s tests -v
    node tests/rules.cjs

Para probar Tabulator, instalar los recursos locales desde npm y los navegadores de Playwright.

    npm.cmd ci
    npm.cmd run vendor
    npx.cmd playwright install chromium firefox

Para comprobar la base, usar una base MySQL/MariaDB propia y vacía con CF_DB_NAME, CF_DB_USER y CF_DB_PASSWORD configuradas. Ejecutar con permisos de migración y luego usar credenciales de ejecución de privilegio mínimo. Las migraciones admiten sentencias simples idempotentes separadas por punto y coma al final de línea. El DDL de MySQL puede confirmar implícitamente. No modificar migraciones aplicadas.

    .\.venv\Scripts\python.exe -m app.database
    .\.venv\Scripts\python.exe -m app.database

La segunda ejecución no debe repetir versiones. Iniciar la prueba con un proceso local.

    $env:CF_DEMO='true'
    .\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8010

Desde otra terminal en la raíz del proyecto

    Invoke-RestMethod http://127.0.0.1:8010/api/health
    Invoke-RestMethod http://127.0.0.1:8010/api/ready
    $env:CF_TEST_URL='http://127.0.0.1:8010/demo/'
    node tests/browser.cjs

La prueba anterior exige Tabulator y dos motores. Para verificar Tabulator con dos procesos independientes de Edge instalado, ejecutar en la misma terminal de pruebas con el servidor activo.

    $env:CF_EDGE='1'
    $env:CF_TEST_URL='http://127.0.0.1:8010/demo/'
    node tests/browser.cjs
    Remove-Item Env:CF_EDGE

Para repetir la prueba con la tabla HTML de respaldo, añadir `?native` a la URL de la demo. La prueba identifica el componente y falla si se esperaba Tabulator y solo se cargó la tabla de respaldo.

Health verifica el proceso y ready devuelve 503 sin conexión o migraciones. Los errores se registran en stderr. La demo funciona sin base, usa la tabla nativa cuando faltan los recursos locales de Tabulator y transmite datos ficticios entre pestañas conectadas. No hay persistencia, recuperación, autenticación ni control de concurrencia. Se desactiva en producción. Comparar manualmente escritorio y móvil con los dos HTML de planilla en Stitch. Verificar teclado físico, pegado desde Excel y selección con el teclado táctil abierto en un teléfono.

## Contrato

Éxito HTTP 2xx con {"data": {}, "error": null}. Error HTTP 4xx o 5xx con {"data": null, "error": {"code": "DB_UNAVAILABLE"}}. Fecha de negocio YYYY-MM-DD en America/Santiago, vista DD/MM/AAAA y HH:mm. Instantes UTC ISO 8601 con Z. Montos en pesos CLP como cadenas enteras sin separadores, vista $12.345. El prototipo limita la entrada a 15 dígitos no negativos. Costos unitarios futuros como cadenas decimales exactas.

Estados previstos para persistencia: editing (editando), saving (guardando), saved (confirmado por servidor), offline (sin conexión), pending (cambios pendientes), syncing (sincronizando), conflict (conflicto), error (fallo). La demo solo informa conexión, edición y envío, sin confirmar guardado.


## XAMPP de desarrollo

Base ya instalada en 127.0.0.1:3306. El usuario clinicas_app tiene permisos de lectura y escritura sobre clinicas_finanzas. Para aplicar migraciones pendientes, ejecutar `.\iniciar.ps1 -Migrate`. El script pide el usuario y la clave de mantenimiento en la consola y termina al completar la actualización. No usar la cuenta administrativa de MariaDB para ejecutar la web.

En la primera ejecución con el usuario de Windows configurado, el script importa la clave cifrada desde la carpeta temporal a %LOCALAPPDATA%\ClinicasFinanzas\db.protected y comprueba que el usuario pueda descifrarla antes de borrar la copia de transferencia. Ejecutar antes de limpiar los temporales. CF_DB_PASSWORD tiene prioridad.

    .\iniciar.ps1 -Check
    .\iniciar.ps1

Solo en una instalación nueva, ejecutar primero `.\iniciar.ps1 -Migrate` y luego `.\iniciar.ps1 -Initialize`. Elegir una contraseña de 12 a 256 caracteres en la consola. En los arranques posteriores usar .\iniciar.ps1 sin -Initialize. Configurar el correo en Configuración con una cuenta administradora de todas las clínicas.

## Acceso e instalación local

La conexión inicial acepta las variables de arranque de .env.example. Para una instalación nueva, preparar la base y el usuario de la aplicación, configurar CF_DB_HOST, CF_DB_PORT, CF_DB_NAME y CF_DB_USER si difieren de los valores de ejemplo. Ejecutar desde la raíz del proyecto.

    .\iniciar.ps1 -Migrate
    .\iniciar.ps1 -Initialize

El archivo local .env.admin.json, excluido de Git, permite indicar name y email del administrador. Las variables CF_ADMIN_NAME y CF_ADMIN_EMAIL tienen prioridad. El script solicita las claves de la base y del administrador inicial si hacen falta. La creación del administrador solo funciona en una base sin usuarios. En los siguientes arranques omitir -Initialize. Los enlaces se forman con la URL pública guardada en MariaDB, que debe coincidir con el origen de la página y ser accesible al destinatario. Usar https en producción. SMTP inicia STARTTLS en el puerto 587. La aplicación no envía correos durante la instalación.

- Acceso local en http://127.0.0.1:8010/access e Inicio en http://127.0.0.1:8010/.
- En **Usuarios e invitaciones**, el administrador global indica el correo y el rol. Las invitaciones, incluidas las pendientes, dan acceso a todas las clínicas al aceptarse. Se comprueba de nuevo que quien invita sea administrador global. Revocar el acceso lo retira en todas las clínicas y cierra las sesiones. La invitación dura 48 horas y el enlace de recuperación 30 minutos.
- Antes de actualizar, respalda la base y aplica la migración `014_all_centers.sql` con el procedimiento de migraciones del proyecto. Completa los accesos de usuarios activos con al menos una asignación y conserva cada rol existente. Para las clínicas faltantes y futuras usa el menor privilegio del usuario (Consulta, Editor, Administrador). Las clínicas inactivas solo se muestran al reactivarse. Una cuenta que solo tenía roles de administrador pasará a administrar todas las clínicas.
- Las contraseñas usan scrypt con sal independiente. Los identificadores de sesión e invitación se almacenan como resúmenes SHA-256.
- Las notas se identifican por centro y fecha. Las celdas se identifican por movimiento y campo. Cada operación aceptada registra el resultado, los valores anteriores y nuevos y la secuencia del periodo en la misma transacción. El canal de eventos comprueba las membresías en cada ciclo. Presencia para un único proceso. No publicar el prototipo ni activar gastos reales hasta validar la auditoría y los controles de publicación.

## Pruebas aisladas en Windows

    .\.venv\Scripts\python.exe -m tests.mariadb

Crea y elimina una instancia temporal de MariaDB en un puerto local libre. Configurar CF_MYSQL_BIN si los ejecutables de XAMPP están fuera de D:/XAMPP/mysql/bin. Para incluir las pruebas de Inicio con Edge y Playwright definir CF_UI_NODE con la ruta absoluta a Node 20 o posterior antes de ejecutar el mismo comando. Las pruebas usan cuentas ficticias y un transporte de correo simulado.

## Catálogo, movimientos y auditoría

Tras actualizar el código, detener el servidor anterior con Ctrl+C en su consola y volver a ejecutar .\iniciar.ps1 sin -Initialize. Las migraciones 004 y 005 ya se aplicaron a la instancia local. En instalaciones nuevas, usar una cuenta de mantenimiento con permisos para crear índices y disparadores.

Los administradores de cada clínica gestionan sus datos y combinaciones de categorías y canales. Las definiciones compartidas y la creación de centros requieren administrar todas las clínicas. Para desactivar el centro seleccionado, cambiar primero a otro. Los identificadores permanecen estables y la planilla usa las etiquetas originales del alta. Los cambios de código de Mensajes masivos conservan la asignación automática desde Meta.

El historial de cambios se filtra por centro, responsable, fechas en hora de Santiago, módulo, acción e identificador. Los disparadores impiden actualizar o borrar las revisiones. El canal en vivo lee solo transacciones confirmadas, en lotes de 100 eventos, y reanuda desde el identificador recibido por centro. Los borradores de celdas, notas y altas se conservan en IndexedDB por cuenta, centro y fecha. Las solicitudes pendientes se reintentan con el identificador original. La recuperación requiere conservar los datos locales del sitio.

## Colaboración, cierre e integración

En Planilla de gastos, «Todas las clínicas» consolida los movimientos de los centros autorizados. Los filtros recalculan los importes visibles. Para registrar un gasto o guardar una nota en una clínica específica, selecciónala antes de abrir «Registrar gasto» o de escribir la nota. En móvil, toca el encabezado de un movimiento para abrir su detalle. «Enviar reporte» permite descargar el PDF del periodo y acceder a la programación de correos según permisos. El PDF incluye el periodo y las clínicas seleccionadas, sin aplicar los filtros de categoría o plataforma.

En la vista diaria de la clínica activa, doble clic, F2 o Enter inicia la edición de un importe manual. Tab avanza, Esc cancela. Pegar texto tabulado con hasta 100 importes. El servidor valida el lote en una transacción. Los bloqueos duran 30 segundos y se renuevan cada 10. El historial de gastos permite cerrar un periodo o reabrirlo con motivo. Los cambios de estado requieren rol administrador.

La integración directa con SNW está retirada en esta rama. Las etiquetas CRM y SNW identifican el uso de cada WABA al consultar Meta. Los gastos anteriores se mantienen como históricos y siguen incluidos en los totales. Si existe una tarea en el sistema externo que envíe gastos a CliniMetrics, desactívala al desplegar esta versión. La ruta anterior devuelve 404. La configuración deja de leer las credenciales antiguas y no modifica las columnas heredadas.
## Recurrencias e informes

La fecha inicial de una recurrencia fija el día de cobro. Si no existe, se usa el último día de ese mes y se recupera el día original en el siguiente que lo permita. Las participaciones deben sumar 100 %. Los pesos sobrantes se asignan en orden de mayor resto y, en empate, por ID de centro. La interfaz permite generar un vencimiento, pausar y reactivar. Revisar la fecha inicial antes de ejecutar todas las reglas vencidas.

En Estadísticas, elegir periodo y filtros. La comparación usa los días inmediatamente anteriores con la misma duración. Un periodo anterior en cero deja el porcentaje sin definir. El promedio considera días con registros. En Reportes, descargar Excel, CSV o PDF. Cada descarga obtiene un corte nuevo de movimientos persistidos. Se incluyen solo centros autorizados. El CSV utiliza punto y coma y UTF-8. Los importes de más de 15 cifras pueden perder precisión al abrirse como números en Excel.

En Correos, crear una regla por destinatario y centro. Verificar alcance y vista previa antes de activar. Se incluye el último día, semana o mes completo según Santiago. Cada ejecución evalúa el último periodo completo desde la hora indicada, sin recuperar automáticamente todos los periodos omitidos. Si la hora salta, se usa la primera ejecución posterior. Si se repite, la clave del periodo impide duplicados. Los estados sending o uncertain requieren cotejar el registro con el servidor de correo antes de decidir sobre un reenvío. Los fallos previos a la entrega admiten hasta tres intentos.

## Operación en XAMPP

Ejecutar desde la carpeta del proyecto con la misma cuenta de Windows que inicializó MariaDB. Para una instalación existente, detener la instancia anterior de Uvicorn con Ctrl+C si sigue abierta y ejecutar `.\iniciar.ps1` sin reinicializar la cuenta.

- `.\iniciar.ps1 -Check` verifica conexión y migraciones.
- `.\iniciar.ps1 -RunDue` genera los vencimientos pendientes y termina.
- `.\iniciar.ps1 -RunMail` procesa reglas activas cuando se ha configurado la contraseña SMTP y se han habilitado los envíos programados en Configuración. Puede enviar correos reales. Mantener deshabilitado hasta autorizar destinatarios y validar SMTP.
- Para automatizar, configurar tareas independientes con la identidad de servicio que pueda acceder a las credenciales protegidas. Ejecutar -RunMail con la misma cuenta de Windows que guardó la contraseña SMTP. No guardar claves en los argumentos de la tarea. No se instalaron tareas de Windows.

## Actualización y recuperación

1. Detener las escrituras y tareas. Registrar versión, migraciones y hora de corte. Guardar fuera de htdocs una copia protegida del código y un volcado de la base con mysqldump, --single-transaction, --triggers y --result-file. Usar una cuenta de respaldo y solicitar su clave de forma interactiva.
2. Restaurar primero en otra base vacía con mysql y SOURCE. Comparar migraciones, cantidades y sumas por centro, auditoría y disparadores. Mantener desconectado SMTP en esa copia.
3. Instalar las dependencias y aplicar las migraciones con el entorno configurado mediante `python -m app.database`. Verificar con -Check y probar el acceso y los totales antes de admitir escrituras.
4. Para revertir, detener tareas y conservar el estado fallido. Si hubo nuevas escrituras, conciliarlas antes de cambiar de base. Usar la versión anterior con la copia restaurada y verificada. Revisar entregas externas desde el corte antes de reactivar tareas para evitar duplicados.

La suite `python -m tests.mariadb` usa una instancia temporal independiente. Con CF_UI_NODE apuntando a Node con Playwright disponible, agrega pruebas en Edge. El ensayo de restauración usa exclusivamente datos ficticios.

## Presupuestos y avisos

En **Presupuestos**, la barra superior controla las tarjetas y los totales mensuales. Con **Todas las clínicas**, el detalle empieza mostrando las categorías de todas las clínicas autorizadas. Usa **Clínica del detalle** para filtrar los presupuestos y las alertas sin cambiar el resumen superior.

En cada tarjeta que administras, **Agregar presupuesto** abre el catálogo de esa clínica para definir el monto por categoría para el mes seleccionado o para todo el año calendario. Para modificar uno existente usa **Editar** en el detalle. El gasto incluye movimientos vigentes, también las estimaciones. Un saldo negativo representa un exceso. Se proyecta el gasto acumulado según días transcurridos en Santiago. Si hay cargos futuros registrados en el periodo, también cuentan. Un periodo futuro aparece sin proyección.

Los umbrales iniciales son 75, 90 y 100 %. Se admiten de uno a diez porcentajes enteros distintos entre 1 y 500. Al guardar se consideran los gastos ya existentes. El historial de umbrales se conserva si el gasto baja, se revierte un lote o cambia el monto del presupuesto. El mismo porcentaje no genera otra alerta en ese presupuesto y periodo.

Cada presupuesto admite un administrador suscrito a su propio correo. El proceso -RunMail comprueba que conserve ese permiso y que la suscripción siga activa. Los avisos se generan en la base aunque el correo esté desactivado. Los avisos de actividad solo se muestran en pantalla. Se consideran los días ya terminados sin registros y los gastos diarios que al menos duplican el día anterior con gasto positivo, dentro del mes consultado.

## Importación histórica

1. Entrar con permiso de administrador, seleccionar la clínica y abrir Importación histórica. Descargar la plantilla CSV y revisar los identificadores de categoría y canal de esa clínica.
2. Usar UTF-8, hasta 500 filas y 500 KB, con coma o punto y coma. Las columnas son fecha, categoria, canal, pagado, por_pagar y descripcion. También se admite el encabezado anterior corte en lugar de pagado. Usar fechas AAAA-MM-DD e importes CLP enteros sin símbolos ni separadores. Se puede dejar la descripción vacía. No incluir información clínica o de pacientes.
3. Elegir el archivo. Si los encabezados son distintos, asignar las seis columnas y repetir la vista previa. La revisión bloquea las coincidencias de fecha, categoría, canal, importes y descripción dentro del archivo o con gastos activos. También bloquea ediciones activas para esa fecha, categoría y canal, además de meses cerrados. No se admite la categoría reservada para mensajes masivos.
4. Verificar el total y la clínica antes de confirmar. El lote se registra completo dentro de una transacción. Los cambios de la clínica pueden invalidar la vista previa. Si se corta la conexión, revisar los lotes registrados antes de volver a intentarlo.
5. Para revertir, comprobar el ID del lote y escribir el motivo. Los gastos sin cambios se anulan. Los modificados se conservan y se informa cuántos son. Un mes cerrado o una celda bloqueada en los registros por anular impide la reversión completa hasta resolver la incidencia. La auditoría conserva el lote y el historial individual.

## Pantallas principales

El menú lateral se contrae con el botón de la cabecera. En móvil, el mismo botón abre la navegación. La aplicación conserva las clínicas y permisos de la cuenta. Las tablas extensas se presentan como fichas en pantallas pequeñas. En Configuración se puede elegir una planilla de filas compactas para esta cuenta en el navegador.

Inicio muestra los gastos del día, semana, mes y año hasta la fecha seleccionada. En un mes anterior usa el último día del mes. El selector de alcance junto a Exportar permite consolidar las clínicas autorizadas. La comparación entre clínicas siempre considera las autorizadas. El detalle de últimos gastos, cambios y alertas indica la clínica seleccionada. El cálculo del promedio considera días con registros. Un porcentaje sin periodo de referencia válido se muestra con una raya.

En Reportes, la descarga directa registra los últimos 20 archivos generados desde esa vista en la sesión de la pestaña por cuenta y centro. El historial almacena fecha, periodo, alcance, formato y tamaño. No almacena los archivos ni reemplaza el registro de auditoría. En Usuarios e invitaciones, los administradores consultan a los miembros de la clínica, revisan invitaciones y abren el formulario con Invitar usuario.

Para aplicar los cambios del servidor, reiniciar la instancia de Uvicorn con la cuenta que la inició y recargar el navegador. Mantener la dirección original para recuperar borradores locales. Las fuentes opcionales de Google se solicitan tras cargar la página. Si no responden se utilizan las fuentes disponibles y los iconos locales. No se utiliza Tailwind por CDN en la aplicación.

## Guía de uso diario

1. Ingresar con la cuenta personal. Comprobar la clínica, el permiso y el mes de la barra superior. El rol de consulta permite leer los datos autorizados. Los editores registran gastos y notas. Los administradores también gestionan usuarios, presupuestos, cierres, recurrencias e importaciones.
2. En Planilla de gastos, elegir fecha, categoría y canal. Registrar por separado las cantidades de Pagado y Por pagar en pesos enteros. El total es la suma de ambos. Revisar el detalle y los totales guardados antes de cambiar de fecha.
3. Si se interrumpe la conexión, mantener la misma cuenta y navegador. Al reconectar, comprobar el estado del guardado. Si otra persona cambió el mismo campo, comparar los valores y resolver el conflicto. No borrar datos del sitio con borradores pendientes.
4. En Historial de gastos, comprobar anulaciones y fechas. Revisar diferencias con Meta antes del cierre. Si se requiere corregir un mes cerrado, un administrador debe reabrirlo y dejar constancia del motivo. Revisar el historial de cambios antes de volver a cerrar.
5. Consultar Estadísticas y Reportes con el mismo periodo y filtros. El consolidado solo suma los centros autorizados. En caso de una diferencia, comprobar estado, origen, alcance y corte de la descarga.

### Si los menús no responden tras actualizar

Comprobar que la ventana que sirve el puerto 8010 se haya reiniciado después de cambiar el código Python. Usar Ctrl+C en esa ventana y ejecutar `.\iniciar.ps1` sin inicializar de nuevo. Recargar la pestaña con Ctrl+F5 sin borrar los datos del sitio, para conservar borradores. En PowerShell, `(Invoke-WebRequest http://127.0.0.1:8010/modules/catalog.js).Headers['Content-Type']` debe empezar por `text/javascript`. Si devuelve `text/plain`, la instancia todavía no aplica la corrección del tipo de archivo.

### Si las consultas responden pero el WebSocket devuelve 403

En desarrollo local, el servidor admite http://127.0.0.1:8010 y http://localhost:8010 con el mismo puerto. Elegir una dirección y conservarla. Las cookies de sesión y los borradores del navegador se almacenan por separado. Para recuperar un borrador, regresar a la dirección donde se escribió con la misma cuenta. Al reiniciar Uvicorn, comprobar que el indicador vuelva a «En línea». La conexión WebSocket aceptada devuelve 101. En producción se sigue exigiendo el origen HTTPS guardado en MariaDB.

**WebSocket 403 con un túnel HTTPS**. En desarrollo con un solo proceso, guarda el origen exacto del túnel en Configuración → Enlaces de correo. El cambio se aplica a las nuevas conexiones WebSocket. Recarga la pestaña desde ese dominio. Si el servidor ejecuta una versión anterior, detenlo y abre PowerShell en el proyecto para ejecutar `.\iniciar.ps1 -PublicUrl "https://tu-dominio.example"`. Sustituye el ejemplo por el origen del túnel sin ruta. Esto también modifica los enlaces enviados por correo. En producción reinicia todos los procesos y comprueba que el proxy conserve el encabezado Host y el protocolo HTTPS.

## Operación y publicación

El comando `.\iniciar.ps1 -Status` consulta la base en modo de solo lectura. Devuelve JSON con las migraciones, el número de eventos y sus secuencias, recurrencias vencidas, estados de entrega y avisos por procesar. El código 0 indica que no detectó incidencias operativas, 2 indica revisión y 1 indica fallo de acceso o migraciones pendientes. El estado no certifica que los servicios externos estén conectados. Revisar por separado la referencia de Prosalud y las credenciales de los conectores.

- Si hay secuencias inconsistentes, preservar el registro de cambios y contrastarlo con el respaldo antes de publicar. No borrar el historial.
- Si hay recurrencias vencidas, revisar la vigencia y los meses cerrados. Un resultado de correo incierto requiere comprobar la entrega con el servidor antes de volver a enviar.
- Para la disponibilidad web consultar /api/health y /api/ready en la URL de servicio. En caso de error, revisar la salida de Uvicorn y el registro de Apache. El estado de la base puede ser correcto aunque el servidor web esté detenido.

### Tareas de Windows

Ejecutar `.\deploy\tareas.ps1 -Tareas Servidor,Estado,Recurrencias,Correo` para ver la propuesta sin aplicar cambios. Añadir `-Instalar -WhatIf` para ensayar el registro. La instalación explícita con `-Instalar` registra solo las tareas seleccionadas y no reemplaza las existentes. Sin selección se proponen únicamente Servidor y Estado. Usar el mismo usuario de Windows con acceso a la clave protegida y una instalación estable de PowerShell que permita los scripts locales.

El servidor arranca al iniciar sesión y admite tres reintentos. Estado y Correo se ejecutan cada cinco minutos y Recurrencias cada quince. Las tareas requieren sesión interactiva de Windows y funcionan con el navegador cerrado. No equivalen a un servicio permanente de producción. Comprobar el último resultado en el Programador de tareas y evitar una segunda instancia manual del servidor. Registrar Correo solo con destinatarios autorizados y credenciales disponibles para esa tarea. Para retirar una tarea, deshabilitar su entrada ClinicasFinanzas en el Programador y comprobar que no quede ejecutándose.

### Proxy y HTTPS

Mantener Uvicorn en 127.0.0.1 y el código fuera del acceso público. Para una publicación con Apache, usar un VirtualHost TLS dedicado, un certificado válido para el dominio y los módulos ssl, headers, proxy y proxy_http con soporte de WebSocket. Copiar `deploy/proxy.conf.template` fuera del directorio público, sustituir BACKEND_PORT por el puerto interno y cargar la copia dentro del VirtualHost. Definir CF_ENV=production e iniciar una vez con `-PublicUrl` y el origen HTTPS exacto, incluido el puerto si no es el estándar, sin ruta. Probar la sintaxis y el acceso desde una estación cliente antes de habilitar usuarios.

En producción se rechazan conexiones directas HTTP y orígenes incompatibles. Los límites por dirección y proceso en una ventana de 60 segundos son 20 solicitudes de acceso, 5 de recuperación y 10 por cada ruta de aceptación o restablecimiento. Las oficinas que comparten IP también comparten este límite. Con varios procesos hace falta coordinar los límites en el proxy.

El ensayo de integración usa CF_UI_NODE y, opcionalmente, CF_APACHE_ROOT. Inicia su propio Apache, una base temporal y un servidor aislado. El certificado autofirmado se acepta solo en el contexto de prueba. Este ensayo no verifica la cadena de confianza, el DNS ni el proxy del entorno final.

## Configuración en MariaDB

El arranque normal con `.\iniciar.ps1` comprueba las migraciones y carga la configuración. Si faltan tablas, ejecuta `.\iniciar.ps1 -Migrate` con una cuenta de mantenimiento y vuelve a iniciar normalmente. La aplicación no necesita permisos de creación de tablas. La primera vez se importan los valores de SMTP, URL pública y envíos programados que existan en el entorno del proceso. Los siguientes arranques leen esos ajustes desde `app_settings`. No se requiere un archivo .env. La conexión a la base, el modo de despliegue y la activación de la demostración de desarrollo se resuelven antes de iniciar. La identidad del administrador inicial solo se usa al instalar o transferir la clave protegida.

- **Preferencias personales**. El tema se guarda al cambiarlo. Para guardar filas compactas, usar **Guardar cambios**. La tabla `user_preferences` identifica a cada usuario por su sesión. La demostración no escribe en la base.
- **Configuración general**. Solo los administradores de todas las clínicas pueden consultar y guardar SMTP. Las claves vacías se conservan. Para quitarlas hay que marcar la casilla correspondiente. Un cambio de servidor, puerto o usuario SMTP exige renovar o eliminar la contraseña. Usar **Guardar configuración general**. Las próximas solicitudes y tareas de correo consultan los ajustes guardados.
- **Protección**. En Windows la contraseña SMTP se almacena cifrada con DPAPI para la cuenta de Windows del servicio. Mantener el mismo perfil para Uvicorn y las tareas programadas. Un respaldo de MariaDB por sí solo no permite descifrarlos en otro perfil. Antes de cambiar de cuenta o equipo, retirar los secretos desde Configuración y volver a ingresarlos en el destino. La clave de conexión a MariaDB permanece fuera de la base en el almacén protegido de Windows.
- **URL base para correos**. Un administrador global puede cambiarla en Configuración → Enlaces de correo. Usar el origen público de CliniMetrics, por ejemplo `https://finanzas.example.org`, sin incluir `/access`. Los nuevos correos de invitación y recuperación leen la dirección de MariaDB al enviarse. El servidor valida el origen cargado al arrancar. Al cambiarlo, reiniciar y comprobar el acceso desde el nuevo dominio antes de enviar enlaces. Si la dirección impide entrar, corregirla con `python -m app.configuration --public-url https://finanzas.example.org` y reiniciar. En desarrollo local, el valor habitual es `http://127.0.0.1:8010`.

## Meta API · Costos de WhatsApp

1. Ejecuta la migración 013 con una cuenta de mantenimiento y reinicia el servidor. En Windows usa `.\iniciar.ps1 -Migrate` y después `.\iniciar.ps1`. El token queda cifrado en MariaDB con la misma protección que Gmail, bajo la cuenta de Windows del servicio o con la clave de archivo descrita abajo para Linux. No hace falta conectar Gmail para consultar Meta.
2. Accede como administrador global a Integraciones. Usa HTTPS o desarrollo local. Desactiva la inspección de solicitudes de tu túnel antes de introducir secretos. No guardes el token en Git ni en el navegador. Para reemplazarlo, introduce el nuevo y guarda. El campo vacío conserva el anterior. Eliminarlo detiene las consultas locales, sin revocar el permiso en Meta.
3. Guarda el token de usuario del sistema con acceso a las cuentas y permiso `whatsapp_business_management`. La versión inicial es `v27.0`. Los WABA ID se mantienen como texto y se asocian a clínica y sistema. Estas asociaciones son compartidas con los recibos de Gmail. No se requieren los números de teléfono ni el identificador del portafolio para consultar directamente una cuenta completa.
4. Selecciona hasta 31 días y pulsa Probar conexiones. El servidor consulta `id,currency` y `pricing_analytics` con costo y volumen por WABA. Muestra los importes en su moneda original, sin agregar IVA ni convertir divisas. Una cuenta que responde sin datos se distingue de una cuenta sin permisos.
5. Marca «Actualizar la planilla cada hora» y pulsa «Guardar Meta API». Si la consulta horaria ya estaba activa, también escribirá gastos al reiniciar con esta versión. El servidor revisa hoy y ayer según la hora de Chile. La primera consulta vence dentro de un minuto si no hay una lectura reciente.
6. Para cargar un mes desde **Integraciones**, elige «Mes de consumo», pulsa «Rellenar mes» y confirma. Se consultan todas las cuentas vinculadas de clínicas activas, incluso si la planilla está filtrada por clínica. Para el mes actual se incluye hasta hoy en Chile. Despliega los cambios de cada cuenta para revisar los días. Si Meta no informa consumo para una fecha, se conservan los datos existentes.
7. Para recuperar otras fechas, selecciona un intervalo de hasta 31 días y pulsa «Actualizar planilla». «Probar conexiones» solo consulta. Ninguna acción manual cambia el horario automático.

Cada WABA genera como máximo una fila de Meta API por día. El consumo en CLP se redondea a pesos y se registra en «Por pagar», descontando lo ya pagado, sin añadir IVA. Una nueva consulta actualiza el acumulado y conserva «Pagado». El consumo no confirma un cargo bancario.

Revisa el detalle de la sincronización si faltan filas. Se omiten otras monedas, períodos cerrados, gastos confirmados y conflictos con otra fuente para la misma clínica, fecha, categoría y canal. Las filas históricas de SNW se conservan para evitar contabilizar dos veces el mismo consumo.

## Recibos de WhatsApp en Gmail

Abre **Historial de pagos** en el menú lateral, debajo de **Reportes**. La vista está disponible para administradores globales y usa su propio filtro de cuenta y fecha.

En **Integraciones → Historial de pagos**, el administrador global puede ver los comprobantes guardados, incluso después de desconectar Gmail. Al cambiar la cuenta o las fechas se filtran los recibos guardados automáticamente. «Ver todos» limpia los filtros. «Buscar en Gmail» importa los recibos de todas las cuentas del intervalo y aplica el filtro de cuenta al mostrar los resultados. Las fechas corresponden a la recepción en Chile. «Importar historial» permite recuperar correos anteriores a la ventana automática.

El neto, el IVA y el total facturado abarcan todas las páginas del filtro y excluyen los recibos con errores de formato. La diferencia se calcula contra el neto porque los costos diarios se cargan sin IVA. Un recibo de Meta no acredita por sí solo el débito bancario. Marcarlo como revisado no modifica «Pagado» ni «Por pagar».

1. Aplicar la migración 012 con una cuenta de mantenimiento (`.\iniciar.ps1 -Migrate` en Windows). Opcionalmente, antes de migrar, colocar en la raíz privada `meta-accounts.private.json`, una lista de filas como `[["SMPT","SNW","99999999999999999"]]`. Mantener las comillas del WABA. El archivo se excluye de Git. En otra instalación se pueden vincular las cuentas desde Configuración.
2. En Windows usar el mismo perfil del servicio para DPAPI. En Linux instalar las dependencias y definir `CF_MASTER_KEY_FILE` con una ruta absoluta privada fuera del proyecto. Generar una vez la clave con `(umask 077 && python -c 'from cryptography.fernet import Fernet; import sys; sys.stdout.buffer.write(Fernet.generate_key())' > "$CF_MASTER_KEY_FILE")` únicamente si el archivo aún no existe. Respaldar la clave separada de la base. La misma clave protege Gmail, Meta y SMTP. Si ya existe una clave de Gmail, conservarla y reutilizarla. También se admite la variable anterior CF_GMAIL_KEY_FILE.
3. Reiniciar el servidor. Habilitar Gmail API en Google Cloud. Configurar el cliente OAuth web con el origen, el prefijo si existe y `/api/gmail/callback`. En SNW registrar `https://snw.sermada.cl/clinimetrics/api/gmail/callback`. Añadir la cuenta destinataria como usuario de prueba si corresponde. Usar HTTPS o localhost para desarrollo. Desactivar la captura de solicitudes en túneles y evitar registrar la consulta del callback o cuerpos de solicitudes en el proxy.
4. Ingresar como administrador global a Historial de pagos. Seleccionar el JSON web descargado de Google desde fuera del repositorio, pulsar Conectar con Google y autorizar la cuenta. El permiso `gmail.readonly` permite leer el buzón completo. La aplicación busca los recibos en español del remitente de WhatsApp y no guarda el cuerpo ni los adjuntos. Desconectar borra las credenciales locales. Para revocar el permiso en Google usar la página de conexiones de la cuenta.
5. Con el servidor activo, el primer ciclo empieza en unos 30 segundos. Gmail se consulta una vez por hora, con una ventana de 30 días y hasta 40 mensajes por lote. Consultar ahora adelanta la consulta y reinicia el plazo. Importar historial quita el límite de fechas y avanza por páginas. Los avisos del panel se actualizan desde la base, sin consultas adicionales al buzón.
6. Verificar la clínica y el sistema por WABA. Se comprueba remitente y DMARC según las cabeceras de Gmail. La fecha de recepción no indica cuándo se liquidó la tarjeta. Se evitan duplicados por mensaje y por WABA, período e importe. Si dos cargos legítimos coinciden en esos datos, revisar ambos en Meta. Los importes se interpretan en CLP. Se compara el total con la planilla activa de WhatsApp del mismo período. Marcar revisado guarda usuario y fecha, sin alterar gastos ni saldos.

### Buscar recibos de una fecha

En Historial de pagos, indica Desde y deja Hasta vacío para un día. Para un rango se incluyen ambos días según la fecha de recepción en Santiago. Buscar en Gmail importa los recibos encontrados y muestra también los ya guardados. El filtro automático consulta los recibos de MariaDB aunque Gmail esté desconectado. Ver todos quita el filtro. Esta búsqueda no cambia la programación horaria ni la posición de la importación histórica.

Si Google muestra 403 access_denied al indicar que la aplicación está en pruebas, agrega el correo del buzón en Google Auth Platform → Público → Usuarios de prueba del proyecto del cliente OAuth. Guarda y vuelve a iniciar la conexión.

## Tablas con datos de ejemplo

Selecciona **Ver ejemplos** en el menú lateral para abrir la vista actual en otra pestaña. También puedes abrir [la planilla de ejemplo](http://127.0.0.1:8010/?demo=1#Planilla%20de%20gastos). La franja superior permite elegir 40, 120 o 400 gastos para hoy entre cuatro clínicas. El valor inicial es 120. Las otras vistas tienen sus propios registros de muestra.

Los datos se generan en el navegador y son de solo lectura. Para volver, cierra la pestaña o usa **Salir de ejemplos**. Con el servidor local activo, ejecuta `node tests/examples.cjs` para comprobar las 15 vistas en Edge con Playwright.

## Registrar gasto

El primer campo de **Registrar gasto** permite elegir una clínica con permiso de edición. Si el filtro superior muestra **Todas las clínicas**, elige una antes de completar el gasto. Con una clínica individual editable, el formulario la propone y permite cambiarla.

Cada clínica conserva su borrador por fecha. Al cambiar de clínica se carga el borrador correspondiente junto con sus categorías y canales. Si el período está cerrado, se bloquea el guardado. Al guardar desde el consolidado se mantiene esa vista. Desde una vista individual, la planilla pasa a la clínica donde se registró el gasto.

## Filtro de clínicas

En la barra superior, «Todas las clínicas» consolida los centros autorizados en Inicio, Planilla de gastos, Historial de gastos, Estadísticas, Reportes, Presupuestos e Integraciones. Al elegir una clínica o el consolidado se mantiene ese filtro entre las vistas compatibles hasta recargar. En móvil, el botón de calendario abre el selector y la planilla ofrece accesos por clínica.

En las secciones que requieren una clínica se muestra la última clínica individual, o la primera asignada si aún no se ha elegido una. Al volver a una vista compatible se recupera la selección. El consolidado no realiza escrituras masivas. Las notas usan la clínica individual activa. Para agregar un presupuesto, usa la tarjeta de la clínica de destino. El cierre de mes solo está disponible con una clínica seleccionada.

## Apariencia

El botón de luna o sol de la barra superior alterna entre claro y oscuro en la pantalla de acceso y dentro de la aplicación. En Configuración, la opción «Tema de la interfaz» también permite volver a «Según el sistema», la opción inicial. El cambio se aplica inmediatamente.

Al iniciar sesión se aplica el tema guardado en MariaDB. El navegador mantiene una copia para la pantalla de acceso y para el primer renderizado. El tema no modifica las exportaciones ni los datos de las clínicas.

## Comparación local con Stitch

Con las dependencias de desarrollo instaladas y Microsoft Edge disponible, ejecutar en PowerShell desde la raíz del proyecto.

```powershell
npm.cmd run stitch
$env:CF_CAPTURE = Join-Path (Get-Location) 'test-results'
$env:CF_UI_NODE = (Get-Command node.exe).Source
.\.venv\Scripts\python.exe -m tests.mariadb
if ($LASTEXITCODE -eq 0) { npm.cmd run comparar }
```

Abrir `test-results/comparacion.html` para superponer las referencias y las vistas de prueba a 1366 × 900 y 390 × 844. El control deslizante permite inspeccionar cada lado. `comparacion.json` indica la cantidad de píxeles distintos en el área visible. Incluye diferencias por datos, permisos, fuentes e iconos. La prueba no descarga recursos externos ni ejecuta los scripts originales. Usa Node 22 o posterior para las pruebas de navegador. Las capturas son locales y están excluidas de Git.
