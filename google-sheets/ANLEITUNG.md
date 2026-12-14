# Ergebnisse direkt in Google Sheets

Jede Bewertung wird sofort an eine Google-Tabelle geschickt. Wenn kein Netz da ist, bleibt sie auf dem
Gerät in einer Warteschlange und wird später gesendet. Die Expertinnen und Experten müssen nichts mehr
zuschicken. Der Datei-Export bleibt als Reserve.

## Einrichtung (ca. 10 Minuten, einmalig)

1. **Tabelle anlegen:** Auf sheets.google.com eine neue, leere Tabelle anlegen, z. B. „Nachevaluierung Ergebnisse“.
2. **Script einfügen:** In der Tabelle **Erweiterungen → Apps Script** öffnen. Den vorhandenen Code löschen
   und den kompletten Inhalt von `google-sheets/Code.gs` einfügen.
3. **Token festlegen:** In Zeile `const TOKEN = '…'` einen eigenen Wert eintragen (z. B. 20 zufällige
   Buchstaben und Ziffern). Speichern (Disketten-Symbol).
4. **Als Web-App bereitstellen:** Oben rechts **Bereitstellen → Neue Bereitstellung**.
   Zahnrad → **Web-App**. Einstellungen:
   - *Ausführen als:* **Ich**
   - *Zugriff:* **Jeder** (nicht „Jeder mit Google-Konto“, sonst können die Expertinnen und Experten nicht senden)

   **Bereitstellen** klicken, Zugriff erlauben (Google warnt „App nicht überprüft“: *Erweitert →
   Zu … wechseln*). Die angezeigte **Web-App-URL** (endet auf `/exec`) kopieren.
5. **Test:** Die URL im Browser öffnen. Es sollte `{"ok":true,"info":"Empfänger … läuft"}` erscheinen.
6. **In die Seite eintragen:** In `index.html` oben im Script:
   ```js
   const SHEETS_URL = 'https://script.google.com/macros/s/…/exec';
   const SHEETS_TOKEN = 'derselbe Wert wie in Code.gs';
   ```
   (Oder URL und Token an Claude geben, dann wird das eingetragen.)

## Update auf eine neue Version von `Code.gs` (URL bleibt gleich)

1. In der Tabelle **Erweiterungen → Apps Script** öffnen.
2. Vorher den bisherigen Wert aus `const TOKEN = '…'` kopieren.
3. Den ganzen Code durch den neuen Inhalt von `google-sheets/Code.gs` ersetzen und in `const TOKEN = '…'`
   wieder den **bisherigen** Wert eintragen. Speichern.
4. **Bereitstellen → Bereitstellungen verwalten** → Stift-Symbol (Bearbeiten) → *Version:* **Neue Version**
   → **Bereitstellen**. Nicht „Neue Bereitstellung“ wählen, sonst ändert sich die URL.
5. Test: die `/exec`-URL im Browser öffnen. Es sollte `… läuft (Version 3)` erscheinen. Dieser Aufruf bringt die
   Tabelle auch gleich auf den neuesten Stand (Protokoll in Spalten, fehlende Blätter werden aus dem Protokoll nachgetragen).

## Was in der Tabelle landet

- **Übersicht:** wird automatisch angelegt, sobald die erste Bewertung ankommt, und rechnet sich selbst aus:
  - Anzahl Bewertungen, Expertinnen/Experten, verschiedene Antworten
  - Verteilung richtig / teilweise richtig / falsch
  - Übereinstimmung der Experten mit der KI (Anteil gleicher Urteile) und eine Kreuztabelle Experten × KI
  - je Kürzel und je Frage die Verteilung der Bewertungen

  Wird das Blatt gelöscht oder verstellt: in Apps Script oben die Funktion `uebersichtNeuAnlegen` wählen
  und **Ausführen**.
- **Bewertungen:** eine Zeile pro Kürzel und Antwort, immer der aktuelle Stand. Spalten u. a. `bewertung`
  (RICHTIG / TEILWEISE RICHTIG / FALSCH), `begruendung`, `kiEntscheidung` (Urteil der KI, das die Experten
  nicht sehen) und `gleichWieKI` (ja/nein). Eine geänderte Bewertung überschreibt die Zeile, „Rückgängig“ löscht sie.
- **Protokoll:** jedes empfangene Ereignis mit Zeitstempel in einzelnen Spalten, nichts wird gelöscht. Die letzte
  Spalte `rohdaten` enthält das Ereignis zusätzlich vollständig und kann ignoriert werden. Ein Protokoll im alten
  Format (alles in einer Spalte „daten“) wird automatisch umgestellt; das Original bleibt als
  „Protokoll (altes Format)“ stehen und kann danach gelöscht werden.
- **Ergebnisse:** nur aus der ersten Version der Seite (Experten prüften das Urteil der KI). Bleibt stehen.

Fragetexte und Antworten der Testpersonen werden **nicht** übertragen, nur IDs, Bewertungen und Begründungen.

## Gut zu wissen

- Läuft noch ein altes Script, gehen neue Bewertungen nicht verloren: Sie stehen vollständig im Blatt
  „Protokoll“. Nach dem Update werden sie beim ersten Aufruf automatisch in „Bewertungen“ nachgetragen.
- Wird `Code.gs` später geändert: siehe „Update“ oben. So bleibt die URL gleich.
- Der Token steht im Klartext in der (öffentlich erreichbaren) Seite. Er hält Zufallstreffer ab, ist aber
  kein echter Schutz. Im Zweifel im Protokoll-Blatt nachsehen.
