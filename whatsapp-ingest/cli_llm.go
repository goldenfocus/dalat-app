package main

import (
	"bytes"
	"context"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strings"
	"sync"
	"syscall"
	"time"
)

// The event extractor shells out to model CLIs that are already signed in on
// the host (grok → kimi → codex → claude). No LLM API key is read or passed:
// provider key variables are scrubbed from the child environment so each CLI
// uses its own login. Any failure falls through to the next CLI; when all of
// them fail, decide() falls back to heuristics.

const defaultCLIChain = "grok,kimi,codex,claude"

// llmKeyEnv are stripped from child processes so no CLI bills an API key.
var llmKeyEnv = []string{
	"OPENAI_API_KEY", "OPENAI_KEY", "ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN",
	"OPENROUTER_API_KEY", "XAI_API_KEY", "GROK_API_KEY", "MOONSHOT_API_KEY", "KIMI_API_KEY",
}

// authOrQuotaRe marks failures that will not fix themselves on the next
// message (logged out, quota, rate limit); that CLI then sits out a cooldown.
var authOrQuotaRe = regexp.MustCompile(`(?i)not signed in|not authenticated|not logged in|log ?in|oauth|unauthori[sz]ed|\b401\b|\b403\b|\b429\b|quota|rate.?limit|usage limit|credit|billing|exceeded|no model configured`)

type cliProvider struct {
	name   string
	bin    string
	images bool
	run    func(ctx context.Context, e *cliExtractor, p *cliProvider, dir, prompt string, imgs []string, req extractRequest) (string, error)
}

type cliExtractor struct {
	providers []*cliProvider
	timeout   time.Duration
	cooldown  time.Duration
	// exec runs one CLI; tests substitute a fake.
	exec  func(ctx context.Context, dir, bin string, args []string) (string, error)
	mu    sync.Mutex
	until map[string]time.Time
}

var cliRunners = map[string]struct {
	images bool
	run    func(ctx context.Context, e *cliExtractor, p *cliProvider, dir, prompt string, imgs []string, req extractRequest) (string, error)
}{
	"grok":   {true, runGrok},
	"kimi":   {false, runKimi},
	"codex":  {true, runCodex},
	"claude": {true, runClaude},
}

func newCLIExtractorFromEnv() extractor {
	ensureCLIPath()
	chain := strings.TrimSpace(os.Getenv("WHATSAPP_EVENT_CLIS"))
	if chain == "" {
		chain = defaultCLIChain
	}
	e := &cliExtractor{
		timeout:  envDuration("WHATSAPP_EVENT_CLI_TIMEOUT", 120*time.Second),
		cooldown: envDuration("WHATSAPP_EVENT_CLI_COOLDOWN", 20*time.Minute),
		exec:     runCLI,
		until:    map[string]time.Time{},
	}
	for _, name := range strings.Split(chain, ",") {
		name = strings.ToLower(strings.TrimSpace(name))
		r, ok := cliRunners[name]
		if !ok {
			continue
		}
		bin := strings.TrimSpace(os.Getenv("WHATSAPP_EVENT_" + strings.ToUpper(name) + "_BIN"))
		if bin == "" {
			bin, _ = exec.LookPath(name)
		}
		if bin == "" {
			logf("event LLM: %s CLI not found, skipping", name)
			continue
		}
		e.providers = append(e.providers, &cliProvider{name: name, bin: bin, images: r.images, run: r.run})
	}
	if len(e.providers) == 0 {
		return nil
	}
	names := make([]string, len(e.providers))
	for i, p := range e.providers {
		names[i] = p.name
	}
	logf("event LLM chain (CLI, no API keys): %s", strings.Join(names, " → "))
	return e
}

func envDuration(key string, def time.Duration) time.Duration {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		if d, err := time.ParseDuration(v); err == nil && d > 0 {
			return d
		}
	}
	return def
}

// ensureCLIPath adds the usual CLI install dirs: launchd starts us without a
// login shell, so PATH is minimal.
func ensureCLIPath() {
	home, _ := os.UserHomeDir()
	parts := strings.Split(os.Getenv("PATH"), ":")
	have := map[string]bool{}
	for _, p := range parts {
		have[p] = true
	}
	for _, d := range []string{filepath.Join(home, ".local/bin"), "/opt/homebrew/bin", "/usr/local/bin", "/usr/bin", "/bin", "/usr/sbin", "/sbin"} {
		if d != "" && !have[d] {
			parts = append(parts, d)
			have[d] = true
		}
	}
	os.Setenv("PATH", strings.Trim(strings.Join(parts, ":"), ":"))
}

func (e *cliExtractor) cooling(name string) bool {
	e.mu.Lock()
	defer e.mu.Unlock()
	return time.Now().Before(e.until[name])
}

func (e *cliExtractor) cool(name string) {
	e.mu.Lock()
	defer e.mu.Unlock()
	e.until[name] = time.Now().Add(e.cooldown)
}

func (e *cliExtractor) Extract(ctx context.Context, req extractRequest) (extractResult, error) {
	images := requestImages(req)
	for _, img := range images {
		if len(img) > 8<<20 {
			return extractResult{}, fmt.Errorf("image too large")
		}
	}
	prompt := extractSystem + "\n\n" + buildExtractPrompt(req) +
		"\nAnswer with only the JSON object described above: no prose, no markdown, no code fences. Do not run tools other than reading the attached images."
	dir, err := os.MkdirTemp("", "wa-extract-")
	if err != nil {
		return extractResult{}, err
	}
	defer os.RemoveAll(dir)
	var paths []string
	for i, img := range images {
		p := filepath.Join(dir, fmt.Sprintf("image-%d%s", i+1, imageExt(req.MIME, img)))
		if err := os.WriteFile(p, img, 0o600); err != nil {
			return extractResult{}, err
		}
		paths = append(paths, p)
	}
	var errs []string
	for _, p := range e.providers {
		if e.cooling(p.name) {
			errs = append(errs, p.name+": cooling down after auth/quota failure")
			continue
		}
		if len(paths) > 0 && !p.images {
			errs = append(errs, p.name+": no image input")
			continue
		}
		cctx, cancel := context.WithTimeout(ctx, e.timeout)
		started := time.Now()
		out, err := p.run(cctx, e, p, dir, prompt, paths, req)
		if err == nil && cctx.Err() != nil {
			err = cctx.Err()
		}
		cancel()
		if err == nil {
			out, err = unwrapCLIOutput(out)
		}
		var parsed extractResult
		if err == nil {
			parsed, err = parseExtractJSON(out)
		}
		if err != nil {
			msg := redactSecrets(truncate(strings.TrimSpace(err.Error()), 240))
			if authOrQuotaRe.MatchString(msg) {
				e.cool(p.name)
			}
			errs = append(errs, p.name+": "+msg)
			continue
		}
		parsed.Provider = p.name
		logf("event LLM answered by %s CLI in %s (images=%d)", p.name, time.Since(started).Round(100*time.Millisecond), len(paths))
		return parsed, nil
	}
	if len(errs) == 0 {
		return extractResult{}, fmt.Errorf("no model CLI available")
	}
	return extractResult{}, fmt.Errorf("event extraction failed: %s", strings.Join(errs, " | "))
}

func imageExt(mime string, data []byte) string {
	switch {
	case strings.Contains(mime, "png"):
		return ".png"
	case strings.Contains(mime, "webp"):
		return ".webp"
	case strings.Contains(mime, "gif"):
		return ".gif"
	case mime == "" && bytes.HasPrefix(data, []byte("\x89PNG")):
		return ".png"
	}
	return ".jpg"
}

func mimeForPath(p string) string {
	switch filepath.Ext(p) {
	case ".png":
		return "image/png"
	case ".webp":
		return "image/webp"
	case ".gif":
		return "image/gif"
	}
	return "image/jpeg"
}

func runGrok(ctx context.Context, e *cliExtractor, p *cliProvider, dir, prompt string, imgs []string, _ extractRequest) (string, error) {
	args := []string{"--output-format", "json", "--disable-web-search", "--tools", "", "--no-plan", "--cwd", dir}
	if len(imgs) == 0 {
		args = append(args, "-p", prompt)
	} else {
		blocks := []map[string]string{{"type": "text", "text": prompt}}
		for _, path := range imgs {
			data, err := os.ReadFile(path)
			if err != nil {
				return "", err
			}
			blocks = append(blocks, map[string]string{"type": "image", "data": base64.StdEncoding.EncodeToString(data), "mimeType": mimeForPath(path)})
		}
		raw, _ := json.Marshal(blocks)
		args = append(args, "--prompt-json", string(raw))
	}
	return e.exec(ctx, dir, p.bin, args)
}

func runKimi(ctx context.Context, e *cliExtractor, p *cliProvider, dir, prompt string, _ []string, _ extractRequest) (string, error) {
	return e.exec(ctx, dir, p.bin, []string{"-p", prompt, "--output-format", "text"})
}

func runCodex(ctx context.Context, e *cliExtractor, p *cliProvider, dir, prompt string, imgs []string, _ extractRequest) (string, error) {
	outFile := filepath.Join(dir, "codex-last-message.txt")
	args := []string{"exec", "--skip-git-repo-check", "--ephemeral", "-s", "read-only", "-C", dir, "-o", outFile}
	for _, path := range imgs {
		args = append(args, "-i", path)
	}
	args = append(args, "--", prompt)
	stdout, err := e.exec(ctx, dir, p.bin, args)
	if err != nil {
		return "", err
	}
	if data, rerr := os.ReadFile(outFile); rerr == nil && strings.TrimSpace(string(data)) != "" {
		return string(data), nil
	}
	return stdout, nil
}

func runClaude(ctx context.Context, e *cliExtractor, p *cliProvider, dir, prompt string, imgs []string, _ extractRequest) (string, error) {
	args := []string{"--output-format", "json", "--no-session-persistence", "--strict-mcp-config"}
	if len(imgs) == 0 {
		args = append(args, "--tools", "")
	} else {
		prompt += "\n\nImage files (open each with the Read tool before answering):\n" + strings.Join(imgs, "\n")
		args = append(args, "--tools", "Read", "--allowedTools", "Read", "--add-dir", dir)
	}
	args = append(args, "-p", prompt)
	return e.exec(ctx, dir, p.bin, args)
}

// unwrapCLIOutput pulls the model's text out of a CLI JSON envelope (grok and
// claude --output-format json) and turns envelope errors into errors.
func unwrapCLIOutput(out string) (string, error) {
	s := strings.TrimSpace(out)
	if s == "" {
		return "", fmt.Errorf("empty output")
	}
	candidates := []string{s}
	lines := strings.Split(s, "\n")
	for i := len(lines) - 1; i >= 0 && len(lines) > 1; i-- {
		if l := strings.TrimSpace(lines[i]); strings.HasPrefix(l, "{") {
			candidates = append(candidates, l)
		}
	}
	for _, c := range candidates {
		var obj map[string]any
		if json.Unmarshal([]byte(c), &obj) != nil {
			continue
		}
		if _, ok := obj["is_event"]; ok {
			return c, nil
		}
		if t, _ := obj["type"].(string); t == "error" {
			msg, _ := obj["message"].(string)
			return "", fmt.Errorf("%s", truncate(msg, 240))
		}
		if isErr, _ := obj["is_error"].(bool); isErr {
			msg, _ := obj["result"].(string)
			return "", fmt.Errorf("%s", truncate(msg, 240))
		}
		for _, k := range []string{"result", "text", "content", "response", "output", "message"} {
			if v, ok := obj[k].(string); ok && strings.Contains(v, "{") {
				return v, nil
			}
		}
	}
	return s, nil
}

// cliEnv is the parent environment minus LLM API keys, with HOME and PATH set.
func cliEnv() []string {
	drop := map[string]bool{}
	for _, k := range llmKeyEnv {
		drop[k] = true
	}
	var env []string
	hasHome := false
	for _, kv := range os.Environ() {
		k, _, _ := strings.Cut(kv, "=")
		if drop[k] {
			continue
		}
		if k == "HOME" {
			hasHome = true
		}
		env = append(env, kv)
	}
	if !hasHome {
		if home, err := os.UserHomeDir(); err == nil {
			env = append(env, "HOME="+home)
		}
	}
	return env
}

func runCLI(ctx context.Context, dir, bin string, args []string) (string, error) {
	cmd := exec.CommandContext(ctx, bin, args...)
	cmd.Dir = dir
	cmd.Env = cliEnv()
	cmd.Stdin = nil
	cmd.SysProcAttr = &syscall.SysProcAttr{Setpgid: true}
	cmd.Cancel = func() error {
		if cmd.Process != nil {
			_ = syscall.Kill(-cmd.Process.Pid, syscall.SIGKILL)
		}
		return nil
	}
	cmd.WaitDelay = 5 * time.Second
	var stdout, stderr bytes.Buffer
	cmd.Stdout = &stdout
	cmd.Stderr = &stderr
	err := cmd.Run()
	if ctx.Err() != nil {
		return "", fmt.Errorf("timeout: %w", ctx.Err())
	}
	if err != nil {
		detail := strings.TrimSpace(stderr.String())
		if detail == "" {
			detail = strings.TrimSpace(stdout.String())
		}
		if len(detail) > 400 {
			detail = detail[len(detail)-400:]
		}
		return "", fmt.Errorf("%v: %s", err, detail)
	}
	return stdout.String(), nil
}
