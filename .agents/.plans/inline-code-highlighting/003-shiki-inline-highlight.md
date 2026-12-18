# Plan 003: Implement `highlightInline` on `createShikiHighlighter` and re-export inline helpers

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report — do not improvise. When done, update the status row for this plan
> in the `README.md` that sits alongside this plan file (`.agents/.plans/inline-code-highlighting/README.md`) —
> unless a reviewer dispatched you and told you they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 99d7ede..HEAD -- src/lib/extensions/shiki/`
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

Shiki is the repo's TextMate-grammar engine for documentation sites and editor-exact syntax colors. Shiki v4's `codeToHtml` already supports `structure: 'inline'`, returning inline `<span>` markup with no `<pre><code>` wrapper. Pairing that with the active theme's `bg` / `fg` colors from `highlighter.getTheme(theme)` produces legible, contrast-safe inline `<code class="shiki shiki-inline ...">` spans that work on both light and dark pages and stay 100% synchronous and streaming-safe.

## Current state

- `src/lib/extensions/shiki/createShikiHighlighter.ts` (lines 52–109):

```ts
export const SHIKI_FALLBACK_CLASS = 'shiki-fallback'
// ...
export const createShikiHighlighter = (options: CreateShikiHighlighterOptions): CodeHighlighter => {
    const highlighter = createHighlighterCoreSync({
        engine: createJavaScriptRegexEngine(),
        langs: options.langs as unknown as MaybeArray<LanguageRegistration>[],
        themes: options.themes as unknown as MaybeArray<ThemeRegistrationAny>[]
    })

    const loadedLangs = new Set(highlighter.getLoadedLanguages())
    const theme = options.theme ?? highlighter.getLoadedThemes()[0]

    return {
        hasLang: (lang: string): boolean => loadedLangs.has(lang),
        highlight(code: string, lang: string): string {
            if (!lang || !loadedLangs.has(lang)) {
                return renderFallback(code, lang, SHIKI_FALLBACK_CLASS)
            }
            try {
                return highlighter.codeToHtml(code, { lang, theme })
            } catch {
                return renderFallback(code, lang, SHIKI_FALLBACK_CLASS)
            }
        }
    }
}
```

- Verified runtime behavior of `shiki` (v4.6.0 in `devDependencies`, `>=4.0.0` peer):
    - `highlighter.codeToHtml('const x = 1', { lang: 'ts', theme: 'github-dark', structure: 'inline' })` returns `<span style="color:#F97583">const</span><span style="color:#79B8FF"> x</span>...` (no `<pre>` or `<code>` wrapper; `<` escaped as `&#x3C;`).
    - `highlighter.getTheme(theme)` returns the resolved theme object with `.bg` (e.g. `'#24292e'`) and `.fg` (e.g. `'#e1e4e8'`).
- `src/lib/extensions/shiki/index.ts` — re-exports `HIGHLIGHT_CONTEXT_KEY`, `HighlightedCode`, `HighlightedCode as ShikiCode`, `getCodeHighlighter`, `setCodeHighlighter`, `CodeHighlighter` from `../highlight/index.js`, plus `SHIKI_FALLBACK_CLASS`, `createShikiHighlighter`, `escapeHtml`, `CreateShikiHighlighterOptions`, `ShikiHighlighter` from `./createShikiHighlighter.js`.
- `src/lib/extensions/shiki/createShikiHighlighter.test.ts` & `src/lib/extensions/shiki/ShikiCode.test.ts` — existing unit, adversarial-`lang`, streaming, and memoization tests.
- Repo conventions: use `trunk fmt` / `trunk check`, never `eslint-disable*`, `.js` extensions on relative TS imports.

## Commands you will need

| Purpose           | Command                                                             | Expected on success    |
| ----------------- | ------------------------------------------------------------------- | ---------------------- |
| Targeted unit run | `pnpm test:only -- src/lib/extensions/shiki`                        | exit 0, all tests pass |
| Barrel deps guard | `pnpm test:only -- src/lib/extensions/barrel-optional-deps.test.ts` | exit 0, all tests pass |
| Typecheck         | `pnpm check`                                                        | exit 0, 0 errors       |
| Format & lint     | `trunk fmt && trunk check`                                          | exit 0, no issues      |

## Scope

**In scope** (the only files you should create or modify):

- `src/lib/extensions/shiki/createShikiHighlighter.ts`
- `src/lib/extensions/shiki/createShikiHighlighter.test.ts`
- `src/lib/extensions/shiki/index.ts`
- `src/lib/extensions/shiki/HighlightedCodespan.shiki.test.ts` (create)

**Out of scope** (do NOT touch):

- `src/lib/extensions/highlight/*` — owned by Plan 001.
- `src/lib/extensions/tanstack-highlight/*` — owned by Plan 002.
- `scripts/tree-shaking.mjs`, `README.md`, `docs/*`, `.competitive-intel/state.json` — owned by Plans 004 and 005.

## Git workflow

- Branch: `feat/inline-code-highlighting` (or merge into it after Wave 1).
- Commit style: Conventional Commits, e.g. `feat(shiki): add synchronous highlightInline support`.
- Do NOT push or open a PR unless instructed.

## Steps

### Step 1: Add `highlightInline` and `SHIKI_INLINE_FALLBACK_CLASS` to `createShikiHighlighter.ts`

Edit `src/lib/extensions/shiki/createShikiHighlighter.ts`:

1. Import `escapeHtml` and `renderInlineFallback` alongside `renderFallback` from `../highlight/codeHighlighter.js`.
2. Export `export const SHIKI_INLINE_FALLBACK_CLASS = 'shiki-inline-fallback'`.
3. Inside `createShikiHighlighter`, resolve the theme's inline style string safely (guarding against missing `theme` / `bg` / `fg`):
    ```ts
    const resolvedTheme = theme ? highlighter.getTheme(theme) : undefined
    const inlineThemeStyle =
        resolvedTheme?.bg || resolvedTheme?.fg
            ? ` style="${[
                  resolvedTheme.bg ? `background-color:${escapeHtml(resolvedTheme.bg)}` : '',
                  resolvedTheme.fg ? `color:${escapeHtml(resolvedTheme.fg)}` : ''
              ]
                  .filter(Boolean)
                  .join(';')}"`
            : ''
    const themeClass = theme ? ` ${escapeHtml(theme)}` : ''
    ```
    (Carrying the theme's `background-color` and `color` on `<code class="shiki shiki-inline ...">` ensures dark Shiki themes stay readable on light pages — matching how Shiki's block `<pre class="shiki ...">` behaves.)
4. Add `highlightInline(code: string, lang: string): string` to the returned `CodeHighlighter`:
    ```ts
    highlightInline(code: string, lang: string): string {
        if (!lang || !loadedLangs.has(lang)) {
            return renderInlineFallback(code, lang, SHIKI_INLINE_FALLBACK_CLASS)
        }
        try {
            const innerHtml = highlighter.codeToHtml(code, {
                lang,
                theme,
                structure: 'inline'
            })
            return `<code class="shiki shiki-inline${themeClass}"${inlineThemeStyle} data-lang="${escapeHtml(lang)}">${innerHtml}</code>`
        } catch {
            return renderInlineFallback(code, lang, SHIKI_INLINE_FALLBACK_CLASS)
        }
    }
    ```

**Verify**: `pnpm check` → exit 0, 0 errors.

### Step 2: Re-export inline helpers from `src/lib/extensions/shiki/index.ts`

Update `src/lib/extensions/shiki/index.ts` to re-export:

- `HighlightedCodespan`, `markedInlineCode` from `../highlight/index.js`
- `SHIKI_INLINE_FALLBACK_CLASS` from `./createShikiHighlighter.js`

**Verify**: `pnpm test:only -- src/lib/extensions/barrel-optional-deps.test.ts` → exit 0.

### Step 3: Add unit and streaming integration tests for Shiki inline highlighting

1. Extend `src/lib/extensions/shiki/createShikiHighlighter.test.ts` with a `describe('highlightInline', ...)` block covering:
    - registered language emits `<code class="shiki shiki-inline github-dark"` with theme `background-color` / `color`, inline `<span style="color:#...">` tokens, and NO `<pre>` wrapper,
    - alias resolution (`js` → highlighted),
    - unregistered and empty `lang` fall back to `<code class="shiki-inline-fallback"` with escaped code and escaped `data-lang`,
    - `<script>alert(1)</script>` is escaped on both registered and fallback paths (no `<script>` tag),
    - empty code `''` returns `<code ...></code>` without throwing,
    - all 4 adversarial `lang` strings never emit raw `<img`/`<svg`/`<script` or verbatim `lang` and appear only escaped inside `data-lang`.
2. Create `src/lib/extensions/shiki/HighlightedCodespan.shiki.test.ts` (modeled on `ShikiCode.test.ts`):
    - renders mixed markdown with `` `const x = 1`{lang="ts"} ``, `` `let a = 1`{:js} ``, and plain `` `unannotated` `` via `<SvelteMarkdown extensions={[markedInlineCode()]} renderers={{ code: HighlightedCode, codespan: HighlightedCodespan }} />`,
    - streaming compatibility: chunk-by-chunk streaming (splitting across backticks and `{lang="ts"}`) emits NO async-extension `console.warn` and produces normalized DOM identical to static render,
    - memoization: an already-closed inline codespan is NOT re-highlighted as trailing prose streams in after it.

**Verify**:

1. `pnpm test:only -- src/lib/extensions/shiki` → exit 0, all tests pass.
2. `trunk fmt && trunk check` → exit 0, no issues.
3. `pnpm check` → exit 0, 0 errors.

## Test plan

- **Red-first exemption**: Net-new `highlightInline` engine method on `createShikiHighlighter`.
- Unit tests in `src/lib/extensions/shiki/createShikiHighlighter.test.ts` (happy path, aliases, fallback, XSS escaping, adversarial `lang`).
- Streaming + memoization integration tests in `src/lib/extensions/shiki/HighlightedCodespan.shiki.test.ts` (modeled on `ShikiCode.test.ts`).
- Verification: `pnpm test:only -- src/lib/extensions/shiki` exits 0.

## Done criteria

ALL must hold:

- [ ] `createShikiHighlighter` implements synchronous, non-throwing `highlightInline(code, lang)` using `structure: 'inline'` and exports `SHIKI_INLINE_FALLBACK_CLASS`
- [ ] `src/lib/extensions/shiki/index.ts` re-exports `HighlightedCodespan`, `markedInlineCode`, and `SHIKI_INLINE_FALLBACK_CLASS`
- [ ] Unit, adversarial-lang, streaming-parity, and memoization tests pass (`pnpm test:only -- src/lib/extensions/shiki`)
- [ ] `pnpm check` exits 0
- [ ] `trunk check` exits 0
- [ ] No files outside the in-scope list are modified (`git status`)
- [ ] `.agents/.plans/inline-code-highlighting/README.md` status row updated

## STOP conditions

Stop and report back (do not improvise) if:

- Plan 001 is not yet merged/present on the branch (`renderInlineFallback` or `markedInlineCode` is missing).
- `shiki`'s `codeToHtml` rejects `structure: 'inline'` or `highlighter.getTheme(theme)` fails at runtime/typecheck.
- Streaming with `markedInlineCode()` emits an async-extension warning or diverges from static DOM.
- A step's verification fails twice after a reasonable fix attempt.

## Maintenance notes

- If a consumer passes a Shiki theme name that doesn't exist in `options.themes`, `highlighter.getTheme(theme)` may throw at setup time — keep that consistent with `createShikiHighlighter`'s documented setup-time throw contract, or guard only if `theme` is undefined.
- Reviewers should confirm `escapeHtml` wraps `theme`, `bg`, `fg`, and `lang` in the `<code ...>` tag construction so no raw string reaches `{@html}`.
