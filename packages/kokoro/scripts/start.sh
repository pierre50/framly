#!/bin/bash
set -euo pipefail

PORT=8880
CONTAINER_NAME="framly-kokoro"

echo "Démarrage Kokoro TTS sur http://localhost:$PORT ..."
echo "Voix dispo : http://localhost:$PORT/web"
echo ""

docker rm -f "$CONTAINER_NAME" >/dev/null 2>&1 || true

docker run --rm \
  --name "$CONTAINER_NAME" \
  -p ${PORT}:8880 \
  ghcr.io/remsky/kokoro-fastapi-cpu:latest