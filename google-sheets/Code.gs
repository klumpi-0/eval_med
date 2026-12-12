/**
 * Empfänger für die Nachevaluierung → Google Sheets
 *
 * Einrichtung: siehe google-sheets/ANLEITUNG.md
 * - Tabellenblatt „Ergebnisse“: genau eine Zeile pro Kürzel + Datenpunkt (aktueller Stand,
 *   Änderungen überschreiben, „Rückgängig“ löscht die Zeile).
 * - Tabellenblatt „Protokoll“: jedes empfangene Ereignis, nichts wird gelöscht.
 */

// Beliebige Zeichenkette, z. B. 20 zufällige Buchstaben. Derselbe Wert kommt in index.html (SHEETS_TOKEN).
const TOKEN = 'HIER-EIGENEN-WERT-EINTRAGEN';

const COLS = ['schluessel', 'rater', 'id', 'datei', 'index', 'frage', 'frageUnsicher', 'fortschritt',
  'ragEntscheidung', 'urteil', 'korrekteEntscheidung', 'kommentar', 'zeitpunkt', 'dauer_s', 'empfangen'];

function doPost(e) {
  let data;
  try { data = JSON.parse(e.postData.contents); } catch (err) { return out({ ok: false, error: 'kein JSON' }); }
  if (data.token !== TOKEN) return out({ ok: false, error: 'falscher Token' });
  const events = Array.isArray(data.events) ? data.events.slice(0, 200) : [];

  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sh = blatt(ss, 'Ergebnisse', COLS);
    const log = blatt(ss, 'Protokoll', ['empfangen', 'aktion', 'rater', 'id', 'daten']);
    const now = new Date();
    const n = sh.getLastRow() - 1;
    const keys = n > 0 ? sh.getRange(2, 1, n, 1).getValues().map(r => String(r[0])) : [];

    for (const ev of events) {
      if (!ev || !ev.id || !ev.rater) continue;
      const key = String(ev.rater).trim().toLowerCase() + '|' + ev.id;
      log.appendRow([now, ev.aktion, txt(ev.rater), txt(ev.id), txt(JSON.stringify(ev))]);
      const at = keys.indexOf(key);
      if (ev.aktion === 'set') {
        const row = COLS.map(c => c === 'schluessel' ? key : c === 'empfangen' ? now : txt(ev[c]));
        if (at >= 0) sh.getRange(at + 2, 1, 1, COLS.length).setValues([row]);
        else { sh.appendRow(row); keys.push(key); }
      } else if (ev.aktion === 'undo' && at >= 0) {
        sh.deleteRow(at + 2);
        keys.splice(at, 1);
      }
    }
    return out({ ok: true, n: events.length });
  } finally {
    lock.releaseLock();
  }
}

// Aufruf der URL im Browser zeigt, ob der Empfänger läuft.
function doGet() { return out({ ok: true, info: 'Empfänger für die Nachevaluierung läuft' }); }

function blatt(ss, name, kopf) {
  let s = ss.getSheetByName(name);
  if (!s) { s = ss.insertSheet(name); s.appendRow(kopf); s.setFrozenRows(1); }
  return s;
}
// Text, der mit = + - @ beginnt, würde Sheets als Formel ausführen: absichern.
function txt(v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') return v;
  v = String(v);
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
