#!/bin/bash
set -euo pipefail
umask 077

proxy="$HOME/dalat-ai-proxy"
handler="$(cd "$(dirname "$0")" && pwd)/handler.cjs"
node_bin=/opt/homebrew/bin/node
test -f "$proxy/server.js" && test -f "$handler"
"$node_bin" --check "$handler"
install -m 600 "$handler" "$proxy/event-intake.cjs.new"
mv "$proxy/event-intake.cjs.new" "$proxy/event-intake.cjs"
if [[ ! -s "$proxy/intake-secret.txt" ]]; then
  /usr/bin/openssl rand -hex 32 > "$proxy/intake-secret.txt"
fi

"$node_bin" - "$proxy/server.js" <<'JS'
const fs = require("node:fs");
const server = process.argv[2];
const source = fs.readFileSync(server, "utf8");
const marker = "const server = http.createServer(async (req, res) => {";
if (source.includes("event-intake.cjs")) process.exit(0);
if (!source.includes(marker)) throw Error("The DaLat AI proxy request handler has changed");
const change = marker + `
  if (req.method === 'POST' && req.url === '/event-intake') {
    await require('./event-intake.cjs').handleEventIntake(req, res);
    return;
  }
`;
fs.copyFileSync(server, server + ".before-event-intake-" + Date.now());
fs.writeFileSync(server + ".next.cjs", source.replace(marker, change), { mode: 0o600 });
JS

if [[ -f "$proxy/server.js.next.cjs" ]]; then
  "$node_bin" --check "$proxy/server.js.next.cjs"
  mv "$proxy/server.js.next.cjs" "$proxy/server.js"
fi
launchctl kickstart -k "gui/$(id -u)/com.dalat.ai-proxy"
