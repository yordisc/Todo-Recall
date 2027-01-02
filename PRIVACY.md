# Política de Privacidad · Privacy Policy — ToDo Recall

**Última actualización / Last updated:** 1 de enero de 2027  
**Responsable / Developer:** Yordis E. Cujar M.  
**Versión cubierta / Covered version:** 1.0.4 (sin anuncios ni servidores externos)

---

## Español

### 1. Qué datos trata ToDo Recall
ToDo Recall es una extensión de navegador diseñada para funcionar de forma **local y privada**. Permite guardar tareas, recordatorios, temporizadores Pomodoro y acciones sobre pestañas (abrir enlace o cerrar pestaña).

### 2. Dónde se almacenan tus datos
- Todos los datos de tareas, descripciones, URLs, perfiles y ajustes se almacenan **exclusivamente en tu navegador** (`chrome.storage.local`).
- El contenido sensible (`tasks`, `archivedTasks`, `trashTasks` y `users`) se cifra localmente con **AES-GCM de 256 bits** usando una clave aleatoria protegida por una contraseña maestra derivada con **PBKDF2-SHA-256** (600.000 iteraciones y sal aleatoria).
- La clave desbloqueada solo permanece en memoria temporal (`chrome.storage.session`) y se borra al bloquear manualmente, al vencer el tiempo de inactividad configurado o al cerrar el navegador.
- Fuera del cifrado solo permanecen metadatos mínimos necesarios para el funcionamiento básico: idioma, color del menú, tiempo de auto-bloqueo, parámetros públicos de derivación de clave (sal, iteraciones, clave cifrada e IV) y el calendario mínimo de alarmas (`{ id, when }`).

### 3. Qué NO hace la versión 1.0.0
- **No** envía tus tareas, URLs, marcadores, contraseñas ni historial a servidores propios ni de terceros.
- **No** incluye analíticas, rastreadores, cookies de terceros ni anuncios.
- **No** carga scripts ni librerías remotas.
- **No** inyecta código en los sitios web que visitas.

### 4. Permisos utilizados
- **`storage`**: guardar tus datos cifrados y preferencias localmente.
- **`alarms`**: programar recordatorios, temporizadores Pomodoro y el bloqueo automático por inactividad.
- **`notifications`**: mostrar avisos de recordatorio (cuando la bóveda está bloqueada, el aviso es genérico: *“Tienes un recordatorio”*).
- **`tabs`**: abrir enlaces o cerrar pestañas únicamente cuando una alarma configurada por ti así lo indica.
- **`bookmarks` (permiso opcional)**: se solicita únicamente cuando interactúas con el campo de URL para sugerir marcadores localmente. Nunca se suben ni se comparten.

### 5. Límites de seguridad y responsabilidad
- Si olvidas tu contraseña maestra, **no existe recuperación posible** porque ni el desarrollador ni ningún servidor la conocen.
- El cifrado local no protege frente a malware o acceso físico a un equipo comprometido mientras la extensión está desbloqueada.
- Si decides exportar un **CSV**, el archivo se guarda **sin cifrar** en tu equipo (la extensión muestra una advertencia previa).

### 6. Donaciones voluntarias y cambios futuros
ToDo Recall **no** muestra anuncios ni incluye redes publicitarias. Solo ofrece enlaces opcionales para donativos voluntarios vía Binance Pay (`https://yordisc.github.io/Todo-Recall/donate.html`), sin enviar datos personales ni realizar seguimiento. Cualquier cambio futuro de privacidad se reflejará aquí antes de publicar la actualización.

### 7. Contacto
Para dudas sobre privacidad, abre un *issue* en [github.com/yordisc/Todo-Recall](https://github.com/yordisc/Todo-Recall).

---

## English

### 1. Data handled by ToDo Recall
ToDo Recall is a browser extension built to operate **locally and privately**. It stores tasks, reminders, Pomodoro timers, and user-configured tab actions (open link or close tab).

### 2. Where your data lives
- All tasks, descriptions, URLs, profiles, and settings remain **solely inside your browser** (`chrome.storage.local`).
- Sensitive records (`tasks`, `archivedTasks`, `trashTasks`, and `users`) are encrypted locally with **AES-GCM 256-bit** using a random data key wrapped by a master password derived via **PBKDF2-SHA-256** (600,000 iterations and random salt).
- The unlocked key stays only in temporary session memory (`chrome.storage.session`) and is cleared on manual lock, auto-lock inactivity timeout, or browser restart.
- Only minimal non-sensitive metadata remains unencrypted: language, theme color, auto-lock timeout, public key-wrapping parameters (salt, iterations, wrapped key, IV), and minimal alarm schedules (`{ id, when }`).

### 3. What version 1.0.0 does NOT do
- Does **not** transmit tasks, URLs, bookmarks, passwords, or browsing history to any server.
- Does **not** contain analytics, trackers, third-party cookies, or ads.
- Does **not** load remote scripts or libraries.
- Does **not** inject code into visited web pages.

### 4. Permissions
- **`storage`**: store encrypted data and local preferences.
- **`alarms`**: schedule reminders, Pomodoro timers, and inactivity auto-lock.
- **`notifications`**: display reminder alerts (while locked, alerts show a generic message).
- **`tabs`**: open links or close tabs only when triggered by a reminder you configured.
- **`bookmarks` (optional)**: requested only when you interact with the URL field to suggest local bookmarks. Never uploaded or shared.

### 5. Security limitations
- If you forget your master password, **data cannot be recovered**.
- Local encryption cannot protect against malware on a compromised device while the extension is unlocked.
- Exporting to **CSV** writes an **unencrypted** file to your device (with an explicit confirmation warning beforehand).

### 6. Voluntary donations and future changes
ToDo Recall shows **no** ads and includes **no** ad networks. It only offers optional links for voluntary Binance Pay donations (`https://yordisc.github.io/Todo-Recall/donate.html`), with no personal data transmission or tracking. Any future privacy change will be documented here prior to release.

### 7. Contact
For privacy questions, open an issue at [github.com/yordisc/Todo-Recall](https://github.com/yordisc/Todo-Recall).
