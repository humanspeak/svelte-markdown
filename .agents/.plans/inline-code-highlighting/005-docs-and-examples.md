# Plan 005: Update syntax-highlighting docs and add live inline-code examples in the docs site

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report — do not improvise. When done, update the status row for this plan
> in the `README.md` that sits alongside this plan file (`.agents/.plans/inline-code-highlighting/README.md`) —
> unless a reviewer dispatched you and told you they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 99d7ede..HEAD -- docs/src/routes/docs/advanced/syntax-highlighting/+page.svx docs/src/routes/examples/+page.svelte docs/src/routes/examples/highlight-engines/+page.svelte docs/src/routes/examples/shiki/+page.svelte docs/src/lib/examples/highlight-engines/ docs/src/lib/examples/shiki/`
> If any in-scope file changed since this plan was written, compare the
> "Current state" excerpts against the live code before proceeding; on a
> mismatch, treat it as a STOP condition.

## Status

- **Priority**: P2
- **Effort**: M
- **Risk**: LOW
- **Depends on**: `002-tanstack-inline-highlight.md`, `003-shiki-inline-highlight.md` (docs workspace consumes `@humanspeak/svelte-markdown` via `workspace:*`, which resolves against built `dist/` exports from Plans 001–003)
- **Wave**: 3
- **Category**: docs
- **Planned at**: commit `99d7ede`, 2026-12-18

## Why this matters

Users discovering syntax highlighting visit `/docs/advanced/syntax-highlighting`, `/examples/highlight-engines`, and `/examples/shiki` (linked from `/examples`). Updating the syntax-highlighting guide and adding live interactive demos of inline code highlighting (both side-by-side streaming in Shiki vs TanStack and a dedicated editable inline-code section on `/examples/shiki`) lets users try `` `const x = 1`{lang="ts"} `` and `` `{ "ok": true }`{:json} `` in the browser and copy-paste working Svelte 5 code.

## Current state

- `docs/package.json` depends on `"@humanspeak/svelte-markdown": "workspace:*"`. Run `pnpm package` from the repo root BEFORE `pnpm --filter docs build` / `pnpm --filter docs check` so `dist/` reflects Plans 001–003.
- `docs/vite.config.ts` mounts `docsKitVitePlugins(...)` including `demoManifestPlugin({ split: true })`, which scans `docs/src/lib/examples/<...>/demos/*.svelte` on `vite build` and automatically regenerates `docs/src/lib/demo-loaders.ts` (gitignored — see `docs/.gitignore`). Therefore, after creating a new demo `.svelte` file, you MUST run `pnpm --filter docs build` before `pnpm --filter docs check` so `demoCodeSample(...)` recognizes the new key!
- `docs/src/routes/docs/advanced/syntax-highlighting/+page.svx` (256 lines):
    - Exports table at lines 24–28 lists `@humanspeak/svelte-markdown/extensions/highlight`, `extensions/shiki`, and `extensions/tanstack-highlight`.
    - `## The CodeHighlighter Contract` (lines 44–58) shows the two-method interface (`highlight`, `hasLang`).
    - Covers TanStack setup, Shiki setup, injection order, unregistered fallbacks, streaming behavior, security (`{@html}` sink), bundle size, and JS vs Oniguruma.
- `docs/src/lib/examples/highlight-engines/demos/EnginePane.svelte` (lines 1–101):
    - Currently imports `HIGHLIGHT_CONTEXT_KEY`, `HighlightedCode`, `CodeHighlighter` from `@humanspeak/svelte-markdown/extensions/highlight`.
    - Sets `renderers = { code: HighlightedCode }` and renders `<SvelteMarkdown bind:this={markdown} source="" streaming={true} {renderers} />`.
    - Styles `.pane-out :global(:not(pre) > code)` (lines 69–75).
- `docs/src/lib/examples/highlight-engines/demos/StreamingSideBySide.svelte` (lines 19–130):
    - `DEFAULT_RESPONSE` (lines 21–73) has prose + `ts`/`js`/`json` fenced blocks; line 23 currently has plain `` `5xx` ``.
    - `timed(inner, stats)` (lines 99–111) currently wraps `hasLang` and `highlight` only — it MUST also forward and time `highlightInline` when present, otherwise `HighlightedCodespan` inside `EnginePane` would see `resolved.highlightInline === undefined` and fall back!
- `docs/src/routes/examples/highlight-engines/+page.svelte` (lines 27–98):
    - Renders `FIG-001` (`StreamingSideBySide`) with `barCells: [{ k: 'renderer', v: 'HighlightedCode' }]` and notes list.
- `docs/src/routes/examples/shiki/+page.svelte` (lines 28–164):
    - Renders `FIG-001` (`ComponentRendered.svelte` — fenced blocks) and `FIG-002` (`FallbackRendered.svelte` — unregistered fallback).
    - Exemplar live-editor demo: `docs/src/lib/examples/shiki/demos/ComponentRendered.svelte` (uses `DemoSplitV2`, debounced `<textarea>`, `setContext(SHIKI_CONTEXT_KEY, ...)`, and scoped `.md-preview` styles).
- `docs/src/routes/examples/+page.svelte` (lines 106–113 and 148–155):
    - Lists the `shiki` and `highlight-engines` cards in the `/examples` index.
- Repo conventions:
    - Use `trunk fmt` and `trunk check` (never raw prettier/eslint).
    - Never use `eslint-disable*`; use `<!-- trunk-ignore(eslint/...) -->` if needed.
    - Note in `.svx` files: `mdsvex` highlights fenced code blocks at build time; keep Svelte/TS snippets valid and avoid unescaped `{` in plain prose where Svelte would parse them as expressions (wrap syntax examples like `` `const x = 1`{lang="ts"} `` in backticks — mdsvex escapes inline code automatically, verify via `pnpm --filter docs build`).

## Commands you will need

| Purpose               | Command                    | Expected on success                   |
| --------------------- | -------------------------- | ------------------------------------- |
| Build workspace pkg   | `pnpm package`             | exit 0, `dist/` updated               |
| Build docs + manifest | `pnpm --filter docs build` | exit 0, regenerates `demo-loaders.ts` |
| Typecheck docs        | `pnpm --filter docs check` | exit 0, 0 errors                      |
| Format & lint         | `trunk fmt && trunk check` | exit 0, no issues                     |

## Scope

**In scope** (the only tracked files you should create or modify):

- `docs/src/routes/docs/advanced/syntax-highlighting/+page.svx`
- `docs/src/lib/examples/highlight-engines/demos/EnginePane.svelte`
- `docs/src/lib/examples/highlight-engines/demos/StreamingSideBySide.svelte`
- `docs/src/routes/examples/highlight-engines/+page.svelte`
- `docs/src/lib/examples/shiki/demos/InlineCodespanRendered.svelte` (create)
- `docs/src/routes/examples/shiki/+page.svelte`
- `docs/src/routes/examples/+page.svelte`

**Out of scope** (do NOT touch):

- `src/lib/*`, `scripts/tree-shaking.mjs`, `README.md`, `.competitive-intel/state.json` — owned by Plans 001–004.
- `docs/src/lib/docsNav.ts` — `/examples/shiki` and `/examples/highlight-engines` are already in the nav.
- Generated gitignored files under `docs/static/` or `docs/src/lib/demo-loaders.ts` — let `pnpm --filter docs build` regenerate them automatically; do not force-add them to git.

## Git workflow

- Branch: `feat/inline-code-highlighting` (after Plans 001–003 are merged into it).
- Commit style: Conventional Commits, e.g. `docs(examples): document and showcase inline code highlighting`.
- Do NOT push or open a PR unless instructed.

## Steps

### Step 1: Ensure workspace package `dist/` is built

Run `pnpm package` from the repo root so `docs`'s `workspace:*` dependency sees `HighlightedCodespan`, `markedInlineCode`, and `highlightInline`.

**Verify**: `pnpm package` → exit 0, `dist/extensions/highlight/index.d.ts` contains `HighlightedCodespan` and `markedInlineCode`.

### Step 2: Update `/docs/advanced/syntax-highlighting`

Edit `docs/src/routes/docs/advanced/syntax-highlighting/+page.svx`:

1. Update the top subpath table (line 26) to list `HighlightedCodespan` and `markedInlineCode` under `@humanspeak/svelte-markdown/extensions/highlight`.
2. Update `## The CodeHighlighter Contract` (lines 48–55) to include the optional `highlightInline?(code: string, lang: string): string` method and note that it is optional so existing custom engines keep working.
3. Add a dedicated `## Inline Code Highlighting` section (placed cleanly after `## Wire It Up — Shiki` or before `## Choosing How to Inject the Highlighter`) covering:
    - Why inline code needs an opt-in Marked extension (`markedInlineCode()`) while fenced blocks do not: standard CommonMark inline backticks carry no language identifier.
    - Supported syntax: MDC attribute form (`` `const x = 1`{lang="ts"} ``) and shorthand colon form (`` `const x = 1`{:ts} ``). Plain unannotated backticks (`` `plain` ``) stay untouched as plain `<code>` (unless a wrapper passes `defaultLang`).
    - Minimal copy-paste Svelte example wiring `extensions={[markedInlineCode()]}` and `renderers={{ code: HighlightedCode, codespan: HighlightedCodespan }}`.
    - Styling note: TanStack Highlight emits `<code class="th-code-inline th-code-inline--ts">` (token colors come from `createThemeCss`; style `code.th-code-inline` for background/padding); Shiki emits `<code class="shiki shiki-inline ...">` with the active theme's background and foreground colors inline.
    - Streaming & security: `markedInlineCode()` is stateless and marked `tailWindowSafeExtension` (streaming tail-window stays enabled), linear-time bounded on unclosed backticks, and strictly `lang`-only (no arbitrary attribute injection).
4. Briefly note in `## Bundle Size — Why It's Opt-in` that importing `HighlightedCodespan` or `markedInlineCode` alone also pulls in neither engine.

**Verify**: `pnpm --filter docs build` → exit 0 (proves `mdsvex` compiles all inline/fenced code snippets cleanly with no Svelte brace-parsing errors).

### Step 3: Showcase inline code highlighting in `/examples/highlight-engines`

1. Edit `docs/src/lib/examples/highlight-engines/demos/EnginePane.svelte`:
    - Import `HighlightedCodespan` and `markedInlineCode` alongside `HighlightedCode` from `@humanspeak/svelte-markdown/extensions/highlight`.
    - Update `renderers` to `{ code: HighlightedCode, codespan: HighlightedCodespan }` (update `CodeRenderers` interface with `codespan: RendererComponent`).
    - Pass `extensions={[markedInlineCode()]}` to `<SvelteMarkdown ... />`.
    - Add CSS rules for inline highlighted spans so both engines look crisp inside prose:
        ```css
        .pane-out :global(code.th-code-inline) {
            background: var(--th-background);
            color: var(--th-token);
            border: 1px solid var(--brut-rule);
            padding: 1px 5px;
        }
        .pane-out :global(code.shiki-inline) {
            border: 1px solid var(--brut-rule);
            padding: 1px 5px;
        }
        ```
2. Edit `docs/src/lib/examples/highlight-engines/demos/StreamingSideBySide.svelte`:
    - In `timed(inner, stats)` (lines 99–111), forward and time `highlightInline` when `inner.highlightInline` exists:
        ```ts
        const timed = (inner: CodeHighlighter, stats: EngineStats): CodeHighlighter => ({
            hasLang: (lang) => inner.hasLang(lang),
            highlight(code, lang) {
                const started = performance.now()
                const html = inner.highlight(code, lang)
                const elapsed = performance.now() - started
                stats.calls += 1
                stats.totalMs += elapsed
                stats.lastMs = elapsed
                if (elapsed > stats.peakMs) stats.peakMs = elapsed
                return html
            },
            ...(inner.highlightInline
                ? {
                      highlightInline(code: string, lang: string) {
                          const started = performance.now()
                          const html = inner.highlightInline!(code, lang)
                          const elapsed = performance.now() - started
                          stats.calls += 1
                          stats.totalMs += elapsed
                          stats.lastMs = elapsed
                          if (elapsed > stats.peakMs) stats.peakMs = elapsed
                          return html
                      }
                  }
                : {})
        })
        ```
    - In `DEFAULT_RESPONSE`, enrich the prose with realistic annotated inline code spans alongside an unannotated plain span, e.g.:
        - Keep plain `` `5xx` `` (shows unannotated backticks stay plain),
        - Add `` `fetchWithRetry(input, init)`{lang="ts"} ``, `` `RetryOptions`{:ts} ``, and `` `{ "attempts": 3 }`{:json} `` in the opening and closing paragraphs.
    - Update the top bar renderer label (`HighlightedCode + HighlightedCodespan`) if appropriate while keeping layout compact.
3. Edit `docs/src/routes/examples/highlight-engines/+page.svelte`:
    - Update `description`, `barCells` (e.g. `[{ k: 'renderers', v: 'HighlightedCode + HighlightedCodespan' }]`), and add a bullet in `streamingNotes` explaining inline code highlighting via `markedInlineCode()` (`{lang="ts"}` / `{:ts}`) staying streaming-safe.

**Verify**: `pnpm --filter docs build` → exit 0.

### Step 4: Add a dedicated live inline-code demo section to `/examples/shiki` and update `/examples` index

1. Create `docs/src/lib/examples/shiki/demos/InlineCodespanRendered.svelte` (modeled on `ComponentRendered.svelte` using `DemoSplitV2` with a debounced live `<textarea>` editor):
    - Injects a Shiki highlighter via `setContext(HIGHLIGHT_CONTEXT_KEY, createShikiHighlighter({ langs: [js, ts, json], themes: [githubDark] }))`.
    - Wires `extensions={[markedInlineCode()]}` and `renderers={{ code: HighlightedCode, codespan: HighlightedCodespan }}`.
    - Default editable markdown demonstrates all 4 behaviors clearly:
        1. MDC attribute syntax: `` `const answer: number = 42`{lang="ts"} ``
        2. Shorthand colon syntax: `` `{ "streaming": true }`{:json} `` and `` `items.filter(Boolean)`{:js} ``
        3. Plain unannotated backticks left untouched: `` `npm install` ``
        4. Unregistered language safe fallback: `` `fn main() { println!("<b>safe</b>"); }`{lang="rust"} ``
    - Styles `code.shiki-inline` and `code.shiki-inline-fallback` cleanly alongside plain `:not(pre) > code`.
2. Edit `docs/src/routes/examples/shiki/+page.svelte`:
    - Import `InlineCodespanRendered` from `#lib/examples/shiki/demos/InlineCodespanRendered.svelte`.
    - Add `FIG-003` (`tag: 'INLINE'`, `title: { prefix: 'inline ', accent: 'codespans', end: '.' }`) to `sections`, with `inlineSection`, `inlineNotes` (explaining `HighlightedCodespan`, `markedInlineCode()`, `{lang="..."}` / `{:...}`, plain backtick pass-through, and safe fallback), and `inlineCode` using `demoCodeSample('shiki/demos/InlineCodespanRendered.svelte', 'inline-codespan-rendered', 'InlineCodespanRendered.svelte')`.
    - Note: `FIG-001` (`ComponentRendered.svelte`) intentionally shows `code`-only highlighting, so keep `ComponentRendered.svelte` untouched — it pairs nicely as a contrast before `FIG-003` opts into `codespan`.
3. Edit `docs/src/routes/examples/+page.svelte`:
    - Update the `shiki` and `highlight-engines` card descriptions (lines 110–112 and 152–154) to mention inline code spans alongside fenced blocks.

**Verify**:

1. `pnpm --filter docs build` → exit 0 (regenerates `docs/src/lib/demo-loaders.ts` with `shiki/demos/InlineCodespanRendered.svelte` and compiles the full site + favicon check).
2. `pnpm --filter docs check` → exit 0, 0 errors.
3. `trunk fmt && trunk check` → exit 0, no issues.

## Test plan

- **Red-first exemption**: Documentation pages and interactive docs-site demos have no unit-test runtime surface in the library test suite; verification is the full SvelteKit docs build (including mdsvex compilation, `docs-kit` manifest generation, and favicon/asset checks), `svelte-check`, and `trunk check`.
- Verification commands:
    1. `pnpm package` → exit 0
    2. `pnpm --filter docs build` → exit 0
    3. `pnpm --filter docs check` → exit 0, 0 errors
    4. `trunk check` → exit 0

## Done criteria

ALL must hold:

- [ ] `docs/src/routes/docs/advanced/syntax-highlighting/+page.svx` documents `HighlightedCodespan`, `markedInlineCode()`, `{lang="..."}` / `{:...}` syntax, optional `highlightInline`, streaming, security, and theming
- [ ] `docs/src/lib/examples/highlight-engines/demos/EnginePane.svelte` and `StreamingSideBySide.svelte` wire `HighlightedCodespan` + `markedInlineCode()` and time `highlightInline` calls in both Shiki and TanStack panes
- [ ] `docs/src/routes/examples/highlight-engines/+page.svelte` reflects inline codespan highlighting in copy/notes
- [ ] `docs/src/lib/examples/shiki/demos/InlineCodespanRendered.svelte` and `FIG-003` in `docs/src/routes/examples/shiki/+page.svelte` provide a live editable inline-code highlighting demo
- [ ] `docs/src/routes/examples/+page.svelte` mentions inline code highlighting on the highlighting cards
- [ ] `pnpm package && pnpm --filter docs build` exits 0
- [ ] `pnpm --filter docs check` exits 0
- [ ] `trunk check` exits 0
- [ ] No tracked files outside the in-scope list are modified (`git status`)
- [ ] `.agents/.plans/inline-code-highlighting/README.md` status row updated

## STOP conditions

Stop and report back (do not improvise) if:

- `pnpm package` fails or `dist/extensions/highlight/index.d.ts` does not export `HighlightedCodespan` and `markedInlineCode`.
- `pnpm --filter docs build` fails to generate `shiki/demos/InlineCodespanRendered.svelte` into `docs/src/lib/demo-loaders.ts`.
- `mdsvex` throws a Svelte parse error on `{lang="ts"}` inside `.svx` prose that cannot be resolved by keeping it in inline/fenced code blocks.
- A step's verification fails twice after a reasonable fix attempt.

## Maintenance notes

- Because `docs/src/lib/demo-loaders.ts` is generated on `vite build` (gitignored), any future developer renaming or moving `InlineCodespanRendered.svelte` must update the `demoCodeSample(...)` key in `docs/src/routes/examples/shiki/+page.svelte` and re-run `pnpm --filter docs build`.
- In `StreamingSideBySide.svelte`, any future method added to `CodeHighlighter` should also be forwarded inside `timed(...)` so the instrumented wrapper stays transparent.
