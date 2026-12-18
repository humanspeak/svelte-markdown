# Plan 002: Implement `highlightInline` on `createTanstackHighlighter` and re-export inline helpers

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report — do not improvise. When done, update the status row for this plan
> in the `README.md` that sits alongside this plan file (`.agents/.plans/inline-code-highlighting/README.md`) —
> unless a reviewer dispatched you and told you they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 99d7ede..HEAD -- src/lib/extensions/tanstack-highlight/`
> If any in-scope file changed since this plan was written, compare the
> "Current state" excerpts against the live code before proceeding; on a
> mismatch, treat it as a STOP condition.

## Status

- **Priority**: P1
- **Effort**: S
- **Risk**: LOW
- **Depends on**: `001-inline-highlight-core.md` (requires optional `highlightInline` on `CodeHighlighter`, `renderInlineFallback`, `HighlightedCodespan`, and `markedInlineCode` from `extensions/highlight`)
- **Wave**: 2
- **Category**: direction
- **Planned at**: commit `99d7ede`, 2026-12-18

## Why this matters

TanStack Highlight is the repo's lightweight (~4 KB gzip), synchronous, CSS-variable-themed highlighting engine for streaming chat and agent UIs. `@tanstack/highlight/core` already exports `tokenize`, `renderTokens`, and `renderNodesToHtml`, and `@tanstack/highlight/theme`'s `createThemeBaseCss()` emits unscoped `.th-*` token color rules — so implementing `highlightInline` on `createTanstackHighlighter` gives inline code spans full synchronous highlighting and automatic light/dark theme support with almost zero extra bundle weight.

## Current state

- `src/lib/extensions/tanstack-highlight/createTanstackHighlighter.ts` (lines 27–82):

```ts
import { createHighlighter, type LanguageDefinition } from '@tanstack/highlight/core'
import { renderFallback, type CodeHighlighter } from '../highlight/codeHighlighter.js'

export const TANSTACK_FALLBACK_CLASS = 'th-code th-code--fallback'
// ...
export const createTanstackHighlighter = (
    options: CreateTanstackHighlighterOptions
): CodeHighlighter => {
    const highlighter = createHighlighter({ languages: options.languages })
    const plaintextFallback = options.plaintextFallback ?? true

    const hasLang = (lang: string): boolean =>
        lang !== '' && highlighter.normalizeLanguage(lang) !== 'plaintext'

    return {
        hasLang,
        highlight(code: string, lang: string): string {
            if (!plaintextFallback && !hasLang(lang)) {
                return renderFallback(code, lang, TANSTACK_FALLBACK_CLASS)
            }
            try {
                return highlighter.highlightToHtml(code, { lang })
            } catch {
                return renderFallback(code, lang, TANSTACK_FALLBACK_CLASS)
            }
        }
    }
}
```

- Verified runtime behavior of `@tanstack/highlight/core` (v1.2.12 in `devDependencies`, `>=0.1.0` peer):
    - `highlighter.tokenize('const x = 1', { lang: 'typescript' })` returns `{ code: 'const x = 1', lang: 'ts', tokens: [...] }`.
    - `renderNodesToHtml(renderTokens(tokens))` returns `<span class="th-token th-keyword">const</span> x = <span class="th-token th-number">1</span>` (no `<pre>` or `<code>` wrapper; all text nodes HTML-escaped).
    - For adversarial/unknown `lang` (e.g. `"><img src=x>`), `highlighter.tokenize(...)` normalizes `lang` to `'plaintext'` and escapes all code text (`<script>` → `&lt;script&gt;`).
- `src/lib/extensions/tanstack-highlight/index.ts` — re-exports `HIGHLIGHT_CONTEXT_KEY`, `HighlightedCode`, `getCodeHighlighter`, `setCodeHighlighter`, `CodeHighlighter` from `../highlight/index.js`, and `TANSTACK_FALLBACK_CLASS`, `createTanstackHighlighter`, `CreateTanstackHighlighterOptions` from `./createTanstackHighlighter.js`.
- `src/lib/extensions/tanstack-highlight/createTanstackHighlighter.test.ts` — unit tests for `highlight`, aliases, plaintext/fallback paths, error degradation, and adversarial `lang` injection.
- `src/lib/extensions/tanstack-highlight/HighlightedCode.tanstack.test.ts` — streaming compatibility, no-warning assertion, DOM parity with static render, and memoization across appended chunks.
- Repo conventions: use `trunk fmt` / `trunk check`, never `eslint-disable*`, `.js` extensions on relative TS imports.

## Commands you will need

| Purpose           | Command                                                             | Expected on success    |
| ----------------- | ------------------------------------------------------------------- | ---------------------- |
| Targeted unit run | `pnpm test:only -- src/lib/extensions/tanstack-highlight`           | exit 0, all tests pass |
| Barrel deps guard | `pnpm test:only -- src/lib/extensions/barrel-optional-deps.test.ts` | exit 0, all tests pass |
| Typecheck         | `pnpm check`                                                        | exit 0, 0 errors       |
| Format & lint     | `trunk fmt && trunk check`                                          | exit 0, no issues      |

## Scope

**In scope** (the only files you should create or modify):

- `src/lib/extensions/tanstack-highlight/createTanstackHighlighter.ts`
- `src/lib/extensions/tanstack-highlight/createTanstackHighlighter.test.ts`
- `src/lib/extensions/tanstack-highlight/index.ts`
- `src/lib/extensions/tanstack-highlight/HighlightedCodespan.tanstack.test.ts` (create)

**Out of scope** (do NOT touch):

- `src/lib/extensions/highlight/*` — owned by Plan 001.
- `src/lib/extensions/shiki/*` — owned by Plan 003.
- `scripts/tree-shaking.mjs`, `README.md`, `docs/*`, `.competitive-intel/state.json` — owned by Plans 004 and 005.

## Git workflow

- Branch: `feat/inline-code-highlighting` (or merge into it after Wave 1).
- Commit style: Conventional Commits, e.g. `feat(tanstack-highlight): add synchronous highlightInline support`.
- Do NOT push or open a PR unless instructed.

## Steps

### Step 1: Add `highlightInline` and `TANSTACK_INLINE_FALLBACK_CLASS` to `createTanstackHighlighter.ts`

Edit `src/lib/extensions/tanstack-highlight/createTanstackHighlighter.ts`:

1. Import `renderNodesToHtml` and `renderTokens` alongside `createHighlighter` from `@tanstack/highlight/core`.
2. Import `escapeHtml` and `renderInlineFallback` alongside `renderFallback` from `../highlight/codeHighlighter.js`.
3. Export `export const TANSTACK_INLINE_FALLBACK_CLASS = 'th-code-inline th-code-inline--fallback'`.
4. Add `highlightInline(code: string, lang: string): string` to the returned `CodeHighlighter` object:
    ```ts
    highlightInline(code: string, lang: string): string {
        if (!plaintextFallback && !hasLang(lang)) {
            return renderInlineFallback(code, lang, TANSTACK_INLINE_FALLBACK_CLASS)
        }
        try {
            const result = highlighter.tokenize(code, { lang })
            const normalizedLang = escapeHtml(result.lang)
            const innerHtml = renderNodesToHtml(renderTokens(result.tokens))
            return `<code class="th-code-inline th-code-inline--${normalizedLang}" data-language="${normalizedLang}">${innerHtml}</code>`
        } catch {
            return renderInlineFallback(code, lang, TANSTACK_INLINE_FALLBACK_CLASS)
        }
    }
    ```
    (Using `th-code-inline` instead of `pre.th-code` prevents block `<pre>` rules like `padding: 1rem; overflow-x: auto` from applying to inline spans, while every `.th-token` / `.th-keyword` / `.th-string` rule from `createThemeCss` continues to color tokens automatically.)

**Verify**: `pnpm check` → exit 0, 0 errors.

### Step 2: Re-export inline helpers from `src/lib/extensions/tanstack-highlight/index.ts`

Update `src/lib/extensions/tanstack-highlight/index.ts` to re-export:

- `HighlightedCodespan`, `markedInlineCode` from `../highlight/index.js`
- `TANSTACK_INLINE_FALLBACK_CLASS` from `./createTanstackHighlighter.js`

**Verify**: `pnpm test:only -- src/lib/extensions/barrel-optional-deps.test.ts` → exit 0.

### Step 3: Add unit and streaming integration tests for TanStack inline highlighting

1. Extend `src/lib/extensions/tanstack-highlight/createTanstackHighlighter.test.ts` with a `describe('highlightInline', ...)` block covering:
    - registered language emits `<code class="th-code-inline th-code-inline--ts" data-language="ts">` with `.th-keyword` spans and NO `<pre>` wrapper and NO `style=` attribute,
    - alias resolution (`typescript` → `th-code-inline--ts`),
    - unregistered language with default `plaintextFallback: true` emits `th-code-inline--plaintext` with escaped HTML,
    - unregistered language with `plaintextFallback: false` emits `<code class="th-code-inline th-code-inline--fallback" data-lang="rust">`,
    - `<script>alert(1)</script>` is escaped on every path (registered, plaintext, fallback),
    - empty string `''` returns `<code ...></code>` without throwing,
    - throwing tokenizer degrades to `TANSTACK_INLINE_FALLBACK_CLASS` fallback,
    - all 4 adversarial `lang` strings never emit raw `<img`/`<svg`/`<script` or verbatim `lang` on either engine or fallback path.
2. Create `src/lib/extensions/tanstack-highlight/HighlightedCodespan.tanstack.test.ts` (modeled on `HighlightedCode.tanstack.test.ts`):
    - renders mixed markdown with `` `const x = 1`{lang="ts"} ``, `` `{"a":1}`{:json} ``, and plain `` `unannotated` `` via `<SvelteMarkdown extensions={[markedInlineCode()]} renderers={{ code: HighlightedCode, codespan: HighlightedCodespan }} />`,
    - streaming compatibility: chunk-by-chunk streaming (including splitting mid-`{lang="ts"}` suffix!) emits NO `console.warn` async-extension warning and matches non-streaming normalized DOM,
    - memoization: an already-closed inline codespan is NOT re-highlighted (`highlightInlineSpy` call count does not grow) as trailing prose streams in after it.

**Verify**:

1. `pnpm test:only -- src/lib/extensions/tanstack-highlight` → exit 0, all tests pass.
2. `trunk fmt && trunk check` → exit 0, no issues.
3. `pnpm check` → exit 0, 0 errors.

## Test plan

- **Red-first exemption**: Net-new `highlightInline` engine method on `createTanstackHighlighter`.
- Unit tests in `src/lib/extensions/tanstack-highlight/createTanstackHighlighter.test.ts` (happy path, aliases, plaintext/fallback modes, error recovery, XSS & adversarial `lang`).
- Streaming + memoization integration tests in `src/lib/extensions/tanstack-highlight/HighlightedCodespan.tanstack.test.ts` (modeled on `HighlightedCode.tanstack.test.ts`).
- Verification: `pnpm test:only -- src/lib/extensions/tanstack-highlight` exits 0.

## Done criteria

ALL must hold:

- [ ] `createTanstackHighlighter` implements synchronous, non-throwing `highlightInline(code, lang)` and exports `TANSTACK_INLINE_FALLBACK_CLASS`
- [ ] `src/lib/extensions/tanstack-highlight/index.ts` re-exports `HighlightedCodespan`, `markedInlineCode`, and `TANSTACK_INLINE_FALLBACK_CLASS`
- [ ] Unit, adversarial-lang, streaming-parity, and memoization tests pass (`pnpm test:only -- src/lib/extensions/tanstack-highlight`)
- [ ] `pnpm check` exits 0
- [ ] `trunk check` exits 0
- [ ] No files outside the in-scope list are modified (`git status`)
- [ ] `.agents/.plans/inline-code-highlighting/README.md` status row updated

## STOP conditions

Stop and report back (do not improvise) if:

- Plan 001 is not yet merged/present on the branch (`renderInlineFallback` or `markedInlineCode` is missing).
- `@tanstack/highlight/core` does not export `renderTokens` or `renderNodesToHtml` in the installed version.
- Streaming with `markedInlineCode()` emits an async-extension warning or causes DOM divergence vs static rendering.
- A step's verification fails twice after a reasonable fix attempt.

## Maintenance notes

- `@tanstack/highlight` peer range is `>=0.1.0`; `tokenize`, `renderTokens`, and `renderNodesToHtml` are core exports. If a future major version renames them, `createTanstackHighlighter.ts` is the single file to update.
- Reviewers should check that `highlightInline` never emits a `<pre>` wrapper and always escapes `result.lang` defensively.
