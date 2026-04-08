# @framly/kokoro

Serveur TTS local Kokoro-FastAPI pour le dev.

## Premier lancement

```bash
pnpm --filter @framly/kokoro setup
pnpm --filter @framly/kokoro start
```

Le setup installe automatiquement :
- `pyenv` + Python 3.10 (Kokoro n'est pas compatible Python 3.14)
- `uv` (gestionnaire de packages Python rapide)
- `espeak-ng` (fallback phonèmes)
- le repo `Kokoro-FastAPI`

## Utilisation quotidienne

```bash
# Démarrer
pnpm --filter @framly/kokoro start

# Arrêter
pnpm --filter @framly/kokoro stop
```

Le serveur tourne sur `http://localhost:8880`.
Interface web pour tester les voix : `http://localhost:8880/web`

## Variables .env dans apps/api

```
AUDIO_PROVIDER=kokoro
KOKORO_BASE_URL=http://localhost:8880/v1
```

## En production (Railway)

Ajouter un service Docker dans Railway :
- Image : `ghcr.io/remsky/kokoro-fastapi-cpu:latest`
- Port : `8880`

Puis dans les vars du service `api` :
```
KOKORO_BASE_URL=http://kokoro-tts.railway.internal:8880/v1
```

## Voix disponibles

- `ff_siwis` — Français (meilleure qualité FR)
- `bm_george` — Anglais masculin grave
- `am_adam` — Anglais masculin
- Liste complète : http://localhost:8880/v1/audio/voices