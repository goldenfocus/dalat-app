import { chmod, mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  cliFailure,
  cliJson,
  kimiReply,
  parseCliOutput,
  translatorEngine,
  translatorModel,
  validateCliOutput,
} from "./cli";
import { rowResponseSchema } from "./work-plan";
import { RetrySchedule } from "./retry-schedule";

describe("structured-output recovery", () => {
  it("does not mistake invalid structured output for an unavailable provider", () => {
    const error = cliFailure("claude", 1, JSON.stringify({
      subtype: "error_max_structured_output_retries", result: "Private source prose",
    }));
    expect(error.message).toContain("structured output");
    expect(error.message).not.toContain("unavailable");
    expect(error.message).not.toContain("Private source prose");
    expect(cliFailure("claude", 1, "not json").message).toContain("unavailable");
  });

  it("retries only the affected record in smaller groups after five seconds", () => {
    const schedule = new RetrySchedule();
    schedule.start(["event:bad"], 100);
    schedule.failed(["event:bad"], 100, false, true);
    expect(schedule.small("event:bad")).toBe(true);
    expect(schedule.deferred("event:bad", 5_099)).toBe(true);
    expect(schedule.deferred("event:bad", 5_100)).toBe(false);
    expect(schedule.deferred("event:new", 101)).toBe(false);
  });

  it("enforces the exact locale and field schema for ordinary JSON retries", () => {
    const schema = rowResponseSchema({ title: "Source" }, ["en", "vi"], true);
    const value = { source_locale: "vi", translations: { en: { title: "Source" }, vi: { title: "Nguồn" } }, approved: true, issues: [] };
    expect(validateCliOutput(value, schema)).toEqual(value);
    expect(() => validateCliOutput({ ...value, translations: { en: { title: "Source" } } }, schema)).toThrow();
    expect(() => validateCliOutput({ ...value, source_locale: "made-up" }, schema)).toThrow();
    expect(() => validateCliOutput({ ...value, approved: "true" }, schema)).toThrow();
    expect(() => validateCliOutput({ ...value, extra: "not allowed" }, schema)).toThrow();
  });

  it("preserves interior quotation marks without accepting missing locales", () => {
    const schema = rowResponseSchema({ title: "Source" }, ["de"]);
    const raw = '{"source_locale":"vi","translations":{"de":{"title":"Musik „Giá Như Anh Là Em" mit Lệ Quyên"}}}';
    expect(parseCliOutput(raw, schema).translations.de.title).toBe('Musik „Giá Như Anh Là Em" mit Lệ Quyên');
    expect(() => parseCliOutput('{"source_locale":"vi","translations":{}}', schema)).toThrow();
    const valid = { source_locale: "vi", translations: { de: { title: 'A "quoted" title' } } };
    expect(parseCliOutput(JSON.stringify(valid), schema)).toEqual(valid);
  });
});

describe("translator choice", () => {
  it("keeps Claude Sonnet unless a translator is chosen explicitly", () => {
    expect(translatorEngine({})).toBe("claude");
    expect(translatorModel({})).toBe("sonnet");
    expect(translatorModel({ TRANSLATION_CLAUDE_MODEL: "opus" })).toBe("opus");
  });

  it("selects Kimi and records its own model as provenance", () => {
    const env = { TRANSLATION_TRANSLATOR: "kimi" };
    expect(translatorEngine(env)).toBe("kimi");
    expect(translatorModel(env)).toBe("kimi-code/k3.1-pro");
    expect(translatorModel({ ...env, TRANSLATION_KIMI_MODEL: "kimi-code/k3" })).toBe("kimi-code/k3");
  });

  it("refuses an unknown translator instead of silently falling back", () => {
    expect(() => translatorEngine({ TRANSLATION_TRANSLATOR: "gemini" })).toThrow(/TRANSLATION_TRANSLATOR/);
  });
});

describe("kimi engine", () => {
  const saved = { PATH: process.env.PATH, KIMI_CODE_HOME: process.env.KIMI_CODE_HOME };
  let sandbox = "";
  afterEach(async () => {
    process.env.PATH = saved.PATH;
    if (saved.KIMI_CODE_HOME === undefined) delete process.env.KIMI_CODE_HOME;
    else process.env.KIMI_CODE_HOME = saved.KIMI_CODE_HOME;
    delete process.env.TRANSLATION_CLI_TIMEOUT_MS;
    if (sandbox) await rm(sandbox, { recursive: true, force: true });
  });

  it("deletes a timed-out Kimi run's session even when the CLI writes it while shutting down", async () => {
    sandbox = await mkdtemp(join(tmpdir(), "kimi-engine-test-"));
    const home = join(sandbox, "home");
    const bin = join(sandbox, "bin");
    await mkdir(home);
    await mkdir(bin);
    // Stand-in for a slow CLI that saves its session after being told to stop.
    await writeFile(
      join(bin, "kimi"),
      `#!/bin/sh
here="$(dirname "$0")"
trap 'sleep 0.3; mkdir -p "$KIMI_CODE_HOME/sessions/late"; exit 143' TERM
printf '%s' "$KIMI_CODE_HOME" > "$here/home-path"
sleep 30 &
wait
`,
    );
    await chmod(join(bin, "kimi"), 0o755);
    process.env.PATH = `${bin}:${saved.PATH}`;
    process.env.KIMI_CODE_HOME = home;
    // Long enough for the stand-in to start even when the whole suite is running.
    process.env.TRANSLATION_CLI_TIMEOUT_MS = "2000";

    await expect(cliJson("kimi", "Translate. INPUT: {}")).rejects.toThrow("kimi timed out");

    const usedHome = await readFile(join(bin, "home-path"), "utf8");
    await new Promise((resolve) => setTimeout(resolve, 600));
    await expect(stat(usedHome)).rejects.toThrow();
  }, 20_000);

  it("reads the final assistant reply and ignores meta and tool-call lines", () => {
    const stdout = [
      '{"role":"meta","type":"system.version","version":"2.4.1"}',
      '{"role":"assistant","content":null,"tool_calls":[{"id":"1"}]}',
      '{"role":"assistant","content":"draft"}',
      '{"role":"assistant","content":"{\\"ok\\":true}"}',
      '{"role":"meta","type":"session.resume_hint","session_id":"session_x","content":"To resume"}',
    ].join("\n");
    expect(kimiReply(stdout)).toBe('{"ok":true}');
    expect(() => kimiReply('{"role":"meta","type":"system.version"}')).toThrow("kimi returned no reply");
  });

  it("reports a failed Kimi run as unavailable without echoing its output", () => {
    const error = cliFailure("kimi", 1, "Private source prose");
    expect(error.message).toContain("kimi unavailable");
    expect(error.message).not.toContain("Private source prose");
  });

  it("runs Kimi with no tools in a throwaway home and keeps no session", async () => {
    sandbox = await mkdtemp(join(tmpdir(), "kimi-engine-test-"));
    const home = join(sandbox, "home");
    const bin = join(sandbox, "bin");
    await mkdir(home);
    await mkdir(bin);
    await writeFile(join(home, "config.toml"), 'default_model = "fake"\n');
    // Stand-in for the real CLI: records how it was invoked, then answers.
    await writeFile(
      join(bin, "kimi"),
      `#!/bin/sh
here="$(dirname "$0")"
printf '%s' "$KIMI_CODE_HOME" > "$here/home-path"
[ -L "$KIMI_CODE_HOME/config.toml" ] && echo linked > "$here/config-linked"
mkdir -p "$KIMI_CODE_HOME/sessions/session_fake"
while [ $# -gt 0 ]; do
  case "$1" in
    --agent-file) cp "$2" "$here/agent.md"; shift ;;
    -m) printf '%s' "$2" > "$here/model"; shift ;;
    -p) printf '%s' "$2" > "$here/prompt"; shift ;;
  esac
  shift
done
echo '{"role":"meta","type":"system.version","version":"test"}'
echo '{"role":"assistant","content":"{\\"source_locale\\":\\"vi\\",\\"translations\\":{\\"en\\":{\\"title\\":\\"Hello\\"}}}"}'
echo '{"role":"meta","type":"session.resume_hint","session_id":"session_fake"}'
`,
    );
    await chmod(join(bin, "kimi"), 0o755);
    process.env.PATH = `${bin}:${saved.PATH}`;
    process.env.KIMI_CODE_HOME = home;

    const schema = rowResponseSchema({ title: "Xin chào" }, ["en"]);
    const result = await cliJson("kimi", "Translate. INPUT: {}", schema);

    expect(result).toEqual({ source_locale: "vi", translations: { en: { title: "Hello" } } });
    expect(await readFile(join(bin, "agent.md"), "utf8")).toMatch(/^tools: \[\]$/m);
    expect(await readFile(join(bin, "model"), "utf8")).toBe("kimi-code/k3.1-pro");
    expect(await readFile(join(bin, "prompt"), "utf8")).toContain("Return strict JSON only");
    expect(await readFile(join(bin, "config-linked"), "utf8")).toContain("linked");
    const usedHome = await readFile(join(bin, "home-path"), "utf8");
    expect(usedHome).not.toBe(home);
    await expect(stat(usedHome)).rejects.toThrow(); // session text removed with it
    await expect(stat(join(home, "sessions"))).rejects.toThrow(); // real home untouched
  });
});
