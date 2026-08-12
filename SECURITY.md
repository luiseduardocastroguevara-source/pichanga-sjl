# Seguridad — Pichanga SJL

## Modelo de acceso

- Público: pichangas publicadas, rankings, resultados y perfiles que el administrador marque como públicos.
- Jugador: su propia cuenta, perfil, historial, notificaciones e inscripciones.
- Administrador: panel privado y APIs administrativas.

Ocultar el enlace del panel no se usa como control de seguridad. Todas las rutas administrativas verifican una sesión de administrador en backend.

## Controles implementados

- PBKDF2-SHA256 con salt y 310000 iteraciones para nuevas claves.
- Sesiones aleatorias persistentes, guardadas como SHA-256 en SQLite.
- Cookies HttpOnly; SameSite Strict para administración y Lax para jugadores; Secure al activar producción.
- Token CSRF asociado a cada sesión para operaciones mutables.
- Consultas parametrizadas contra SQL Injection.
- Validación de longitudes, tipos, rangos y texto peligroso.
- CSP y headers de endurecimiento.
- Rate limit básico de login, recuperación, registro e inscripción.
- Protección de propiedad de recursos para evitar IDOR.
- Body máximo para evitar solicitudes excesivas.
- Errores públicos genéricos; detalles técnicos solo en logs del servidor.
- Auditoría de logins y cambios críticos.
- Google Client Secret solo en variables del backend.
- Recovery codes aleatorios, hasheados, con caducidad de 30 minutos y un uso.

## Operación segura

- No activar `TRUST_PROXY=1` salvo que el tráfico realmente pase por un proxy confiable que reescriba `X-Forwarded-For`.
- No publicar `data/`, `backups/`, `logs/`, `.env` ni `data/admin.json` como archivos estáticos.
- No guardar backups únicamente en el mismo servidor.
- Cambiar la credencial demo antes de producción; el backend bloquea su uso cuando `NODE_ENV=production`.
- Mantener Node.js y el sistema operativo actualizados.

## Límites conocidos

El rate limit actual es en memoria y está pensado para una sola instancia. Si el proyecto escala a múltiples instancias, debe trasladarse a un almacén compartido (por ejemplo Redis o un servicio equivalente). SQLite también está pensado aquí para una única instancia con disco persistente; una arquitectura horizontal requiere MySQL/PostgreSQL u otra base compartida.
