#!/usr/bin/env bash
# User-space scheduler for the Mornket collector (the box has no persistent cron/systemd).
# Runs collector/run.sh every ${MORNKET_INTERVAL:-1800}s. Start: collector/daemon.sh start | stop | status
set -uo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"; PIDF="$HOME/.local/state/mornket/daemon.pid"; mkdir -p "$(dirname "$PIDF")"
case "${1:-start}" in
  start)
    if [ -f "$PIDF" ] && kill -0 "$(cat "$PIDF")" 2>/dev/null; then echo "already running (pid $(cat "$PIDF"))"; exit 0; fi
    setsid nohup bash -c "while true; do '$DIR/run.sh'; sleep \${MORNKET_INTERVAL:-1800}; done" > /dev/null 2>&1 < /dev/null &
    echo $! > "$PIDF"; echo "started (pid $!)";;
  stop) [ -f "$PIDF" ] && kill -- -"$(cat "$PIDF")" 2>/dev/null; kill "$(cat "$PIDF")" 2>/dev/null; rm -f "$PIDF"; echo stopped;;
  status) if [ -f "$PIDF" ] && kill -0 "$(cat "$PIDF")" 2>/dev/null; then echo "running (pid $(cat "$PIDF"))"; else echo "not running"; fi; tail -n 4 "$HOME/.local/state/mornket/collector.log" 2>/dev/null;;
esac
