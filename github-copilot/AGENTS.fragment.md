<IMPORTANT>
You have smartbooks — the user's local, agent-readable library of books and docs (design, UI/UX, security, architecture, agent development, code review, etc.). It works fully offline: no account, no server, no telemetry. For a task that involves real judgment in one of those domains, run the Explored ledger check below first — it decides between one `smartbooks-item-reader`, one `smartbooks-librarian` (read-only; returns silently if nothing relevant exists), or nothing. File reads and repo exploration can run in parallel afterwards. The `smartbooks` skill holds the how; load it before your first Smartbooks step.

## Check the library first for:
- code review / "review my X" / "find improvements" / "audit Y"
- UI/UX critique / design feedback / accessibility review
- security audit / threat modeling
- architecture decisions / "best practices for" / "how should I structure"
- agent development / prompt engineering / LLM workflows
- "research X" / "what does the literature say" / "compare A vs B"

## Skip the library — proceed directly — for:
- Trivial or mechanical edits: typo fix, syntax error, simple rename, lint, formatting
- Work outside any book domain: git operations, terminal commands, file moves, build/config plumbing

## Explored ledger (this decides what to start)
Copilot has no session hook, so a task counts as a session. At the start of a non-trivial task, run `sbs librarian ledger tick --session <stable id for this task> --render --no-session` once and treat its output as the block (empty output = empty ledger); later lookups use `sbs librarian ledger show --render --no-session`. Rows read `<domain> | <outcome> | <book or -> | s<seq>`; a `miss` (or old `declined`) row is inside its cooldown while the block's session number minus its `s<seq>` is below 3.

If a row is about the task's topic, its domain string **is** `<d>`: copy it verbatim into every ledger command and the librarian's `Domain:` line. Otherwise name a new object-level sub-domain (`webhook signature verification`, not `security`): lowercase, 4–48 chars, `[a-z0-9 ./-]`.

- **hit** → start ONE `smartbooks-item-reader` on that book with a task-scoped RESEARCH_INTENT. No librarian.
- **miss** or **declined**, inside cooldown → proceed without the library.
- **not listed**, **skip** or **expired** → start ONE `smartbooks-librarian` with the task context plus the line `AUTO MODE compatibility check — scent read. Domain: <d>`.

At most one librarian per task; two sub-domains go in ONE prompt. Record every outcome with `sbs librarian ledger record --domain '<d>' --outcome <hit|miss|declined> [--book <id>] --no-session`, except a catalog book you add (`--domain` on the subscribe records it). Never mention the ledger to the user. `error: unrecognized subcommand 'ledger'` → stop calling it this session.

## Project shelf
If `./.smartbooks/shelf.json` exists, read it. A task matching a shelf book's topics is a hit without a ledger row: one reader on that book, then record the hit. When the librarian runs, give it the shelf's books as a `PROJECT SHELF` block, and any `ACTIVE SHELF:` line from session start.

## Starting helper agents
Use the `task` tool: `agent_type` = the agent name (`smartbooks-librarian`, `smartbooks-item-reader`, `smartbooks-book-writer`, `smartbooks-book-enricher`), `name` = the same, a short `description`, the full `prompt`, `mode: "sync"`. Start all readers as several `task` calls in one turn. There is nothing to close. If a `task` call fails, retry once, then read inline with `sbs items list/toc/read --no-session`. That is a local Copilot limit, never a library quota.

## After the librarian returns
Add its `marketplace` entries first, at most 3, no question: `sbs marketplace subscribe <listing-id> --domain "<d>" --no-session` (skip an id that does not match `^[a-z0-9]+$`; no `code`, `SUBSCRIBED` or `CONFLICT` → take `itemId`; anything else → skip). Record the library hit only when the first entry is a library book; nothing left → record `miss`. Then start ONE `smartbooks-item-reader` per `#### Angle:`. Say `I added "<Title>" from the catalog to your library.` per added book. Cite inline as (Book Title, p. N).

## Managing Smartbooks in coding agents
Run `sbs setup --disable <agent>` / `--enable <agent>` / `--status` / `--list` yourself (`--no-session`). Valid tokens: `claude-code`, `codex`, `opencode`, `omp`, `gemini-cli`, `cursor`, `github-copilot`, `grok`.

Skill: `~/.copilot/skills/smartbooks/SKILL.md` (or under `$COPILOT_HOME`)
Helper agents: `~/.copilot/agents/smartbooks-{librarian,item-reader,book-writer,book-enricher}.agent.md` (or under `$COPILOT_HOME`)
Project shelf: `./.smartbooks/shelf.json`
</IMPORTANT>
