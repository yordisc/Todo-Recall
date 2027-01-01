# ToDo Recall — Guía de Ayuda

Idiomas: [English](./en.md) | **Español** | [Português](./pt.md) | [Deutsch](./de.md) | [中文](./zh.md) | [Русский](./ru.md) | [हिन्दी](./hi.md)

## Primeros pasos y bóveda cifrada
- **Primer inicio:** Crea una contraseña maestra (mínimo **8 caracteres**) para inicializar tu bóveda local cifrada.
- **Bloqueo automático:** En **Opciones**, configura cuántos minutos de inactividad (1–1440, por defecto 15) deben pasar antes de bloquear la bóveda automáticamente.
- **Bloqueo manual:** Pulsa **Bloquear** en **Opciones** para borrar de inmediato la clave de descifrado de la memoria de sesión.
- **Límites de seguridad importantes:** Si olvidas tu contraseña maestra, los datos cifrados **no se pueden recuperar**. El cifrado local protege los datos en reposo, pero no frente a malware mientras la extensión está desbloqueada.

## Crear y editar tareas
Pulsa **+** (`Ctrl+N`) para abrir el formulario de tareas:
- **Título y descripción:** Campos obligatorios para identificar la tarea o nota.
- **Color de la tarea:** Resalta la tarea con un color en la lista principal.
- **Añadir URL:** Adjunta una dirección web (`http://` o `https://`). Usa **Obtener URL de la Pestaña Activa** para copiar el enlace actual o el botón de papelera para borrarlo. Las sugerencias de marcadores son opcionales si concedes el permiso `bookmarks`.
- **Añadir Contraseña:** Solicita una contraseña adicional para ver, editar o enviar a la papelera esa tarea.

## Temporizadores, alarmas y Pomodoro
Activa **Añadir Temporizador** para programar recordatorios. Solo las tareas en el **Menú Principal** activan alarmas (las archivadas o en papelera no suenan):
- **Temporizador Único:** Se dispara una sola vez en la fecha y hora elegidas.
- **Temporizador Diario:** Se repite cada día a la hora configurada.
- **Pomodoro:** Dentro de **Temporizador Diario**, se repite cada cierta cantidad de minutos como temporizador de enfoque.
- **Auto-destrucción:** Elimina automáticamente la tarea tras ejecutarse su alarma.
- **Posponer (Snooze):** Las notificaciones permiten posponer **10 minutos** cuando el navegador lo soporta.

## Acciones automatizadas sobre pestañas
Con **Seleccionar Acción**, define qué ocurrirá al sonar la alarma:
- **Ninguna:** Solo muestra la notificación.
- **Abrir Enlace:** Abre la URL adjunta en una pestaña del navegador.
- **Cerrar Pestaña:** Cierra las pestañas que coincidan con la URL. Añade `*` al final para coincidir por prefijo, o deja la URL vacía para cerrar pestañas abiertas.

## Tarea rápida desde la pestaña activa
Pulsa el botón **📎** en el Menú Principal o usa `Ctrl+Shift+Y` (`Command+Shift+Y` en macOS) para crear una tarea precargada con el título y la URL de la pestaña activa.

## Vistas, perfiles y apariencia
- **Buscar (`Ctrl+Espacio`):** Filtra tareas por título o descripción. Pulsa `Esc` para cerrar la búsqueda.
- **Archivadas (`Ctrl+A`) / Papelera (`Ctrl+R`):** Guarda tareas completadas o restaura/elimina definitivamente las borradas.
- **Vista a pantalla completa:** Haz clic en el título **Menú Principal** para abrir ToDo Recall en una pestaña más amplia.
- **Modo oscuro y color del menú:** Personaliza la apariencia en **Opciones**.
- **Perfiles de usuario:** Gestiona varias cuentas locales y consulta estadísticas en **Opciones → Usuario**.

## Importar y exportar (CSV)
- **Importar CSV:** Carga tareas desde un archivo CSV validado.
- **Exportar CSV:** Guarda tus tareas en un archivo CSV. **Advertencia:** El archivo CSV exportado **no está cifrado**; guárdalo o elimínalo de forma segura.

## Atajos de teclado
| Atajo | Acción |
| --- | --- |
| `Ctrl+N` | Nueva tarea |
| `Ctrl+Espacio` | Mostrar/ocultar búsqueda |
| `Ctrl+A` | Abrir Archivadas |
| `Ctrl+R` | Abrir Papelera |
| `Ctrl+S` | Abrir Opciones |
| `Ctrl+Shift+Y` / `Command+Shift+Y` | Tarea rápida desde la pestaña activa |
| `Flechas` | Navegar entre controles y tareas |
| `Enter` / `Espacio` | Abrir la tarea enfocada |
| `Esc` | Cerrar búsqueda o volver al Menú Principal |

## Solución de problemas y privacidad
- **¿No sonó la alarma?** Verifica que la tarea esté en el Menú Principal (no en Archivadas ni Papelera), tenga hora futura y las notificaciones del navegador estén permitidas.
- **Notificaciones con bóveda bloqueada:** Mientras la bóveda está bloqueada, los recordatorios muestran un texto genérico sin exponer títulos sensibles.
- **Política de privacidad:** [PRIVACY.md](../PRIVACY.md)
- **Repositorio e incidencias:** [yordisc/Todo-Recall](https://github.com/yordisc/Todo-Recall)
