#!/bin/bash
# Capturas de un estilo con un solo Chromium a la vez en toda la máquina (poca RAM): flock sobre /tmp/arte.lock.
#   games/blunder/tools/arte.sh <estilo> <puerto> <salida> [escenas separadas por coma, p. ej. 01,04]
#   games/blunder/tools/arte.sh stop <puerto>      # apaga el servidor de ese puerto
# El servidor (npm run dev) se levanta solo la primera vez, desde la raíz del worktree donde está este script.
set -u
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
if [ "$1" = stop ]; then P=$(ss -ltnp 2>/dev/null | awk -v p=":$2" '$4 ~ p"$" {print $NF}' | grep -o "pid=[0-9]*" | cut -d= -f2 | head -1); [ -n "$P" ] && kill "$P"; rm -f /tmp/arte-vite-$2.pid; exit 0; fi
EST="$1"; PORT="$2"; OUT="${3:-/tmp/arte/$EST}"; SOLO="${4:-}"
if ! curl -s -m 3 -o /dev/null "http://localhost:$PORT/games/blunder/"; then
  cd "$ROOT"
  PORT="$PORT" setsid nohup node node_modules/vite/bin/vite.js --host 127.0.0.1 --strictPort < /dev/null > /tmp/arte-vite-$PORT.log 2>&1 &
  echo $! > /tmp/arte-vite-$PORT.pid
  for i in $(seq 1 90); do curl -s -m 3 -o /dev/null "http://localhost:$PORT/games/blunder/" && break; sleep 1; done
fi
exec flock /tmp/arte.lock node "$ROOT/games/blunder/tools/arte-shots.cjs" --estilo "$EST" --port "$PORT" --out "$OUT" ${SOLO:+--solo "$SOLO"}
