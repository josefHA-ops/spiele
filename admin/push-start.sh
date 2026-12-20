#!/bin/bash
# Startet den Push-Dienst (push-dienst.js), falls er nicht schon läuft. Aufruf per cron (Benutzer claude):
#   @reboot   /home/claude/projekte/spiele/admin/push-start.sh
#   */5 * * * * /home/claude/projekte/spiele/admin/push-start.sh
# Protokoll: ~/.local/state/spiele-push/dienst.log (wird ab 2 MB gekürzt)
LOGD="$HOME/.local/state/spiele-push"; mkdir -p "$LOGD"; LOG="$LOGD/dienst.log"
[ -f "$LOG" ] && [ "$(stat -c %s "$LOG")" -gt 2000000 ] && tail -n 2000 "$LOG" > "$LOG.alt" && mv "$LOG.alt" "$LOG"
exec 9>"$LOGD/lock"
flock -n 9 || exit 0      # läuft schon
export NODE_PATH=/home/claude/tools/fb/node_modules
export GOOGLE_APPLICATION_CREDENTIALS=/home/claude/.config/spiele-firebase/key.json
cd "$(dirname "$0")"
/home/claude/tools/node/bin/node push-dienst.js >> "$LOG" 2>&1
