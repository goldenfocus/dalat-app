package main

import (
	"context"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

type fakeCall struct {
	bin  string
	args []string
}

func fakeChain(t *testing.T, replies map[string]func(args []string) (string, error)) (*cliExtractor, *[]fakeCall) {
	t.Helper()
	var calls []fakeCall
	e := &cliExtractor{timeout: 5 * time.Second, cooldown: time.Hour, until: map[string]time.Time{}}
	e.exec = func(ctx context.Context, dir, bin string, args []string) (string, error) {
		calls = append(calls, fakeCall{bin, args})
		return replies[bin](args)
	}
	for _, name := range []string{"grok", "kimi", "codex", "claude"} {
		r := cliRunners[name]
		e.providers = append(e.providers, &cliProvider{name: name, bin: name, images: r.images, run: r.run})
	}
	return e, &calls
}

const okJSON = `{"is_event":true,"title":"Sunday canyon ride","date":"2026-10-04","time":"08:00","venue_name":"Langbiang"}`

func TestCLIChainFallsThroughInOrder(t *testing.T) {
	e, calls := fakeChain(t, map[string]func([]string) (string, error){
		"grok": func([]string) (string, error) {
			return `{"type":"error","message":"Not signed in. To authenticate without a browser, run: grok login --device-code"}`, nil
		},
		"kimi":  func([]string) (string, error) { return "sorry, I cannot help", nil },
		"codex": func([]string) (string, error) { return "```json\n" + okJSON + "\n```", nil },
		"claude": func([]string) (string, error) {
			t.Fatal("claude should not run once codex answered")
			return "", nil
		},
	})
	res, err := e.Extract(context.Background(), extractRequest{Text: "Ride Sunday 8am", Context: "[id=A] Ride Sunday 8am", Now: ref})
	if err != nil {
		t.Fatal(err)
	}
	if res.Provider != "codex" || res.Title != "Sunday canyon ride" || res.VenueName != "Langbiang" {
		t.Fatalf("%+v", res)
	}
	if len(*calls) != 3 {
		t.Fatalf("calls=%d", len(*calls))
	}
	if !e.cooling("grok") || e.cooling("kimi") {
		t.Fatal("grok auth failure should cool down; kimi bad JSON should not")
	}
	// Prompt carries the system rules and the message.
	last := (*calls)[2].args
	if p := last[len(last)-1]; !strings.Contains(p, "Return one JSON object") || !strings.Contains(p, "Ride Sunday 8am") {
		t.Fatalf("codex prompt missing rules/message: %.120s", p)
	}
}

func TestCLIChainSendsImagesAndSkipsTextOnlyKimi(t *testing.T) {
	png := testFlyerPNG(t)
	var grokArgs, codexArgs []string
	e, _ := fakeChain(t, map[string]func([]string) (string, error){
		"grok": func(a []string) (string, error) { grokArgs = a; return "", os.ErrDeadlineExceeded },
		"kimi": func([]string) (string, error) {
			t.Fatal("kimi is text-only and must be skipped for images")
			return "", nil
		},
		"codex": func(a []string) (string, error) {
			codexArgs = a
			for i, v := range a {
				if v == "-i" {
					if _, err := os.Stat(a[i+1]); err != nil {
						t.Fatalf("image file missing: %v", err)
					}
				}
			}
			return okJSON, nil
		},
	})
	res, err := e.Extract(context.Background(), extractRequest{Text: "Poster", Context: "[id=F] Poster", Image: png, MIME: "image/png", Now: ref})
	if err != nil || res.Provider != "codex" {
		t.Fatalf("res=%+v err=%v", res, err)
	}
	if !strings.Contains(strings.Join(grokArgs, " "), `"type":"image"`) {
		t.Fatal("grok did not receive an image block")
	}
	if !strings.Contains(strings.Join(codexArgs, " "), "-i ") || filepath.Ext(codexArgs[indexOf(codexArgs, "-i")+1]) != ".png" {
		t.Fatalf("codex image args: %v", codexArgs)
	}
}

func indexOf(xs []string, v string) int {
	for i, x := range xs {
		if x == v {
			return i
		}
	}
	return -1
}

func TestUnwrapClaudeEnvelope(t *testing.T) {
	out, err := unwrapCLIOutput(`{"type":"result","is_error":false,"result":` + jsonQuote(okJSON) + `}`)
	if err != nil || !strings.Contains(out, "Sunday canyon ride") {
		t.Fatalf("out=%q err=%v", out, err)
	}
	if _, err := unwrapCLIOutput(`{"type":"result","is_error":true,"result":"Failed to authenticate: OAuth session expired"}`); err == nil || !authOrQuotaRe.MatchString(err.Error()) {
		t.Fatalf("claude auth error not surfaced: %v", err)
	}
}

func jsonQuote(s string) string {
	return `"` + strings.ReplaceAll(strings.ReplaceAll(s, `\`, `\\`), `"`, `\"`) + `"`
}

func TestCLIEnvDropsLLMKeys(t *testing.T) {
	t.Setenv("OPENAI_API_KEY", "sk-should-not-leak")
	t.Setenv("ANTHROPIC_API_KEY", "x")
	t.Setenv("OPENROUTER_API_KEY", "x")
	t.Setenv("SUPABASE_URL", "https://example.supabase.co")
	env := strings.Join(cliEnv(), "\n")
	for _, k := range []string{"OPENAI_API_KEY=", "ANTHROPIC_API_KEY=", "OPENROUTER_API_KEY="} {
		if strings.Contains(env, k) {
			t.Fatalf("%s leaked to CLI env", k)
		}
	}
	if !strings.Contains(env, "SUPABASE_URL=") || !strings.Contains(env, "HOME=") {
		t.Fatal("non-LLM env or HOME missing")
	}
}

func TestExtractorOffSwitch(t *testing.T) {
	t.Setenv("WHATSAPP_EVENT_LLM", "off")
	if newExtractorFromEnv() != nil {
		t.Fatal("off switch ignored")
	}
	t.Setenv("WHATSAPP_EVENT_LLM", "")
	t.Setenv("WHATSAPP_EVENT_CLIS", "nonexistent")
	if newExtractorFromEnv() != nil {
		t.Fatal("no CLI should mean no extractor")
	}
}
