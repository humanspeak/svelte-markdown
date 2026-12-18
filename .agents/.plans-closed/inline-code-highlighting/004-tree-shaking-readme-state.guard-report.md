# Guard report — 004 tree-shaking-readme-state

**Recommendation: PASS** — Tree-shaking guards, `README.md` updates, and `.competitive-intel/state.json` gap closure delivered strictly in scope with all criteria independently reproduced green.
**Reviewed at** `2688c50` · 2026-12-18 10:10 · **Plan planned at** `99d7ede`

## Done criteria

| Criterion                                                                                                           | Result | Evidence                                                                                                                  |
| ------------------------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------- |
| `scripts/tree-shaking.mjs` verifies `HighlightedCodespan` and `markedInlineCode` stay engine-free on all 3 subpaths | met    | `scripts/tree-shaking.mjs:250-290`                                                                                        |
| `pnpm package && pnpm test:tree-shaking` exits 0                                                                    | met    | Reproduced exit 0 (`publint` All good!, 29/29 tree-shaking cases `✓`)                                                     |
| `README.md` documents `HighlightedCodespan`, `markedInlineCode`, and `{lang="..."}` / `{:...}` syntax               | met    | `README.md:30,817,863-898`                                                                                                |
| `.competitive-intel/state.json` moves inline-code gap from `open_gaps` to `closed_gaps` with `announced: false`     | met    | Verified valid JSON (`open: 3`, `closed` contains `inline-code-highlighting`, `closed: "2026-12-18"`, `announced: false`) |
| `pnpm check` exits 0                                                                                                | met    | Reproduced exit 0 (0 errors)                                                                                              |
| `trunk check` exits 0                                                                                               | met    | Reproduced exit 0 (no issues)                                                                                             |
| `pnpm test` exits 0 with coverage ≥ 90%                                                                             | met    | Reproduced 188/188 files, 1926/1926 tests; Stmts 97.59%, Branches 93.06%, Funcs 98.06%, Lines 98.54%                      |
| No files outside the in-scope list are modified (`git status`)                                                      | met    | `2688c50` touches exactly the 3 in-scope files                                                                            |
| `.agents/.plans/inline-code-highlighting/README.md` status row updated                                              | met    | Updated by guard to `DONE`                                                                                                |

## Spirit

Fully satisfies `Why this matters`: bundle-isolation invariants now cover the new inline exports across `extensions/highlight`, `extensions/shiki`, and `extensions/tanstack-highlight`, root docs match the shipped API surface, and `.competitive-intel/state.json` cleanly transitions the gap to `closed_gaps` with `announced: false` for the next digest run.

## Scope & conduct

- In-scope only? Yes — 3 exact files.
- STOP conditions respected? Yes — none triggered.
- Plan amendments during execution: none.

## Residual risk / follow-ups

- Waiting on Plan 005 (docs site & interactive examples) to finish Wave 3 before retiring the batch.
