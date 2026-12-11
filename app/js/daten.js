// Datenzugriff: Startdaten mit fetch laden, im localStorage speichern und lesen

import { SPEICHER_SCHLUESSEL, STARTDATEN_URL } from './konstanten.js';

/**
 * Speichert alle Daten (Personen und Tickets) im localStorage.
 * @param {{personen: Array, tickets: Array}} daten
 */
export function speichern(daten) {
    localStorage.setItem(SPEICHER_SCHLUESSEL, JSON.stringify(daten));
}

/**
 * Liest die Daten aus dem localStorage.
 * @returns {{personen: Array, tickets: Array} | null} null, wenn nichts oder nur Unlesbares gespeichert ist
 */
export function laden() {
    const text = localStorage.getItem(SPEICHER_SCHLUESSEL);
    if (text === null) {
        return null;
    }
    try {
        return JSON.parse(text);
    } catch (fehler) {
        console.warn('Gespeicherte Daten sind beschädigt, Startdaten werden neu geladen.');
        return null;
    }
}

/**
 * Lädt die Testdaten aus der JSON-Datei.
 * @returns {Promise<{personen: Array, tickets: Array}>}
 * @throws {Error} wenn die Datei fehlt oder nicht erreichbar ist
 */
export async function startdatenLaden() {
    const antwort = await fetch(STARTDATEN_URL);
    if (!antwort.ok) {
        throw new Error(`Status ${antwort.status}`);
    }
    return antwort.json();
}

/**
 * Löscht die gespeicherten Daten, damit beim nächsten Laden die Startdaten kommen.
 */
export function loeschen() {
    localStorage.removeItem(SPEICHER_SCHLUESSEL);
}
