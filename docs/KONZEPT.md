# Dartzähler-App: Technikkonzept (Stand Dezember 2026)

„Wurflinie" ist ein Arbeitstitel, noch ohne Marken- und Store-Prüfung.

## Empfehlung
| Bereich | Wahl | Grund |
|---|---|---|
| Sprache | TypeScript | Eine Codebasis für Android und iOS; `prototype/engine.js` ist direkt übernehmbar |
| App | React Native mit Expo | iOS-Builds in der Cloud auch ohne Mac, native Module für Kamera, Käufe, Haptik |
| Scheibe | react-native-svg | Gleiche Geometrie wie im Prototyp |
| Speicher | expo-sqlite, lokal zuerst | Zählen muss ohne Netz funktionieren |
| Konto und Sync (später) | Supabase, EU-Region | Nur für Geräteabgleich und Online-Spiele nötig |
| Käufe (später) | RevenueCat | Kapselt App Store und Google Play, prüft Belege, verwaltet Freischaltungen |

Alternative: Flutter (Dart). Ebenfalls geeignet, die Spiellogik müsste aber neu geschrieben werden.

## APIs
- Fürs Zählen, für Regeln, Finishes, Bots und Statistik wird keine externe API gebraucht.
- Autodarts und Scolia (automatische Scoring-Hardware): In einer kurzen Suche war keine offizielle öffentliche API zu finden. Partnerschaft direkt anfragen.
- Kamera-Scoring mit dem Handy: eigenes Bilderkennungsmodell auf dem Gerät. Größter Einzelaufwand, deshalb eigene spätere Phase.
- Profi-Ergebnisse: Sportradar bietet eine kommerzielle Darts-API, nur bei Bedarf.

## Kosten der Käufe
- RevenueCat: kostenlos bis 2.500 $ erfasstem Monatsumsatz, danach 1 % (revenuecat.com/pricing).
- Apple EU ab 1.10.2026: 15 % im Small Business Program, sonst 26 %. Google-Gebühren sind noch zu prüfen.

## Vorschlag Gratis / Pro
Gratis: Punkteingabe, Werte-Ansicht, X01, Cricket, lokale Spieler, Grundstatistik.
Pro (Abo oder Einmalkauf): Trainingsmodi, Langzeitstatistik und Trefferkarte, starke Bots, Designs, Cloud-Sync, später Kamera-Scoring.
Im Code: Jede Funktion fragt eine zentrale Freischaltungsliste ab, nie direkt den Kaufstatus.

## Architekturregel
Ein Spiel ist Konfiguration plus Liste der Würfe; der Stand wird daraus berechnet. Rückgängig, Korrektur, Statistik und Sync nutzen dieselbe Liste.

## Phasen
1. Prototyp abstimmen
2. Expo-App mit gleichem Umfang, Test auf echten Geräten
3. Statistik ausbauen, Sprachansage, Käufe
4. Konto, Sync, Online-Spiele
5. Kamera-Scoring

## Prototyp starten
`cd prototype && python3 -m http.server` und im Browser öffnen. Regeltests: `npm test`.
