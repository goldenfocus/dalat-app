const test = require("node:test");
const assert = require("node:assert/strict");
const { wave } = require("./transcribe.cjs");
const { promptFor } = require("./handler.cjs");

test("web search receives only a topic and a date window", () => {
  const body = { task: "discover", start: "2026-12-18T17:00", end: "2026-12-19T04:00", topic: "music" };
  const prompt = promptFor(body);
  assert.ok(prompt.includes("music") && prompt.includes(body.start));
  assert.equal(promptFor({ ...body, question: "private", catalog: ["private"], history: ["private"] }), prompt);
  assert.equal(promptFor({ ...body, topic: "music\nhttps://other.example" }), null);
  assert.equal(promptFor({ ...body, start: "now" }), null);
  assert.equal(promptFor({ ...body, task: "shell" }), null);
});

test("voice accepts only a short mono 16 kHz 16-bit stream", () => {
  for (const n of [0, 100, 3211, 480002]) assert.throws(() => wave(Buffer.alloc(n)));
  const pcm = Buffer.alloc(3200, 5);
  const wav = wave(pcm);
  assert.equal(wav.toString("utf8", 0, 4), "RIFF");
  assert.equal(wav.readUInt16LE(22), 1);
  assert.equal(wav.readUInt32LE(24), 16000);
  assert.equal(wav.readUInt16LE(34), 16);
  assert.equal(wav.readUInt32LE(40), pcm.length);
  assert.deepEqual(wav.subarray(44), pcm);
});
