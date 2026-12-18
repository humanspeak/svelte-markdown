# Guard log — 004 tree-shaking-readme-state

## Checkpoint 1 — 2026-12-18 10:10 — ON TRACK

`2688c50` · final close-out

- Scope & conduct: executor modified only the 3 in-scope files (`scripts/tree-shaking.mjs`, `README.md`, `.competitive-intel/state.json`); no plan/README tampering and no worktree commits.
- Done criteria: independently reproduced `pnpm package` (`publint` All good!), `pnpm test:tree-shaking` (29/29 checks `✓`, incl. all 3 new inline cases), `.competitive-intel/state.json` JSON validation (`open: 3`, `closed` includes `inline-code-highlighting` with `announced: false`), `trunk check` (0 issues), `pnpm check` (0 errors), and full `pnpm test` (`188/188` files, `1926/1926` tests; Stmts `97.59%`, Branches `93.06%`, Funcs `98.06%`, Lines `98.54%`).
- Spirit: proves engine-free bundle isolation for `HighlightedCodespan` + `markedInlineCode` across all 3 subpaths, keeps `README.md` synchronized with public APIs, and closes the competitive-intel gap accurately.
- Action: PASS recorded in `004-tree-shaking-readme-state.guard-report.md`; batch `README.md` row updated to `DONE`.
