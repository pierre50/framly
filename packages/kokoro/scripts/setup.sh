#!/bin/bash
set -euo pipefail

KOKORO_DIR="$(cd "$(dirname "$0")/.." && pwd)"
REPO_DIR="$KOKORO_DIR/.kokoro-fastapi"
PYTHON_VERSION="3.10"

echo "Setup Kokoro TTS..."

# 1. uv
if ! command -v uv >/dev/null 2>&1; then
  echo "Installing uv..."
  brew install uv
fi

# 2. espeak-ng
if ! command -v espeak-ng >/dev/null 2>&1; then
  echo "Installing espeak-ng..."
  brew install espeak-ng
fi

# 3. clone repo
if [ ! -d "$REPO_DIR" ]; then
  echo "Cloning Kokoro-FastAPI..."
  git clone https://github.com/remsky/Kokoro-FastAPI.git "$REPO_DIR"
fi

cd "$REPO_DIR"

# 4. install Python via uv
uv python install "$PYTHON_VERSION"

# 5. create venv
uv venv --python "$PYTHON_VERSION" .venv

echo ""
echo "Setup complete."
echo "Next: install/run Kokoro-FastAPI from $REPO_DIR"