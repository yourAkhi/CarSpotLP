# CarSpot Website

Die statische Startseite in `index.html` verwendet den CarSpot-Designkatalog v1.1 vom 25. Dezember 2027. Sie lässt sich ohne Installation öffnen. Für lokale Tests der Weiterleitung und aller Links im Projektordner `python -m http.server 8080 --bind 127.0.0.1` starten und [die Startseite](http://127.0.0.1:8080/) aufrufen.

## Darstellung

- Die [Desktopansicht](mockups/carspot-desktop.png) enthält die Navigation, den App-Download, eine Fotogalerie, die Bereiche „Spots“, „Cars“ und „Community“ sowie den Kontaktbereich.
- Die [Mobilansicht](mockups/carspot-mobil.png) verwendet denselben Titel, dieselben Store-Links und dieselbe App-Aufnahme. Bis 700 px Inhaltsbreite sowie im kurzen Querformat bis 960 × 500 px bleibt die Seite auf den Download ausgerichtet. Der direkte Kontaktlink `#kontakt` zeigt auch mobil die Kontaktmöglichkeiten.
- `download/index.html` leitet bestehende Aufrufe von `/download/` auf `/#download` weiter. Mit JavaScript bleibt ein unterstützter `lang`-Parameter erhalten. Das Sprungziel begrenzt die Breite und aktiviert so auch auf einem großen Monitor die kompakte Ansicht.
- Im [Download-Dialog](mockups/carspot-download.png) führt die gewählte Plattform direkt in den jeweiligen Store. „App laden“ bietet beide an. Die QR-Codes unter `assets/store-badges/` enthalten die jeweiligen Store-URLs oder `https://carspot.gg/download/`. Bei Änderungen der Links auch die QR-Codes aktualisieren.

## Sprachauswahl

- Die [Sprachauswahl](mockups/carspot-sprache.png) übernimmt die Reihenfolge, die Landesflaggen und die Sprachcodes aus dem CarSpot-Login. Unterstützt sind Deutsch, Englisch, Türkisch, Spanisch, Französisch, Italienisch, Portugiesisch und Arabisch. Deutsch ist die Ausgangssprache. Das Menü lässt sich auch mit Pfeiltasten, Pos1, Ende, Enter und Escape bedienen.
- `language.js` merkt sich die ausgewählte Sprache im Browser unter `carspot_site_language`. Der URL-Parameter `lang` hat Vorrang, etwa in `/?lang=tr#download`. Interne Seitenlinks erhalten die Auswahl auch bei gesperrtem Speicher. Bei Arabisch wechselt die Leserichtung. Die originale App-Aufnahme bleibt auf Deutsch.
- Die deutschen Seiten funktionieren ohne JavaScript. Übersetzungen in `i18n/` verwenden die deutschen Texte als Schlüssel, getrennt nach Textknoten. Leerraum wird zusammengefasst und bedingte Trennstriche werden beim Abgleich ignoriert. Bei Textänderungen die zugehörigen Schlüssel und Übersetzungen aktualisieren. Die allgemeinen Texte liegen in `site.js`, die übrigen Wörterbücher werden nur auf der jeweiligen Seite geladen.
- Bei Änderungen der Website-Rechtstexte auch die Übersetzungen in `i18n/datenschutz.js` und `i18n/impressum.js` prüfen. Die Flaggen stammen aus `CarSpot/public/auth/flags/`, die Lizenz liegt unter `assets/flags/LICENSE.txt`.

## Quellen und Pflege

- `site-shell.css` lädt den unveränderten Stand von `CarSpot/src/design-system/tokens.css` aus `assets/tokens.css`. Die Website verwendet Manrope einschließlich des statischen 800er-Schnitts aus `CarSpot/src/assets/consent/`. Die Lizenz liegt bei den Schriftdateien.
- `responsive-home.css` regelt den Einstieg. Die Größe des Claims folgt der größeren Titelgestaltung im Handbuch. Die Store-Buttons behalten ihre vorgegebenen Proportionen.
- Die Galerie verwendet die 12 Auto- und 9 Yoshi-Motive aus `CarSpot/src/auth/authBackgrounds.ts`. Die WebP-Dateien in `assets/scenes/` stammen aus den PNG-Originalen unter `CarSpot/mockups/anmeldung-*/Originale/`. Die Nummern entsprechen denen in `CarSpot/public/auth/`. Das erste Bild steht in `index.html`. Für die breiten Motive 07, 21 und 23 ist der Ausschnitt in `responsive-home.css` angepasst.
- `hero-slideshow.js` wechselt das Motiv alle 2,5 Sekunden und lädt jeweils das nächste Bild vor. Die Galerie pausiert außerhalb des sichtbaren Bereichs, im Hintergrund und bei geöffnetem Download-Dialog. Bei reduzierter Bewegung beginnt sie pausiert. Direkt auf das Motiv tippen oder die Leertaste bei fokussiertem Bild drücken, um den Wechsel anzuhalten oder fortzusetzen. Wischgesten und Pfeiltasten wechseln das Motiv einzeln.
- Die Illustrationen für „Spots“, „Cars“ und „Community“ stammen aus `CarSpot/src/assets/spot-camera-map.webp`, `CarSpot/public/vehicle/setup/coupe.webp` und `CarSpot/src/assets/spot-properties/comments-map.webp`.
- `assets/app/fuerholzen-android.jpg` ist der bereitgestellte Original-Screenshot des Spots „Fürholzen Raststätte“ in 907 × 2015 Pixeln. Profilname und Kennzeichen sind sichtbar. Das SVG in `index.html` überlagert die obere Statusleiste mit 13:37, 5G, vollem Empfang und vollem Akku. Rahmen, Frontkamera und Seitentasten entstehen in `responsive-home.css`. [Kartenquellen](assets/app/map-credits.txt)
- Für die Vorschau sind keine Abfragen von Benutzerkonten oder Kartenservern erforderlich. Die App, die Build-Seiten, ihre Weiterleitungen und `footer-legal.css` bleiben unabhängig von den Website-Stilen.

## Prüfpunkte

Kompaktansicht und volle Ansicht bei 700 und 701 px sowie 320 × 568, 390 × 867, 430 × 932 und im Querformat prüfen. Bei 150 % Schrift und mit Systemabständen auf Umbrüche achten. Beide Stores, Escape, Rückkehr zum Auslöser, Cookie-Hinweis, Rechtslinks, Tastaturbedienung und Fotowechsel mit reduzierter Bewegung prüfen.

## Öffentliche CarSpot Builds

Für die statische Website sind die fertigen Dateien in `_carspot-builds/` eingecheckt. Die Regel in `_redirects` liefert diese Ansicht für `/id/<Name>`, `/id/<Name>/<Nummer>` und `/id/<Name>?view=builds` aus. Ein einfacher lokaler HTTP-Server setzt diese Regel nicht um.

- `node scripts/verify-website.cjs` prüft die Website und die öffentliche Garage mit lokalen Testdaten, einschließlich blockiertem Speicher, fehlerhaften Bildern, erneutem Laden und Sprachwechsel. Der Test verwendet Chrome und sucht `playwright-core` hier oder in `../CarSpot`. Mit passenden Playwright-Browsern funktionieren auch die Argumente `firefox` und `webkit`.
- Für eine neue Garage aus dem benachbarten Projekt `../CarSpot` mit installierten Abhängigkeiten und öffentlicher Web-Konfiguration unter Node 24 `node scripts/build-web-garage.mjs` ausführen. Das Skript nutzt die Vite-Konfiguration des App-Projekts, passt die Sprachwahl nur während des Website-Builds an und übernimmt die erzeugten Dateien und Verweise. Frühere Bundles bleiben für offene Tabs erhalten. Bei neuen unversionierten Fahrzeugbildern oder Schriftarten auch die entsprechenden Dateien aus dem öffentlichen Web-Garage-Export übernehmen.
- Die Garage bevorzugt einen gültigen URL-Parameter `lang`, dann `carspot_site_language`, dann den bisherigen Schlüssel `carspot_language`. Ohne Zugriff auf den Speicher bleibt die URL-Auswahl nutzbar. Die Standardsprache ist Deutsch.
- Nach einem Update zusätzlich in `../CarSpot` mit `node scripts/qa/verify-web-garage.mjs --root ../CarSpotLP` die Detailansicht, Fahrzeugdaten, Umbauten, Galerie und Garage in allen acht Sprachen prüfen.
