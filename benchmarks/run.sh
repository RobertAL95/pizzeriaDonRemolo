#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p benchmark-results
chmod a+rwx benchmark-results
c=(docker compose -p donremolo-bench -f docker.bench.yml)
sampler=''
cleanup(){ if [[ -n "$sampler" ]]; then kill "$sampler" 2>/dev/null || true; wait "$sampler" 2>/dev/null || true; fi; "${c[@]}" down; }
trap cleanup EXIT
"${c[@]}" up -d --build --wait db api
api=$("${c[@]}" ps -q api)
db=$("${c[@]}" ps -q db)
{ date -Iseconds; uname -a; docker version; docker info --format 'CPUs={{.NCPU}} Memory={{.MemTotal}}'; git rev-parse HEAD; } > benchmark-results/environment.txt
docker stats --no-stream --format '{{json .}}' "$api" "$db" > benchmark-results/idle.jsonl
(
while true; do
  stamp=$(date -Iseconds)
  docker stats --no-stream --format '{{json .}}' "$api" "$db" | while IFS= read -r line; do printf '{"time":"%s","stats":%s}\n' "$stamp" "$line"; done
  sleep 2
done
) > benchmark-results/resources.jsonl &
sampler=$!
code=0
"${c[@]}" run --rm k6 run --summary-export=/results/http.json /scripts/http.js || code=1
"${c[@]}" run --rm k6 run --summary-export=/results/websocket.json /scripts/websocket.js || code=1
echo "Reports: benchmark-results/ (threshold exit: $code)"
exit "$code"
