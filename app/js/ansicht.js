// Darstellung: baut das HTML der Ansichten. Ändert keine Daten.
// Jede Funktion bekommt "sicht" = { daten, zustand, rolle, person }.

import { ROLLEN, PRIORITAETEN, KATEGORIEN, STATUS, STATUS_KLASSE, AKTION_TEXT, KOMMENTAR_PFLICHT } from './konstanten.js';
import { erlaubteZiele, darfAendern, darfArchivieren, filtern, sortieren, auswertung } from './workflow.js';

// ---------- Hilfsfunktionen ----------

/**
 * Setzt Text sicher ins HTML ein: aus <script> wird harmloser Text (Schutz vor XSS).
 * @returns {string}
 */
export function esc(text) {
    const div = document.createElement('div');
    div.textContent = text ?? '';
    return div.innerHTML.replaceAll('"', '&quot;');
}

function datum(iso) {
    return new Date(iso).toLocaleString('de-CH', { dateStyle: 'short', timeStyle: 'short' });
}

function personName(daten, id) {
    const person = daten.personen.find(p => p.id === id);
    return person ? person.name : 'niemand';
}

function statusBadge(status) {
    return `<span class="badge ${STATUS_KLASSE[status]}">${status}</span>`;
}

function prioBadge(prioritaet) {
    return prioritaet ? `<span class="badge p-${prioritaet.toLowerCase()}">${prioritaet}</span>` : '';
}

function knopf(text, aktion, id = '', nach = '', klasse = '') {
    return `<button type="button" class="${klasse}" data-aktion="${aktion}" data-id="${id}" data-nach="${nach}">${text}</button>`;
}

function titelLink(ticket) {
    return knopf(esc(ticket.titel), 'oeffnen', ticket.id, '', 'link');
}

function optionen(werte, aktuell) {
    return werte.map(w => `<option ${w === aktuell ? 'selected' : ''}>${w}</option>`).join('');
}

function feldFehler(name, fehler) {
    return fehler[name] ? `<p class="feldfehler" id="fehler-${name}">${fehler[name]}</p>` : '';
}

function leer(text) {
    return `<p class="leer">${text}</p>`;
}

/**
 * Buttons für alle Wechsel, die die Rolle bei diesem Ticket darf.
 * mitKommentar = false: nur Schritte ohne Kommentarpflicht (für Listen)
 */
function aktionsKnoepfe(ticket, rolle, mitKommentar) {
    return erlaubteZiele(ticket, rolle)
        .filter(nach => nach !== STATUS.ZUGEWIESEN)   // Zuweisen läuft über die Warteschlange
        .filter(nach => mitKommentar || !KOMMENTAR_PFLICHT.includes(nach))
        .map(nach => knopf(AKTION_TEXT[nach], 'wechseln', ticket.id, nach))
        .join(' ');
}

// ---------- Formular (für Erfassen und Ändern) ----------

/**
 * Formular für ein Ticket. formName ist 'neu' oder 'aendern'.
 * @returns {string}
 */
export function ticketFormular(werte, fehler, formName) {
    const kategorien = `<option value="">Bitte wählen</option>${optionen(KATEGORIEN, werte.kategorie)}`;
    return `
        <form class="karte" data-form="${formName}" novalidate>
            <label for="titel">Titel *</label>
            <input id="titel" name="titel" type="text" maxlength="80" required value="${esc(werte.titel)}">
            ${feldFehler('titel', fehler)}
            <label for="kategorie">Kategorie *</label>
            <select id="kategorie" name="kategorie" required>${kategorien}</select>
            ${feldFehler('kategorie', fehler)}
            <label for="beschreibung">Beschreibung *</label>
            <textarea id="beschreibung" name="beschreibung" rows="5" maxlength="1000" required>${esc(werte.beschreibung)}</textarea>
            ${feldFehler('beschreibung', fehler)}
            <button type="submit">${formName === 'neu' ? 'Ticket senden' : 'Änderungen speichern'}</button>
            ${formName === 'aendern' ? knopf('Abbrechen', 'abbrechen', '', '', 'zweit') : ''}
            <small>* Pflichtfeld</small>
        </form>`;
}

// ---------- Melder ----------

function melderTabs(zustand) {
    const tab = (seite, text) =>
        `<button type="button" class="${zustand.melderSeite === seite ? 'aktiv' : ''}" data-aktion="melderSeite" data-nach="${seite}">${text}</button>`;
    return `<nav class="tabs" aria-label="Melder">${tab('melden', 'Problem melden')} ${tab('meine', 'Meine Tickets')}</nav>`;
}

function bestaetigungen(tickets) {
    return tickets
        .filter(t => t.status === STATUS.GELOEST)
        .map(t => `
            <section class="karte hinweis">
                <h2>#${t.id} ${esc(t.titel)}: gelöst</h2>
                <p>${esc(t.verlauf[t.verlauf.length - 1].text)}. Ist das Problem behoben?</p>
                ${aktionsKnoepfe(t, ROLLEN.MELDER, false)}
            </section>`)
        .join('');
}

function melderTabelle(tickets) {
    if (tickets.length === 0) {
        return leer('Keine Tickets in dieser Ansicht. Über „Problem melden“ erfassen Sie ein neues.');
    }
    const zeilen = tickets.map(t => `
        <tr>
            <td>#${t.id}</td><td>${titelLink(t)}</td><td>${t.kategorie}</td>
            <td>${datum(t.gemeldet)}</td><td>${esc(t.verlauf[t.verlauf.length - 1].text)}</td>
            <td>${statusBadge(t.status)}</td>
        </tr>`).join('');
    return `<div class="karte tabelle"><table>
        <tr><th>Nr.</th><th>Titel</th><th>Kategorie</th><th>Gemeldet</th><th>Letzter Schritt</th><th>Status</th></tr>
        ${zeilen}</table></div>`;
}

function meineTickets(sicht) {
    const meine = sicht.daten.tickets
        .filter(t => t.melderId === sicht.person.id)
        .sort((a, b) => b.gemeldet.localeCompare(a.gemeldet));   // neueste zuerst
    const gruppen = {
        'Offen': meine.filter(t => t.status !== STATUS.GESCHLOSSEN),
        'Erledigt': meine.filter(t => t.status === STATUS.GESCHLOSSEN),
        'Alle': meine
    };
    const filter = Object.keys(gruppen).map(name =>
        `<button type="button" class="${sicht.zustand.melderFilter === name ? 'aktiv' : ''}" data-aktion="melderFilter" data-nach="${name}">${name} (${gruppen[name].length})</button>`
    ).join(' ');
    return `
        <h1>Meine Tickets</h1>
        <div class="filter">${filter}</div>
        ${bestaetigungen(meine)}
        ${melderTabelle(gruppen[sicht.zustand.melderFilter])}`;
}

/**
 * Ansicht der Rolle Melder: Formular oder eigene Tickets.
 * @returns {string}
 */
export function melderAnsicht(sicht) {
    if (sicht.zustand.melderSeite === 'melden') {
        return melderTabs(sicht.zustand) + '<h1>Problem melden</h1>'
            + ticketFormular(sicht.zustand.eingabe, sicht.zustand.fehler, 'neu');
    }
    return melderTabs(sicht.zustand) + meineTickets(sicht);
}

// ---------- Servicedesk ----------

function zuweisenFelder(ticket, sicht) {
    const bearbeiter = sicht.daten.personen.filter(p => p.rolle === ROLLEN.BEARBEITER);
    const fehler = sicht.zustand.zuweisung.id === ticket.id ? sicht.zustand.zuweisung.fehler : {};
    const personOptionen = bearbeiter
        .map(p => `<option value="${p.id}" ${p.id === ticket.bearbeiterId ? 'selected' : ''}>${esc(p.name)}</option>`)
        .join('');
    return `
        <td><label for="prio-${ticket.id}" class="unsichtbar">Priorität für Ticket ${ticket.id}</label>
            <select id="prio-${ticket.id}">
            <option value="">Bitte wählen</option>${optionen(PRIORITAETEN, ticket.prioritaet)}</select>
            ${feldFehler('prioritaet', fehler)}</td>
        <td><label for="bearb-${ticket.id}" class="unsichtbar">Bearbeiter für Ticket ${ticket.id}</label>
            <select id="bearb-${ticket.id}">
            <option value="">Bitte wählen</option>${personOptionen}</select>
            ${feldFehler('bearbeiter', fehler)}</td>
        <td>${knopf('Zuweisen', 'zuweisen', ticket.id)}</td>`;
}

function servicedeskZeile(ticket, sicht) {
    const kannZuweisen = erlaubteZiele(ticket, ROLLEN.SERVICEDESK).includes(STATUS.ZUGEWIESEN);
    const rest = kannZuweisen
        ? zuweisenFelder(ticket, sicht)
        : `<td>${prioBadge(ticket.prioritaet)}</td><td>${esc(personName(sicht.daten, ticket.bearbeiterId))}</td>
           <td>${darfArchivieren(ticket, ROLLEN.SERVICEDESK) ? knopf('Archivieren', 'archivieren', ticket.id, '', 'zweit') : ''}</td>`;
    return `<tr><td>#${ticket.id}</td><td>${titelLink(ticket)}</td><td>${ticket.kategorie}</td>
        <td>${datum(ticket.gemeldet)}</td><td>${statusBadge(ticket.status)}</td>${rest}</tr>`;
}

function servicedeskFilter(zustand) {
    return `
        <div class="filter">
            <label for="f-ansicht">Anzeigen</label>
            <select id="f-ansicht" data-filter="sdAnsicht">${optionen(['Warteschlange', 'Offen', 'Alle', 'Archiv'], zustand.sdAnsicht)}</select>
            <label for="f-prio">Priorität</label>
            <select id="f-prio" data-filter="sdPrio">${optionen(['Alle', ...PRIORITAETEN], zustand.sdPrio)}</select>
            <label for="f-sort">Sortieren nach</label>
            <select id="f-sort" data-filter="sdSortierung">${optionen(['Eingang', 'Priorität'], zustand.sdSortierung)}</select>
        </div>`;
}

function auswertungsZeile(daten) {
    const zahlen = auswertung(daten.tickets, daten.personen);
    const proPerson = zahlen.proBearbeiter.map(b => `${esc(b.name)} ${b.anzahl}`).join(', ');
    return `<p class="auswertung">Offen: <strong>${zahlen.offen}</strong>, in der Warteschlange: <strong>${zahlen.warteschlange}</strong>,
        kritisch: <strong>${zahlen.kritisch}</strong>. Offen pro Bearbeiter: ${proPerson}.</p>`;
}

/**
 * Ansicht der Rolle Servicedesk: Auswertung, Filter und Tabelle.
 * @returns {string}
 */
export function servicedeskAnsicht(sicht) {
    const z = sicht.zustand;
    const liste = sortieren(filtern(sicht.daten.tickets, z.sdAnsicht, z.sdPrio), z.sdSortierung);
    const tabelle = liste.length === 0 ? leer('Keine Tickets für diese Auswahl.') : `
        <div class="karte tabelle"><table>
            <tr><th>Nr.</th><th>Titel</th><th>Kategorie</th><th>Eingang</th><th>Status</th><th>Priorität</th><th>Bearbeiter</th><th>Aktion</th></tr>
            ${liste.map(t => servicedeskZeile(t, sicht)).join('')}
        </table></div>`;
    return `<h1>${z.sdAnsicht} (${liste.length})</h1>${auswertungsZeile(sicht.daten)}${servicedeskFilter(z)}${tabelle}`;
}

// ---------- Bearbeiter ----------

function aufgabenKarte(ticket, sicht) {
    return `
        <section class="karte aufgabe">
            ${prioBadge(ticket.prioritaet)}
            <div class="wachsen">
                <h2>#${ticket.id} ${esc(ticket.titel)}</h2>
                <p class="leise">${ticket.kategorie}, Melder: ${esc(personName(sicht.daten, ticket.melderId))}, gemeldet ${datum(ticket.gemeldet)}</p>
            </div>
            ${statusBadge(ticket.status)}
            ${aktionsKnoepfe(ticket, ROLLEN.BEARBEITER, false)}
            ${knopf('Öffnen', 'oeffnen', ticket.id, '', 'zweit')}
        </section>`;
}

/**
 * Ansicht der Rolle Bearbeiter: eigene offene Aufgaben, dringendste zuerst.
 * @returns {string}
 */
export function bearbeiterAnsicht(sicht) {
    const meine = sicht.daten.tickets.filter(t => t.bearbeiterId === sicht.person.id
        && (t.status === STATUS.ZUGEWIESEN || t.status === STATUS.IN_BEARBEITUNG));
    const sortiert = sortieren(meine, 'Priorität');
    const inhalt = sortiert.length === 0
        ? leer('Keine offenen Aufgaben. Neue Tickets weist der Servicedesk zu.')
        : sortiert.map(t => aufgabenKarte(t, sicht)).join('');
    return `<h1>Meine Aufgaben (${sortiert.length})</h1>${inhalt}`;
}

// ---------- Detailansicht ----------

function detailAngaben(ticket, daten) {
    return `
        <section class="karte">
            <dl>
                <div><dt>Kategorie</dt><dd>${ticket.kategorie}</dd></div>
                <div><dt>Melder</dt><dd>${esc(personName(daten, ticket.melderId))}</dd></div>
                <div><dt>Bearbeiter</dt><dd>${esc(personName(daten, ticket.bearbeiterId))}</dd></div>
                <div><dt>Gemeldet</dt><dd>${datum(ticket.gemeldet)}</dd></div>
            </dl>
            <h2>Beschreibung</h2>
            <p>${esc(ticket.beschreibung)}</p>
        </section>`;
}

function verlaufListe(ticket) {
    const eintraege = ticket.verlauf
        .map(v => `<li><span class="leise">${datum(v.zeit)}</span> <strong>${v.rolle}:</strong> ${esc(v.text)}</li>`)
        .join('');
    return `<section class="karte"><h2>Verlauf</h2><ol class="verlauf">${eintraege}</ol></section>`;
}

function aktionsBereich(ticket, sicht) {
    const rolle = sicht.rolle;
    const darfKommentieren = rolle === ROLLEN.SERVICEDESK || rolle === ROLLEN.BEARBEITER;
    const knoepfe = aktionsKnoepfe(ticket, rolle, true)
        + (darfAendern(ticket, rolle) ? knopf('Angaben ändern', 'aendernStarten', ticket.id, '', 'zweit') : '');
    if (!knoepfe && !darfKommentieren) {
        return '';
    }
    const kommentar = darfKommentieren ? `
        <label for="kommentar">Kommentar</label>
        <textarea id="kommentar" rows="4" placeholder="Was wurde gemacht?">${esc(sicht.zustand.kommentar)}</textarea>
        ${feldFehler('kommentar', sicht.zustand.fehler)}` : '';
    const speichern = darfKommentieren ? knopf('Kommentar speichern', 'kommentieren', ticket.id, '', 'zweit') : '';
    return `<aside class="karte"><h2>Aktionen</h2>${kommentar}${knoepfe} ${speichern}</aside>`;
}

/**
 * Detailansicht eines Tickets mit Angaben, Verlauf und den erlaubten Aktionen.
 * @returns {string}
 */
export function detailAnsicht(sicht) {
    const ticket = sicht.daten.tickets.find(t => t.id === sicht.zustand.detailId);
    const kopf = `${knopf('← Zurück', 'zurueck', '', '', 'link')}
        <h1>#${ticket.id} ${esc(ticket.titel)} ${statusBadge(ticket.status)} ${prioBadge(ticket.prioritaet)}</h1>`;
    if (sicht.zustand.aendern) {
        return kopf + ticketFormular(sicht.zustand.eingabe, sicht.zustand.fehler, 'aendern');
    }
    return `${kopf}
        <div class="spalten">
            <div class="wachsen">${detailAngaben(ticket, sicht.daten)}${verlaufListe(ticket)}</div>
            ${aktionsBereich(ticket, sicht)}
        </div>`;
}

/**
 * Anzeige während die Startdaten geladen werden oder wenn das Laden scheitert.
 * @returns {string}
 */
export function ladeAnsicht(fehlertext) {
    if (!fehlertext) {
        return '<h1>IT-Support</h1><p class="leer" role="status">Daten werden geladen …</p>';
    }
    return `<h1>IT-Support</h1>
        <p class="fehler" role="alert">Die Startdaten konnten nicht geladen werden (${esc(fehlertext)}).
        Bitte die App über Docker oder einen lokalen Webserver starten, siehe README.</p>
        ${knopf('Erneut versuchen', 'neuLaden')}`;
}

/**
 * Rückmeldung nach einer Aktion.
 * @returns {string}
 */
export function meldungHtml(meldung) {
    if (!meldung.text) {
        return '';
    }
    const klasse = meldung.fehler ? 'fehler' : 'meldung';
    return `<p class="${klasse}" role="status">${esc(meldung.text)}</p>`;
}
