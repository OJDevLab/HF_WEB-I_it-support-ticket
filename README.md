# IT-Support-Ticket light

Produktinkrement im Modul WEB I, HF Informatik gibb, Klasse 25a.
**Gruppe 4:** Olivier Jost, Timeo Liechti.

## Geschäftsprozess

Wer im Betrieb ein IT-Problem hat, meldet es heute per Mail, Telefon oder auf dem Gang, und niemand weiss, wer es bearbeitet. Mit dieser Anwendung wird jede Meldung ein Ticket mit Status und Zuständigkeit. Der Servicedesk prüft neue Tickets, setzt eine Priorität und weist sie einem Bearbeiter zu oder löst einfache Fälle selbst. Der Bearbeiter löst das Problem und dokumentiert die Lösung. Erst wenn der Melder die Lösung bestätigt, wird das Ticket geschlossen, sonst geht es wieder an den Servicedesk.

## Starten

**Mit Docker (empfohlen):**

1. Docker Desktop starten.
2. Im Ordner des Repositorys ausführen:
   ```bash
   docker compose -f infra/docker-compose.yml up --build
   ```
3. Im Browser (aktuelles Chrome oder Firefox) http://localhost:8080 öffnen.
4. Beenden mit `Ctrl+C`.

**Ohne Docker:** Ein lokaler Webserver ist nötig, weil die App ES-Module und `fetch` verwendet. Direktes Öffnen von `index.html` funktioniert nicht.

```bash
cd app
python3 -m http.server 8080
```

**Rollen wechseln:** Es gibt keinen Login. In der Kopfzeile wählt man die **Rolle** (Melder, Servicedesk, Bearbeiter) und die **Person**. Zum Durchspielen: als Melder „Anna Meier“ ein Problem melden, als Servicedesk zuweisen, als Bearbeiter die gewählte Person starten und lösen, als Melder bestätigen.

**Testdaten:** Beim ersten Start werden 12 Tickets und 7 Personen aus `app/data/startdaten.json` geladen und danach im `localStorage` gespeichert. Der Button **„Testdaten zurücksetzen“** unten auf der Seite lädt die Startdaten neu.

## Veröffentlichung mit GitHub Pages

Die statische Anwendung kann ohne Docker direkt auf GitHub Pages laufen. Der Workflow `.github/workflows/pages.yml` veröffentlicht ausschliesslich den Ordner `app/` bei Änderungen an der Anwendung oder am Workflow auf `main`. Er kann auch manuell über **Actions → GitHub Pages → Run workflow** gestartet werden.

**Einmalige Einrichtung:**

1. Die Änderungen committen und auf GitHub nach `main` pushen.
2. Im Repository unter **Settings → Pages → Build and deployment → Source** die Option **GitHub Actions** auswählen.
3. Unter **Actions → GitHub Pages** den Workflow starten bzw. den nächsten passenden Push abwarten.
4. Nach erfolgreichem Deployment ist die Anwendung voraussichtlich unter https://ojdevlab.github.io/HF_WEB-I_it-support-ticket/ erreichbar. Die verbindliche Adresse steht im Deployment des Environments `github-pages`.

Es ist kein Build-Schritt nötig. Relative Pfade für CSS, JavaScript und Startdaten unterstützen den Repository-Unterpfad. Daten bleiben auch auf GitHub Pages ausschliesslich im jeweiligen Browser gespeichert. Die Veröffentlichung ist kein produktiver Supportdienst mit Login oder gemeinsamem Datenbestand.

Der bestehende CI-Workflow bleibt unverändert und läuft separat; der Pages-Workflow wartet nicht auf dessen Ergebnis.

## Technik

| Bereich | Technik |
|---|---|
| Oberfläche | HTML, CSS, JavaScript als ES-Module, ohne Frameworks und ohne Bibliotheken |
| Daten | JSON-Datei mit Startdaten (per `fetch`), danach `localStorage` im Browser |
| Backend | keins, statische Dateien |
| Auslieferung | Docker mit `nginx:alpine` oder GitHub Pages |
| Tests | Node.js 22 mit `node:assert`, ohne Zusatzpakete |
| CI | GitHub Actions |

## Rollen

| Rolle | Sieht | Darf |
|---|---|---|
| Melder | eigene Tickets | Problem melden, eigenes Ticket ändern solange es „Neu“ ist, Lösung bestätigen oder ablehnen |
| Servicedesk | Warteschlange, alle offenen, alle oder archivierte Tickets | Priorität setzen, Bearbeiter zuweisen, einfache Fälle selbst lösen, kommentieren, geschlossene Tickets archivieren |
| Bearbeiter | nur eigene, zugewiesene Tickets | starten, lösen, an den Servicedesk zurückgeben, kommentieren |

Jede Rolle sieht nur die Buttons, die sie im aktuellen Status auslösen darf. Zusätzlich prüft die Logik jeden Wechsel (`darfWechseln`).

## Daten und Status

**Datenmodell** (`app/data/startdaten.json`, im Browser unter dem Schlüssel `it-support-daten`):

| Entität | Felder | Beziehung |
|---|---|---|
| Person | `id`, `name`, `rolle` | |
| Ticket | `id`, `titel`, `beschreibung`, `kategorie`, `prioritaet`, `status`, `melderId`, `bearbeiterId`, `gemeldet`, `archiviert`, `verlauf` | `melderId` und `bearbeiterId` verweisen auf `Person.id` |
| Verlaufseintrag | `zeit`, `rolle`, `text` | gehört zu einem Ticket (Liste `verlauf`) |

IDs sind eindeutig: Personen 1 bis 7, Tickets ab 1001, neue Tickets bekommen die höchste ID + 1.

**Statusmodell** (UML-Zustandsdiagramm: [docs/zustandsdiagramm.md](docs/zustandsdiagramm.md)):

| Von | Nach | Rolle |
|---|---|---|
| Neu | Zugewiesen | Servicedesk |
| Neu | Gelöst (mit Kommentar) | Servicedesk |
| Zugewiesen | In Bearbeitung | Bearbeiter |
| Zugewiesen, In Bearbeitung | Neu (zurückgeben, mit Begründung) | Bearbeiter |
| In Bearbeitung | Gelöst (mit Kommentar) | Bearbeiter |
| Gelöst | Geschlossen oder Wieder geöffnet | Melder |
| Wieder geöffnet | Zugewiesen | Servicedesk |

Jeder Wechsel wird mit Zeit und Rolle im Verlauf gespeichert. Archivieren ist kein eigener Status, sondern ein Merkmal geschlossener Tickets.

## Struktur

| Datei | Zuständig für |
|---|---|
| `app/index.html` | Seitengerüst: Kopfzeile mit Rollen- und Personenwahl, `main`, Fusszeile |
| `app/style.css` | Gestaltung mit Custom Properties, Media Query für schmale Bildschirme |
| `app/js/konstanten.js` | feste Werte: Status, Rollen, Prioritäten, Kategorien, erlaubte Wechsel |
| `app/js/daten.js` | Datenzugriff: Startdaten mit `fetch` laden, `localStorage` lesen und schreiben |
| `app/js/workflow.js` | Prozesslogik: Statuswechsel prüfen und ausführen, zuweisen, anlegen, ändern, archivieren, filtern, sortieren, auswerten |
| `app/js/validierung.js` | Prüfung der Eingaben, Fehlermeldung pro Feld |
| `app/js/ansicht.js` | Darstellung: HTML der Ansichten, Escaping gegen XSS |
| `app/js/main.js` | Start und Steuerung: Zustand der Oberfläche, Klicks und Formulare, verbindet die Module |
| `app/data/startdaten.json` | Testdaten |
| `tests/test.js` | Tests der Logik |
| `infra/` | `Dockerfile` und `docker-compose.yml` |
| `docs/` | User Stories, Zustandsdiagramm, Wireframes, Nachweise |

Zusammenhang: `main.js` holt die Daten über `daten.js`, ändert sie nur über `workflow.js` (nach Prüfung durch `validierung.js`) und lässt `ansicht.js` das HTML erzeugen. `workflow.js`, `validierung.js` und `ansicht.js` lesen die festen Werte aus `konstanten.js`.

## Tests und CI

```bash
node tests/test.js
```

Die Tests prüfen Startdaten, Rollenregeln, unzulässige Übergänge, Validierung, den ganzen Ablauf, Zurückgeben, Ändern und Archivieren sowie Filter, Sortierung und Auswertung. GitHub Actions führt bei jedem Push und Pull Request die Syntaxprüfung und die Tests aus, baut das Docker-Image und prüft, ob Seite, Module und Startdaten ausgeliefert werden.

## Aufgabenverteilung

| Person | Teile |
|---|---|
| Olivier Jost | Projektidee und Rollen, Speicherung, Beispieldaten und Statusregeln (erste Fassung), Dockerfile, Docker Compose, Git-Ablauf mit Pull Requests, Tests im Browser |
| Timeo Liechti | Projektleitung, Reviews der Pull Requests, Qualitätskontrolle (Tests im Browser, Abgleich mit User Stories und Bewertungsraster), Merge nach `main` |

## Abweichungen

| Gegenüber | Abweichung | Begründung |
|---|---|---|
| Mockup | Akzentfarbe Dunkelblau statt Schwarz, kleinere Rundungen | eigene Gestaltung, das Mockup wirkte zu generisch |
| Mockup | Kennzahl-Kacheln ersetzt durch eine Auswertungszeile und Anzahl im Titel | gleiche Information, weniger Platz |
| Mockup | Kopfzeile mit zusätzlicher Personenwahl | Melder und Bearbeiter sehen nur ihre eigenen Tickets, dafür muss die Person wählbar sein |
| User Stories | US-11 Teamleiter (Could) nicht umgesetzt | Zeitrahmen von einer Woche, die Auswertung beim Servicedesk deckt einen Teil ab |
| User Stories | US-13 Ticket korrigieren und US-14 Archivieren ergänzt | Erfassen, Bearbeiten und Archivieren gehören zur Datenpflege |
| Zustandsdiagramm | keine | |

## Grenzen

- Die Rollenwahl ist ein Dropdown ohne Login. Alle Prüfungen laufen im Browser und lassen sich dort umgehen. Für den echten Einsatz bräuchte es einen Server mit Login, der die Rechte prüft.
- Die Daten bleiben im Browser und werden nicht zwischen Geräten geteilt.
- Benutzereingaben werden vor der Anzeige escaped, damit eingegebenes HTML nicht ausgeführt wird (Schutz vor XSS).

## Einsatz von KI

Wir haben Claude (Anthropic) als Werkzeug eingesetzt, für Erklärungen, Code-Vorschläge und Mockups. Projektidee, Rollen, Funktionsumfang, Gestaltungsentscheide und die Aufteilung in Pull Requests haben wir festgelegt. Jeden Vorschlag haben wir im Browser getestet, überarbeitet und selbst committet.

| Bereich | Einsatz von KI | Prüfung |
|---|---|---|
| HTML | Grundstruktur von der KI nach unseren Wireframes generiert, von uns getestet und überarbeitet | im Browser durchgespielt, Validator, Lighthouse |
| CSS | Grundstruktur von der KI nach unserem Style-Board generiert, von uns überarbeitet (eigene Farbgebung) | Sichtprüfung bei 375 und 1280 px |
| JavaScript | Speicherung, Beispieldaten und Statusregeln selbst geschrieben, KI zur Erklärung und Fehlersuche. Ansichten, Steuerung und Validierung: Grundstruktur von der KI nach unseren Wireframes und User Stories generiert, von uns getestet und mehrfach überarbeitet (Umfang, einfacherer Code, Aufteilung in Module) | Prozess mit allen Rollen durchgespielt, Falscheingaben getestet, `node tests/test.js` |
| Daten | Datenmodell selbst entworfen, Testdatensätze mit KI erstellt | Tests prüfen IDs, Verweise und Status |
| Backend | keins | |
| Docker | Dockerfile selbst geschrieben, KI zur Erklärung, Compose mit KI-Unterstützung | Start auf eigenem Rechner, CI |
| Tests und CI | mithilfe von KI nach unseren Vorgaben generiert | CI auf GitHub grün |
| Dokumentation | Wireframes und Style-Board mit Claude Design (laut Dozent zulässig), User Stories und Zustandsdiagramm mit KI nach unseren Rollen und unserem Ablauf formuliert | gelesen und mit der App abgeglichen |

## Quellen

| Was | Quelle | Lizenz |
|---|---|---|
| Docker-Image `nginx:alpine` | https://hub.docker.com/_/nginx | BSD-2-Clause |
| Schrift | Systemschrift des Geräts (`system-ui`) | keine Einbindung |
| Bibliotheken, Bilder, Icons, fremder Code | keine | |

## Bonus

| Nr. | Zusatzleistung | Wo |
|---|---|---|
| X3 | Automatisierte Tests, lauffähig im Repository und in der CI | `tests/test.js`, `.github/workflows/ci.yml` |

## Nachweis Basisanforderungen

Screenshots liegen in `docs/nachweise/`. Die App ist eine einzelne Seite mit mehreren Ansichten, darum gibt es einen Validator-Bericht und Screenshots pro Ansicht.

| Nr. | Prüfpunkt | Erfüllt | Nachweis |
|---|---|---|---|
| G1.1 | W3C-Validator 0 Fehler | Ja | `docs/nachweise/g1-1-w3c-validator.png` |
| G1.2 | genau ein `main` und ein `h1`, keine Ebene übersprungen | Ja | `index.html` hat ein `main`, jede Ansicht in `ansicht.js` genau ein `h1`, darunter nur `h2` |
| G1.3 | mind. 4 semantische Elemente | Ja | `header`, `nav`, `main`, `footer`, `form`, `table`, `section`, `aside` |
| G1.4 | jedes Feld mit `label` und passendem `type` | Ja | alle Felder mit `label for`, Titel `type="text"`, Auswahl in der Tabelle mit unsichtbarem Label |
| G1.5 | klickbar nur `button` oder `a` | Ja | alle Aktionen sind `button`, Suche nach `div` mit Klick ergibt 0 Treffer |
| G2.1 | nur externe Stylesheets | Ja | Suche nach `style=` ergibt 0 Treffer |
| G2.2 | mind. 5 Custom Properties | Ja | 14 Custom Properties in `:root` in `style.css` |
| G2.3 | Layout mit Grid oder Flexbox | Ja | Flexbox für Kopfzeile, Filter, Spalten, Grid für Detailangaben. Kein `float`. `position: absolute` nur in `.unsichtbar` für Screenreader-Labels, nicht für das Layout |
| G2.4 | kein `!important` | Ja | Suche nach `!important` ergibt 0 Treffer |
| G2.5 | gleiche Komponenten sehen gleich aus | Ja | Buttons, Felder, Karten und Badges über gemeinsame Klassen |
| G3.1 | viewport-Meta-Tag | Ja | `index.html` Zeile 5 |
| G3.2 | bei 375 px kein horizontales Scrollen | Ja | `docs/nachweise/g3-375-*.png` |
| G3.3 | Media Query mit Layoutwechsel | Ja | `@media (max-width: 600px)`: Detailansicht einspaltig, Angaben zweispaltig |
| G3.4 | Navigation bei 375 px bedienbar | Ja | `docs/nachweise/g3-375-*.png` |
| G3.5 | Listen und Tabellen bei 375 px lesbar | Ja | Tabellen in Scroll-Container `.tabelle`, `docs/nachweise/g3-375-servicedesk.png` |
| G4.1 | Konsole ohne Fehler nach Prozessdurchlauf | Ja | `docs/nachweise/g4-1-konsole.png` |
| G4.2 | nur `const` und `let`, keine Inline-Handler | Ja | Suche nach `var` und `onclick=` ergibt 0 Treffer, Ereignisse über `addEventListener` in `main.js` |
| G4.3 | nur `===` und `!==` | Ja | Suche nach `==` und `!=` ohne drittes Zeichen ergibt 0 Treffer |
| G4.4 | keine Funktion länger als 40 Zeilen | Ja | längste Funktion `wechseln` in `main.js` mit 21 Zeilen |
| G4.5 | Benutzereingaben nicht ungefiltert mit `innerHTML` | Ja | alle Benutzereingaben laufen durch `esc()` in `ansicht.js`, das `textContent` verwendet |
| G5.1 | Lighthouse Accessibility mind. 80 | Ja | `docs/nachweise/g5-1-lighthouse.png` |
| G5.2 | Kernprozess mit Tastatur bedienbar | Ja | alle Aktionen sind Buttons und Formularfelder, mit Tab und Enter getestet |
| G5.3 | Fokus jederzeit sichtbar | Ja | `:focus-visible` mit gelbem Rahmen in `style.css` |
| G5.4 | Bilder und Icons mit alt-Text | Ja | die App enthält keine Bilder und Icons |
| G5.5 | sichtbare Rückmeldung nach jeder Aktion | Ja | grüne Meldung bei Erfolg, rote Meldung und Feldfehler bei Fehlern |
