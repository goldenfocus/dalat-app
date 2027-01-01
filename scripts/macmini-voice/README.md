# DaLat.app voice search

Open Search → microphone → Start talking. The page lives at `/discover/voice`.
Each turn captures up to 15 seconds. A silent turn is discarded in the browser.
The browser stops the track before uploading mono PCM. GoldenFocus pipes a WAV
to its installed multilingual Whisper model, with no audio files or transcript
logs. Browsers without AudioWorklet can use native speech recognition, which may
send audio to a browser provider. Replies use OpenAI audio exclusively.
Stop, hiding the tab, or leaving the page ends listening. Typed turns never open
the microphone.

## Private connection

On GoldenFocus, use the existing signed-in Codex, its native code-mode host,
Node 22+, and whisper-cli. Put `handler.cjs`, `transcribe.cjs`, `probe.cjs`
and a dedicated mode-600 `voice-secret.txt` (32 random bytes encoded as hex)
together in a private directory. The default model path is the existing caption
worker model. Override it with `DALAT_VOICE_WHISPER_MODEL` if needed. Never copy
a subscription sign-in or reuse the chat or intake secret.

Run `node probe.cjs` there. On the app host, start
`ssh -NT -o ExitOnForwardFailure=yes -L 127.0.0.1:11511:127.0.0.1:11511 goldenfocus`
using the Tailscale SSH alias. Supply the matching server-only `DALAT_VOICE_TOKEN`
and `DALAT_VOICE_LOCAL_FORWARD=1`. Use `npm run dev -- --hostname localhost`
for local testing. Do not use a public listener for the worker.

## Hosted connection

Vercel is outside this tailnet. Without the local-forward setting, its server
targets the existing authenticated DaLat AI tunnel at path `/voice`. To enable
that route on an approved release, run `bash install.sh` on GoldenFocus from
a copy of this directory. It adds just that POST route and uses its own token.
Store the generated voice token as a sensitive Vercel variable, never a public
variable. Disable the bridge by removing the app token and redeploying. The
generic tonight question then has a typed catalog fallback.

An exact opening question about tonight uses the fresh public calendar
immediately while GoldenFocus researches the same time window. Explicit first
event time and place requests also use the calendar, with the previous event
ID rechecked. For other questions the selection call uses ephemeral,
read-only GPT-6.3 Astra at medium effort,
without tools. It receives the question, two preceding questions with public
catalog positions, and public event labels and times. The server accepts
indices, window, topic and detail only. A separate live-search job receives
only an enumerated topic and dates. It never gets voice, visitor text, event
titles or database credentials. Duplicate research is suppressed for 15 minutes.

## Spoken replies

The six voices have pre-recorded OpenAI samples in each app language under
`public/sounds/voice/v1/{locale}/{voice}.mp3`. These play without a microphone,
a speech request or an API charge. Each reads `home.voice.sample` using the same
voice and direction as live replies. If the sample copy or direction changes,
regenerate the affected clips with `renderSpeech` in preview mode, verify the
spoken transcript, normalize to -17 LUFS and encode as mono 24 kHz MP3 at 80 kbps.
Use a new versioned path when replacing published audio.

The app signs a public recommendation for 15 minutes. Only these signed lines
can request live audio. A fresh
OpenAI GPT-Realtime mini session through Vercel AI Gateway reads the line.
The app checks the selected voice, audio format and spoken transcript before
returning a WAV. Only the generated line goes to the speech model. Typed turns
stay silent until Play answer. The browser stores just the chosen voice name.

Set a dedicated, daily-capped AI Gateway key as the sensitive production variable
`DALAT_SPEECH_GATEWAY_KEY`. Use this same key for paid checks. On GoldenFocus,
`~/dalat-ai-proxy/voice/speech-daily-cents` is a mode-600 positive integer file.
The approved ceiling is 500 cents per day across testing and production.
The provider enforces the key budget. The proxy also reserves two cents per
uncached answer in a local-day counter before generation,
including unsuccessful attempts. Do not delete the counters during releases.
Missing or corrupt configuration disables new synthesis. Cached clips can
still play without spending. No device speech synthesis fallback is used.

## Admission

Only a production runtime with `VERCEL_ENV=production` and
`DALAT_VOICE_DISCOVERY=1` can save a lead. Leave this switch unset in tests.
Search results are hints. The server re-fetches an approved first-party event
page, checks its structured offer, locality, exact future start and source score,
and checks existing listings under the shared sync lease. At most one new
Scout draft enters Review per search. No model-provided text, images or rights
claims are inserted. Missing verified media must be supplied before Review can
publish. Only published events can appear in subsequent answers.

Run `node --test scripts/macmini-voice/handler.test.cjs` and
`npm run test:run -- components/voice lib/voice app/api/search/voice lib/import/scout-ingest lib/activity-graph`.
Check the actual microphone, spoken reply, follow-up, Stop and event link on
HTTPS or localhost. Test both first-party discovery and duplicate rejection with
a simulated database before enabling writes.
