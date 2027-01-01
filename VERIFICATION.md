# Checklist de verificación manual en Chrome DevTools (v1.0.0)

Antes de empaquetar y enviar la extensión a Chrome Web Store (Paso 7), realiza esta revisión rápida cargando la carpeta del repositorio en `chrome://extensions` con **Modo de desarrollador** activado.

## 1. Instalación y configuración inicial (Chrome, Edge y Firefox)
- **Google Chrome (`chrome://extensions`) y Microsoft Edge (`edge://extensions`):**
  - Activa **Modo de desarrollador**, pulsa **Cargar descomprimida** y selecciona la **carpeta que contiene directamente `manifest.json`** (por ejemplo `dist/unpacked/` tras ejecutar `npm run build:zip`, o la carpeta extraída de `todo-recall-v1.0.0.zip`).
  - **Importante:** no selecciones el archivo `.zip` ni una carpeta envolvente exterior (ej. `Todo-Recall-1.0.0/Todo-Recall-1.0.0/`) porque Chrome y Edge mostrarán *“Falta el archivo de manifiesto o no se puede leer”*.
- **Mozilla Firefox (`about:debugging#/runtime/this-firefox`):**
  - Ejecuta `npm run build:firefox` y carga `dist/unpacked-firefox/manifest.json` (o `dist/todo-recall-v1.0.0-firefox.zip`) como complemento temporal.
- [ ] Confirmar que no aparecen errores ni advertencias en la consola del service worker ni del popup.
- [ ] Confirmar que Chrome/Edge solo pide los permisos: `notifications`, `alarms`, `tabs` y `storage` (no debe pedir acceso a todos los sitios ni `bookmarks` al instalar).
- [ ] Comprobar que se abre **Configurar bóveda** con el aviso de límites de seguridad.
- [ ] Crear una contraseña maestra (≥ 8 caracteres) y registrar un perfil de usuario (comprobar que no existe ni permite crear `default`).

## 2. Auditoría de almacenamiento en DevTools
1. Crea una tarea activa con título, descripción, URL y contraseña; archiva otra y envía una tercera a la papelera.
2. Abre DevTools en el popup → **Application** → **Local Storage** y en el service worker ejecuta:
   ```js
   chrome.storage.local.get(null, console.log)
   ```
- [ ] `localStorage` no contiene claves `tasks`, `archivedTasks` ni `trashTasks`.
- [ ] `chrome.storage.local` no contiene `encryptionKey` ni `vaultDataKey`.
- [ ] `tasks`, `archivedTasks`, `trashTasks` y `users` empiezan por `ENC:` y no muestran ningún título, descripción, URL ni contraseña en claro.
- [ ] `alarmSchedule` solo contiene objetos `{ id, when }`.

## 3. Contraseña errónea, bloqueo y desbloqueo
- [ ] Pulsar **Bloquear** en Opciones y comprobar que aparece **Desbloquear bóveda**.
- [ ] Probar una contraseña maestra incorrecta: debe rechazar el acceso y mostrar error.
- [ ] Verificar que con la bóveda bloqueada, al dispararse una alarma aparece la notificación genérica `"Tienes un recordatorio"` y no se abre ninguna pestaña hasta desbloquear.
- [ ] Ajustar el tiempo de bloqueo automático (ej. 1 min), esperar sin interactuar y confirmar que se bloquea solo.

## 4. Alarmas, Pomodoro y CSV
- [ ] Crear un Pomodoro de 2 min, editar otra tarea y comprobar que el temporizador del Pomodoro no se reinicia.
- [ ] Crear una tarea con autodestrucción y verificar que al ejecutarse no borra tareas archivadas ni de la papelera.
- [ ] Importar `Import me.csv` y comprobar las 4 tareas.
- [ ] Importar un CSV con `title` = `<img src=x onerror=alert(1)>` y `url` = `javascript:alert(1)`: debe rechazar la URL y mostrar el texto literalmente sin ejecutar HTML.
- [ ] Exportar CSV: debe advertir que no va cifrado y anteponer `'` a celdas que empiecen por `=`, `+`, `-` o `@`.

## 5. Permiso opcional de marcadores y CSP
- [ ] En la consola del popup comprobar que no hay errores de violación de CSP.
- [ ] Al hacer clic en el campo URL por primera vez, Chrome debe solicitar el permiso opcional `bookmarks`.
- [ ] Confirmar que `js/vendor/papaparse.min.js` carga correctamente sin peticiones de red externas.
