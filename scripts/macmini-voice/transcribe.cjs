const { execFile } = require("node:child_process");
const { promisify } = require("node:util");
const path = require("node:path");

const locales = new Set(["en", "vi", "ko", "zh", "ru", "fr", "ja", "ms", "th", "de", "es", "id"]);

// Never pass a user file/container to a decoder. Build a single-channel,
// 16 kHz LE PCM stream with the known format used by the worklet.
function wave(pcm) {
  if (pcm.length < 3200 || pcm.length > 480000 || pcm.length % 2) throw Error("invalid_pcm");
  const header = Buffer.alloc(44);
  header.write("RIFF");
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVEfmt ", 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(16000, 24);
  header.writeUInt32LE(32000, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

async function transcribe({ locale, pcm }, signal) {
  if (!locales.has(locale) || typeof pcm !== "string") throw Error("invalid_audio");
  const audio = wave(Buffer.from(pcm, "base64"));
  const model = process.env.DALAT_VOICE_WHISPER_MODEL ||
    path.join(process.env.HOME, "golden-cams/models/ggml-large-v3-turbo.bin");
  // GoldenFocus whisper-cli needs explicit text output. "-" streams it to stdout.
  const processAudio = promisify(execFile)("/opt/homebrew/bin/whisper-cli",
    ["-m", model, "-l", locale, "-nt", "-otxt", "-of", "-", "-f", "-"],
    { env: { HOME: process.env.HOME, PATH: "/opt/homebrew/bin:/usr/bin:/bin" },
      signal, timeout: 23000, maxBuffer: 64000 });
  processAudio.child.stdin.on("error", () => {});
  processAudio.child.stdin.end(audio);
  const { stdout } = await processAudio;
  const text = stdout.trim().replace(/\s+/g, " ").slice(0, 280);
  return { text: /^\[.*\]$/.test(text) ? "" : text };
}
module.exports = { transcribe, wave };
