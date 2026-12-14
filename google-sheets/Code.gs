/**
 * Empfänger für die Nachevaluierung → Google Sheets
 *
 * Einrichtung und Update: siehe google-sheets/ANLEITUNG.md
 *
 * Blätter:
 * - „Übersicht“:   rechnet sich automatisch aus „Bewertungen“ (Verteilung, Übereinstimmung mit der KI,
 *                  je Kürzel, je Frage). Wird angelegt, sobald die erste Bewertung ankommt.
 * - „Bewertungen“: genau eine Zeile pro Kürzel + Antwort (aktueller Stand; eine geänderte Bewertung
 *                  überschreibt die Zeile, „Rückgängig“ löscht sie).
 * - „Protokoll“:   jedes empfangene Ereignis, nichts wird gelöscht.
 * - „Ergebnisse“:  nur aus der ersten Version (Experten prüften das KI-Urteil); bleibt unverändert stehen.
 */

// Beliebige Zeichenkette, z. B. 20 zufällige Buchstaben. Derselbe Wert steht in index.html (SHEETS_TOKEN).
// Beim Update auf eine neue Version des Scripts: hier wieder den bisherigen Wert eintragen!
const TOKEN = 'HIER-EIGENEN-WERT-EINTRAGEN';

// Aktuelle Version: Experten bewerten die Antwort der Testperson direkt.
const SPALTEN = ['schluessel', 'kuerzel', 'id', 'frage', 'bewertung', 'begruendung', 'kiEntscheidung', 'gleichWieKI',
  'datei', 'index', 'frageUnsicher', 'zeitpunkt', 'dauer_s', 'empfangen'];
// Erste Version (Experten prüften das KI-Urteil): wird weiterhin angenommen.
const ALT_SPALTEN = ['schluessel', 'rater', 'id', 'datei', 'index', 'frage', 'frageUnsicher', 'fortschritt',
  'ragEntscheidung', 'urteil', 'korrekteEntscheidung', 'kommentar', 'zeitpunkt', 'dauer_s', 'empfangen'];
const URTEILE = ['RICHTIG', 'TEILWEISE RICHTIG', 'FALSCH'];

function doPost(e) {
  let data;
  try { data = JSON.parse(e.postData.contents); } catch (err) { return out({ ok: false, error: 'kein JSON' }); }
  if (data.token !== TOKEN) return out({ ok: false, error: 'falscher Token' });
  const events = Array.isArray(data.events) ? data.events.slice(0, 200) : [];

  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const log = blatt(ss, 'Protokoll', ['empfangen', 'aktion', 'kuerzel', 'id', 'daten']);
    const now = new Date();
    let neu = null, alt = null;

    for (const ev of events) {
      if (!ev || !ev.id || !ev.rater) continue;
      const key = String(ev.rater).trim().toLowerCase() + '|' + ev.id;
      log.appendRow([now, ev.aktion, txt(ev.rater), txt(ev.id), txt(JSON.stringify(ev))]);

      if (ev.aktion === 'bewertung' || ev.aktion === 'zurueck') {
        neu = neu || tabelle(ss, 'Bewertungen', SPALTEN);
        if (ev.aktion === 'bewertung') {
          const v = { ...ev, kuerzel: ev.rater, schluessel: key, empfangen: now,
            gleichWieKI: URTEILE.includes(ev.kiEntscheidung) ? (ev.bewertung === ev.kiEntscheidung ? 'ja' : 'nein') : '' };
          setzen(neu, key, SPALTEN.map(c => c === 'empfangen' ? now : txt(v[c])));
        } else {
          loeschen(neu, key);
        }
      } else if (ev.aktion === 'set' || ev.aktion === 'undo') {   // erste Version
        alt = alt || tabelle(ss, 'Ergebnisse', ALT_SPALTEN);
        if (ev.aktion === 'set') setzen(alt, key, ALT_SPALTEN.map(c => c === 'schluessel' ? key : c === 'empfangen' ? now : txt(ev[c])));
        else loeschen(alt, key);
      }
    }
    if (neu && !ss.getSheetByName('Übersicht')) uebersichtAnlegen(ss);
    return out({ ok: true, n: events.length });
  } finally {
    lock.releaseLock();
  }
}

// Aufruf der URL im Browser zeigt, ob der Empfänger läuft.
function doGet() { return out({ ok: true, info: 'Empfänger für die Nachevaluierung läuft (Version 2)' }); }

/* ---------- Übersicht ---------- */
// Kann auch von Hand ausgeführt werden (oben Funktion „uebersichtNeuAnlegen“ wählen → Ausführen),
// z. B. wenn das Blatt versehentlich gelöscht oder verändert wurde.
function uebersichtNeuAnlegen() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const s = ss.getSheetByName('Übersicht');
  if (s) ss.deleteSheet(s);
  blatt(ss, 'Bewertungen', SPALTEN);
  uebersichtAnlegen(ss);
}
function uebersichtAnlegen(ss) {
  const s = ss.insertSheet('Übersicht', 0);
  const B = 'Bewertungen!';
  const E = B + '$E$2:$E', G = B + '$G$2:$G', H = B + '$H$2:$H';
  const zeilen = [
    ['Übersicht: rechnet sich automatisch aus dem Blatt „Bewertungen“'],
    [''],
    ['Bewertungen gesamt', '=COUNTA(' + B + 'C2:C)'],
    ['Expertinnen/Experten', '=IFERROR(COUNTUNIQUE(' + B + 'B2:B),0)'],
    ['Verschiedene Antworten bewertet', '=IFERROR(COUNTUNIQUE(' + B + 'C2:C),0)'],
    [''],
    ['Bewertung der Experten', 'Anzahl', 'Anteil'],
    ['RICHTIG', '=COUNTIF(' + E + ',A8)', '=IFERROR(B8/$B$3,"")'],
    ['TEILWEISE RICHTIG', '=COUNTIF(' + E + ',A9)', '=IFERROR(B9/$B$3,"")'],
    ['FALSCH', '=COUNTIF(' + E + ',A10)', '=IFERROR(B10/$B$3,"")'],
    [''],
    ['Übereinstimmung Experten ↔ KI', '=IFERROR(COUNTIF(' + H + ',"ja")/(COUNTIF(' + H + ',"ja")+COUNTIF(' + H + ',"nein")),"")'],
    ['(Anteil der Bewertungen, bei denen die KI dasselbe Urteil hatte; ohne „KEINE“)'],
    [''],
    ['Experten ↓   KI →', 'RICHTIG', 'TEILWEISE RICHTIG', 'FALSCH', 'KEINE'],
  ];
  for (const u of URTEILE) {
    zeilen.push([u].concat(['B', 'C', 'D', 'E'].map(c => '=COUNTIFS(' + E + ',$A' + (zeilen.length + 1) + ',' + G + ',' + c + '$15)')));
  }
  zeilen.forEach((z, i) => s.getRange(i + 1, 1, 1, z.length).setValues([z]));

  s.getRange('G1').setValue('Je Kürzel');
  s.getRange('G2').setFormula('=IFERROR(QUERY(' + B + 'B2:H,"select B, count(C) where B is not null group by B pivot E",0),"noch keine Daten")');
  s.getRange('M1').setValue('Je Frage');
  s.getRange('M2').setFormula('=IFERROR(QUERY(' + B + 'B2:H,"select D, count(C) where D is not null group by D pivot E",0),"noch keine Daten")');

  s.getRange('A1').setFontWeight('bold').setFontSize(13);
  s.getRangeList(['A7:C7', 'A15:E15', 'G1', 'M1', 'A12']).setFontWeight('bold');
  s.getRange('A13').setFontColor('#777777').setFontSize(9);
  s.getRange('C8:C10').setNumberFormat('0%');
  s.getRange('B12').setNumberFormat('0%');
  s.setColumnWidth(1, 240);
}

/* ---------- Hilfsfunktionen ---------- */
function tabelle(ss, name, kopf) {
  const sh = blatt(ss, name, kopf);
  const n = sh.getLastRow() - 1;
  return { sh, keys: n > 0 ? sh.getRange(2, 1, n, 1).getValues().map(r => String(r[0])) : [] };
}
function setzen(t, key, zeile) {
  const at = t.keys.indexOf(key);
  if (at >= 0) t.sh.getRange(at + 2, 1, 1, zeile.length).setValues([zeile]);
  else { t.sh.appendRow(zeile); t.keys.push(key); }
}
function loeschen(t, key) {
  const at = t.keys.indexOf(key);
  if (at >= 0) { t.sh.deleteRow(at + 2); t.keys.splice(at, 1); }
}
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
