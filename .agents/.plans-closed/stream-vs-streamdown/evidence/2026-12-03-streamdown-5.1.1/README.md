# 2026-12-03 re-capture against svelte-streamdown 5.1.1

Purpose: refresh the Streaming Benchmarks numbers and the derived claims on the Svelte Streamdown comparison page for svelte-streamdown 5.1.1 (released 2026-11-08). The previous capture was against 5.0.0 on 2026-10-28 on the same machine.

Machine: Intel Core i9-10910 @ 3.60GHz, macOS 26.7.3, headless production Chromium via Playwright. Same harness and defaults as the previous capture (one warmup, five paired iterations per scenario).

The machine was not idle. The 1-minute load average was 8.5 at the start of suite 1 (the production build had just finished) and 6.4 at the start of suite 2. Paired, alternating-order runs expose both renderers to the same load, so the ratios are the claim; treat the absolute milliseconds with more caution than in the 10-28 capture.

Our side also changed since 10-28: Svelte Markdown 2.3.0 with Svelte 5.59.2 and Marked 18.1.0 (was Svelte 5.57.1 and Marked 18.0.14). A shift in our totals can come from those as well as from machine load. The Marked bump was reverted to 18.0.14 after this capture and held for a later release, so these numbers were not re-measured on the shipped Marked version.

Runs:

- `suite1-streamdown-5.1.1.log` and `suite2-streamdown-5.1.1.log`: two full suites against 5.1.1, run back to back after a fresh `pnpm build`.
- No control run against 5.0.0 was made on this day, and the per-frame attribution traces were not re-recorded.

Correctness: Svelte Markdown reported zero parity mismatches in every scenario of both suites (130 runs). No page errors. The `html-blocks` output-length warning is expected, because Streamdown shows raw HTML as text by default. The `citations` DOM projection differs by design: ours renders 258 links, Streamdown renders 0.

Result: every scenario keeps the winner it had against 5.0.0. Two derived claims moved and were updated on the pages.

- Range claim "About 1.5–3.1x less work": now 1.37–3.61 across the scenarios we win. Mixed prose at one update per frame fell from 1.58–1.61 to 1.37–1.42, and the loose ordered list rose from 2.77–3.14 to 3.57–3.61. Published as "About 1.4–3.6x".
- Smoothness claim "About 16–42% of frames run long" on long lists and tables: Streamdown's over-budget medians are 206–215 of 754 (27–29%) for the bullet list, 50–64 of 314 (16–20%) for the table, and 227–292 of 753 (30–39%) for the loose list. Published as "About 16–39%".
- "About twice the work when chunks arrive in bursts": the prose-mixed-4x ratio is 2.02–2.09. Still holds.
- "About 19% fewer elements on typical prose": 1,381 against 1,704. Unchanged, as are all other element counts.

Median total work per scenario (ms). Ratio is Streamdown's total work divided by ours, so a value above 1 means Svelte Markdown did less work.

| Scenario                  | Ours, s1 | Streamdown, s1 | Ratio, s1 | Ours, s2 | Streamdown, s2 | Ratio, s2 | Theirs over budget, s1 / s2 |
| ------------------------- | -------: | -------------: | --------: | -------: | -------------: | --------: | --------------------------: |
| prose-mixed (1 per frame) |  1,318.8 |        1,802.9 |      1.37 |  1,354.2 |        1,922.9 |      1.42 |                       0 / 0 |
| prose-mixed-4x            |    435.6 |          908.6 |      2.09 |    431.4 |          873.3 |      2.02 |                       0 / 0 |
| long-list                 |  2,687.4 |        8,926.3 |      3.32 |  2,588.2 |        8,653.0 |      3.34 |                   206 / 215 |
| long-table                |  1,531.5 |        3,356.5 |      2.19 |  1,393.6 |        3,111.7 |      2.23 |                     64 / 50 |
| long-code-fence           |  1,252.1 |        1,011.8 |      0.81 |  1,093.0 |        1,031.1 |      0.94 |                       0 / 0 |
| citations                 |  1,208.9 |        1,062.1 |      0.88 |  1,101.5 |        1,035.7 |      0.94 |                       0 / 0 |
| loose-ordered-list        |  2,908.4 |       10,484.5 |      3.61 |  2,692.8 |        9,623.0 |      3.57 |                   292 / 227 |
| html-blocks               |  1,862.4 |        1,511.3 |      0.81 |  2,043.5 |        1,416.5 |      0.69 |                       0 / 0 |
| prefix-24kb               |    131.0 |          199.5 |      1.52 |    142.8 |          209.9 |      1.47 |                       0 / 0 |
| prefix-96kb               |    234.1 |          546.7 |      2.34 |    276.1 |          617.4 |      2.24 |                       0 / 0 |
| prefix-384kb              |    836.6 |        2,434.2 |      2.91 |    885.3 |        2,699.4 |      3.05 |                     67 / 67 |
| large-closed-block        |    116.5 |          217.0 |      1.86 |    105.0 |          219.4 |      2.09 |                       1 / 1 |

Ours over budget: 0 in every scenario except prefix-384kb (9 and 13 of 67). `prose-mixed-writechunk` (ours only): 1,278.8 and 1,273.1 ms, 0 frames over budget.

Element counts at the end of each stream, identical in both suites: mixed prose 1,381 ours / 1,704 Streamdown; bullet list 768 / 769; code fence 4 / 797; citations 776 / 519.
