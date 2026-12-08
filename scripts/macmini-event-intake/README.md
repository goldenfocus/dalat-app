# Event intake on Golden Focus

The event form sends bounded announcement text to the DaLat AI proxy on the Mac mini. The proxy tries the signed-in Codex CLI with GPT-6.2 Sol, then GPT-6.2 Astra, then the Grok CLI with Grok 4.7. It only returns grounded excerpts and logs the tier used. The web app still opens an editable draft if extraction is unavailable.

On the Mac mini, run `bash scripts/macmini-event-intake/install.sh` from the checked-out repo (or from a copy of this directory). It adds the route to the existing proxy and restarts its launch agent. Put the contents of `~/dalat-ai-proxy/intake-secret.txt` in Vercel's sensitive production variable `DALAT_EVENT_INTAKE_TOKEN` without printing or committing it. The proxy reads that file directly and keeps the chat route on its existing credential.

The launch agent's CLI user needs its own subscription sign-ins. If the installed Codex CLI layout changes, set `DALAT_INTAKE_CODEX_BIN` to the native executable. The optional `DALAT_INTAKE_GROK_BIN` overrides the existing Grok executable. After a CLI update, verify each tier with a fictional announcement using the handler's local `extract(evidence, AbortSignal.timeout(15000), model)` probe.

Venue and event lookup use the site's published records. An unmatched or unavailable lookup leaves the form editable. Published public events without uploaded or previous-edition imagery use the existing local cover worker.
