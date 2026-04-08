#!/bin/bash
PIPER_DIR="$(cd "$(dirname "$0")/.." && pwd)"
PID_FILE="$PIPER_DIR/.piper.pid"

if [ -f "$PID_FILE" ]; then
  PID=$(cat "$PID_FILE")
  if kill -0 "$PID" 2>/dev/null; then
    kill "$PID"
    rm "$PID_FILE"
    echo "Piper arrêté."
  else
    rm "$PID_FILE"
    echo "Piper n'était plus actif."
  fi
else
  echo "Piper n'est pas lancé."
fi
