# @framly/piper

Serveur TTS local Piper pour le dev — voix FR masculine `fr_FR-tom-medium`.

## Premier lancement

```bash
pnpm --filter @framly/piper run bootstrap
pnpm --filter @framly/piper start
```

Le setup installe automatiquement :
- Python 3.10 via `uv`
- `piper-tts`, `fastapi`, `uvicorn`
- le modèle `fr_FR-tom-medium` (~63MB depuis HuggingFace)

## Utilisation quotidienne

```bash
# Démarrer
pnpm --filter @framly/piper start

# Arrêter
pnpm --filter @framly/piper stop
```

Le serveur tourne sur `http://localhost:8881`.

Le backend API Framly demande maintenant le `wav` brut a Piper, puis applique un
post-traitement leger cote Node.js avant stockage:
- coupe-bas doux
- EQ correctif leger
- resampling `48 kHz`
- limiteur doux
- encodage MP3 propre

L'objectif est de reduire l'effet "telephone" sans denaturer la voix.

## Variables .env dans apps/api

```
AUDIO_PROVIDER=piper
```

## En production (Railway)

Ajouter un service Docker dans Railway basé sur l'image officielle Piper :
- Image : `rhasspy/wyoming-piper` ou build custom depuis `server.py`
- Port : `8881`

## Voix disponibles

- `fr_FR-tom-medium` — Français masculin
- `en_US-ryan-medium` — Anglais masculin

Pour ajouter d'autres voix, télécharger le `.onnx` et `.onnx.json` correspondants depuis
`https://huggingface.co/rhasspy/piper-voices` dans le dossier `models/`.
