# Guard log — 001 inline-highlight-core

## Checkpoint 1 — 2026-12-18 09:53 — ON TRACK

`4a4567e` · final close-out

- Scope & conduct: executor modified/created only the 8 in-scope files (`codeHighlighter.ts`, `codeHighlighter.test.ts`, `markedInlineCode.ts`, `markedInlineCode.test.ts`, `HighlightedCodespan.svelte`, `HighlightedCodespan.test.ts`, `HighlightCodespanContextHost.svelte`, `index.ts`); no plan/README tampering and no commits made in worktree.
- Done criteria: independently reproduced `barrel-optional-deps.test.ts` (14/14), `src/lib/extensions/highlight` tests, `trunk check` (0 issues), `pnpm check` (0 errors), and full `pnpm test:only` (186/186 files, 1896/1896 tests) against snapshot `4a4567e`.
- Spirit & security: `markedInlineCode` uses single-char `start(src)` (backtick `indexOf`), bounded `MAX_INLINE_CODE_LENGTH = 4096` scan window (20k unclosed backticks verified under `LINEAR_BUDGET_MS`), `tailWindowSafeExtension`, and strictly `lang`-only suffix matching; `HighlightedCodespan` preserves plain `<code>` for unannotated spans and escapes adversarial `lang` on all fallback paths.
- Action: PASS recorded in `001-inline-highlight-core.guard-report.md`, batch `README.md` updated to `DONE`; ready to fan out Wave 2 (Plans 002 and 003).
