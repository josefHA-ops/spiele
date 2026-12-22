#!/bin/bash
# Sicherung der Online-Daten (crontab, jede Nacht). Protokoll: ~/.local/state/spiele-sicherung.log
export NODE_PATH=/home/claude/tools/fb/node_modules
/home/claude/tools/node/bin/node "$(dirname "$0")/sicherung.js" "$@" 2> >(grep -v -E "deprecated|externally-sourced" >&2)
