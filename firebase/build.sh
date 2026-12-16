#!/bin/bash
# Baut ../firebase.js neu (nur nötig bei Firebase-Update). Braucht Node + esbuild in /home/claude/tools/fb.
cd "$(dirname "$0")"
NODE_PATH=/home/claude/tools/fb/node_modules /home/claude/tools/fb/node_modules/.bin/esbuild bundle-src.js \
  --bundle --minify --format=esm --target=es2020 --legal-comments=none --outfile=../firebase.js
