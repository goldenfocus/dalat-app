# Search voice entry

The new option is reached after opening Search. An opt-in microphone opens a separate conversation at `/discover/voice`. No existing section, visibility rule, data, or control moves. The calendar, home page and event page are unchanged.

| ID | Existing behavior | Home after change |
| --- | --- | --- |
| S1 | Header trigger, focus trap, keyboard/viewport fit, close | HeaderSearch dialog, unchanged |
| S2 | Search/loader icon, autofocus, query, arrow keys and Enter | Shared search input, unchanged |
| S3 | All and eight scope radios | Horizontal fieldset below the input |
| S4 | Suggestions, shortcuts, localized results, selected item and original-text access | Existing results list |
| S5 | Sign-in, no results, errors, view all | Existing results footer |
| S6 | Full route, metadata, initial query/scope, cancellation, aggregate signals | Existing search page and typed search only |
| S7 | Search archive and legacy query route | Unchanged |
| V1 | New microphone link, before the close control where present | Both shared search inputs |
| V2 | Start, stop, listen, follow up, type instead, replay, open event | New voice page, scoped to this tab |

The microphone only starts from an explicit action on the voice page. Voice turns stay out of navigation URLs, typed-search analytics, public translation records and browser storage. Event links use the same published data and original title control as search.
