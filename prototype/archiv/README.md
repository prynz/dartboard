# Archivierte Designs

Original, Matchday, Athlet und Glas sind aus der App genommen, bleiben hier aber vollständig erhalten.
Der Ordner wird weder geladen noch ins Artefakt übernommen; `archiv.test.js` prüft, dass die Designs lauffähig bleiben.

Ein Design zurückholen (Beispiel Glas):

1. In `../looks.js` den Block `const glas = {…}` und seine Zeile aus `LOOKS` übernehmen.
2. In `../design.js` seine Zeilen aus `THEMES` und `BOARDS` übernehmen.
3. CSS in `../index.html` einbinden: `archiv/glas.css`, für Matchday und Athlet `archiv/matchday-athlet.css`. Original braucht keines.
