// Start und Steuerung: hält den Zustand der Oberfläche, reagiert auf Klicks und Formulare.

import { STATUS, ROLLEN, KOMMENTAR_PFLICHT, AKTION_TEXT } from './konstanten.js';
import { speichern, laden, startdatenLaden, loeschen } from './daten.js';
import { statusWechseln, zuweisen, neuesTicket, aendern, archivieren, verlaufEintragen } from './workflow.js';
import { ticketPruefen, zuweisungPruefen, kommentarPruefen } from './validierung.js';
import { melderAnsicht, servicedeskAnsicht, bearbeiterAnsicht, detailAnsicht, ladeAnsicht, meldungHtml } from './ansicht.js';

const app = document.getElementById('app');
const rolleAuswahl = document.getElementById('rolle');
const personAuswahl = document.getElementById('person');

// Was gerade angezeigt wird
const zustand = {
    daten: null,
    detailId: null,
    aendern: false,
    melderSeite: 'melden',
    melderFilter: 'Offen',
    sdAnsicht: 'Warteschlange',
    sdPrio: 'Alle',
    sdSortierung: 'Eingang',
    meldung: { text: '', fehler: false },
    eingabe: leereEingabe(),
    fehler: {},
    kommentar: '',
    zuweisung: { id: null, fehler: {} }
};

function leereEingabe() {
    return { titel: '', beschreibung: '', kategorie: '' };
}

// ---------- Anzeige ----------

function aktuellePerson() {
    return zustand.daten.personen.find(p => p.id === Number(personAuswahl.value));
}

function personenAuswahlFuellen() {
    const passende = zustand.daten.personen.filter(p => p.rolle === rolleAuswahl.value);
    personAuswahl.replaceChildren(...passende.map(p => new Option(p.name, p.id)));
}

/**
 * Zeichnet die Ansicht der aktuellen Rolle neu. Die Meldung erscheint nur einmal.
 */
function anzeigen() {
    const sicht = { daten: zustand.daten, zustand: zustand, rolle: rolleAuswahl.value, person: aktuellePerson() };
    let html = meldungHtml(zustand.meldung);
    if (zustand.detailId !== null) {
        html += detailAnsicht(sicht);
    } else if (sicht.rolle === ROLLEN.MELDER) {
        html += melderAnsicht(sicht);
    } else if (sicht.rolle === ROLLEN.SERVICEDESK) {
        html += servicedeskAnsicht(sicht);
    } else {
        html += bearbeiterAnsicht(sicht);
    }
    app.innerHTML = html;
    zustand.meldung = { text: '', fehler: false };
}

function melden(text, fehler = false) {
    zustand.meldung = { text: text, fehler: fehler };
}

function speichernUndAnzeigen(text) {
    speichern(zustand.daten);
    melden(text);
    anzeigen();
}

function ticketFinden(id) {
    return zustand.daten.tickets.find(t => t.id === id);
}

// ---------- Aktionen ----------

function wechseln(id, nach) {
    const kommentar = zustand.kommentar.trim();
    if (KOMMENTAR_PFLICHT.includes(nach) && kommentarPruefen(kommentar)) {
        zustand.fehler = { kommentar: kommentarPruefen(kommentar) };
        melden('Für diesen Schritt ist ein Kommentar nötig.', true);
        anzeigen();
        return;
    }
    const text = kommentar ? `${AKTION_TEXT[nach]}: ${kommentar}` : AKTION_TEXT[nach];
    if (!statusWechseln(ticketFinden(id), nach, rolleAuswahl.value, text)) {
        melden('Dieser Schritt ist für Ihre Rolle nicht erlaubt.', true);
        anzeigen();
        return;
    }
    if (nach === STATUS.NEU) {
        zustand.detailId = null;   // zurückgegeben: Ticket gehört nicht mehr dem Bearbeiter
    }
    zustand.kommentar = '';
    zustand.fehler = {};
    speichernUndAnzeigen(`Ticket #${id}: ${nach}.`);
}

function zuweisenAusZeile(id) {
    const prioritaet = document.getElementById(`prio-${id}`).value;
    const bearbeiterId = Number(document.getElementById(`bearb-${id}`).value);
    const fehler = zuweisungPruefen(prioritaet, bearbeiterId);
    zustand.zuweisung = { id: id, fehler: fehler };
    if (Object.keys(fehler).length > 0) {
        melden('Bitte Priorität und Bearbeiter wählen.', true);
        anzeigen();
        return;
    }
    const bearbeiter = zustand.daten.personen.find(p => p.id === bearbeiterId);
    if (!zuweisen(ticketFinden(id), prioritaet, bearbeiter)) {
        melden('Dieses Ticket kann nicht zugewiesen werden.', true);
        anzeigen();
        return;
    }
    speichernUndAnzeigen(`Ticket #${id} an ${bearbeiter.name} zugewiesen.`);
}

function kommentieren(id) {
    const kommentar = zustand.kommentar.trim();
    const fehler = kommentarPruefen(kommentar);
    if (fehler) {
        zustand.fehler = { kommentar: fehler };
        anzeigen();
        return;
    }
    verlaufEintragen(ticketFinden(id), rolleAuswahl.value, `Kommentar: ${kommentar}`);
    zustand.kommentar = '';
    zustand.fehler = {};
    speichernUndAnzeigen('Kommentar gespeichert.');
}

function aendernStarten(id) {
    const ticket = ticketFinden(id);
    zustand.aendern = true;
    zustand.fehler = {};
    zustand.eingabe = { titel: ticket.titel, beschreibung: ticket.beschreibung, kategorie: ticket.kategorie };
    anzeigen();
}

function archivierenAus(id) {
    if (!archivieren(ticketFinden(id), rolleAuswahl.value)) {
        melden('Nur geschlossene Tickets können archiviert werden.', true);
        anzeigen();
        return;
    }
    speichernUndAnzeigen(`Ticket #${id} archiviert. Es steht jetzt unter „Archiv“.`);
}

// ---------- Formulare ----------

function eingabeLesen(form) {
    return {
        titel: form.titel.value.trim(),
        beschreibung: form.beschreibung.value.trim(),
        kategorie: form.kategorie.value
    };
}

function formularAbsenden(form) {
    const eingabe = eingabeLesen(form);
    const fehler = ticketPruefen(eingabe);
    zustand.eingabe = eingabe;
    zustand.fehler = fehler;
    if (Object.keys(fehler).length > 0) {
        melden('Bitte die markierten Felder korrigieren.', true);
        anzeigen();
        return;
    }
    form.querySelector('button[type="submit"]').disabled = true;   // kein doppeltes Absenden
    if (form.dataset.form === 'neu') {
        ticketAnlegen(eingabe);
    } else {
        ticketAendern(eingabe);
    }
}

function ticketAnlegen(eingabe) {
    const ticket = neuesTicket(eingabe, aktuellePerson().id, zustand.daten.tickets);
    zustand.daten.tickets.push(ticket);
    zustand.eingabe = leereEingabe();
    zustand.melderSeite = 'meine';
    speichernUndAnzeigen(`Ticket #${ticket.id} gespeichert. Status: Neu.`);
}

function ticketAendern(eingabe) {
    if (!aendern(ticketFinden(zustand.detailId), eingabe, rolleAuswahl.value)) {
        melden('Das Ticket wurde schon übernommen und kann nicht mehr geändert werden.', true);
    }
    zustand.aendern = false;
    zustand.eingabe = leereEingabe();
    speichernUndAnzeigen(`Ticket #${zustand.detailId} geändert.`);
}

// ---------- Ereignisse ----------

const aktionen = {
    oeffnen: (id) => { zustand.detailId = id; zustand.kommentar = ''; zustand.fehler = {}; anzeigen(); },
    zurueck: () => { zustand.detailId = null; zustand.aendern = false; anzeigen(); },
    abbrechen: () => { zustand.aendern = false; zustand.fehler = {}; anzeigen(); },
    melderSeite: (id, nach) => { zustand.melderSeite = nach; anzeigen(); },
    melderFilter: (id, nach) => { zustand.melderFilter = nach; anzeigen(); },
    wechseln: wechseln,
    zuweisen: zuweisenAusZeile,
    kommentieren: kommentieren,
    aendernStarten: aendernStarten,
    archivieren: archivierenAus,
    neuLaden: () => start()
};

function klickVerarbeiten(event) {
    const knopf = event.target.closest('button[data-aktion]');
    if (!knopf) {
        return;
    }
    const kommentarFeld = document.getElementById('kommentar');
    if (kommentarFeld) {
        zustand.kommentar = kommentarFeld.value;   // Eingabe behalten, falls neu gezeichnet wird
    }
    aktionen[knopf.dataset.aktion](Number(knopf.dataset.id), knopf.dataset.nach);
}

function filterVerarbeiten(event) {
    const name = event.target.dataset.filter;
    if (name) {
        zustand[name] = event.target.value;
        anzeigen();
    }
}

function rolleWechseln() {
    personenAuswahlFuellen();
    personWechseln();
}

function personWechseln() {
    zustand.detailId = null;
    zustand.aendern = false;
    zustand.fehler = {};
    anzeigen();
}

// ---------- Start ----------

/**
 * Lädt die Daten aus dem localStorage oder beim ersten Start aus der JSON-Datei.
 */
async function start() {
    zustand.daten = laden();
    if (zustand.daten === null) {
        app.innerHTML = ladeAnsicht('');
        try {
            zustand.daten = await startdatenLaden();
            speichern(zustand.daten);
        } catch (fehler) {
            app.innerHTML = ladeAnsicht(fehler.message);
            return;
        }
    }
    rolleWechseln();
}

async function zuruecksetzen() {
    loeschen();
    await start();
    if (zustand.daten !== null) {
        melden('Testdaten wurden neu geladen.');
        anzeigen();
    }
}

app.addEventListener('click', klickVerarbeiten);
app.addEventListener('change', filterVerarbeiten);
app.addEventListener('submit', (event) => {
    event.preventDefault();
    formularAbsenden(event.target);
});
rolleAuswahl.addEventListener('change', rolleWechseln);
personAuswahl.addEventListener('change', personWechseln);
document.getElementById('zuruecksetzen').addEventListener('click', zuruecksetzen);

start();
