// Validierung der Eingaben. Gibt Fehlermeldungen pro Feld zurück, leeres Objekt = alles in Ordnung.

import { KATEGORIEN, PRIORITAETEN } from './konstanten.js';

/**
 * Prüft die Eingaben im Formular "Problem melden" bzw. "Ticket ändern".
 * @param {{titel: string, beschreibung: string, kategorie: string}} eingabe
 * @returns {Object<string, string>} Fehlermeldung pro Feldname
 */
export function ticketPruefen(eingabe) {
    const fehler = {};
    if (eingabe.titel.length < 5) {
        fehler.titel = 'Der Titel braucht mindestens 5 Zeichen.';
    } else if (eingabe.titel.length > 80) {
        fehler.titel = 'Der Titel darf höchstens 80 Zeichen haben.';
    } else if (!/[a-zA-ZäöüÄÖÜ]/.test(eingabe.titel)) {
        fehler.titel = 'Der Titel muss Buchstaben enthalten.';
    }
    if (!KATEGORIEN.includes(eingabe.kategorie)) {
        fehler.kategorie = 'Bitte eine Kategorie wählen.';
    }
    if (eingabe.beschreibung.length < 15) {
        fehler.beschreibung = 'Bitte das Problem in mindestens 15 Zeichen beschreiben.';
    } else if (eingabe.beschreibung.length > 1000) {
        fehler.beschreibung = 'Die Beschreibung darf höchstens 1000 Zeichen haben.';
    }
    return fehler;
}

/**
 * Prüft Priorität und Bearbeiter beim Zuweisen.
 * @returns {Object<string, string>}
 */
export function zuweisungPruefen(prioritaet, bearbeiterId) {
    const fehler = {};
    if (!PRIORITAETEN.includes(prioritaet)) {
        fehler.prioritaet = 'Bitte eine Priorität wählen.';
    }
    if (!bearbeiterId) {
        fehler.bearbeiter = 'Bitte einen Bearbeiter wählen.';
    }
    return fehler;
}

/**
 * Prüft einen Kommentar, der für Lösen und Zurückgeben Pflicht ist.
 * @returns {string} Fehlermeldung oder leerer Text
 */
export function kommentarPruefen(kommentar) {
    if (kommentar.length < 5) {
        return 'Bitte einen Kommentar mit mindestens 5 Zeichen schreiben.';
    }
    return '';
}
