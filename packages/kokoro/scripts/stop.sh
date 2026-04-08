#!/bin/bash
set -euo pipefail

docker stop framly-kokoro 2>/dev/null || true