#!/bin/sh
# Baut die Webseite: App (prototype) plus Kommentarfunktion, Installation und Offline-Betrieb (website). Aufruf: sh tools/site.sh ZIELORDNER
set -e
mkdir -p "$1"; cp -r prototype/. "$1"/
cp -r website/notes.js website/notes-codec.js website/notes.css website/pwa.js website/pwa.css website/app.webmanifest website/icons "$1"/
rm -r "$1"/archiv "$1"/package.json "$1"/*.test.js
HEAD='<link rel="stylesheet" href="notes.css"><link rel="stylesheet" href="pwa.css"><link rel="manifest" href="app.webmanifest"><link rel="icon" href="icons/192.png"><link rel="apple-touch-icon" href="icons/180.png"><meta name="theme-color" content="\#18211d"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Wurflinie">'
sed -i "s#</head>#$HEAD</head>#; s#</body>#<script type=\"module\" src=\"pwa.js\"></script><script type=\"module\" src=\"notes.js\"></script></body>#" "$1"/index.html
grep -q 'src="notes.js"' "$1"/index.html && grep -q 'src="pwa.js"' "$1"/index.html && grep -q 'rel="manifest"' "$1"/index.html
# Service Worker: Dateiliste und Version aus dem Inhalt aller Dateien
rm -f "$1"/sw.js
LIST=$(cd "$1" && find . -type f | sed 's#^\./##' | LC_ALL=C sort)
VER=$( { (cd "$1" && echo "$LIST" | xargs sha256sum); cat website/sw.js; } | sha256sum | cut -c1-12)
{ echo "const VERSION = '$VER', FILES = ["; echo "$LIST" | sed "s#.*#  '&',#"; echo '];'; cat website/sw.js; } > "$1"/sw.js
