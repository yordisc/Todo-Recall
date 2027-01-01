# Ficha de Chrome Web Store — ToDo Recall v1.0.0

## Descripción en Español

**Resumen corto (≤ 132 caracteres):**  
Gestiona tareas, recordatorios, temporizadores Pomodoro y acciones de pestañas de forma privada con cifrado local.

**Descripción completa:**  
ToDo Recall te ayuda a organizar tus tareas y recordarlas en el momento exacto, manteniendo tus datos cifrados en tu propio navegador.

Funciones principales:
- **Tareas con recordatorio:** alarmas únicas, diarias o temporizadores Pomodoro.
- **Acciones automáticas de pestañas:** abre un enlace o cierra pestañas por patrón cuando suena un recordatorio.
- **Cifrado local de dos niveles:** tus tareas y perfiles se cifran con AES-GCM de 256 bits y una contraseña maestra derivada con PBKDF2-SHA-256 (600.000 iteraciones). La clave desbloqueada solo permanece en memoria de sesión y cuenta con bloqueo automático configurable (15 minutos por defecto).
- **Privacidad real:** sin servidores externos, sin rastreadores y sin anuncios en la versión 1.0.0. Si la bóveda está bloqueada, las notificaciones muestran solo un aviso genérico (*“Tienes un recordatorio”*).
- **7 idiomas incluidos:** español, inglés, portugués, ruso, alemán, chino e hindi.
- **Importación y exportación CSV segura** (usando Papa Parse local) con aviso cuando el archivo no va cifrado y neutralización de fórmulas.
- **Autocompletado de marcadores opcional:** solo solicita acceso a `bookmarks` si decides usarlo.

Nota importante: si olvidas tu contraseña maestra, tus datos cifrados no se pueden recuperar. El cifrado local no protege frente a malware mientras la extensión está desbloqueada.

---

## English Description

**Short summary (≤ 132 chars):**  
Manage tasks, reminders, Pomodoro timers, and tab actions privately with local AES-GCM encryption.

**Full description:**  
ToDo Recall helps you organize tasks and trigger timely reminders while keeping your data encrypted locally inside your browser.

Key features:
- **Task reminders:** one-time alarms, daily schedules, and Pomodoro timers.
- **Automated tab actions:** open a link or close tabs matching a URL pattern when an alarm fires.
- **Two-level local encryption:** tasks and user profiles are encrypted with 256-bit AES-GCM using a key derived from your master password via PBKDF2-SHA-256 (600,000 iterations). Unlocked keys live only in session memory with configurable auto-lock (15 min default).
- **Private by design:** no external servers, no trackers, and no ads in v1.0.0. While locked, notifications show a generic reminder message without revealing task content.
- **7 languages:** English, Spanish, Portuguese, Russian, German, Chinese, and Hindi.
- **Safe CSV import/export** powered by bundled Papa Parse with formula neutralization and unencrypted-export warning.
- **Optional bookmark autocomplete:** requests `bookmarks` only if you interact with the URL field.

Important note: forgotten master passwords cannot be recovered, and local encryption cannot protect against malware while the extension is unlocked.

---

## Justificación de permisos (para el formulario de Chrome Web Store)

| Permiso | Tipo | Justificación |
| --- | --- | --- |
| `storage` | Requerido | Guarda las tareas cifradas, perfiles cifrados, preferencias (idioma, tema, auto-bloqueo) y el índice mínimo de alarmas en `chrome.storage.local`, y mantiene la clave desbloqueada solo en memoria temporal (`chrome.storage.session`). |
| `alarms` | Requerido | Programa recordatorios puntuales, diarios, temporizadores Pomodoro y el bloqueo automático por inactividad. |
| `notifications` | Requerido | Muestra notificaciones del sistema cuando vence un recordatorio (o un aviso genérico si la bóveda está bloqueada). |
| `tabs` | Requerido | Permite abrir un enlace o cerrar pestañas que coincidan con un patrón de URL cuando una alarma configurada por el usuario se dispara. |
| `bookmarks` | Opcional | Solo se solicita bajo demanda cuando el usuario interactúa con el campo URL para sugerir marcadores localmente. Nunca se almacena ni se envía fuera del navegador. |

## Checklist de envío a Chrome Web Store
- [ ] Verificar icono de tienda (`128×128` PNG — usar `src/icon128.png` o exportar versión de mayor detalle si se desea).
- [ ] Preparar 2–5 capturas de pantalla (`1280×800` o `640×400`): pantalla de bóveda, menú principal, edición con Pomodoro/alarma, opciones y vista de tarea.
- [x] Publicar `docs/privacy-policy.html` en GitHub Pages: https://yordisc.github.io/Todo-Recall/ (también disponible en https://yordisc.github.io/Todo-Recall/privacy-policy.html).
- [ ] Registrar cuenta de desarrollador en Chrome Web Store (pago único de 5 USD).
- [ ] Ejecutar `npm run build:zip` y subir `dist/todo-recall-v1.0.0.zip`.
- [ ] Declarar en **Privacy practices** que la versión 1.0.0 no recopila ni transmite datos de usuario (Single purpose: *Gestión local y cifrada de tareas y recordatorios*).
