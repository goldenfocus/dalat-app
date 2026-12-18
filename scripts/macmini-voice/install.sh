#!/bin/bash
set -euo pipefail
umask 077
cd "$(dirname "$0")"
proxy="$HOME/dalat-ai-proxy"
node_bin=/opt/homebrew/bin/node
test -f "$proxy/server.js"
"$node_bin" --check handler.cjs
"$node_bin" --check transcribe.cjs
test -x /opt/homebrew/bin/whisper-cli
test -r "${DALAT_VOICE_WHISPER_MODEL:-$HOME/golden-cams/models/ggml-large-v3-turbo.bin}"
mkdir -p "$proxy/voice"
for file in handler.cjs transcribe.cjs; do
  install -m 600 "$file" "$proxy/voice/$file.next"
  mv "$proxy/voice/$file.next" "$proxy/voice/$file"
done
if [[ ! -s "$proxy/voice/voice-secret.txt" ]]; then
  /usr/bin/openssl rand -hex 32 > "$proxy/voice/voice-secret.txt"
fi
"$node_bin" - "$proxy/server.js" <<'JS'
const fs = require("node:fs");
const filename = process.argv[2];
const source = fs.readFileSync(filename, "utf8");
if (source.includes("./voice/handler.cjs")) process.exit(0);
const marker = "const server = http.createServer(async (req, res) => {";
if (!source.includes(marker) || source.includes("'/voice'")) throw Error("Check proxy routing first");
const route = marker + `
  if (req.method === 'POST' && req.url === '/voice') {
    await require('./voice/handler.cjs').handleVoice(req, res);
    return;
  }
`;
const next = source.replace(marker, route);
new (require("node:vm").Script)(next);
fs.copyFileSync(filename, filename + ".before-voice-" + Date.now());
fs.writeFileSync(filename + ".voice-next", next, { mode: 0o600, flag: "wx" });
fs.renameSync(filename + ".voice-next", filename);
JS
launchctl kickstart -k "gui/$(id -u)/com.dalat.ai-proxy"
