# Changelog

Todos los cambios relevantes de **ToDo Recall** se documentan en este archivo.  
El plan de trabajo paso a paso se mantiene por separado en [ROADMAP.md](ROADMAP.md).

## [1.0.4] — 2027-01-02

Correcciones de bóveda bloqueada en segundo plano y donativos voluntarios vía QR de Binance Pay (sin anuncios).

### Corregido
- **Protección contra lecturas cifradas con bóveda bloqueada (`9dcd1f0`):**
  - `js/model/background/background.js`: `storage.onChanged` comprueba `isVaultUnlocked() || await restoreSessionKey()` antes de procesar `changes.users` o `changes.tasks` y captura carreras `Vault is locked` sin generar rechazos no manejados.
  - `js/model/background/alarm.js`: `removeOldAlarms` retorna temprano si no hay tareas precargadas y la bóveda está bloqueada; `handleAlarm`, `setupAlarms` y `removeOldAlarms` ignoran carreras `Vault is locked`.
  - `js/model/storage/storagetask.js`: `fetchTasks()` devuelve `[]` silenciosamente ante errores `Vault is locked` sin ensuciar la consola, manteniendo intacto el bloqueo *fail-closed* de `StorageWrapper`.

### Añadido y mejorado
- **Donativos voluntarios con QR de Binance Pay (`c6dee60`, sin anuncios ni rastreadores):**
  - Descartado por completo el plan de anuncios/AdSense; la CSP mantiene `connect-src 'none'`.
  - Página local offline `donate.html` (`css/donate.css`, `js/controller/donate.js` y `src/donate-binance-qr.png` para **`yordisc`**) con botón para copiar el usuario, Política de Privacidad y guías `help/`.
  - Página pública en GitHub Pages: https://yordisc.github.io/Todo-Recall/donate.html (`docs/donate.html` + `docs/assets/donate-binance-qr.png`).
  - `runtime.onInstalled` (`reason === 'install'`) abre automáticamente la página local `donate.html` con el QR, enlace a privacidad y ayuda.
  - Enlaces localizados en los 7 idiomas (`donateLabel`, `donateTitle`) en **Menú Principal**, **Opciones**, **Perfil de Usuario** y pantallas de bóveda.
- **Empaquetado y pruebas:** `scripts/build-zip.mjs` empaqueta `70` archivos verificados (incluyendo `donate.html` y `src/donate-binance-qr.png`). Nuevas suites `tests/step14-vault-locked-background.test.js` y `tests/step15-binance-donations.test.js` (**75/75 pruebas en verde**).

---

## [1.0.3] — 2027-01-01

Correcciones de arranque limpio, tareas iniciales automáticas y apertura de política de privacidad al instalar.

### Corregido y mejorado
- **Arranque limpio sin avisos/errores sin usuario activo:**
  - `js/controller/color.js`: `updateAllMenusColor()` acepta `{ persist = true }` y omite el guardado silenciosamente cuando `!persist` o `!currentUser`; `initializeMenuColor()` pasa `{ persist: false }`, eliminando `No user is currently logged in, menu color will not be saved.`
  - `js/view/showmenu.js` y `js/controller/userprofile.js`: `showMenu()` omite `buttonUserProfile()` en `registerUserMenu` y `loginUserMenu`, y `createProfileUserButtons()` retorna en silencio si no hay usuario activo o contenedor, eliminando `No active user found.`
- **Tareas iniciales automáticas para el primer usuario:** `js/controller/csv.js` (`seedDefaultTasksFromCsv()`) importa automáticamente las 4 tareas de `Import me.csv` cuando se registra el primer usuario (`userManager.users.length === 0` en `js/controller/crud/cruduser.js`, con importación perezosa para evitar ciclos) y marca `defaultCsvSeeded = true` cifrado. `scripts/build-zip.mjs` incluye `Import me.csv` en los paquetes (`66` archivos).
- **Política de privacidad al instalar:** `js/model/background/background.js` abre automáticamente `https://yordisc.github.io/Todo-Recall/` en `runtime.onInstalled` únicamente cuando `details.reason === 'install'` (sin afectar actualizaciones ni recargas y sin pedir permisos extra).
- **Pruebas:** añadidas suites `tests/step11-boot-no-user-errors.test.js`, `tests/step12-first-user-csv-seed.test.js` y `tests/step13-privacy-on-install.test.js` (**67/67 pruebas en verde**).

---

## [1.0.2] — 2027-01-01

Mejoras de usabilidad, ayuda multilingüe y publicación oficial de la política de privacidad.

### Añadido y mejorado
- **Ayuda contextual en los 7 idiomas:** añadidos tooltips (`title` / `aria-label` vía `translate-title`) y ayudas en línea (`.help-hint`) en casillas de nueva/edición de tareas, controles de opciones y botones de acción (`de`, `en`, `es`, `hi`, `pt`, `ru`, `zh`), con 50 claves nuevas y paridad completa entre idiomas (`185` claves totales).
- **Motor i18n mejorado (`js/controller/lang.js`):** soporte para `translate-title`, traducción del nodo raíz, placeholders de bóveda, `replaceChildren()` sin `innerHTML`, ruta `./locales/<idioma>.json` y protección al traducir sin usuario activo.
- **Guías de ayuda en `help/` + enlace dinámico:** creadas las guías completas en los 7 idiomas (`help/{en,es,pt,de,zh,ru,hi}.md`) con enlaces cruzados entre sí, atajos, bóveda, Pomodoro, CSV y privacidad. Añadido enlace en **Opciones** y pantallas de bóveda que abre automáticamente la guía en el idioma activo (con fallback a `en.md`).
- **Política de privacidad publicada en GitHub Pages:** disponible en https://yordisc.github.io/Todo-Recall/ y https://yordisc.github.io/Todo-Recall/privacy-policy.html desde `main` (`/docs`).
- **Pruebas:** añadidas suites `tests/step9-contextual-help-i18n.test.js` y `tests/step10-help-docs-and-links.test.js` (**58/58 pruebas en verde**).

---

## [1.0.1] — 2027-01-01

Ajuste de empaquetado y compatibilidad multiplataforma (Chrome y Edge por defecto, más Firefox MV3).

### Corregido y mejorado
- **Empaquetado plano para tiendas y carga descomprimida:** `scripts/build-zip.mjs` ahora genera ZIPs con compresión `ZIP_DEFLATED`, **sin entradas de directorio vacías** y con **`manifest.json` garantizado como primera entrada en la raíz**, además de las carpetas listas para cargar descomprimidas (`dist/unpacked/` para Chrome/Edge y `dist/unpacked-firefox/` para Firefox).
- **Chrome y Edge como predeterminados:** `manifest.json` raíz y `manifest/chrome/manifest.json` mantienen MV3 con `background.service_worker` (sin `background.scripts`, que la tienda de Edge rechaza).
- **Firefox MV3 `v1.0.1`:** `manifest/firefox/manifest.json` actualizado desde MV2 `v0.1.0` a MV3 (`background.scripts` con `type: "module"`, permisos mínimos, `bookmarks` opcional, CSP endurecida, `commands` y `browser_specific_settings.gecko` con `strict_min_version: "115.0"`).
- **Notificaciones multiplataforma:** fallback automático sin `buttons` en `js/model/background/notification.js` para navegadores que no soportan botones en notificaciones.
- **Scripts de build:** añadidos `npm run build:firefox` y `npm run build:all` junto a `npm run build:zip`.
- **Documentación de instalación:** aclarado en `VERIFICATION.md` que en Chrome/Edge debe cargarse la carpeta descomprimida que contiene directamente `manifest.json` (`dist/unpacked/`), no el `.zip` ni la carpeta envolvente del *Source code* de GitHub.

---

## [1.0.0] — 2027-01-01

Versión refactorizada, segura y lista para preparación y envío a Chrome Web Store (sin anuncios).

### Seguridad
- **Cifrado de dos niveles (Web Crypto):** clave de datos aleatoria AES-GCM-256 envuelta por una clave derivada de la contraseña maestra con PBKDF2-SHA-256 (`600.000` iteraciones mínimas, sal aleatoria de 16 bytes), envolvente versionada e IV nuevo en cada guardado (`js/model/storage/encrypt/encrypt.js`).
- **Sesión en memoria y bloqueo automático:** la clave desbloqueada solo vive en `chrome.storage.session`, con bloqueo manual y bloqueo automático configurable por inactividad (`15 min` por defecto, `js/model/storage/encrypt/session.js`).
- **Storage fail-closed:** `StorageWrapper` usa `ensureInitializedEncryption()` y rechaza lecturas/escrituras cifradas con la bóveda bloqueada sin caer nunca a texto plano.
- **Sin copias ni contraseñas en claro:** eliminados `syncToLocalStorage()`/`syncToChromeStorage()`, el usuario/contraseña `default` y el almacenamiento/comparación en texto plano en `UserData`, `TaskData`, `StorageUser`, `password.js`, `validateuser.js`, `cruduser.js` y `crudtask.js`. Ahora se usan hashes PBKDF2 con sal y verificación en tiempo constante.
- **Migración verificada desde v0.1.0:** `migrateLegacyData()` re-cifra, verifica el round-trip y solo entonces borra `encryptionKey` y las copias heredadas de `localStorage` (con rollback ante fallos).
- **Respaldo cifrado independiente:** `backup.js` exporta/importa JSON cifrado con una contraseña propia distinta de la maestra.
- **Alarmas con bóveda bloqueada:** guarda únicamente `{ id, when }` sin cifrar, muestra una notificación genérica (*“Tienes un recordatorio”*) y encola `openLink`/`closeTab` hasta el desbloqueo.
- **Sanitización DOM y logs:** `innerHTML` reemplazado por `createElement`/`textContent`/`replaceChildren` en `display.js`, `crudtask.js` (validación `http:`/`https:` y `rel="noopener noreferrer"`) y `userprofile.js`; eliminados los `console.log`/`console.warn` con datos descifrados, tareas, contraseñas o CSV.
- **Permisos mínimos y CSP endurecida:** eliminados `host_permissions`, `content_scripts`, `scripting`, `activeTab` y la inyección de color en pestañas; `bookmarks` movido a `optional_permissions` bajo demanda en `autobookmark.js`; CSP `default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'; img-src 'self'; connect-src 'none';`.

### Correcciones
- `destroyTask()` recarga todas las listas (`loadTasks()`) antes de borrar para no vaciar archivadas ni papelera.
- `background.js` importa `userManager`, escucha `changes.users`, intercepta la alarma `__vault_auto_lock__` y corrige referencias TDZ a `browser`.
- `alarm.js` evita reiniciar temporizadores/Pomodoro sin cambios, descarta fechas únicas pasadas y retorna temprano si no hay usuario activo.
- `closeTabsByUrlPattern()` escapa caracteres especiales de RegExp antes de expandir `*`.
- `password.js` corrige `getTasks('trashed')` → `getTasks('trash')` y `trashTask()` ahora asigna `currentTaskId`/`currentAction`.
- Rota la dependencia circular `init.js` ↔ `storageuser.js` ↔ `userdata.js`.
- `extOrWeb.js` evita `ReferenceError` cuando `chrome` no está definido.

### Añadido y mejoras
- **CSV seguro y robusto:** `papaparse` (`5.7.2`) empaquetado localmente en `js/vendor/`, `await` secuencial en `addTask`, validación de tamaño/filas/columnas/URLs, neutralización de fórmulas (`=`, `+`, `-`, `@`) y advertencia de exportación sin cifrar.
- **Flujo de bóveda y avisos de seguridad:** pantallas `vaultSetupMenu` y `vaultUnlockMenu`, control de tiempo de auto-bloqueo, botón **Bloquear** y nota visible de límites de seguridad.
- **UX (Paso 8):** popup ampliado a `360 px`, modo oscuro (`prefers-color-scheme: dark` + interruptor `themeMode`), creación rápida desde la pestaña actual (botón y atajo `Ctrl+Shift+Y` / `Command+Shift+Y`) y botón **Posponer 10 min** (*snooze*) en las notificaciones.
- **Empaquetado y documentación:** `npm run build:zip` (`scripts/build-zip.mjs` → `dist/todo-recall-v1.0.0.zip`, 88 KB), política de privacidad bilingüe ([PRIVACY.md](PRIVACY.md), `docs/privacy-policy.html`), ficha de Chrome Web Store (`docs/store-listing.md`), checklist manual ([VERIFICATION.md](VERIFICATION.md)) y suite de **50/50 pruebas** en Vitest.

---

## [0.1.0] — 2024-12-09

Versión inicial (proyecto final CS50x), archivada en la rama `release/v0.1.0` y el tag `v0.1.0`.  
Documentación completa y lista de fallos conocidos: [docs/releases/v0.1.0.md](docs/releases/v0.1.0.md).
