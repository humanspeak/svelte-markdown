import { tailWindowSafeExtension } from '#lib/utils/tail-window.js'
import type { MarkedExtension } from 'marked'

/** Token type emitted for inline math (`\(...\)`, opt-in `$...$`). */
export const INLINE_KATEX_TOKEN = 'inlineKatex'
/** Token type emitted for block math (`\[...\]`, `$$...$$`, AMS environments). */
export const BLOCK_KATEX_TOKEN = 'blockKatex'

/**
 * Options for the {@link markedKatex} factory.
 */
export interface MarkedKatexOptions {
    /**
     * When `true`, also tokenize inline `$...$` as math. The closing `$` may
     * be followed directly by CJK text or punctuation (`设$x=1$为`), but not by
     * an ASCII letter, digit, `_`, `$` or `{`, so `$5,000 across $42` and
     * `$HOME/$USER` stay text. Padded math (`$ x $`) must be followed by
     * whitespace, common closing punctuation, or the end of the text.
     *
     * Prices can still match when a later `$` looks like a closer, as in
     * `$5 or US$.` Escape those as `\$`.
     *
     * Off by default. KaTeX's own `auto-render` extension excludes `$...$`
     * from its defaults with the comment "LaTeX uses $…$, but it ruins the
     * display of normal `$` in text" — we follow the same opinion.
     *
     * Block-level `$$...$$` (own-line delimiters) is always enabled, and is
     * unaffected by this option.
     *
     * @defaultValue `false`
     */
    singleDollarInline?: boolean
}

const AMS_ENVIRONMENTS = ['equation', 'align', 'alignat', 'gather', 'CD'] as const
// `\\*` in the JS string becomes `\*` in the regex source, which matches a
// literal `*` (the AMS un-numbered variant). Without the escape, `equation*`
// in a regex would mean "equatio + zero-or-more n", which silently fails to
// match `\begin{equation*}`.
const AMS_NAMES = AMS_ENVIRONMENTS.flatMap((n) => [n, `${n}\\*`]).join('|')

// `\s*` (instead of `[ \t]*\n`) lets these rules match both the canonical
// own-line form (`$$\nx\n$$`) and the single-line form (`$$x$$`) that LLMs
// emit constantly. Without this, `$$x = \frac{...}{2a}$$` survives as
// paragraph text because the inline tokenizer also rejects `$$` openers.
//
// The capture starts and ends on a non-space (`\S(?:[\s\S]*?\S)??`) so it can't
// overlap the surrounding `\s*`. With the old `\s*([\s\S]+?)\s*` an unclosed
// `$$` followed by a long run of spaces backtracked cubically (~20s at 5,000).
//
// The optional group is lazy (`??`) so a one-character body (`$$x$$`) is tried
// as the bare `\S` first. A greedy `?` extends the capture before trying the
// closer, which skips the body's own `$$` and ends the block at a later one.
const blockBracketRule = /^\\\[\s*(\S(?:[\s\S]*?\S)??)\s*\\\](?:\n|$)/
const blockDollarRule = /^\$\$\s*(\S(?:[\s\S]*?\S)??)\s*\$\$(?:\n|$)/
const blockAmsRule = new RegExp(
    `^\\\\begin\\{(${AMS_NAMES})\\}[\\s\\S]+?\\\\end\\{\\1\\}(?:\\n|$)?`
)

const inlineParenRule = /^\\\(([\s\S]+?)\\\)/
// `$...$` has two rules, tried in order. Both read to the same closing `$`.
//
// Tight: no space just inside either `$`. That is strong evidence of math, so
// nearly anything may follow the closing `$`, including CJK text and any
// punctuation. The exceptions are ASCII word characters, `$` and `{`, which
// keep `$50到$100`, `$HOME/$USER` and `$HOME/${USER}` as text.
const inlineDollarTightRule = /^\$(?!\$)(?!\s)((?:\\.|[^\\\n$])*?(?:\\.|[^\s\\$]))\$(?![\w${])/
// Padded: allows `$ x + y $`, but a `$` beside a space is often a price, so the
// closing `$` must come before whitespace, one of these marks, or the end.
const inlineDollarPaddedRule = /^\$(?!\$)((?:\\.|[^\\\n$])+?)\$(?=[\s?!.,:)\]}？！。，：]|$)/

const earliestIndex = (src: string, needles: string[]): number | undefined => {
    let best = -1
    for (const needle of needles) {
        const i = src.indexOf(needle)
        if (i !== -1 && (best === -1 || i < best)) best = i
    }
    return best === -1 ? undefined : best
}

/**
 * Whether `closer` ends a line, or the source, at or after `from`. This is the
 * only place the `\[…\]` and `$$…$$` rules accept a closer, so it is a cheap
 * necessary condition for either rule to match.
 *
 * @param src - Source being lexed
 * @param closer - Closing delimiter (`\]` or `$$`)
 * @param from - First index the closer may start at
 * @returns `true` when such a closer exists
 */
const hasLineEndingCloser = (src: string, closer: string, from: number): boolean =>
    src.indexOf(`${closer}\n`, from) !== -1 ||
    (src.length - closer.length >= from && src.endsWith(closer))

/**
 * Applies a `\[…\]` or `$$…$$` block rule, but only once a closer is known to
 * exist. Without one the rule cannot match, and letting it try means scanning
 * to the end of `src` for every unclosed opener in the document.
 *
 * @param src - Source at the current block position
 * @param open - Opening delimiter the rule is anchored on
 * @param closer - Closing delimiter the rule requires at a line end
 * @param rule - Anchored block rule to apply
 * @returns The rule's match, or `null`
 */
const matchDelimitedBlock = (
    src: string,
    open: string,
    closer: string,
    rule: RegExp
): RegExpMatchArray | null =>
    src.startsWith(open) && hasLineEndingCloser(src, closer, open.length) ? src.match(rule) : null

/**
 * Block openers paired with a test for whether anything after the opener could
 * close it. If the first opener of a kind cannot close, no later one of that
 * kind can either, because a closer for the later one would also follow the
 * first.
 */
const BLOCK_DELIMITERS = [
    { open: '\\[', canClose: (src: string, from: number) => hasLineEndingCloser(src, '\\]', from) },
    { open: '$$', canClose: (src: string, from: number) => hasLineEndingCloser(src, '$$', from) },
    { open: '\\begin{', canClose: (src: string, from: number) => src.includes('\\end{', from) }
]

/**
 * Finds where the next block of math could start.
 *
 * Marked ends the current paragraph at the index returned here, then rejoins
 * the pieces with a line break if the tokenizer declines. An opener that can
 * never close (`$$` in prose about prices, a stray `\[`) is therefore skipped:
 * reporting it would alter the paragraph and, for a run of such openers,
 * re-lex the rest of the source once per opener.
 *
 * @param src - Source after the current position
 * @returns Index of the earliest opener that could close, or `undefined`
 */
const blockStart = (src: string): number | undefined => {
    let best: number | undefined
    for (const { open, canClose } of BLOCK_DELIMITERS) {
        const index = src.indexOf(open)
        if (index === -1 || (best !== undefined && index >= best)) continue
        if (canClose(src, index + open.length)) best = index
    }
    return best
}

/**
 * Creates a marked extension that tokenizes KaTeX math expressions into
 * custom `inlineKatex` and `blockKatex` tokens.
 *
 * Default delimiter set (mirrors KaTeX's own `auto-render` defaults):
 *
 * | Delimiter pair | Level | `displayMode` |
 * |---|---|---|
 * | `\(...\)` | inline | `false` |
 * | `\[...\]` (own-line **or** single-line) | block | `true` |
 * | `$$...$$` (own-line **or** single-line) | block | `true` |
 * | `\begin{equation}...\end{equation}` and other AMS envs | block | `true` |
 *
 * Both `\[x\]` and `\[\nx\n\]` parse as block math; same for `$$x$$` and the
 * own-line `$$\nx\n$$` form. LLMs overwhelmingly emit the single-line form,
 * so accepting both keeps the extension drop-in compatible with their output
 * without losing the canonical own-line shape.
 *
 * Supported AMS environments: `equation`, `align`, `alignat`, `gather`, `CD`,
 * plus their starred variants (e.g. `equation*`).
 *
 * `$...$` inline is **off** by default — KaTeX itself opts out of single-
 * dollar inline because of currency-string clashes (`$5,000` etc.). Pass
 * `{ singleDollarInline: true }` to enable it; see
 * {@link MarkedKatexOptions.singleDollarInline} for what may surround the
 * dollars.
 *
 * @example
 * ```svelte
 * <script lang="ts">
 *   import SvelteMarkdown from '@humanspeak/svelte-markdown'
 *   import { markedKatex, KatexRenderer } from '@humanspeak/svelte-markdown/extensions'
 *
 *   const renderers = { inlineKatex: KatexRenderer, blockKatex: KatexRenderer }
 * </script>
 *
 * <SvelteMarkdown
 *   source={markdown}
 *   extensions={[markedKatex()]}
 *   {renderers}
 * />
 * ```
 *
 * Pair with `KatexRenderer` from the same subpath, or supply your own
 * component that accepts `{ text: string; displayMode?: boolean }`.
 *
 * @param options - {@link MarkedKatexOptions}
 * @returns A `MarkedExtension` containing one block-level and one inline tokenizer
 */
export function markedKatex(options: MarkedKatexOptions = {}): MarkedExtension {
    const { singleDollarInline = false } = options

    // Keep the option visible to JSON.stringify for code paths that hash
    // resolved Marked options directly. SvelteMarkdown also adds an internal
    // extension identity signature for component-level cache invalidation.
    // Cast because `MarkedExtension` doesn't permit arbitrary fields, but
    // Marked.use() shallow-spreads our object into `defaults`, so the marker
    // survives.
    const ext: MarkedExtension & { _humanspeakKatexConfig: string } = {
        _humanspeakKatexConfig: JSON.stringify({ singleDollarInline }),
        extensions: [
            {
                name: BLOCK_KATEX_TOKEN,
                level: 'block',
                start: blockStart,
                tokenizer(src: string) {
                    const bracket = matchDelimitedBlock(src, '\\[', '\\]', blockBracketRule)
                    if (bracket) {
                        return {
                            type: BLOCK_KATEX_TOKEN,
                            raw: bracket[0],
                            text: bracket[1].trim(),
                            displayMode: true
                        }
                    }
                    const dollar = matchDelimitedBlock(src, '$$', '$$', blockDollarRule)
                    if (dollar) {
                        return {
                            type: BLOCK_KATEX_TOKEN,
                            raw: dollar[0],
                            text: dollar[1].trim(),
                            displayMode: true
                        }
                    }
                    const ams = src.match(blockAmsRule)
                    if (ams) {
                        // KaTeX parses `\begin{...}...\end{...}` natively, so
                        // pass the entire matched string through as `text`.
                        return {
                            type: BLOCK_KATEX_TOKEN,
                            raw: ams[0],
                            text: ams[0].replace(/\n$/, '').trim(),
                            displayMode: true
                        }
                    }
                }
            },
            {
                name: INLINE_KATEX_TOKEN,
                level: 'inline',
                start(src: string) {
                    // The next backslash, not the next `\(`: Marked only needs
                    // an index at or before the next expression, and its text
                    // rule already ends a run at every backslash. Searching
                    // for `\(` in backslash-heavy text re-reads it each time.
                    const needles = ['\\']
                    if (singleDollarInline) needles.push('$')
                    return earliestIndex(src, needles)
                },
                tokenizer(src: string) {
                    const paren = src.match(inlineParenRule)
                    if (paren) {
                        return {
                            type: INLINE_KATEX_TOKEN,
                            raw: paren[0],
                            text: paren[1].trim(),
                            displayMode: false
                        }
                    }
                    if (singleDollarInline) {
                        const dollar =
                            src.match(inlineDollarTightRule) ?? src.match(inlineDollarPaddedRule)
                        if (dollar) {
                            return {
                                type: INLINE_KATEX_TOKEN,
                                raw: dollar[0],
                                text: dollar[1].trim(),
                                displayMode: false
                            }
                        }
                    }
                }
            }
        ]
    }
    // Both tokenizers are block-anchored (`$$`, `\[`, AMS envs) or delimiter-
    // scoped (`\(…\)`, `$…$`) and inspect only `src` from the current position,
    // so they are safe to run inside the streaming tail-window.
    return tailWindowSafeExtension(ext)
}
