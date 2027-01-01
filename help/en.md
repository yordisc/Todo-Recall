# ToDo Recall — Help Guide

Languages: **English** | [Español](./es.md) | [Português](./pt.md) | [Deutsch](./de.md) | [中文](./zh.md) | [Русский](./ru.md) | [हिन्दी](./hi.md)

## Getting Started & Encrypted Vault
- **First launch:** Create a master password (at least **8 characters**) to initialize your encrypted local vault.
- **Auto-lock:** In **Options**, set how many minutes of inactivity (1–1440, default 15) pass before the vault locks automatically.
- **Manual lock:** Click **Lock** in **Options** to clear the decryption key from session memory immediately.
- **Important security limits:** If you forget your master password, encrypted data **cannot be recovered**. Local encryption protects data at rest, not against malware while the extension is unlocked.

## Creating & Editing Tasks
Click **+** (`Ctrl+N`) to open the task form:
- **Title & Description:** Required fields describing the task or note.
- **Task Color:** Highlights the task row in the main list.
- **Add URL:** Attaches a web address (`http://` or `https://`). Use **Get URL from Active Tab** to copy the current tab's URL, or the trash button to clear it. Optional bookmark suggestions can be enabled when granting the `bookmarks` permission.
- **Add Password:** Adds an extra password prompt to view, edit, or move that specific task to the trash.

## Timers, Alarms & Pomodoro
Enable **Add Timer** to schedule reminders. Only tasks in the **Main Menu** trigger alarms (archived or trashed tasks do not):
- **Single Timer:** Fires once at the chosen date and time.
- **Daily Timer:** Repeats every day at the selected time.
- **Pomodoro:** Inside **Daily Timer**, repeats every set number of minutes as a focus timer.
- **Self destruction:** Automatically deletes the task after its alarm runs.
- **Snooze:** Active notifications offer a **10-minute snooze** action where supported by your browser.

## Automated Tab Actions
With **Select Action**, choose what happens when an alarm fires:
- **None:** Shows only the reminder notification.
- **Open Link:** Opens the attached URL in a browser tab.
- **Close Tab:** Closes tabs matching the attached URL. Add a `*` wildcard at the end to close matching URL prefixes, or leave the URL empty to close open tabs.

## Quick Task from Active Tab
Click the **📎** button in the Main Menu or press `Ctrl+Shift+Y` (`Command+Shift+Y` on macOS) to create a task pre-filled with the active tab's title and URL.

## Views, Profiles & Appearance
- **Search (`Ctrl+Space`):** Filter tasks by title or description. Press `Esc` to close search.
- **Archive (`Ctrl+A`) / Trash (`Ctrl+R`):** Store completed tasks or restore/permanently delete removed tasks.
- **Full-tab view:** Click the **Main Menu** title to open ToDo Recall in a larger browser tab.
- **Dark mode & Menu Color:** Customize appearance in **Options**.
- **User profiles:** Manage multiple local accounts and view task statistics from **Options → User**.

## Import & Export (CSV)
- **Import CSV:** Load tasks from a validated CSV file.
- **Export CSV:** Save tasks to a CSV file. **Warning:** Exported CSV files are **unencrypted** — store or delete them safely.

## Keyboard Shortcuts
| Shortcut | Action |
| --- | --- |
| `Ctrl+N` | New task |
| `Ctrl+Space` | Toggle search bar |
| `Ctrl+A` | Open Archive |
| `Ctrl+R` | Open Trash |
| `Ctrl+S` | Open Options |
| `Ctrl+Shift+Y` / `Command+Shift+Y` | Quick task from active tab |
| `Arrow keys` | Navigate controls and tasks |
| `Enter` / `Space` | Open focused task |
| `Esc` | Close search or return to Main Menu |

## Troubleshooting & Privacy
- **Alarm did not fire?** Check that the task is in the Main Menu (not Archive/Trash), has a future time, and browser notifications are allowed.
- **Locked vault notifications:** While locked, reminders show generic text without exposing sensitive task titles.
- **Privacy Policy:** [PRIVACY.md](../PRIVACY.md)
- **Repository & Issues:** [yordisc/Todo-Recall](https://github.com/yordisc/Todo-Recall)
