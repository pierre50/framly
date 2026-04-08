#!/usr/bin/env python3
"""Serveur TTS Piper — endpoint /v1/audio/speech compatible OpenAI."""

import io
import os
import subprocess
import wave

import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.responses import Response
from piper.voice import PiperVoice
from pydantic import BaseModel

PORT = 8881
MODELS_DIR = os.path.join(os.path.dirname(__file__), "models")

app = FastAPI()
_voices: dict = {}


def get_voice(name: str) -> PiperVoice:
    if name not in _voices:
        path = os.path.join(MODELS_DIR, f"{name}.onnx")
        if not os.path.exists(path):
            raise HTTPException(status_code=404, detail=f"Voix introuvable : {name}")
        _voices[name] = PiperVoice.load(path)
    return _voices[name]


class SpeechRequest(BaseModel):
    model: str = "piper"
    voice: str = "fr_FR-tom-medium"
    input: str
    response_format: str = "mp3"
    speed: float = 1.0


@app.post("/v1/audio/speech")
def synthesize(req: SpeechRequest):
    voice = get_voice(req.voice)

    wav_buf = io.BytesIO()
    with wave.open(wav_buf, "wb") as wf:
        voice.synthesize_wav(req.input, wf)
    wav_bytes = wav_buf.getvalue()

    if req.response_format == "wav":
        return Response(content=wav_bytes, media_type="audio/wav")

    # Conversion WAV → MP3 via ffmpeg (pipe)
    result = subprocess.run(
        ["ffmpeg", "-y", "-f", "wav", "-i", "pipe:0", "-q:a", "2", "-f", "mp3", "pipe:1"],
        input=wav_bytes,
        capture_output=True,
        check=True,
    )
    return Response(content=result.stdout, media_type="audio/mpeg")


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=PORT)
