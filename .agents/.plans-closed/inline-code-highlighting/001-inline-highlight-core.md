# Plan 001: Add engine-agnostic inline code highlighting contract, `HighlightedCodespan`, and `markedInlineCode`

> **Executor instructions**: Follow this plan step by step. Run every
> verification command and confirm the expected result before moving to the
> next step. If anything in the "STOP conditions" section occurs, stop and
> report — do not improvise. When done, update the status row for this plan
> in the `README.md` that sits alongside this plan file (`.agents/.plans/inline-code-highlighting/README.md`) —
> unless a reviewer dispatched you and told you they maintain the index.
>
> **Drift check (run first)**: `git diff --stat 99d7ede..HEAD -- src/lib/extensions/highlight/ src/lib/renderers/Codespan.svelte src/lib/utils/tail-window.ts src/lib/extensions/barrel-optional-deps.test.ts`
> If any in-scope file changed since this plan was written, compare the
> "Current state" excerpts against the live code before proceeding; on a
> mismatch, treat it as a STOP condition.

## Status

- **Priority**: P1
- **Effort**: M
- **Risk**: LOW
- **Depends on**: none
- **Wave**: 1
- **Category**: direction
- **Planned at**: commit `99d7ede`, 2026-12-18

## Why this matters

`@humanspeak/svelte-markdown` already ships an engine-agnostic syntax-highlighting contract (`CodeHighlighter`) and `HighlightedCode` renderer for fenced code blocks, but inline backtick spans (`codespan`) always render as plain `<code>{code}</code>`. Competitors such as `@comark/svelte` support syntax-highlighted inline code via attribute annotations like `` `const x = 1`{lang="ts"} ``, and `.competitive-intel/state.json` tracks this as an open gap. Adding an optional `highlightInline` method to `CodeHighlighter`, an opt-in engine-free `HighlightedCodespan` renderer, and a stateless tail-window-safe `markedInlineCode()` extension gives both Shiki and TanStack Highlight engines (and custom highlighters) first-class inline highlighting with zero overhead for consumers who do not opt in.

## Current state

- `src/lib/extensions/highlight/codeHighlighter.ts` — defines the shared `CodeHighlighter` interface, `escapeHtml`, `FALLBACK_CLASS`, and `renderFallback` (lines 24–67):

```ts
export interface CodeHighlighter {
    highlight(_code: string, _lang: string): string
    hasLang(_lang: string): boolean
}

export const escapeHtml = (value: string): string =>
    value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')

export const FALLBACK_CLASS = 'highlight-fallback'

export const renderFallback = (code: string, lang: string, className = FALLBACK_CLASS): string => {
    const langAttr = lang ? ` data-lang="${escapeHtml(lang)}"` : ''
    return `<pre class="${className}"${langAttr}><code>${escapeHtml(code)}</code></pre>`
}
```

- `src/lib/extensions/highlight/HighlightedCode.svelte` — engine-agnostic fenced-code renderer (lines 30–56). Resolves highlighter in priority order: explicit `highlighter` prop → `getContext<CodeHighlighter | undefined>(HIGHLIGHT_CONTEXT_KEY)` → `getCodeHighlighter()`. Memoizes HTML via `$derived` and uses `<!-- trunk-ignore(eslint/svelte/no-at-html-tags) -->` before `{@html html}`.
- `src/lib/extensions/highlight/index.ts` — exports `FALLBACK_CLASS`, `escapeHtml`, `renderFallback`, `CodeHighlighter`, `HIGHLIGHT_CONTEXT_KEY`, `getCodeHighlighter`, `setCodeHighlighter`, and `HighlightedCode`. Must stay free of optional engine peers (`shiki`, `@tanstack/highlight`, `pele`, `mermaid`), enforced by `src/lib/extensions/barrel-optional-deps.test.ts:90-99`.
- `src/lib/renderers/Codespan.svelte` — built-in inline code renderer (lines 25–35). Normalizes `raw` using CommonMark rules when `text` is absent:

```ts
const codeFromRaw = (source: string): string => {
    const delimited = /^(`+)([\s\S]*?)\1$/.exec(source)
    const code = (delimited ? delimited[2] : source).replace(/\n/g, ' ')
    const padded = /[^ ]/.test(code) && code.startsWith(' ') && code.endsWith(' ')
    return padded ? code.slice(1, -1) : code
}
```

- `src/lib/Parser.svelte` — dispatches general tokens via `<GeneralComponent {...sanitizedRest} {streamingText}>` (line 633), so any extra `lang` field placed on a `codespan` token automatically reaches `renderers.codespan` (and snippet overrides) without modifying `Parser.svelte`.
- `src/lib/utils/tail-window.ts` — exports `tailWindowSafeExtension(ext)` which marks every tokenizer function on `ext.extensions` with `TAIL_WINDOW_SAFE` so `IncrementalParser` (`src/lib/utils/incremental-parser.ts:713-720`) keeps its streaming tail-window optimization enabled.
- `src/lib/extensions/footnote/markedFootnote.ts:134-154` & `src/lib/test/elapsed.ts` — repo exemplar for linear-time inline Marked tokenizers: `start(src)` returns the single-character opener index (``src.indexOf('`')``), and `tokenizer(src)` bounds its scan window so pathological unclosed-delimiter inputs stay well under `LINEAR_BUDGET_MS` (1000 ms).
- `src/lib/test/HighlightContextHost.svelte` & `src/lib/extensions/highlight/HighlightedCode.test.ts` — exemplar test host and unit tests for context/prop/singleton resolution order.
- Repo conventions (from `AGENTS.md` and `.trunk/trunk.yaml`):
    - Always format/lint with `trunk fmt` and `trunk check` — never invoke `npx prettier` or `npx eslint` directly.
    - Never write `eslint-disable*` comments; always use Trunk inline ignores (`// trunk-ignore(eslint/...)` or `<!-- trunk-ignore(eslint/svelte/no-at-html-tags) -->`).
    - Match `camelCase`, `prefer-const`, `no-var`, and `.js` extensions on relative TS imports (`#lib/...` or `./...js`).

## Commands you will need

| Purpose           | Command                                                             | Expected on success    |
| ----------------- | ------------------------------------------------------------------- | ---------------------- |
| Targeted unit run | `pnpm test:only -- src/lib/extensions/highlight`                    | exit 0, all tests pass |
| Barrel deps guard | `pnpm test:only -- src/lib/extensions/barrel-optional-deps.test.ts` | exit 0, all tests pass |
| Typecheck         | `pnpm check`                                                        | exit 0, 0 errors       |
| Format            | `trunk fmt`                                                         | exit 0                 |
| Lint              | `trunk check`                                                       | exit 0, no issues      |
| Full unit suite   | `pnpm test:only`                                                    | exit 0, all tests pass |

## Scope

**In scope** (the only files you should create or modify):

- `src/lib/extensions/highlight/codeHighlighter.ts`
- `src/lib/extensions/highlight/codeHighlighter.test.ts`
- `src/lib/extensions/highlight/markedInlineCode.ts` (create)
- `src/lib/extensions/highlight/markedInlineCode.test.ts` (create)
- `src/lib/extensions/highlight/HighlightedCodespan.svelte` (create)
- `src/lib/extensions/highlight/HighlightedCodespan.test.ts` (create)
- `src/lib/test/HighlightCodespanContextHost.svelte` (create)
- `src/lib/extensions/highlight/index.ts`

**Out of scope** (do NOT touch, even though they look related):

- `src/lib/extensions/tanstack-highlight/*` — handled in Plan 002.
- `src/lib/extensions/shiki/*` — handled in Plan 003.
- `src/lib/Parser.svelte`, `src/lib/SvelteMarkdown.svelte`, `src/lib/renderers/Codespan.svelte` — `Parser.svelte` already forwards token props; default `Codespan.svelte` must remain unchanged.
- `src/lib/extensions/index.ts` — keep highlighting exports on `extensions/highlight` and engine subpaths only.
- `README.md`, `docs/*`, `scripts/tree-shaking.mjs`, `.competitive-intel/state.json` — handled in Plans 004 and 005.

## Git workflow

- Branch: `feat/inline-code-highlighting` created off fresh `origin/main` (if not already on that branch or worktree).
- Commit style: Conventional Commits matching `git log`, e.g. `feat(highlight): add HighlightedCodespan, markedInlineCode, and highlightInline contract`.
- Do NOT push or open a PR unless the operator explicitly instructs it.

## Steps

### Step 1: Extend `CodeHighlighter` contract with optional `highlightInline` and inline fallback helper

Edit `src/lib/extensions/highlight/codeHighlighter.ts`:

1. Add an optional method to `CodeHighlighter`:
    ```ts
    /**
     * Optional inline-code highlighter for `HighlightedCodespan.svelte`.
     *
     * Synchronous and must never throw — for an unregistered (or empty) `lang`
     * or any failure, return an escaped `<code>` fallback via
     * {@link renderInlineFallback}. Must return a single `<code>...</code>`
     * element (never a block `<pre>`). Optional so existing custom
     * `CodeHighlighter` implementations remain valid without changes.
     */
    highlightInline?(_code: string, _lang: string): string
    ```
2. Export `INLINE_FALLBACK_CLASS = 'highlight-inline-fallback'`.
3. Export `renderInlineFallback`:
    ```ts
    export const renderInlineFallback = (
        code: string,
        lang: string,
        className = INLINE_FALLBACK_CLASS
    ): string => {
        const langAttr = lang ? ` data-lang="${escapeHtml(lang)}"` : ''
        return `<code class="${className}"${langAttr}>${escapeHtml(code)}</code>`
    }
    ```
4. Update `src/lib/extensions/highlight/codeHighlighter.test.ts` with tests for `renderInlineFallback`:
    - emits escaped `<code class="highlight-inline-fallback">` when `lang` is empty,
    - escapes adversarial `lang` values (e.g. `"><img src=x onerror=alert(1)>`) into `data-lang` only,
    - accepts custom `className`,
    - escapes `<script>alert(1)</script>` in `code`.

**Verify**: `pnpm test:only -- src/lib/extensions/highlight/codeHighlighter.test.ts` → exit 0, all tests pass.

### Step 2: Implement stateless, linear-time `markedInlineCode()` Marked extension

Create `src/lib/extensions/highlight/markedInlineCode.ts`:

1. Define constants and regexes:
    - `MAX_INLINE_CODE_LENGTH = 4096` (bounds scan window on unclosed backticks so pathological inputs stay O(N)).
    - `MAX_LANG_LENGTH = 128`
    - Attribute suffix regex (non-backtracking, anchored at start of the slice immediately after the closing backticks):
        ```ts
        const INLINE_LANG_SUFFIX = new RegExp(
            `^\\{(?:lang=(?:"([^"}\\r\\n]{1,${MAX_LANG_LENGTH}})"|'([^'}\\r\\n]{1,${MAX_LANG_LENGTH}})'|([^\\s"'}\\r\\n]{1,${MAX_LANG_LENGTH}}))|:([^\\s"'}\\r\\n]{1,${MAX_LANG_LENGTH}}))\\}`
        )
        ```
        This accepts MDC syntax (`` `code`{lang="ts"} ``, `` `code`{lang='ts'} ``, `` `code`{lang=ts} ``) and shorthand colon syntax (`` `code`{:ts} ``). It deliberately rejects arbitrary HTML attributes inside `{...}` so untrusted markdown cannot inject attributes.
2. Implement `normalizeCodespanText(rawContent: string): string` matching CommonMark (`Codespan.svelte`):
    - Replace `\r\n` and `\r` / `\n` with `' '` (match Marked: `.replace(/\n/g, ' ')`, or normalize `\r\n?` first).
    - If `/[^ ]/.test(code) && code.startsWith(' ') && code.endsWith(' ')`, strip one leading and one trailing space.
3. Implement `export const markedInlineCode = (): MarkedExtension => tailWindowSafeExtension({ extensions: [{ name: 'codespan', level: 'inline', start, tokenizer }] })`:
    - `start(src: string)`:
        ```ts
        const index = src.indexOf('`')
        return index === -1 ? undefined : index
        ```
        (Important: do NOT search for `` `{ `` in `start()`, because scanning for a two-char sequence on a long run of plain backticks is O(N²). Marked's built-in inline `text` rule already stops at every `` ` ``.)
    - `tokenizer(src: string)`:
        - Fast-fail: `if (!src.startsWith('`')) return undefined`.
        - Count opening backtick run length `ticksLen`.
        - Scan within `windowEnd = Math.min(src.length, ticksLen + MAX_INLINE_CODE_LENGTH + ticksLen)` for the **first** exact-length closing backtick run (`end - next === ticksLen`). If a run has a different length, advance `pos = end` and keep scanning within `windowEnd`.
        - If no closing run is found, or `src[closeIdx + ticksLen] !== '{'`, return `undefined` (plain backticks fall straight through to Marked's native `codespan` rule).
        - Test `INLINE_LANG_SUFFIX.exec(src.slice(closeIdx + ticksLen, closeIdx + ticksLen + MAX_LANG_LENGTH + 10))`. If no match, return `undefined`.
        - Extract `lang = match[1] ?? match[2] ?? match[3] ?? match[4] ?? ''` (trimmed; if empty return `undefined`).
        - Compute `raw = src.slice(0, closeIdx + ticksLen + match[0].length)` and `text = normalizeCodespanText(src.slice(ticksLen, closeIdx))`.
        - Return `{ type: 'codespan', raw, text, lang }`.

Create `src/lib/extensions/highlight/markedInlineCode.test.ts`:

- Tokenizes `` `const x = 1`{lang="ts"} ``, `` `const x = 1`{lang='ts'} ``, `` `const x = 1`{lang=ts} ``, and `` `const x = 1`{:ts} `` into `{ type: 'codespan', text: 'const x = 1', lang: 'ts', raw: ... }`.
- Leaves plain backticks (`` `plain` ``) untouched as standard `codespan` tokens with no `lang`.
- Leaves non-matching `{...}` suffixes (e.g. `` `x`{foo="bar"} ``, `` `x`{} ``, `` `x` {lang="ts"} `` with space before `{`) untouched as plain `codespan` + trailing text.
- Preserves multi-backtick spans and CommonMark padding: ``` `` `a` ``{lang="ts"} ``` → `text: '`a`'`, `lang: 'ts'`; `` ` x `{:js} `` → `text: 'x'`, `lang: 'js'`.
- Does not merge adjacent spans: `` `a` `b`{lang="ts"} `` emits plain `a` followed by `b` with `lang: 'ts'`.
- Verifies `isTailWindowSafe(ext.extensions![0].tokenizer)` is `true` and `ext.async` is falsy.
- Linear-time performance test using `elapsed` and `LINEAR_BUDGET_MS` from `src/lib/test/elapsed.ts`: 20,000 unclosed backticks (``'` '.repeat(20_000)`` and ```'`` '.repeat(20_000) + '`x`{lang="ts"}'```) lexes well under `LINEAR_BUDGET_MS`.

**Verify**: `pnpm test:only -- src/lib/extensions/highlight/markedInlineCode.test.ts` → exit 0, all tests pass.

### Step 3: Implement `HighlightedCodespan.svelte` and context/unit tests

Create `src/lib/extensions/highlight/HighlightedCodespan.svelte`:

- Props:
    ```ts
    interface Props {
        /** Raw markdown source of the codespan (fallback when `text` is omitted). */
        raw?: string
        /** Normalized code text parsed by Marked. */
        text?: string
        /** Optional language identifier (e.g. from `markedInlineCode`). Untrusted. */
        lang?: string
        /** Optional fallback language when `lang` is absent (for wrappers that want all inline code highlighted). */
        defaultLang?: string
        /** Optional explicit highlighter; overrides context and singleton. */
        highlighter?: CodeHighlighter
    }
    ```
- Derive `code = $derived(text ?? codeFromRaw(raw))` using the same CommonMark `codeFromRaw` helper as `Codespan.svelte` (strip optional trailing `{...}` if `raw` contains an annotated span and `text` was omitted).
- Resolve `contextHighlighter = getContext<CodeHighlighter | undefined>(HIGHLIGHT_CONTEXT_KEY)` once at init, and `resolved = $derived(highlighter ?? contextHighlighter ?? getCodeHighlighter())`.
- Compute `effectiveLang = $derived(lang || defaultLang || '')`.
- Memoize `html = $derived.by(() => { if (!effectiveLang) return undefined; if (resolved?.highlightInline) return resolved.highlightInline(code, effectiveLang); return renderInlineFallback(code, effectiveLang) })`.
- Template:
    ```svelte
    {#if html !== undefined}
        <!-- trunk-ignore(eslint/svelte/no-at-html-tags) -->
        {@html html}
    {:else}
        <code>{code}</code>
    {/if}
    ```
    Notice: when `effectiveLang` is empty (plain `` `foo` `` with no `defaultLang`), it renders plain `<code>{code}</code>` — identical to built-in `Codespan.svelte`, with zero `{@html}` usage and zero extra classes.

Create `src/lib/test/HighlightCodespanContextHost.svelte` (modeled on `src/lib/test/HighlightContextHost.svelte`): sets `HIGHLIGHT_CONTEXT_KEY` context and mounts `<HighlightedCodespan {lang} {text} {defaultLang} highlighter={propHighlighter} />`.

Create `src/lib/extensions/highlight/HighlightedCodespan.test.ts` (modeled on `HighlightedCode.test.ts`):

- Resolution order: explicit `highlighter` prop > Svelte context > `setCodeHighlighter` singleton.
- Plain unannotated span (`lang` omitted, no `defaultLang`) renders plain `<code>{text}</code>` without calling `highlightInline`.
- `defaultLang` highlights unannotated spans when provided, and explicit `lang` overrides `defaultLang`.
- Fallback behavior when `lang` is present and: (a) no highlighter is configured, or (b) configured `CodeHighlighter` does not implement optional `highlightInline` → renders `renderInlineFallback` with escaped code and escaped `data-lang` (never mounts `<script>` or raw tags from adversarial `lang`).
- Integration test with `<SvelteMarkdown source={...} extensions={[markedInlineCode()]} renderers={{ codespan: HighlightedCodespan }} />`: verifies mixed plain + `{lang="ts"}` + `{:json}` spans render as expected, and verifies `text` fallback from `raw`.

**Verify**: `pnpm test:only -- src/lib/extensions/highlight/HighlightedCodespan.test.ts` → exit 0, all tests pass.

### Step 4: Export new APIs from `src/lib/extensions/highlight/index.ts` and verify invariants

Update `src/lib/extensions/highlight/index.ts` to export:

- `INLINE_FALLBACK_CLASS`, `renderInlineFallback` from `./codeHighlighter.js`
- `markedInlineCode` from `./markedInlineCode.js`
- `default as HighlightedCodespan` from `./HighlightedCodespan.svelte`

Run the barrel optional-dependency guard, formatting, lint, typecheck, and unit tests.

**Verify**:

1. `pnpm test:only -- src/lib/extensions/barrel-optional-deps.test.ts` → exit 0, all tests pass (`extensions/highlight` remains free of `shiki`, `@tanstack/highlight`, `pele`, `mermaid`).
2. `trunk fmt && trunk check` → exit 0, no issues.
3. `pnpm check` → exit 0, 0 errors.
4. `pnpm test:only` → exit 0, all tests pass.

## Test plan

- **Red-first exemption**: This plan introduces net-new APIs (`highlightInline`, `renderInlineFallback`, `markedInlineCode`, `HighlightedCodespan`) with no prior broken behavior to reproduce first.
- New unit tests:
    - `src/lib/extensions/highlight/codeHighlighter.test.ts` — `renderInlineFallback` escaping, custom class, adversarial `lang`.
    - `src/lib/extensions/highlight/markedInlineCode.test.ts` — `{lang="..."}`, `{lang='...'}`, `{lang=...}`, `{:...}`, plain backtick pass-through, multi-backticks, CommonMark padding, adjacent spans, non-matching braces, `isTailWindowSafe`, linear-time performance budget.
    - `src/lib/extensions/highlight/HighlightedCodespan.test.ts` — prop/context/singleton resolution, plain span pass-through, `defaultLang`, missing-highlighter and missing-`highlightInline` fallback, adversarial XSS protection, full `<SvelteMarkdown>` integration.
- Structural exemplars: `src/lib/extensions/highlight/HighlightedCode.test.ts` and `src/lib/extensions/footnote/markedFootnote.test.ts`.
- Verification: `pnpm test:only` exits 0 with all existing and new tests passing.

## Done criteria

ALL must hold:

- [ ] `src/lib/extensions/highlight/codeHighlighter.ts` exports optional `highlightInline?` on `CodeHighlighter`, `INLINE_FALLBACK_CLASS`, and `renderInlineFallback`
- [ ] `src/lib/extensions/highlight/markedInlineCode.ts` exports tail-window-safe `markedInlineCode()` supporting `{lang="..."}`, `{lang='...'}`, `{lang=...}`, and `{:...}` in linear time
- [ ] `src/lib/extensions/highlight/HighlightedCodespan.svelte` renders plain `<code>` for unannotated spans and delegates annotated spans to `highlightInline` / `renderInlineFallback`
- [ ] `src/lib/extensions/highlight/index.ts` exports `HighlightedCodespan`, `markedInlineCode`, `INLINE_FALLBACK_CLASS`, and `renderInlineFallback`
- [ ] `pnpm test:only -- src/lib/extensions/barrel-optional-deps.test.ts` exits 0
- [ ] `pnpm check` exits 0
- [ ] `trunk check` exits 0
- [ ] `pnpm test:only` exits 0
- [ ] No files outside the in-scope list are modified (`git status`)
- [ ] `.agents/.plans/inline-code-highlighting/README.md` status row updated

## STOP conditions

Stop and report back (do not improvise) if:

- The code at the locations in "Current state" does not match the excerpts (drift since `99d7ede`).
- `marked`'s inline extension ordering causes `name: 'codespan'` to break plain unannotated backtick spans when `tokenizer` returns `undefined`.
- `barrel-optional-deps.test.ts` flags any new import path under `extensions/highlight`.
- A step's verification fails twice after a reasonable fix attempt.
- The change appears to require touching `Parser.svelte`, `SvelteMarkdown.svelte`, or `Codespan.svelte`.

## Maintenance notes

- Plans 002 (TanStack) and 003 (Shiki) implement `highlightInline` on top of the optional method added here and re-export `HighlightedCodespan` and `markedInlineCode` from their engine subpaths.
- Keep `markedInlineCode()` strictly `lang`-only inside `{...}`: if future work ever adds arbitrary attribute parsing (e.g. classes or data attributes), those attributes MUST be routed through `sanitizeAttributes` before reaching the DOM.
- Reviewers should verify the `start()` function in `markedInlineCode.ts` only scans for single `` ` `` and that `tokenizer()` stays bounded by `MAX_INLINE_CODE_LENGTH` so unclosed-backtick inputs cannot reintroduce quadratic lexing (see commit `3966eec2`).
