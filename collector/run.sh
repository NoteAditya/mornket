#!/usr/bin/env bash
# Cron entry point for the Mornket collector.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p "$HOME/.local/state/mornket"
exec /usr/bin/flock -n "$HOME/.local/state/mornket/collector.lock" \
  "$HOME/.local/share/pipx/venvs/agent-reach/bin/python" collect.py >> "$HOME/.local/state/mornket/collector.log" 2>&1
