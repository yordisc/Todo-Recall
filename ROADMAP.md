# Roadmap · ToDo Recall v1.0+

Plan de acción basado en `plan-todo-recall.md`, separado de `readme.md` / `readme_es.md` para seguimiento continuo del desarrollo.

- **Versión original archivada:** `v0.1.0` — commit `12c2936`, rama `release/v0.1.0`, tag `v0.1.0`, paquete `todo-recall-v0.1.0.zip` en GitHub Releases y documentación en [`docs/releases/v0.1.0.md`](docs/releases/v0.1.0.md).
- **Versión actual:** `v1.0.3` — integrada en `main`, tag `v1.0.3` (paquetes Chrome/Edge y Firefox), arranque limpio, carga automática de `Import me.csv` para el primer usuario y apertura de política de privacidad al instalar. Resumen completo en [`CHANGELOG.md`](CHANGELOG.md).

## Decisiones resueltas
- [x] Soporte multiplataforma: `manifest.json` raíz (predeterminado) es MV3 para **Google Chrome y Microsoft Edge** (`service_worker`, `npm run build:zip`), y `manifest/firefox/manifest.json` quedó actualizado a MV3 `v1.0.0` (`scripts` + `browser_specific_settings.gecko`, `npm run build:firefox`). `npm run build:all` genera ambos paquetes.

---

## Paso 0 · Preparación del entorno remoto y pruebas base
- [x] Crear rama `feat/v1-improved` desde `main` (`12c2936`).
- [x] Añadir `.gitignore`, `package.json` con versiones exactas (`vitest`, `papaparse`), `package-lock.json` y `vitest.config.js`.
- [x] Crear este `ROADMAP.md` para seguimiento en el repositorio remoto.
- [x] Verificar ejecución base de `npm test`.
- [x] Subir rama `feat/v1-improved` a GitHub.

## Paso 1 · Correcciones críticas de datos y alarmas
- [x] `js/model/background/destroytask.js`: llamar `await taskManager.loadTasks()` antes de `deleteTask(task.id)`.
- [x] `js/model/background/background.js`: importar `userManager` y escuchar `changes.users` en lugar de `changes.currentUser`.
- [x] `js/model/background/alarm.js`:
  - [x] Retornar temprano si no hay `currentUser` en `setupAlarms()`.
  - [x] Usar `chrome.alarms.get` para no reiniciar temporizadores/Pomodoro en cada guardado.
  - [x] No programar fechas únicas ya vencidas (`alarmTime <= Date.now()`).
- [x] `js/model/background/managertask.js`: escapar primero caracteres especiales de RegExp y después convertir `*` en `.*` en `closeTabsByUrlPattern()`.
- [x] `js/controller/password.js`: corregir `getTasks('trashed')` → `getTasks('trash')`.

## Paso 2 · Sanitización del DOM y limpieza de logs sensibles
- [x] Reemplazar `innerHTML` por `createElement` + `textContent` en `js/controller/display.js`, `js/controller/crud/crudtask.js` (validar esquema `http:`/`https:` en enlaces) y `js/controller/userprofile.js`.
- [x] Eliminar `console.log`/`console.warn` con datos descifrados, tareas o CSV en `encrypt.js`, `storagewrapper.js`, `csv.js` y `storagetask.js` (además de `password.js`, `cruduser.js`, `validateuser.js`, `alarm.js` y `managertask.js`).

## Paso 3 · CSV seguro y robusto
- [x] Sustituir parser/exportador manual en `js/controller/csv.js` por `papaparse` empaquetado localmente (`js/vendor/papaparse.min.js`).
- [x] Usar `await` en cada `taskManager.addTask(...)`.
- [x] Validar tamaño máximo, columnas permitidas y esquema de URL (`http`/`https`).
- [x] Neutralizar fórmulas en exportación (`=`, `+`, `-`, `@`) y avisar que el CSV no va cifrado.

## Paso 4 · Cifrado y sesión (contraseña maestra) — dividido en 4 partes

### Paso 4A · Núcleo criptográfico de dos niveles y limpieza de copias en claro
- [x] Eliminar `syncToLocalStorage()` / `syncToChromeStorage()` (y su llamada en `updateTask()`) en `js/model/storage/storagetask.js` y añadir limpieza de copias heredadas en `localStorage`.
- [x] Rediseñar `js/model/storage/encrypt/encrypt.js` con dos niveles de claves (clave de datos AES-GCM-256 aleatoria + clave derivada con PBKDF2-SHA-256 ≥ 600.000 iteraciones y sal por usuario).
- [x] Guardar parámetros versionados (`version`, `kdf`, `iterations`, `salt`, clave cifrada e IV) y usar un IV nuevo en cada guardado.
- [x] Soportar cambio de contraseña maestra re-cifrando únicamente la clave de datos.

### Paso 4B · Sesión en memoria, bloqueo automático y `StorageWrapper`
- [x] Mantener la clave desbloqueada únicamente en `chrome.storage.session` (memoria).
- [x] Implementar bloqueo manual y bloqueo automático configurable por inactividad (15 min por defecto).
- [x] Actualizar `js/model/storage/storagewrapper.js` para usar `ensureInitializedEncryption()` y rechazar lecturas/escrituras cifradas cuando la bóveda esté bloqueada (sin caer a texto plano).

### Paso 4C · Flujo de usuarios, eliminación de `default` y contraseñas de tareas
- [x] Eliminar usuario/contraseña `default` en `js/model/storage/storageuser.js` y dejar de guardar/comparar contraseñas en texto plano en `userdata.js` y `password.js` (y `taskdata.js`, `crudtask.js`, `cruduser.js`, `validateuser.js`, `userprofile.js`, `csv.js`).
- [x] Integrar flujo de creación/desbloqueo de bóveda y configuración de tiempo de bloqueo automático en la UI (`js/controller/vault.js`, `usermenu.js`, `taskmenu.js`, `showmenu.js`, `model/init.js`, `controller/init.js`).
- [x] Comunicar en la UI los límites de seguridad (pérdida de contraseña maestra = datos irrecuperables; no protege frente a malware con la extensión desbloqueada).

### Paso 4D · Migración verificada, respaldo cifrado y alarmas con bóveda bloqueada
- [x] Migración segura desde v0.1.0: re-cifrar, verificar lectura y solo entonces borrar `encryptionKey` y copias heredadas de `localStorage` (`js/model/storage/encrypt/migration.js`).
- [x] Exportación/importación de respaldo cifrado (JSON) con contraseña propia del respaldo (`js/model/storage/encrypt/backup.js`).
- [x] Alarmas con bóveda bloqueada: guardar solo `{ id, when }` sin cifrar, mostrar notificación genérica (“Tienes un recordatorio”) y encolar `openLink`/`closeTab` hasta el desbloqueo (`alarm.js`, `notification.js`, `vault.js`).

## Paso 5 · Permisos mínimos, CSP y limpieza de manifiestos
- [x] Eliminar `changeTabColorBeforeNotification()` y `getColorsFromCSS()` en `js/model/background/notification.js` (y su llamada en `alarm.js`).
- [x] En `manifest.json` y `manifest/chrome/manifest.json`: quitar `host_permissions`, `content_scripts`, `scripting` y `activeTab`; mantener `alarms`, `storage`, `notifications` y `tabs`; mover `bookmarks` a `optional_permissions`.
- [x] Pedir permiso `bookmarks` bajo demanda en `js/controller/autobookmark.js`.
- [x] Endurecer CSP (`default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'; img-src 'self'; connect-src 'none'`).
- [x] Actualizar descripción (sin mención a CS50x) y subir versión a `1.0.0`.
- [x] Mover estilos en línea a CSS (`js/view/taskmenu.js`, `js/controller/display.js`, `js/controller/autobookmark.js`).

## Paso 6 · Pruebas automatizadas y verificación
- [x] Pruebas con Vitest para cifrado, bloqueo, migración, CSV malicioso, alarmas, `destroyTask` y auditoría E2E de almacenamiento (`tests/step6-e2e-security-audit.test.js` — 46/46 pruebas en verde).
- [ ] Revisión manual en DevTools de Chrome siguiendo `VERIFICATION.md` (sin títulos, URLs ni contraseñas en claro en storage).

## Paso 7 · Empaquetado y publicación v1.0 (sin anuncios)
- [x] Script de build/ZIP que incluya solo los archivos de la extensión (`scripts/build-zip.mjs`, `npm run build:zip` → `dist/todo-recall-v1.0.0.zip`, 85 KB).
- [x] Publicar política de privacidad en GitHub Pages: https://yordisc.github.io/Todo-Recall/ (y https://yordisc.github.io/Todo-Recall/privacy-policy.html, desde `main` `/docs`).
- [ ] Preparar capturas y enviar ficha ES/EN + justificación de permisos (textos listos en `docs/store-listing.md`, `src/icon128.png` verificado 128×128).
- [ ] Registrar cuenta en Chrome Web Store (5 USD) y enviar v1.0.

## Paso 8 · Mejoras de producto (v1.0.x)
- [x] Popup más amplio (`360 px`) y modo oscuro (`prefers-color-scheme: dark` + toggle `themeMode` en Opciones).
- [x] Crear tarea desde la pestaña actual con un clic (`quickTabTaskBtn`) y atajo de teclado (`Ctrl+Shift+Y` / `Command+Shift+Y`).
- [x] Posponer alarma (*snooze* de 10 min) desde la notificación (`notifications.onButtonClicked`).

## Paso 9 · Donaciones voluntarias (sin anuncios)
- [x] Se descartan anuncios/AdSense para mantener privacidad total y cumplimiento estricto con MV3 (`connect-src 'none'`, sin scripts ni rastreadores).
- [x] Página local offline `donate.html` (con `css/donate.css`, `js/controller/donate.js` y QR de Binance Pay `src/donate-binance-qr.png` para `yordisc`) y página pública en GitHub Pages (`docs/donate.html` → https://yordisc.github.io/Todo-Recall/donate.html).
- [x] Apertura automática de `donate.html` (con enlace a política de privacidad y guías) al instalar la extensión (`details.reason === 'install'`).
- [x] Enlaces localizados en los 7 idiomas en Menú Principal, Opciones, Perfil de Usuario y pantallas de bóveda.
