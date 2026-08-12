# REPORTE GENERAL DEL PROYECTO — Pichanga SJL

Fecha de revisión: 11 de agosto de 2026  
Versión técnica: 4.0.0

## 1. Resumen

Se revisó y evolucionó la beta existente sin reemplazar innecesariamente su tecnología principal. Se conservó el backend Node.js y las interfaces pública/administrativa, pero se sustituyó la persistencia basada en JSON por una base de datos relacional real SQLite con claves foráneas, índices, transacciones y WAL.

La aplicación quedó integrada como un sistema multiusuario para una sola instancia de servidor: cuentas de jugador, sesiones persistentes, perfiles, inscripción individual/equipo, cupos, lista de espera, confiabilidad, pagos por estado, resultados, estadísticas automáticas, ranking por temporada, notificaciones, auditoría, backups y panel privado.

La entrega final de producción se prepara sin datos ficticios permanentes. Los datos demo se separan de la base real y solo pueden cargarse explícitamente.

## 2. Funcionalidades implementadas

- Registro de jugador por celular, nombre, apodo, posición y clave.
- Inicio/cierre de sesión de jugador.
- Flujo Google OAuth preparado para activarse con credenciales reales del dominio.
- Recuperación de clave mediante código temporal generado por el administrador, con vencimiento y un solo uso.
- Perfil privado con código `JUG-xxxx`, estadísticas, confiabilidad, puntos e historial.
- Perfiles públicos controlados por configuración del jugador desde administración.
- Inscripción individual a pichangas.
- Inscripción de equipos completos con capitán e integrantes vinculables mediante código de jugador.
- Control real de cupos en backend.
- Lista de espera automática.
- Priorización de lista de espera por jugador fiel, confiabilidad, orden y fecha.
- Promoción automática cuando se libera capacidad.
- Cancelación del jugador con plazo configurable.
- Estados de inscripción separados de estados de pago.
- Jugadores fieles con estado especial de pago/reserva.
- Historial de integrantes vinculados a equipos, no solo del capitán.
- Temporadas y temporada activa para ranking.
- Ranking general, asistencia, goles y calificación en la interfaz.
- Finalización de pichanga con marcador, equipos, MVP, asistentes, goles, asistencias y calificación.
- Actualización automática de estadísticas al finalizar.
- Reversión de estadísticas si se elimina un resultado vinculado.
- Registro de no-show y cálculo de confiabilidad.
- Resultados públicos.
- Notificaciones internas de inscripción, promoción y publicación de resultado.
- Panel de administrador privado para pichangas, inscripciones, jugadores, equipos, resultados, temporadas, actividad y configuración.
- Exportación CSV de inscripciones.
- Backup manual desde panel y CLI.
- Health check `/api/health` para monitoreo.
- Registro de auditoría de operaciones sensibles.

## 3. Funcionalidades mejoradas

- El panel dejó de depender de ocultar el botón de administración: ahora las APIs verifican autorización en backend.
- La lista de espera ahora respeta capacidad antes de promover y puede promover automáticamente al liberarse un cupo.
- Los resultados ya no son solo visuales: actualizan estadísticas reales relacionadas con jugadores.
- Los perfiles usan historial persistente y datos derivados de la base.
- Las sesiones dejaron de vivir únicamente en memoria; sobreviven reinicios del proceso dentro de su vigencia.
- Los tokens de sesión se almacenan hasheados.
- El iniciador de Windows evita el error de puerto ocupado y reutiliza/busca puerto libre.
- El panel administrativo incluye recuperación segura de cuentas de jugadores por celular.
- Los equipos evitan integrantes vinculados duplicados y validan que no se escriban más compañeros que cupos reservados.
- Las métricas públicas fueron corregidas para no describir datos de temporada como si fueran necesariamente “este mes”.

## 4. Bugs encontrados

### Persistencia JSON no adecuada para operaciones concurrentes
- Problema: la beta dependía de archivos JSON como fuente principal.
- Causa: arquitectura inicial de demostración.
- Solución: migración a SQLite relacional, transacciones, WAL, claves foráneas e índices.
- Estado: **CORREGIDO**.

### Sesiones perdidas al reiniciar servidor
- Problema: una sesión podía depender del proceso en memoria.
- Causa: almacenamiento temporal.
- Solución: tabla `sessions` con identificadores hasheados y expiración.
- Estado: **CORREGIDO**.

### Riesgo de sobrepasar cupos al promover lista de espera
- Problema: una promoción debía comprobar nuevamente la capacidad real.
- Causa: lógica de cupos distribuida.
- Solución: validación en backend antes de cualquier promoción y promoción automática transaccional al cancelar.
- Estado: **CORREGIDO**.

### IDOR en acciones de inscripción como riesgo de diseño
- Problema: un jugador no debe poder operar sobre una inscripción ajena modificando el ID.
- Causa: necesidad de validar propietario en servidor.
- Solución: comparación servidor `registration.player_id` vs cuenta autenticada; respuesta no encontrada si no pertenece.
- Estado: **CORREGIDO Y PROBADO**.

### Estadísticas de un jugador marcado como ausente
- Problema: datos manipulados podían intentar enviar goles/asistencias/nota aun marcando `attended=false`.
- Causa: el payload permitía ambas cosas.
- Solución: el backend fuerza goles, asistencias y nota a cero para ausentes.
- Estado: **CORREGIDO**.

### Conteo potencialmente duplicado de inasistencias
- Problema: una inasistencia podía existir en estado de inscripción y en estadística del partido.
- Causa: fuentes relacionadas para el mismo evento.
- Solución: consulta que unifica ambos orígenes sin doble conteo.
- Estado: **CORREGIDO**.

### Consultas repetitivas de estadísticas de jugadores
- Problema: carga administrativa podía ejecutar consultas repetidas jugador por jugador.
- Causa: cálculo inicial tipo N+1.
- Solución: agregación optimizada para la lista general y uso de índices.
- Estado: **MEJORADO**.

### Modal administrativo no cerraba correctamente después de guardar
- Problema: el estado `busy` podía impedir cerrar el editor al terminar una operación exitosa.
- Causa: protección contra cierre durante guardado aplicada también después del éxito.
- Solución: cierre forzado únicamente tras respuesta satisfactoria.
- Estado: **CORREGIDO**.

### Integrantes de equipo inconsistentes con cupos
- Problema: era posible indicar más compañeros que cupos reservados o repetir perfiles vinculados.
- Causa: validación insuficiente del roster.
- Solución: validación frontend/backend, deduplicación y restricción única para perfiles vinculados por equipo.
- Estado: **CORREGIDO**.

### Integrante vinculado no veía la pichanga del equipo en su historial
- Problema: el historial consultaba solo inscripciones donde el jugador era propietario.
- Causa: equipos usan una inscripción principal del capitán.
- Solución: historial incorpora membresía vinculada al equipo; solo el propietario puede cancelar la reserva del grupo.
- Estado: **CORREGIDO Y PROBADO**.

### Falta de recuperación de cuenta
- Problema: perder la clave por celular no tenía un flujo completo.
- Causa: función pendiente de beta.
- Solución: código temporal administrado, hash, caducidad, uso único y revocación de sesiones previas.
- Estado: **IMPLEMENTADO Y PROBADO**.

### Puerto 4173 ocupado
- Problema: `EADDRINUSE` al ejecutar más de una vez.
- Causa: segundo proceso intentando escuchar el mismo puerto.
- Solución: iniciador inteligente detecta instancia existente o busca otro puerto.
- Estado: **CORREGIDO**.

## 5. Seguridad

### Vulnerabilidades/riesgos revisados

- acceso a rutas administrativas sin sesión;
- autorización únicamente visual;
- IDOR por IDs manipulados;
- SQL Injection;
- XSS básico;
- CSRF;
- exposición de hashes/secretos;
- sesiones robadas desde JavaScript;
- intentos repetidos de login;
- body excesivo;
- path traversal;
- reutilización de códigos de recuperación;
- credencial administrativa demo desplegada por error.

### Medidas aplicadas

- PBKDF2-SHA256 + salt para claves;
- consultas parametrizadas;
- sesión server-side con token aleatorio y token hash en DB;
- cookies HttpOnly/SameSite/Secure en producción;
- CSRF en acciones mutables autenticadas;
- autorización administrativa backend;
- validación servidor y cliente;
- CSP, HSTS en producción, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy;
- rate limiting básico;
- errores públicos sin stack traces ni SQL;
- logs y auditoría sin contraseñas/tokens;
- Client Secret de Google solo por entorno;
- código temporal de recuperación hasheado, expiración 30 min y un uso;
- `NODE_ENV=production` bloquea la credencial administrativa marcada como demo;
- soporte de `TRUST_PROXY` únicamente si se activa explícitamente.

### Resultado

Las pruebas automatizadas de seguridad incluidas terminaron sin fallos. No se afirma que el sistema sea “imposible de vulnerar”; antes de un lanzamiento de alto tráfico seguiría siendo recomendable una revisión externa y monitoreo de producción.

## 6. Base de datos

Se implementó un esquema relacional SQLite con:

- `settings`
- `seasons`
- `players`
- `accounts`
- `matches`
- `teams`
- `team_members`
- `registrations`
- `results`
- `match_player_stats`
- `notifications`
- `audit_logs`
- `sessions`

Se añadieron claves primarias, claves foráneas, restricciones `CHECK`, índices, unicidad de cuentas/códigos e inscripción activa por jugador/pichanga.

SQLite trabaja con `foreign_keys=ON`, WAL, `busy_timeout` y transacciones `BEGIN IMMEDIATE` para operaciones críticas.

Comprobación final del DB de trabajo:

- `PRAGMA integrity_check`: **ok**
- `PRAGMA foreign_key_check`: **0 problemas**
- journal: **WAL**

Los datos demo se separaron a `examples/demo-data.json`; la distribución de producción crea una base vacía.

## 7. Backend

- Se mantuvo Node.js para no reconstruir innecesariamente el proyecto.
- APIs públicas, jugador y administrador separadas por permisos.
- CRUD/acciones críticas conectadas a DB real.
- Se implementaron transacciones para operaciones relacionadas.
- Se agregó cálculo de cupos, ranking, confiabilidad y estadísticas.
- Se agregó flujo de finalización/reversión de partidos.
- Se agregó recuperación de cuenta.
- Se agregó health check, backup y auditoría.
- Se mejoró el manejo global de errores con `X-Request-ID`.
- Se evita retornar hashes, secretos o información privada en APIs públicas.

## 8. Frontend

### Web pública

- Mantiene el diseño oscuro/verde solicitado.
- Login/registro y Google preparado.
- Perfil real, historial y notificaciones.
- Pichangas desde API real.
- Inscripción individual/equipo.
- Lista de espera.
- Ranking dinámico.
- Resultados reales.
- Recuperación de clave.
- Estados de carga y bloqueo de doble envío en operaciones principales.
- Mensajes entendibles para validaciones y errores.

### Panel administrativo

- Mantiene las interfaces solicitadas de resumen, pichangas, inscripciones, jugadores y resultados.
- Se añadieron equipos, temporadas, actividad/auditoría y configuración.
- Finalizador de pichanga con estadísticas por participante.
- Generador de recuperación de acceso.
- Acciones destructivas requieren confirmación.
- Exportación y backups funcionales.

## 9. Responsive

El CSS público y administrativo posee reglas específicas para escritorio, tablet y móvil. Se revisaron estructuralmente navbar, sidebar, tablas, tarjetas, formularios, modales y editores.

Se intentó ejecutar una prueba automática Playwright con viewports 1440×900 y 390×844. El navegador del entorno de ejecución bloqueó localhost con `ERR_BLOCKED_BY_ADMINISTRATOR`, por lo que no se reporta esa prueba como aprobada. La prueba queda disponible para ejecutar en un equipo normal antes del despliegue final.

## 10. Pruebas realizadas

### Automatizadas de integración/API/seguridad

**59 PASS / 0 FAIL**

Incluyen: autenticación, cookies, CSRF, permisos, privacidad, SQL Injection básica, XSS básico, registros inválidos/duplicados, cupos, espera, promociones, IDOR, equipos, historial, resultados, estadísticas, recuperación, backup, auditoría, rollback, límites, persistencia de sesión, logout y rate limiting.

### Estáticas

**19 PASS / 0 FAIL**

Incluyen: referencias DOM, inexistencia de enlace público al panel, ausencia de credenciales/secretos en frontend, no inline JS, responsive CSS, FK/índices, tokens de sesión hasheados, consultas parametrizadas, CSP/HSTS, protección credencial demo y sintaxis.

### Comprobaciones técnicas

- `npm run check`: **PASS**
- `npm test`: **PASS**
- `npm run db:check`: **PASS**
- Integridad DB: **PASS**
- Arranque de producción con base vacía: **PASS**
- Bloqueo de credencial admin demo en producción: **PASS**
- Seed demo opcional/separado: **PASS**

### Browser E2E

- Intento Playwright: **NO EJECUTABLE EN ESTE ENTORNO** por política `ERR_BLOCKED_BY_ADMINISTRATOR`.
- Estado: **PENDIENTE DE EJECUTAR EN EQUIPO/CI QUE PERMITA LOCALHOST**.

## 11. Archivos importantes modificados

- `server.js` — backend, rutas, autenticación, seguridad, lógica de negocio y APIs.
- `lib/database.js` — conexión, migración legacy, transacciones y utilidades SQLite.
- `migrations/001_init.sql` — esquema relacional, restricciones e índices.
- `public/index.html` — autenticación, recuperación, perfil e interfaces públicas.
- `public/assets/site.js` — lógica cliente real para cuenta, pichangas, equipos, ranking, perfiles y notificaciones.
- `public/assets/site.css` — responsive y componentes públicos.
- `private/panel.html` — módulos administrativos.
- `private/assets/panel.js` — lógica completa de administración/finalización/recuperación.
- `private/assets/admin.css` — panel responsive.
- `scripts/start-smart.js` — arranque seguro ante puertos ocupados.
- `scripts/backup.js` — respaldo SQLite.
- `scripts/check-db.js` — integridad y claves foráneas.
- `scripts/seed-demo.js` — demo opcional sin contaminar producción.
- `scripts/set-admin-password.js` — generación segura de credencial administrativa.
- `tests/run-tests.js` — integración/API/seguridad.
- `tests/frontend-static.js` — validaciones estructurales.
- `.env.example` — configuración de producción sin secretos reales.

## 12. Recomendaciones futuras

Solo si el uso lo justifica:

1. Migrar SQLite a MySQL/PostgreSQL cuando se necesiten varias instancias de backend o un hosting que no ofrezca Node con disco persistente.
2. Trasladar rate limiting a Redis/almacén compartido si se escala horizontalmente.
3. Integrar proveedor de correo/SMS si se quiere recuperación 100% autoservicio sin intervención de Edward.
4. Añadir 2FA al administrador si el panel empieza a manejar más información sensible o dinero.
5. Agregar monitoreo externo y backups fuera del servidor.
6. Ejecutar browser E2E en CI con Chromium permitido y añadir pruebas visuales sobre móviles reales.
7. Si se automatiza WhatsApp/Yape/Plin, hacerlo mediante APIs oficiales y una nueva revisión de permisos/seguridad.

## 13. Estado final

### Funciona y fue probado

- servidor y base de datos;
- registro/login por celular;
- sesiones persistentes;
- edición de perfil;
- recuperación de clave;
- inscripción individual;
- equipos;
- control de cupos;
- lista de espera;
- cancelaciones y promociones;
- panel privado;
- gestión de pichangas/inscripciones/jugadores/equipos;
- finalización y resultados;
- actualización/reversión de estadísticas;
- ranking/temporadas;
- notificaciones;
- backups;
- auditoría;
- controles principales de seguridad.

### Limitaciones pendientes de entorno externo

- Google Login requiere Client ID/Secret y redirect URI del dominio real; el código está preparado pero no puede autenticarse con Google sin esas credenciales.
- El despliegue real requiere hosting Node.js con almacenamiento persistente y HTTPS, o adaptación posterior si se elige un hosting PHP/MySQL-only.
- La automatización visual Playwright no pudo navegar a localhost por una política del entorno actual; debe repetirse en el servidor/PC final.
- La versión actual está diseñada para una sola instancia Node + SQLite. Para escalado horizontal debe migrarse la persistencia y rate limiting.

Con estas salvedades, el proyecto quedó como **candidato de producción estable para el volumen inicial previsto**, no como una simple maqueta visual.
