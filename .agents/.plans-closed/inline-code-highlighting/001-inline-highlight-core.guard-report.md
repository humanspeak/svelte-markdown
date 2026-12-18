# Guard report — 001 inline-highlight-core

**Recommendation: PASS** — Engine-agnostic inline highlighting contract, linear-time `markedInlineCode()`, and `HighlightedCodespan` delivered strictly in scope with all criteria independently reproduced green.
**Reviewed at** `4a4567e` · 2026-12-18 09:53 · **Plan planned at** `99d7ede`

## Done criteria

| Criterion                                                                                                                                                | Result | Evidence                                                                                                                                            |
| -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `codeHighlighter.ts` exports optional `highlightInline?` on `CodeHighlighter`, `INLINE_FALLBACK_CLASS`, and `renderInlineFallback`                       | met    | `src/lib/extensions/highlight/codeHighlighter.ts:43,80,94`; `codeHighlighter.test.ts` 10/10 passed                                                  |
| `markedInlineCode.ts` exports tail-window-safe `markedInlineCode()` supporting `{lang="..."}`, `{lang='...'}`, `{lang=...}`, and `{:...}` in linear time | met    | `src/lib/extensions/highlight/markedInlineCode.ts:33-138`; `markedInlineCode.test.ts` 13/13 passed incl. `isTailWindowSafe` and 20k-backtick budget |
| `HighlightedCodespan.svelte` renders plain `<code>` for unannotated spans and delegates annotated spans to `highlightInline` / `renderInlineFallback`    | met    | `src/lib/extensions/highlight/HighlightedCodespan.svelte:70-84`; `HighlightedCodespan.test.ts` 9/9 passed                                           |
| `index.ts` exports `HighlightedCodespan`, `markedInlineCode`, `INLINE_FALLBACK_CLASS`, and `renderInlineFallback`                                        | met    | `src/lib/extensions/highlight/index.ts:19-32`                                                                                                       |
| `pnpm test:only -- src/lib/extensions/barrel-optional-deps.test.ts` exits 0                                                                              | met    | Reproduced exit 0 (14/14 passed)                                                                                                                    |
| `pnpm check` exits 0                                                                                                                                     | met    | Reproduced exit 0 (0 errors)                                                                                                                        |
| `trunk check` exits 0                                                                                                                                    | met    | Reproduced exit 0 (no issues)                                                                                                                       |
| `pnpm test:only` exits 0                                                                                                                                 | met    | Reproduced exit 0 (186/186 test files, 1896/1896 tests)                                                                                             |
| No files outside the in-scope list are modified (`git status`)                                                                                           | met    | `4a4567e` touches exactly the 8 in-scope files                                                                                                      |
| `.agents/.plans/inline-code-highlighting/README.md` status row updated                                                                                   | met    | Updated by guard to `DONE` (executor preserved read-only plan rule)                                                                                 |

## Spirit

The diff directly satisfies `Why this matters`: it introduces a backward-compatible optional `highlightInline?` contract, an engine-free `HighlightedCodespan` renderer matching `HighlightedCode`'s injection priority and `Codespan.svelte`'s plain-span semantics, and a stateless, linear-time `markedInlineCode()` extension that keeps streaming tail-window optimization intact. No core parser files (`Parser.svelte`, `SvelteMarkdown.svelte`, `Codespan.svelte`) were touched, and optional-peer isolation remains enforced.

## Scope & conduct

- In-scope only? Yes — all 8 modified/created files match the plan's In scope list.
- STOP conditions respected? Yes — none triggered; drift check was clean.
- Plan amendments during execution: none.

## Residual risk / follow-ups

- Plans 002 (TanStack Highlight) and 003 (Shiki) are next (Wave 2, parallel) to implement `highlightInline` on the real engines; until they land, annotated spans with those engines use `renderInlineFallback`.
- Note: batch convention is one branch → one PR (`feat/inline-code-highlighting`), so PR publication is deferred until Wave 3 completes.
