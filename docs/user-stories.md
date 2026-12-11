# User Stories: IT-Support-Ticket light

Aufbau nach dem DTR-Foliensatz: Rolle, Ziel, Nutzen, Akzeptanzkriterien, Priorität (Must / Should / Could). Statusmodell: [zustandsdiagramm.md](zustandsdiagramm.md).

Umfang: 7 Must, 5 Should, 2 Could (Mindestumfang für 2 Personen: 5 Must, 3 Should).

## Rollen

| Rolle | Kurzbeschreibung |
|---|---|
| Melder | Mitarbeitende, die ein IT-Problem haben |
| Servicedesk-Mitarbeiter | 1st Level, nimmt Tickets entgegen und verteilt sie |
| Bearbeiter | 2nd Level, Techniker, löst zugewiesene Tickets |
| Teamleiter | optional, braucht die Übersicht (nicht umgesetzt, siehe README „Abweichungen“) |

## Melder

**US-01 Problem melden** · Must
Als Melder will ich ein Problem mit Titel, Beschreibung und Kategorie erfassen, damit der Support weiss, was kaputt ist.
- Titel, Beschreibung und Kategorie (Hardware, Software, Netzwerk, Zugang) sind Pflichtfelder.
- Fehlt ein Feld oder ist es zu kurz (Titel mindestens 5 Zeichen mit Buchstaben, Beschreibung mindestens 15 Zeichen), erscheint eine Meldung beim Feld, das Ticket wird nicht gespeichert.
- Nach dem Speichern sehe ich die Ticketnummer, Status ist „Neu“.

**US-02 Eigene Tickets sehen** · Must
Als Melder will ich meine Tickets mit Status sehen, damit ich nicht nachfragen muss, wie es steht.
- Ich sehe nur meine eigenen Tickets.
- Jedes Ticket zeigt Nummer, Titel und Status als Badge mit Text.

**US-03 Lösung bestätigen oder ablehnen** · Should
Als Melder will ich eine Lösung bestätigen oder ablehnen, damit ein Ticket erst geschlossen wird, wenn mein Problem wirklich weg ist.
- Bei Status „Gelöst“ sehe ich die Buttons „Bestätigen“ und „Problem besteht noch“.
- „Bestätigen“ setzt „Geschlossen“, „Problem besteht noch“ setzt „Wieder geöffnet“.

## Servicedesk-Mitarbeiter

**US-04 Neue Tickets sehen** · Must
Als Servicedesk-Mitarbeiter will ich alle neuen Tickets in einer Warteschlange sehen, damit keine Anfrage verloren geht.
- Die Warteschlange zeigt alle Tickets mit Status „Neu“ und „Wieder geöffnet“, älteste zuerst.
- Ist die Warteschlange leer, erscheint ein Hinweis statt einer leeren Tabelle.

**US-05 Priorisieren und zuweisen** · Must
Als Servicedesk-Mitarbeiter will ich einem Ticket eine Priorität und einen Bearbeiter geben, damit dringende Probleme zuerst beim richtigen Techniker landen.
- Priorität: Tief, Mittel, Hoch, Kritisch.
- Ich wähle einen Bearbeiter aus einer Liste, der Status wechselt auf „Zugewiesen“.
- Die Zuweisung erscheint im Verlauf mit Zeit und Rolle.

**US-06 Einfache Fälle selbst lösen** · Should
Als Servicedesk-Mitarbeiter will ich einfache Tickets selbst als gelöst markieren, damit der 2nd Level nicht mit Kleinkram belastet wird.
- Ich kann ein Ticket direkt auf „Gelöst“ setzen, mit Pflichtkommentar zur Lösung.

**US-07 Tickets filtern und sortieren** · Should
Als Servicedesk-Mitarbeiter will ich Tickets nach Status und Priorität filtern und sortieren, damit ich bei vielen Tickets den Überblick behalte.
- Die Filter Ansicht (Warteschlange, Offen, Alle, Archiv) und Priorität wirken kombiniert.
- Die Liste lässt sich nach Eingang oder Priorität sortieren.
- Über der Liste stehen die Anzahl offener und kritischer Tickets und die offenen Tickets pro Bearbeiter.

## Bearbeiter

**US-08 Meine Aufgaben sehen** · Must
Als Bearbeiter will ich nur die mir zugewiesenen Tickets sehen, sortiert nach Priorität, damit ich weiss, was ich als Nächstes tun muss.
- Tickets anderer Bearbeiter sehe ich nicht.
- Kritisch steht oben.

**US-09 Ticket bearbeiten und lösen** · Must
Als Bearbeiter will ich ein Ticket starten, kommentieren und als gelöst markieren, damit Melder und Servicedesk den Fortschritt sehen.
- „Starten“ setzt „In Bearbeitung“, „Gelöst“ verlangt einen Kommentar.
- Jeder Schritt erscheint im Verlauf mit Zeit und Rolle.

**US-10 Ticket zurückgeben** · Should
Als Bearbeiter will ich ein falsch zugewiesenes Ticket an den Servicedesk zurückgeben, damit es neu verteilt wird.
- Zurückgeben verlangt eine Begründung, der Status wechselt auf „Neu“.
- Das Ticket hat danach keinen Bearbeiter mehr und steht wieder in der Warteschlange.

## Ergänzt für die Datenpflege

**US-13 Eigenes Ticket korrigieren** · Should
Als Melder will ich mein Ticket ändern, solange es noch niemand übernommen hat, damit ich Tippfehler oder fehlende Angaben korrigieren kann.
- Ändern ist nur im Status „Neu“ möglich, danach erscheint der Button nicht mehr.
- Es gelten dieselben Prüfungen wie beim Erfassen, die Änderung erscheint im Verlauf.

**US-14 Geschlossene Tickets archivieren** · Could
Als Servicedesk-Mitarbeiter will ich geschlossene Tickets archivieren, damit die Listen übersichtlich bleiben.
- Nur geschlossene Tickets haben den Button „Archivieren“.
- Archivierte Tickets erscheinen nur unter „Archiv“ und lassen keinen Statuswechsel mehr zu.

## Teamleiter (optional)

**US-11 Übersicht** · Could
Als Teamleiter will ich sehen, wie viele Tickets pro Status und Priorität offen sind, damit ich Engpässe früh erkenne.

## Alle Rollen

**US-12 Rolle wählen** · Must
Als Benutzer will ich meine Rolle wählen, damit ich die Ansicht und die Aktionen meiner Rolle sehe.
- Die Rolle wird über ein Dropdown gewählt (simulierter Login).
- Buttons, die meine Rolle nicht auslösen darf, sind nicht sichtbar.
