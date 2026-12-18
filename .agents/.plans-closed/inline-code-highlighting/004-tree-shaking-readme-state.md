# Plan 004: Add tree-shaking guards, update `README.md`, and close the gap in `.competitive-intel/state.json`

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report — do not improvise. When done, update the status row for this plan
> in the `README.md` that sits alongside this plan file (`.agents/.plans/inline-code-highlighting/README.md`) —
> unless a reviewer dispatched you and told you they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 99d7ede..HEAD -- scripts/tree-shaking.mjs README.md .competitive-intel/state.json`
> If any in-scope file changed since this plan was written, compare the
> "Current state" excerpts against the live code before proceeding; on a
> mismatch, treat it as a STOP condition.

## Status

- **Priority**: P2
- **Effort**: S
- **Risk**: LOW
- **Depends on**: `002-tanstack-inline-highlight.md`, `003-shiki-inline-highlight.md` (requires full `HighlightedCodespan`, `markedInlineCode`, and engine `highlightInline` exports before tree-shaking checks and closing the competitive-intel gap)
- **Wave**: 3
- **Category**: docs
- **Planned at**: commit `99d7ede`, 2026-12-18

## Why this matters

1. `scripts/tree-shaking.mjs` is the package's bundle-isolation guard — adding explicit checks proves `HighlightedCodespan` and `markedInlineCode` never drag `shiki` or `@tanstack/highlight` into consumer bundles when imported alone.
2. `AGENTS.md` mandates that `README.md` be updated whenever public APIs or features are added.
3. `.competitive-intel/state.json` currently lists inline-code syntax highlighting under `open_gaps`; moving it to `closed_gaps` keeps the nightly competitive-intel digest accurate once the feature is implemented.

## Current state

- `scripts/tree-shaking.mjs` (lines 208–250):
    - `'shared highlight renderer stays engine-free'` imports `{ HighlightedCode, setCodeHighlighter }` from `@humanspeak/svelte-markdown/extensions/highlight` and asserts `shiki`, `@shikijs`, `@tanstack/highlight` are missing.
    - `'tanstack-highlight renderer stays engine-free'` imports `{ HighlightedCode }` from `@humanspeak/svelte-markdown/extensions/tanstack-highlight` and asserts `@tanstack/highlight`, `shiki` are missing.
    - `'shiki renderer stays shiki-free'` (lines 161–171) imports `{ ShikiCode }` from `@humanspeak/svelte-markdown/extensions/shiki` and asserts `shiki`, `@shikijs` are missing.
    - Note: `pnpm test:tree-shaking` requires `dist/` built via `pnpm package` first (line 16).
- `README.md` (lines 30 and 811–868):
    - Feature bullet at line 30 mentions `HighlightedCode`.
    - Section `### Syntax Highlighting (Shiki or TanStack Highlight)` (lines 811–868) documents the 3 subpaths (`extensions/highlight`, `extensions/shiki`, `extensions/tanstack-highlight`), table of exports, TanStack setup snippet, Shiki note, injection priority, backward compatibility, and bundle guidance.
- `.competitive-intel/state.json`:
    - `open_gaps[0]` (lines 274–280):
        ```json
        {
            "gap": "inline-code syntax highlighting (Shiki/Rangi on codespans)",
            "held_by": "@comark/svelte",
            "why": "comark 0.8.0 highlights inline code; our HighlightedCode engines cover fenced blocks only (re-checked vs comark 0.9.0 2026-11-08)",
            "worth_doing": "low — cheap via HighlightedCode engines if users ask",
            "first_seen": "2026-10-24"
        }
        ```
    - `closed_gaps` (lines 301–347) follows the shape:
        ```json
        {
            "id": "<kebab-id>",
            "gap": "<gap string>",
            "opened": "YYYY-MM-DD",
            "closed": "YYYY-MM-DD",
            "resolution": "shipped",
            "how": "<concise summary of what shipped>",
            "announced": false
        }
        ```
- Repo conventions: use `trunk fmt` and `trunk check` (which runs `markdownlint` on `README.md` and `prettier` on JSON/JS/MD); never run raw prettier/eslint.

## Commands you will need

| Purpose            | Command                    | Expected on success      |
| ------------------ | -------------------------- | ------------------------ |
| Build dist package | `pnpm package`             | exit 0, `publint` passes |
| Tree-shaking suite | `pnpm test:tree-shaking`   | exit 0, all cases `✓`    |
| Full unit + cov    | `pnpm test`                | exit 0, coverage ≥ 90%   |
| Typecheck          | `pnpm check`               | exit 0, 0 errors         |
| Format & lint      | `trunk fmt && trunk check` | exit 0, no issues        |

## Scope

**In scope** (the only files you should modify):

- `scripts/tree-shaking.mjs`
- `README.md`
- `.competitive-intel/state.json`

**Out of scope** (do NOT touch):

- `src/lib/*` — owned by Plans 001–003.
- `docs/*` — owned by Plan 005.
- Any other entries in `.competitive-intel/state.json` (`snapshot`, `compare_validation`, `watch_candidates`, `seo`, `tickets`, or other `open_gaps`).

## Git workflow

- Branch: `feat/inline-code-highlighting` (after Plans 001–003 are merged into it).
- Commit style: Conventional Commits, e.g. `docs(highlight): document inline code highlighting, verify tree-shaking, and close gap`.
- Do NOT push or open a PR unless instructed.

## Steps

### Step 1: Add inline-highlight tree-shaking cases in `scripts/tree-shaking.mjs`

In `scripts/tree-shaking.mjs`, update or add cases verifying that importing the new inline-code exports never bundles either highlighting engine:

1. Extend `'shared highlight renderer stays engine-free'` (or add a dedicated `'shared inline highlight stays engine-free'` case) importing `{ HighlightedCodespan, markedInlineCode }` from `@humanspeak/svelte-markdown/extensions/highlight` and asserting `expectInitialMissing` and `expectAllMissing` for `['node_modules/shiki', 'node_modules/@shikijs', 'node_modules/@tanstack/highlight']`.
2. Add `'shiki inline renderer stays shiki-free'` importing `{ HighlightedCodespan, markedInlineCode }` from `@humanspeak/svelte-markdown/extensions/shiki` and asserting `node_modules/shiki` and `node_modules/@shikijs` are excluded.
3. Add `'tanstack-highlight inline renderer stays engine-free'` importing `{ HighlightedCodespan, markedInlineCode }` from `@humanspeak/svelte-markdown/extensions/tanstack-highlight` and asserting `node_modules/@tanstack/highlight` and `node_modules/shiki` are excluded.

**Verify**: `pnpm package && pnpm test:tree-shaking` → exit 0, every case prints `✓` including the new inline cases.

### Step 2: Update `README.md` for inline code highlighting

Edit `README.md`:

1. Update the feature bullet (around line 30) to mention both fenced code blocks (`HighlightedCode`) and opt-in inline code spans (`HighlightedCodespan` + `markedInlineCode`).
2. In `### Syntax Highlighting (Shiki or TanStack Highlight)` (lines 811–868):
    - Update the exports table row for `@humanspeak/svelte-markdown/extensions/highlight` to include `HighlightedCodespan` and `markedInlineCode`.
    - Add a concise **Inline code spans (`HighlightedCodespan`)** subsection showing:
        - Pairing `extensions={[markedInlineCode()]}` with `renderers={{ code: HighlightedCode, codespan: HighlightedCodespan }}` using the same highlighter.
        - Supported annotation syntax: `` `const x = 1`{lang="ts"} `` (MDC) and `` `const x = 1`{:ts} `` (shorthand). Plain unannotated backticks (`` `plain` ``) render as standard `<code>` untouched unless a wrapper supplies `defaultLang`.
        - Note that `markedInlineCode()` is stateless and tail-window-safe, so streaming stays fully enabled.
    - Update the bundle guidance paragraph to mention that importing `HighlightedCodespan` or `markedInlineCode` alone also pulls in neither engine.

**Verify**: `trunk fmt && trunk check` → exit 0, `markdownlint` passes on `README.md`.

### Step 3: Close the inline-code highlighting gap in `.competitive-intel/state.json`

Edit `.competitive-intel/state.json`:

1. Remove the first object from `open_gaps` (`"gap": "inline-code syntax highlighting (Shiki/Rangi on codespans)"`, lines 274–280). Do NOT modify any other `open_gaps` entry.
2. Append a new entry to `closed_gaps` (after `"deep-nesting-cap"`):
    ```json
    {
        "id": "inline-code-highlighting",
        "gap": "inline-code syntax highlighting (Shiki/Rangi on codespans)",
        "opened": "2026-10-24",
        "closed": "<today's YYYY-MM-DD>",
        "resolution": "shipped",
        "how": "opt-in HighlightedCodespan + tail-window-safe markedInlineCode() ({lang=\"...\"} / {:...}) + optional highlightInline() on CodeHighlighter, TanStack Highlight, and Shiki engines",
        "announced": false
    }
    ```
    (Use today's actual calendar date for `closed`.)

**Verify**:

1. `node -e "const s = JSON.parse(require('fs').readFileSync('.competitive-intel/state.json', 'utf8')); console.log('open:', s.open_gaps.length, 'closed:', s.closed_gaps.map(g => g.id))"` → valid JSON, `open: 3`, `closed` includes `'inline-code-highlighting'`.
2. `trunk fmt && trunk check` → exit 0, no issues.
3. `pnpm check && pnpm test` → exit 0, coverage ≥ 90%.

## Test plan

- **Red-first exemption**: This plan adds bundle tree-shaking checks and updates documentation/metadata (`README.md`, `.competitive-intel/state.json`); runtime behavior is tested in Plans 001–003.
- Bundle verification: `pnpm package && pnpm test:tree-shaking` proves zero engine leakage for the new exports across all three subpaths and isolated no-peer installation.
- Full verification: `pnpm test` confirms overall repository coverage remains ≥ 90%.

## Done criteria

ALL must hold:

- [ ] `scripts/tree-shaking.mjs` verifies `HighlightedCodespan` and `markedInlineCode` stay engine-free on `extensions/highlight`, `extensions/shiki`, and `extensions/tanstack-highlight`
- [ ] `pnpm package && pnpm test:tree-shaking` exits 0
- [ ] `README.md` documents `HighlightedCodespan`, `markedInlineCode`, and `{lang="..."}` / `{:...}` syntax
- [ ] `.competitive-intel/state.json` moves the inline-code highlighting gap from `open_gaps` to `closed_gaps` with `announced: false` and remains valid JSON
- [ ] `pnpm check` exits 0
- [ ] `trunk check` exits 0
- [ ] `pnpm test` exits 0 with coverage ≥ 90%
- [ ] No files outside the in-scope list are modified (`git status`)
- [ ] `.agents/.plans/inline-code-highlighting/README.md` status row updated

## STOP conditions

Stop and report back (do not improvise) if:

- Plans 001–003 are not yet present on the branch.
- `pnpm test:tree-shaking` reports that `HighlightedCodespan` or `markedInlineCode` pulls `shiki`, `@shikijs`, or `@tanstack/highlight` into a bundle (that indicates a source-graph leak in Plans 001–003).
- `pnpm test` fails coverage thresholds (< 90%).
- A step's verification fails twice after a reasonable fix attempt.

## Maintenance notes

- Keep `announced: false` in `.competitive-intel/state.json` so the next `competitive-intel-digest` run picks up the newly closed gap and marks it announced after reporting it.
- Once released to npm, a follow-up digest run can add the exact version/PR number to `closed_gaps[].how` (matching the other closed entries).
