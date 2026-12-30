#!/bin/sh
# Baut die Webseite: App (prototype) plus Kommentarfunktion (website). Aufruf: sh tools/site.sh ZIELORDNER
set -e
mkdir -p "$1"; cp -r prototype/. "$1"/; cp website/notes.js website/notes-codec.js website/notes.css "$1"/
rm -r "$1"/archiv "$1"/package.json "$1"/*.test.js
sed -i 's#</head>#<link rel="stylesheet" href="notes.css"></head>#; s#</body>#<script type="module" src="notes.js"></script></body>#' "$1"/index.html
grep -q 'src="notes.js"' "$1"/index.html && grep -q 'href="notes.css"' "$1"/index.html
