// Feste Werte an einem Ort, damit keine Status-Texte im Code verstreut sind

export const STATUS = {
    NEU: 'Neu',
    ZUGEWIESEN: 'Zugewiesen',
    IN_BEARBEITUNG: 'In Bearbeitung',
    GELOEST: 'Gelöst',
    GESCHLOSSEN: 'Geschlossen',
    WIEDER_GEOEFFNET: 'Wieder geöffnet'
};

export const ROLLEN = {
    MELDER: 'Melder',
    SERVICEDESK: 'Servicedesk',
    BEARBEITER: 'Bearbeiter'
};

export const PRIORITAETEN = ['Kritisch', 'Hoch', 'Mittel', 'Tief'];

export const KATEGORIEN = ['Hardware', 'Software', 'Netzwerk', 'Zugang'];

// Welche Rolle darf welchen Statuswechsel (wie im Zustandsdiagramm docs/zustandsdiagramm.md)
export const ERLAUBTE_WECHSEL = [
    // Servicedesk: verteilen oder selbst lösen
    { von: STATUS.NEU, nach: STATUS.ZUGEWIESEN, rolle: ROLLEN.SERVICEDESK },
    { von: STATUS.WIEDER_GEOEFFNET, nach: STATUS.ZUGEWIESEN, rolle: ROLLEN.SERVICEDESK },
    { von: STATUS.NEU, nach: STATUS.GELOEST, rolle: ROLLEN.SERVICEDESK },

    // Bearbeiter: starten, lösen, zurückgeben
    { von: STATUS.ZUGEWIESEN, nach: STATUS.IN_BEARBEITUNG, rolle: ROLLEN.BEARBEITER },
    { von: STATUS.IN_BEARBEITUNG, nach: STATUS.GELOEST, rolle: ROLLEN.BEARBEITER },
    { von: STATUS.ZUGEWIESEN, nach: STATUS.NEU, rolle: ROLLEN.BEARBEITER },
    { von: STATUS.IN_BEARBEITUNG, nach: STATUS.NEU, rolle: ROLLEN.BEARBEITER },

    // Melder: Lösung bestätigen oder ablehnen
    { von: STATUS.GELOEST, nach: STATUS.GESCHLOSSEN, rolle: ROLLEN.MELDER },
    { von: STATUS.GELOEST, nach: STATUS.WIEDER_GEOEFFNET, rolle: ROLLEN.MELDER }
];

// Diese Wechsel brauchen einen Kommentar (Lösung beschreiben, Rückgabe begründen)
export const KOMMENTAR_PFLICHT = [STATUS.GELOEST, STATUS.NEU];

// Beschriftung der Buttons je nach Zielstatus
export const AKTION_TEXT = {
    [STATUS.ZUGEWIESEN]: 'Zuweisen',
    [STATUS.IN_BEARBEITUNG]: 'Starten',
    [STATUS.GELOEST]: 'Als gelöst markieren',
    [STATUS.NEU]: 'An Servicedesk zurückgeben',
    [STATUS.GESCHLOSSEN]: 'Bestätigen',
    [STATUS.WIEDER_GEOEFFNET]: 'Problem besteht noch'
};

// CSS-Klasse pro Status, für die Farbe des Badges
export const STATUS_KLASSE = {
    [STATUS.NEU]: 's-neu',
    [STATUS.ZUGEWIESEN]: 's-zugewiesen',
    [STATUS.IN_BEARBEITUNG]: 's-bearbeitung',
    [STATUS.GELOEST]: 's-geloest',
    [STATUS.GESCHLOSSEN]: 's-geschlossen',
    [STATUS.WIEDER_GEOEFFNET]: 's-wieder'
};

export const SPEICHER_SCHLUESSEL = 'it-support-daten';
export const STARTDATEN_URL = 'data/startdaten.json';
