# CliniMetrics — Plan de desarrollo

## 30 de diciembre de 2026 - Preparación para Ubuntu

- La rama `feat/despliegue-ubuntu` admite la raíz local y el prefijo público `/clinimetrics/`. SNW y CliniMetrics mantienen usuarios, sesiones, permisos y bases independientes.
- Se adaptaron la planilla, los recursos, las descargas, los enlaces de acceso, las cookies, los WebSockets y la autorización de Gmail. La negrita de los importes se aplica al total consolidado.
- Se añadieron cifrado Fernet para Linux, plantillas de systemd y OpenResty y una [guía de instalación y reversión](deploy/INSTALACION_UBUNTU.md).
- Se verificaron ambos modos en Windows con MariaDB aislada y Apache temporal, navegación en escritorio y móvil, restauración, Gmail y Meta simulados.
- Quedan pendientes el ensayo en Ubuntu con el motor de destino, systemd y OpenResty, la configuración de credenciales y la publicación en el servidor.

## 30 de diciembre de 2026 — Filtros y densidad de la planilla

- [x] Vista semanal de lunes a domingo y rango inclusivo Desde/Hasta. Selector de fecha integrado en la barra de filtros. Filas y totales más compactos. La tabla anterior sigue visible mientras se solicitan los datos.
- [x] Pasaron 23 pruebas unitarias y las pruebas con MariaDB temporal. Se verificaron en navegador la carga lenta, la navegación semanal entre años, los totales de ambos extremos del intervalo y la adaptación a escritorio y móvil.

## 30 de diciembre de 2026 — Acceso a todas las clínicas

- [x] Equipo e invitaciones globales sin selector de clínica. Cada usuario aparece una vez y se detallan los roles mixtos. Se verificó en escritorio y móvil que «Invitar usuario» se alinea a la izquierda entre el título y el aviso de vigencia.

- [x] Invitación por correo y rol, sin selector de clínicas. Administración global de invitaciones y revocación de acceso en todas las clínicas con cierre de sesiones.
- [x] Migración 014 para completar las asignaciones de cuentas activas. Conserva los roles actuales y asigna el menor privilegio a las clínicas faltantes y futuras. Las cuentas revocadas permanecen sin acceso.
- [x] Verificados roles mixtos, usuarios inactivos, nuevas clínicas, invitaciones pendientes, revocación en vivo y formulario en navegador con MariaDB temporal. La base real aún requiere la migración.

## 30 de diciembre de 2026 — Carga mensual de Meta

- [x] Se retiró el apartado de recibos de Gmail de Configuración. El retorno de Google dirige al Historial de pagos. Verificados Configuración, Integraciones, el historial y el regreso tras cancelar la autorización en navegador con MariaDB temporal.

- [x] Filtrado automático del historial por cuenta y fecha sin consultar Gmail. El selector muestra el sistema y el nombre completo de la clínica. Verificados cambios de fecha, selección de cuenta y limpieza de filtros en escritorio y móvil con recibos simulados.

- [x] Historial de pagos como vista propia del menú lateral para administradores globales. Verificada la navegación en escritorio y móvil con recibos simulados y la ocultación del enlace para editores.

- [x] Historial de pagos de WhatsApp en Integraciones con recibos de Gmail, totales de neto, IVA y monto facturado, filtros por WABA y recepción en Chile. Probados filtros, paginación de totales, recibos sin duplicar y acceso en escritorio y móvil con Gmail simulado. El historial no altera los gastos.

- [x] Selector de mes en Integraciones para rellenar Por pagar por día y cuenta. El mes actual termina hoy según la hora de Chile. Se mantiene el intervalo manual y el ciclo horario.
- [x] Pasaron 23 pruebas unitarias. Con Meta simulado y MariaDB temporal se verificaron 155 gastos en 31 días, repetición sin duplicados y una cuenta sin permiso. En navegador se comprobaron febrero normal y bisiesto, el mes actual y las vistas móvil y de escritorio. No se consultaron cuentas reales.

## 29 de diciembre de 2026 · Rama feat/planilla-simple

- [x] Reportes en pesos chilenos. Excel conserva los valores numéricos con formato de moneda según la configuración regional. PDF y CSV muestran el símbolo de peso y puntos de miles. Se verificaron 23 pruebas unitarias, incluidos importes negativos, ceros, celdas sin monto e identificadores.
- [x] Entrada directa a la planilla, con un menú lateral retráctil y acceso a Integraciones solo desde el menú, sin botones duplicados en la barra superior ni en Configuración. Se mantienen filtros, registro, edición, notas y colaboración.
- [x] Verificar que el menú conserve el modo compacto al recargar, se cierre en móvil y mantenga el acceso a Integraciones según permisos.
- [x] Restaurar Historial de cambios, Categorías, Usuarios e invitaciones, Reportes y Configuración según permisos. El historial se puede filtrar por gasto desde la planilla.
- [x] Separar las preferencias, el correo y los recibos de Gmail de las conexiones de consumo automático. Mantener las descargas XLSX, PDF y CSV.
- [x] Panel de integraciones para administradores globales con Meta WhatsApp. Se conservan los datos y tareas existentes sin migraciones.
- La primera prueba detectó una dependencia del traslado de movimientos al abrir el detalle. Se restauró la función y se repitió la prueba de anulación y restauración.
- [x] Pasaron 20 pruebas unitarias y la suite con MariaDB temporal, edición en dos sesiones, HTTPS, WSS, restauración y Edge a 1366, 390 y 340 píxeles.
- Meta Ads y Google Ads siguen pendientes de integración. Las pruebas de WhatsApp utilizan servicios simulados.
- [x] Retirar la API directa de SNW, la conciliación directa, los avisos de entregas y el acceso a sus credenciales. Preservar el historial y los identificadores de WABA para sincronizar tanto CRM como SNW mediante Meta. Las referencias a la integración anterior en las fases originales son históricas.
- [x] Pruebas de retirada con MariaDB temporal y Edge. Las rutas antiguas responden 404, el formulario solo ofrece Meta y los gastos históricos impiden nuevas filas duplicadas.

**Proyecto** · Planilla web de gastos de cuatro centros de salud en Chile  
**Fecha de revisión** · 18 de diciembre de 2026  
**Estado** · Implementación local con las ampliaciones de 2.0, con integraciones externas y publicación pendientes. Las casillas marcadas indican tareas verificadas.

**Preparación para MySQL en Ubuntu · 21/12/2026 · Codex**

- Migraciones para MySQL 8.0.29 o superior con consultas de columnas e índices en information_schema. Sin cambios a las migraciones originales ni a la instalación real de XAMPP. Dependencia PyMySQL con soporte de autenticación RSA.
- Pasaron 13 pruebas unitarias y la integración con MariaDB temporal, incluidas las 11 migraciones y el arranque con permisos limitados. SMTP, SNW y DPAPI simulados. Falta ejecutar `tests.mysql` en MySQL real. No hay servidor MySQL disponible en este equipo y no fue posible descargarlo. El cifrado de credenciales SMTP y SNW sigue dependiendo de Windows.

## 1. Objetivo y entregas

El equipo podrá registrar gastos diarios desde el navegador, trabajar simultáneamente en una misma planilla y consultar cuánto gastó cada centro. Al recibir un cambio, la aplicación actualizará los datos afectados sin interrumpir lo que otra persona esté escribiendo.

| Entrega | Fases | Resultado verificable |
|---|---|---|
| 1.0 · Planilla colaborativa | 0–7, incluida 6.4 | Dos usuarios registran gastos simultáneamente, consultan totales y reconstruyen el historial de cada cambio. |
| 1.1 · Automatización | 8–9 | SNW aporta costos estimados y el sistema genera los gastos periódicos. |
| 1.2 · Informes | 10–12 | El equipo compara periodos, exporta datos y recibe informes programados. Completa el alcance solicitado. |
| 2.0 · Ampliaciones opcionales | 13–14 | El equipo controla presupuestos e importa planillas históricas. |
| Cada publicación | 15 | Se verifica la versión, se prueban respaldos y se documenta el despliegue. |

**Cómo ejecutar el plan.** Trabajar por fase, comprobar el criterio de aceptación y registrar las pruebas y pendientes antes de marcarla como terminada. La fase 15 se aplica a cada entrega. La integración con SNW puede avanzar en paralelo con estadísticas una vez estabilizada la planilla.

## 2. Alcance funcional

| Centro | Identificador visible |
|---|---|
| Salud Mental Para Todos | SMPT |
| Más Vida y Salud | MVyS |
| Centro Mentalidad Saludable | CMS |
| Prosalud | Prosalud |

### Categorías y canales por centro

| Categoría | Canal visible | Registro |
|---|---|---|
| Publicidad | Meta Ads o Google Ads | Una fila por movimiento y plataforma |
| Mensajes masivos | SNW (WhatsApp API) | Recepción automática por clínica desde SNW |
| CRM | WhatsApp API | Movimiento independiente del envío masivo |
| Otros | Gastos personalizados | Descripción del gasto |

El catálogo inicial se limita a estas cuatro categorías. El canal WhatsApp API es compartido. Para distinguir los cargos se conserva la combinación de centro, categoría, sistema de origen y referencia del movimiento. Un envío de SNW nunca debe volver a cargarse como CRM.

### Planilla diaria con vista de todas las clínicas

El registro diario abre la fecha seleccionada y muestra una fila por movimiento. El usuario puede cambiar la fecha, volver a Hoy, filtrar por centro, categoría o plataforma, registrar un gasto y enviar el reporte. La cabecera y los filtros de la planilla comparten la misma selección. Ejemplo ficticio en CLP.

| Clínica | Categoría y canal | Pagado | Por pagar | Total | Porcentaje | Acciones |
|---|---|---:|---:|---:|---:|---|
| SMPT | Publicidad · Meta Ads | $210.000 | $60.000 | $270.000 | 54 % | Editar |
| MVyS | Mensajes masivos · SNW (WhatsApp API) | $0 | $30.000 | $30.000 | 6 % | Ver envío |
| CMS | CRM · WhatsApp API | $100.000 | $50.000 | $150.000 | 30 % | Ver detalle |
| Prosalud | Otros · Gráfica | $50.000 | $0 | $50.000 | 10 % | Editar |
| **Total consolidado** | | **$360.000** | **$140.000** | **$500.000** | **100 %** | |

Las tres tarjetas muestran **Pagado**, **Por pagar** y **Total del día** para los movimientos visibles. Debajo de la tabla se muestran la distribución por clínica y las notas de la fecha con autor, hora y estado de guardado. En móvil cada movimiento se presenta como una tarjeta con ambos importes y el total.

La vista mensual agrupa por día y la anual por mes. Ambas muestran los importes por centro, pagado, por pagar y total. Los importes por centro y el desglose financiero representan el mismo gasto. Seleccionar un periodo abre el detalle correspondiente.

### Reglas de cálculo e integridad

1. Registrar cada movimiento con centro, fecha efectiva, categoría, subcategoría cuando corresponda, importe, moneda, origen y responsable. Distinguir la fecha del gasto de la hora de registro.
2. Total de cada movimiento = pagado + por pagar. Los dos importes se editan en movimientos manuales. El total y el porcentaje son de solo lectura. Porcentaje = total de la fila ÷ total visible × 100. Con total cero mostrar «—».
3. Una celda vacía significa que falta información. Un cero indica que se declaró un gasto de $0. Mostrar la cobertura del periodo al informar promedios o proyectar gastos.
4. Sumar una sola vez cada movimiento vigente. El desglose entre pagado y por pagar debe coincidir con el monto confirmado o, mientras falte, con la estimación vigente. Al confirmar, actualizar el desglose sin sumar de nuevo el importe. Excluir anulados, borradores y cambios locales sin guardar.
5. Mostrar por separado lo confirmado y lo estimado pendiente. Conservar la estimación original para conciliación. Los totales se calculan a partir del detalle y no se editan.
6. Utilizar CLP, importes de precisión exacta y fechas de negocio en America/Santiago. Conservar precisión de costos unitarios y documentar el redondeo al conciliar con SNW.
7. Registrar las anulaciones, restauraciones y correcciones sin borrar el pasado. Desactivar un centro, usuario o categoría conserva sus referencias históricas.
8. Al repartir un gasto compartido, sumar las asignaciones una sola vez. El total distribuido debe coincidir con el gasto original.

## 3. Arquitectura propuesta

| Componente | Responsabilidad |
|---|---|
| HTML, CSS, JavaScript, Bootstrap y Tabulator | Planilla navegable por teclado, filtros, edición parcial y vistas adaptables. Validar el comportamiento del editor en la fase 0. |
| FastAPI y Uvicorn | Autenticación, permisos, operaciones de gastos y conexiones WebSocket. |
| MySQL o MariaDB | Base propia para movimientos, auditoría, versiones y eventos recuperables. |
| WebSockets | Comunicar presencia, bloqueos y cambios ya guardados a las vistas autorizadas. |
| IndexedDB | Mantener borradores y operaciones sin confirmar en el navegador, separados por cuenta y centro. |
| Redis, si se usan varios procesos | Compartir presencia, bloqueos y avisos entre procesos. La recuperación de cambios depende del historial persistente. |
| Chart.js y OpenPyXL | Gráficos y exportaciones a Excel. Elegir el generador PDF al definir el formato del reporte. |
| Proceso programado y SMTP | Recurrencias, reintentos, invitaciones y reportes aunque el navegador esté cerrado. |
| XAMPP local y Ubuntu en producción | Entornos propuestos para desarrollo y publicación. |

### Referencias de Stitch y fases responsables

El [sistema de diseño de Stitch](stitch_cl_nicas_finanzas_saas_platform/DESIGN.md) y los 28 archivos HTML de esta exportación son la referencia visual vigente. Las maquetas muestran contenido de ejemplo. Los valores reales, permisos, estados y procesos proceden de las reglas del sistema. Las pantallas de acceso e invitación pública requieren diseño propio con las mismas tipografías.

| Vista en el orden de navegación | Fase | Escritorio | Móvil |
|---|---|---|---|
| Inicio | 3 y 10 | [Escritorio](stitch_cl_nicas_finanzas_saas_platform/inicio_cl_nicas_finanzas/code.html) | [Móvil](stitch_cl_nicas_finanzas_saas_platform/inicio_m_vil_cl_nicas_finanzas/code.html) |
| Planilla de gastos | 6 | [Escritorio](stitch_cl_nicas_finanzas_saas_platform/planilla_de_gastos_cl_nicas_finanzas/code.html) | [Móvil](stitch_cl_nicas_finanzas_saas_platform/planilla_de_gastos_m_vil_cl_nicas_finanzas/code.html) |
| Historial de gastos | 7 | [Escritorio](stitch_cl_nicas_finanzas_saas_platform/historial_de_gastos_cl_nicas_finanzas/code.html) | [Móvil](stitch_cl_nicas_finanzas_saas_platform/historial_de_gastos_m_vil_cl_nicas_finanzas/code.html) |
| Estadísticas | 10 | [Escritorio](stitch_cl_nicas_finanzas_saas_platform/estad_sticas_cl_nicas_finanzas/code.html) | [Móvil](stitch_cl_nicas_finanzas_saas_platform/estad_sticas_m_vil_cl_nicas_finanzas/code.html) |
| Reportes | 11 | [Escritorio](stitch_cl_nicas_finanzas_saas_platform/reportes_cl_nicas_finanzas/code.html) | [Móvil](stitch_cl_nicas_finanzas_saas_platform/reportes_m_vil_cl_nicas_finanzas/code.html) |
| Presupuestos | 13 | [Escritorio](stitch_cl_nicas_finanzas_saas_platform/presupuestos_cl_nicas_finanzas/code.html) | [Móvil](stitch_cl_nicas_finanzas_saas_platform/presupuestos_m_vil_cl_nicas_finanzas/code.html) |
| Gastos recurrentes | 9 | [Escritorio](stitch_cl_nicas_finanzas_saas_platform/gastos_recurrentes_cl_nicas_finanzas/code.html) | [Móvil](stitch_cl_nicas_finanzas_saas_platform/gastos_recurrentes_m_vil_cl_nicas_finanzas/code.html) |
| Integraciones | 8 | [Escritorio](stitch_cl_nicas_finanzas_saas_platform/integraciones_cl_nicas_finanzas/code.html) | [Móvil](stitch_cl_nicas_finanzas_saas_platform/integraciones_m_vil_cl_nicas_finanzas/code.html) |
| Historial de cambios | 5 | [Escritorio](stitch_cl_nicas_finanzas_saas_platform/historial_de_cambios_cl_nicas_finanzas/code.html) | [Móvil](stitch_cl_nicas_finanzas_saas_platform/historial_de_cambios_m_vil_cl_nicas_finanzas/code.html) |
| Usuarios e invitaciones | 2 | [Escritorio](stitch_cl_nicas_finanzas_saas_platform/usuarios_e_invitaciones_cl_nicas_finanzas/code.html) | [Móvil](stitch_cl_nicas_finanzas_saas_platform/usuarios_e_invitaciones_m_vil_cl_nicas_finanzas/code.html) |
| Clínicas y centros | 4 | [Escritorio](stitch_cl_nicas_finanzas_saas_platform/cl_nicas_y_centros_cl_nicas_finanzas/code.html) | [Móvil](stitch_cl_nicas_finanzas_saas_platform/cl_nicas_y_centros_m_vil_cl_nicas_finanzas/code.html) |
| Categorías | 4 | [Escritorio](stitch_cl_nicas_finanzas_saas_platform/categor_as_cl_nicas_finanzas/code.html) | [Móvil](stitch_cl_nicas_finanzas_saas_platform/categor_as_m_vil_cl_nicas_finanzas/code.html) |
| Correos automáticos | 12 | [Escritorio](stitch_cl_nicas_finanzas_saas_platform/correos_autom_ticos_cl_nicas_finanzas/code.html) | [Móvil](stitch_cl_nicas_finanzas_saas_platform/correos_autom_ticos_m_vil_cl_nicas_finanzas/code.html) |
| Configuración | 3, 7 y 12 | [Escritorio](stitch_cl_nicas_finanzas_saas_platform/configuraci_n_cl_nicas_finanzas/code.html) | [Móvil](stitch_cl_nicas_finanzas_saas_platform/configuraci_n_m_vil_cl_nicas_finanzas/code.html) |

**Criterios visuales compartidos**

- Usar un solo componente de navegación en las 14 vistas internas. Mantener Principal, Gestión y Administración en el orden de Inicio, con el perfil al pie. Cambiar solo la opción activa y las opciones autorizadas por rol. Conservar la preferencia de menú contraído al navegar.
- Barra lateral de 230 px o 64 px contraída, barra superior de 52 px y margen de página de 20 px. En móvil abrir la navegación como panel desplegable. Mantener visibles las acciones principales sin depender del cursor.
- Aplicar los valores de la tabla de colores de DESIGN.md cuando difieran del texto descriptivo. Menú #0F2933, activo #1B495B, fondo #F6F8FB, superficies blancas, bordes #E2E8F0 y foco #00467D.
- Afacad Flux para títulos, Instrument Sans para la interfaz, Source Code Pro con cifras tabulares para números, CLP, fechas y horas. Usar solo Material Symbols Outlined para iconos.
- Mantener las etiquetas SMPT, MVyS, CMS y Prosalud además de sus colores. Mostrar fechas DD/MM/AAAA y horas en formato de 24 horas.
- Unificar tablas, tarjetas, botones, etiquetas, modales y paneles. Los componentes citados en DESIGN.md se definen a partir de las maquetas exportadas. Los enlaces de esta tabla son relativos a la carpeta del proyecto.

## 4. Ejecución por fases

### Fase 0 — Preparación y prueba de la planilla

**Dependencias** · Ninguna.

- [x] Preparar repositorio, configuración por entorno, migraciones, registros de errores, conexión a la base y verificación de estado.
- [x] Definir formatos de fechas, moneda, respuestas de la API y estados de sincronización.
- [x] Probar con dos navegadores que la tabla elegida permite actualizar una celda vecina sin destruir el editor activo, desplazar la pantalla ni mover el cursor.
- [x] Validar navegación por teclado, pegado de rangos y edición táctil contra las maquetas existentes.

**Avance del 18/12/2026 · Codex · Criterio de aceptación cumplido**

- API y WebSocket, 2 pruebas aprobadas. MariaDB temporal de XAMPP, migración aplicada una vez en dos ejecuciones y respuesta de disponibilidad correcta. Sin cambios en la base habitual.
- 17 comprobaciones JS aprobadas. En dos procesos de Edge 159 con tabla HTML nativa, una modificación remota de monto conservó el mismo editor de detalle, foco, texto, selección 2–9 y desplazamiento vertical de 817 px. Pasaron Tab, Mayús+Tab, Enter, Escape, pegado simulado 2 × 2 y edición táctil emulada a 390 × 844.
- Se consultaron DESIGN.md y ambas vistas de planilla. El prototipo usa datos ficticios, 120 filas y dos columnas editables. El volumen real queda por confirmar.
- Tabulator 6.3.1 verificado con Playwright 1.66.1 en dos procesos independientes de Edge 159. Al modificar un monto desde el segundo navegador, el primero conservó el nodo del editor, el foco, el borrador, la selección 2–9 y el desplazamiento de 790 px.
- Pasaron Tab, Mayús+Tab, Enter, Escape, pegado simulado de 2 × 2, rechazo de un rango inválido, comparación de 100 celdas en ambos clientes y edición táctil emulada a 390 × 844. Las pruebas se ejecutaron con Node 24.
- Fase 1 habilitada. Cobertura adicional pendiente antes de publicar la planilla: Firefox y Chromium de Playwright, pegado desde Excel y teclado táctil en dispositivo físico. Los dos procesos probados usan el mismo motor. Ver [README.md](README.md).

**Aceptación** · La prueba conserva el texto y la selección durante una actualización externa. Si el componente no lo permite, resolverlo antes de construir la planilla completa.

### Fase 1 — Modelo de datos y versiones

**Dependencias** · 0.

- [x] Crear usuarios, roles, permisos por centro, invitaciones y sesiones.
- [x] Crear centros, categorías, subcategorías, periodos por centro, movimientos, distribuciones y recurrencias.
- [x] Guardar por movimiento centro, fecha efectiva, categoría, canal, pagado, por pagar, estado, estimación, monto confirmado, origen, referencia, descripción, autores, fechas y versión.
- [x] Identificar cada celda por movimiento y campo editable. Versionar movimientos y notas diarias por separado. Asociar las notas a una fecha y un ámbito de acceso explícito.
- [x] Crear historial de cambios, identificadores únicos de operación, registro ordenado de eventos y puntos de sincronización por centro y periodo.
- [x] Preparar registros de integración, reportes programados, destinatarios, historial de envíos y configuración.
- [x] Indexar consultas por centro, fecha y categoría. Restringir duplicados por origen y referencia externa.

**Verificación del 18/12/2026 · Codex · Completada**

MariaDB temporal de XAMPP, dos ejecuciones del migrador, cuatro centros y veinte combinaciones de catálogo. Dos peticiones concurrentes con el mismo identificador devolvieron el mismo movimiento. Se rechazaron la escritura obsoleta y la referencia repetida sin dejar operaciones parciales. Historial comprobado con secuencias 1 y 2. Ejecutar `python -m tests.mariadb`.

**Aceptación** · Una instalación limpia contiene los cuatro centros. Dos intentos de la misma operación producen un único movimiento. Una escritura con versión antigua se rechaza.

### Fase 2 — Usuarios, permisos e invitaciones

**28 de diciembre de 2026**. Inicio de sesión, aceptación de invitaciones y restablecimiento permiten mostrar u ocultar la contraseña. Se verificaron clic, teclado, conservación del texto y ocultación al cambiar de vista en Edge con tamaños de escritorio y móvil.

**28 de diciembre de 2026**. El administrador global puede editar la URL base de los enlaces de invitación y recuperación desde Configuración. Se verificaron la persistencia en MariaDB temporal, ambos mensajes con SMTP simulado y el requisito de HTTPS en producción. Pasaron 15 pruebas unitarias y la suite de integración. La prueba usó un sustituto de DPAPI. Al cambiar el origen hay que reiniciar el servidor para que acepte el nuevo dominio.

**Dependencias** · 1.

| Permiso dentro de los centros asignados | Administrador | Editor | Consulta |
|---|:---:|:---:|:---:|
| Consultar gastos, estadísticas y exportar | Sí | Sí | Sí |
| Crear, modificar y anular gastos en meses abiertos | Sí | Sí | No |
| Restaurar gastos, cerrar y reabrir periodos | Sí | No | No |
| Consultar auditoría completa y configurar el sistema | Sí | No | No |
| Invitar usuarios y gestionar accesos | Sí | No | No |

- [ ] Crear administrador inicial, inicio y cierre de sesión, recuperación de contraseña y almacenamiento seguro de contraseñas.
- [ ] Configurar correo transaccional para invitaciones. El administrador indica correo, rol y centros. El destinatario completa nombre y contraseña mediante un enlace de un solo uso.
- [x] Proponer 48 horas de vigencia, con cancelación y reenvío que invalida el enlace anterior.
- [x] Validar permisos al consultar, guardar, exportar y suscribirse a eventos. Revocar acceso y liberar bloqueos de sesiones deshabilitadas.

**Avance del 18/12/2026 · Codex · Validación local**

Se implementaron el alta inicial por consola, sesiones de ocho horas, recuperación, invitaciones y permisos por centro. En MariaDB temporal se comprobaron las cuatro clínicas del administrador de prueba, la cuenta de consulta con una clínica, el rechazo de accesos cruzados, enlaces expirados, usados, cancelados y reemplazados, el retiro de acceso con desconexión y la liberación de bloqueos. El transporte SMTP se prueba con un sustituto local. Se verificó una cuenta en la base local. Queda pendiente la entrega de correo con el remitente real.

**Instalación local del 18/12/2026 · XAMPP** · MariaDB 10.4.32 en 127.0.0.1:3306, base clinicas_finanzas, usuario local clinicas_app. Se aplicaron las migraciones 001–003. Verificados 28 tablas, cuatro centros, 20 combinaciones de catálogo y cero movimientos. FastAPI devolvió ready con la cuenta de aplicación. Prueba de escritura revertida. Respaldo de tablas de permisos y verificación extendida de mysql.global_priv y mysql.db con resultado OK. No se ejecutó REPAIR sobre las tablas activas.

**Aceptación** · Un invitado accede solo a sus centros. Un enlace vencido o utilizado falla. Una sesión sin permiso deja de recibir datos y presencia del centro retirado.

### Fase 3 — Interfaz general

**Dependencias** · 2.

- [x] Construir la navegación compartida de Inicio y sus tres grupos. Reutilizar selectores de centro y periodo, notificaciones, perfil y estado de conexión. Diseñar acceso y aceptación de invitación aparte.
- [x] Reservar espacio visible para participantes, estado de conexión, operaciones pendientes y errores de guardado.
- [x] Diseñar estados de carga, ausencia de registros, permisos insuficientes y confirmaciones en escritorio y móvil.

**Avance del 18/12/2026 · Codex · Interfaz en validación**

Inicio, tres grupos de navegación, formularios de acceso, perfil, centro, periodo, avisos, estado de conexión y participantes disponibles. Edge verificó sesiones en escritorio y móvil emulado, totales mensuales, cambio de centro, falta de acceso y confirmación de salida. El formulario de invitación indica el envío pendiente y conserva el correo tras un error de SMTP. La interfaz queda verificada con datos de prueba. Cierre operativo sujeto a la fase 2. La navegación incluye las vistas de las fases posteriores.

**Corrección del arranque de XAMPP · 21/12/2026 · Codex**

- Incidencia 1142. El arranque intentaba crear tablas con la cuenta de ejecución. Se separó el mantenimiento con `.\iniciar.ps1 -Migrate` y se eliminó el DDL del arranque normal.
- En la base local real `clinicas_finanzas` se aplicó únicamente 011 con la cuenta de mantenimiento. Verificadas las 11 migraciones, las tablas `app_settings` y `user_preferences` y los permisos originales de lectura y escritura de `clinicas_app`. El primer inicio con el perfil de Windows de David cargará la configuración inicial.
- MariaDB temporal con cuenta limitada a SELECT, INSERT, UPDATE y DELETE. Se comprobó el aviso de migración pendiente, el arranque después de actualizar, la persistencia tras reinicio y la disponibilidad de la API. Pasaron 10 pruebas unitarias y 17 comprobaciones de reglas.

**Identidad de CliniMetrics (CM) · 21/12/2026 · Codex**

- Marca en el acceso, menú lateral, títulos, cierre de sesión, presentación de informes, PDF, propiedades de Excel, correos y documentación. Icono SVG propio de cruz médica y gráfica ascendente en azul y turquesa. Eslogan «Cada gasto cuenta.» y subtítulo «Gestión financiera».
- Se mantienen los nombres internos de la base de datos, tareas de Windows, almacén local y claves de preferencias. Sin cambios en las maquetas de Stitch.
- Comprobados en Edge el acceso y la demostración con anchos de 390 y 1366 px, temas oscuro y claro, sin desbordes. Pasaron 10 pruebas unitarias, 17 comprobaciones de reglas y la integración completa con MariaDB y Apache temporales, incluidas las 15 vistas en escritorio y móvil. SMTP, SNW y DPAPI simulados.

**Presupuestos por clínica · 21/12/2026 · Codex**

- Corregido el detalle que quedaba en la última clínica activa al consolidar. El filtro propio del detalle controla categorías y alertas. La barra superior determina el resumen y las tarjetas.
- Cada tarjeta administrada permite agregar presupuestos con el catálogo de su clínica. Se eliminó la acción general. La edición usa la clínica del presupuesto.
- Edge en escritorio y móvil, 64 presupuestos de ejemplo consolidados y 16 por clínica. En MariaDB temporal se comprobó la creación de un presupuesto de MVyS y la apertura para editarlo desde ambas vistas. Pasaron la integración completa, 10 pruebas unitarias y 17 comprobaciones de reglas. Windows registró una desconexión 10054 sin fallo de la suite. Sin modificaciones en datos reales ni originales de Stitch.

**Configuración en MariaDB · 21/12/2026 · Codex**

- Migración 011 con preferencias de tema y densidad por usuario y configuración general de SMTP, envíos programados, SNW y URL pública. Importación inicial desde el entorno del proceso. Los cambios posteriores persisten en MariaDB. Los parámetros de conexión y despliegue se resuelven antes de leer la base.
- Configuración general restringida a administradores de todos los centros. Las claves se protegen con DPAPI de la cuenta de Windows y se excluyen de las respuestas de la API. Los cambios concurrentes se verifican por versión.
- En MariaDB temporal se probaron migraciones repetidas, permisos, separación de cuentas, persistencia y gestión de secretos con protector simulado. Pasaron las 10 pruebas unitarias, 17 comprobaciones de reglas y las 15 vistas de ejemplo en Edge a 1366 y 390 px. SMTP y SNW simulados.
- La integración completa pasó con MariaDB y Apache temporales, incluido el guardado desde escritorio y móvil. La prueba HTTPS se actualizó para persistir el origen público en MariaDB antes de reiniciar Uvicorn.
- La cuenta aislada no puede usar la clave de conexión protegida de David. Quedan pendientes el arranque en la instalación real con `.\iniciar.ps1` y la comprobación de DPAPI con su perfil. No se tocaron las maquetas de Stitch.

**Clínica en Registrar gasto · 21/12/2026 · Codex**

- Selector obligatorio para administradores y editores. En el consolidado parte sin selección. Una clínica individual editable se propone por defecto. El formulario recupera el catálogo, el estado del período y el borrador de la clínica elegida. La cola de guardado usa el mismo destino.
- Prueba con Edge y MariaDB temporal. Desde el filtro de la clínica 2 se guardó en la 1 y se verificó por API un registro en la 1 y ninguno en la 2. Se comprobó el aislamiento de borradores y el bloqueo inicial sin selección. Pasaron 17 comprobaciones de reglas, 10 pruebas unitarias y las 15 vistas de ejemplos en dos anchos.
- Se adaptaron las pruebas de borradores que escribían antes de elegir la clínica en la vista consolidada. Pasó la integración completa con MariaDB y Apache temporales, incluidas la recuperación de borradores, la reconexión y la selección en escritorio y móvil. SMTP y SNW simulados.

**Ejemplos para tablas largas · 21/12/2026 · Codex**

- Las 15 vistas disponen de datos ficticios de solo lectura en otra pestaña. La planilla diaria ofrece 40, 120 o 400 gastos entre cuatro clínicas. Las demás vistas mantienen volúmenes propios.
- Edge con Playwright en 1366 y 390 px, temas claro y oscuro respectivamente. Sin desbordes de página, solicitudes a la API, WebSocket ni bases IndexedDB. Verificados el detalle de la última fila y los tres tamaños. Se corrigió el orden de la auditoría y se comprobaron dos páginas con 200 registros distintos.
- Pasaron 17 comprobaciones de reglas, 10 pruebas unitarias y la integración con MariaDB y Apache temporales. SMTP y SNW simulados. Windows registró una desconexión 10054 durante la prueba de sesiones, sin fallo de la suite.

**Filtro de clínicas de la barra superior · 21/12/2026 · Codex**

Inicio, Planilla de gastos, Historial de gastos, Estadísticas, Reportes, Presupuestos e Integraciones comparten la opción «Todas las clínicas». El alcance se limita a los centros de la cuenta. Las vistas individuales conservan una clínica de destino y las conexiones, los borradores y las escrituras mantienen su identificador numérico. La elección explícita se conserva durante la navegación y se reinicia al recargar.

En Edge con MariaDB temporal de XAMPP se comprobaron cuatro clínicas, el consolidado de $1.237.000 y la selección individual de SMPT por $295.000 y MVyS por $292.000. Se validaron los enlaces de exportación, el retorno a una sección individual y la navegación en dos tamaños. Pasaron 17 comprobaciones JS, 10 pruebas Python y la integración completa con dos sesiones, HTTPS y restauración. SMTP y SNW se probaron mediante simulaciones. Se verificaron 11 recursos actualizados en el puerto 8010.

**Modo oscuro · 21/12/2026 · Codex**

Se incorporaron los temas claro, oscuro y según el sistema en acceso y aplicación. La preferencia se guarda en el navegador y se sincroniza entre pestañas. Se adaptaron los indicadores financieros, gráficos, tablas, campos editables y diálogos sin cambiar las maquetas.

Edge con MariaDB temporal de XAMPP recorrió las 15 secciones en ambos temas a 1366 × 900 y 390 × 844. Se comprobó el cambio al seguir el tema del sistema, la recarga, el inicio de sesión, la sincronización entre pestañas y la apertura del formulario de gasto. Se corrigió el fondo claro de los importes editables en móvil y se amplió la prueba para reconocer fondos casi blancos. La ejecución visual terminó con código 0. Pasaron 10 pruebas Python y 17 comprobaciones JavaScript. Las capturas se generan en `test-results/dark-*.png` con `CF_CAPTURE`. Continúa pendiente la paridad visual de las maquetas originales en tema claro.

**Revisión comparativa de las 14 vistas · 18/12/2026 · Codex**

Se renderizaron los 28 HTML originales en Edge con Tailwind 3.4.17 y los complementos de formularios y consultas de contenedor. El proceso lee las plantillas, compila el tema en memoria, bloquea las solicitudes externas durante la captura y deja las referencias en `test-results`. La aplicación conserva la navegación adicional de Importación histórica y la pantalla de acceso, que no tienen una maqueta propia.

- Inicio y Planilla. Alineación de cabecera, filtros, indicadores, gráficos, resumen diario, tabla y navegación inferior.
- Historial de gastos e Historial de cambios. Filtros, tabla con detalle del registro seleccionado y exportación de filas visibles en CSV.
- Estadísticas y Reportes. Comparación gráfica del periodo anterior de igual duración, mapa de calor, vista previa y parámetros junto al historial de descargas.
- Presupuestos y Gastos recurrentes. Resumen por clínica autorizada, umbrales, reglas filtrables, próximos cargos y formularios modales.
- Integraciones. Se distingue la recepción de registros SNW de las cargas manuales de publicidad y CRM. Actualizar vuelve a consultar la base.
- Equipo, centros y categorías. Indicadores, tarjetas con totales de la base, permisos y administración de plataformas.
- Correos y Configuración. Reglas junto a vista previa, preferencias de la planilla y parámetros del sistema.

**Validación · 18/12/2026.** Pasaron 17 comprobaciones JavaScript y 10 pruebas unitarias Python. La integración completa con MariaDB temporal, edición simultánea, HTTPS y restauración terminó con código 0. Después de los últimos ajustes móviles se repitió la prueba visual de Edge y pasaron las 15 secciones en ambos tamaños, incluidas posición de títulos, apertura de formularios y filtros desplegables. Se corrigió el salto de 17 px de la cabecera móvil de Usuarios. El servidor en el puerto 8010 entregó los módulos comprobados. Los originales de Stitch permanecieron intactos.

El comparador de `test-results/comparacion.html` y `test-results/comparacion.json` registró 28 pares y cero coincidencias exactas. La prueba del visor verificó las 28 opciones, la última vista móvil y el deslizador.

**Aceptación visual pendiente.** Se comparan capturas de escritorio y móvil con datos ficticios en MariaDB temporal. Los controles de seguridad, invitaciones, orígenes, estadísticas y reportes reflejan las funciones y permisos disponibles. Las plantillas muestran ejemplos de conectores, acciones y campos que aún no existen en la aplicación. Los datos, la densidad de algunas tablas, las etiquetas, los iconos y las fuentes de respaldo generan diferencias. La comprobación geométrica de títulos y la navegación funcional no certifican paridad de píxeles.

**Adaptación visual de Stitch · 18/12/2026 · Codex**

Se revisaron las 28 plantillas HTML de escritorio y móvil junto con DESIGN.md. Se implementaron la navegación lateral de 230 px, la cabecera de 52 px, el menú móvil, las tarjetas, los filtros, las gráficas, los formularios y los indicadores conectados a la aplicación. Los archivos originales permanecen separados del código de la interfaz. El acceso y la importación CSV siguen el mismo sistema visual. Las fuentes de Google y Material Symbols se cargan después de la interfaz con alternativas locales cuando no hay red.

Las cifras, los participantes y la actividad de SNW corresponden a registros disponibles según permisos. El equipo y las invitaciones se consultan por clínica desde una ruta administrativa. Los ajustes regionales y de seguridad muestran las reglas del sistema. La densidad de filas es una preferencia local. No se muestran conectores ficticios ni se envían correos desde los gráficos.

**Resultado de pruebas de interfaz** · Edge recorrió 15 secciones a 1366 × 900 y 390 × 844 sin desbordamiento horizontal de página. Se verificaron el menú plegable, la invitación modal con SMTP simulado, la descarga XLSX y el historial de la pestaña. El navegador usó fuentes de respaldo durante la revisión visual. La suite con MariaDB temporal, edición simultánea, recuperación de borradores, reinicio HTTPS y restauración terminó con código 0. Se registró WinError 10054 durante las desconexiones de prueba. En la instancia de desarrollo se comprobaron 16 recursos JS y CSS con tipos correctos. El proceso previo requiere reinicio para publicar la ruta de equipo.

**Aceptación** · El usuario identifica el centro y periodo activos, los permisos disponibles y si sus cambios están guardados.

### Fase 4 — Centros y categorías

**Dependencias** · 3.

- [x] Permitir crear, editar, ordenar y desactivar centros, categorías y subcategorías, con colores y abreviaturas.
- [x] Habilitar categorías y canales por centro. Asociar la referencia externa de SNW a la clínica correspondiente.
- [x] Mantener identificadores estables al renombrar o desactivar categorías y canales. Conservar los borradores afectados.

**Verificación del 18/12/2026 · Codex · Completada** 

Se aplicó 004_catalog.sql en XAMPP. Pruebas con MariaDB temporal y Edge verificaron asignaciones por centro, permisos, identificadores estables, orden, edición de nombre y conservación de la clasificación al renombrar. La tabla diaria mostró siete columnas. Al desactivar el canal en otra solicitud, el formulario mantuvo el borrador en memoria e impidió guardar una combinación inválida. La persistencia tras cerrar el navegador corresponde a 6.4.

**Aceptación** · Los filtros y formularios reciben los cambios del catálogo. La tabla diaria mantiene sus siete columnas y el historial conserva la clasificación original.

### Fase 5 — Auditoría y publicación de cambios

**Dependencias** · 1–4. Activar antes de admitir gastos reales.

- [x] Registrar usuario o servicio, fecha y hora, centro, módulo, acción, registro, valores anteriores y nuevos, origen y motivo cuando proceda.
- [x] Guardar movimiento, revisión, auditoría y evento pendiente en la misma transacción. Publicar el cambio después de la confirmación y reintentar si falla la distribución.
- [x] Filtrar por usuario, centro, fecha, hora y acción. Permitir reconstruir un registro desde su creación hasta su última corrección.
- [x] Registrar modificaciones administrativas.
- [x] Auditar anulaciones y restauraciones manuales sin almacenar secretos ni borradores privados.
- [ ] Integrar las importaciones, cierres y operaciones automáticas cuando se habilite cada módulo.
- [x] Impedir la edición del historial desde la aplicación. Vincular cada corrección a la operación que revierte.

**Verificación del 18/12/2026 · Codex · Criterio de aceptación cumplido para los módulos activos**

Migración 005 en XAMPP. El registro de cambios funciona como cola persistente. Cada suscriptor recibe cambios confirmados y puede retomar desde el último ID recibido. Se probaron la reversión de operaciones fallidas, el rechazo de modificación y borrado del historial en MariaDB, la recuperación por WebSocket, los permisos y el filtro por movimiento en Edge. Quedan pendientes las pruebas de los módulos futuros.

**Aceptación** · Una operación fallida no cambia saldos ni se anuncia como guardada. Si la conexión cae después de guardar, el cambio sigue disponible para sincronización.

### Fase 6 — Planilla colaborativa

**28 de diciembre de 2026**. Se unificó la etiqueta «Pagado» en la planilla, el historial, las recurrencias, SNW y los reportes. Se conserva el campo interno `cut_amount` y la compatibilidad con CSV antiguos. Se verificaron los encabezados del formulario, el resumen, Excel, CSV y la importación con ambos nombres mediante MariaDB temporal y Edge.

**28 de diciembre de 2026**. Se reprodujo HTTP 403 al presentar el origen del túnel mientras el servidor aceptaba el origen local. En desarrollo, las nuevas conexiones WebSocket usan la URL guardada por el administrador en el proceso activo. Se comprobó en MariaDB temporal que el dominio actualizado recibe eventos y un origen ajeno sigue rechazado. Los reintentos pasan de 3 a 30 segundos como máximo. El servidor local respondió 101 al origen del túnel en la segunda prueba y luego cerró con 1008 al faltar la sesión. Pendiente comprobar la sesión real desde el navegador.

**28 de diciembre de 2026**. En Registrar gasto, Pagado y Por pagar muestran el símbolo de peso y separadores de miles al escribir. Los borradores y la API conservan los importes enteros. Se verificaron en Edge el ingreso de cero, montos grandes, edición junto a los puntos y la persistencia de ambos valores en MariaDB temporal. Pasaron las 15 pruebas unitarias.

**Revisión de la planilla · 18/12/2026 · Codex**

Se corrigió el orden de los controles según las dos plantillas de Planilla de gastos. Los filtros van antes de los tres importes y el alta se abre en una ventana. La tabla incluye etiquetas de clínica, acciones por fila según permisos, porcentajes y total consolidado visible. Debajo se muestran distribución por clínica y notas de la clínica activa. En móvil cada gasto agrupa pagado, por pagar y total. La navegación inferior incluye el acceso al menú completo.

Edge y MariaDB temporal de XAMPP verificaron cuatro clínicas ficticias, cinco movimientos, un total de $1.237.000, el filtro SMPT por $295.000, la vuelta al consolidado y el cambio entre día, mes y año a 1366 × 900 y 390 × 844. Evidencia reproducible en `tests/visual.cjs` con `CF_CAPTURE`. Pasaron 10 pruebas unitarias Python, 17 comprobaciones JavaScript y la integración con edición concurrente, recuperación, HTTPS y restauración. La instancia local sirvió las cinco hojas de estilo y módulos revisados con contenido idéntico al disco.

Se mantienen los controles de anulados y borradores. El estado de sincronización refleja la actividad real. Las fuentes de respaldo pueden variar frente a Stitch. «Enviar reporte» ofrece el PDF y la configuración de envíos. SMTP y SNW se probaron con simulaciones. Continúan pendientes la validación de correo real y los parámetros de integración indicados en las fases 8 y 12.

**Dependencias** · 1–5. Las cuatro partes forman parte de la primera entrega.

**Verificación local del 18/12/2026 · Codex**

La planilla de trabajo usa HTML y actualización por celda. Tabulator permanece en el prototipo de fase 0. Pruebas con dos cuentas en dos procesos de Edge y MariaDB temporal. Tras desconectar, guardar y recargar, los saldos de ambos navegadores coincidieron. Las migraciones 006 y 007 se aplicaron a XAMPP sin insertar gastos de prueba.

Evidencia por escenario del apartado 5 en tests/live.cjs, tests/collaboration.py, tests/integration.py y tests/snw.py.

- COL-01 a 04 y 15. Edición simultánea, exclusión sobre la misma celda, selección y desplazamiento conservados ante cambios en otra fila, guardado sin conexión. El bloqueo se ensayó en importes existentes. La creación de filas usa UUID de operación.
- COL-05 y 08. Se simuló la caducidad en MariaDB. Un lote de 100 celdas con la última bloqueada se rechazó sin modificar ninguna. Se comprobó la repetición del lote completo tras expirar el bloqueo.
- COL-06, 09 y 10. Recuperación de cola y conflictos probados por separado. Se compararon importes en el servidor. Deshacer con una versión obsoleta abrió la revisión y permitió conservar el valor ajeno.
- COL-07. Un envío simulado de SNW se reflejó sin reemplazar el editor activo. No se contactó con el servicio externo.
- COL-11, 12, 16 y 17. Cierre con edición abierta, recuperación del borrador, revocación de acceso, aislamiento local por cuenta y traslado entre centros y meses.
- COL-13, 14 y 18. Se repitieron peticiones por su identificador. Se inyectaron eventos desordenados y duplicados con un salto de secuencia. Se reconstruyó la aplicación con la misma base y se recuperó el evento desde el cursor anterior. No se ensayó un reinicio de la máquina de producción.

#### 6.1. Movimientos

- [x] Registrar, consultar, editar, anular y restaurar movimientos con validación de permisos, fecha, monto, periodo y versión.
- [x] Ofrecer detalle, edición, observaciones, historial y anulación por movimiento. Para SNW abrir el detalle del envío y su conciliación.
- [ ] Distinguir manual, SNW, recurrente e importación. Conservar referencias y responsables.

#### 6.2. Edición y navegación

- [x] Mostrar primero la fecha activa con las tres tarjetas, tabla diaria, distribución y notas. Incorporar vistas mensual y anual con navegación al detalle, incluidos años bisiestos.
- [x] Habilitar doble clic, Enter, Tab, selección de rangos y pegado desde Excel. Esc cancela la edición de forma explícita.
- [x] Guardar al confirmar, cambiar de celda tras editar o terminar un pegado. Conservar un borrador mientras se escribe.
- [x] Prevalidar el rango pegado. Señalar errores, bloqueos y conflictos por celda antes de aplicar. Propuesta inicial de guardado por lote completo para evitar pegados parciales inesperados.

#### 6.3. Cálculos y consolidación

- [x] Calcular totales diarios, semanales, mensuales y anuales por categoría, centro y conjunto de centros autorizados.
- [x] Separar estimados pendientes y confirmados. Mostrar total combinado y promedio con su denominador.
- [x] Recalcular la fila, los porcentajes de todas las filas visibles, las tres tarjetas, la distribución y los acumulados. Si cambia el centro o la fecha, actualizar origen y destino.

#### 6.4. Colaboración en tiempo real

**Regla principal** · Recibir una actualización nunca debe borrar el texto local, cancelar una edición, cerrar un formulario ni recargar la página.

| Situación | Comportamiento esperado |
|---|---|
| Dos usuarios editan celdas distintas | Cada uno continúa escribiendo. Al confirmar, ambos ven los nuevos importes y totales. |
| Ambos intentan editar la misma celda | El primero obtiene el bloqueo. El segundo ve quién edita y el último importe guardado. |
| Cambia una celda fuera del área visible | El dato se actualiza sin mover la pantalla ni cambiar la selección. |
| SNW agrega un movimiento durante una edición | Insertar la fila y recalcular los totales sin modificar el campo activo. Si cambia el mismo movimiento, comprobar la versión antes de guardar. |
| Se pierde la conexión | Se muestra el estado sin conexión y se conservan los cambios locales pendientes. |
| Se cierra el periodo durante la edición | La vista pasa a solo lectura. Se conserva el borrador y se explica por qué no se puede guardar. |
| Se revoca el acceso | Se interrumpe la suscripción, se ocultan los datos y se impide reenviar borradores sin autorización. |

**Presencia y bloqueo temporal**

- [x] Mostrar participantes de la vista autorizada, nombre y color. Diferenciar selección de edición activa con texto o iconos. Seleccionar una celda no la bloquea.
- [x] Solicitar al servidor un bloqueo exclusivo al comenzar la edición. Proponer 30 segundos de vigencia renovable mientras se edita.
- [x] Liberar al guardar, cancelar o abandonar la edición. Si la pestaña desaparece o pierde conexión, dejar expirar el bloqueo. Verificar nuevamente la revisión al recuperar la sesión.
- [x] Compartir únicamente el último valor confirmado y la presencia. Mantener privado el texto en preparación.

**Actualización parcial y control de versiones**

- [ ] Suscribir cada vista a los centros y periodos autorizados. Cambiar suscripciones al cambiar filtros o abandonar la vista.
- [x] Aplicar solo las modificaciones pertinentes. Preservar cursor, texto, desplazamiento, rangos seleccionados, filtros, orden de columnas, formularios y operaciones pendientes.
- [x] Comprobar la versión dentro de la transacción. Ante conflicto, mostrar autor, hora, valor original, valor actual y borrador propio.
- [x] Ofrecer conservar el valor guardado, continuar editando o aplicar la modificación propia tras revisión explícita y nueva validación. Nunca sustituir silenciosamente otro cambio.
- [ ] Actualizar consolidado, historial, indicadores, gráficos, presupuestos y alertas afectados cuando estén disponibles.

**Recuperación y guardado**

- [x] Mostrar estados de edición, guardado en curso, guardado confirmado, sin conexión, cambios pendientes, sincronización, conflicto y error.
- [x] Mantener una cola local por usuario y centro con identificador único de operación y versión de partida. Separar los borradores sin confirmar de los cambios que el usuario ya intentó guardar.
- [x] Al reconectar, autenticar, recuperar eventos desde el último punto confirmado y verificar versiones. Si faltan eventos antiguos, recuperar una copia actual de la vista preservando los borradores.
- [x] Ignorar duplicados y revisiones superadas. Detectar saltos de secuencia. Reenviar solo operaciones compatibles y retirar de la cola únicamente las confirmadas por el servidor.
- [x] Recuperar borradores tras recargar en el mismo navegador. Avisar si el almacenamiento local falla. La recuperación local depende de que el navegador conserve sus datos.

**Deshacer y rehacer**

- [x] Dentro del editor, Ctrl + Z y Ctrl + Y operan sobre el texto. Fuera del editor revierten o reaplican operaciones propias compatibles.
- [x] Comprobar versiones y permisos antes de revertir. Si otra persona modificó el registro, abrir revisión de conflicto. Registrar la reversión como una operación nueva.

**Aceptación de la fase 6** · Completar la matriz de colaboración del apartado 5 con dos cuentas y navegadores independientes. Los saldos deben coincidir con el detalle después de reconectar y recargar.

### Fase 7 — Historial diario y cierre mensual

**Dependencias** · 6.

- [x] Consultar movimientos por día, rango, mes, año, centro, categoría, origen, usuario, descripción y estado. Abrir desde cada gasto su historial de modificaciones.
- [x] Gestionar periodos abiertos, en revisión, cerrados y reabiertos por centro. Registrar responsable, hora y motivo de reapertura.
- [x] Bloquear escrituras manuales y automáticas en meses cerrados. Conservar las entradas externas pendientes de revisión y avisar a las sesiones conectadas.

**Verificación local del 18/12/2026 · Codex** · Se validaron cierre, bloqueo de escritura, reapertura con motivo y traslado entre clínicas y meses. Los envíos externos se retienen para revisión. El historial consulta por intervalo y permite abrir los detalles.

**Aceptación** · Se puede reconstruir un día completo. Una pestaña antigua y un proceso automático tampoco pueden modificar un mes cerrado.

### Fase 8 — Integración con SNW

**28 de diciembre de 2026 · Sincronización de Meta con la planilla**

- [x] Actualización horaria de hoy y ayer en Chile y carga manual de hasta 31 días para CRM y SNW. «Probar conexiones» mantiene la consulta sin escritura.
- [x] Una estimación por WABA y día en CLP, con saldo por pagar, conservación de pagos, control de cierres y prevención de duplicados con SNW.
- [x] Pruebas con MariaDB temporal y seis cuentas simuladas, incluida una sin acceso. Se verificaron reintentos y cambios de consumo.
- [ ] Validar con las cuentas reales el acceso, la moneda y los importes de cada clínica.

**28 de diciembre de 2026 · Meta API.** En Configuración se administra el token cifrado, la versión Graph API y las asociaciones WABA de CRM y SNW compartidas con Gmail. El administrador puede consultar hasta 31 días o activar una lectura horaria del día chileno. La migración 013 conserva la última lectura automática sin alterar la planilla. Se verificaron 20 pruebas unitarias, consultas a seis WABA simuladas con fallo parcial, paginación, rotación y borrado de credenciales, intervalo horario y ausencia de nuevos movimientos en MariaDB temporal. Pendientes la migración de la base activa y la verificación con el token real.

**Verificación del 22 de diciembre de 2026**. Se comprobó el contrato de SNW `e393bb6` con el receptor local. Se corrigió la respuesta a OPTIONS para «Probar conexión» (204, sin escritura ni validación del token). Pasaron 14 pruebas unitarias y una prueba con transporte HTTP simulado y MariaDB temporal para SMPT, VS y MS. Se verificaron reintentos sin duplicados, redondeo en CLP, revisiones, clínica sin asignar y rechazo de token inválido. Queda pendiente probar HTTPS y credenciales reales. Para desplegar CliniMetrics en Ubuntu se debe adaptar el almacenamiento de secretos que usa DPAPI de Windows.

**Dependencias** · 6 y 7.

- [ ] Mantener una correspondencia explícita de SNW para SMPT, MVyS, CMS y Prosalud. Si falta el centro o hay ambigüedad, retener el envío para revisión. Separar por centro y fecha efectiva las campañas que cubran varios centros o días.
- [x] Definir una API autenticada con referencia única, revisión de origen, centro, fecha, cantidad de mensajes, moneda, costo unitario y total estimado. Excluir datos de pacientes, teléfonos y contenido de mensajes.
- [ ] Registrar cada costo en Mensajes masivos · SNW (WhatsApp API). Mantener CRM · WhatsApp API separado. Actualizar planilla, consolidado y auditoría. Mostrar por centro mensajes, costo unitario, estimación, confirmado, diferencia, última sincronización y estado. Los demás conectores ilustrados requieren definición posterior.
- [ ] En SNW, conservar una cola de entregas pendientes y reintentar sin bloquear el envío de mensajes. Registrar errores y permitir reprocesar entradas rechazadas.
- [x] Repetir una entrega sin duplicar el importe. Aceptar únicamente revisiones más recientes. Una corrección automática no sustituye un valor ya conciliado.
- [ ] Permitir ingresar el monto real y comparar con la estimación. Para una factura agrupada, identificar los envíos incluidos antes de distribuir la corrección.

**Avance del 18/12/2026 · Codex · Validación simulada**

Referencias externas confirmadas y aplicadas a XAMPP: SMPT 1, MVyS (VS) 2 y CMS (MS) 3. Prosalud queda sin referencia. El receptor API requiere una credencial y una identidad de servicio. Los importes, costo unitario y desglose son explícitos. Se retienen envíos desconocidos o de meses cerrados. Se probó una entrega duplicada, otra clínica con la misma referencia y la conciliación de $18.000 a $17.500 sin modificar CRM. Pendientes el emisor de SNW, las pruebas reales, Prosalud, el redondeo y las facturas agrupadas.

**Aceptación** · Repetir la misma referencia de $18.000 en SMPT deja un gasto. Confirmarlo en $17.500 reduce el total en $500 y conserva ambos valores. Un envío de CMS con igual referencia local queda separado. CRM permanece sin cambios.

### Fase 9 — Recurrencias y costos compartidos

**Dependencias** · 6 y 7.

- [x] Configurar monto, frecuencia, fecha inicial, término opcional, día de cobro, pausa y reactivación. Definir qué ocurre si el día programado no existe en un mes corto.
- [ ] Generar una sola vez cada ocurrencia, incluso después de reiniciar el proceso. Aplicar los cambios de configuración únicamente a ocurrencias futuras.
- [x] Distribuir por centro validando que las proporciones sumen 100 %. Asignar los pesos restantes por redondeo de forma reproducible.

**Verificación local del 18/12/2026 · Codex** · El reparto de $60.000 produjo $24.000, $18.000, $12.000 y $6.000. La repetición conservó el consolidado. Se verificaron pausa y vencimientos del 31 de enero, 29 de febrero y 31 de marzo. La fecha inicial fija el día de cobro. Solo se permite pausar o reactivar una regla. Quedan pendientes la edición futura y la programación del proceso en Windows.

**Aceptación** · Una recurrencia de $60.000 distribuida al 40 %, 30 %, 20 % y 10 % produce $24.000, $18.000, $12.000 y $6.000. Reejecutar la tarea mantiene el mismo consolidado.

### Fase 10 — Estadísticas y gráficos

**Dependencias** · 6. Incorporar las fuentes automáticas a medida que estén disponibles.

- [x] Filtrar por fecha libre, día, semana, mes, trimestre, año, últimos 7 o 30 días, centro, categoría, origen y estado.
- [x] Mostrar gasto diario, semanal, mensual y anual, promedio, variación, estimados pendientes y proyección de cierre con su método de cálculo.
- [x] Crear líneas de evolución y acumulado, barras por centro y periodo, distribución por categoría, mapa de calor diario y comparativa entre estimados y confirmados.
- [x] Comparar periodos equivalentes. Si el periodo base es cero, mostrar la diferencia absoluta e indicar que la variación porcentual no está definida.
- [ ] Refrescar los gráficos afectados sin perder filtros ni cambiar la selección del usuario.

**Verificación local del 18/12/2026 · Codex** · Se validaron totales y categorías con permisos parciales, periodo anterior sin gastos y navegación en Edge. Las vistas consolidadas consultan las demás clínicas cada 15 segundos mientras están visibles. Falta comprobar visualmente todos los filtros con cambios simultáneos entre clínicas.

**Aceptación** · Con los mismos filtros, planilla, gráfico y detalle coinciden antes y después de un cambio externo.

### Fase 11 — Exportaciones e informes

**Dependencias** · 10.

- [x] Generar Excel, PDF y CSV para periodos diarios, semanales, mensuales, anuales o personalizados.
- [ ] Incluir vistas por centro, consolidado, categoría, SNW, conciliación y comparación. Restringir exportaciones de auditoría a administradores autorizados.
- [x] Organizar Excel en resumen, consolidado, hojas de centros autorizados, categorías y movimientos. Conservar los importes como números.
- [x] Fijar una hora de corte común para todo el reporte, indicar filtros y separar estimaciones pendientes. Excluir borradores locales.

**Verificación local del 18/12/2026 · Codex** · Se verificaron XLSX con importes numéricos, PDF y CSV con permisos por clínica. Una segunda cuenta registró un gasto durante la exportación de CSV. Solo la consulta siguiente lo incorporó. El informe incluye valores estimados y confirmados. Queda pendiente una exportación administrativa de auditoría.

**Aceptación** · Una edición simultánea durante la generación no deja el resumen y el detalle en momentos distintos. Ningún archivo incluye centros fuera del alcance autorizado.

### Fase 12 — Correos automáticos

**28 de diciembre de 2026 · Búsqueda por recepción.** Filtro por día o intervalo inclusivo en America/Santiago, con búsqueda paginada de Gmail independiente del ciclo horario y consulta de recibos guardados. Pasaron 18 pruebas unitarias y las comprobaciones específicas con MariaDB temporal y Gmail simulado. Se verificaron medianoche, cambio de hora y paginación en Edge. Pendiente autorizar la cuenta de prueba en Google.

**28 de diciembre de 2026 · Recibos de Meta.** Integración de lectura con Gmail para administradores globales, credenciales cifradas, primera consulta al conectar y consultas automáticas cada hora mientras el servidor esté activo. Se pueden consultar e importar recibos históricos, vincular WABA a clínica y sistema, comparar con la planilla y marcar revisados sin contabilizar por duplicado. Los avisos aparecen dentro de la aplicación.

Pruebas realizadas con 17 pruebas unitarias, MariaDB temporal, Google y DPAPI simulados, y carga de un cliente ficticio en Edge. Se comprobó el intervalo de 3.600 segundos y la importación privada de seis WABA en tres clínicas. Pendientes la migración de la instancia activa, autorización de Google y validación con el mensaje original del buzón. Un recibo no acredita por sí solo la liquidación bancaria.

**Dependencias** · 2 y 11.

- [ ] Configurar nombre, dirección, centros, categorías, periodo, frecuencia, hora local, adjunto y estado por destinatario. Separar la recepción de reportes de la invitación a crear cuenta.
- [ ] Ofrecer vista previa, envío de prueba, plantillas HTML, pausa y reenvío manual. Verificar el alcance de cada destinatario antes del envío.
- [ ] Programar, por ejemplo, el resumen de ayer a las 08:00, la semana anterior cada lunes y el mes anterior el día 1. Definir el tratamiento de cambios de hora en Santiago.
- [x] Registrar destinatario, periodo, corte, intentos, resultado y errores. Evitar duplicaciones con una clave por programación, destinatario y periodo. Revisar resultados inciertos antes de repetir.
- [x] Advertir si faltan días por registrar, hay gastos sin confirmar o SNW tiene entregas pendientes.

**Verificación local del 18/12/2026 · Codex** · SMTP simulado. Una regla por clínica y destinatario, con categoría opcional. Se probaron vista previa, adjunto, pausa, horario de Santiago, entrega única al repetir y retención ante desconexión de resultado incierto. Se probaron los cambios de hora con SMTP simulado. Falta comprobar SMTP real, autorizar destinatarios, habilitar la tarea externa y completar prueba y reenvío manual desde la interfaz.

**Aceptación** · Con el navegador cerrado, el proceso genera y envía el reporte al destinatario de prueba, registra el resultado y no repite el envío al reiniciarse.

### Fase 13 — Presupuestos y alertas opcionales

**Dependencias** · 10 y 12.

- [x] Definir presupuestos mensuales y anuales por categoría y centro. Mostrar disponible, porcentaje utilizado y proyección.
- [x] Configurar umbrales, inicialmente 75 %, 90 % y 100 %, además de avisos por días incompletos, aumentos atípicos o falta de sincronización con SNW.

**Verificación local del 18/12/2026 · Codex** · Se probaron límites mensuales y anuales, permisos, gastos previos, exceso de presupuesto y actualización concurrente con versión obsoleta. El gasto pasó de 74 a 75, volvió a 74 y alcanzó 101 sobre un presupuesto de 100. Tres umbrales generaron tres correos simulados en total, incluso al repetir el proceso. Los avisos de actividad usan criterios iniciales fijos. Pendiente SMTP real. Se inicia la importación histórica.

**Aceptación** · El cruce de un umbral genera un aviso por presupuesto y periodo. Actualizar la pantalla no repite el correo.

### Fase 14 — Importación histórica opcional

**Dependencias** · 6 y 7.

- [x] Ofrecer plantilla Excel o CSV, selección de centro, asignación de columnas, vista previa y errores por fila.
- [x] Detectar posibles duplicados, periodos cerrados y celdas en edición. Revalidar versiones antes de confirmar.
- [x] Registrar cada lote, publicar sus cambios y permitir una reversión auditada que preserve correcciones posteriores.

**Verificación local del 18/12/2026 · Codex** · Se eligió CSV UTF-8. Se verificaron permisos de administración, asignación de columnas, errores por fila, detección de duplicados, mes cerrado, edición activa y rechazo de una vista previa desactualizada. La confirmación repetida devolvió el mismo lote. La reversión conservó una corrección posterior. Una segunda sesión de Edge reflejó el alta y la reversión sin recargar. Se continúa con la verificación de publicación de 2.0.

**Aceptación** · La vista previa no modifica saldos. Importar un lote válido actualiza las sesiones abiertas. Revertirlo conserva la trazabilidad.

### Fase 15 — Verificación y publicación de cada versión

**Dependencias** · Fases incluidas en la entrega.

- [x] Probar autorización, sesiones, validación de entradas, protección de credenciales, HTTPS, límites de acceso y aislamiento de canales WebSocket.
- [x] Probar meses de 28 a 31 días, cambio de año, límites de horario local, gastos cero, anulaciones y conciliación. Verificar la suma desde el detalle hasta el consolidado.
- [x] Ejecutar pruebas colaborativas y comprobar reconexión tras caída del servidor con Apache temporal, HTTPS y WSS.
- [ ] Repetir el ensayo a través del proxy de producción con dominio y certificado de confianza.
- [x] Preparar inicio al abrir sesión en Windows, diagnóstico de migraciones, secuencias, SNW, recurrencias, avisos y correos.
- [ ] Instalar y validar servicios permanentes, supervisión de errores y tareas autorizadas en producción.
- [x] Ensayar respaldo y restauración aislada con datos ficticios. Documentar actualización, reversión y recuperación.
- [ ] Verificar el respaldo protegido y la recuperación en el entorno de publicación.
- [x] Entregar manuales de usuario y administración, resultados de pruebas y limitaciones pendientes.

**Verificación local del 18/12/2026 · Codex** · XAMPP local tiene las diez migraciones y cuatro centros, sin gastos de prueba. En MariaDB temporal se restauró un volcado en otra base y se compararon saldos, versiones, auditoría, disparadores, presupuestos, umbrales alcanzados y lotes importados. La repetición de la suite de 2.0 pasó con las diez migraciones y dos sesiones de Edge. Pasaron ocho pruebas unitarias, 17 comprobaciones JavaScript y la integración con dos procesos de Edge. La resolución móvil se simuló. Tras un fallo intermitente en el filtro de auditoría, se separó la actualización de la tabla del formulario. La repetición verificó los cuatro cambios esperados. Durante la prueba de desconexión se registró WinError 10054 y después se verificaron la recuperación de la cola, los saldos y el borrador. La suite finalizó con código 0. Falta repetir la validación en el servidor de producción. Las migraciones 009 y 010 incorporaron presupuestos, alertas e importaciones. En XAMPP se verificaron los cinco disparadores y la ausencia de movimientos, lotes, presupuestos y avisos de prueba.

**Ensayo de publicación del 18/12/2026 · Codex** · La integración terminó con código 0. Apache temporal de XAMPP y Uvicorn en modo de producción local con MariaDB aislada. Se comprobó el rechazo de HTTP, la cookie segura, HTTPS y la reconexión WSS en Edge. Tras interrumpir el proceso de Uvicorn se mantuvieron sesión y borrador. Repetir la operación conservó un único movimiento por $1.221. El cambio a $1.333 se reflejó en vivo. El certificado fue autofirmado y la confianza pública queda pendiente.

Se verificaron meses de 28 a 31 días, transición anual, horario omitido y horario repetido en Santiago con SMTP simulado. El diagnóstico detectó entregas inciertas y pendientes de SNW en la base de pruebas. La consulta local de XAMPP confirmó diez migraciones, cero secuencias inconsistentes y un centro sin referencia externa. Windows PowerShell bloqueó la ejecución del guion de tareas en esta sesión. PowerShell 7 permitió comprobar la vista previa y la simulación del registro. No se instalaron tareas ni se alteraron políticas. La guía de uso y administración está en README.md.

**Incidencia del 18/12/2026 · Menús sin respuesta** · El servidor de la cuenta de Windows entregó los 13 scripts de la interfaz como texto plano. Edge rechazó los 13 por la validación estricta de tipo. El servidor ahora declara explícitamente JavaScript y CSS sin depender de las asociaciones de Windows y mantiene nosniff. La prueba de regresión reproduce el tipo incorrecto en los archivos de la portada y verifica las cabeceras. Al actualizar una instancia ya abierta, reiniciar Uvicorn y recargar sin caché.

**Incidencia del 18/12/2026 · Conexión en vivo** · Con la URL local configurada por IP, la instancia anterior respondió 101 al origen 127.0.0.1 y 403 al origen localhost en el puerto 8010. En desarrollo se admite el alias local HTTP cuando coincide el puerto configurado y el encabezado Host corresponde al alias. La política de producción conserva el origen HTTPS exacto. Se añadieron pruebas de ambos nombres, de puertos y orígenes no autorizados y del inicio de sesión con Edge por localhost. Se desactivaron los códigos de color de Uvicorn en el iniciador de Windows.

**Aceptación** · La versión reinicia sin perder movimientos confirmados ni duplicar tareas. Se demuestra la restauración y se registran los resultados antes de habilitarla.

## 5. Matriz de pruebas colaborativas

Usar dos cuentas editoras en navegadores distintos, una cuenta de consulta y un administrador. Probar primero con datos ficticios en un centro compartido y repetir el aislamiento en otro centro. Para la fase 6, simular los eventos de módulos aún pendientes y repetir con la integración real al entregarla.

| ID | Acción | Resultado exigido |
|---|---|---|
| COL-01 | Editar dos celdas distintas a la vez. | Se conservan ambos gastos y los totales coinciden. |
| COL-02 | Abrir la misma celda vacía a la vez. | Solo un editor obtiene el bloqueo. No se duplica el gasto. |
| COL-03 | Escribir sin confirmar mientras otra cuenta guarda en otra fila. | Se mantienen texto, cursor y selección. El cambio remoto aparece. |
| COL-04 | Cortar la conexión mientras se escribe. | Se guarda el borrador local y se muestra la desconexión. |
| COL-05 | Cerrar la pestaña sin salir del editor. | El bloqueo caduca y otra persona puede editar. |
| COL-06 | Reconectar con cambios compatibles y un conflicto. | Se aplican los compatibles una vez y se revisa el conflicto. |
| COL-07 | Recibir un costo de SNW durante una edición. | Se actualizan los totales guardados y se conserva el borrador. |
| COL-08 | Pegar 100 celdas con una bloqueada. | Se identifica la celda y se evita un guardado parcial inesperado. |
| COL-09 | Guardar desde una revisión antigua. | Se comparan los tres valores sin sobrescritura automática. |
| COL-10 | Deshacer después de una modificación ajena. | Se impide revertir silenciosamente el cambio de otra persona. |
| COL-11 | Cerrar el mes durante una edición. | Se impide guardar y se conserva el borrador. |
| COL-12 | Abrir centros con permisos distintos y revocar un acceso. | Solo se reciben los datos y la presencia autorizados. |
| COL-13 | Perder la respuesta de guardado y repetir la operación. | Existe un movimiento y un solo registro de creación. |
| COL-14 | Entregar eventos duplicados, desordenados o incompletos. | Se recuperan los faltantes y prevalece la última revisión válida. |
| COL-15 | Modificar una fila fuera de pantalla. | Se conservan desplazamiento, filtros, rangos y formularios. |
| COL-16 | Recargar con cambios pendientes y cambiar de cuenta. | Solo el autor autorizado puede recuperar sus borradores. |
| COL-17 | Mover un gasto entre meses o centros. | Se descuenta del origen y se suma al destino sin duplicación. |
| COL-18 | Reiniciar el servidor tras guardar y antes de avisar. | Los navegadores recuperan el cambio sin intervención manual. |

### Validación de las vistas de Stitch

- [ ] Revisar cada par de maquetas de la fase en 1920 × 1080, 1366 × 768 y 390 × 844. Verificar navegación, foco, menús, importes completos y acciones táctiles.
- [ ] Con los datos del ejemplo, filtrar por CMS y comprobar $100.000 pagados, $50.000 por pagar, $150.000 de total y 100 % de participación. Quitar el filtro y verificar $500.000.
- [ ] Editar una nota mientras otra cuenta registra un gasto. Mantener texto y cursor. Si ambas editan la misma nota, conservar los borradores y resolver el conflicto.
- [ ] Comparar el mismo periodo en Inicio, Planilla, Historial, Estadísticas y Reportes. Comprobar el desglose de SNW por clínica y la separación de CRM en ambas resoluciones.

## 6. Decisiones y seguimiento

**Supuestos iniciales revisables** · Un editor activo por celda, bloqueo renovable de 30 segundos, invitaciones de 48 horas y pegado por lote completo. La edición simultánea funciona entre celdas distintas. Dos personas que intenten modificar el mismo importe verán quién lo está editando.

**Datos por confirmar antes de las fases correspondientes**

| Momento | Decisión pendiente | Efecto sobre el desarrollo |
|---|---|---|
| Fase 0 | Cantidad habitual de usuarios simultáneos, filas y columnas | Dimensionar las pruebas y decidir si se requieren varios procesos y Redis. |
| Fase 2 | Administrador y remitente definidos. Falta verificar SMTP real | Probar invitaciones y recuperación de cuenta. |
| Fase 8 | Confirmar identificador de Prosalud, tarifa, redondeo, referencia de facturación y asignación inicial entre pagado y por pagar | Evitar duplicados y clasificaciones automáticas incorrectas. El desglose del ejemplo es ilustrativo. |
| Fase 12 | Destinatarios autorizados, cortes, horas y adjuntos | Activar únicamente los reportes acordados. |

**Estimación** · Reestimar el calendario tras las pruebas de las fases 0 y 6.4. La estimación previa de 27,5 a 48 días hábiles cubría el plan anterior y no contemplaba toda la recuperación sin conexión, la presencia y la resolución de conflictos.

Para cerrar cada fase, dejar constancia de la fecha, responsable, pruebas ejecutadas, evidencia, incidencias abiertas y siguiente fase habilitada. Mantener actualizados el modelo de datos, los permisos, el contrato de integración y las instrucciones de despliegue conforme avance la implementación.
