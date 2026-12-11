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
function aktuelleRolle() {
    return document.getElementById('rolle').value;
}

function ticketsAnzeigen() {
    const rolle = aktuelleRolle();
    document.getElementById('formular').hidden = rolle !== 'Melder';
    const liste = document.getElementById('ticket-list');
    liste.innerHTML = ladenTickets()
        .map(t => {
            // nur die Wechsel, die diese Rolle bei diesem Status darf
            const buttons = erlaubteWechsel
                .filter(w => w.von === t.status && w.rolle === rolle)
                .map(w => `<button onclick="klicken(${t.id}, '${w.nach}')">${w.nach}</button>`)
                .join(' ');
            return `<p>#${t.id} · ${esc(t.titel)} <span class="status">${t.status}</span><br>${buttons}</p>`;
        })
        .join('');
}

// Text sicher ins HTML einsetzen: aus <script> wird harmloser Text (Schutz vor XSS)
function esc(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function klicken(id, nach) {
    statusWechseln(id, nach, aktuelleRolle(), `Status auf ${nach} gesetzt`);
    ticketsAnzeigen();
}

function ticketErfassen(event) {
    event.preventDefault(); // Seite nicht neu laden
    const tickets = ladenTickets();
    const jetzt = new Date().toISOString();
    tickets.push({
        id: Math.max(0, ...tickets.map(t => t.id)) + 1,
        titel: document.getElementById('titel').value,
        beschreibung: document.getElementById('beschreibung').value,
        kategorie: document.getElementById('kategorie').value,
        prioritaet: null,
        status: 'Neu',
        melder: 'Melder',
        bearbeiter: null,
        gemeldet: jetzt,
        verlauf: [{ zeit: jetzt, rolle: 'Melder', text: 'Ticket erfasst' }]
    });
    speichernTickets(tickets);
    event.target.reset();
    ticketsAnzeigen();
}

// 5. Start: was beim Öffnen der Seite passiert
beispieleAnlegen();
ticketsAnzeigen();
document.getElementById('rolle').addEventListener('change', ticketsAnzeigen);
document.getElementById('formular').addEventListener('submit', ticketErfassen);
