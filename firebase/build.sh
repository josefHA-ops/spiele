#!/bin/bash
# Baut ../firebase.js und ../qr.js neu (nur nötig bei Updates). Braucht Node + esbuild in /home/claude/tools/fb.
cd "$(dirname "$0")"
E="/home/claude/tools/fb/node_modules/.bin/esbuild --bundle --minify --format=esm --target=es2020 --legal-comments=none"
NODE_PATH=/home/claude/tools/fb/node_modules $E bundle-src.js --outfile=../firebase.js
NODE_PATH=/home/claude/tools/fb/node_modules $E qr-src.js --outfile=../qr.js
