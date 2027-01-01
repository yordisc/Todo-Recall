# ToDo Recall — Hilfe-Leitfaden

Sprachen: [English](./en.md) | [Español](./es.md) | [Português](./pt.md) | **Deutsch** | [中文](./zh.md) | [Русский](./ru.md) | [हिन्दी](./hi.md)

## Erste Schritte & verschlüsselter Tresor
- **Erster Start:** Lege ein Master-Passwort (mindestens **8 Zeichen**) fest, um deinen lokal verschlüsselten Tresor einzurichten.
- **Automatische Sperre:** Stelle unter **Optionen** ein, nach wie vielen Minuten Inaktivität (1–1440, Standard 15) der Tresor automatisch gesperrt wird.
- **Manuelle Sperre:** Klicke in den **Optionen** auf **Sperren**, um den Schlüssel sofort aus dem Sitzungsspeicher zu löschen.
- **Wichtige Sicherheitshinweise:** Wenn du dein Master-Passwort vergisst, können verschlüsselte Daten **nicht wiederhergestellt** werden. Lokale Verschlüsselung schützt nicht vor Malware, solange die Erweiterung entsperrt ist.

## Aufgaben erstellen & bearbeiten
Klicke auf **+** (`Ctrl+N`), um eine Aufgabe anzulegen:
- **Titel & Beschreibung:** Pflichtfelder zur Beschreibung der Aufgabe oder Notiz.
- **Aufgabenfarbe:** Hebt die Aufgabe in der Hauptliste farblich hervor.
- **URL hinzufügen:** Hängt eine Webadresse (`http://` oder `https://`) an. Nutze **URL des aktiven Tabs abrufen**, um die aktuelle Adresse zu übernehmen, oder den Papierkorb-Button zum Leeren. Lesezeichen-Vorschläge sind optional mit der Berechtigung `bookmarks`.
- **Passwort hinzufügen:** Verlangt ein zusätzliches Passwort zum Anzeigen, Bearbeiten oder Löschen der Aufgabe.

## Timer, Alarme & Pomodoro
Aktiviere **Timer hinzufügen**, um Erinnerungen zu planen. Nur Aufgaben im **Hauptmenü** lösen Alarme aus (archivierte oder gelöschte Aufgaben nicht):
- **Einzel-Timer:** Wird einmalig zum gewählten Datum und zur Uhrzeit ausgelöst.
- **Täglicher Timer:** Wiederholt sich täglich zur gewählten Uhrzeit.
- **Pomodoro:** Im **Täglichen Timer** wählbar; wiederholt sich alle angegebenen Minuten als Fokus-Timer.
- **Selbstzerstörung:** Löscht die Aufgabe automatisch nach dem Auslösen des Alarms.
- **Schlummern (Snooze):** Benachrichtigungen bieten eine **10-Minuten-Schlummerfunktion**, sofern vom Browser unterstützt.

## Automatisierte Tab-Aktionen
Unter **Aktion auswählen** legst du das Verhalten bei Alarm fest:
- **Keine:** Zeigt nur die Benachrichtigung an.
- **Link öffnen:** Öffnet die angehängte URL in einem Tab.
- **Tab schließen:** Schließt Tabs mit passender URL. Ein `*` am Ende schließt passende Präfixe; ohne URL werden offene Tabs geschlossen.

## Schnellaufgabe aus aktivem Tab
Klicke im Hauptmenü auf **📎** oder drücke `Ctrl+Shift+Y` (`Command+Shift+Y` unter macOS), um eine Aufgabe mit Titel und URL des aktiven Tabs vorzubefüllen.

## Ansichten, Profile & Darstellung
- **Suche (`Ctrl+Space`):** Filtert Aufgaben nach Titel oder Beschreibung. Mit `Esc` schließen.
- **Archiv (`Ctrl+A`) / Papierkorb (`Ctrl+R`):** Erledigte Aufgaben ablegen oder gelöschte wiederherstellen bzw. endgültig entfernen.
- **Vollbild-Tab:** Klicke auf den Titel **Hauptmenü**, um ToDo Recall in einem größeren Tab zu öffnen.
- **Dunkelmodus & Menüfarbe:** In den **Optionen** anpassbar.
- **Benutzerprofile:** Lokale Konten und Statistiken unter **Optionen → Profil**.

## Import & Export (CSV)
- **CSV importieren:** Aufgaben aus einer validierten CSV-Datei laden.
- **CSV exportieren:** Aufgaben als CSV speichern. **Warnung:** Exportierte CSV-Dateien sind **unverschlüsselt** – sicher aufbewahren oder löschen.

## Tastaturkürzel
| Kürzel | Aktion |
| --- | --- |
| `Ctrl+N` | Neue Aufgabe |
| `Ctrl+Space` | Suche ein-/ausblenden |
| `Ctrl+A` | Archiv öffnen |
| `Ctrl+R` | Papierkorb öffnen |
| `Ctrl+S` | Optionen öffnen |
| `Ctrl+Shift+Y` / `Command+Shift+Y` | Schnellaufgabe aus aktivem Tab |
| `Pfeiltasten` | Navigation zwischen Elementen und Aufgaben |
| `Enter` / `Leertaste` | Fokussierte Aufgabe öffnen |
| `Esc` | Suche schließen oder zurück zum Hauptmenü |

## Fehlerbehebung & Datenschutz
- **Alarm nicht ausgelöst?** Prüfe, ob die Aufgabe im Hauptmenü liegt, eine zukünftige Zeit hat und Browser-Benachrichtigungen erlaubt sind.
- **Gesperrter Tresor:** Bei gesperrtem Tresor zeigen Benachrichtigungen einen allgemeinen Text ohne sensible Aufgabentitel.
- **Datenschutzrichtlinie:** [PRIVACY.md](../PRIVACY.md)
- **Repository & Issues:** [yordisc/Todo-Recall](https://github.com/yordisc/Todo-Recall)
