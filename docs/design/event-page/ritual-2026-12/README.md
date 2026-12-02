# Event page Design Ritual, December 2026

**Status:** directions drafted and critiqued; revision round not run; waiting for the owner to pick (decision D-14 in [`../decisions.md`](../decisions.md)).

**Gallery (private artifact, owner's account):** https://claude.ai/artifact/SAsWocWHaKQ32z7M1pYyhD
**Specimen:** https://dalat.app/events/bonfire-night-at-amis-20261202

| | Direction | Idea | Critics' average (of 30) |
|---|---|---|---|
| A | `poster-first` | Poster whole and first; a sheet of facts slides over it | 23 |
| B | `four-doors` | A sticky rail of the four questions; each chapter opens with its answer | 21 |
| C | `guest-list` | The room as a ring of seats; people lead | 20 |
| D | `story-reel` | One idea per screen, snap cards, a reel bar | 23 |
| E | `the-pass` | The page as a printed pass with a timetable grid; stamped when you join | 22 |
| F | `the-invite` | An invitation from the host; the stranger's questions are the buttons | 23 |

Recommendation: start from A; graft F's question prompts, C's room, E's stamped pass for the going state, B's one-sentence chapter openers.

## What is here

- `CONTEXT.md` the owner's words and the specimen · `BRIEF.md` the design brief · `SEEDS.json` the six philosophies
- `directions/<id>.html` + `<id>.json` the mocks and their notes, including a placement map of inventory IDs
- `critiques.md` every open issue from the three critics per direction
- `gallery.json` the gallery's copy, scores and verdict · `fetch-images.sh` the photos (not committed)

Guest names in the committed mocks are replaced with sample names. The host's name is public and kept.

## Known gaps (be honest with the next reader)

- The revise and verify stages did not run: a usage limit stopped them. All six pass the first-screen contract at 360, 390 and 440 wide, but each still carries its critics' must-fix items (`critiques.md`).
- Issues common to all six: the poster's own "DM to reserve" box competes with the real action and needs page copy that settles it; the action should say what joining asks for before the tap; the opt-in public-faces proposal is drawn as a labelled box inside the page; placement maps cover F01-F135 and miss the seven late rows F136-F142.
- Only two viewer states are drawn (stranger, going). Other event states are described in each direction's notes, not drawn.

## Rebuild

See `scripts/design-ritual/README.md`.
