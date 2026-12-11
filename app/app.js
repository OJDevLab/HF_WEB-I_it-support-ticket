// 1. Daten: laden und speichern (localStorage)
function speichernTickets(tickets) {
    localStorage.setItem('tickets', JSON.stringify(tickets));
}

function ladenTickets() {
    const tickets = localStorage.getItem('tickets');
    if (tickets === null) {
        return [];
    } else {
        return JSON.parse(tickets);
    }
}

// 2. Beispiel-Tickets beim allerersten Start
function beispielTickets() {
    const beispielTickets = [
        {
            id: 1015, titel: 'E-Mail-Postfach voll', beschreibung: 'Ich kann keine Mails mehr empfangen.',
            kategorie: 'Software', prioritaet: 'Mittel', status: 'Zugewiesen', melder: 'Marco R.', bearbeiter: 'Timeo',
            gemeldet: '2026-12-02T14:20',
            verlauf: [
                { zeit: '2026-12-02T14:20', rolle: 'Melder', text: 'Ticket erfasst' },
                { zeit: '2026-12-04T08:30', rolle: 'Servicedesk', text: 'Priorität Mittel, Timeo zugewiesen' }
            ]
        },
        {
            id: 1019, titel: 'VPN-Verbindung bricht ab', beschreibung: 'Das VPN trennt sich alle paar Minuten.',
            kategorie: 'Netzwerk', prioritaet: 'Hoch', status: 'Gelöst', melder: 'Anna M.', bearbeiter: 'Timeo',
            gemeldet: '2026-12-01T10:00',
            verlauf: [
                { zeit: '2026-12-01T10:00', rolle: 'Melder', text: 'Ticket erfasst' },
                { zeit: '2026-12-03T16:00', rolle: 'Bearbeiter', text: 'Gelöst: VPN-Client auf Version 5.2 aktualisiert' }
            ]
        },
        {
            id: 1024, titel: 'Bildschirm flackert', beschreibung: 'Der zweite Bildschirm flackert alle paar Sekunden.',
            kategorie: 'Hardware', prioritaet: 'Hoch', status: 'In Bearbeitung', melder: 'Anna M.', bearbeiter: 'Timeo',
            gemeldet: '2026-12-03T09:05',
            verlauf: [
                { zeit: '2026-12-03T09:05', rolle: 'Melder', text: 'Ticket erfasst' },
                { zeit: '2026-12-03T14:40', rolle: 'Bearbeiter', text: 'gestartet' }
            ]
        },
        {
            id: 1027, titel: 'Drucker im 2. OG druckt nicht', beschreibung: 'Der Drucker zeigt Papierstau, es steckt aber kein Papier.',
            kategorie: 'Hardware', prioritaet: null, status: 'Neu', melder: 'Anna M.', bearbeiter: null,
            gemeldet: '2026-12-04T08:10',
            verlauf: [{ zeit: '2026-12-04T08:10', rolle: 'Melder', text: 'Ticket erfasst' }]
        }
    ];
    speichernTickets(beispielTickets);
}

function beispieleAnlegen() {
    if (ladenTickets().length === 0) {
        beispielTickets();
    }
}

// 3. Workflow: welche Rolle darf welchen Statuswechsel

const erlaubteWechsel = [
    // Servicedesk: verteilen oder selbst lösen
    { von: 'Neu',             nach: 'Zugewiesen',     rolle: 'Servicedesk' },
    { von: 'Wieder geöffnet', nach: 'Zugewiesen',     rolle: 'Servicedesk' },
    { von: 'Neu',             nach: 'Gelöst',         rolle: 'Servicedesk' },  // US-06

    // Bearbeiter: starten, lösen, zurückgeben
    { von: 'Zugewiesen',      nach: 'In Bearbeitung', rolle: 'Bearbeiter' },
    { von: 'In Bearbeitung',  nach: 'Gelöst',         rolle: 'Bearbeiter' },
    { von: 'Zugewiesen',      nach: 'Neu',            rolle: 'Bearbeiter' },   // US-10
    { von: 'In Bearbeitung',  nach: 'Neu',            rolle: 'Bearbeiter' },   // US-10

    // Melder: Lösung bestätigen oder ablehnen
    { von: 'Gelöst',          nach: 'Geschlossen',    rolle: 'Melder' },
    { von: 'Gelöst',          nach: 'Wieder geöffnet', rolle: 'Melder' }
];

function darfWechseln(von, nach, rolle) {
    return erlaubteWechsel.some(wechsel => wechsel.von === von && wechsel.nach === nach && wechsel.rolle === rolle);
}

function statusWechseln(id, neuerStatus, rolle, text) {
    const tickets = ladenTickets();
    const ticket = tickets.find(t => t.id === id);
    if (!ticket) {
        console.error(`Ticket mit ID ${id} nicht gefunden.`);
        return;
    }
    
    if (!darfWechseln(ticket.status, neuerStatus, rolle)) {
        console.error(`Rolle ${rolle} darf den Status von ${ticket.status} nach ${neuerStatus} nicht wechseln.`);
        return;
    }
    ticket.status = neuerStatus;
    ticket.verlauf.push({ 
        zeit: new Date().toISOString(), 
        rolle: rolle, 
        text: text });
    speichernTickets(tickets);
    return true;
}

// 4. Anzeige: Tickets ins HTML schreiben

// shortcut: fester Melder und feste Bearbeiter, weil es keinen Login gibt
const MELDER = 'Anna M.';
const BEARBEITER = ['Timeo', 'Olivier'];
const PRIORITAETEN = ['Kritisch', 'Hoch', 'Mittel', 'Tief'];

// Diese Schritte brauchen einen Kommentar (US-06, US-09, US-10)
const KOMMENTAR_PFLICHT = ['Gelöst', 'Neu'];

// Beschriftung der Buttons je nach Zielstatus
const aktionText = {
    'Zugewiesen': 'Zuweisen',
    'In Bearbeitung': 'Starten',
    'Gelöst': 'Als gelöst markieren',
    'Neu': 'An Servicedesk zurückgeben',
    'Geschlossen': 'Bestätigen',
    'Wieder geöffnet': 'Problem besteht noch'
};

// CSS-Klasse pro Status, für die Farbe des Badges
const statusKlasse = {
    'Neu': 's-neu',
    'Zugewiesen': 's-zugewiesen',
    'In Bearbeitung': 's-bearbeitung',
    'Gelöst': 's-geloest',
    'Geschlossen': 's-geschlossen',
    'Wieder geöffnet': 's-wieder'
};

// Was gerade angezeigt wird
const zustand = {
    detailId: null,          // Ticket in der Detailansicht, sonst null
    melderSeite: 'melden',   // 'melden' oder 'meine'
    melderFilter: 'Offen',   // 'Offen', 'Erledigt' oder 'Alle'
    sdFilterStatus: 'Warteschlange',
    sdFilterPrio: 'Alle',
    meldung: ''              // Rückmeldung nach einer Aktion
};

function setzen(name, wert) {
    zustand[name] = wert;
    anzeigen();
}

function aktuelleRolle() {
    return document.getElementById('rolle').value;
}

function aktuellePerson() {
    return document.getElementById('person').value;
}

function rolleWechseln() {
    zustand.detailId = null;
    anzeigen();
}

// Text sicher ins HTML einsetzen: aus <script> wird harmloser Text (Schutz vor XSS)
function esc(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function datum(iso) {
    return new Date(iso).toLocaleString('de-CH', { dateStyle: 'short', timeStyle: 'short' });
}

function statusBadge(status) {
    return `<span class="badge ${statusKlasse[status]}">${status}</span>`;
}

function prioBadge(prioritaet) {
    if (!prioritaet) {
        return '';
    }
    return `<span class="badge p-${prioritaet.toLowerCase()}">${prioritaet}</span>`;
}

function titelLink(t) {
    return `<button class="link" onclick="setzen('detailId', ${t.id})">${esc(t.titel)}</button>`;
}

// Buttons für alle Wechsel, die die aktuelle Rolle bei diesem Ticket darf.
// mitKommentar = false: nur Schritte ohne Kommentarpflicht (für Listen)
function aktionen(t, mitKommentar) {
    return erlaubteWechsel
        .filter(w => w.von === t.status && w.rolle === aktuelleRolle())
        .filter(w => w.nach !== 'Zugewiesen')   // Zuweisen läuft über die Warteschlange
        .filter(w => mitKommentar || !KOMMENTAR_PFLICHT.includes(w.nach))
        .map(w => `<button onclick="klicken(${t.id}, '${w.nach}')">${aktionText[w.nach]}</button>`)
        .join(' ');
}

function letzterSchritt(t) {
    return t.verlauf[t.verlauf.length - 1].text;
}

// --- Aktionen ---

function klicken(id, nach) {
    const feld = document.getElementById('kommentar');
    const kommentar = feld ? feld.value.trim() : '';
    if (KOMMENTAR_PFLICHT.includes(nach) && !kommentar) {
        setzen('meldung', 'Bitte zuerst einen Kommentar schreiben.');
        return;
    }
    const text = kommentar ? `${aktionText[nach]}: ${kommentar}` : aktionText[nach];
    if (!statusWechseln(id, nach, aktuelleRolle(), text)) {
        setzen('meldung', 'Dieser Schritt ist für deine Rolle nicht erlaubt.');
        return;
    }
    if (nach === 'Neu') {
        // zurückgegeben: wieder ohne Bearbeiter in die Warteschlange
        const tickets = ladenTickets();
        tickets.find(t => t.id === id).bearbeiter = null;
        speichernTickets(tickets);
        zustand.detailId = null;
    }
    setzen('meldung', `Ticket #${id}: ${nach}.`);
}

function zuweisen(id) {
    const prioritaet = document.getElementById(`prio-${id}`).value;
    const bearbeiter = document.getElementById(`bearb-${id}`).value;
    if (!prioritaet || !bearbeiter) {
        setzen('meldung', 'Bitte Priorität und Bearbeiter wählen.');
        return;
    }
    const tickets = ladenTickets();
    const ticket = tickets.find(t => t.id === id);
    if (!darfWechseln(ticket.status, 'Zugewiesen', 'Servicedesk')) {
        setzen('meldung', 'Dieses Ticket kann nicht zugewiesen werden.');
        return;
    }
    ticket.prioritaet = prioritaet;
    ticket.bearbeiter = bearbeiter;
    speichernTickets(tickets);
    statusWechseln(id, 'Zugewiesen', 'Servicedesk', `Priorität ${prioritaet}, ${bearbeiter} zugewiesen`);
    setzen('meldung', `Ticket #${id} an ${bearbeiter} zugewiesen.`);
}

function kommentarSpeichern(id) {
    const kommentar = document.getElementById('kommentar').value.trim();
    if (!kommentar) {
        setzen('meldung', 'Der Kommentar ist leer.');
        return;
    }
    const tickets = ladenTickets();
    tickets.find(t => t.id === id).verlauf.push({
        zeit: new Date().toISOString(),
        rolle: aktuelleRolle(),
        text: `Kommentar: ${kommentar}`
    });
    speichernTickets(tickets);
    setzen('meldung', 'Kommentar gespeichert.');
}

function ticketErfassen(event) {
    event.preventDefault(); // Seite nicht neu laden
    const tickets = ladenTickets();
    const jetzt = new Date().toISOString();
    const id = Math.max(0, ...tickets.map(t => t.id)) + 1;
    tickets.push({
        id: id,
        titel: document.getElementById('titel').value.trim(),
        beschreibung: document.getElementById('beschreibung').value.trim(),
        kategorie: document.getElementById('kategorie').value,
        prioritaet: null,
        status: 'Neu',
        melder: MELDER,
        bearbeiter: null,
        gemeldet: jetzt,
        verlauf: [{ zeit: jetzt, rolle: 'Melder', text: 'Ticket erfasst' }]
    });
    speichernTickets(tickets);
    zustand.melderSeite = 'meine';
    setzen('meldung', `Ticket #${id} gespeichert. Status: Neu.`);
}

// --- Ansichten ---

function melderAnsicht() {
    const tabs = `
        <nav class="tabs">
            <button class="${zustand.melderSeite === 'melden' ? 'aktiv' : ''}" onclick="setzen('melderSeite', 'melden')">Problem melden</button>
            <button class="${zustand.melderSeite === 'meine' ? 'aktiv' : ''}" onclick="setzen('melderSeite', 'meine')">Meine Tickets</button>
        </nav>`;

    if (zustand.melderSeite === 'melden') {
        return tabs + `
            <h1>Problem melden</h1>
            <form class="karte" onsubmit="ticketErfassen(event)">
                <label for="titel">Titel *</label>
                <input id="titel" required>
                <label for="kategorie">Kategorie *</label>
                <select id="kategorie" required>
                    <option value="">Bitte wählen</option>
                    <option>Hardware</option>
                    <option>Software</option>
                    <option>Netzwerk</option>
                    <option>Zugang</option>
                </select>
                <label for="beschreibung">Beschreibung *</label>
                <textarea id="beschreibung" rows="5" required></textarea>
                <button type="submit">Ticket senden</button>
                <small>* Pflichtfeld</small>
            </form>`;
    }

    const meine = ladenTickets()
        .filter(t => t.melder === MELDER)
        .sort((a, b) => b.gemeldet.localeCompare(a.gemeldet));   // neueste zuerst
    const offen = meine.filter(t => t.status !== 'Geschlossen');
    const erledigt = meine.filter(t => t.status === 'Geschlossen');
    const sichtbar = { 'Offen': offen, 'Erledigt': erledigt, 'Alle': meine }[zustand.melderFilter];

    // Gelöste Tickets warten auf Bestätigung (US-03)
    const zuBestaetigen = meine
        .filter(t => t.status === 'Gelöst')
        .map(t => `
            <div class="karte hinweis">
                <strong>#${t.id} ${esc(t.titel)}: gelöst</strong>
                <p>${esc(letzterSchritt(t))}. Ist das Problem behoben?</p>
                ${aktionen(t, false)}
            </div>`)
        .join('');

    const filter = ['Offen', 'Erledigt', 'Alle']
        .map(f => {
            const anzahl = { 'Offen': offen, 'Erledigt': erledigt, 'Alle': meine }[f].length;
            return `<button class="${zustand.melderFilter === f ? 'aktiv' : ''}" onclick="setzen('melderFilter', '${f}')">${f} (${anzahl})</button>`;
        })
        .join(' ');

    const zeilen = sichtbar
        .map(t => `
            <tr>
                <td>#${t.id}</td>
                <td>${titelLink(t)}</td>
                <td>${t.kategorie}</td>
                <td>${datum(t.gemeldet)}</td>
                <td>${esc(letzterSchritt(t))}</td>
                <td>${statusBadge(t.status)}</td>
            </tr>`)
        .join('');

    return tabs + `
        <h1>Meine Tickets</h1>
        <div class="filter">${filter}</div>
        ${zuBestaetigen}
        ${sichtbar.length === 0 ? '<p class="leer">Keine Tickets in dieser Ansicht.</p>' : `
        <div class="karte tabelle">
            <table>
                <tr><th>Nr.</th><th>Titel</th><th>Kategorie</th><th>Gemeldet</th><th>Letzter Schritt</th><th>Status</th></tr>
                ${zeilen}
            </table>
        </div>`}`;
}

function servicedeskAnsicht() {
    const alle = ladenTickets();
    const warteschlange = alle.filter(t => t.status === 'Neu' || t.status === 'Wieder geöffnet');
    let sichtbar = zustand.sdFilterStatus === 'Warteschlange' ? warteschlange : alle;
    if (zustand.sdFilterPrio !== 'Alle') {
        sichtbar = sichtbar.filter(t => t.prioritaet === zustand.sdFilterPrio);
    }
    sichtbar = [...sichtbar].sort((a, b) => a.gemeldet.localeCompare(b.gemeldet));   // älteste zuerst

    const auswahl = (werte, aktuell) => werte
        .map(w => `<option ${w === aktuell ? 'selected' : ''}>${w}</option>`)
        .join('');

    const zeilen = sichtbar
        .map(t => {
            const kannZuweisen = darfWechseln(t.status, 'Zugewiesen', 'Servicedesk');
            return `
            <tr>
                <td>#${t.id}</td>
                <td>${titelLink(t)}</td>
                <td>${t.kategorie}</td>
                <td>${datum(t.gemeldet)}</td>
                <td>${statusBadge(t.status)}</td>
                <td>${kannZuweisen ? `
                    <select id="prio-${t.id}" aria-label="Priorität #${t.id}">
                        <option value="">Bitte wählen</option>${auswahl(PRIORITAETEN, t.prioritaet)}
                    </select>` : prioBadge(t.prioritaet)}</td>
                <td>${kannZuweisen ? `
                    <select id="bearb-${t.id}" aria-label="Bearbeiter #${t.id}">
                        <option value="">Bitte wählen</option>${auswahl(BEARBEITER, t.bearbeiter)}
                    </select>` : (t.bearbeiter || '')}</td>
                <td>${kannZuweisen ? `<button onclick="zuweisen(${t.id})">Zuweisen</button>` : ''}</td>
            </tr>`;
        })
        .join('');

    return `
        <h1>Warteschlange (${warteschlange.length})</h1>
        <div class="filter">
            <label for="f-status">Status</label>
            <select id="f-status" onchange="setzen('sdFilterStatus', this.value)">${auswahl(['Warteschlange', 'Alle'], zustand.sdFilterStatus)}</select>
            <label for="f-prio">Priorität</label>
            <select id="f-prio" onchange="setzen('sdFilterPrio', this.value)">${auswahl(['Alle', ...PRIORITAETEN], zustand.sdFilterPrio)}</select>
        </div>
        ${sichtbar.length === 0 ? '<p class="leer">Keine offenen Tickets in der Warteschlange.</p>' : `
        <div class="karte tabelle">
            <table>
                <tr><th>Nr.</th><th>Titel</th><th>Kategorie</th><th>Eingang</th><th>Status</th><th>Priorität</th><th>Bearbeiter</th><th></th></tr>
                ${zeilen}
            </table>
        </div>`}`;
}

function bearbeiterAnsicht() {
    const person = aktuellePerson();
    const meine = ladenTickets()
        .filter(t => t.bearbeiter === person)
        .filter(t => t.status === 'Zugewiesen' || t.status === 'In Bearbeitung')
        .sort((a, b) => PRIORITAETEN.indexOf(a.prioritaet) - PRIORITAETEN.indexOf(b.prioritaet));   // dringendste zuerst

    const karten = meine
        .map(t => `
            <div class="karte aufgabe">
                ${prioBadge(t.prioritaet)}
                <div class="wachsen">
                    <strong>#${t.id} ${esc(t.titel)}</strong>
                    <p class="leise">${t.kategorie}, Melder: ${esc(t.melder)}, gemeldet ${datum(t.gemeldet)}</p>
                </div>
                ${statusBadge(t.status)}
                ${aktionen(t, false)}
                <button class="zweit" onclick="setzen('detailId', ${t.id})">Öffnen</button>
            </div>`)
        .join('');

    return `
        <h1>Meine Aufgaben (${meine.length})</h1>
        ${meine.length === 0 ? '<p class="leer">Keine offenen Aufgaben.</p>' : karten}`;
}

function detailAnsicht() {
    const t = ladenTickets().find(x => x.id === zustand.detailId);
    const rolle = aktuelleRolle();
    const darfKommentieren = rolle === 'Servicedesk' || rolle === 'Bearbeiter';
    const knoepfe = aktionen(t, true);

    const verlauf = t.verlauf
        .map(v => `<li><span class="leise">${datum(v.zeit)}</span> <strong>${v.rolle}:</strong> ${esc(v.text)}</li>`)
        .join('');

    return `
        <button class="link" onclick="setzen('detailId', null)">← Zurück</button>
        <h1>#${t.id} ${esc(t.titel)} ${statusBadge(t.status)} ${prioBadge(t.prioritaet)}</h1>
        <div class="spalten">
            <div class="wachsen">
                <div class="karte">
                    <dl>
                        <div><dt>Kategorie</dt><dd>${t.kategorie}</dd></div>
                        <div><dt>Melder</dt><dd>${esc(t.melder)}</dd></div>
                        <div><dt>Bearbeiter</dt><dd>${t.bearbeiter || 'noch keiner'}</dd></div>
                        <div><dt>Gemeldet</dt><dd>${datum(t.gemeldet)}</dd></div>
                    </dl>
                    <h2>Beschreibung</h2>
                    <p>${esc(t.beschreibung)}</p>
                </div>
                <div class="karte">
                    <h2>Verlauf</h2>
                    <ol class="verlauf">${verlauf}</ol>
                </div>
            </div>
            ${knoepfe || darfKommentieren ? `
            <aside class="karte">
                <h2>Aktionen</h2>
                ${darfKommentieren ? `
                <label for="kommentar">Kommentar</label>
                <textarea id="kommentar" rows="4" placeholder="Was wurde gemacht?"></textarea>` : ''}
                ${knoepfe}
                ${darfKommentieren ? `<button class="zweit" onclick="kommentarSpeichern(${t.id})">Kommentar speichern</button>` : ''}
            </aside>` : ''}
        </div>`;
}

function anzeigen() {
    const rolle = aktuelleRolle();
    document.getElementById('person').hidden = rolle !== 'Bearbeiter';

    let html = zustand.meldung ? `<p class="meldung" role="status">${esc(zustand.meldung)}</p>` : '';
    zustand.meldung = '';   // Meldung nur einmal zeigen

    if (zustand.detailId !== null) {
        html += detailAnsicht();
    } else if (rolle === 'Melder') {
        html += melderAnsicht();
    } else if (rolle === 'Servicedesk') {
        html += servicedeskAnsicht();
    } else {
        html += bearbeiterAnsicht();
    }
    document.getElementById('app').innerHTML = html;
}

// 5. Start: was beim Öffnen der Seite passiert
beispieleAnlegen();
anzeigen();
