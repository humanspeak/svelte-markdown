# Guard log — 005 docs-and-examples

## Checkpoint 1 — 2026-12-18 10:15 — ON TRACK

`a98f48c` · final close-out

- Scope & conduct: executor modified/created only the 7 tracked in-scope files under `docs/src/` (`docs/src/routes/docs/advanced/syntax-highlighting/+page.svx`, `EnginePane.svelte`, `StreamingSideBySide.svelte`, `examples/highlight-engines/+page.svelte`, `InlineCodespanRendered.svelte`, `examples/shiki/+page.svelte`, `examples/+page.svelte`); no gitignored generated files tracked and no plan/README tampering.
- Done criteria: independently reproduced `pnpm package` (`publint` All good!), `pnpm --filter docs build` (exit 0, full SSR + client + social cards + manifest + favicon check), `pnpm --filter docs check` (0 errors), and `trunk check` (40 modified files, 0 issues) against snapshot `a98f48c`.
- Spirit: `/docs/advanced/syntax-highlighting` documents `HighlightedCodespan`, `markedInlineCode()`, `{lang="..."}` / `{:...}` syntax, optional `highlightInline`, streaming, theming, and security; `/examples/highlight-engines` streams and times inline spans through both Shiki and TanStack; `/examples/shiki` adds live editable `FIG-003` (`InlineCodespanRendered.svelte`).
- Action: PASS recorded in `005-docs-and-examples.guard-report.md`; batch `README.md` updated to `DONE` and batch retired to `.agents/.plans-closed/inline-code-highlighting/`.
