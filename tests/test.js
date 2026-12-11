// Einfache Tests für app.js ohne Browser. Starten mit: node tests/test.js
// Schlägt ein assert fehl, bricht das Skript ab und die CI wird rot.
const assert = require('assert');
const fs = require('fs');

// Den Browser nachbauen: localStorage und document
const speicher = {};
global.localStorage = {
    getItem: (key) => speicher[key] || null,
    setItem: (key, wert) => { speicher[key] = wert; }
};

const felder = {};
global.document = {
    getElementById: (id) => {
        if (!felder[id]) {
            felder[id] = { value: '' };
        }
        return felder[id];
    },
    createElement: () => ({})
};
felder.rolle = { value: 'Melder' };
felder.person = { value: 'Timeo' };

// app.js laden, danach sind ihre Funktionen hier verfügbar
eval(fs.readFileSync('app/app.js', 'utf8'));

function ticket(id) {
    return ladenTickets().find(t => t.id === id);
}

// Test 1: Beim Start gibt es 4 Beispiel-Tickets, nicht doppelt
assert.strictEqual(ladenTickets().length, 4);
beispieleAnlegen();
assert.strictEqual(ladenTickets().length, 4);
console.log('ok 1: Beispiel-Tickets');

// Test 2: Rollenregeln
assert.strictEqual(darfWechseln('Neu', 'Zugewiesen', 'Servicedesk'), true);
assert.strictEqual(darfWechseln('Neu', 'Zugewiesen', 'Melder'), false);
assert.strictEqual(darfWechseln('Gelöst', 'Geschlossen', 'Melder'), true);
assert.strictEqual(darfWechseln('Gelöst', 'Geschlossen', 'Bearbeiter'), false);
console.log('ok 2: Rollenregeln');

// Test 3: Falsche Rolle ändert nichts
statusWechseln(1027, 'Gelöst', 'Melder', 'Test');
assert.strictEqual(ticket(1027).status, 'Neu');
console.log('ok 3: Falsche Rolle wird abgelehnt');

// Test 4: Melder erfasst ein Ticket
felder.titel = { value: 'Maus defekt' };
felder.kategorie = { value: 'Hardware' };
felder.beschreibung = { value: 'Die Maus reagiert nicht.' };
ticketErfassen({ preventDefault: () => {} });
assert.strictEqual(ticket(1028).status, 'Neu');
assert.strictEqual(ticket(1028).titel, 'Maus defekt');
console.log('ok 4: Ticket erfassen');

// Test 5: Ganzer Ablauf mit Ticket 1027
felder.rolle.value = 'Servicedesk';
felder['prio-1027'] = { value: 'Hoch' };
felder['bearb-1027'] = { value: 'Timeo' };
zuweisen(1027);
assert.strictEqual(ticket(1027).status, 'Zugewiesen');
assert.strictEqual(ticket(1027).bearbeiter, 'Timeo');

felder.rolle.value = 'Bearbeiter';
klicken(1027, 'In Bearbeitung');
assert.strictEqual(ticket(1027).status, 'In Bearbeitung');

klicken(1027, 'Gelöst');   // ohne Kommentar: muss abgelehnt werden
assert.strictEqual(ticket(1027).status, 'In Bearbeitung');

felder.kommentar = { value: 'Papierstau entfernt' };
klicken(1027, 'Gelöst');
assert.strictEqual(ticket(1027).status, 'Gelöst');

felder.rolle.value = 'Melder';
klicken(1027, 'Geschlossen');
assert.strictEqual(ticket(1027).status, 'Geschlossen');
console.log('ok 5: Ganzer Ablauf');

console.log('Alle Tests bestanden');
