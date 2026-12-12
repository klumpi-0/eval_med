# Ergebnisse direkt in Google Forms

Jede Bewertung wird sofort als eine Formular-Antwort abgeschickt. Die Antworten landen automatisch in der
verknüpften Google-Tabelle. Wenn kein Netz da ist, bleibt die Bewertung auf dem Gerät in einer
Warteschlange und wird später gesendet. Der Datei-Export bleibt als Reserve. Programmieren muss man dafür nichts.

## Einrichtung (ca. 10 Minuten, einmalig)

1. **Formular anlegen** auf forms.google.com, leeres Formular, z. B. „Nachevaluierung Ergebnisse“.
2. **Acht Fragen anlegen**, Reihenfolge egal, **keine davon als Pflichtfeld**:

   | Fragetitel (frei wählbar) | Typ          | Stichwort für Schritt 4 |
   |---------------------------|--------------|-------------------------|
   | Kürzel                    | Kurzantwort  | `kuerzel`   |
   | Aktion                    | Kurzantwort  | `aktion`    |
   | Datenpunkt-ID             | Kurzantwort  | `id`        |
   | KI-Entscheidung           | Kurzantwort  | `ki`        |
   | Urteil                    | Kurzantwort  | `urteil`    |
   | Korrekte Entscheidung     | Kurzantwort  | `korrekt`   |
   | Kommentar                 | Absatz       | `kommentar` |
   | Details                   | Absatz       | `details`   |

3. **Einstellungen** (Zahnrad bzw. Reiter „Einstellungen“):
   - *E-Mail-Adressen erfassen:* **aus**
   - *Auf 1 Antwort beschränken:* **aus**
   - Falls ein Google-Workspace-Konto der Uni genutzt wird: *Nur Nutzer in [Organisation]* **aus**
     (sonst können externe Expertinnen und Experten nicht senden)
4. **Vorausgefüllten Link erzeugen:** Drei-Punkte-Menü oben rechts → **Vorausgefüllten Link abrufen**.
   In jede Frage ihr **Stichwort** aus der Tabelle oben eintragen (z. B. in „Kürzel“ `kuerzel`).
   **Link abrufen → Link kopieren.**
5. **In die Seite eintragen:** In `index.html` oben im Script:
   ```js
   const FORM_LINK = 'https://docs.google.com/forms/d/e/…/viewform?usp=pp_url&entry.123=kuerzel&…';
   ```
   (Oder den Link an Claude geben, dann wird er eingetragen.)
6. **Tabelle verknüpfen:** Im Formular Reiter **Antworten → In Google Sheets verknüpfen**.

## Was in der Tabelle landet

Eine Zeile pro Ereignis, mit Zeitstempel von Google:
- *Aktion* `bewertet`: eine neue oder geänderte Bewertung
- *Aktion* `rückgängig`: die Bewertung dieses Datenpunkts wurde zurückgenommen

**Für die Auswertung gilt pro Kürzel und Datenpunkt-ID die letzte Zeile.** Ist sie `rückgängig`, zählt der
Datenpunkt als nicht bewertet. Die Spalte *Details* enthält alle Felder als JSON (Datei, Index, Frage-Nr.,
Zeitpunkt, Dauer usw.), wie im bisherigen Datei-Export.

Fragetexte und Antworten der Testpersonen werden **nicht** übertragen, nur IDs, Urteile und Kommentare.

## Gut zu wissen

- Wer schon vorher lokal bewertet hat, dessen Bewertungen werden beim nächsten Öffnen automatisch nachgesendet.
- Google Forms gibt der Seite keine Rückmeldung, ob eine Antwort angekommen ist. Die Seite merkt nur, wenn
  gar keine Verbindung da war. Ist das Formular falsch eingestellt (z. B. Pflichtfeld oder Anmeldung nötig),
  gehen Antworten verloren, ohne dass jemand es merkt. **Deshalb nach der Einrichtung einmal selbst eine Karte
  bewerten und prüfen, ob die Zeile in der Tabelle erscheint.**
- Wer das Formular-Link kennt, kann auch von Hand Antworten abschicken.
