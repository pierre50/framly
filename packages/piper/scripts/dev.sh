#!/bin/bash
PIPER_DIR="$(cd "$(dirname "$0")/.." && pwd)"

if [ ! -f "$PIPER_DIR/.venv/bin/python" ]; then
  echo "[piper] Non installé — lance d'abord : pnpm --filter @framly/piper run bootstrap"
  exit 1
fi

echo "[piper] Démarrage sur http://localhost:8881"
exec "$PIPER_DIR/.venv/bin/python" "$PIPER_DIR/server.py"
