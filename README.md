# IT-Support-Ticket light

Einfaches Ticketsystem für den IT-Support. Ein Melder meldet ein Problem, der Servicedesk weist es einem Bearbeiter zu, der Bearbeiter löst es und der Melder bestätigt die Lösung.

Produktinkrement im Modul WEB I, HF Informatik gibb, Klasse 25a.
Gruppe: Olivier Jost, Timeo Liechti.

## Starten

Voraussetzung: Docker.

```bash
docker compose -f infra/docker-compose.yml up --build
```

Dann im Browser http://localhost:8080 öffnen. Beenden mit `Ctrl+C`.

Ohne Docker: `app/index.html` direkt im Browser öffnen.

Die Daten liegen im `localStorage` des Browsers. Beim ersten Start werden vier Beispiel-Tickets angelegt. Neu beginnen: in der Browser-Konsole `localStorage.clear()` eingeben und die Seite neu laden.

## Rollen

Oben rechts wird die Rolle gewählt. Einen Login gibt es nicht.

| Rolle | Sieht | Darf |
|---|---|---|
| Melder | eigene Tickets | Problem melden, Lösung bestätigen oder ablehnen |
| Servicedesk | Warteschlange mit neuen und wieder geöffneten Tickets | Priorität setzen, Bearbeiter zuweisen, einfache Fälle selbst lösen |
| Bearbeiter (Timeo oder Olivier) | nur eigene, zugewiesene Tickets | starten, lösen, an den Servicedesk zurückgeben, kommentieren |

Jede Rolle sieht nur die Buttons, die sie im aktuellen Status auslösen darf.

## Ablauf eines Tickets

```
Neu -> Zugewiesen -> In Bearbeitung -> Gelöst -> Geschlossen
                                          |
                                          +-> Wieder geöffnet -> Zugewiesen
```

| Wechsel | Rolle |
|---|---|
| Neu -> Zugewiesen, Wieder geöffnet -> Zugewiesen | Servicedesk |
| Neu -> Gelöst (einfacher Fall) | Servicedesk |
| Zugewiesen -> In Bearbeitung -> Gelöst | Bearbeiter |
| Zugewiesen oder In Bearbeitung -> Neu (zurückgeben) | Bearbeiter |
| Gelöst -> Geschlossen oder Wieder geöffnet | Melder |

Lösen und Zurückgeben gehen nur mit Kommentar. Jeder Schritt wird mit Zeit und Rolle im Verlauf des Tickets gespeichert.

## Aufbau

| Ordner | Inhalt |
|---|---|
| `app/` | `index.html`, `style.css`, `app.js` |
| `infra/` | `Dockerfile` (nginx), `docker-compose.yml` |
| `docs/` | User Stories, Wireframes und Style-Board |
| `tests/` | `test.js`: Tests der App-Logik |
| `.github/workflows/` | CI |

## Tests und CI

```bash
node tests/test.js
```

GitHub Actions prüft bei jedem Push und Pull Request die JavaScript-Syntax, führt die Tests aus, baut das Docker-Image und prüft, ob die Seite antwortet.

## Grenzen

- Die Rollenwahl ist ein Dropdown ohne Login. Alle Prüfungen laufen im Browser und lassen sich dort umgehen. Für den echten Einsatz bräuchte es einen Server mit Login, der die Rechte prüft.
- Die Daten bleiben im Browser und werden nicht zwischen Geräten geteilt.
- Benutzereingaben werden vor der Anzeige escaped, damit eingegebenes HTML nicht ausgeführt wird (Schutz vor XSS).

## Einsatz von KI

Wir haben Claude (Anthropic) als Werkzeug eingesetzt, für Erklärungen, Code-Vorschläge und Mockups. Projektidee, Rollen, Funktionsumfang, Gestaltungsentscheide und die Aufteilung in Pull Requests haben wir festgelegt. Jeden Vorschlag haben wir im Browser getestet, überarbeitet und selbst committet.

| Teil | Vorgehen |
|---|---|
| Datenmodell, Speicherung, Beispieldaten, Statusregeln (`app.js`, Teil 1 bis 3) | selbst geschrieben, KI zur Erklärung und Fehlersuche |
| `infra/Dockerfile` | selbst geschrieben, KI zur Erklärung |
| `infra/docker-compose.yml` | mit KI-Unterstützung |
| Wireframes und Style-Board | mit Claude Design nach unseren Screens erstellt (laut Dozent zulässig) |
| User Stories | mit KI formuliert, nach unseren Rollen und unserem Ablauf |
| Ansichten, Formular, Zuweisen, Detailansicht (`app.js`, Teil 4 und 5), `index.html`, `style.css` | Grundstruktur von der KI nach unseren Wireframes und User Stories generiert, von uns getestet und mehrfach überarbeitet (Umfang, einfacherer Code, eigene Farbgebung) |
| Tests und CI | mithilfe von KI nach unseren Vorgaben generiert, von uns geprüft |
