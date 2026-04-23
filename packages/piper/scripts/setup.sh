#!/bin/bash
set -euo pipefail

PIPER_DIR="$(cd "$(dirname "$0")/.." && pwd)"
MODELS_DIR="$PIPER_DIR/models"
PYTHON_VERSION="3.10"

echo "Setup Piper TTS..."

# 1. uv
if ! command -v uv >/dev/null 2>&1; then
  echo "Installation de uv..."
  brew install uv
fi

# 2. Python + venv
uv python install "$PYTHON_VERSION"
uv venv --python "$PYTHON_VERSION" "$PIPER_DIR/.venv"

# 3. Dépendances Python
uv pip install --python "$PIPER_DIR/.venv/bin/python" piper-tts fastapi uvicorn

# 4. Téléchargement du modèle FR masculin
mkdir -p "$MODELS_DIR"

download_model() {
  local MODEL="$1"
  local BASE_URL="$2"
  if [ ! -f "$MODELS_DIR/$MODEL.onnx" ]; then
    echo "Téléchargement $MODEL.onnx..."
    curl -L --progress-bar -o "$MODELS_DIR/$MODEL.onnx" "$BASE_URL/$MODEL.onnx"
  fi
  if [ ! -f "$MODELS_DIR/$MODEL.onnx.json" ]; then
    echo "Téléchargement $MODEL.onnx.json..."
    curl -L -o "$MODELS_DIR/$MODEL.onnx.json" "$BASE_URL/$MODEL.onnx.json"
  fi
}

download_model "fr_FR-siwis-medium" "https://huggingface.co/rhasspy/piper-voices/resolve/main/fr/fr_FR/siwis/medium"
download_model "fr_FR-tom-medium" "https://huggingface.co/rhasspy/piper-voices/resolve/main/fr/fr_FR/tom/medium"
download_model "en_US-hfc_female-medium" "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/hfc_female/medium"
download_model "en_US-ryan-medium" "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/ryan/medium"

echo ""
echo "Setup terminé. Lance le serveur avec : pnpm --filter @framly/piper run start"
