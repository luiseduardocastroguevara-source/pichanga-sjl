# Pichanga SJL — guía de ejecución y producción

## Estado de esta entrega

Esta versión ya usa un backend real en Node.js y una base de datos relacional SQLite. No depende de arrays hardcodeados para las operaciones del sistema. La base de datos de producción se crea vacía en el primer inicio; los datos de demostración están separados en `examples/demo-data.json` y solo se cargan si se ejecuta expresamente `npm run demo:seed`.

## Requisitos

- Node.js 22.5 o superior (se recomienda Node 24 LTS/actual estable compatible).
- Un servidor/hosting que permita ejecutar Node.js de forma permanente y tenga almacenamiento persistente.
- HTTPS en producción, normalmente mediante el proxy/reverse proxy del proveedor.

No hay dependencias NPM externas para el servidor actual; se usa `node:sqlite` incluido en Node moderno.

## Ejecución local

Windows: doble clic en `INICIAR_WINDOWS.bat`.

macOS/Linux:

```bash
./INICIAR_MAC_LINUX.sh
```

Por defecto:

- Web: `http://127.0.0.1:4173`
- Panel privado: `http://127.0.0.1:4173/gestion-privada`
- Health check: `http://127.0.0.1:4173/api/health`

El iniciador inteligente evita el error `EADDRINUSE`: si ya existe una instancia de Pichanga SJL la reutiliza; si otro programa ocupa el puerto, busca otro entre 4173 y 4190.

## Credencial administrativa

La credencial incluida es únicamente para demostración local. **En `NODE_ENV=production` el servidor bloquea el inicio administrativo mientras el archivo siga marcado como demo.**

Antes de publicar ejecuta:

```bash
npm run admin:password -- edward "UNA-CONTRASEÑA-LARGA-Y-ÚNICA"
```

La contraseña no se almacena en texto plano; se guarda PBKDF2-SHA256 con salt e iteraciones altas.

## Variables de entorno

Copia `.env.example` a la configuración segura de tu proveedor. El servidor no carga `.env` automáticamente para evitar dependencias; configura las variables desde el panel del hosting, systemd, Docker o el proceso que uses.

Variables principales:

- `NODE_ENV=production`
- `HOST=0.0.0.0`
- `PORT`
- `TRUST_PROXY=1` solo si existe un reverse proxy de confianza.
- `SQLITE_FILE` si el proveedor exige una ruta persistente concreta.
- `ADMIN_FILE` si deseas guardar el hash administrativo fuera de la carpeta de la aplicación.
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_REDIRECT_URI=https://tu-dominio/auth/google/callback`

Nunca publiques el secreto de Google ni un `.env` en el frontend.

## Google Login

El flujo OAuth/OpenID está implementado en backend. Sin credenciales Google la opción falla de forma controlada y no rompe el registro por celular.

Para activarlo en el dominio real:

1. Crear un proyecto OAuth en Google Cloud.
2. Crear credenciales de aplicación web.
3. Configurar el origen/dominio permitido.
4. Registrar exactamente `https://tu-dominio/auth/google/callback`.
5. Guardar Client ID y Client Secret como variables privadas del servidor.
6. Definir `GOOGLE_REDIRECT_URI` con HTTPS.

El servidor usa `state` temporal para proteger el flujo y no almacena contraseñas de Google.

## Base de datos

La base está en `data/pichanga.sqlite` salvo que se defina `SQLITE_FILE`.

Incluye relaciones para jugadores, cuentas, temporadas, pichangas, equipos, integrantes, inscripciones, resultados, estadísticas por partido, notificaciones, auditoría y sesiones.

Comprobación manual:

```bash
npm run db:check
```

Esto ejecuta `PRAGMA integrity_check` y `PRAGMA foreign_key_check`.

### ¿SQLite o MySQL?

Para el volumen inicial del proyecto (una sola instancia de servidor y decenas/centenas de acciones diarias), SQLite con WAL es una solución válida y sencilla. Si el hosting económico elegido **solo soporta PHP/MySQL**, este backend Node.js no debe subirse sin adaptación: habrá que elegir un hosting con Node + disco persistente o migrar el adaptador de datos a MySQL.

Si en el futuro se ejecutan varias instancias del backend en paralelo o el tráfico aumenta de forma importante, conviene migrar a MySQL/PostgreSQL administrado. La estructura relacional actual facilita esa migración, pero no se debe prometer que es un cambio de un clic.

## Backups

Backup manual:

```bash
npm run backup
```

También existe el botón **Crear backup** en Configuración del panel. Los archivos quedan fuera de las carpetas públicas y con permisos restrictivos cuando el sistema operativo lo permite.

En producción programa el comando mediante cron/tarea del proveedor y conserva copias fuera del servidor principal. Un backup local no sustituye un backup externo.

## Seguridad aplicada

- Contraseñas PBKDF2-SHA256 + salt.
- Sesiones server-side; en cookies solo viaja un identificador aleatorio.
- Tokens de sesión almacenados hasheados en DB.
- Cookies HttpOnly, SameSite y Secure en producción.
- CSRF en operaciones autenticadas mutables.
- Autorización backend para cada ruta administrativa.
- Validación backend además de frontend.
- Consultas SQLite parametrizadas.
- Protección frente a IDOR en acciones de jugador.
- Límites de body y rate limiting básico.
- CSP, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy y HSTS en producción.
- Respuestas públicas sin hashes, teléfonos privados ni secretos.
- Auditoría de operaciones críticas.
- Códigos temporales de recuperación de acceso: hash, caducidad y un solo uso.
- Producción bloquea la credencial administrativa de demostración.

## Pruebas

```bash
npm run check
npm test
npm run db:check
```

La entrega final pasó 59 pruebas de integración/API, 19 controles estáticos y la comprobación de integridad de la base de datos.

La automatización visual con Chromium/Playwright también fue preparada, pero el entorno donde se generó esta entrega bloquea por política la navegación del navegador hacia localhost (`ERR_BLOCKED_BY_ADMINISTRATOR`). Por ello no se declara falsamente que esa prueba visual pasó aquí. El archivo opcional queda en `tests/ui-tests.py` para ejecutarlo en un entorno que permita navegación local.

## Datos de demostración

La producción no arranca con perfiles ficticios. Si quieres una base visual de prueba en una copia local, antes del primer inicio ejecuta:

```bash
npm run demo:seed
```

El script se niega a sobrescribir una base existente para evitar pérdida accidental de datos.

## Antes de abrir al público

1. Cambiar la contraseña administrativa.
2. Configurar HTTPS real y `NODE_ENV=production`.
3. Definir el dominio.
4. Configurar Google OAuth si se va a usar.
5. Configurar WhatsApp/Yape/Plin desde el panel.
6. Programar backups externos.
7. Ejecutar `npm test` y `npm run db:check` en el servidor final.
8. Hacer una prueba manual en Android, iPhone y escritorio con el dominio real.
