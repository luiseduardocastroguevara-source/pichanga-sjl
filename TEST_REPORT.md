# Reporte de pruebas

Fecha: 11 de agosto de 2026

## Resultado automatizado

- Integración/API/seguridad: **59 PASS / 0 FAIL**
- Validaciones estáticas de frontend/seguridad/sintaxis: **19 PASS / 0 FAIL**
- `npm run check`: **PASS**
- `PRAGMA integrity_check`: **ok**
- `PRAGMA foreign_key_check`: **0 problemas**
- Journal SQLite: **WAL**
- Arranque con base limpia, sin datos demo: **PASS**
- Producción bloquea credencial administrativa demo: **PASS**
- Carga opcional de datos demo separada: **PASS**

## Cobertura principal

PASS — health check servidor/base de datos  
PASS — datos públicos y privacidad  
PASS — panel privado bloqueado sin sesión  
PASS — login administrador válido/erróneo  
PASS — cookies HttpOnly/SameSite  
PASS — CSRF administrador y jugador  
PASS — SQL Injection básica mediante texto con comillas  
PASS — entrada XSS básica rechazada  
PASS — body excesivo bloqueado  
PASS — registro y login de jugadores  
PASS — claves débiles rechazadas  
PASS — duplicados rechazados  
PASS — edición de perfil propio  
PASS — inscripción anónima bloqueada  
PASS — control de cupos  
PASS — inscripción duplicada bloqueada  
PASS — lista de espera automática  
PASS — promoción sin sobrepasar capacidad  
PASS — cancelación propia e IDOR de cancelación ajena  
PASS — promoción automática tras liberar cupo  
PASS — plazo de cancelación  
PASS — registro de equipo y vínculos a perfiles  
PASS — validación cupos/integrantes del equipo  
PASS — historial de integrante vinculado  
PASS — integrante no cancela reserva del capitán  
PASS — finalización de pichanga  
PASS — actualización automática de goles/asistencias/asistencia  
PASS — no-show y confiabilidad  
PASS — publicación de resultado  
PASS — participante manipulado rechazado  
PASS — usuario normal bloqueado en API admin  
PASS — recuperación de clave con código temporal  
PASS — código erróneo y reutilización rechazados  
PASS — clave anterior invalidada  
PASS — backup manual  
PASS — auditoría  
PASS — reversión coherente al borrar resultado  
PASS — persistencia de sesión administrativa tras reinicio  
PASS — logout invalida sesión  
PASS — rate limiting básico

## UI automatizada

Se preparó una prueba Playwright para escritorio y móvil. En el entorno de ejecución de esta entrega, Chromium bloqueó la navegación a `127.0.0.1` con `net::ERR_BLOCKED_BY_ADMINISTRATOR`. Esta limitación pertenece al entorno de prueba, no es un error HTTP devuelto por la aplicación. Por integridad del reporte, esta prueba no se marca como PASS.

Se compensó con pruebas API de extremo a extremo y verificaciones estáticas de IDs, scripts, media queries, sintaxis y referencias DOM. Antes del despliegue público se recomienda ejecutar la prueba visual/manual desde un equipo sin esa restricción.
