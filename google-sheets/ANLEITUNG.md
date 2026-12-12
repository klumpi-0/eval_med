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

## Was in der Tabelle landet

- **Ergebnisse:** eine Zeile pro Kürzel und Datenpunkt, immer der aktuelle Stand. Eine geänderte Bewertung
  überschreibt die Zeile, „Rückgängig“ löscht sie.
- **Protokoll:** jedes empfangene Ereignis mit Zeitstempel, nichts wird gelöscht.

Fragetexte und Antworten der Testpersonen werden **nicht** übertragen, nur IDs, Urteile und Kommentare.

## Gut zu wissen

- Wer schon vorher lokal bewertet hat, dessen Bewertungen werden beim nächsten Öffnen automatisch nachgesendet.
- Wird `Code.gs` später geändert: **Bereitstellen → Bereitstellungen verwalten → Bearbeiten →
  Version: Neue Version**. So bleibt die URL gleich.
- Der Token steht im Klartext in der (öffentlich erreichbaren) Seite. Er hält Zufallstreffer ab, ist aber
  kein echter Schutz. Im Zweifel im Protokoll-Blatt nachsehen.
