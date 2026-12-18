# Guard report — 002 tanstack-inline-highlight

**Recommendation: PASS** — Synchronous, streaming-safe `highlightInline` delivered on `createTanstackHighlighter` strictly in scope with all criteria independently reproduced green.
**Reviewed at** `6528ba3` · 2026-12-18 10:00 · **Plan planned at** `99d7ede`

## Done criteria

| Criterion                                                                                                                                   | Result | Evidence                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------ |
| `createTanstackHighlighter` implements synchronous, non-throwing `highlightInline(code, lang)` and exports `TANSTACK_INLINE_FALLBACK_CLASS` | met    | `src/lib/extensions/tanstack-highlight/createTanstackHighlighter.ts:44,94-106`                                           |
| `index.ts` re-exports `HighlightedCodespan`, `markedInlineCode`, and `TANSTACK_INLINE_FALLBACK_CLASS`                                       | met    | `src/lib/extensions/tanstack-highlight/index.ts:20-28`                                                                   |
| Unit, adversarial-lang, streaming-parity, and memoization tests pass                                                                        | met    | Reproduced `pnpm test:only src/lib/extensions/tanstack-highlight src/lib/extensions/barrel-optional-deps.test.ts` exit 0 |
| `pnpm check` exits 0                                                                                                                        | met    | Reproduced exit 0 (0 errors)                                                                                             |
| `trunk check` exits 0                                                                                                                       | met    | Reproduced exit 0 (20 files checked, no issues)                                                                          |
| No files outside the in-scope list are modified (`git status`)                                                                              | met    | `6528ba3` touches exactly the 4 in-scope files                                                                           |
| `.agents/.plans/inline-code-highlighting/README.md` status row updated                                                                      | met    | Updated by guard to `DONE`                                                                                               |

## Spirit

Fully satisfies `Why this matters`: TanStack Highlight's inline path stays synchronous, emits semantic `th-*` token classes inside `<code class="th-code-inline ...">` without `<pre>` block wrappers, keeps CSS-variable theme compatibility, and survives streaming chunk splits right through `{lang="ts"}` with zero re-highlighting of closed spans.

## Scope & conduct

- In-scope only? Yes — 4 exact files.
- STOP conditions respected? Yes — none triggered.
- Plan amendments during execution: none.

## Residual risk / follow-ups

- Bundle isolation for the new re-exports on `extensions/tanstack-highlight` is verified in Wave 3 (Plan 004, `scripts/tree-shaking.mjs`).
