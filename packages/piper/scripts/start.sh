#!/bin/bash
set -euo pipefail

PIPER_DIR="$(cd "$(dirname "$0")/.." && pwd)"
PID_FILE="$PIPER_DIR/.piper.pid"

if [ -f "$PID_FILE" ] && kill -0 "$(cat "$PID_FILE")" 2>/dev/null; then
  echo "Piper déjà lancé (PID $(cat "$PID_FILE"))"
  exit 0
fi

"$PIPER_DIR/.venv/bin/python" "$PIPER_DIR/server.py" &
echo $! > "$PID_FILE"
echo "Piper lancé sur http://localhost:8881 (PID $!)"
