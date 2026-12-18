# Guard report — 003 shiki-inline-highlight

**Recommendation: PASS** — Synchronous, streaming-safe `highlightInline` delivered on `createShikiHighlighter` strictly in scope with all criteria independently reproduced green.
**Reviewed at** `b13e266` · 2026-12-18 10:01 · **Plan planned at** `99d7ede`

## Done criteria

| Criterion                                                                                                                                                         | Result | Evidence                                                                                                    |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------------------- |
| `createShikiHighlighter` implements synchronous, non-throwing `highlightInline(code, lang)` using `structure: 'inline'` and exports `SHIKI_INLINE_FALLBACK_CLASS` | met    | `src/lib/extensions/shiki/createShikiHighlighter.ts:61,101-140`                                             |
| `index.ts` re-exports `HighlightedCodespan`, `markedInlineCode`, and `SHIKI_INLINE_FALLBACK_CLASS`                                                                | met    | `src/lib/extensions/shiki/index.ts:21-30`                                                                   |
| Unit, adversarial-lang, streaming-parity, and memoization tests pass                                                                                              | met    | Reproduced `pnpm test:only src/lib/extensions/shiki src/lib/extensions/barrel-optional-deps.test.ts` exit 0 |
| `pnpm check` exits 0                                                                                                                                              | met    | Reproduced exit 0 (0 errors)                                                                                |
| `trunk check` exits 0                                                                                                                                             | met    | Reproduced exit 0 (26 files checked, no issues)                                                             |
| No files outside the in-scope list are modified (`git status`)                                                                                                    | met    | `b13e266` touches exactly the 4 in-scope files                                                              |
| `.agents/.plans/inline-code-highlighting/README.md` status row updated                                                                                            | met    | Updated by guard to `DONE`                                                                                  |

## Spirit

Fully satisfies `Why this matters`: Shiki highlights inline spans synchronously with TextMate grammars via `structure: 'inline'`, preserves dark/light contrast via the active theme's `bg` and `fg` on `<code class="shiki shiki-inline ...">`, escapes all dynamic attribute inputs, and keeps streaming enabled with zero re-highlighting of closed spans.

## Scope & conduct

- In-scope only? Yes — 4 exact files.
- STOP conditions respected? Yes — none triggered.
- Plan amendments during execution: none.

## Residual risk / follow-ups

- Bundle isolation for the new re-exports on `extensions/shiki` is verified in Wave 3 (Plan 004, `scripts/tree-shaking.mjs`).
