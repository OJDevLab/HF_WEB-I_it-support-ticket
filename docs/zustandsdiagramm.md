# UML-Zustandsdiagramm: Ticket

Lebenszyklus eines Tickets. Jeder Übergang nennt das Ereignis und in Klammern die Rolle, die es auslösen darf. Alle anderen Wechsel sind unzulässig und werden von der Anwendung verhindert, in der Oberfläche (kein Button) und in der Logik (`darfWechseln` in `app/js/workflow.js`).

```mermaid
stateDiagram-v2
    [*] --> Neu : erfassen (Melder)
    Neu --> Zugewiesen : zuweisen mit Priorität und Bearbeiter (Servicedesk)
    Neu --> Geloest : selbst lösen mit Kommentar (Servicedesk)
    Zugewiesen --> InBearbeitung : starten (Bearbeiter)
    Zugewiesen --> Neu : zurückgeben mit Begründung (Bearbeiter)
    InBearbeitung --> Geloest : lösen mit Kommentar (Bearbeiter)
    InBearbeitung --> Neu : zurückgeben mit Begründung (Bearbeiter)
    Geloest --> Geschlossen : bestätigen (Melder)
    Geloest --> WiederGeoeffnet : Problem besteht noch (Melder)
    WiederGeoeffnet --> Zugewiesen : erneut zuweisen (Servicedesk)
    Geschlossen --> [*] : archivieren (Servicedesk)

    state "In Bearbeitung" as InBearbeitung
    state "Gelöst" as Geloest
    state "Wieder geöffnet" as WiederGeoeffnet
```

## Übergänge als Tabelle

| Von | Nach | Ereignis | Rolle |
|---|---|---|---|
| (Start) | Neu | Ticket erfassen | Melder |
| Neu | Zugewiesen | Priorität und Bearbeiter setzen | Servicedesk |
| Neu | Gelöst | einfachen Fall selbst lösen, Kommentar Pflicht | Servicedesk |
| Zugewiesen | In Bearbeitung | starten | Bearbeiter |
| Zugewiesen | Neu | zurückgeben, Begründung Pflicht | Bearbeiter |
| In Bearbeitung | Gelöst | lösen, Kommentar Pflicht | Bearbeiter |
| In Bearbeitung | Neu | zurückgeben, Begründung Pflicht | Bearbeiter |
| Gelöst | Geschlossen | Lösung bestätigen | Melder |
| Gelöst | Wieder geöffnet | Problem besteht noch | Melder |
| Wieder geöffnet | Zugewiesen | erneut zuweisen | Servicedesk |
| Geschlossen | (Ende) | archivieren | Servicedesk |

Archivieren ist kein eigener Status. Das Ticket bleibt „Geschlossen“, bekommt das Merkmal `archiviert` und erscheint nur noch in der Servicedesk-Ansicht „Archiv“. Ein archiviertes Ticket lässt keinen Statuswechsel mehr zu.

Beispiele für unzulässige Übergänge: Neu nach Geschlossen, Zugewiesen nach Gelöst ohne Start, Gelöst nach In Bearbeitung, Geschlossen nach Neu, jeder Wechsel durch eine nicht berechtigte Rolle.
