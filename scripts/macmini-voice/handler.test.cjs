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

const fs = require("node:fs");
const path = require("node:path");
const { tmpdir } = require("node:os");
const { Readable } = require("node:stream");

// Exercise the real request handler without touching a worker's key or counters.
function speechWorker(t) {
  const dir = fs.mkdtempSync(path.join(tmpdir(), "speech-test-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  for (const file of ["handler.cjs", "transcribe.cjs"]) fs.copyFileSync(path.join(__dirname, file), path.join(dir, file));
  const key = "e".repeat(64);
  fs.writeFileSync(path.join(dir, "voice-secret.txt"), key);
  const budget = path.join(dir, "speech-daily-cents");
  const counter = path.join(dir, "speech-used-2027-01-01.cents");
  let now = Date.parse("2027-01-01T16:59:55Z");
  t.mock.method(Date, "now", () => now);
  const file = path.join(dir, "handler.cjs");
  const restart = () => { delete require.cache[require.resolve(file)]; };
  async function request(fields = {}, token = key) {
    const body = { task: "reserve-speech", client: "a".repeat(32), preview: false, ...fields };
    const req = Readable.from([Buffer.from(JSON.stringify(body))]);
    req.headers = { authorization: "Bearer " + token };
    const result = {};
    await require(file).handleVoice(req, {
      writeHead(status) { result.status = status; return this; },
      end(body) { result.body = JSON.parse(body); },
    });
    return result;
  }
  return { request, budget, counter, restart, advance: ms => { now += ms; } };
}

test("speech is disabled without a positive, well-formed daily budget", async t => {
  const { request, budget, counter } = speechWorker(t);
  assert.equal((await request()).status, 503);
  assert.ok(!fs.existsSync(budget));
  for (const value of ["", "0", "-1", "0.5", "1e2", "4x", "9".repeat(20)]) {
    fs.writeFileSync(budget, value);
    assert.equal((await request()).status, 503);
  }
  assert.ok(!fs.existsSync(counter));
});

test("only an authenticated client and boolean preview flag may reserve speech", async t => {
  const { request, budget, counter } = speechWorker(t);
  fs.writeFileSync(budget, "5");
  assert.equal((await request({}, "wrong")).status, 401);
  for (const fields of [{ client: "abc" }, { client: ["b".repeat(32)] }, { preview: undefined },
    { preview: "true" }, { text: "private" }, { cents: 0 }]) {
    assert.equal((await request(fields)).status, 400);
  }
  assert.ok(!fs.existsSync(counter));
});

test("previews and replies share the cap across clients and restarts, resetting at Da Lat midnight", async t => {
  const { request, budget, counter, restart, advance } = speechWorker(t);
  fs.writeFileSync(budget, "3\n");
  assert.deepEqual(await request(), { status: 200, body: { allowed: true } });
  assert.equal(fs.readFileSync(counter, "utf8"), "2\n");
  assert.equal(fs.statSync(counter).mode & 0o777, 0o600);
  restart();
  const other = { client: "b".repeat(32) };
  assert.deepEqual(await request(other), { status: 429, body: {} });
  assert.equal((await request({ ...other, preview: true })).status, 200);
  assert.equal((await request({ preview: true })).status, 429);
  assert.equal(fs.readFileSync(counter, "utf8"), "3\n");
  advance(5000);
  assert.equal((await request()).status, 200);
  assert.equal(fs.readFileSync(counter.replace("01-01.cents", "01-02.cents"), "utf8"), "2\n");
});

test("counter corruption and a failed atomic write deny speech without resetting usage", async t => {
  const { request, budget, counter } = speechWorker(t);
  fs.writeFileSync(budget, "10");
  fs.writeFileSync(counter, "broken");
  assert.equal((await request()).status, 503);
  assert.equal(fs.readFileSync(counter, "utf8"), "broken");
  fs.writeFileSync(counter, "2");
  fs.mkdirSync(counter + "." + process.pid + ".tmp");
  assert.equal((await request()).status, 503);
  assert.equal(fs.readFileSync(counter, "utf8"), "2");
});

test("simultaneous speech reservations cannot overspend the daily limit", async t => {
  const { request, budget, counter } = speechWorker(t);
  fs.writeFileSync(budget, "6");
  const results = await Promise.all(Array.from({ length: 10 }, () => request()));
  assert.equal(results.filter(r => r.status === 200).length, 3);
  assert.equal(results.filter(r => r.status === 429).length, 7);
  assert.equal(fs.readFileSync(counter, "utf8"), "6\n");
});

test("speech rate limits are 12 per client and 40 globally per minute", async t => {
  const { request, budget, advance } = speechWorker(t);
  fs.writeFileSync(budget, "200");
  for (let i = 0; i < 12; i++) assert.equal((await request()).status, 200);
  assert.equal((await request({ preview: true })).status, 429);
  for (let i = 0; i < 28; i++) assert.equal((await request({ client: i.toString(16).padStart(32, "0") })).status, 200);
  assert.equal((await request({ client: "f".repeat(32) })).status, 429);
  advance(60000);
  assert.equal((await request()).status, 200);
});
