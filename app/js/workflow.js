// Prozesslogik: wer darf was, Status wechseln, Tickets anlegen, filtern und auswerten.
// Arbeitet nur mit Objekten, ohne localStorage und ohne HTML. Darum lässt es sich mit Node testen.

import { STATUS, ROLLEN, PRIORITAETEN, ERLAUBTE_WECHSEL } from './konstanten.js';

/**
 * Prüft, ob eine Rolle einen Statuswechsel auslösen darf.
 * @returns {boolean}
 */
export function darfWechseln(von, nach, rolle) {
    return ERLAUBTE_WECHSEL.some(w => w.von === von && w.nach === nach && w.rolle === rolle);
}

/**
 * Liefert alle Zielstatus, die eine Rolle bei diesem Ticket auslösen darf.
 * @returns {string[]}
 */
export function erlaubteZiele(ticket, rolle) {
    if (ticket.archiviert) {
        return [];
    }
    return ERLAUBTE_WECHSEL
        .filter(w => w.von === ticket.status && w.rolle === rolle)
        .map(w => w.nach);
}

/**
 * Schreibt einen Eintrag mit Zeit und Rolle in den Verlauf.
 */
export function verlaufEintragen(ticket, rolle, text) {
    ticket.verlauf.push({ zeit: new Date().toISOString(), rolle: rolle, text: text });
}

/**
 * Wechselt den Status, wenn die Rolle das darf, und protokolliert den Schritt.
 * @returns {boolean} false, wenn der Wechsel nicht erlaubt ist
 */
export function statusWechseln(ticket, nach, rolle, text) {
    if (!darfWechseln(ticket.status, nach, rolle) || ticket.archiviert) {
        return false;
    }
    ticket.status = nach;
    if (nach === STATUS.NEU) {
        ticket.bearbeiterId = null;   // zurückgegeben: wieder in die Warteschlange
    }
    verlaufEintragen(ticket, rolle, text);
    return true;
}

/**
 * Servicedesk setzt Priorität und Bearbeiter, der Status wird "Zugewiesen".
 * @returns {boolean}
 */
export function zuweisen(ticket, prioritaet, bearbeiter) {
    if (!PRIORITAETEN.includes(prioritaet) || !bearbeiter) {
        return false;
    }
    if (!darfWechseln(ticket.status, STATUS.ZUGEWIESEN, ROLLEN.SERVICEDESK)) {
        return false;
    }
    ticket.prioritaet = prioritaet;
    ticket.bearbeiterId = bearbeiter.id;
    return statusWechseln(ticket, STATUS.ZUGEWIESEN, ROLLEN.SERVICEDESK,
        `Priorität ${prioritaet}, ${bearbeiter.name} zugewiesen`);
}

/**
 * Erstellt ein neues Ticket mit Status "Neu".
 * @param {{titel: string, beschreibung: string, kategorie: string}} eingabe bereits geprüft
 * @param {number} melderId
 * @param {Array} tickets alle bisherigen Tickets, für die nächste ID
 */
export function neuesTicket(eingabe, melderId, tickets) {
    const jetzt = new Date().toISOString();
    return {
        id: Math.max(1000, ...tickets.map(t => t.id)) + 1,
        titel: eingabe.titel,
        beschreibung: eingabe.beschreibung,
        kategorie: eingabe.kategorie,
        prioritaet: null,
        status: STATUS.NEU,
        melderId: melderId,
        bearbeiterId: null,
        gemeldet: jetzt,
        archiviert: false,
        verlauf: [{ zeit: jetzt, rolle: ROLLEN.MELDER, text: 'Ticket erfasst' }]
    };
}

/**
 * Der Melder darf sein Ticket ändern, solange es noch niemand übernommen hat.
 */
export function darfAendern(ticket, rolle) {
    return rolle === ROLLEN.MELDER && ticket.status === STATUS.NEU;
}

/**
 * Übernimmt geänderte Angaben des Melders.
 * @returns {boolean}
 */
export function aendern(ticket, eingabe, rolle) {
    if (!darfAendern(ticket, rolle)) {
        return false;
    }
    ticket.titel = eingabe.titel;
    ticket.beschreibung = eingabe.beschreibung;
    ticket.kategorie = eingabe.kategorie;
    verlaufEintragen(ticket, rolle, 'Angaben geändert');
    return true;
}

/**
 * Der Servicedesk archiviert geschlossene Tickets, damit die Listen übersichtlich bleiben.
 */
export function darfArchivieren(ticket, rolle) {
    return rolle === ROLLEN.SERVICEDESK && ticket.status === STATUS.GESCHLOSSEN && !ticket.archiviert;
}

/**
 * Markiert ein geschlossenes Ticket als archiviert.
 * @returns {boolean}
 */
export function archivieren(ticket, rolle) {
    if (!darfArchivieren(ticket, rolle)) {
        return false;
    }
    ticket.archiviert = true;
    verlaufEintragen(ticket, rolle, 'Archiviert');
    return true;
}

/**
 * Filtert die Tickets für den Servicedesk nach Ansicht und Priorität (kombiniert).
 * @param {string} ansicht 'Warteschlange', 'Offen', 'Alle' oder 'Archiv'
 * @param {string} prioritaet 'Alle' oder eine Priorität
 */
export function filtern(tickets, ansicht, prioritaet) {
    return tickets
        .filter(t => passtZurAnsicht(t, ansicht))
        .filter(t => prioritaet === 'Alle' || t.prioritaet === prioritaet);
}

function passtZurAnsicht(ticket, ansicht) {
    if (ansicht === 'Archiv') {
        return ticket.archiviert;
    }
    if (ticket.archiviert) {
        return false;
    }
    if (ansicht === 'Warteschlange') {
        return ticket.status === STATUS.NEU || ticket.status === STATUS.WIEDER_GEOEFFNET;
    }
    if (ansicht === 'Offen') {
        return ticket.status !== STATUS.GESCHLOSSEN;
    }
    return true;
}

/**
 * Sortiert eine Kopie der Liste nach Eingang (älteste zuerst) oder Priorität (dringendste zuerst).
 */
export function sortieren(tickets, nach) {
    const kopie = [...tickets];
    if (nach === 'Priorität') {
        return kopie.sort((a, b) => prioRang(a) - prioRang(b));
    }
    return kopie.sort((a, b) => a.gemeldet.localeCompare(b.gemeldet));
}

function prioRang(ticket) {
    const rang = PRIORITAETEN.indexOf(ticket.prioritaet);
    return rang === -1 ? PRIORITAETEN.length : rang;   // ohne Priorität ans Ende
}

/**
 * Fachliche Auswertung: Anzahl offener Tickets gesamt, pro Priorität und pro Bearbeiter.
 */
export function auswertung(tickets, personen) {
    const offen = tickets.filter(t => !t.archiviert && t.status !== STATUS.GESCHLOSSEN);
    return {
        offen: offen.length,
        warteschlange: filtern(tickets, 'Warteschlange', 'Alle').length,
        kritisch: offen.filter(t => t.prioritaet === 'Kritisch').length,
        proBearbeiter: personen
            .filter(p => p.rolle === ROLLEN.BEARBEITER)
            .map(p => ({ name: p.name, anzahl: offen.filter(t => t.bearbeiterId === p.id).length }))
    };
}
