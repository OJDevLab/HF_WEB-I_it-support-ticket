// Einfache Tests der App-Logik ohne Browser. Starten mit: node tests/test.js
// Schlägt ein assert fehl, bricht das Skript ab und die CI wird rot.
import assert from 'node:assert';
import fs from 'node:fs';
import { STATUS, ROLLEN } from '../app/js/konstanten.js';
import { darfWechseln, statusWechseln, zuweisen, neuesTicket, aendern, archivieren, filtern, sortieren, auswertung } from '../app/js/workflow.js';
import { ticketPruefen, zuweisungPruefen, kommentarPruefen } from '../app/js/validierung.js';

// Startdaten wie in der App laden
const daten = JSON.parse(fs.readFileSync('app/data/startdaten.json', 'utf8'));
const ticket = (id) => daten.tickets.find(t => t.id === id);

// Test 1: Startdaten
assert.ok(daten.tickets.length >= 10, 'mindestens 10 Testdatensätze');
const ids = daten.tickets.map(t => t.id);
assert.strictEqual(new Set(ids).size, ids.length, 'IDs sind eindeutig');
for (const t of daten.tickets) {
    assert.ok(daten.personen.some(p => p.id === t.melderId), `Melder von #${t.id} existiert`);
    assert.ok(Object.values(STATUS).includes(t.status), `Status von #${t.id} ist gültig`);
}
console.log('ok 1: Startdaten');

// Test 2: Rollenregeln
assert.strictEqual(darfWechseln(STATUS.NEU, STATUS.ZUGEWIESEN, ROLLEN.SERVICEDESK), true);
assert.strictEqual(darfWechseln(STATUS.NEU, STATUS.ZUGEWIESEN, ROLLEN.MELDER), false);
assert.strictEqual(darfWechseln(STATUS.GELOEST, STATUS.GESCHLOSSEN, ROLLEN.MELDER), true);
assert.strictEqual(darfWechseln(STATUS.GELOEST, STATUS.GESCHLOSSEN, ROLLEN.BEARBEITER), false);
assert.strictEqual(darfWechseln(STATUS.GESCHLOSSEN, STATUS.NEU, ROLLEN.SERVICEDESK), false);
console.log('ok 2: Rollenregeln');

// Test 3: Unzulässiger Übergang ändert nichts
assert.strictEqual(statusWechseln(ticket(1001), STATUS.GESCHLOSSEN, ROLLEN.MELDER, 'Test'), false);
assert.strictEqual(ticket(1001).status, STATUS.NEU);
assert.strictEqual(ticket(1001).verlauf.length, 1);
console.log('ok 3: Unzulässiger Übergang wird verhindert');

// Test 4: Validierung
const gut = { titel: 'Maus defekt', beschreibung: 'Die Maus reagiert gar nicht mehr.', kategorie: 'Hardware' };
assert.deepStrictEqual(ticketPruefen(gut), {});
assert.ok(ticketPruefen({ ...gut, titel: 'Mau' }).titel);
assert.ok(ticketPruefen({ ...gut, titel: '12345' }).titel);
assert.ok(ticketPruefen({ ...gut, kategorie: '' }).kategorie);
assert.ok(ticketPruefen({ ...gut, beschreibung: 'kaputt' }).beschreibung);
assert.ok(zuweisungPruefen('', 5).prioritaet);
assert.ok(zuweisungPruefen('Hoch', 0).bearbeiter);
assert.ok(kommentarPruefen(''));
console.log('ok 4: Validierung');

// Test 5: Ganzer Ablauf mit einem neuen Ticket
const neu = neuesTicket(gut, 1, daten.tickets);
daten.tickets.push(neu);
assert.strictEqual(neu.status, STATUS.NEU);
assert.strictEqual(neu.id, Math.max(...ids) + 1);
const lena = daten.personen.find(p => p.name === 'Lena Brunner');
assert.strictEqual(zuweisen(neu, 'Hoch', lena), true);
assert.strictEqual(neu.bearbeiterId, lena.id);
assert.strictEqual(statusWechseln(neu, STATUS.IN_BEARBEITUNG, ROLLEN.BEARBEITER, 'Starten'), true);
assert.strictEqual(statusWechseln(neu, STATUS.GELOEST, ROLLEN.BEARBEITER, 'Maus ersetzt'), true);
assert.strictEqual(statusWechseln(neu, STATUS.GESCHLOSSEN, ROLLEN.MELDER, 'Bestätigen'), true);
assert.strictEqual(neu.verlauf.length, 5);
assert.ok(neu.verlauf.every(v => v.zeit && v.rolle), 'jeder Schritt hat Zeit und Rolle');
console.log('ok 5: Ganzer Ablauf');

// Test 6: Zurückgeben entfernt den Bearbeiter
assert.strictEqual(statusWechseln(ticket(1004), STATUS.NEU, ROLLEN.BEARBEITER, 'Falsches Team'), true);
assert.strictEqual(ticket(1004).bearbeiterId, null);
console.log('ok 6: Zurückgeben');

// Test 7: Ändern nur bei Neu, Archivieren nur bei Geschlossen
assert.strictEqual(aendern(ticket(1002), { ...gut, titel: 'Passwort gesperrt' }, ROLLEN.MELDER), true);
assert.strictEqual(ticket(1002).titel, 'Passwort gesperrt');
assert.strictEqual(aendern(ticket(1006), gut, ROLLEN.MELDER), false);
assert.strictEqual(archivieren(ticket(1001), ROLLEN.SERVICEDESK), false);
assert.strictEqual(archivieren(ticket(1010), ROLLEN.SERVICEDESK), true);
assert.strictEqual(statusWechseln(ticket(1010), STATUS.NEU, ROLLEN.BEARBEITER, 'x'), false);
console.log('ok 7: Ändern und Archivieren');

// Test 8: Filtern, Sortieren, Auswertung
const warteschlange = filtern(daten.tickets, 'Warteschlange', 'Alle');
assert.ok(warteschlange.every(t => t.status === STATUS.NEU || t.status === STATUS.WIEDER_GEOEFFNET));
assert.ok(filtern(daten.tickets, 'Offen', 'Kritisch').every(t => t.prioritaet === 'Kritisch'));
assert.ok(filtern(daten.tickets, 'Archiv', 'Alle').some(t => t.id === 1010));
assert.strictEqual(sortieren(daten.tickets, 'Priorität')[0].prioritaet, 'Kritisch');
const zahlen = auswertung(daten.tickets, daten.personen);
const vonHand = daten.tickets.filter(t => !t.archiviert && t.status !== STATUS.GESCHLOSSEN).length;
assert.strictEqual(zahlen.offen, vonHand);
console.log('ok 8: Filtern, Sortieren, Auswertung');

console.log('Alle Tests bestanden');
